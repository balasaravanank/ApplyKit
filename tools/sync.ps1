# Copy a completed build to a stable development folder for Chrome on Windows.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)]
    [ValidatePattern('^[a-zA-Z0-9_][a-zA-Z0-9_.@-]*$')]
    [string]$Server,
    [ValidateRange(1,65535)]
    [int]$Port,
    [string]$Destination = (Join-Path $HOME 'ApplyKit-Dev')
)
$ErrorActionPreference = 'Stop'
$null = New-Item -ItemType Directory -Force -Path $Destination
$live = Join-Path $Destination 'extension'
$backup = Join-Path $Destination 'previous'
$staging = Join-Path $Destination ('stage-' + [guid]::NewGuid().ToString('N'))
$zip = Join-Path $Destination 'applykit-store.zip'
$null = New-Item -ItemType Directory -Path $staging
$download = Join-Path $staging 'download.zip'
$argsList = @()
if ($Port) { $argsList += @('-P', "$Port") }
$argsList += @("${Server}:applykit/dist/applykit-store.zip", $download)
& scp @argsList
if ($LASTEXITCODE -ne 0) { throw 'SCP failed. Check SSH access and run npm run pack on Linux.' }
$unpacked = Join-Path $staging 'extension'
Expand-Archive -LiteralPath $download -DestinationPath $unpacked
function Read-ApplyKitManifest([string]$Folder) {
    $manifest = Get-Content -LiteralPath (Join-Path $Folder 'manifest.json') -Encoding UTF8 -Raw | ConvertFrom-Json
    if ($manifest.manifest_version -ne 3 -or $manifest.name -notlike 'ApplyKit*' -or $manifest.action.default_popup -ne 'popup.html') {
        throw "Unexpected application in $Folder"
    }
    return $manifest
}
$build = Read-ApplyKitManifest $unpacked
if (Test-Path -LiteralPath $live) {
    $null = Read-ApplyKitManifest $live
    if (Test-Path -LiteralPath $backup) {
        $null = Read-ApplyKitManifest $backup
        if (-not (Test-Path -LiteralPath (Join-Path $Destination '.managed'))) { throw 'Choose an empty destination.' }
        Remove-Item -LiteralPath $backup -Recurse
    }
    Move-Item -LiteralPath $live -Destination $backup
}
try {
    Move-Item -LiteralPath $unpacked -Destination $live
} catch {
    if ((Test-Path -LiteralPath $backup) -and !(Test-Path -LiteralPath $live)) {
        Move-Item -LiteralPath $backup -Destination $live
    }
    throw
}
Move-Item -LiteralPath $download -Destination $zip -Force
Set-Content -LiteralPath (Join-Path $Destination '.managed') -Value 'ApplyKit'
Remove-Item -LiteralPath $staging
Write-Host "ApplyKit $($build.version) ready. Load unpacked or click Reload in chrome://extensions"
Write-Host "Load folder   $live"
Write-Host "Store upload  $zip"
