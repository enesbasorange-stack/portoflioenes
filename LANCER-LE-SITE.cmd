@echo off
rem Double-clic : lance le serveur local et ouvre le portfolio dans le navigateur.
rem Fermer cette fenetre arrete le site.
cd /d "%~dp0"
start "" "http://localhost:5173"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
