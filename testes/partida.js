// Testes das regras da partida: batida, tontura, distância da onça e captura.

import { velocidadeDaTrilha, VELOCIDADE_MAXIMA } from '../js/movimento.js';
import {
    criarPartida, DISTANCIA_INICIAL, encosta, PERDA_NA_BATIDA, recuperacao, TEMPO_TONTO,
} from '../js/partida.js';
import { criarPlacar, formatarTempo } from '../js/placar.js';

const QUADRO = 1 / 60;
const reta = { ponto: () => ({ curva: 0 }) };
const NADA = { direcao: 0, pular: false };

const galho = (id, s) => ({ id, s, tipo: 'galho', lateral: 0, meiaLargura: 5, meioComprimento: 0.35, altura: 0.7 });
const comObstaculos = (...lista) => criarPartida(reta, { entre: (de, ate) => lista.filter(({ s }) => s >= de && s <= ate) });

function correr(partida, segundos, comandos = NADA, quadro = QUADRO) {
    for (let i = 0; i < Math.round(segundos / quadro); i++) partida.avancar(comandos, quadro);
    return partida;
}

export default function registrar({ teste, igual }) {
    teste('partida: a velocidade sobe sempre, chega a ~76 m/s em 1 minuto e nunca passa do máximo', () => {
        const partida = correr(comObstaculos(), 5);
        const cedo = partida.cervo.velocidade;
        correr(partida, 55);
        const umMinuto = partida.cervo.velocidade;
        correr(partida, 600);
        igual(cedo < 50 && umMinuto > 74 && umMinuto < 78, true, `${cedo} e ${umMinuto}:`);
        igual(partida.cervo.velocidade > 94.9 && partida.cervo.velocidade <= VELOCIDADE_MAXIMA, true, 'no fim:');
    });

    teste('partida: a batida tira distância e metade da velocidade, e deixa tonto por um tempo', () => {
        const partida = comObstaculos(galho(1, 80));
        while (!partida.batidas) partida.avancar(NADA, QUADRO);
        const { cervo, distancia } = partida;
        igual([distancia, cervo.velocidade < velocidadeDaTrilha(80) * 0.6], [DISTANCIA_INICIAL - PERDA_NA_BATIDA, true]);
        correr(partida, TEMPO_TONTO - 0.1);
        igual([cervo.tonto > 0, partida.distancia], [true, distancia], 'ainda tonto:');
        correr(partida, 0.3);
        igual([cervo.tonto, partida.distancia > distancia, partida.batidas], [0, true, 1], 'depois:');
    });

    teste('partida: tonto, não conta outra batida', () => {
        const partida = correr(comObstaculos(galho(1, 80), galho(2, 88)), 6);
        igual(partida.batidas, 1);
    });

    teste('partida: três batidas próximas capturam, e a partida para', () => {
        const partida = correr(comObstaculos(galho(1, 80), galho(2, 145), galho(3, 210)), 15);
        igual([partida.batidas, partida.distancia, partida.capturado], [3, 0, true]);
        const antes = JSON.stringify(partida);
        correr(partida, 1, { direcao: 1, pular: true });
        igual(JSON.stringify(partida), antes);
    });

    teste('partida: três batidas espaçadas não capturam', () => {
        const partida = correr(comObstaculos(galho(1, 80), galho(2, 380), galho(3, 680)), 45);
        igual([partida.batidas, partida.capturado], [3, false]);
    });

    teste('partida: fora da trilha a onça chega em cerca de 10 s', () => {
        const partida = comObstaculos();
        while (!partida.capturado && partida.tempo < 60) partida.avancar({ direcao: 1, pular: false }, QUADRO);
        igual(partida.tempo > 10 && partida.tempo < 12, true, `${partida.tempo} s:`);
    });

    teste('partida: a recuperação de uma batida vai de ~10 s a ~40 s, e não passa da distância inicial', () => {
        igual([Math.round(PERDA_NA_BATIDA / recuperacao(0)), Math.round(PERDA_NA_BATIDA / recuperacao(900))], [10, 40]);
        igual(correr(comObstaculos(), 5).distancia, DISTANCIA_INICIAL);
    });

    teste('partida: pular passa o galho e o laguinho, mas não a pedra', () => {
        const cervo = { s: 0, lateral: 0, altura: 1.8 };
        const pedra = { s: 0, lateral: 0, meiaLargura: 1, meioComprimento: 1, altura: 2.4 };
        const laguinho = { ...pedra, altura: 0 };
        igual([encosta(cervo, galho(1, 0)), encosta(cervo, laguinho), encosta(cervo, pedra)], [false, false, true]);
        igual(encosta({ ...cervo, altura: 0 }, laguinho), true, 'laguinho no chão:');
    });

    teste('partida: na velocidade máxima, nenhum galho é atravessado, nem a 10 quadros por segundo', () => {
        for (const quadro of [1 / 144, QUADRO, 0.1]) {
            for (let i = 0; i < 40; i++) {
                const partida = comObstaculos(galho(1, 20060 + i * 0.1));
                Object.assign(partida.cervo, { s: 20000, velocidade: VELOCIDADE_MAXIMA });
                correr(partida, 3, NADA, quadro);
                igual(partida.batidas, 1, `quadro de ${quadro} s, posição ${i}:`);
            }
        }
    });

    teste('partida: o bicho espera, cruza junto com o cervo e bate em quem não pula', () => {
        const bicho = () => ({
            id: 1, s: 1000, tipo: 'bicho', lateral: -9, meiaLargura: 0.5, meioComprimento: 0.3, altura: 0.7,
            sentido: 1, velocidade: 6, gatilho: 1.5 * velocidadeDaTrilha(1000),
        });
        for (const pula of [false, true]) {
            const cruzando = bicho();
            const partida = comObstaculos(cruzando);
            const { cervo } = partida;
            Object.assign(cervo, { s: 900, velocidade: velocidadeDaTrilha(900) });
            while (cervo.s < 1000 - cruzando.gatilho - 1) partida.avancar(NADA, QUADRO);
            igual(cruzando.lateral, -9, 'antes de o cervo chegar perto:');
            while (cervo.s < 1000 && !partida.batidas) {
                partida.avancar({ direcao: 0, pular: pula && (1000 - cervo.s) / cervo.velocidade < 0.33 }, QUADRO);
            }
            igual(Math.abs(cruzando.lateral) < 0.8, true, `encontro em ${cruzando.lateral}:`);
            igual(partida.batidas, pula ? 0 : 1, pula ? 'pulando:' : 'sem pular:');
        }
    });

    teste('partida: tempo inválido não muda nada, e o pulo pedido nesse quadro não se perde', () => {
        const partida = correr(comObstaculos(), 1);
        const { tempo } = partida;
        for (const dt of [0, -1, NaN]) partida.avancar({ direcao: 0, pular: true }, dt);
        igual(partida.tempo, tempo);
        partida.avancar(NADA, QUADRO);
        igual(partida.cervo.noAr, true);
    });

    teste('placar: mostra tempo, distância, perigo e captura, e some ao recomeçar', () => {
        igual([0, 9.99, 60, 754].map(formatarTempo), ['0:00', '0:09', '1:00', '12:34']);
        const raiz = document.createElement('div');
        raiz.innerHTML = `<p id="tempo"></p><p id="recorde" hidden></p><p id="metros"></p><div id="medidor"><div id="barra"></div></div>
            <section id="captura" hidden><b id="tempo-final"></b><p id="recorde-final" hidden></p><button id="de-novo"></button></section>`;
        let cliques = 0;
        const placar = criarPlacar(raiz, () => cliques++);
        const ler = () => [
            raiz.querySelector('#metros').textContent, raiz.querySelector('#medidor').classList.contains('perigo'),
            raiz.querySelector('#captura').hidden, raiz.querySelector('#tempo-final').textContent,
        ];
        const recorde = { melhor: 0, novo: false };
        const [melhor, melhorFinal] = ['#recorde', '#recorde-final'].map(seletor => raiz.querySelector(seletor));
        placar.atualizar({ tempo: 5, distancia: 30, capturado: false }, recorde);
        igual(melhor.hidden, true, 'sem recorde:');
        igual(ler().slice(0, 3), ['30 m', false, true]);
        placar.atualizar({ tempo: 61, distancia: 12, capturado: false }, recorde);
        igual(ler().slice(0, 3), ['12 m', true, true]);
        Object.assign(recorde, { melhor: 62, novo: true });
        placar.atualizar({ tempo: 62, distancia: 0, capturado: true }, recorde);
        igual([melhor.textContent, melhorFinal.textContent, melhorFinal.hidden], ['Recorde 1:02', 'Novo recorde!', false]);
        igual(ler(), ['0 m', true, false, '1:02']);
        raiz.querySelector('#de-novo').click();
        recorde.novo = false;
        placar.atualizar({ tempo: 0, distancia: 30, capturado: false }, recorde);
        igual([cliques, ...ler().slice(0, 3)], [1, '30 m', false, true]);
        placar.atualizar({ tempo: 20, distancia: 0, capturado: true }, recorde);
        igual(melhorFinal.textContent, 'Recorde: 1:02', 'sem bater o recorde:');
    });
}
