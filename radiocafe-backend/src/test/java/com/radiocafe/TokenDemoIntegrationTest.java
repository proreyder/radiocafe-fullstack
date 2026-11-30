package com.radiocafe;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles("test")
class TokenDemoIntegrationTest {
 @Autowired MockMvc mvc;
 @Test void tokenRequiresSessionAndValidSignature() throws Exception {
  mvc.perform(post("/api/v1/token-demo/token").with(csrf())).andExpect(status().isUnauthorized());
  var login=mvc.perform(post("/api/v1/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"correo\":\"admin@radiocafe.com\",\"password\":\"RadioCafe2026!\"}")).andExpect(status().isOk()).andReturn();
  var session=(MockHttpSession)login.getRequest().getSession(false);
  var result=mvc.perform(post("/api/v1/token-demo/token").session(session).with(csrf())).andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store")).andReturn();
  String token=JsonPath.read(result.getResponse().getContentAsString(),"$.accessToken");
  mvc.perform(get("/api/v1/token-demo/me").header("Authorization","Bearer "+token)).andExpect(status().isOk()).andExpect(jsonPath("$.correo").value("admin@radiocafe.com"));
  mvc.perform(get("/api/v1/token-demo/report").header("Authorization","Bearer "+token)).andExpect(status().isOk()).andExpect(jsonPath("$.pedidos").isNumber());
  mvc.perform(get("/api/v1/token-demo/report")).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/v1/token-demo/me").header("Authorization","Bearer "+token+"x")).andExpect(status().isUnauthorized());
  mvc.perform(get("/api/v1/token-demo/me")).andExpect(status().isUnauthorized());
 }
 @Test void clientCannotAccessAdministrativeReport() throws Exception {
  var login=mvc.perform(post("/api/v1/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"correo\":\"cliente@radiocafe.com\",\"password\":\"RadioCafe2026!\"}")).andExpect(status().isOk()).andReturn();
  var result=mvc.perform(post("/api/v1/token-demo/token").session((MockHttpSession)login.getRequest().getSession(false)).with(csrf())).andExpect(status().isOk()).andReturn();
  String token=JsonPath.read(result.getResponse().getContentAsString(),"$.accessToken");
  mvc.perform(get("/api/v1/token-demo/report").header("Authorization","Bearer "+token)).andExpect(status().isForbidden());
 }
}
