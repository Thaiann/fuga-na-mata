// Testes do toque: dedos simulados, com o relógio na mão, e o jogo sempre em pé com o celular deitado.

import { criarControles } from '../js/controles.js';
import { criarOrientacao, endireitar } from '../js/orientacao.js';

const QUADRO = 1 / 60;
const NADA = { direcao: 0, abaixar: false, pular: false, abaixou: false, recomecar: false, pausar: false };

function montar(lugar) {
    const alvo = new EventTarget();
    const tela = document.createElement('div');
    let agora = 10;
    const controles = criarControles(alvo, tela, { relogio: () => agora, lugar });
    const evento = (tipo, dedo, x, y, extra = {}) => {
        const novo = new PointerEvent(tipo, { pointerId: dedo, pointerType: 'touch', clientX: x, clientY: y, cancelable: true, ...extra });
        tela.dispatchEvent(novo);
        return novo;
    };
    const esperar = segundos => { agora += segundos; };
    return {
        alvo, controles, evento, esperar,
        tocar: (dedo, x = 200, y = 300) => evento('pointerdown', dedo, x, y),
        soltar: (dedo, x = 200, y = 300) => evento('pointerup', dedo, x, y),
        // Um movimento por quadro, em linha reta.
        deslizar(dedo, [x, y], [ateX, ateY], segundos = 0.08) {
            const passos = Math.max(1, Math.round(segundos / QUADRO));
            for (let i = 1; i <= passos; i++) {
                esperar(QUADRO);
                evento('pointermove', dedo, x + (ateX - x) * i / passos, y + (ateY - y) * i / passos);
            }
        },
    };
}

