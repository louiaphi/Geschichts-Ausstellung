@echo off
setlocal
cd /d "%~dp0"

where py >nul 2>nul
if not errorlevel 1 goto use_py

where python >nul 2>nul
if errorlevel 1 goto missing_python
python server.py
exit /b %errorlevel%

:use_py
py -3 server.py
exit /b %errorlevel%

:missing_python
echo Python 3 was not found. Install Python and try again. 1>&2
exit /b 1
