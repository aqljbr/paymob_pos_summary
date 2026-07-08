# WSL2 Port Forwarding Setup Script
# Run this in PowerShell as Administrator

Write-Host "Setting up port forwarding for WSL2 on port 3002..." -ForegroundColor Green

# Get WSL2 IP address
$wslIp = (wsl hostname -I).Trim()
Write-Host "WSL2 IP: $wslIp" -ForegroundColor Yellow

# Get Windows host IP
$windowsIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.InterfaceAlias -notlike '*WSL*' -and 
    $_.IPAddress -notlike '127.*' -and 
    $_.IPAddress -notlike '169.254.*'
}).IPAddress | Select-Object -First 1

Write-Host "Windows Host IP: $windowsIp" -ForegroundColor Yellow

# Remove existing port forwarding if it exists
Write-Host "Removing existing port forwarding (if any)..." -ForegroundColor Cyan
netsh interface portproxy delete v4tov4 listenport=3002 listenaddress=0.0.0.0 2>$null

# Add port forwarding
Write-Host "Adding port forwarding..." -ForegroundColor Cyan
netsh interface portproxy add v4tov4 listenport=3002 listenaddress=0.0.0.0 connectport=3002 connectaddress=$wslIp

# Remove existing firewall rule if it exists
Write-Host "Removing existing firewall rule (if any)..." -ForegroundColor Cyan
netsh advfirewall firewall delete rule name="WSL2 Port 3002" 2>$null

# Add firewall rule
Write-Host "Adding firewall rule..." -ForegroundColor Cyan
netsh advfirewall firewall add rule name="WSL2 Port 3002" dir=in action=allow protocol=TCP localport=3002

# Verify
Write-Host "`nVerifying port forwarding..." -ForegroundColor Green
netsh interface portproxy show all

Write-Host "`n✅ Setup complete!" -ForegroundColor Green
Write-Host "`nOther devices on the same WiFi can access:" -ForegroundColor Yellow
Write-Host "   http://$windowsIp:3002" -ForegroundColor White
Write-Host "`nOr use your computer's hostname:" -ForegroundColor Yellow
Write-Host "   http://$env:COMPUTERNAME:3002" -ForegroundColor White




