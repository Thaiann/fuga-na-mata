// Pista sorteada, sem fim: o centro da trilha, com curvas e morros. Só lógica, sem desenho.
//
// Medidas em metros e radianos. "s" é a distância percorrida pelo centro da trilha.
// Rumo 0 aponta para -z; rumo positivo vira para a direita (+x).
// Curvas e morros esticam com a velocidade, e as retas encurtam conforme a pista aperta (js/ritmo.js).
// O rumo nunca passa de RUMO_MAXIMO: a pista sempre avança em -z e por isso nunca cruza a si mesma.

import { apertoEm, escalaDaPista } from './ritmo.js';

export const PASSO = 2;             // distância entre duas amostras do centro
export const MEIA_LARGURA = 5;      // do centro até a borda da trilha
export const RAIO_MINIMO = 70;      // curva mais fechada que pode ser sorteada
export const RUMO_MAXIMO = 0.9;     // ~52 graus
export const INCLINACAO_MAXIMA = 0.2;

const RETA_INICIAL = 90;
const RETA = [20, 90];
const RETA_NO_APERTO = 25;          // para onde a reta mais longa encolhe
const RAMPA = 24;                   // trecho em que a curva entra e sai aos poucos
const ALTURA_MAXIMA = 20;

// Gerador de números com semente (mulberry32): a mesma semente dá sempre a mesma pista.
export function criarSorteio(semente) {
    let estado = semente >>> 0;
    return (minimo, maximo) => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return minimo + ((t ^ (t >>> 14)) >>> 0) / 4294967296 * (maximo - minimo);
    };
}

const suave = t => t * t * (3 - 2 * t);
const misturar = (a, b, t) => a + (b - a) * t;

export function criarPista(semente) {
    const sortear = criarSorteio(semente);

    // Amostras a cada PASSO; a primeira da lista é a de número "primeira".
    const amostras = [{ x: 0, y: 0, z: 0, rumo: 0, curva: 0, inclinacao: 0 }];
    let primeira = 0;

    let trecho = { inicio: 0, fim: RETA_INICIAL, pico: 0, rampa: 0 };
    let morro = { inicio: 0, fim: RETA_INICIAL, de: 0, ate: 0 };
    let rumoPrevisto = 0;           // rumo no fim do último trecho sorteado
    let proximoEhCurva = true;

    function sortearTrecho(inicio) {
        const curva = proximoEhCurva;
        proximoEhCurva = !proximoEhCurva;
        const escala = escalaDaPista(inicio);
        if (!curva) {
            const maior = misturar(RETA[1], RETA_NO_APERTO, apertoEm(inicio));
            return { inicio, fim: inicio + sortear(RETA[0], maior) * escala, pico: 0, rampa: 0 };
        }

        // Sorteia o rumo de chegada; a curva é a que leva até ele.
        let alvo = sortear(-RUMO_MAXIMO, RUMO_MAXIMO);
        if (Math.abs(alvo - rumoPrevisto) < 0.35) {
            alvo = rumoPrevisto > 0 ? rumoPrevisto - 0.6 : rumoPrevisto + 0.6;
        }
        const giro = alvo - rumoPrevisto;
        rumoPrevisto = alvo;
        const rampa = RAMPA * escala;
        const pico = Math.min(1 / (sortear(RAIO_MINIMO, 170) * escala), Math.abs(giro) / rampa);
        const comprimento = Math.abs(giro) / pico + rampa;
        return { inicio, fim: inicio + comprimento, pico: Math.sign(giro) * pico, rampa };
    }

    function sortearMorro(inicio, de) {
        // Estica só no comprimento: mais alto também, a crista esconderia os obstáculos por mais tempo.
        const base = sortear(70, 160);
        const comprimento = base * escalaDaPista(inicio);
        // O smoothstep tem inclinação máxima de 1,5 x a média.
        const desnivel = INCLINACAO_MAXIMA * base / 1.5;
        const ate = sortear(Math.max(0, de - desnivel), Math.min(ALTURA_MAXIMA, de + desnivel));
        return { inicio, fim: inicio + comprimento, de, ate };
    }

    function curvaEm(s) {
        while (s >= trecho.fim) trecho = sortearTrecho(trecho.fim);
        if (!trecho.pico) return 0;
        const daBorda = Math.min(s - trecho.inicio, trecho.fim - s);
        return trecho.pico * suave(Math.min(1, daBorda / trecho.rampa));
    }

    function alturaEm(s) {
        while (s >= morro.fim) morro = sortearMorro(morro.fim, morro.ate);
        return misturar(morro.de, morro.ate, suave((s - morro.inicio) / (morro.fim - morro.inicio)));
    }

    function gerarAmostra() {
        const anterior = amostras[amostras.length - 1];
        const s = (primeira + amostras.length) * PASSO;
        const curva = curvaEm(s - PASSO / 2);
        const rumo = anterior.rumo + curva * PASSO;
        const rumoMedio = (anterior.rumo + rumo) / 2;
        const y = alturaEm(s);
        amostras.push({
            x: anterior.x + Math.sin(rumoMedio) * PASSO,
            y,
            z: anterior.z - Math.cos(rumoMedio) * PASSO,
            rumo,
            curva,
            inclinacao: (y - anterior.y) / PASSO,
        });
    }

    // Ponto do centro em qualquer distância. Antes do que ainda está guardado, devolve o mais antigo.
    function ponto(s) {
        if (!Number.isFinite(s)) throw new RangeError(`distância inválida: ${s}`);
        const posicao = Math.max(0, s / PASSO - primeira);
        const i = Math.floor(posicao);
        while (amostras.length < i + 2) gerarAmostra();
        const [a, b, t] = [amostras[i], amostras[i + 1], posicao - i];
        return {
            x: misturar(a.x, b.x, t),
            y: misturar(a.y, b.y, t),
            z: misturar(a.z, b.z, t),
            rumo: misturar(a.rumo, b.rumo, t),
            curva: misturar(a.curva, b.curva, t),
            inclinacao: misturar(a.inclinacao, b.inclinacao, t),
        };
    }

    // Libera a memória do que já ficou para trás.
    function descartarAntesDe(s) {
        const quantas = Math.min(Math.floor(s / PASSO) - primeira, amostras.length - 2);
        if (!(quantas > 0)) return;     // também com distância inválida (NaN)
        amostras.splice(0, quantas);
        primeira += quantas;
    }

    return { ponto, descartarAntesDe };
}
