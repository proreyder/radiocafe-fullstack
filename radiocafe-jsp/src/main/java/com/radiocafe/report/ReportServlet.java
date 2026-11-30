package com.radiocafe.report;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.Set;

@WebServlet("/resumen")
public class ReportServlet extends HttpServlet {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final ObjectMapper json = new ObjectMapper();
    @Override protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        String token = req.getParameter("token");
        if (token == null || token.length() > 4096) { res.sendError(401); return; }
        req.getSession(true).setAttribute("token", token);
        req.getSession().setMaxInactiveInterval(900);
        render(req, res, token);
    }
    @Override protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        var session = req.getSession(false);
        var token = session == null ? null : (String) session.getAttribute("token");
        if (token == null) { res.sendError(401, "Abre el reporte desde el panel de administrador."); return; }
        render(req, res, token);
    }
    private void render(HttpServletRequest req, HttpServletResponse res, String token) throws ServletException, IOException {
        String period = req.getParameter("periodo");
        if (!Set.of("day", "week", "month").contains(period == null ? "day" : period)) { res.sendError(400); return; }
        if (period == null) period = "day";
        String backend = System.getenv().getOrDefault("REPORT_BACKEND_URL", "http://127.0.0.1:8080");
        try {
            var request = HttpRequest.newBuilder(URI.create(backend + "/api/v1/token-demo/report?period=" + period)).timeout(Duration.ofSeconds(5)).header("Authorization", "Bearer " + token).GET().build();
            var result = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (result.statusCode() == 401 || result.statusCode() == 403) { req.getSession().invalidate(); res.sendError(result.statusCode(), "Acceso vencido o no autorizado. Abre el reporte nuevamente desde administración."); return; }
            if (result.statusCode() != 200) { res.sendError(502, "No se pudo consultar el reporte."); return; }
            @SuppressWarnings("unchecked") Map<String, Object> data = json.readValue(result.body(), Map.class);
            req.setAttribute("report", data); req.setAttribute("period", period);
            res.setHeader("Cache-Control", "no-store");
            req.getRequestDispatcher("/WEB-INF/report.jsp").forward(req, res);
        } catch (InterruptedException ex) { Thread.currentThread().interrupt(); throw new ServletException(ex); }
          catch (RuntimeException ex) { throw new ServletException(ex); }
    }
}
