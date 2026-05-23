$nodeDir = "C:\Users\hanjunyan5\.local\node"
$zipPath = "$env:TEMP\node.zip"
$url = "https://mirrors.huaweicloud.com/nodejs/v22.11.0/node-v22.11.0-win-x64.zip"
$extractedPathName = "node-v22.11.0-win-x64"
$extractedDir = Join-Path $nodeDir $extractedPathName

if (-not (Test-Path $nodeDir)) {
    New-Item -ItemType Directory -Force -Path $nodeDir
}

Write-Host "1. Downloading Node.js v22.11.0..."
try {
    curl.exe -L -o $zipPath $url
} catch {
    Write-Error "Failed to download Node.js: $_"
    exit 1
}

Write-Host "2. Extracting Node.js..."
try {
    Expand-Archive -Path $zipPath -DestinationPath $nodeDir -Force
} catch {
    Write-Error "Failed to extract Node.js: $_"
    exit 1
}

# Clean up zip
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

# Add Node to current session path so we can run npm next
$env:PATH = "$extractedDir;" + $env:PATH

# Add Node to User Path permanently
$userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -split ";" -notcontains $extractedDir) {
    $newPath = $userPath
    if ($userPath -and -not $userPath.EndsWith(";")) {
        $newPath += ";"
    }
    $newPath += $extractedDir
    [System.Environment]::SetEnvironmentVariable("Path", $newPath, "User")
    Write-Host "Successfully added Node.js to User PATH."
} else {
    Write-Host "Node.js is already in User PATH."
}

# Add npm global packages path to User Path permanently
$appDataNpm = "$env:APPDATA\npm"
if ($userPath -split ";" -notcontains $appDataNpm) {
    $newPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    if ($newPath -and -not $newPath.EndsWith(";")) {
        $newPath += ";"
    }
    $newPath += $appDataNpm
    [System.Environment]::SetEnvironmentVariable("Path", $newPath, "User")
    Write-Host "Successfully added npm global directory to User PATH."
}

# Add npm global path to current session
$env:PATH = "$appDataNpm;" + $env:PATH

# Verify Node installation
Write-Host "3. Verifying Node.js..."
$nodeVer = & node -v
Write-Host "Node version: $nodeVer"
$npmVer = & npm -v
Write-Host "npm version: $npmVer"

# Install Claude Code globally using npm
Write-Host "4. Installing latest Claude Code via npm..."
try {
    & npm install -g @anthropic-ai/claude-code
} catch {
    Write-Error "Failed to install Claude Code: $_"
    exit 1
}

# Verify Claude Code installation
Write-Host "5. Verifying Claude Code installation..."
try {
    $claudeVer = & claude --version
    Write-Host "Claude Code successfully installed! Version: $claudeVer"
} catch {
    Write-Host "Warning: Claude Code installed but couldn't verify directly in this shell. You may need to restart your terminal."
}
