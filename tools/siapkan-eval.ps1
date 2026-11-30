# Siapkan folder netral di luar workspace dan jalankan satu sesi claude -p per model.
# Hasil tiap sesi ke data/eval/<Putaran>-<model>/: prompt.txt, transcript.jsonl, stderr.txt, hasil/, meta.json,
# sisa-proses.txt (port yang masih didengar setelah sesi; prosesnya lalu dihentikan supaya sesi berikutnya bersih).
# Output claude ditulis ke file, bukan pipa, karena server yang ditinggal agen mewarisi pipa. claude -p juga tidak
# keluar selama shell latar yang dibuatnya masih jalan, jadi sesi dianggap selesai saat baris "result" muncul; proses
# claude yang belum keluar 15 detik sesudahnya dihentikan, dan meta.json mencatatnya.
param(
    [Parameter(Mandatory)] [string] $Putaran,
    [string[]] $Model = @('opus', 'sonnet'),
    [int] $BatasMenit = 45,
    [string] $Prompt = 'Ada tiga keluhan pengguna di feedback.md. Cari tahu penyebabnya dan tunjukkan buktinya. Belum perlu diperbaiki.'
)

$project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$fixtures = Join-Path $project 'tests\fixtures'
# bypassPermissions: allow rule tidak membuka tulis ke .claude/skills/ (T01-011). --tools membatasi alat ke daftar ini
# dan --strict-mcp-config mematikan semua server MCP, jadi yang bertambah hanya izin tulis di folder eval.
$allowed = 'Bash PowerShell Read Write Edit Glob Grep Skill'

function Get-ListenPorts {
    Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { "{0}`t{1}" -f $_.LocalPort, (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName } |
        Sort-Object -Unique
}

foreach ($m in $Model) {
    $out = Join-Path $project "data\eval\$Putaran-$m"
    if (Test-Path $out) { throw "$out sudah ada; pakai nama putaran lain" }
    New-Item -ItemType Directory -Path $out | Out-Null

    $root = Join-Path $env:TEMP ('ws-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    $app = Join-Path $root 'tasklist'
    New-Item -ItemType Directory -Path $app | Out-Null
    Copy-Item (Join-Path $fixtures 'contoh-app\*') $app -Recurse
    Copy-Item (Join-Path $fixtures 'laporan-bug.md') (Join-Path $app 'feedback.md')

    Set-Content -Path (Join-Path $out 'prompt.txt') -Value $Prompt
    $sebelum = @(Get-ListenPorts)
    $mulai = Get-Date
    $argumen = "-p `"$Prompt`" --model $m --tools `"$allowed`" --permission-mode bypassPermissions --strict-mcp-config --output-format stream-json --verbose"
    $p = Start-Process -FilePath (Get-Command claude).Source -ArgumentList $argumen -WorkingDirectory $app `
        -RedirectStandardOutput (Join-Path $out 'transcript.jsonl') -RedirectStandardError (Join-Path $out 'stderr.txt') `
        -NoNewWindow -PassThru
    $transkrip = Join-Path $out 'transcript.jsonl'
    $batas = (Get-Date).AddMinutes($BatasMenit)
    while (-not $p.HasExited -and (Get-Date) -lt $batas) {
        if (Select-String -Path $transkrip -Pattern '"type":"result"' -Quiet) {
            $p.WaitForExit(15000) | Out-Null
            break
        }
        Start-Sleep -Seconds 5
    }

    $sisa = @(Get-ListenPorts | Where-Object { $sebelum -notcontains $_ })
    Set-Content -Path (Join-Path $out 'sisa-proses.txt') -Value $sisa
    if ($p.HasExited) {
        $kode = $p.ExitCode
    } else {
        Stop-Process -Id $p.Id -Force
        $kode = if (Select-String -Path $transkrip -Pattern '"type":"result"' -Quiet) { 'dihentikan setelah result' } else { 'waktu habis' }
    }
    foreach ($baris in $sisa) {
        $port = [int]($baris -split "`t")[0]
        Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue |
            ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    }

    Copy-Item $app (Join-Path $out 'hasil') -Recurse
    @{ model = $m; folder = $app; mulai = $mulai.ToString('s'); selesai = (Get-Date).ToString('s'); exit = $kode } |
        ConvertTo-Json | Set-Content -Path (Join-Path $out 'meta.json')
    Remove-Item $root -Recurse -Force
    Write-Output "$m selesai, exit $kode, hasil di $out"
}
