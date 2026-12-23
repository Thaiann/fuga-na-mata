// Controles do jogador. O resto do jogo só conhece o que ler() devolve;
// o toque do celular (js/toque.js) vira os mesmos comandos das teclas.

import { criarToque } from './toque.js';

const ACOES = {
    ArrowLeft: 'esquerda',
    ArrowRight: 'direita',
    ArrowUp: 'pulo',
    ArrowDown: 'abaixar',
    Space: 'pulo',
    Enter: 'recomecar',
    NumpadEnter: 'recomecar',
    KeyP: 'pausar',
};

// tela: onde os dedos valem; sem ela, só as teclas. relogio e lugar: os do js/toque.js.
export function criarControles(alvo = window, tela = null, { relogio, lugar } = {}) {
    const toque = tela && criarToque(tela, relogio, lugar);
    const apertadas = new Set();
    const tocadas = new Set();           // desde a última leitura: o toque mais curto que um quadro também conta
    let pular = false;
    let abaixou = false;
    let recomecar = false;
    let pausar = false;

    alvo.addEventListener('keydown', evento => {
        const acao = ACOES[evento.code];
        if (!acao || evento.ctrlKey || evento.altKey || evento.metaKey) return;
        // Num botão focado, Enter e espaço são do navegador: acionam o botão.
        if ((acao === 'pulo' || acao === 'recomecar') && evento.target instanceof HTMLButtonElement) return;
        evento.preventDefault();         // seta e espaço não rolam a página
        // Segurar a tecla não repete o pulo.
        if (acao === 'pulo' && !evento.repeat) pular = true;
        // Pulo e abaixar no mesmo quadro: vale o último. O movimento já prefere o pulo; aqui, abaixar desiste dele.
        if (acao === 'abaixar' && !evento.repeat) [abaixou, pular] = [true, false];
        if (acao === 'recomecar' && !evento.repeat) recomecar = true;
        if (acao === 'pausar' && !evento.repeat) pausar = true;
        apertadas.add(acao);
        tocadas.add(acao);
    });
    alvo.addEventListener('keyup', evento => apertadas.delete(ACOES[evento.code]));
    // Ao trocar de janela, o keyup não chega: solta tudo.
    alvo.addEventListener('blur', () => {
        apertadas.clear();
        tocadas.clear();
        toque?.soltar();
        [pular, abaixou, recomecar, pausar] = [false, false, false, false];
    });

    return {
        // direcao: -1 esquerda, 0, 1 direita. abaixar: verdadeiro enquanto apertado. pular, abaixou, recomecar e pausar: verdadeiros uma vez por toque.
        ler() {
            const vale = acao => Number(apertadas.has(acao) || tocadas.has(acao));
            const dedos = toque?.ler();
            const comandos = {
                direcao: vale('direita') - vale('esquerda') || (dedos?.direcao ?? 0),
                abaixar: vale('abaixar') > 0 || Boolean(dedos?.abaixar),
                pular: pular || Boolean(dedos?.pular),
                abaixou: abaixou || Boolean(dedos?.abaixou),
                recomecar,
                pausar,
            };
            tocadas.clear();
            [pular, abaixou, recomecar, pausar] = [false, false, false, false];
            return comandos;
        },
    };
}
