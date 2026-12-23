// Regras da partida: tempo, batidas, distância da onça e captura. Só lógica, sem desenho.

import { avancar, criarCervo, DT_MAXIMO, SUBPASSO } from './movimento.js';

export const DISTANCIA_INICIAL = 30;     // metros entre a onça e o cervo; também é o máximo
export const PERDA_NA_BATIDA = 12;       // três batidas próximas zeram a distância
export const TEMPO_TONTO = 1.5;          // enquanto tonto, não conta outra batida
export const APROXIMACAO_FORA = 3;       // m/s, fora da trilha

const VELOCIDADE_APOS_BATIDA = 0.5;
const RECUPERACAO_INICIAL = 1.2;         // m/s: uma batida se recupera em ~10 s
const RECUPERACAO_FINAL = 0.3;           // ~40 s
const TEMPO_RECUPERACAO = 90;            // rapidez com que uma vira a outra

// Corpo do cervo na batida: um pouco menor que o desenho, a favor do jogador.
const MEIA_LARGURA_CERVO = 0.35;
const MEIO_COMPRIMENTO_CERVO = 0.5;
const ALCANCE = 4;                       // só olha obstáculos até esta distância
const ALCANCE_BICHOS = 220;              // o bicho pode sair do mato a até ~210 m do cervo
const ALTURA_NO_CHAO = 0.05;             // o laguinho só pega quem está no chão

export const recuperacao = tempo =>
    RECUPERACAO_FINAL + (RECUPERACAO_INICIAL - RECUPERACAO_FINAL) * Math.exp(-tempo / TEMPO_RECUPERACAO);

export const encosta = (cervo, obstaculo) =>
    Math.abs(cervo.s - obstaculo.s) < obstaculo.meioComprimento + MEIO_COMPRIMENTO_CERVO
    && Math.abs(cervo.lateral - obstaculo.lateral) < obstaculo.meiaLargura + MEIA_LARGURA_CERVO
    && cervo.altura < Math.max(obstaculo.altura, ALTURA_NO_CHAO);

export function criarPartida(pista, obstaculos) {
    const cervo = criarCervo();
    const partida = {
        cervo,
        tempo: 0,
        distancia: DISTANCIA_INICIAL,
        batidas: 0,
        batido: null,                    // o último obstáculo em que bateu
        capturado: false,
        avancar: avancarPartida,
    };
    let ultimoBatido = -1;               // o mesmo obstáculo não bate duas vezes

    function avancarPartida(comandos, dt) {
        if (partida.capturado) return;
        if (!(dt > 0)) {
            avancar(cervo, pista, comandos, 0);      // só guarda o pedido de pulo
            return;
        }
        // Passos curtos: na velocidade máxima, nenhum obstáculo é atravessado entre dois quadros.
        const total = Math.min(dt, DT_MAXIMO);
        const vezes = Math.ceil(total / SUBPASSO);
        for (let i = 0; i < vezes && !partida.capturado; i++) {
            passo({ ...comandos, pular: comandos.pular && i === 0 }, total / vezes);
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
        for (const bicho of obstaculos.entre(cervo.s - ALCANCE, cervo.s + ALCANCE_BICHOS)) {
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
        partida.distancia -= PERDA_NA_BATIDA;
        cervo.tonto = TEMPO_TONTO;
        cervo.velocidade *= VELOCIDADE_APOS_BATIDA;
    }

    return partida;
}
