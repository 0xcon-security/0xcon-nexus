@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is required. Install from https://nodejs.org/
  pause
  exit /b 1
)
node -e "if(+process.versions.node.split('.')[0]<22)process.exit(1)"
if errorlevel 1 (
  echo Node.js 22 or newer is required.
  pause
  exit /b 1
)
echo Starting NEXUS. Keep this window open. Press Ctrl+C to stop.
node server.mjs --open
pause
