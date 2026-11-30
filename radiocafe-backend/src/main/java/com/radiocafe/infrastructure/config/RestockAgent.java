package com.radiocafe.infrastructure.config;

import com.radiocafe.domain.model.Rol;
import com.radiocafe.domain.ports.in.NotificationUseCase;
import com.radiocafe.infrastructure.adapters.in.web.LogisticsAnalysisController;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Vigila periódicamente el análisis y avisa si las recomendaciones cambian. */
@Component
@ConditionalOnProperty(name="app.restock-agent.enabled", havingValue="true")
public class RestockAgent {
    private static final Logger log = LoggerFactory.getLogger(RestockAgent.class);
    private final LogisticsAnalysisController analysis;
    private final NotificationUseCase notifications;
    private List<LogisticsAnalysisController.Recommendation> previous;
    public RestockAgent(LogisticsAnalysisController analysis, NotificationUseCase notifications) {
        this.analysis = analysis; this.notifications = notifications;
    }
    @Scheduled(initialDelayString="${app.restock-agent.initial-delay:30000}", fixedDelayString="${app.restock-agent.interval:300000}")
    public void inspect() {
        try {
            var recommendations = List.copyOf(analysis.analyze().recomendaciones());
            if (!recommendations.isEmpty() && !recommendations.equals(previous)) {
                var first = recommendations.get(0);
                notifications.enviarRol(Rol.ADMINISTRADOR, null, "INVENTARIO", "Recomendación de reposición",
                    "Se recomienda revisar " + recommendations.size() + " producto(s). Prioridad: " + first.nombre()
                        + ", reponer " + first.cantidadSugerida() + " unidades.", "/admin?seccion=logistics");
            }
            previous = recommendations;
        } catch (Exception ex) {
            log.warn("Agente de reposición: servicio de logística no disponible; se intentará en el siguiente ciclo.");
        }
    }
}