export default function registrar({ teste, igual }) {
    teste('toque: deslizar para um lado desvia enquanto o dedo ficar, de qualquer ponto da tela', () => {
        for (const x of [60, 340]) {
            for (const lado of [-1, 1]) {
                const { controles, tocar, soltar, deslizar, esperar } = montar();
                tocar(1, x);
                igual(controles.ler().direcao, 0, 'só encostar não desvia:');
                deslizar(1, [x, 300], [x + lado * 50, 300]);
                igual(controles.ler().direcao, lado);
                esperar(2);
                igual(controles.ler().direcao, lado, 'segurando:');
                soltar(1, x + lado * 50);
                igual(controles.ler().direcao, 0, 'solto:');
            }
        }
    });

    teste('toque: o deslize de lado curtinho desvia por um instante, mesmo cabendo num quadro', () => {
        const { controles, tocar, soltar, esperar } = montar();
        tocar(1);
        soltar(1, 160);
        igual(controles.ler().direcao, -1);
        esperar(0.1);
        igual(controles.ler().direcao, -1);
        esperar(0.1);
        igual(controles.ler().direcao, 0);
    });

    teste('toque: sem soltar, deslizar de volta troca o lado; tremer o dedo, não', () => {
        const { controles, tocar, deslizar } = montar();
        tocar(1);
        deslizar(1, [200, 300], [280, 300]);
        controles.ler();
        deslizar(1, [280, 300], [270, 300]);
        igual(controles.ler().direcao, 1, 'tremeu:');
        deslizar(1, [270, 300], [230, 300]);
        igual(controles.ler().direcao, -1);
    });

    teste('toque: deslizar para cima pula uma vez só, por mais comprido que seja, e não desvia', () => {
        const { controles, tocar, deslizar } = montar();
        tocar(1);
        let [pulos, desvios] = [0, 0];
        for (let y = 300; y > 60; y -= 20) {
            deslizar(1, [200 + (300 - y) / 3, y], [200 + (320 - y) / 3, y - 20], QUADRO);      // meio torto
            const { pular, direcao } = controles.ler();
            pulos += pular;
            desvios += Math.abs(direcao);
        }
        igual([pulos, desvios], [1, 0]);
    });

    teste('toque: o pulo em arco, que começa torto, não puxa o cervo', () => {
        const { controles, tocar, deslizar, esperar } = montar();
        tocar(1);
        deslizar(1, [200, 300], [212, 292], 0.03);
        deslizar(1, [212, 292], [214, 230], 0.05);
        deslizar(1, [214, 230], [224, 224], 0.03);
        igual(controles.ler(), { ...NADA, pular: true });
        esperar(0.3);
        igual(controles.ler(), NADA, 'depois:');
    });

    teste('toque: deslizar para baixo abaixa enquanto o dedo ficar', () => {
        const { controles, tocar, soltar, deslizar, esperar } = montar();
        tocar(1);
        deslizar(1, [200, 300], [200, 360]);
        igual(controles.ler(), { ...NADA, abaixar: true, abaixou: true });
        esperar(1);
        igual(controles.ler(), { ...NADA, abaixar: true }, 'segurando:');
        soltar(1, 200, 360);
        igual(controles.ler(), NADA, 'solto:');
    });

    teste('toque: o deslize para cima ou para baixo que cabe num quadro também conta', () => {
        for (const [ate, comando] of [[240, 'pular'], [360, 'abaixar']]) {
            const { controles, tocar, soltar } = montar();
            tocar(1);
            soltar(1, 200, ate);
            igual([controles.ler()[comando], controles.ler()[comando]], [true, false], comando);
        }
    });

    teste('toque: um dedo só desvia, pula e abaixa sem parar de desviar', () => {
        const { controles, tocar, deslizar, esperar } = montar();
        tocar(1);
        deslizar(1, [200, 300], [260, 300]);
        deslizar(1, [260, 300], [260, 230]);
        const pulo = controles.ler();
        igual([pulo.pular, pulo.direcao], [true, 1]);
        esperar(0.3);
        deslizar(1, [260, 230], [260, 300], 1.2);        // voltar devagar não é gesto
        igual(controles.ler(), { ...NADA, direcao: 1 }, 'voltando:');
        deslizar(1, [260, 300], [260, 360]);
        const baixo = controles.ler();
        igual([baixo.abaixar, baixo.direcao], [true, 1]);
    });

    teste('toque: um polegar desvia e o outro pula e abaixa; vale quem deslizou de lado por último', () => {
        const { controles, tocar, soltar, deslizar, esperar } = montar();
        tocar(1, 80);
        deslizar(1, [80, 300], [30, 300]);
        controles.ler();
        for (const [ate, comando] of [[230, 'pular'], [370, 'abaixar']]) {
            tocar(2, 320);
            deslizar(2, [320, 300], [320, ate]);
            const comandos = controles.ler();
            igual([comandos.direcao, comandos[comando]], [-1, true], comando);
            esperar(0.5);
            igual(controles.ler().direcao, -1, 'com os dois na tela:');
            soltar(2, 320, ate);
        }
        tocar(2, 320);
        deslizar(2, [320, 300], [370, 300]);
        igual(controles.ler().direcao, 1);
        esperar(0.2);
        soltar(2, 370);
        igual(controles.ler().direcao, -1, 'o primeiro volta a valer:');
    });

    teste('toque: trocar de janela e toque cancelado soltam os dedos', () => {
        const { alvo, controles, tocar, evento, deslizar, esperar } = montar();
        tocar(1);
        deslizar(1, [200, 300], [140, 300]);
        deslizar(1, [140, 300], [140, 230]);
        alvo.dispatchEvent(new Event('blur'));
        igual(controles.ler(), NADA);
        tocar(2);
        deslizar(2, [200, 300], [140, 300]);
        evento('pointercancel', 2, 140, 300);
        controles.ler();
        esperar(0.2);
        igual(controles.ler(), NADA);
    });

    teste('toque: o mouse não vira toque, e só o dedo segurado barra o menu', () => {
        const { controles, evento, tocar } = montar();
        const mouse = { pointerType: 'mouse' };
        evento('pointerdown', 1, 200, 300, mouse);
        evento('pointermove', 1, 100, 300, mouse);
        igual(controles.ler().direcao, 0);
        igual(evento('contextmenu', 1, 50, 300, mouse).defaultPrevented, false);
        tocar(2);
        igual(evento('contextmenu', 2, 50, 300).defaultPrevented, true);
    });

    teste('toque: a página gira para o lado certo conforme o ângulo do celular, e só com ele deitado', () => {
        const [cima, baixo] = [{ clientX: 1, clientY: 0 }, { clientX: -1, clientY: 0 }];
        // Ângulo que o navegador informa: o moderno (90 e 270) e o dos iPhones antigos (90 e -90).
        for (const [deitado, moderno, antigo, y] of [[true, 90, null, 1], [true, 270, null, -1], [true, null, 90, 1], [true, null, -90, -1], [false, 0, null, 0]]) {
            const janela = Object.assign(new EventTarget(), {
                matchMedia: () => ({ matches: deitado }), orientation: antigo ?? undefined, screen: moderno === null ? {} : { orientation: { angle: moderno } },
            });
            const raiz = document.createElement('div');
            const { lugar } = criarOrientacao(raiz, janela);
            const caso = `${deitado}, ${moderno}, ${antigo}:`;
            igual([lugar(cima)[1] + 0, lugar(baixo)[1] + 0], [y, y ? -y : 0], caso);
            igual(raiz.classList.contains('gira-para-a-direita'), y === -1, caso);
            if (antigo === null) continue;
            janela.orientation = -antigo;                // virou direto para o outro lado
            janela.dispatchEvent(new Event('orientationchange'));
            igual(raiz.classList.contains('gira-para-a-direita'), y === 1, `${caso} depois de virar:`);
        }
    });

    teste('toque: com o celular deitado, os gestos valem como se ele estivesse em pé', () => {
        // O que é "para cima" no aparelho, em pontos da tela virada: à esquerda dela (-90) ou à direita (90).
        for (const [giro, cima] of [[-90, [-70, 0]], [90, [70, 0]]]) {
            const { controles, tocar, soltar, deslizar } = montar(({ clientX, clientY }) => endireitar(giro, clientX, clientY));
            const ir = ([x, y]) => {
                tocar(1, 300, 150);
                deslizar(1, [300, 150], [300 + x, 150 + y]);
                soltar(1, 300 + x, 150 + y);
                return controles.ler();
            };
            igual(ir(cima), { ...NADA, pular: true }, `${giro}, para cima:`);
            igual(ir(cima.map(v => -v)).abaixou, true, `${giro}, para baixo:`);
            const direita = [-cima[1], cima[0]];         // um quarto de volta à direita do "para cima"
            igual(ir(direita).direcao, 1, `${giro}, para a direita:`);
        }
    });
}
