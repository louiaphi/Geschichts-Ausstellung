@echo off
setlocal
cd /d "%~dp0"

if "%~1"=="1" goto use_app1
if "%~1"=="2" goto use_app2
echo Verwendung: run 1 oder run 2
exit /b 1

:use_app1
set "APP_NUMBER=1"
goto find_python

:use_app2
set "APP_NUMBER=2"
goto find_python

:find_python
where py >nul 2>nul
if not errorlevel 1 goto use_py

where python >nul 2>nul
if errorlevel 1 goto missing_python
python server.py %APP_NUMBER%
exit /b %errorlevel%

:use_py
py -3 server.py %APP_NUMBER%
exit /b %errorlevel%

:missing_python
echo Python 3 was not found. Install Python and try again. 1>&2
exit /b 1
