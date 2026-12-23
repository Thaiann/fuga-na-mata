// Obstáculos sorteados ao longo da pista, em fileiras. Só lógica, sem desenho.
//
// Sempre há passagem, de qualquer ponto da trilha: o galho se pula, o laguinho se pula ou
// se contorna, e cada pedra tem um lado livre que dá tempo de alcançar mesmo contra a curva.
// Exceção rara: quem chega à borda antes de reagir pode ter de pisar no mato (docs/decisoes.md).
// O bicho que cruza vem sozinho na fileira e é baixo: pular sempre resolve.

import { PUXAO_MAXIMO, VELOCIDADE_LATERAL } from './movimento.js';
import { criarSorteio, MEIA_LARGURA } from './pista.js';
import { apertoEm, velocidadeDaTrilha } from './ritmo.js';

export const PRIMEIRA_FILEIRA = 150;
export const MEIA_PASSAGEM = 1.6;        // toda fileira de pedras e laguinhos deixa 3,2 m livres
export const MEIA_PEDRA_MAXIMA = 1.2;

const ALTURA_GALHO = 0.7;
const ALTURA_BICHO = 0.7;
const ALTURA_PEDRA = 2.4;                // mais alta que o pulo: só desviando
const CHANCE_GALHO = 0.22;

// Bicho cruzando: espera no mato e sai quando o cervo chega a "gatilho" metros dele. No ritmo
// normal, os dois chegam juntos ao ponto de encontro, sorteado dentro da trilha.
export const PRIMEIRO_BICHO = 1000;       // ~20 s de partida
export const ESPERA_DO_BICHO = 9;        // metros do centro da trilha
const CHANCE_BICHO = 0.15;
const ENCONTRO_MAXIMO = 3;
const VELOCIDADE_BICHO = [5.5, 7.5];     // m/s, de lado

const MEIA_PEDRA_MINIMA = 0.8;
const MEIO_LAGUINHO = [1.3, 2.2];
const CHANCE_LAGUINHO = 0.2;             // onde ele cabe; no resto, pedra: pular sem olhar não basta

// Tempo entre fileiras, em segundos. Quando as pedras deixam a passagem longe, a fileira
// ganha o tempo de reagir e chegar lá de qualquer ponto da trilha, contra a curva mais forte.
const INTERVALO_MINIMO = 0.8;
const INTERVALO_EXTRA = 0.4;             // a mais no começo; some aos poucos
const INTERVALO_SORTEADO = [0.35, 0.1];  // até quanto o sorteio soma, no começo e no aperto total
const FOLGA_DO_PULO = 0.35;              // depois do galho ou do bicho, o cervo ainda está pousando
const TEMPO_DE_REAGIR = 0.65;
const TRAVESSIA = VELOCIDADE_LATERAL * (1 - PUXAO_MAXIMO);       // m/s de lado, contra a curva
const FOLGA_DO_CORPO = 0.5;              // de cada lado da pedra, para o centro do cervo
const FRESTA = 0.7;                      // sobra menor que esta, em metros, não conta como passagem

// A maior distância, de um ponto da trilha até o lugar livre de pedras mais próximo.
export function maiorDesvio(itens) {
    const pedras = itens.filter(({ tipo }) => tipo === 'pedra').sort((a, b) => a.lateral - b.lateral);
    let [maior, inicio, fim] = [0, -MEIA_LARGURA, -MEIA_LARGURA];
    const medir = () => {
        const naBorda = inicio <= -MEIA_LARGURA || fim >= MEIA_LARGURA - FRESTA;      // só dá para sair por um lado
        maior = Math.max(maior, (fim - inicio) / (naBorda ? 1 : 2));
    };
    for (const { lateral, meiaLargura } of pedras) {
        const [de, ate] = [lateral - meiaLargura - FOLGA_DO_CORPO, lateral + meiaLargura + FOLGA_DO_CORPO];
        if (de > fim + FRESTA) {
            medir();
            inicio = de;
        }
        fim = Math.min(MEIA_LARGURA, ate);
    }
    medir();
    return maior;
}

