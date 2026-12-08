@echo off
setlocal
cd /d "%~dp0"

echo ======================================================
echo   CrossBrowser Pro - Windows Setup (No Docker)
echo ======================================================

where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed. Install Node.js 22 LTS, then run this script again.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm was not found. Reinstall Node.js with npm included.
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number); if (!(a===20 && b>=19) && a<22) { console.error('Node.js 20.19+ or 22 LTS is required. Current:', process.versions.node); process.exit(1); }"
if errorlevel 1 (
  pause
  exit /b 1
)

if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo Created backend\.env - edit it and configure MONGO_URI and JWT_SECRET.
) else (
  echo Keeping existing backend\.env.
)
if not exist "frontend\.env" (
  copy "frontend\.env.example" "frontend\.env" >nul
  echo Created frontend\.env.
) else (
  echo Keeping existing frontend\.env.
)

echo.
echo [1/3] Installing backend dependencies...
pushd backend
call npm install
if errorlevel 1 (
  echo Backend npm install failed.
  popd
  pause
  exit /b 1
)

echo.
echo [2/3] Installing Playwright browser binaries...
call npx playwright install chromium firefox webkit
if errorlevel 1 (
  echo Playwright browser installation failed. Run the command again from the backend folder.
  popd
  pause
  exit /b 1
)
popd

echo.
echo [3/3] Installing frontend dependencies...
pushd frontend
call npm install
if errorlevel 1 (
  echo Frontend npm install failed.
  popd
  pause
  exit /b 1
)
popd

echo.
echo ======================================================
echo Setup complete.
echo Next: edit backend\.env and set MONGO_URI and JWT_SECRET.
echo Start the app by double-clicking start-all.bat.
echo ======================================================
pause
