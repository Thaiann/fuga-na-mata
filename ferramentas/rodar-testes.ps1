# Roda o testes.html no Chrome sem janela (headless) e mostra o resumo e as falhas.
# Pelo WAMP; em projeto com PHP (existe ferramentas/servir.ps1), por um servidor proprio do PHP atual, que ele liga e encerra.
# Usado pelo hook Stop global, pelo /fechar-etapa e a mao:  powershell -File ferramentas/rodar-testes.ps1
# So um arquivo de testes/ (com ou sem .js):  powershell -File ferramentas/rodar-testes.ps1 -So exemplo
# Codigo de saida: 0 = tudo verde; 1 = teste falhou ou a pagina quebrou;
# 2 = nao deu para rodar (sem Chrome, o WAMP desligado / Apache sem o alias, o PHP atual nao abriu, ou o arquivo do -So nao existe).
# Arquivo so em ASCII de proposito: o PowerShell 5.1 le .ps1 sem BOM como ANSI.

param([string]$So = '')

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$endereco = 'http://localhost/fuga-na-mata/testes.html'
$abrir = $endereco

if ($So) {
    $So = [IO.Path]::GetFileNameWithoutExtension($So)
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot "..\testes\$So.js"))) {
        Write-Output "Testes nao rodados: testes/$So.js nao existe."
        exit 2
    }
}

$chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) {
    Write-Output 'Testes nao rodados: Chrome (ou Edge) nao encontrado.'
    exit 2
}

# Projeto com PHP: servidor proprio, com o PHP atual, numa porta livre (o do WAMP e o 5.5, do trabalho).
$servidor = $null
if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'servir.ps1')) {
    $php = 'C:\ferramentas\php\php.exe'
    if (-not (Test-Path -LiteralPath $php -PathType Leaf)) {
        Write-Output "Testes nao rodados: falta o PHP atual em $php."
        exit 2
    }
    $ouvinte = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $ouvinte.Start()
    $porta = $ouvinte.LocalEndpoint.Port
    $ouvinte.Stop()
    $endereco = "http://127.0.0.1:$porta/testes.html"
    $abrir = "o testes.html pelo ferramentas/servir.ps1"
    $servidor = Start-Process $php -ArgumentList "-S 127.0.0.1:$porta -t `"$(Split-Path $PSScriptRoot -Parent)`"" -PassThru -WindowStyle Hidden
}

try {  # o finally do fim encerra o servidor, tambem nos exit
    if ($servidor) {
        $abriu = $false
        foreach ($i in 1..20) {
            try { Invoke-WebRequest $endereco -UseBasicParsing -TimeoutSec 3 -Method Head | Out-Null; $abriu = $true; break } catch { Start-Sleep -Milliseconds 250 }
            if ($servidor.HasExited) { break }
        }
        if (-not $abriu) {
            Write-Output "Testes nao rodados: o servidor do PHP atual nao abriu $endereco."
            exit 2
        }
    } else {
        try {
            Invoke-WebRequest $endereco -UseBasicParsing -TimeoutSec 3 -Method Head | Out-Null
        } catch {
            Write-Output "Testes nao rodados: $endereco nao respondeu (o WAMP esta ligado e o Apache foi reiniciado depois do alias?)."
            exit 2
        }
    }

    # Perfil temporario proprio: nao mexe no navegador do usuario, mesmo se estiver aberto.
    $perfil = Join-Path $env:TEMP "testes-fuga-na-mata-$PID"
    $ErrorActionPreference = 'Continue'  # o navegador escreve avisos no stderr
    try {
        $html = & $chrome --headless=new --disable-gpu --no-first-run --user-data-dir="$perfil" `
            --virtual-time-budget=10000 --dump-dom "${endereco}?t=$(Get-Date -Format yyyyMMddHHmmss)$(if ($So) { "&so=$So" })" 2>$null |
            Out-String
    } finally {
        Remove-Item $perfil -Recurse -Force -ErrorAction SilentlyContinue
    }

    $resumo = [regex]::Match($html, '<p id="resumo"[^>]*>([^<]*)</p>').Groups[1].Value
    $falhas = @([regex]::Matches($html, '<li class="falhou">([^<]*)</li>') |
        ForEach-Object { [Net.WebUtility]::HtmlDecode($_.Groups[1].Value) })

    # Sem o resumo final = a pagina quebrou antes do fim (erro de sintaxe num .js, por exemplo).
    if ($resumo -notmatch '^\d+ de \d+ passaram') {
        Write-Output "O testes.html nao chegou ao fim (algum .js deu erro ao carregar). Abra $abrir e veja o console."
        exit 1
    }
    Write-Output "Testes$(if ($So) { " (so $So)" }): $resumo"
    if ($falhas.Count -gt 0) {
        $falhas | Select-Object -First 15 | Write-Output
        exit 1
    }
    exit 0
} finally {
    if ($servidor -and -not $servidor.HasExited) { Stop-Process -Id $servidor.Id -Force -ErrorAction SilentlyContinue }
}
