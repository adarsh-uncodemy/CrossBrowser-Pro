@echo off
cd /d "%~dp0frontend"
if not exist ".env" (
  echo frontend\.env is missing. Run setup-windows.bat first.
  pause
  exit /b 1
)
call npm run dev
pause
