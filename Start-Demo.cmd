@echo off
setlocal
cd /d "%~dp0"
where java >nul 2>nul
if errorlevel 1 (
  echo Install Java 21, then reopen this launcher.
  pause
  exit /b 1
)
if not defined PORT set "PORT=8080"
echo After CareerTrack starts, open http://localhost:%PORT% in your browser.
echo Press Ctrl+C in this window to stop the demo.
if exist "target\careertrack.jar" (
  java -jar "target\careertrack.jar" --spring.profiles.active=demo
) else (
  call mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
)
if errorlevel 1 pause
