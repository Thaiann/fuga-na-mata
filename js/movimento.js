// Movimento do cervo na pista: corrida, desvio, puxão da curva e pulo. Só lógica, sem desenho.

import { MEIA_LARGURA } from './pista.js';

export const INICIO = 20;                // o cervo larga um pouco à frente do começo da pista
export const VELOCIDADE_INICIAL = 30;    // m/s
export const VELOCIDADE_MAXIMA = 65;
export const FATOR_FORA = 0.5;           // parte da velocidade que sobra fora da trilha
export const VELOCIDADE_LATERAL = 12;
export const LIMITE_LATERAL = 10;        // o mato fechado não deixa passar daqui
// A curva nunca puxa mais que esta parte da velocidade lateral: sempre dá para vencer a curva.
export const PUXAO_MAXIMO = 0.4;

const DISTANCIA_ACELERAR = 2450;         // com este número, chega a ~52 m/s em 1 minuto e a ~62 em 2
const ACELERACAO = 15;
const FREADA = 35;                       // ao entrar no mato
const FORCA_CURVA = 0.3;
const RESPOSTA_CHAO = 12;                // rapidez com que o desvio obedece
const RESPOSTA_AR = 3;
const GRAVIDADE = 30;
const IMPULSO_PULO = 10.5;               // ~1,8 m de altura e 0,7 s no ar
const MEMORIA_PULO = 0.12;               // o pulo pedido pouco antes de pousar ainda vale
export const SUBPASSO = 1 / 120;
export const DT_MAXIMO = 0.1;            // aba parada não vira um salto na pista

// Velocidade que o cervo busca na trilha: quanto mais longe chegou, mais rápido corre.
export const velocidadeDaTrilha = s =>
    VELOCIDADE_MAXIMA - (VELOCIDADE_MAXIMA - VELOCIDADE_INICIAL) * Math.exp(-Math.max(0, s - INICIO) / DISTANCIA_ACELERAR);

export function criarCervo() {
    return {
        s: INICIO,
        lateral: 0,                      // do centro da trilha; positivo = direita
        altura: 0,                       // acima do chão
        velocidade: 0,
        velocidadeLateral: 0,
        velocidadeVertical: 0,
        noAr: false,
        foraDaTrilha: false,
        esperaPulo: 0,
        tonto: 0,                        // segundos de tontura que faltam; quem conta é a partida
    };
}

// Velocidade lateral com que a curva empurra o cervo para fora.
export function puxaoDaCurva(curva, velocidade) {
    const limite = VELOCIDADE_LATERAL * PUXAO_MAXIMO;
    const puxao = -curva * velocidade * velocidade * FORCA_CURVA;
    return Math.max(-limite, Math.min(limite, puxao));
}

// Avança o cervo em dt segundos. comandos: { direcao: -1 a 1, pular: true só no toque }.
export function avancar(cervo, pista, comandos, dt) {
    if (comandos.pular) cervo.esperaPulo = MEMORIA_PULO;
    if (!(dt > 0)) return;
    const total = Math.min(dt, DT_MAXIMO);
    const vezes = Math.ceil(total / SUBPASSO);
    for (let i = 0; i < vezes; i++) subpasso(cervo, pista, comandos.direcao, total / vezes);
}

function subpasso(cervo, pista, direcao, dt) {
    // Para a frente
    const alvo = velocidadeDaTrilha(cervo.s) * (cervo.foraDaTrilha ? FATOR_FORA : 1);
    cervo.velocidade = cervo.velocidade > alvo
        ? Math.max(alvo, cervo.velocidade - FREADA * dt)
        : Math.min(alvo, cervo.velocidade + ACELERACAO * dt);
    cervo.s += cervo.velocidade * dt;

    // Para os lados
    const { curva } = pista.ponto(cervo.s);
    const desejada = direcao * VELOCIDADE_LATERAL + puxaoDaCurva(curva, cervo.velocidade);
    const resposta = cervo.noAr ? RESPOSTA_AR : RESPOSTA_CHAO;
    cervo.velocidadeLateral += (desejada - cervo.velocidadeLateral) * (1 - Math.exp(-resposta * dt));
    cervo.lateral += cervo.velocidadeLateral * dt;
    if (Math.abs(cervo.lateral) >= LIMITE_LATERAL) {
        cervo.lateral = Math.sign(cervo.lateral) * LIMITE_LATERAL;
        cervo.velocidadeLateral = 0;
    }

    // Pulo
    if (cervo.esperaPulo > 0 && !cervo.noAr) {
        cervo.noAr = true;
        cervo.velocidadeVertical = IMPULSO_PULO;
        cervo.esperaPulo = 0;
    }
    cervo.esperaPulo = Math.max(0, cervo.esperaPulo - dt);
    if (cervo.noAr) {
        cervo.altura += cervo.velocidadeVertical * dt - GRAVIDADE * dt * dt / 2;
        cervo.velocidadeVertical -= GRAVIDADE * dt;
        if (cervo.altura <= 0) {
            cervo.altura = 0;
            cervo.velocidadeVertical = 0;
            cervo.noAr = false;
        }
    }

    // No ar vale o chão de onde saiu: pular da trilha por cima do mato não freia,
    // e pular sem parar no mato não escapa da lentidão.
    if (!cervo.noAr) cervo.foraDaTrilha = Math.abs(cervo.lateral) > MEIA_LARGURA;
}
