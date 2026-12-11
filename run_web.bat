@echo off
REM Chay web app dang nhap (Flask) bang Python trong thu muc du an
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
"%~dp0WPy64-3.13.12.0\python\python.exe" app.py
pause
