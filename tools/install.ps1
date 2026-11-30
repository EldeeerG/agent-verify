# Pasang skill agent-verify sebagai junction ~/.claude/skills/agent-verify -> <project>/skill.
$target = (Resolve-Path (Join-Path $PSScriptRoot '..\skill')).Path
$link = Join-Path $HOME '.claude\skills\agent-verify'

if (Test-Path $link) {
    $item = Get-Item $link -Force
    if ($item.LinkType -eq 'Junction' -and @($item.Target) -contains $target) {
        Write-Output "sudah terpasang: $link -> $target"
        exit 0
    }
    Write-Error "$link sudah ada dan tidak menunjuk ke $target. Periksa isinya, pindahkan atau hapus sendiri, lalu jalankan lagi."
    exit 1
}

New-Item -ItemType Junction -Path $link -Target $target | Out-Null
Write-Output "terpasang: $link -> $target"
