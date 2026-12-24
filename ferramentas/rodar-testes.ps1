# Roda o testes.html no Chrome sem janela (headless) e mostra o resumo e as falhas.
# Pelo WAMP; em projeto com PHP (existe ferramentas/servir.ps1), por um servidor proprio do PHP atual, que ele liga e encerra.
# Usado pelo hook Stop global, pelo /fechar-etapa e a mao:  powershell -File ferramentas/rodar-testes.ps1
# So um arquivo de testes/ (com ou sem .js):  powershell -File ferramentas/rodar-testes.ps1 -So exemplo
# Sem -So, a bateria se divide: cada arquivo da lista ARQUIVOS roda na propria pagina, ate $JUNTOS ao mesmo tempo, e o script soma.
# Teto de tempo (-Teto, em segundos; padrao 105: a bateria leva mais de 1 minuto, e o hook Stop para aos 120): passou dele, encerra o navegador e diz em qual teste parou.
# -Endereco e de uso interno: a bateria passa as partes o servidor que ela ja abriu.
# Codigo de saida: 0 = tudo verde; 1 = teste falhou, a pagina quebrou ou passou do teto;
# 2 = nao deu para rodar (sem Chrome, o WAMP desligado / Apache sem o alias, o PHP atual nao abriu, ou o arquivo do -So nao existe).
# Arquivo so em ASCII de proposito: o PowerShell 5.1 le .ps1 sem BOM como ANSI.

