@echo off
cd /d "%~dp0"
node scripts/doctor.mjs
if errorlevel 1 goto fail
node scripts/verify-release.mjs
if errorlevel 1 goto fail
node --test test/nexus.test.mjs
if errorlevel 1 goto fail
echo NEXUS checks passed.
pause
exit /b 0
:fail
echo NEXUS check failed. Review the messages above.
pause
exit /b 1
