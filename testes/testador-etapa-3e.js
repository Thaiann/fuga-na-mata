// Testes escritos pelo subagente testador na etapa 3E: a última batida em quadros longos, e o placar da página de verdade.

import { criarPartida, DISTANCIA_INICIAL, TEMPO_TONTO, VIDAS } from '../js/partida.js';
import { criarPlacar } from '../js/placar.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

const reta = { ponto: () => ({ curva: 0 }) };
const NADA = { direcao: 0, pular: false };
const galho = (id, s) => ({ id, s, tipo: 'galho', lateral: 0, meiaLargura: 11, meioComprimento: 0.35, altura: 0.7 });
const comGalhos = (...lista) => criarPartida(reta, { entre: (de, ate) => lista.filter(({ s }) => s >= de && s <= ate) });

export default function registrar({ teste, igual }) {
    teste('testador: a última batida para a partida no meio do quadro, em qualquer taxa, na trilha e no mato', () => {
        const s = distanciaAos(180);
        for (const quadro of [1 / 144, 1 / 60, 0.1, 5]) for (const lateral of [0, 8]) for (const distancia of [DISTANCIA_INICIAL, 0.01]) {
            // Três galhos no caminho de um quadro só: conta uma batida, e o cervo não passa do primeiro.
            const partida = comGalhos(galho(1, s + 3), galho(2, s + 6), galho(3, s + 9));
            Object.assign(partida, { vidas: 1, batidas: VIDAS - 1, distancia });
            Object.assign(partida.cervo, { s, lateral, foraDaTrilha: lateral > 5, velocidade: velocidadeDaTrilha(s) });
            for (let i = 0; i < 20; i++) partida.avancar(NADA, quadro);
            const caso = `quadro ${quadro}, lateral ${lateral}, onça a ${distancia} m:`;
            igual([partida.capturado, partida.distancia], [true, 0], caso);
            // Com a onça encostada no mato, ela chega antes do galho, e o coração fica.
            const pelaOnca = lateral === 8 && distancia < 1;
            igual([partida.vidas, partida.batidas], pelaOnca ? [1, VIDAS - 1] : [0, VIDAS], caso);
            igual(partida.cervo.s < s + 4.5, true, `${caso} parou em ${partida.cervo.s - s} m`);
        }
    });

    teste('testador: com um coração só, a tontura protege do galho seguinte, e o de depois dela captura', () => {
        for (const quadro of [1 / 144, 1 / 60, 0.1]) {
            const partida = comGalhos(galho(1, 80), galho(2, 100), galho(3, 400));
            partida.vidas = 2;
            while (!partida.batidas) partida.avancar(NADA, quadro);
            const inicio = partida.tempo;
            while (partida.cervo.s < 110) partida.avancar(NADA, quadro);
            igual([partida.tempo - inicio < TEMPO_TONTO, partida.vidas, partida.capturado], [true, 1, false], `quadro ${quadro}:`);
            while (!partida.capturado && partida.cervo.s < 420) partida.avancar(NADA, quadro);
            igual([partida.vidas, partida.batidas, partida.distancia, partida.capturado], [0, 2, 0, true], `quadro ${quadro}:`);
        }
    });

    teste('testador: no index.html, três corações se apagam um a um e voltam na partida seguinte, sem o vermelho', async () => {
        const pagina = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
        const placar = criarPlacar(pagina, () => {});
        const [vidas, medidor, captura] = ['#vidas', '#medidor', '#captura'].map(seletor => pagina.querySelector(seletor));
        const recorde = { melhor: 0, novo: false };
        const aria = [vidas.getAttribute('aria-label')];
        igual(vidas.children.length, VIDAS);
        const ver = partida => {
            placar.atualizar(partida, recorde);
            const acesos = [...vidas.children].map(coracao => Number(!coracao.classList.contains('perdido'))).join('');
            return [acesos, medidor.classList.contains('perigo'), captura.hidden];
        };
        for (let vez = 0; vez < 2; vez++) {
            const partida = comGalhos(galho(1, 80), galho(2, 2000), galho(3, 5000));
            const vistos = [ver(partida)];
            igual(vidas.getAttribute('aria-label'), aria[0], `partida ${vez + 1}:`);
            for (const s of [1990, 4990, 5100]) {
                while (partida.cervo.s < s && !partida.capturado) partida.avancar(NADA, 1 / 60);
                vistos.push(ver(partida));
            }
            igual(vistos, [['111', false, true], ['110', false, true], ['100', true, true], ['000', true, false]], `partida ${vez + 1}:`);
            igual([vidas.getAttribute('aria-label'), medidor.getAttribute('aria-valuenow')], [`Corações: 0 de ${VIDAS}`, '0']);
        }
    });
}
