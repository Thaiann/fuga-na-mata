// A cena da tela inicial: o cervo bebe no laguinho, e a onça espreita atrás dele. Só números, sem desenho.
// Fica na reta do começo da pista, onde o cervo larga. Lugares em s e lateral, como na partida.

import { INICIO } from './ritmo.js';

export const CERVO = { s: INICIO, lateral: -2.6, rumo: -0.2 };       // rumo: virado um pouco para a câmera
export const ONCA = { s: INICIO - 4.6, lateral: -6, rumo: -0.45 };
export const ARVORE = { s: INICIO - 6.4, lateral: -4.9, tamanho: 0.85 };
// Medidas como as dos obstáculos, para o mesmo desenho; aqui ninguém bate neles.
export const ENFEITES = [
    { id: 1, tipo: 'laguinho', s: INICIO + 2.9, lateral: -2.6, meiaLargura: 1.8, meioComprimento: 1.6, altura: 0 },
    { id: 2, tipo: 'moita', s: INICIO - 4.3, lateral: -4.4, meiaLargura: 1, meioComprimento: 0.7, altura: 1.15 },
];

const CICLO = 9;                         // segundos: bebe, levanta a cabeça, volta a beber
const LEVANTA = [5, 5.7];
const ABAIXA = [7.4, 8.2];
const AGACHA = 0.75;                     // metros que a onça desce atrás da moita
const REBOLADO = [1.6, 3.8];             // quando ela se ajeita para o bote

const suave = ([de, ate], valor) => {
    const t = Math.max(0, Math.min(1, (valor - de) / (ate - de)));
    return t * t * (3 - 2 * t);
};

// O cervo levanta a cabeça, desconfiado, e a onça some atrás da moita; ele volta a beber, e ela reaparece.
// calmo: para quem pede menos movimento no sistema, os dois ficam só na espreita.
export function encenar(tempo, calmo = false) {
    if (calmo) return { bebendo: 1, altura: 0, rebolado: 0 };
    const t = tempo % CICLO;
    return {
        bebendo: 1 - suave(LEVANTA, t) + suave(ABAIXA, t),
        // Ela é mais rápida que ele para se esconder, e demora a sair.
        altura: -AGACHA * (suave([LEVANTA[0], LEVANTA[0] + 0.3], t) - suave([ABAIXA[1] - 0.2, CICLO], t)),
        rebolado: suave([REBOLADO[0], REBOLADO[0] + 0.4], t) - suave([REBOLADO[1] - 0.4, REBOLADO[1]], t),
    };
}

const MEIA_LARGURA_DA_CENA = 4.7;        // metros: da onça ao laguinho cabem em qualquer tela
const ANGULO = [40, 74];                 // graus, na vertical
const DISTANCIA = [9.5, 12];             // do cervo: em tela larga e em tela em pé

// De lado, com a trilha indo para a direita. aspecto: largura da tela dividida pela altura.
export function cameraDaAbertura(aspecto) {
    const emPe = Math.max(0, Math.min(1, (1.3 - aspecto) / 0.7));
    const distancia = DISTANCIA[0] + (DISTANCIA[1] - DISTANCIA[0]) * emPe;
    const preciso = 2 * Math.atan(MEIA_LARGURA_DA_CENA / (distancia * aspecto)) * 180 / Math.PI;
    return {
        s: INICIO - 0.9,
        lateral: CERVO.lateral + distancia,
        altura: 2.6,
        alvo: { s: INICIO - 0.9, lateral: CERVO.lateral, altura: 1.5 },
        angulo: Math.max(ANGULO[0], Math.min(ANGULO[1], preciso)),
    };
}
