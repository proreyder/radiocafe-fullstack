$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    & .\radiocafe-backend\mvnw.cmd -f radiocafe-jsp\pom.xml package dependency:build-classpath '-Dmdep.outputFile=classpath.txt'
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo compilar el reporte JSP.' }
    Set-Location -LiteralPath (Join-Path $PSScriptRoot 'radiocafe-jsp')
    $reportClasspath = 'target/classes;' + (Get-Content -LiteralPath 'classpath.txt' -Raw).Trim()
    & java -cp $reportClasspath com.radiocafe.report.Launcher
} finally { Pop-Location }
