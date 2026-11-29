@echo off
rem Abre o projeto Senkai Heroes no VS Code e liga o jogo no navegador.
cd /d "%~dp0"
start "" code .
start "Senkai Heroes - servidor do jogo (feche esta janela para desligar)" cmd /k npm run dev
