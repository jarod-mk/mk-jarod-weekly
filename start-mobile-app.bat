@echo off
cd /d "%~dp0"
echo.
echo Weekly Planner app is starting.
echo.
echo Open on this computer:
echo http://127.0.0.1:4173
echo.
echo Open on your phone:
echo 1. Connect phone and computer to the same Wi-Fi.
echo 2. Use one of the IPv4 addresses below.
echo 3. Open http://IPv4-address:4173 on your phone.
echo.
ipconfig | findstr /i "IPv4"
echo.
echo Keep this window open while using the app.
echo.
node server.js
