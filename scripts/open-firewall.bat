@echo off
echo ============================================
echo  Opening firewall ports for the pipeline
echo ============================================
echo.
echo This script must be run AS ADMINISTRATOR.
echo If prompted, click "Yes".
echo.

netsh advfirewall firewall add rule name="Pipeline Frontend 5173" dir=in action=allow protocol=TCP localport=5173 profile=private
netsh advfirewall firewall add rule name="Pipeline Backend 8000" dir=in action=allow protocol=TCP localport=8000 profile=private
netsh advfirewall firewall add rule name="Pipeline S3 4566" dir=in action=allow protocol=TCP localport=4566 profile=private

echo.
echo Done. Other devices on your network can now access the pipeline.
echo Find your local IP with "ipconfig" and open:
echo.
echo   Frontend: http://<YOUR-LOCAL-IP>:5173
echo   Backend:  http://<YOUR-LOCAL-IP>:8000
echo   S3:       http://<YOUR-LOCAL-IP>:4566
echo.
pause
