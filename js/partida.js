// Regras da partida: tempo, batidas, corações, distância da onça e captura. Só lógica, sem desenho.

import { avancar, criarCervo, DT_MAXIMO, SUBPASSO } from './movimento.js';
import { velocidadeDaTrilha } from './ritmo.js';

export const VIDAS = 3;                  // corações: cada batida tira um, e nenhum volta
export const DISTANCIA_INICIAL = 30;     // metros entre a onça e o cervo; também é o máximo
export const PERDA_NA_BATIDA = 12;       // metros que a onça ganha
export const TEMPO_TONTO = 1.5;          // enquanto tonto, não conta outra batida
export const APROXIMACAO_FORA = 4;       // m/s, fora da trilha

const VELOCIDADE_APOS_BATIDA = 0.5;
const RECUPERACAO_INICIAL = 1.2;         // m/s: uma batida se recupera em ~10 s
const RECUPERACAO_FINAL = 0.3;           // ~40 s
const TEMPO_RECUPERACAO = 90;            // rapidez com que uma vira a outra

// Corpo do cervo na batida: um pouco menor que o desenho, a favor do jogador.
const MEIA_LARGURA_CERVO = 0.35;
const MEIO_COMPRIMENTO_CERVO = 0.5;
const ALTURA_DO_CERVO = 2.1;             // sem os chifres
const ALTURA_ABAIXADO = 1.1;
const ALCANCE = 4;                       // só olha obstáculos até esta distância
const PASSO_MAXIMO = 1;                  // metros: menor que a zona de batida do galho (1,7 m)
const SEGUNDOS_DOS_BICHOS = 2.4;         // o bicho sai do mato até ~2,2 s antes de o cervo chegar
const ALTURA_NO_CHAO = 0.05;             // o laguinho só pega quem está no chão

export const recuperacao = tempo =>
    RECUPERACAO_FINAL + (RECUPERACAO_INICIAL - RECUPERACAO_FINAL) * Math.exp(-tempo / TEMPO_RECUPERACAO);

// base: a que altura o obstáculo começa; só a coruja voa, os outros vêm do chão.
export const encosta = (cervo, obstaculo) =>
    Math.abs(cervo.s - obstaculo.s) < obstaculo.meioComprimento + MEIO_COMPRIMENTO_CERVO
    && Math.abs(cervo.lateral - obstaculo.lateral) < obstaculo.meiaLargura + MEIA_LARGURA_CERVO
    && cervo.altura < Math.max(obstaculo.altura, ALTURA_NO_CHAO)
    && cervo.altura + (cervo.abaixado ? ALTURA_ABAIXADO : ALTURA_DO_CERVO) > (obstaculo.base ?? 0);

export function criarPartida(pista, obstaculos) {
    const cervo = criarCervo();
    const partida = {
        cervo,
        tempo: 0,
        distancia: DISTANCIA_INICIAL,
        batidas: 0,
        vidas: VIDAS,
        batido: null,                    // o último obstáculo em que bateu
        capturado: false,
        avancar: avancarPartida,
        // Com a corrida parada (pausa e contagem): apertar de novo a tecla de abaixar é um pedido novo. Só soltar não conta:
        // ao trocar de janela, os controles soltam tudo, e a tecla ainda segurada volta sozinha.
        esperar({ abaixou }) {
            if (abaixou) cervo.apertando = false;
        },
    };
    let ultimoBatido = -1;               // o mesmo obstáculo não bate duas vezes

    function avancarPartida(comandos, dt) {
        if (partida.capturado) return;
        if (!(dt > 0)) {
            avancar(cervo, pista, comandos, 0);      // só guarda o pedido de pulo
            return;
        }
        // Passos curtos, no tempo e na distância: nenhum obstáculo é atravessado, em velocidade nenhuma.
        const total = Math.min(dt, DT_MAXIMO);
        const vezes = Math.ceil(Math.max(total / SUBPASSO, velocidadeDaTrilha(cervo.s) * total / PASSO_MAXIMO));
        for (let i = 0; i < vezes && !partida.capturado; i++) {
            passo(i ? { ...comandos, pular: false, abaixou: false } : comandos, total / vezes);
        }
    }

    function passo(comandos, dt) {
        avancar(cervo, pista, comandos, dt);
        partida.tempo += dt;
        moverBichos(dt);

        if (cervo.tonto > 0) cervo.tonto = Math.max(0, cervo.tonto - dt);
        else conferirBatida();

        if (cervo.foraDaTrilha) partida.distancia -= APROXIMACAO_FORA * dt;
        else if (!cervo.tonto) partida.distancia += recuperacao(partida.tempo) * dt;
        partida.distancia = Math.max(0, Math.min(DISTANCIA_INICIAL, partida.distancia));
        partida.capturado = partida.distancia === 0;
    }

    // Depois que sai do mato, o bicho segue para o outro lado, mesmo se o cervo demorar; para quando fica para trás.
    function moverBichos(dt) {
        const alcance = velocidadeDaTrilha(cervo.s) * SEGUNDOS_DOS_BICHOS;
        for (const bicho of obstaculos.entre(cervo.s - ALCANCE, cervo.s + alcance)) {
            if (bicho.tipo !== 'bicho') continue;
            bicho.correndo ||= bicho.s - cervo.s <= bicho.gatilho;
            if (bicho.correndo) bicho.lateral += bicho.sentido * bicho.velocidade * dt;
        }
    }

    function conferirBatida() {
        const batido = obstaculos.entre(cervo.s - ALCANCE, cervo.s + ALCANCE)
            .find(obstaculo => obstaculo.id !== ultimoBatido && encosta(cervo, obstaculo));
        if (!batido) return;
        ultimoBatido = batido.id;
        partida.batidas++;
        partida.batido = batido;
        partida.vidas--;
        // Sem corações, a onça alcança o cervo na hora, por mais longe que esteja.
        partida.distancia = partida.vidas > 0 ? partida.distancia - PERDA_NA_BATIDA : 0;
        cervo.tonto = TEMPO_TONTO;
        cervo.velocidade *= VELOCIDADE_APOS_BATIDA;
    }

    return partida;
}
