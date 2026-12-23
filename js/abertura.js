// A cena da tela inicial (o cervo bebe no laguinho, e a onça espreita atrás dele) e o susto, que a emenda na corrida.
// Só números, sem desenho.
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

// O susto, em segundos desde o "Jogar". Na DISPARADA a partida começa a contar, com o cervo parado no lugar de sempre:
// daí em diante quem corre é o da partida, e a cena só o desenha um pouco para o lado, até ele chegar ao meio da trilha.
export const DISPARADA = 1.6;
// A câmera sai do lado, passa por trás da onça (ela na água, e o cervo fugindo ao fundo) e alcança o cervo.
const PARA_TRAS = [DISPARADA + 0.3, DISPARADA + 1.5];
const ALCANCE = [DISPARADA + 1.2, DISPARADA + 2.6];
export const FIM_DO_SUSTO = ALCANCE[1];
export const ATRAS_DA_ONCA = { s: INICIO - 5.5, lateral: 0.7, altura: 3.6 };
export const TCHIBUM = 2.25;             // a onça escorrega para dentro do laguinho
export const SACUDIDA = [2.65, 3.6];     // e sai dele se sacudindo
export const [LAGUINHO] = ENFEITES;
export const BOTE = [1.2, 2.1];
export const REBOLADO_DO_BOTE = 0.3;     // ela se ajeita na moita
const ESCORREGAO = 0.6;
const POUSO = INICIO + 0.6;              // onde o cervo estava
const PULINHO = [1.28, DISPARADA];       // do cervo, no lugar, quando a vê
const PULO_NA_AGUA = [0.7, 5.4];         // metros corridos: ele salta o laguinho
const PARA_O_MEIO = [DISPARADA + 0.7, DISPARADA + 1.8];

const parte = ([de, ate], valor) => Math.max(0, Math.min(1, (valor - de) / (ate - de)));
const arco = (intervalo, valor) => 4 * parte(intervalo, valor) * (1 - parte(intervalo, valor));
const entre = (de, ate, quanto) => de + (ate - de) * quanto;

// calmo: com menos movimento no sistema, a câmera não gira: corta para a corrida na disparada.
export const fimDoSusto = calmo => calmo ? DISPARADA : FIM_DO_SUSTO;

// As setas ganham força enquanto a câmera chega atrás do cervo: antes disso, ele sairia da tela.
export const forcaDasSetas = (t, calmo = false) => t >= fimDoSusto(calmo) ? 1 : suave(ALCANCE, t);

// antes: a pose da tela inicial no clique. corrido: metros que o cervo da partida já andou.
// Do cervo saem só as diferenças para o da partida; da onça, tudo.
export function assustar(t, antes, corrido = 0) {
    const noBote = parte(BOTE, t);
    const escorregou = 1 - (1 - parte([BOTE[1], BOTE[1] + ESCORREGAO], t)) ** 2;
    return {
        cervo: {
            lateral: CERVO.lateral * (1 - suave(PARA_O_MEIO, t)),
            rumo: CERVO.rumo * (1 - suave([DISPARADA, DISPARADA + 0.4], t)),
            altura: 0.55 * arco(PULINHO, t) + 1.2 * arco(PULO_NA_AGUA, corrido),
            subida: t < DISPARADA ? 1 - 2 * parte(PULINHO, t) : 1 - 2 * parte(PULO_NA_AGUA, corrido),
            bebendo: antes.bebendo * (1 - suave([0.1, 0.5], t)),
            susto: suave([1.2, 1.35], t) - suave([DISPARADA + 1, DISPARADA + 2], t),
        },
        onca: {
            s: entre(ONCA.s, POUSO, noBote) + (LAGUINHO.s - POUSO) * escorregou,
            lateral: entre(ONCA.lateral, LAGUINHO.lateral, noBote),
            rumo: ONCA.rumo * (1 - escorregou),
            altura: antes.altura * (1 - suave([0, 0.35], t)) + 1.9 * arco(BOTE, t),
            subida: 1 - 2 * noBote,
            rebolado: Math.max(antes.rebolado * (1 - suave([0, 0.3], t)), suave([REBOLADO_DO_BOTE, 0.5], t) - suave([1.05, BOTE[0]], t)),
            mergulho: suave([BOTE[1] - 0.05, TCHIBUM], t) - suave([2.5, 2.7], t),
            sacudida: suave([SACUDIDA[0], SACUDIDA[0] + 0.1], t) - suave([SACUDIDA[1] - 0.2, SACUDIDA[1]], t),
        },
        // Quanto a câmera já foi do lado para trás da onça, e de lá para a corrida.
        paraTras: suave(PARA_TRAS, t),
        alcance: suave(ALCANCE, t),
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
