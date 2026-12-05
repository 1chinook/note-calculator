param(
    [switch]$NoBrowser,
    [switch]$StopOnly
)

$ErrorActionPreference = 'Stop'
try {
    [Console]::InputEncoding = [System.Text.Encoding]::UTF8
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
} catch {}

$ProjectName = 'not-hesaplama'
$OpenUrl = 'http://localhost:3003'
$ProjectDir = $PSScriptRoot
. (Join-Path (Split-Path -Parent $ProjectDir) '.araclar\launcher-common.ps1')

function Test-CurrentProjectServer {
    param([string]$Revision)
    try {
        foreach ($file in @('index.html', 'app.js', 'styles.css')) {
            $request = [Net.HttpWebRequest]::Create("http://127.0.0.1:3003/${file}?v=$Revision")
            $request.Proxy = $null
            $request.Timeout = 1500
            $request.ReadWriteTimeout = 1500
            $request.AllowAutoRedirect = $false
            $response = $request.GetResponse()
            try {
                $hash = (Get-FileHash -InputStream $response.GetResponseStream()).Hash
                if ($hash -ne (Get-FileHash -LiteralPath (Join-Path $ProjectDir $file)).Hash) { return $false }
            } finally { $response.Dispose() }
        }
        return $true
    } catch { return $false }
}

function Resolve-WorkingPython {
    $candidates = @()
    $pyCmd = Get-Command python.exe -ErrorAction SilentlyContinue
    if ($pyCmd) { $candidates += @{ Exe = $pyCmd.Source; Prefix = @() } }
    $pyLauncher = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($pyLauncher) { $candidates += @{ Exe = $pyLauncher.Source; Prefix = @('-3') } }
    foreach ($glob in @("$env:LOCALAPPDATA\Programs\Python\Python*\python.exe", "C:\Python*\python.exe")) {
        foreach ($match in (Get-Item -Path $glob -ErrorAction SilentlyContinue)) {
            $candidates += @{ Exe = $match.FullName; Prefix = @() }
        }
    }

    foreach ($cand in $candidates) {
        $prevEap = $ErrorActionPreference
        try {
            $ErrorActionPreference = 'Continue'
            $argsList = @($cand.Prefix) + @('-c', 'import http.server, sys; sys.exit(0)')
            & $cand.Exe @argsList *> $null
            if ($LASTEXITCODE -eq 0) { return $cand }
        } catch {
        } finally { $ErrorActionPreference = $prevEap }
    }
    return $null
}

try {
    Write-Host "=== $ProjectName ===" -ForegroundColor Cyan

    if ($StopOnly) {
        Stop-PortProcess -Port 3003
        Write-Host "[OK] $ProjectName durduruldu (Port: 3003)." -ForegroundColor Green
        exit 0
    }

    $revision = [Guid]::NewGuid().ToString('N')
    $OpenUrl = "$OpenUrl/?v=$revision"
    if ((Test-TcpPort -Port 3003) -and (Test-CurrentProjectServer $revision)) {
        Write-Host "[Hazir] Guncel proje sunuluyor: $OpenUrl"
        if (-not $NoBrowser) { Start-Process $OpenUrl }
        exit 0
    }
    Stop-PortProcess -Port 3003

    $pythonInfo = Resolve-WorkingPython
    $startCmd = $null

    if ($null -ne $pythonInfo) {
        $prefixStr = ($pythonInfo.Prefix -join ' ').Trim()
        $startCmd = if ($prefixStr) { "`"$($pythonInfo.Exe)`" $prefixStr -m http.server 3003 --bind 127.0.0.1" } else { "`"$($pythonInfo.Exe)`" -m http.server 3003 --bind 127.0.0.1" }
        Write-Host "[Sunucu] Python http.server kullanilacak." -ForegroundColor Gray
    } else {
        $nodeCmd = Get-Command node.exe -ErrorAction SilentlyContinue
        if ($nodeCmd) {
            $nodeStaticJs = @'
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = process.cwd();
const port = Number(process.env.PORT || 3003);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json"
};
http.createServer((req, res) => {
  const reqPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const rel = reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, "");
  const full = path.resolve(root, rel);
  const check = path.relative(root, full);
  if (check.startsWith("..") || path.isAbsolute(check)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "Content-Type": mime[path.extname(full).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("Not Hesaplama: http://127.0.0.1:" + port));
'@
            $jsB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($nodeStaticJs))
            $startCmd = "`"$($nodeCmd.Source)`" -e `"eval(Buffer.from('$jsB64','base64').toString('utf8'))`""
            Write-Host "[Sunucu] Calisan Python bulunamadi; yerlesik Node.js statik sunucu kullanilacak." -ForegroundColor Gray
        } else {
            $npxCmd = Get-Command npx.cmd -ErrorAction SilentlyContinue
            if (-not $npxCmd) { throw "Statik HTML sunucusu baslatmak icin Python, Node.js veya npx bulunamadi." }
            $startCmd = "call `"$($npxCmd.Source)`" --yes serve -l tcp://127.0.0.1:3003 ."
        }
    }

    $svc = @{
        Name         = 'Not Hesaplama Static Web'
        Port         = 3003
        WorkDir      = $ProjectDir
        HealthUrl    = 'http://127.0.0.1:3003/'
        TimeoutSec   = 30
        StartCommand = $startCmd
    }

    $item = Start-HiddenService -Service $svc
    Write-Host "[Bekleniyor] $($svc.Name) saglik kontrolu ($($svc.HealthUrl))..." -ForegroundColor Cyan
    Wait-ServiceReady -Name $svc.Name -Port $svc.Port -HealthUrl $svc.HealthUrl -TimeoutSec $svc.TimeoutSec -WrapperProcess $item.Process -LogFile $item.LogFile
    Write-Host "[Hazir] $($svc.Name) -> $($svc.HealthUrl)" -ForegroundColor Green

    if (-not (Test-CurrentProjectServer $revision)) { throw 'Sunulan dosyalar proje klasoruyle eslesmiyor.' }
    if (-not $NoBrowser) {
        Write-Host "[Tarayici] Aciliyor: $OpenUrl" -ForegroundColor Cyan
        Start-Process $OpenUrl
    }
    exit 0
} catch {
    Write-Host "[HATA] $($_.Exception.Message)" -ForegroundColor Red
    if (-not $NoBrowser -and [Environment]::UserInteractive -and -not [Console]::IsInputRedirected) {
        try { $null = Read-Host 'Cikmak icin Enter tusuna basin' } catch {}
    }
    exit 1
}
