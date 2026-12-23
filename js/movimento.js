// Movimento do cervo na pista: corrida, desvio, puxão da curva, pulo e agachada. Só lógica, sem desenho.

import { MEIA_LARGURA } from './pista.js';
import { INICIO, velocidadeDaTrilha } from './ritmo.js';

export const FATOR_FORA = 0.5;           // parte da velocidade que sobra fora da trilha
export const VELOCIDADE_LATERAL = 12;
export const LIMITE_LATERAL = 10;        // o mato fechado não deixa passar daqui
// A curva nunca puxa mais que esta parte da velocidade lateral: sempre dá para vencer a curva.
export const PUXAO_MAXIMO = 0.4;

const ACELERACAO = 15;
const FREADA = 35;                       // ao entrar no mato
const FORCA_CURVA = 0.3;
const RESPOSTA_CHAO = 12;                // rapidez com que o desvio obedece
const RESPOSTA_AR = 3;
const GRAVIDADE = 30;
const IMPULSO_PULO = 10.5;               // ~1,8 m de altura e 0,7 s no ar
const QUEDA_RAPIDA = 4;                  // vezes a gravidade, para quem se abaixa no ar
const TOQUE_ABAIXADO = 0.4;              // segundos que o toque mais curto o mantém abaixado, no chão
const MEMORIA_PULO = 0.12;               // o pulo pedido pouco antes de pousar ainda vale
export const SUBPASSO = 1 / 120;
export const DT_MAXIMO = 0.1;            // aba parada não vira um salto na pista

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
        abaixado: false,
        apertando: false,                // a tecla de abaixar, no quadro anterior
        esperaAbaixado: 0,               // segundos que ainda fica abaixado depois do toque
        caindo: false,                   // abaixou no ar: desce mais rápido
        tonto: 0,                        // segundos de tontura que faltam; quem conta é a partida
    };
}

// Velocidade lateral com que a curva empurra o cervo para fora.
export function puxaoDaCurva(curva, velocidade) {
    const limite = VELOCIDADE_LATERAL * PUXAO_MAXIMO;
    const puxao = -curva * velocidade * velocidade * FORCA_CURVA;
    return Math.max(-limite, Math.min(limite, puxao));
}

// Avança o cervo em dt segundos. comandos: { direcao: -1 a 1, pular: true só no toque, abaixar: true enquanto apertado,
// abaixou: true só no toque }. Sem abaixou, o toque é notado quando abaixar passa a true.
export function avancar(cervo, pista, comandos, dt) {
    if (comandos.pular) cervo.esperaPulo = MEMORIA_PULO;
    pedirParaAbaixar(cervo, comandos);
    if (!(dt > 0)) return;
    const total = Math.min(dt, DT_MAXIMO);
    const vezes = Math.ceil(total / SUBPASSO);
    for (let i = 0; i < vezes; i++) subpasso(cervo, pista, comandos.direcao, total / vezes);
}

// Vale o último pedido: abaixar desiste do pulo guardado, e pular levanta o cervo.
function pedirParaAbaixar(cervo, { abaixar = false, abaixou = false, pular }) {
    if (!pular && (abaixou || abaixar && !cervo.apertando)) {
        cervo.esperaAbaixado = TOQUE_ABAIXADO;
        cervo.esperaPulo = 0;
        cervo.caindo = cervo.noAr;
    }
    cervo.apertando = abaixar;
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
        cervo.esperaAbaixado = 0;
    }
    cervo.esperaPulo = Math.max(0, cervo.esperaPulo - dt);
    if (cervo.noAr) {
        const gravidade = GRAVIDADE * (cervo.caindo ? QUEDA_RAPIDA : 1);
        cervo.altura += cervo.velocidadeVertical * dt - gravidade * dt * dt / 2;
        cervo.velocidadeVertical -= gravidade * dt;
        if (cervo.altura <= 0) {
            cervo.altura = 0;
            cervo.velocidadeVertical = 0;
            cervo.noAr = false;
            cervo.caindo = false;
        }
    } else {
        cervo.esperaAbaixado = Math.max(0, cervo.esperaAbaixado - dt);
    }
    // Quem pula com a tecla apertada salta inteiro: no ar, só abaixa quem a apertar de novo.
    cervo.abaixado = cervo.noAr ? cervo.caindo : cervo.apertando || cervo.esperaAbaixado > 0;

    // No ar vale o chão de onde saiu: pular da trilha por cima do mato não freia,
    // e pular sem parar no mato não escapa da lentidão.
    if (!cervo.noAr) cervo.foraDaTrilha = Math.abs(cervo.lateral) > MEIA_LARGURA;
}