export function criarObstaculos(semente) {
    const sortear = criarSorteio(semente ^ 0x9e3779b9);
    let lista = [];
    let proxima = PRIMEIRA_FILEIRA;      // onde fica a próxima fileira
    let intervalo = Infinity;            // tempo desde a fileira anterior
    let folga = 0;                       // a mais, se a anterior foi um galho ou um bicho
    let proximoId = 0;
    let fileira = [];

    const incluir = obstaculo => fileira.push(obstaculo);

    // Um obstáculo no lado e, com a chance dada, outros no espaço que sobrar em volta dele.
    function incluirNoLado(inicio, fim, chanceDeMais) {
        const espaco = (fim - inicio) / 2;
        const laguinho = espaco >= MEIO_LAGUINHO[0] && sortear(0, 1) < CHANCE_LAGUINHO;
        const [minima, maxima] = laguinho ? MEIO_LAGUINHO : [MEIA_PEDRA_MINIMA, MEIA_PEDRA_MAXIMA];
        const meiaLargura = sortear(minima, Math.min(maxima, espaco));
        const lateral = sortear(inicio + meiaLargura, fim - meiaLargura);
        incluir({
            tipo: laguinho ? 'laguinho' : 'pedra',
            lateral,
            meiaLargura,
            meioComprimento: laguinho ? sortear(1.2, 1.9) : meiaLargura * 0.8,
            altura: laguinho ? 0 : ALTURA_PEDRA,
        });
        for (const [de, ate] of [[inicio, lateral - meiaLargura], [lateral + meiaLargura, fim]]) {
            const cabe = ate - de >= MEIA_PEDRA_MINIMA * 2;
            if (cabe && sortear(0, 1) < chanceDeMais) incluirNoLado(de, ate, chanceDeMais);
        }
    }

    function incluirBicho() {
        const sentido = sortear(0, 1) < 0.5 ? -1 : 1;                // para onde ele corre
        const encontro = sortear(-ENCONTRO_MAXIMO, ENCONTRO_MAXIMO);
        const velocidade = sortear(...VELOCIDADE_BICHO);
        const demora = (ESPERA_DO_BICHO + sentido * encontro) / velocidade;
        incluir({
            tipo: 'bicho',
            lateral: -sentido * ESPERA_DO_BICHO,                     // muda durante a partida
            meiaLargura: 0.7,
            meioComprimento: 0.35,
            altura: ALTURA_BICHO,
            sentido,
            velocidade,
            gatilho: demora * velocidadeDaTrilha(proxima),
        });
    }

    function sortearFileira() {
        fileira = [];
        const aperto = apertoEm(proxima);
        const sorte = sortear(0, 1);
        const galho = sorte < CHANCE_GALHO;
        const bicho = !galho && proxima >= PRIMEIRO_BICHO && sorte < CHANCE_GALHO + CHANCE_BICHO;
        if (galho) {
            incluir({ tipo: 'galho', lateral: 0, meiaLargura: MEIA_LARGURA, meioComprimento: 0.35, altura: ALTURA_GALHO });
        } else if (bicho) {
            incluirBicho();
        } else {
            const limite = MEIA_LARGURA - MEIA_PASSAGEM;
            const passagem = sortear(-limite, limite);
            const lados = [[-MEIA_LARGURA, passagem - MEIA_PASSAGEM], [passagem + MEIA_PASSAGEM, MEIA_LARGURA]]
                .sort(([a, b], [c, d]) => (d - c) - (b - a));
            const chanceDeMais = 0.4 + 0.5 * aperto;
            incluirNoLado(...lados[0], chanceDeMais);
            const [inicio, fim] = lados[1];
            const cabe = fim - inicio >= MEIA_PEDRA_MINIMA * 2;
            if (cabe && sortear(0, 1) < chanceDeMais) incluirNoLado(inicio, fim, chanceDeMais);
        }

        const falta = TEMPO_DE_REAGIR + folga + maiorDesvio(fileira) / TRAVESSIA - intervalo;
        if (falta > 0) proxima += velocidadeDaTrilha(proxima) * falta;
        for (const obstaculo of fileira) lista.push({ id: proximoId++, s: proxima, ...obstaculo });

        folga = galho || bicho ? FOLGA_DO_PULO : 0;
        const sorteado = INTERVALO_SORTEADO[0] + (INTERVALO_SORTEADO[1] - INTERVALO_SORTEADO[0]) * aperto;
        intervalo = INTERVALO_MINIMO + INTERVALO_EXTRA * (1 - aperto) + sortear(0, sorteado) + folga;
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
