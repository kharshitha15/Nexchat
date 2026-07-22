$MavenVersion = "3.9.6"
$MavenDir = Join-Path $PSScriptRoot ".maven"
$MavenHome = Join-Path $MavenDir "apache-maven-$MavenVersion"
$MavenZip = Join-Path $MavenDir "maven.zip"

if (-not (Test-Path $MavenHome)) {
    Write-Host "Maven wrapper not found. Downloading Maven $MavenVersion..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Force -Path $MavenDir | Out-Null
    $Url = "https://archive.apache.org/dist/maven/maven-3/$MavenVersion/binaries/apache-maven-$MavenVersion-bin.zip"
    
    # Enable TLS 1.2
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    
    Invoke-WebRequest -Uri $Url -OutFile $MavenZip
    Write-Host "Extracting Maven package..." -ForegroundColor Cyan
    Expand-Archive -Path $MavenZip -DestinationPath $MavenDir -Force
    Remove-Item $MavenZip
}

$MvnPath = Join-Path $MavenHome "bin\mvn.cmd"
if (Test-Path $MvnPath) {
    & $MvnPath @args
} else {
    Write-Error "Failed to locate mvn.cmd at $MvnPath"
    exit 1
}
