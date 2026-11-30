package com.radiocafe.infrastructure.adapters.in.web;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.radiocafe.domain.ports.out.UserRepositoryPort;
import com.radiocafe.domain.ports.in.OrderQueryUseCase;
import com.radiocafe.domain.model.Rol;
import com.radiocafe.domain.model.EstadoPedido;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.time.DayOfWeek;
import java.security.SecureRandom;
import java.util.Date;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Ejemplo JWT limitado a un endpoint de lectura; la web mantiene su sesión existente. */
@RestController
@RequestMapping("/api/v1/token-demo")
public class TokenDemoController {
    private final byte[] secret = new byte[32];
    private final CurrentUser current;
    private final UserRepositoryPort users;
    private final OrderQueryUseCase orders;
    public TokenDemoController(CurrentUser current, UserRepositoryPort users, OrderQueryUseCase orders) {
        this.current = current; this.users = users; this.orders = orders; new SecureRandom().nextBytes(secret);
    }
    record TokenResponse(String accessToken, String tipo, int venceEnSegundos) {}
    @PostMapping("/token")
    public TokenResponse issue(Authentication auth, jakarta.servlet.http.HttpServletResponse response) throws Exception {
        response.setHeader("Cache-Control", "no-store");
        var user = current.get(auth);
        var now = new Date();
        var claims = new JWTClaimsSet.Builder().issuer("radiocafe").subject(user.correo())
            .issueTime(now).expirationTime(new Date(now.getTime() + 900_000))
            .claim("version", user.seguridadVersion()).build();
        var jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(secret));
        return new TokenResponse(jwt.serialize(), "Bearer", 900);
    }
    @GetMapping("/me")
    public ApiDtos.UserView me(@RequestHeader(value="Authorization", required=false) String authorization) {
        return ApiDtos.UserView.of(validate(authorization));
    }
    private com.radiocafe.domain.model.Usuario validate(String authorization) {
        try {
            if (authorization == null || !authorization.startsWith("Bearer ")) throw new IllegalArgumentException();
            var jwt = SignedJWT.parse(authorization.substring(7));
            if (!JWSAlgorithm.HS256.equals(jwt.getHeader().getAlgorithm()) || !jwt.verify(new MACVerifier(secret))) throw new IllegalArgumentException();
            var claims = jwt.getJWTClaimsSet();
            if (!"radiocafe".equals(claims.getIssuer()) || claims.getExpirationTime() == null || !claims.getExpirationTime().after(new Date())) throw new IllegalArgumentException();
            var user = users.buscarPorCorreo(claims.getSubject()).orElseThrow();
            if (!user.activo() || claims.getLongClaim("version") != user.seguridadVersion()) throw new IllegalArgumentException();
            return user;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido o vencido.");
        }
    }
    public record ReportRow(String nombre, long cantidad) {}
    public record Report(long pedidos, long unidades, BigDecimal total, String desde, String hasta, java.util.List<ReportRow> productos) {}
    @GetMapping("/report")
    public Report report(@RequestHeader(value="Authorization", required=false) String authorization, @RequestParam(defaultValue="day") String period) {
        var user = validate(authorization);
        if (user.rol() != Rol.ADMINISTRADOR) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo el administrador puede consultar el reporte.");
        var today = LocalDate.now(ZoneId.of("America/Lima"));
        var start = switch(period) {
            case "day" -> today;
            case "week" -> today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case "month" -> today.withDayOfMonth(1);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Período inválido.");
        };
        var selected = orders.listar(null, true).stream().filter(o -> o.getEstadoPedido() != EstadoPedido.CANCELLED && o.getFechaCreacion() != null && !o.getFechaCreacion().toLocalDate().isBefore(start) && !o.getFechaCreacion().toLocalDate().isAfter(today)).toList();
        long units = selected.stream().flatMap(o -> o.getDetalles().stream()).mapToLong(d -> d.getCantidad()).sum();
        var total = selected.stream().map(o -> o.getTotal() == null ? BigDecimal.ZERO : o.getTotal()).reduce(BigDecimal.ZERO, BigDecimal::add);
        var counts = new java.util.HashMap<String, Long>();
        selected.forEach(o -> o.getDetalles().forEach(d -> counts.merge(d.getNombreProducto(), d.getCantidad().longValue(), Long::sum)));
        var ranking = counts.entrySet().stream().map(e -> new ReportRow(e.getKey(), e.getValue())).sorted(java.util.Comparator.comparingLong(ReportRow::cantidad).reversed().thenComparing(ReportRow::nombre)).toList();
        return new Report(selected.size(), units, total, start.toString(), today.toString(), ranking);
    }
}
