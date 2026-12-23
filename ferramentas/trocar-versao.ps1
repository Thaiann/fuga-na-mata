# Poe no index.html a versao de cada arquivo do jogo ("?v=..."), para o navegador nao misturar arquivos novos com antigos do cache.
# A versao e o comeco do SHA-256 do arquivo: so muda a de quem mudou, e rodar de novo sem mudanca nao altera nada.
# O testes/versao.js acusa versao velha ou arquivo fora do mapa. Uso, depois de mexer em js/, css/ ou bibliotecas/:
#   powershell -NoProfile -ExecutionPolicy Bypass -File ferramentas/trocar-versao.ps1
# Arquivo so em ASCII de proposito: o PowerShell 5.1 le .ps1 sem BOM como ANSI.

$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$utf8 = [Text.UTF8Encoding]::new($false)
$sha = [Security.Cryptography.SHA256]::Create()

# So das paginas de conferencia, ou chamado direto pelo index.html: fora do mapa.
$foraDoMapa = 'principal.js', 'estilo.js', 'modelos.js'

function Get-ComVersao([string]$arquivo) {
    # Sem o CR: o Git pode trocar o fim de linha, e a versao tem de ser a mesma.
    $texto = [IO.File]::ReadAllText((Join-Path $raiz $arquivo), $utf8).Replace("`r", '')
    $hash = [BitConverter]::ToString($sha.ComputeHash($utf8.GetBytes($texto))).Replace('-', '').ToLower()
    return "${arquivo}?v=$($hash.Substring(0, 8))"
}

$modulos = @('bibliotecas/three/three.core.js', 'bibliotecas/three/three.module.js') +
    (Get-ChildItem (Join-Path $raiz 'js') -Filter *.js -File | Sort-Object Name |
        Where-Object { $foraDoMapa -notcontains $_.Name } | ForEach-Object { "js/$($_.Name)" })
$entradas = ($modulos | ForEach-Object { "        `"./$_`": `"./$(Get-ComVersao $_)`"" }) -join ",`n"
$mapa = "<script type=`"importmap`">`n    { `"imports`": {`n$entradas`n    } }`n    </script>"

$pagina = Join-Path $raiz 'index.html'
$antes = [IO.File]::ReadAllText($pagina, $utf8)
$fim = if ($antes.Contains("`r`n")) { "`r`n" } else { "`n" }
$depois = [regex]::Replace($antes, '<script type="importmap">[\s\S]*?</script>', $mapa.Replace("`n", $fim))
foreach ($arquivo in 'css/jogo.css', 'js/principal.js') {
    $depois = [regex]::Replace($depois, "`"$([regex]::Escape($arquivo))(\?v=\w+)?`"", "`"$(Get-ComVersao $arquivo)`"")
}

if ($depois -ceq $antes) { Write-Output 'Versoes ja em dia.'; exit 0 }
[IO.File]::WriteAllText($pagina, $depois, $utf8)
Write-Output 'Versoes atualizadas no index.html.'
exit 0
