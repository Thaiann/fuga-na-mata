// Testes dos controles, com teclas simuladas num alvo próprio.

import { criarControles } from '../js/controles.js';

function montar() {
    const alvo = new EventTarget();
    const tecla = (tipo, code, extra = {}) => {
        const evento = new KeyboardEvent(tipo, { code, cancelable: true, ...extra });
        alvo.dispatchEvent(evento);
        return evento;
    };
    return { alvo, tecla, controles: criarControles(alvo) };
}

export default function registrar({ teste, igual }) {
    teste('controles: setas movem, e as duas juntas se anulam', () => {
        const { tecla, controles } = montar();
        tecla('keydown', 'ArrowLeft');
        igual(controles.ler().direcao, -1);
        tecla('keydown', 'ArrowRight');
        igual(controles.ler().direcao, 0);
        tecla('keyup', 'ArrowLeft');
        igual(controles.ler().direcao, 1);
    });

    teste('controles: o toque na seta mais curto que um quadro vale por um quadro', () => {
        const { alvo, tecla, controles } = montar();
        for (const [code, direcao] of [['ArrowLeft', -1], ['ArrowRight', 1]]) {
            tecla('keydown', code);
            tecla('keyup', code);
            igual([controles.ler().direcao, controles.ler().direcao], [direcao, 0], code);
        }
        tecla('keydown', 'ArrowLeft');
        tecla('keyup', 'ArrowLeft');
        alvo.dispatchEvent(new Event('blur'));
        igual(controles.ler().direcao, 0, 'trocou de janela logo depois:');
    });

    teste('controles: espaço e seta para cima pulam uma vez por toque', () => {
        for (const code of ['Space', 'ArrowUp']) {
            const { tecla, controles } = montar();
            tecla('keydown', code);
            igual([controles.ler().pular, controles.ler().pular], [true, false], code);
            tecla('keydown', code, { repeat: true });
            igual(controles.ler().pular, false, `${code} segurada:`);
        }
    });

    teste('controles: seta para baixo abaixa enquanto apertada, e o toque mais curto que um quadro também conta', () => {
        const { tecla, controles } = montar();
        const evento = tecla('keydown', 'ArrowDown');
        igual([evento.defaultPrevented, controles.ler().abaixar, controles.ler().abaixar], [true, true, true], 'segurada:');
        tecla('keyup', 'ArrowDown');
        igual(controles.ler().abaixar, false, 'solta:');
        tecla('keydown', 'ArrowDown');
        tecla('keyup', 'ArrowDown');
        igual([controles.ler().abaixar, controles.ler().abaixar], [true, false], 'toque curto:');
    });

    teste('controles: Enter recomeça uma vez por toque', () => {
        for (const code of ['Enter', 'NumpadEnter']) {
            const { tecla, controles } = montar();
            tecla('keydown', code);
            tecla('keydown', code, { repeat: true });
            igual([controles.ler().recomecar, controles.ler().recomecar], [true, false], code);
        }
    });

    teste('controles: P pausa uma vez por toque, também com um botão focado', () => {
        const alvo = document.createElement('div');
        const jogo = criarControles(alvo);
        const botao = alvo.appendChild(document.createElement('button'));
        botao.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true }));
        botao.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true, repeat: true }));
        igual([jogo.ler().pausar, jogo.ler().pausar], [true, false]);
    });

    teste('controles: num botão focado, Enter e espaço acionam o botão, não o jogo', () => {
        const alvo = document.createElement('div');
        const jogo = criarControles(alvo);
        const botao = alvo.appendChild(document.createElement('button'));
        for (const code of ['Space', 'Enter']) {
            const evento = new KeyboardEvent('keydown', { code, cancelable: true, bubbles: true });
            botao.dispatchEvent(evento);
            igual(evento.defaultPrevented, false, code);
        }
        igual(jogo.ler(), { direcao: 0, abaixar: false, pular: false, abaixou: false, recomecar: false, pausar: false });
    });

    teste('controles: trocar de janela solta as teclas', () => {
        const { alvo, tecla, controles } = montar();
        tecla('keydown', 'ArrowRight');
        tecla('keydown', 'Space');
        tecla('keydown', 'Enter');
        alvo.dispatchEvent(new Event('blur'));
        igual(controles.ler(), { direcao: 0, abaixar: false, pular: false, abaixou: false, recomecar: false, pausar: false });
    });

    teste('controles: só as teclas do jogo são tomadas do navegador', () => {
        const { tecla } = montar();
        igual([
            tecla('keydown', 'Space').defaultPrevented, tecla('keydown', 'KeyA').defaultPrevented,
            tecla('keydown', 'ArrowLeft', { altKey: true }).defaultPrevented,
        ], [true, false, false]);
    });
}
