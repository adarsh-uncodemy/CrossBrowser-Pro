@echo off
setlocal
cd /d "%~dp0"
if not exist "backend\.env" (
  echo backend\.env is missing. Run setup-windows.bat and configure MongoDB first.
  pause
  exit /b 1
)
if not exist "frontend\.env" (
  echo frontend\.env is missing. Run setup-windows.bat first.
  pause
  exit /b 1
)
start "CrossBrowser Pro API" cmd /k "cd /d ""%~dp0backend"" && npm run dev"
start "CrossBrowser Pro Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
echo Backend and frontend terminals have been opened.
echo App: http://localhost:5173
echo API health: http://localhost:5000/api/health
