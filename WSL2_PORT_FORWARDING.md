# WSL2 Port Forwarding Setup

## Current Configuration
- Server is running on port **3002**
- WSL2 IP: Check with `hostname -I` (usually 192.168.x.x)

## To Make Port 3002 Accessible from Same WiFi Network:

### Option 1: Using PowerShell (Run as Administrator on Windows)

1. Open PowerShell as Administrator on Windows
2. Run these commands:

```powershell
# Get your Windows host IP address
ipconfig | findstr IPv4

# Forward port 3002 from Windows to WSL2
netsh interface portproxy add v4tov4 listenport=3002 listenaddress=0.0.0.0 connectport=3002 connectaddress=$(wsl hostname -I).trim()

# Add firewall rule to allow port 3002
netsh advfirewall firewall add rule name="WSL2 Port 3002" dir=in action=allow protocol=TCP localport=3002
```

### Option 2: Manual Port Forwarding

1. Find your Windows host IP address:
   - Open Command Prompt on Windows
   - Run: `ipconfig`
   - Look for "IPv4 Address" under your WiFi adapter (usually 192.168.x.x or 10.x.x.x)

2. Find your WSL2 IP:
   ```bash
   hostname -I
   ```

3. In PowerShell (as Administrator):
   ```powershell
   netsh interface portproxy add v4tov4 listenport=3002 listenaddress=0.0.0.0 connectport=3002 connectaddress=<WSL2_IP>
   ```

4. Allow through Windows Firewall:
   ```powershell
   netsh advfirewall firewall add rule name="WSL2 Port 3002" dir=in action=allow protocol=TCP localport=3002
   ```

### Access from Other Devices

Once port forwarding is set up, other devices on the same WiFi network can access:
- **http://<WINDOWS_HOST_IP>:3002**

To find your Windows host IP:
- Windows: `ipconfig` in Command Prompt
- Look for IPv4 address under your WiFi/Ethernet adapter

### Verify Port Forwarding

```powershell
# Check if port forwarding is active
netsh interface portproxy show all

# Test from another device on same network
# Open browser: http://<WINDOWS_HOST_IP>:3002
```

### Remove Port Forwarding (if needed)

```powershell
netsh interface portproxy delete v4tov4 listenport=3002 listenaddress=0.0.0.0
netsh advfirewall firewall delete rule name="WSL2 Port 3002"
```




