// Obstáculos sorteados ao longo da pista, em fileiras. Só lógica, sem desenho.
//
// Sempre há passagem, de qualquer ponto da trilha: o galho se pula, o laguinho se pula ou
// se contorna, e cada pedra tem um lado livre que dá tempo de alcançar mesmo contra a curva.

import { velocidadeDaTrilha } from './movimento.js';
import { criarSorteio, MEIA_LARGURA } from './pista.js';

export const PRIMEIRA_FILEIRA = 110;
export const MEIA_PASSAGEM = 1.6;        // toda fileira de pedras e laguinhos deixa 3,2 m livres
export const MEIA_PEDRA_MAXIMA = 1.2;

const ALTURA_GALHO = 0.7;
const ALTURA_PEDRA = 2.4;                // mais alta que o pulo: só desviando
const CHANCE_GALHO = 0.35;
const MEIA_PEDRA_MINIMA = 0.8;
const MEIO_LAGUINHO = [1.3, 2.2];

// Tempo entre fileiras, em segundos. O mínimo cobre sair da frente da pedra mais larga
// contra a curva mais forte (~0,9 s) e ainda sobra para reagir.
const INTERVALO_MINIMO = 1.4;
const INTERVALO_EXTRA = 0.9;             // a mais no começo; some aos poucos
const DISTANCIA_APERTO = 2500;
const FOLGA_DO_PULO = 0.35;              // depois do galho, o cervo ainda está pousando

export function criarObstaculos(semente) {
    const sortear = criarSorteio(semente ^ 0x9e3779b9);
    let lista = [];
    let proxima = PRIMEIRA_FILEIRA;      // onde fica a próxima fileira
    let proximoId = 0;

    const incluir = obstaculo => lista.push({ id: proximoId++, s: proxima, ...obstaculo });

    function incluirNoLado(inicio, fim) {
        const espaco = (fim - inicio) / 2;
        const laguinho = espaco >= MEIO_LAGUINHO[0] && sortear(0, 1) < 0.5;
        const [minima, maxima] = laguinho ? MEIO_LAGUINHO : [MEIA_PEDRA_MINIMA, MEIA_PEDRA_MAXIMA];
        const meiaLargura = sortear(minima, Math.min(maxima, espaco));
        incluir({
            tipo: laguinho ? 'laguinho' : 'pedra',
            lateral: sortear(inicio + meiaLargura, fim - meiaLargura),
            meiaLargura,
            meioComprimento: laguinho ? sortear(1.2, 1.9) : meiaLargura * 0.8,
            altura: laguinho ? 0 : ALTURA_PEDRA,
        });
    }

    function sortearFileira() {
        const aperto = 1 - Math.exp(-proxima / DISTANCIA_APERTO);     // 0 no começo, tende a 1
        const galho = sortear(0, 1) < CHANCE_GALHO;
        if (galho) {
            incluir({ tipo: 'galho', lateral: 0, meiaLargura: MEIA_LARGURA, meioComprimento: 0.35, altura: ALTURA_GALHO });
        } else {
            const limite = MEIA_LARGURA - MEIA_PASSAGEM;
            const passagem = sortear(-limite, limite);
            const lados = [[-MEIA_LARGURA, passagem - MEIA_PASSAGEM], [passagem + MEIA_PASSAGEM, MEIA_LARGURA]]
                .sort(([a, b], [c, d]) => (d - c) - (b - a));
            incluirNoLado(...lados[0]);
            const [inicio, fim] = lados[1];
            const cabe = fim - inicio >= MEIA_PEDRA_MINIMA * 2;
            if (cabe && sortear(0, 1) < 0.3 + 0.5 * aperto) incluirNoLado(inicio, fim);
        }

        const intervalo = INTERVALO_MINIMO + INTERVALO_EXTRA * (1 - aperto) + sortear(0, 0.6)
            + (galho ? FOLGA_DO_PULO : 0);
        // A velocidade é a de quem chega à próxima fileira, que é a maior do trecho.
        const estimada = proxima + velocidadeDaTrilha(proxima) * intervalo;
        proxima += velocidadeDaTrilha(estimada) * intervalo;
    }

    // Obstáculos com o centro entre as duas distâncias.
    function entre(de, ate) {
        while (proxima <= ate) sortearFileira();
        return lista.filter(({ s }) => s >= de && s <= ate);
    }

    function descartarAntesDe(s) {
        if (lista.length && lista[0].s < s) lista = lista.filter(obstaculo => obstaculo.s >= s);
    }

    return { entre, descartarAntesDe };
}
