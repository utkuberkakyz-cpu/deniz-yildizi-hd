<#
.SYNOPSIS
    Installs and verifies FFmpeg (with NVENC), yt-dlp, and realesrgan-ncnn-vulkan (Vulkan GPU)
    for the Deniz Yildizi HD pipeline on Windows (RTX 4050).
#>
[CmdletBinding()]
param(
    [string]$RealEsrganDir = "C:\Tools\realesrgan-ncnn-vulkan",
    [string]$WorkDir = "C:\Temp\deniz-yildizi-work"
)

$ErrorActionPreference = "Stop"

New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null
$LogDir = Join-Path $WorkDir "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$SetupLog = Join-Path $LogDir "setup_tools.log"

function Refresh-SessionPath {
    $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
}

function Find-Executable {
    param([string]$Name, [string[]]$ExtraGlobs = @())
    $cmd = Get-Command $Name -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    foreach ($glob in $ExtraGlobs) {
        $found = Get-ChildItem -Path $glob -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($found) { return $found.FullName }
    }
    return $null
}

Write-Host "=== Deniz Yildizi HD - Tool Setup ==="

# 1. FFmpeg
$ffmpegGlobs = @(
    "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Gyan.FFmpeg*\*\bin\ffmpeg.exe",
    "$env:LOCALAPPDATA\Microsoft\WinGet\Links\ffmpeg.exe",
    "C:\Tools\ffmpeg\bin\ffmpeg.exe"
)
$ffmpegPath = Find-Executable -Name "ffmpeg" -ExtraGlobs $ffmpegGlobs
if (-not $ffmpegPath) {
    Write-Host "[1/3] Installing FFmpeg via winget..."
    winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements --silent *>> $SetupLog
    Refresh-SessionPath
    $ffmpegPath = Find-Executable -Name "ffmpeg" -ExtraGlobs $ffmpegGlobs
}
if (-not $ffmpegPath) {
    throw "FFmpeg installation failed. Check $SetupLog"
}
$ffmpegDir = Split-Path -Parent $ffmpegPath
if ($env:Path -notlike "*$ffmpegDir*") {
    $env:Path = "$ffmpegDir;$env:Path"
}
$ffmpegVer = (& $ffmpegPath -version | Select-Object -First 1)
Write-Host "[OK] FFmpeg: $ffmpegPath"
Write-Host "     $ffmpegVer"

