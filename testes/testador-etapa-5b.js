// Testes escritos pelo subagente testador na etapa 5B: polegar que se demora na tela depois do pulo, engasgo no meio do
// gesto, comando preso, quanto o deslize empurra o cervo, e partidas inteiras jogadas só com dedos simulados.

import { criarControles } from '../js/controles.js';
import { criarFluxo } from '../js/fluxo.js';
import { avancar, criarCervo } from '../js/movimento.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista, criarSorteio } from '../js/pista.js';
import { velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const NADA = { direcao: 0, abaixar: false, pular: false, abaixou: false, recomecar: false, pausar: false };
const reta = { ponto: () => ({ curva: 0 }) };

function montar(largura = 400) {
    const [alvo, tela] = [new EventTarget(), new EventTarget()];
    tela.clientWidth = largura;
    let agora = 10;
    const evento = tipo => (dedo, x, y = 300) => tela.dispatchEvent(
        new PointerEvent(tipo, { pointerId: dedo, pointerType: 'touch', clientX: x, clientY: y, cancelable: true }));
    const mesa = {
        alvo, tela, controles: criarControles(alvo, tela, { relogio: () => agora }),
        tocar: evento('pointerdown'), mover: evento('pointermove'), soltar: evento('pointerup'), cancelar: evento('pointercancel'),
        esperar(segundos) { agora += segundos; },
        deslizar(dedo, x, de, ate, segundos = 0.08, quadro = QUADRO) {
            const passos = Math.max(1, Math.round(segundos / quadro));
            for (let i = 1; i <= passos; i++) {
                mesa.esperar(quadro);
                mesa.mover(dedo, x, de + (ate - de) * i / passos);
            }
        },
    };
    return mesa;
}

// Quanto o cervo sai do meio num deslize de um dedo só: o maior afastamento em 1,5 s.
export function desvioDoDeslize({ pontos, segundos, quadro = QUADRO, inicio = 200 }) {
    const { controles, tocar, mover, soltar, esperar } = montar();
    const cervo = Object.assign(criarCervo(), { s: inicio, velocidade: velocidadeDaTrilha(inicio) });
    let [maior, fez, solto] = [0, false, false];
    tocar(1, 350);
    for (let t = 0; t < 1.5; t += quadro) {
        const comandos = controles.ler();
        fez ||= comandos.pular || comandos.abaixou;
        avancar(cervo, reta, comandos, quadro);
        maior = Math.max(maior, Math.abs(cervo.lateral));
        esperar(quadro);
        const parte = (t + quadro) / segundos;
        if (parte < 0.999) mover(1, 350, 300 + pontos * parte);
        else if (!solto) solto = soltar(1, 350, 300 + pontos);
    }
    return { maior, fez };
}

// Joga só com os dedos, passando pelo fluxo como o js/principal.js: um polegar desvia, o outro pula e abaixa.
// Depois de "ate" metros sem bater, larga a tela; devolve o que passou por ele e como a partida acabou.
export function jogarComOsDedos(largura, semente, ate, quadro = QUADRO) {
    const { controles, tocar, mover, soltar, esperar } = montar(largura);
    let [partida, pista, obstaculos] = [];
    const nova = () => {
        [pista, obstaculos] = [criarPista(semente), criarObstaculos(semente)];
        partida = criarPartida(pista, obstaculos);
    };
    const fluxo = criarFluxo(nova);
    nova();
    fluxo.jogar();
    const passou = new Set();
    let [polegar, lado, gesto] = [1, 0, null];
    const desviar = novo => {
        if (novo === lado) return;
        if (lado) soltar(polegar, largura / 2 + lado * 40);
        lado = novo;
        if (!lado) return;
        tocar(++polegar, largura / 2);
        mover(polegar, largura / 2 + lado * 40);
    };
    let batidas = 0;
    for (let quadros = 0; quadros < 400 / quadro && fluxo.tela !== 'captura'; quadros++) {
        const { cervo } = partida;
        const jogando = fluxo.tela === 'corrida' && cervo.s < ate;
        const [proxima] = Map.groupBy(obstaculos.entre(cervo.s - 2, cervo.s + visaoEm(cervo.s) * 0.85), ({ s }) => s).values();
        const falta = proxima ? (proxima[0].s - cervo.s) / cervo.velocidade : Infinity;
        if (jogando) {
            batidas = partida.batidas;
            if (falta < 0) for (const { tipo } of proxima) passou.add(tipo);
            const moitas = (proxima ?? []).filter(({ tipo }) => tipo === 'moita');
            const livre = x => moitas.every(o => Math.abs(x - o.lateral) >= o.meiaLargura + 0.85);
            const alvos = Array.from({ length: 83 }, (_, i) => -4.1 + i / 10).filter(livre);
            const alvo = alvos.sort((a, b) => Math.abs(a - cervo.lateral) - Math.abs(b - cervo.lateral))[0] ?? 0;
            const desvio = alvo - cervo.lateral - cervo.velocidadeLateral / 12;
            desviar(Math.abs(desvio) < 0.12 ? 0 : Math.sign(desvio));
            const pular = proxima?.some(({ lateral, meiaLargura, tipo }) => !['moita', 'coruja'].includes(tipo)
                && Math.abs(cervo.lateral - lateral) < meiaLargura + (tipo === 'bicho' ? 3 : 1));
            const abaixar = proxima?.[0].tipo === 'coruja';
            if (!gesto && falta > 0 && falta < 0.36 && (pular || abaixar)) {
                gesto = { dedo: 1000 + quadros, y: 200, sentido: abaixar ? 1 : -1 };
                tocar(gesto.dedo, largura * 0.8, gesto.y);
            } else if (gesto && Math.abs(gesto.y - 200) < 75) {
                gesto.y += gesto.sentido * 1500 * quadro;
                mover(gesto.dedo, largura * 0.8, gesto.y);
            } else if (gesto && (gesto.sentido < 0 || falta < -0.05 || falta > 0.4)) {
                soltar(gesto.dedo, largura * 0.8, gesto.y);
                gesto = null;
            }
        } else {
            desviar(0);
            if (gesto) soltar(gesto.dedo, largura * 0.8, gesto.y);
            gesto = null;
        }
        const comandos = controles.ler();
        const antes = fluxo.tela;
        fluxo.comandar(comandos);
        fluxo.avancar(quadro);
        if (fluxo.tela === 'corrida' && antes === 'corrida') partida.avancar(comandos, quadro);
        if (partida.capturado) fluxo.capturar();
        obstaculos.descartarAntesDe(cervo.s - 12);
        pista.descartarAntesDe(cervo.s - 100);
        esperar(quadro);
    }
    const fim = { passou: [...passou].sort(), batidas, parou: partida.cervo.s, tela: fluxo.tela };
    fluxo.recomecar();
    return { ...fim, depois: [fluxo.tela, partida.tempo, partida.vidas], comandos: controles.ler() };
}

export default function registrar({ teste, igual }) {
    teste('testador 5B: o polegar que pulou e se demorou na tela não vira o desvio do outro', () => {
        const { controles, tocar, mover, deslizar, esperar } = montar();
        tocar(1, 90);
        mover(1, 50);
        esperar(1);
        controles.ler();
        tocar(2, 350);
        deslizar(2, 350, 300, 240);
        igual([controles.ler().pular, controles.ler().direcao], [true, -1], 'no pulo:');
        esperar(0.3);
        igual(controles.ler().direcao, -1, '0,3 s depois, com os dois na tela:');
    });

    teste('testador 5B: quem começa a desviar depois do pulo do outro polegar continua mandando', () => {
        const { controles, tocar, mover, deslizar, esperar } = montar();
        tocar(1, 350);
        deslizar(1, 350, 300, 240);
        esperar(0.05);
        tocar(2, 90);
        mover(2, 50);
        igual([controles.ler().pular, controles.ler().direcao], [true, -1], 'ao deslizar:');
        esperar(0.3);
        igual(controles.ler().direcao, -1, '0,3 s depois, com os dois na tela:');
    });

    teste('testador 5B: o dedo a 100 pontos/s não pula nem abaixa, também com engasgo de até 100 ms', () => {
        const falsos = [];
        for (const engasgo of [QUADRO, 1 / 30, 0.1]) {
            const { controles, tocar, deslizar, esperar } = montar();
            tocar(1, 350);
            esperar(1);
            deslizar(1, 350, 300, 270, 0.3, engasgo);
            if (controles.ler().pular) falsos.push(`${Math.round(engasgo * 1000)} ms`);
        }
        igual(falsos, [], 'pulou sem querer com:');
    });

    teste('testador 5B: deslize rápido conta em qualquer ritmo de quadros, e pular e logo abaixar vale nos dois sentidos', () => {
        for (const quadro of [1 / 144, QUADRO, 1 / 30, 0.1, 0.3]) {
            const { controles, tocar, deslizar } = montar();
            tocar(1, 350);
            for (const [de, ate, comando] of [[300, 200, 'pular'], [200, 300, 'abaixou'], [300, 200, 'pular']]) {
                deslizar(1, 350, de, ate, 0.1, quadro);
                const { pular, abaixou, abaixar } = controles.ler();
                igual([pular, abaixou, abaixar], [comando === 'pular', comando === 'abaixou', comando === 'abaixou'], `${quadro} s, ${ate}:`);
            }
        }
    });

    teste('testador 5B: três dedos, teclas, cancelamentos e trocas de janela ao acaso nunca deixam comando preso', () => {
        for (let semente = 0; semente < 300; semente++) {
            const [sortear, mesa] = [criarSorteio(semente), montar()];
            const sorteio = () => sortear(0, 1);
            const { alvo, tela, controles } = mesa;
            const tecla = tipo => alvo.dispatchEvent(new KeyboardEvent(tipo, { code: 'ArrowDown', cancelable: true }));
            for (let i = 0; i < 60; i++) {
                const [dedo, x, y] = [1 + Math.floor(sorteio() * 3), sorteio() * 400, sorteio() * 600];
                const acoes = [mesa.tocar, mesa.mover, mesa.mover, mesa.mover, mesa.soltar, mesa.cancelar, () => controles.ler(),
                    () => tecla('keydown'), () => tecla('keyup'), () => { tela.clientWidth = 1200 - tela.clientWidth; },
                    () => sorteio() < 0.2 && alvo.dispatchEvent(new Event('blur'))];
                acoes[Math.floor(sorteio() * acoes.length)](dedo, x, y);
                mesa.esperar(sorteio() * 0.12);
            }
            for (const dedo of [1, 2, 3]) mesa[dedo === 2 ? 'cancelar' : 'soltar'](dedo, 50);
            tecla('keyup');
            controles.ler();
            mesa.esperar(1);
            igual(controles.ler(), NADA, `semente ${semente}:`);
        }
    });

    teste('testador 5B: um deslize de um dedo só, do meio, pula ou abaixa sem tirar o cervo do meio', () => {
        for (const pontos of [-100, 100]) {
            for (const segundos of [0.05, 0.1, 0.2]) {
                for (const quadro of [QUADRO, 1 / 30, 0.1]) {
                    const { maior, fez } = desvioDoDeslize({ pontos, segundos, quadro });
                    igual([fez, maior], [true, 0], `${pontos} pontos em ${segundos} s, quadro ${quadro}, ${maior} m:`);
                }
            }
        }
    });

    teste('testador 5B: só com os dedos, em pé e deitado, passa pelos cinco tipos, é capturado e recomeça', () => {
        for (const largura of [375, 812]) {
            for (const semente of [3, 7, 11, 42]) {
                const { passou, batidas, parou, tela, depois, comandos } = jogarComOsDedos(largura, semente, 4000);
                const onde = `largura ${largura}, semente ${semente}, até ${Math.round(parou)} m:`;
                igual([passou, batidas], [['bicho', 'coruja', 'galho', 'laguinho', 'moita'], 0], onde);
                igual([tela, depois, comandos], ['captura', ['corrida', 0, 3], NADA], onde);
            }
        }
    });
}
