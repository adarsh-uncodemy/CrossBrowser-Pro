@echo off
cd /d "%~dp0backend"
if not exist ".env" (
  echo backend\.env is missing. Run setup-windows.bat first.
  pause
  exit /b 1
)
call npm run dev
pause
