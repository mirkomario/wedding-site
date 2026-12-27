@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Sito del matrimonio

docker info >nul 2>&1
if not errorlevel 1 goto pronto
echo Avvio Docker Desktop...
start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"

:attesa
timeout /t 5 /nobreak >nul
docker info >nul 2>&1
if errorlevel 1 goto attesa

:pronto
echo Preparo il sito. La prima volta servono diversi minuti.
docker compose -f compose.locale.yaml up -d --build
if errorlevel 1 goto errore

set UTENTI=0
for /f %%n in ('docker compose -f compose.locale.yaml exec -T api sqlite3 storage/app/database.sqlite "select count(*) from users"') do set UTENTI=%%n
if not "%UTENTI%"=="0" goto apri
echo.
echo Scegli nome, email e password per entrare nel pannello sposi.
docker compose -f compose.locale.yaml exec api ./matrimonio-api sposi:accesso

:apri
start "" http://localhost:3080
start "" http://localhost:3080/sposi
echo.
echo Il sito è su http://localhost:3080 e il pannello su http://localhost:3080/sposi
echo Per fermarlo: docker compose -f compose.locale.yaml stop
pause
exit /b 0

:errore
echo.
echo Qualcosa è andato storto. Copia le righe qui sopra e mandale a Claude.
pause
exit /b 1
