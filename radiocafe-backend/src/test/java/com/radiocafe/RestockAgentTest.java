package com.radiocafe;
import com.radiocafe.domain.model.Rol;
import com.radiocafe.domain.ports.in.NotificationUseCase;
import com.radiocafe.infrastructure.adapters.in.web.LogisticsAnalysisController;
import com.radiocafe.infrastructure.config.RestockAgent;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.*;

class RestockAgentTest {
 @Test void notifiesOnlyWhenRecommendationsChangeAndRetriesAfterRecovery() {
  var analysis=mock(LogisticsAnalysisController.class);
  var notifications=mock(NotificationUseCase.class);
  var agent=new RestockAgent(analysis,notifications);
  var first=new LogisticsAnalysisController.AnalysisResponse(List.of(new LogisticsAnalysisController.Recommendation(1L,"Café",0,7,7)));
  var second=new LogisticsAnalysisController.AnalysisResponse(List.of(new LogisticsAnalysisController.Recommendation(1L,"Café",1,7,6)));
  when(analysis.analyze()).thenReturn(first,first).thenThrow(new IllegalStateException()).thenReturn(second);
  agent.inspect(); agent.inspect(); agent.inspect(); agent.inspect();
  verify(notifications,times(2)).enviarRol(eq(Rol.ADMINISTRADOR),isNull(),eq("INVENTARIO"),anyString(),anyString(),eq("/admin?seccion=logistics"));
 }
}