param([string]$So = '', [int]$Teto = 105, [string]$Endereco = '')

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$parte = [bool]$Endereco
if (-not $parte) { $Endereco = 'http://localhost/fuga-na-mata/testes.html' }
$abrir = $Endereco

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
if (-not $parte -and (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'servir.ps1'))) {
    $php = 'C:\ferramentas\php\php.exe'
    if (-not (Test-Path -LiteralPath $php -PathType Leaf)) {
        Write-Output "Testes nao rodados: falta o PHP atual em $php."
        exit 2
    }
    $ouvinte = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $ouvinte.Start()
    $porta = $ouvinte.LocalEndpoint.Port
    $ouvinte.Stop()
    $Endereco = "http://127.0.0.1:$porta/testes.html"
    $abrir = "o testes.html pelo ferramentas/servir.ps1"
    $servidor = Start-Process $php -ArgumentList "-S 127.0.0.1:$porta -t `"$(Split-Path $PSScriptRoot -Parent)`"" -PassThru -WindowStyle Hidden
}

try {  # o finally do fim encerra o servidor, tambem nos exit
    if ($servidor) {
        $abriu = $false
        foreach ($i in 1..20) {
            try { Invoke-WebRequest $Endereco -UseBasicParsing -TimeoutSec 3 -Method Head | Out-Null; $abriu = $true; break } catch { Start-Sleep -Milliseconds 250 }
            if ($servidor.HasExited) { break }
        }
        if (-not $abriu) {
            Write-Output "Testes nao rodados: o servidor do PHP atual nao abriu $Endereco."
            exit 2
        }
    } else {
        try {
            Invoke-WebRequest $Endereco -UseBasicParsing -TimeoutSec 3 -Method Head | Out-Null
        } catch {
            Write-Output "Testes nao rodados: $Endereco nao respondeu (o WAMP esta ligado e o Apache foi reiniciado depois do alias?)."
            exit 2
        }
    }

    $utf8 = [Text.UTF8Encoding]::new($false)

    # Le um arquivo que outro processo ainda pode ter aberto.
    function Read-Compartilhado([string] $caminho) {
        if (-not (Test-Path -LiteralPath $caminho)) { return '' }
        $fluxo = [IO.File]::Open($caminho, 'Open', 'Read', 'ReadWrite')
        try { return [IO.StreamReader]::new($fluxo, $utf8).ReadToEnd() } finally { $fluxo.Dispose() }
    }

    # A bateria inteira: este mesmo script, com -So, para cada arquivo da lista ARQUIVOS do testes.html.
    $JUNTOS = 4
    if (-not $So) {
        $fonte = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '..\testes.html'))
        $lista = [regex]::Match($fonte, '(?s)const ARQUIVOS = \[(.*?)\];').Groups[1].Value -replace '//[^\r\n]*', ''
        $nomes = @([regex]::Matches($lista, '["'']([^"'']+)["'']') | ForEach-Object { $_.Groups[1].Value })
        if ($nomes.Count -eq 0) {
            Write-Output 'Testes sem lista: ARQUIVOS nao foi achada no testes.html, ou esta vazia.'
            exit 1
        }
        # Arquivo de testes esquecido fora da lista nunca rodaria: conta como falha.
        $fora = @(Get-ChildItem (Join-Path $PSScriptRoot '..\testes') -Filter *.js |
            Where-Object { $nomes -notcontains $_.BaseName } | ForEach-Object { $_.Name })
        if ($fora.Count -gt 0) {
            Write-Output "Fora da lista ARQUIVOS do testes.html: $($fora -join ', ')"
            exit 1
        }
        # Os do fim da lista costumam ser os mais demorados: comecam antes.
        [array]::Reverse($nomes)
        $fila = [Collections.Generic.Queue[string]]::new([string[]]$nomes)
        $rodando = @()
        $perfis = @()
        $passaram = 0
        $total = 0
        $incompletos = 0
        $codigo = 0
        $inicio = Get-Date
        while ($fila.Count -gt 0 -or $rodando.Count -gt 0) {
            $resta = [int]($Teto - ((Get-Date) - $inicio).TotalSeconds)
            if ($resta -le 0 -and $fila.Count -gt 0) {
                Write-Output "Passou do teto de $Teto s; nao rodaram: $($fila -join ', ')"
                $incompletos += $fila.Count
                $fila.Clear()
                $codigo = 1
            }
            while ($fila.Count -gt 0 -and $rodando.Count -lt $JUNTOS) {
                $nome = $fila.Dequeue()
                $arquivo = Join-Path $env:TEMP "testes-fuga-na-mata-parte-$PID-$nome.txt"
                $filho = Start-Process powershell -PassThru -WindowStyle Hidden -RedirectStandardOutput $arquivo `
                    -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -So `"$nome`" -Teto $resta -Endereco $Endereco"
                $null = $filho.Handle # sem isto, o ExitCode vem vazio
                $perfis += Join-Path $env:TEMP "testes-fuga-na-mata-$($filho.Id)"
                $rodando += [pscustomobject]@{ Nome = $nome; Processo = $filho; Arquivo = $arquivo }
            }
            Start-Sleep -Milliseconds 200
            foreach ($pronta in @($rodando | Where-Object { $_.Processo.HasExited })) {
                $texto = Read-Compartilhado $pronta.Arquivo
                Remove-Item -LiteralPath $pronta.Arquivo -Force -ErrorAction SilentlyContinue
                $conta = [regex]::Match($texto, '(\d+) de (\d+) passaram')
                $passaram += [int]("0" + $conta.Groups[1].Value)
                $total += [int]("0" + $conta.Groups[2].Value)
                if (-not $conta.Success) { $incompletos++ }
                # Codigo de erro, ou sem a conta: nao esta verde.
                if ($pronta.Processo.ExitCode -ne 0 -or -not $conta.Success) {
                    Write-Output "[$($pronta.Nome)] $($texto.Trim())"
                    if ($pronta.Processo.ExitCode -ne 2) { $codigo = 1 } elseif ($codigo -eq 0) { $codigo = 2 }
                }
                $rodando = @($rodando | Where-Object { $_ -ne $pronta })
            }
        }
        # Uma parte pode ter herdado o arquivo aberto de outra, ou o navegador ter demorado a soltar o perfil: limpa de novo no fim.
        $perfis | Where-Object { Test-Path -LiteralPath $_ } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
        Get-ChildItem $env:TEMP -Filter "testes-fuga-na-mata-parte-$PID-*.txt" | Remove-Item -Force -ErrorAction SilentlyContinue
        Write-Output "Testes: $passaram de $total passaram ($($nomes.Count) arquivos$(if ($incompletos) { "; $incompletos sem terminar" }))"
        exit $codigo
    }

    # Perfil temporario proprio: nao mexe no navegador do usuario, mesmo se estiver aberto.
    $perfil = Join-Path $env:TEMP "testes-fuga-na-mata-$PID"
    # Log do navegador, com o console da pagina: "[teste] nome" antes de cada teste, "[falhou] ..." e "[resumo] ..." no fim.
    # Apagado no fim, menos o de uma rodada que nao chegou ao resumo.
    $log = Join-Path $env:TEMP "testes-fuga-na-mata-$PID.log"

    # O que a pagina escreveu no console com esta marca, na ordem.
    function Get-DoConsole([string] $marca) {
        @([regex]::Matches((Read-Compartilhado $log), "(?s)CONSOLE:\d+\] `"\[$marca\] (.*?)`", source:") |
            ForEach-Object { $_.Groups[1].Value })
    }

    # Relogio de verdade, sem --virtual-time-budget: com o virtual, a pagina as vezes parava no meio dos testes.
    # --remote-debugging-port=0 mantem o navegador aberto ate este script encerra-lo.
    $url = "${Endereco}?t=$(Get-Date -Format yyyyMMddHHmmss)&so=$So"
    $argumentos = "--headless=new --disable-gpu --no-first-run --user-data-dir=`"$perfil`" " +
        "--enable-logging=stderr --v=0 --remote-debugging-port=0 `"$url`""
    $motivo = ''
    $inicio = Get-Date
    try {
        $processo = Start-Process $chrome -ArgumentList $argumentos -PassThru -WindowStyle Hidden -RedirectStandardError $log
        while ((Get-DoConsole 'resumo').Count -eq 0) {
            Start-Sleep -Milliseconds 300
            if (((Get-Date) - $inicio).TotalSeconds -ge $Teto) { $motivo = "passou do teto de $Teto s"; break }
            if ($processo.HasExited) { $motivo = 'o navegador fechou antes do fim'; break }
            # Erro de sintaxe ou de import: nenhum teste chega a comecar.
            if ((Get-DoConsole 'teste').Count -eq 0 -and (Read-Compartilhado $log) -match '"(Uncaught [^\r\n]*)", source:') {
                $motivo = "um .js deu erro ao carregar: $($Matches[1])"
                break
            }
        }
    } finally {
        # Encerra o navegador desta rodada (so os processos com o perfil dela).
        Get-CimInstance Win32_Process -Filter "Name='$(Split-Path $chrome -Leaf)'" |
            Where-Object { $_.CommandLine -and $_.CommandLine.Contains($perfil) } |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        # Ele demora para soltar os arquivos do perfil, ainda mais com a maquina ocupada (ate 9 s).
        for ($i = 0; $i -lt 30 -and (Test-Path -LiteralPath $perfil); $i++) {
            Start-Sleep -Milliseconds 300
            Remove-Item -LiteralPath $perfil -Recurse -Force -ErrorAction SilentlyContinue
        }
    }

    if ($motivo) {
        $iniciados = Get-DoConsole 'teste'
        Write-Output "Testes encerrados: $motivo. $($iniciados.Count) testes comecaram; a pagina parou em: $($iniciados | Select-Object -Last 1)"
        Write-Output "Abra $abrir, ou veja o log do navegador: $log"
        exit 1
    }
    $resumo = Get-DoConsole 'resumo' | Select-Object -First 1
    $falhas = @(Get-DoConsole 'falhou')
    Remove-Item -LiteralPath $log -Force -ErrorAction SilentlyContinue

    Write-Output "Testes (so $So): $resumo"
    # Zero testes tambem nao e verde.
    if ($falhas.Count -gt 0 -or $resumo -notmatch '^([1-9]\d*) de \1 passaram$') {
        $falhas | Select-Object -First 15 | Write-Output
        exit 1
    }
    exit 0
} finally {
    if ($servidor -and -not $servidor.HasExited) { Stop-Process -Id $servidor.Id -Force -ErrorAction SilentlyContinue }
}
