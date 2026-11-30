package com.radiocafe.report;

import java.nio.file.Path;
import org.apache.catalina.startup.Tomcat;

/** Lanzador local para la demostración, independiente del backend Spring Boot. */
public class Launcher {
    public static void main(String[] args) throws Exception {
        var tomcat = new Tomcat();
        tomcat.setBaseDir(Path.of("target", "tomcat").toAbsolutePath().toString());
        int port = Integer.parseInt(System.getenv().getOrDefault("REPORT_PORT", "8092"));
        tomcat.setPort(port);
        var connector = tomcat.getConnector();
        connector.setProperty("address", "127.0.0.1");
        tomcat.addWebapp("/reporte", Path.of("target", "reporte").toAbsolutePath().toString());
        tomcat.start();
        System.out.println("Reporte JSP: http://127.0.0.1:" + port + "/reporte/resumen");
        tomcat.getServer().await();
    }
}
