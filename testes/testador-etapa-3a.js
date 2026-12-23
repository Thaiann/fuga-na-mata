// Testes escritos pelo subagente testador na etapa 3A: passagem no pior caso e partidas longas.

import { VELOCIDADE_LATERAL } from '../js/movimento.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida, DISTANCIA_INICIAL, VIDAS } from '../js/partida.js';
import { criarPista } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const REACAO = 0.25;
const SEMENTES_EXTREMAS = [0, 0x9e3779b9, 2 ** 32 - 1, 1e30];

// Sai da fileira "de" num ponto da trilha, passa a reação sem corrigir nada e tenta chegar ao alvo.
function escapa(pista, de, ate, lateral, velocidadeLateral, alvo, pulaLaguinho) {
    const partida = criarPartida(pista, { entre: (a, b) => ate.filter(({ s }) => s >= a && s <= b) });
    const { cervo } = partida;
    const galho = ['galho', 'bicho'].includes(de[0].tipo);      // o bicho também se pula
    Object.assign(cervo, {
        s: de[0].s + (galho ? -0.85 : 0.5 + de[0].meioComprimento),
        lateral, velocidadeLateral, velocidade: velocidadeDaTrilha(de[0].s),
        // Pulo mais tarde possível: ainda subindo ao encostar no galho.
        ...(galho && { altura: 0.7, velocidadeVertical: 8.2, noAr: true }),
    });
    while (cervo.s < ate[0].s + 4 && !partida.batidas) {
        const desvio = alvo - cervo.lateral - cervo.velocidadeLateral / 12;
        const direcao = partida.tempo < REACAO ? Math.sign(velocidadeLateral)
            : Math.abs(desvio) < 0.08 ? 0 : Math.sign(desvio);
        const falta = (ate[0].s - cervo.s) / cervo.velocidade;
        partida.avancar({ direcao, pular: pulaLaguinho && falta > 0 && falta < 0.33 }, QUADRO);
    }
    return !partida.batidas;
}

export default function registrar({ teste, igual }) {
    teste('testador: de qualquer ponto da trilha, com reação de 250 ms, dá para escapar das moitas aos 90 s e aos 4 minutos', () => {
        for (let semente = 0; semente < 10; semente++) {
            const pista = criarPista(semente * 104729);
            const obstaculos = criarObstaculos(semente * 104729);
            const pares = [90, 240].flatMap(segundos => {
                const trecho = obstaculos.entre(distanciaAos(segundos), distanciaAos(segundos + 15));
                const fileiras = [...Map.groupBy(trecho, ({ s }) => s).values()];
                return fileiras.slice(1).map((fileira, i) => [fileiras[i], fileira]);
            });
            for (const [de, ate] of pares) {
                const moitas = ate.filter(({ tipo }) => tipo === 'moita');
                if (!moitas.length) continue;
                for (let lateral = -5; lateral <= 5; lateral++) {
                    const ocupado = !['galho', 'coruja'].includes(de[0].tipo)
                        && de.some(o => Math.abs(lateral - o.lateral) < o.meiaLargura + 0.35);
                    if (ocupado) continue;
                    const lados = [lateral, ...moitas.flatMap(o => [-1, 1].map(lado => o.lateral + lado * (o.meiaLargura + 0.5)))];
                    for (const inercia of [-VELOCIDADE_LATERAL, VELOCIDADE_LATERAL]) {
                        // Quem chega à borda antes de reagir pode sair pelo mato (docs/decisoes.md).
                        const limite = inercia * lateral > 0 && Math.abs(lateral) + VELOCIDADE_LATERAL * REACAO >= 5 ? 5.6 : 5;
                        const alvos = lados.filter(alvo => Math.abs(alvo) < limite);
                        const passou = alvos.some(alvo => [false, true].some(pula => escapa(pista, de, ate, lateral, inercia, alvo, pula)));
                        if (!passou) throw new Error(`semente ${semente * 104729}, fileira em ${ate[0].s} m, saindo de ${lateral} m com ${inercia} m/s de lado`);
                    }
                }
            }
        }
    });

    teste('testador: 50 km com quadros irregulares e sementes extremas, sem salto nem número inválido', () => {
        const quadros = [1 / 240, 0.1, 0, QUADRO, 5, 1 / 30, NaN, 0.0001];
        for (const semente of SEMENTES_EXTREMAS) {
            const [pista, obstaculos] = [criarPista(semente), criarObstaculos(semente)];
            const partida = criarPartida(pista, obstaculos);
            const { cervo } = partida;
            for (let i = 0; cervo.s < 50000; i++) {
                const antes = cervo.s;
                partida.avancar({ direcao: Math.sin(i / 50) > 0 ? 1 : -1, pular: i % 30 === 0 }, quadros[i % quadros.length]);
                const certo = cervo.s >= antes && cervo.s - antes < velocidadeDaTrilha(cervo.s) * 0.1 + 0.1 && cervo.altura >= 0
                    && Number.isFinite(cervo.lateral) && partida.distancia >= 0 && partida.distancia <= DISTANCIA_INICIAL;
                if (!certo) throw new Error(`semente ${semente}, quadro ${i}: ${JSON.stringify(partida)}`);
                partida.distancia = DISTANCIA_INICIAL;       // sem captura, para a corrida seguir
                partida.capturado = false;
                partida.vidas = VIDAS;
                obstaculos.descartarAntesDe(cervo.s - 12);
                pista.descartarAntesDe(cervo.s - 184);
            }
            igual(partida.batidas > 10, true, `semente ${semente}, ${partida.batidas} batidas:`);
        }
    });
}
