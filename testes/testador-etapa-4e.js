// Testes escritos pelo subagente testador na etapa 4E: toques no mesmo quadro, recorde com valores estranhos,
// erro solto durante a carga e o laguinho seguido de cada tipo de fileira em alta velocidade.

import { criarControles } from '../js/controles.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPista } from '../js/pista.js';
import { CHAVE, criarRecorde } from '../js/recorde.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

function montar() {
    const alvo = new EventTarget();
    const tecla = (tipo, code, extra = {}) => alvo.dispatchEvent(new KeyboardEvent(tipo, { code, cancelable: true, ...extra }));
    return { alvo, tecla, controles: criarControles(alvo) };
}

// Abre o jogo de verdade num quadro, com um erro solto (de fora do jogo) no meio da carga, e diz se o aviso ficou na tela.
async function abrirComErroSolto(erroSolto) {
    const original = await (await fetch('index.html')).text();
    const quadro = document.createElement('iframe');
    quadro.style.cssText = 'width: 320px; height: 240px';
    quadro.srcdoc = original.replace('</body>', () => `<script>${erroSolto}</script></body>`);
    document.body.append(quadro);
    try {
        // O placar pronto (aria-valuemax) quer dizer que o jogo abriu.
        for (let i = 0; i < 100; i++) {
            await new Promise(resolver => setTimeout(resolver, 50));
            const pagina = quadro.contentDocument;
            if (pagina.querySelector('#medidor')?.hasAttribute('aria-valuemax')) {
                igualAberto(pagina);
                return !pagina.querySelector('#falha').hidden;
            }
        }
        throw new Error('o jogo não abriu em 5 s');
    } finally {
        quadro.remove();
    }
}

function igualAberto(pagina) {
    if (!pagina.querySelector('#erro').hidden) throw new Error('o 3D não abriu neste navegador');
}

export default function registrar({ teste, igual }) {
    teste('testador: várias setas no mesmo quadro, e o toque curto com a outra seta segurada', () => {
        const { tecla, controles } = montar();
        const direcoes = () => [controles.ler().direcao, controles.ler().direcao];
        const tocar = code => { tecla('keydown', code); tecla('keyup', code); };
        tocar('ArrowLeft');
        tocar('ArrowRight');
        igual(direcoes(), [0, 0], 'as duas:');
        tocar('ArrowLeft');
        tocar('ArrowLeft');
        igual(direcoes(), [-1, 0], 'a mesma, duas vezes:');
        tecla('keydown', 'ArrowRight');
        igual(direcoes(), [1, 1], 'segurada:');
        tocar('ArrowLeft');
        igual(direcoes(), [0, 1], 'toque na outra:');
        tecla('keyup', 'ArrowRight');
        igual(direcoes(), [0, 0], 'soltou:');
    });

    teste('testador: seta segurada ao trocar de janela solta, e volta com a repetição da tecla', () => {
        const { alvo, tecla, controles } = montar();
        tecla('keydown', 'ArrowLeft');
        alvo.dispatchEvent(new Event('blur'));
        igual(controles.ler().direcao, 0);
        tecla('keydown', 'ArrowLeft', { repeat: true });
        igual([controles.ler().direcao, controles.ler().direcao], [-1, -1], 'repetição:');
        tecla('keyup', 'ArrowLeft', { ctrlKey: true });
        igual(controles.ler().direcao, 0, 'soltou com Ctrl:');
    });

    teste('testador: a seta para o lado funciona com um botão focado', () => {
        const alvo = document.createElement('div');
        const controles = criarControles(alvo);
        const botao = alvo.appendChild(document.createElement('button'));
        for (const tipo of ['keydown', 'keyup']) botao.dispatchEvent(new KeyboardEvent(tipo, { code: 'ArrowLeft', bubbles: true }));
        igual([controles.ler().direcao, controles.ler().direcao], [-1, 0]);
    });

    teste('testador: tempo inválido não vira recorde, e valor adulterado por outra aba não apaga o desta', () => {
        const itens = new Map([[CHAVE, '30']]);
        const recorde = criarRecorde(() => ({ getItem: chave => itens.get(chave) ?? null, setItem: (chave, valor) => itens.set(chave, valor) }));
        for (const tempo of [NaN, undefined, -5, 0, 0.9]) {
            recorde.registrar(tempo);
            igual([recorde.melhor, recorde.novo, itens.get(CHAVE)], [30, false, '30'], `${tempo}:`);
        }
        itens.set(CHAVE, '999999999');
        recorde.registrar(20);
        igual([recorde.melhor, recorde.novo], [30, false], 'outra aba adulterada:');
        recorde.registrar(31);
        igual([recorde.melhor, recorde.novo, itens.get(CHAVE)], [31, true, '31'], 'melhorou:');
    });

    teste('testador: erro solto durante a carga não deixa o aviso de falha por cima do jogo que abriu', async () => {
        igual(await abrirComErroSolto(''), false, 'sem erro:');
        igual(await abrirComErroSolto('throw new Error("de propósito, no teste");'), false, 'aviso na tela com o jogo aberto:');
    });

    teste('testador: descartar com distâncias estranhas não estraga a pista nem os obstáculos', () => {
        for (const estranha of [NaN, undefined, -Infinity, -50, 0]) {
            const [inteira, pista] = [criarPista(9), criarPista(9)];
            const [todos, obstaculos] = [criarObstaculos(9), criarObstaculos(9)];
            pista.descartarAntesDe(estranha);                    // antes de qualquer ponto
            pista.ponto(400);
            obstaculos.entre(0, 400);
            pista.descartarAntesDe(estranha);
            obstaculos.descartarAntesDe(estranha);
            igual([pista.ponto(0), pista.ponto(1000)], [inteira.ponto(0), inteira.ponto(1000)], `pista, ${estranha}:`);
            igual(obstaculos.entre(0, 1000), todos.entre(0, 1000), `obstáculos, ${estranha}:`);
        }
    });

    teste('testador: até os 8 minutos, depois do laguinho, todo tipo de fileira vem com 1 s ou mais', () => {
        const quantos = { galho: 0, bicho: 0, coruja: 0, laguinho: 0, moita: 0 };
        for (let semente = 0; semente < 60; semente++) {
            const lista = criarObstaculos(semente * 6151 + 5).entre(0, distanciaAos(480));
            const fileiras = [...Map.groupBy(lista, ({ s }) => s).values()];
            for (let i = 1; i < fileiras.length; i++) {
                if (!fileiras[i - 1].some(({ tipo }) => tipo === 'laguinho')) continue;
                const [{ s, tipo }] = fileiras[i];
                quantos[tipo]++;
                const tempo = (s - fileiras[i - 1][0].s) / velocidadeDaTrilha(s);
                if (tempo < 1 - 0.02) throw new Error(`semente ${semente * 6151 + 5}, ${tipo} em ${s} m: ${tempo} s`);
            }
        }
        igual(Object.values(quantos).every(vezes => vezes > 50), true, `${JSON.stringify(quantos)}:`);
    });
}
