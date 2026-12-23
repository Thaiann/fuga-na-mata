// Testes dos obstáculos sorteados: variedade, repetição pela semente e passagem garantida.

import { criarObstaculos, ESPERA_DO_BICHO, maiorDesvio, MEIA_PASSAGEM, PRIMEIRA_CORUJA, PRIMEIRA_FILEIRA, PRIMEIRO_BICHO } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const CORPO = 0.5;                       // meia largura do cervo, com folga

function fileiras(obstaculos, ate) {
    const porDistancia = Map.groupBy(obstaculos.entre(0, ate), ({ s }) => s);
    return [...porDistancia].map(([s, itens]) => ({ s, itens }));
}

// Trechos da trilha livres dos obstáculos dados, para o centro do cervo.
function livres(itens) {
    let trechos = [[-MEIA_LARGURA + 0.3, MEIA_LARGURA - 0.3]];
    for (const { lateral, meiaLargura } of itens) {
        const [a, b] = [lateral - meiaLargura - CORPO, lateral + meiaLargura + CORPO];
        trechos = trechos.flatMap(([de, ate]) => [[de, Math.min(ate, a)], [Math.max(de, b), ate]])
            .filter(([de, ate]) => ate - de > 0.2);
    }
    return trechos;
}

// Jogador simulado: vai ao trecho livre mais próximo das moitas, pula galhos, laguinhos e bichos, e se abaixa da coruja.
// Só olha a próxima fileira, só depois de passar a anterior, e só até onde a névoa deixa ver.
function jogar(semente, inicio, distancia) {
    const [pista, obstaculos] = [criarPista(semente), criarObstaculos(semente)];
    const partida = criarPartida(pista, obstaculos);
    const { cervo } = partida;
    Object.assign(cervo, { s: inicio, lateral: semente % 2 ? 4.5 : -4.5 });
    // Largado no meio de um intervalo: a primeira fileira vem com o tempo de atravessar a trilha, como no jogo.
    const livre = inicio + velocidadeDaTrilha(inicio) * 1.6;
    obstaculos.entre(0, livre);
    obstaculos.descartarAntesDe(livre);
    cervo.velocidade = inicio > 20 ? velocidadeDaTrilha(inicio) : 0;
    while (cervo.s < inicio + distancia && !partida.capturado && !partida.batidas) {
        const aFrente = obstaculos.entre(cervo.s - 2, cervo.s + visaoEm(cervo.s) * 0.85);       // no fim da névoa, quase não aparece
        const proxima = aFrente.filter(({ s }) => s === aFrente[0]?.s);
        const trechos = livres(proxima.filter(({ tipo }) => tipo === 'moita'));
        const alvo = trechos.map(([de, ate]) => {
            const folga = Math.min(0.5, (ate - de) / 2);
            return Math.max(de + folga, Math.min(ate - folga, cervo.lateral));
        }).sort((a, b) => Math.abs(a - cervo.lateral) - Math.abs(b - cervo.lateral))[0];
        // Conta com a inércia do desvio, como quem solta a seta um pouco antes.
        const desvio = alvo - cervo.lateral - cervo.velocidadeLateral / 12;
        const pular = proxima.some(({ s, lateral, meiaLargura, tipo }) =>
            tipo !== 'moita' && tipo !== 'coruja' && s > cervo.s && (s - cervo.s) / cervo.velocidade < 0.33
            && Math.abs(cervo.lateral - lateral) < meiaLargura + (tipo === 'bicho' ? 3 : 1));
        const abaixar = proxima.some(({ s, tipo }) => tipo === 'coruja' && (s - cervo.s) / cervo.velocidade < 0.25);
        partida.avancar({ direcao: Math.abs(desvio) < 0.08 ? 0 : Math.sign(desvio), pular, abaixar }, QUADRO);
        obstaculos.descartarAntesDe(cervo.s - 12);
        pista.descartarAntesDe(cervo.s - 100);
    }
    return partida;
}

