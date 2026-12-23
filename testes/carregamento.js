// Testes do aviso de falha ao carregar: a página do jogo de verdade, num quadro escondido, com o arquivo do jogo trocado.

const modulo = codigo => `data:text/javascript,${encodeURIComponent(codigo)}`;
const endereco = arquivo => new URL(`js/${arquivo}`, location.href).href;

// Abre o index.html com outro arquivo no lugar do js/principal.js e diz o que ficou na tela.
async function abrir(arquivo, mudar = html => html) {
    const original = await (await fetch('index.html')).text();
    const html = mudar(original.replace(/"js\/principal\.js[^"]*"/, () => `"${arquivo}"`));
    if (html === original) throw new Error('o index.html não chama mais o js/principal.js');
    const quadro = document.createElement('iframe');
    quadro.hidden = true;
    quadro.srcdoc = html;
    try {
        await new Promise(resolver => {
            quadro.onload = resolver;                // só depois de tentar todos os arquivos
            document.body.append(quadro);
        });
        const naTela = id => !quadro.contentDocument.querySelector(id).hidden;
        return { carregando: naTela('#carregando'), falha: naTela('#falha') };
    } finally {
        quadro.remove();
    }
}

export default function registrar({ teste, igual }) {
    teste('carregamento: arquivo que falta ou tem erro troca o "Carregando…" pelo aviso', async () => {
        const casos = {
            'falta o principal': 'js/nao-existe.js',
            'falta um que ele usa': modulo(`import '${endereco('nao-existe.js')}';`),
            'falta algo dentro de um arquivo': modulo(`import { naoExiste } from '${endereco('ritmo.js')}';`),
            'arquivo cortado no meio': modulo('function iniciar() {'),
            'erro ao começar': modulo('throw new Error("de propósito, no teste");'),
        };
        for (const [caso, arquivo] of Object.entries(casos)) {
            igual(await abrir(arquivo), { carregando: false, falha: true }, `${caso}:`);
        }
    });

    teste('carregamento: sem falha nos arquivos do jogo, o aviso não aparece', async () => {
        igual(await abrir(modulo('')), { carregando: true, falha: false }, 'ainda carregando:');
        igual(await abrir(modulo(''), html => html.replace('css/jogo.css', 'css/nao-existe.css')),
            { carregando: true, falha: false }, 'só o estilo faltando:');
        igual(await abrir(modulo('document.querySelector("#carregando").hidden = true; throw new Error("de propósito, no teste");')),
            { carregando: false, falha: false }, 'erro com o jogo já aberto:');
    });
}
