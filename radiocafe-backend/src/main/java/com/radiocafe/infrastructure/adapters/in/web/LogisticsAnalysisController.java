package com.radiocafe.infrastructure.adapters.in.web;

import com.radiocafe.domain.model.EstadoPedido;
import com.radiocafe.domain.ports.in.InventoryUseCase;
import com.radiocafe.domain.ports.in.OrderQueryUseCase;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;

@RestController
@RequestMapping("/api/v1/logistics")
public class LogisticsAnalysisController {
    private final InventoryUseCase inventory;
    private final OrderQueryUseCase orders;
    private final RestClient client;
    public LogisticsAnalysisController(InventoryUseCase inventory, OrderQueryUseCase orders,
            @Value("${app.logistics.url:http://127.0.0.1:8091}") String url) {
        this.inventory = inventory;
        this.orders = orders;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.client = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    }
    record ProductDemand(Long idProducto, String nombre, int stock, int unidadesUltimos7Dias) {}
    record AnalysisRequest(List<ProductDemand> productos) {}
    public record Recommendation(Long idProducto, String nombre, int stock, int demanda7Dias, int cantidadSugerida) {}
    public record AnalysisResponse(List<Recommendation> recomendaciones) {}
    @GetMapping("/recommendations")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public AnalysisResponse recommendations() {
        return analyze();
    }
    public AnalysisResponse analyze() {
        var today = LocalDate.now(ZoneId.of("America/Lima"));
        var first = today.minusDays(6);
        var totals = new HashMap<Long, Integer>();
        orders.listar(null, true).stream()
            .filter(o -> o.getEstadoPedido() != EstadoPedido.CANCELLED && o.getFechaCreacion() != null
                && !o.getFechaCreacion().toLocalDate().isBefore(first) && !o.getFechaCreacion().toLocalDate().isAfter(today))
            .forEach(o -> o.getDetalles().forEach(d -> totals.merge(d.getIdProducto(), d.getCantidad(), Integer::sum)));
        var products = inventory.listar().stream().filter(p -> Boolean.TRUE.equals(p.disponible()))
            .map(p -> new ProductDemand(p.idProducto(), p.nombre(), p.stockDisponible(), totals.getOrDefault(p.idProducto(), 0))).toList();
        try {
            var response = client.post().uri("/recomendaciones").body(new AnalysisRequest(products)).retrieve().body(AnalysisResponse.class);
            if (response == null) throw new IllegalStateException("Respuesta vacía");
            return response;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "El servicio de logística no está disponible.");
        }
    }
}