export default function registrar({ teste, igual }) {
    teste('obstáculos: a semente repete a lista, e o jeito de pedir não muda o sorteio', () => {
        const [a, b] = [criarObstaculos(7), criarObstaculos(7)];
        for (let s = 0; s < 3000; s += 50) b.entre(s, s + 50);
        igual(a.entre(0, 3000), b.entre(0, 3000));
        igual(JSON.stringify(a.entre(0, 3000)) === JSON.stringify(criarObstaculos(8).entre(0, 3000)), false);
    });

    teste('obstáculos: os cinco tipos aparecem, e o começo da pista é livre', () => {
        const lista = criarObstaculos(3).entre(0, 5000);
        igual([...new Set(lista.map(({ tipo }) => tipo))].sort(), ['bicho', 'coruja', 'galho', 'laguinho', 'moita']);
        igual(lista[0].s, PRIMEIRA_FILEIRA);
    });

    teste('obstáculos: cada fileira fica na trilha e deixa a passagem combinada, em 100 pistas', () => {
        for (let semente = 0; semente < 100; semente++) {
            for (const { s, itens } of fileiras(criarObstaculos(semente * 7919), 10000)) {
                if (['galho', 'bicho', 'coruja'].includes(itens[0].tipo)) {
                    igual(itens.length, 1, `${itens[0].tipo} sozinho:`);
                    continue;
                }
                const bordas = itens.flatMap(i => [i.lateral - i.meiaLargura, i.lateral + i.meiaLargura]).sort((a, b) => a - b);
                const certo = bordas[0] >= -MEIA_LARGURA - 1e-9 && bordas.at(-1) <= MEIA_LARGURA + 1e-9;
                const limites = [-MEIA_LARGURA, ...bordas, MEIA_LARGURA];
                const maior = Math.max(...limites.map((l, i) => i % 2 ? l - limites[i - 1] : 0));
                if (!certo || maior < MEIA_PASSAGEM * 2 - 1e-9) throw new Error(`semente ${semente * 7919}, ${s} m, livre ${maior}`);
            }
        }
    });

    teste('obstáculos: os bichos só vêm depois do começo, saem do mato e sempre dá para pular', () => {
        let quantos = 0;
        for (let semente = 0; semente < 50; semente++) {
            for (const bicho of criarObstaculos(semente).entre(0, 10000).filter(({ tipo }) => tipo === 'bicho')) {
                quantos++;
                const certo = bicho.s >= PRIMEIRO_BICHO && bicho.lateral === -bicho.sentido * ESPERA_DO_BICHO
                    && bicho.altura < 1 && bicho.gatilho > 0 && bicho.gatilho < velocidadeDaTrilha(bicho.s) * 2.2;
                if (!certo) throw new Error(JSON.stringify(bicho));
            }
        }
        igual(quantos > 500, true, `${quantos} bichos:`);
    });

    teste('obstáculos: a coruja só vem depois do começo, na largura da trilha, e dá tempo de pousar antes de abaixar', () => {
        let quantas = 0;
        for (let semente = 0; semente < 60; semente++) {
            const lista = fileiras(criarObstaculos(semente * 7919), distanciaAos(300));
            lista.forEach(({ s, itens: [coruja] }, i) => {
                if (coruja.tipo !== 'coruja') return;
                quantas++;
                igual([s >= PRIMEIRA_CORUJA, coruja.lateral, coruja.meiaLargura], [true, 0, MEIA_LARGURA], `semente ${semente * 7919}, ${s} m:`);
                const tempo = (s - lista[i - 1].s) / velocidadeDaTrilha(s);
                const pulou = lista[i - 1].itens.some(({ tipo }) => ['galho', 'bicho', 'laguinho'].includes(tipo));
                igual(tempo >= (pulou ? 1 : 0.8) - 0.02, true, `semente ${semente * 7919}, ${s} m, ${tempo} s:`);
            });
        }
        igual(quantas > 200, true, `${quantas} corujas:`);
    });

    teste('obstáculos: o maior desvio ignora laguinhos e não conta fresta apertada como passagem', () => {
        const moita = (lateral, meiaLargura = 1) => ({ tipo: 'moita', lateral, meiaLargura });
        const desvio = (...itens) => Number(maiorDesvio(itens).toFixed(6));
        igual(desvio({ tipo: 'laguinho', lateral: 0, meiaLargura: 2 }), 0, 'laguinho:');
        igual(desvio(moita(0)), 1.5, 'no meio, sai pelos dois lados:');
        igual([desvio(moita(-4)), desvio(moita(4))], [2.5, 2.5], 'na borda, só por um:');
        igual(desvio(moita(1.6), moita(-1.6)), 3.1, 'fresta de 0,2 m:');
        igual(desvio(moita(-2), moita(2)), 1.5, 'vão largo:');
    });

    teste('obstáculos: depois do que se pula, a fileira seguinte dá tempo de pousar, reagir e desviar', () => {
        const quantos = { galho: 0, bicho: 0, laguinho: 0 };
        for (let semente = 0; semente < 60; semente++) {
            const lista = fileiras(criarObstaculos(semente * 7919), distanciaAos(150));
            for (let i = 1; i < lista.length; i++) {
                const pulado = lista[i - 1].itens.find(({ tipo }) => tipo !== 'moita' && tipo !== 'coruja');
                if (!pulado) continue;
                quantos[pulado.tipo]++;
                const tempo = (lista[i].s - lista[i - 1].s) / velocidadeDaTrilha(lista[i].s);
                // 0,35 s para pousar, 0,65 s para reagir e a travessia a 7,2 m/s, contra a curva mais forte.
                const preciso = 0.35 + 0.65 + maiorDesvio(lista[i].itens) / 7.2;
                if (tempo < preciso - 0.02) throw new Error(`semente ${semente * 7919}, ${pulado.tipo} em ${lista[i - 1].s} m: ${tempo} s de ${preciso}`);
            }
        }
        igual(Object.values(quantos).every(vezes => vezes > 100), true, `${JSON.stringify(quantos)}:`);
    });

    teste('obstáculos: descartar os de trás não muda os da frente', () => {
        const obstaculos = criarObstaculos(5);
        const antes = obstaculos.entre(500, 900);
        obstaculos.descartarAntesDe(500);
        igual([obstaculos.entre(0, 499), obstaculos.entre(500, 900)], [[], antes]);
    });

    teste('obstáculos: pular sem parar no centro, sem olhar, dura no máximo 30 s na mediana', () => {
        const tempos = Array.from({ length: 101 }, (_, i) => {
            const [pista, obstaculos] = [criarPista(i * 7919 + 1), criarObstaculos(i * 7919 + 1)];
            const partida = criarPartida(pista, obstaculos);
            while (!partida.capturado && partida.tempo < 300) {
                const desvio = -partida.cervo.lateral - partida.cervo.velocidadeLateral / 12;
                partida.avancar({ direcao: Math.abs(desvio) < 0.1 ? 0 : Math.sign(desvio), pular: true }, QUADRO);
                obstaculos.descartarAntesDe(partida.cervo.s - 12);
                pista.descartarAntesDe(partida.cervo.s - 100);
            }
            return partida.tempo;
        }).sort((a, b) => a - b);
        igual(tempos[50] <= 30, true, `mediana de ${tempos[50]} s:`);
    });

    teste('obstáculos: em 40 pistas dá para passar sem bater, do começo aos 5 minutos', () => {
        for (let semente = 0; semente < 40; semente++) {
            for (const segundos of [0, 30, 60, 90, 120, 150, 180, 210, 240, 270]) {
                const inicio = distanciaAos(segundos);
                const distancia = distanciaAos(segundos + 30) - inicio;
                const { batidas, cervo } = jogar(semente * 104729 + semente % 2, inicio, distancia);
                // Não chegar ao fim (capturado no mato, por exemplo) também é falha.
                if (batidas || cervo.s < inicio + distancia) {
                    throw new Error(`semente ${semente * 104729 + semente % 2}, ${batidas} batidas, parou em ${cervo.s} m, a ${cervo.lateral} do centro`);
                }
            }
        }
    });
}