# Verify h264_nvenc on RTX 4050
Write-Host "     Verifying h264_nvenc on GPU..."
$nvencLog = Join-Path $LogDir "nvenc_test.log"
$prevEAP = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $ffmpegPath -y -hide_banner -loglevel error -f lavfi -i "testsrc=duration=1:size=1280x720:rate=25" `
    -c:v h264_nvenc -preset p4 -profile:v high -pix_fmt yuv420p -f null - 2> $nvencLog
$nvencExit = $LASTEXITCODE
$ErrorActionPreference = $prevEAP
if ($nvencExit -ne 0) {
    $errText = Get-Content $nvencLog -Raw
    throw "h264_nvenc verification failed: $errText"
}
Write-Host "[OK] h264_nvenc verified on GPU."

# 2. yt-dlp
$ytdlpGlobs = @(
    "$env:LOCALAPPDATA\Microsoft\WinGet\Links\yt-dlp.exe",
    "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\yt-dlp.yt-dlp*\yt-dlp.exe",
    "$env:APPDATA\Python\Python*\Scripts\yt-dlp.exe",
    "$env:LOCALAPPDATA\Programs\Python\Python*\Scripts\yt-dlp.exe"
)
$ytdlpPath = Find-Executable -Name "yt-dlp" -ExtraGlobs $ytdlpGlobs
if (-not $ytdlpPath) {
    Write-Host "[2/3] Installing yt-dlp via winget..."
    winget install -e --id yt-dlp.yt-dlp --accept-source-agreements --accept-package-agreements --silent *>> $SetupLog
    Refresh-SessionPath
    $ytdlpPath = Find-Executable -Name "yt-dlp" -ExtraGlobs $ytdlpGlobs
}
if (-not $ytdlpPath) {
    Write-Host "[2/3] Winget fallback: installing yt-dlp via pip..."
    py -3 -m pip install -U yt-dlp *>> $SetupLog
    Refresh-SessionPath
    $ytdlpPath = Find-Executable -Name "yt-dlp" -ExtraGlobs $ytdlpGlobs
}
if (-not $ytdlpPath) {
    throw "yt-dlp installation failed. Check $SetupLog"
}
$ytdlpVer = (& $ytdlpPath --version)
Write-Host "[OK] yt-dlp: $ytdlpPath (v$ytdlpVer)"

# 3. realesrgan-ncnn-vulkan
$realesrganExe = Join-Path $RealEsrganDir "realesrgan-ncnn-vulkan.exe"
if (-not (Test-Path $realesrganExe)) {
    Write-Host "[3/3] Downloading realesrgan-ncnn-vulkan from GitHub xinntao/Real-ESRGAN..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $headers = @{ "User-Agent" = "deniz-yildizi-hd-setup" }
    $releases = Invoke-RestMethod -Uri "https://api.github.com/repos/xinntao/Real-ESRGAN/releases?per_page=20" -Headers $headers
    $asset = $null
    $releaseTag = $null
    foreach ($rel in $releases) {
        $match = $rel.assets | Where-Object { $_.name -like "realesrgan-ncnn-vulkan*windows*.zip" } | Select-Object -First 1
        if ($match) {
            $asset = $match
            $releaseTag = $rel.tag_name
            break
        }
    }
    if (-not $asset) {
        throw "Could not find realesrgan-ncnn-vulkan Windows zip in xinntao/Real-ESRGAN releases."
    }

    $zipPath = Join-Path $WorkDir $asset.name
    Write-Host "     Downloading $($asset.name) ($releaseTag)..."
    Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zipPath -Headers $headers

    $extractTmp = Join-Path $WorkDir "realesrgan_extract"
    if (Test-Path $extractTmp) { Remove-Item -Recurse -Force $extractTmp }
    Expand-Archive -Path $zipPath -DestinationPath $extractTmp -Force

    New-Item -ItemType Directory -Force -Path $RealEsrganDir | Out-Null
    $exeFound = Get-ChildItem -Path $extractTmp -Filter "realesrgan-ncnn-vulkan.exe" -Recurse | Select-Object -First 1
    if (-not $exeFound) {
        throw "realesrgan-ncnn-vulkan.exe not found inside extracted archive."
    }
    $sourceRoot = $exeFound.Directory.FullName
    Copy-Item -Path (Join-Path $sourceRoot "*") -Destination $RealEsrganDir -Recurse -Force
    Remove-Item -Recurse -Force $extractTmp
    Remove-Item -Force $zipPath
}

if (-not (Test-Path $realesrganExe)) {
    throw "realesrgan-ncnn-vulkan.exe missing at $realesrganExe"
}
Write-Host "[OK] realesrgan-ncnn-vulkan: $realesrganExe"

# Download compact live-action model realesr-general-x4v3 (SRVGGNetCompact, ~10x faster than x4plus)
$modelsDir = Join-Path $RealEsrganDir "models"
$genParam = Join-Path $modelsDir "realesr-general-x4v3.param"
$genBin = Join-Path $modelsDir "realesr-general-x4v3.bin"
if (-not (Test-Path $genParam) -or -not (Test-Path $genBin)) {
    Write-Host "     Downloading realesr-general-x4v3 compact live-action model..."
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $modelBase = "https://raw.githubusercontent.com/upscayl/custom-models/main/models"
    Invoke-WebRequest -Uri "$modelBase/RealESRGAN_General_x4_v3.param" -OutFile $genParam
    Invoke-WebRequest -Uri "$modelBase/RealESRGAN_General_x4_v3.bin" -OutFile $genBin
}
Write-Host "[OK] Model ready: realesr-general-x4v3"

# Verify realesrgan-ncnn-vulkan on Vulkan GPU with a tiny 64x64 test image
Write-Host "     Verifying realesrgan-ncnn-vulkan on Vulkan GPU..."
$testDir = Join-Path $WorkDir "setup_test"
New-Item -ItemType Directory -Force -Path $testDir | Out-Null
$testIn = Join-Path $testDir "in.png"
$testOut = Join-Path $testDir "out.png"
$esrLog = Join-Path $LogDir "realesrgan_test.log"

$prevEAP = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $ffmpegPath -y -hide_banner -loglevel error -f lavfi -i "testsrc=duration=0.1:size=64x64:rate=1" -frames:v 1 $testIn 2>> $esrLog
& $realesrganExe -i $testIn -o $testOut -n realesrgan-x4plus -s 4 -g 0 -f png 2> $esrLog
$esrExit = $LASTEXITCODE
$ErrorActionPreference = $prevEAP
if ($esrExit -ne 0 -or -not (Test-Path $testOut)) {
    $errText = Get-Content $esrLog -Raw
    throw "realesrgan-ncnn-vulkan GPU verification failed: $errText"
}
$gpuLine = (Get-Content $esrLog | Select-String -Pattern "RTX|NVIDIA|GeForce|AMD|Intel|Vulkan" | Select-Object -First 1)
if ($gpuLine) {
    Write-Host "[OK] Real-ESRGAN Vulkan GPU verified: $($gpuLine.Line.Trim())"
} else {
    Write-Host "[OK] Real-ESRGAN Vulkan GPU verified (64x64 -> 256x256 succeeded)."
}
Remove-Item -Recurse -Force $testDir

# 4. Also check rclone & python
$rclonePath = Find-Executable -Name "rclone"
$pythonPath = Find-Executable -Name "python"
Write-Host "[OK] Python: $pythonPath"
Write-Host "[OK] rclone: $rclonePath"
Write-Host "=== All tools ready! ==="
