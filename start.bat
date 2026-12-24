@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
findstr /r /c:"^DATABASE_URL=.*postgres" .env >nul
if errorlevel 1 (
  echo Paste your Neon connection string between the quotes after DATABASE_URL=
  echo Save the file, close Notepad, then open start.bat again.
  start "" notepad .env
  pause
  exit /b
)
rem npm writes this file at the very end. Without it, the install never finished, so it starts again from zero.
if not exist node_modules\.package-lock.json (
  echo Installing. This takes a few minutes. Keep this window open and don't open start.bat a second time.
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto :bad
)
call npm run db:setup || goto :bad
start "" http://localhost:3000
call npm run dev
exit /b
:bad
echo.
echo Something went wrong. Send Claude a picture of this window, with no key visible in it.
pause
