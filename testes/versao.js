// Testes da versão dos arquivos ("?v=" no index.html): sem ela, o github.io mistura arquivos novos e antigos do cache.

const COMO = 'rode ferramentas/trocar-versao.ps1';

async function ler(arquivo) {
    const resposta = await fetch(arquivo, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`${arquivo} não existe: ${COMO}`);
    return (await resposta.text()).replaceAll('\r', '');
}

async function versaoDe(texto) {
    const resumo = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return [...new Uint8Array(resumo)].map(byte => byte.toString(16).padStart(2, '0')).join('').slice(0, 8);
}

async function lerPagina() {
    const pagina = new DOMParser().parseFromString(await ler('index.html'), 'text/html');
    const mapa = JSON.parse(pagina.querySelector('script[type=importmap]').textContent).imports;
    const principal = pagina.querySelector('script[type=module]').getAttribute('src');
    return { mapa, principal, estilo: pagina.querySelector('link[rel=stylesheet]').getAttribute('href') };
}

export default function registrar({ teste, igual }) {
    teste('versão: cada arquivo do jogo é pedido com a versão do que está nele', async () => {
        const { mapa, principal, estilo } = await lerPagina();
        for (const [nome, endereco] of [...Object.entries(mapa), ...[principal, estilo].map(e => [e.split('?')[0], e])]) {
            igual(endereco, `${nome}?v=${await versaoDe(await ler(nome))}`, `${COMO}:`);
        }
    });

    teste('versão: todo arquivo que o jogo importa está no mapa', async () => {
        const { mapa, principal } = await lerPagina();
        const base = new URL('.', location.href).href;
        const vistos = new Set();
        const visitar = async arquivo => {
            if (vistos.has(arquivo)) return;
            vistos.add(arquivo);
            for (const [, importado] of (await ler(arquivo)).matchAll(/^(?:import|export|\})[^;'"]*?(?:from )?['"](\.[^'"]+)['"]/gm)) {
                const nome = `./${new URL(importado, new URL(arquivo, base)).href.slice(base.length)}`;
                igual(nome in mapa, true, `${nome} (de ${arquivo}), ${COMO}:`);
                await visitar(nome);
            }
        };
        await visitar(principal.split('?')[0]);
        igual(vistos.has('./bibliotecas/three/three.core.js'), true, 'chegou até a biblioteca:');
        // O mapa também não guarda sobra: um arquivo apagado ou que o jogo não usa mais.
        igual(Object.keys(mapa).filter(nome => !vistos.has(nome)), [], 'sobra no mapa:');
    });
}
