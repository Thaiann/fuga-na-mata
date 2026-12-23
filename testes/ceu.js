// Testes do dia e da noite: as contas das cores e o que chega à cena.

import { criarCena } from '../js/cena.js';
import { ceuAos, VOLTA } from '../js/ceu.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista } from '../js/pista.js';

const numeros = tempo => Object.values(ceuAos(tempo)).flat(2);
const brilho = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;

export default function registrar({ teste, igual }) {
    teste('céu: a partida começa de dia, passa pela noite e volta ao dia', () => {
        const dia = ceuAos(0);
        igual(dia.mata, [1, 1, 1], 'de dia, as plantas têm a cor delas:');
        igual([ceuAos(0).noite, ceuAos(20).noite, ceuAos(58).noite, ceuAos(VOLTA).noite], [0, 0, 1, 0], 'lua e estrelas:');
        igual(ceuAos(VOLTA), dia, 'uma volta depois:');
        igual(ceuAos(VOLTA * 3 + 58), ceuAos(58), 'três voltas depois:');
    });

    teste('céu: nada muda de repente, nem na emenda de um dia com o outro', () => {
        let [maior, onde] = [0, 0];
        for (let i = 1; i <= VOLTA * 2 * 60; i++) {
            const [antes, agora] = [numeros((i - 1) / 60), numeros(i / 60)];
            const salto = Math.max(...agora.map((valor, n) => Math.abs(valor - antes[n])));
            if (salto > maior) [maior, onde] = [salto, i / 60];
        }
        igual(maior < 0.01, true, `num quadro, ${maior} aos ${onde} s:`);
    });

    teste('céu: bichos e obstáculos nunca ficam mais escuros que a mata, e à noite se destacam', () => {
        for (let t = 0; t <= VOLTA; t += 0.5) {
            const { mata, destaque } = ceuAos(t);
            igual(brilho(destaque) >= brilho(mata), true, `aos ${t} s:`);
        }
        const { mata, destaque } = ceuAos(58);
        igual(brilho(destaque) > brilho(mata) * 2, true, 'à noite:');
    });

    teste('céu: a noite chega à cena sem criar nada na placa, e a partida nova volta ao dia', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            const { programs, memory } = cena.renderizador.info;
            const contar = () => [programs.length, memory.geometries, memory.textures];
            const nova = () => {
                const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
                cena.comecar(pista, obstaculos);
                return criarPartida(pista, obstaculos);
            };
            const partida = nova();
            const gl = cena.renderizador.getContext();
            // O brilho médio do quadro, lido logo depois do desenho.
            const claridade = () => {
                const [largura, altura] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
                const pontos = new Uint8Array(largura * altura * 4);
                gl.readPixels(0, 0, largura, altura, gl.RGBA, gl.UNSIGNED_BYTE, pontos);
                return pontos.reduce((soma, valor, i) => i % 4 < 3 ? soma + valor : soma, 0) / (largura * altura * 3);
            };
            cena.desenhar(partida, 0);
            const [antes, dia] = [contar(), claridade()];
            partida.tempo = 58;
            cena.desenhar(partida, 0);
            const noite = claridade();
            igual(noite < dia * 0.75, true, `dia ${dia}, noite ${noite}:`);
            igual(contar(), antes, 'programas, geometrias e texturas:');
            cena.desenhar(nova(), 0);
            igual(Math.abs(claridade() - dia) < 1, true, `dia ${dia}, partida nova ${claridade()}:`);
        } finally {
            cena.renderizador.dispose();
        }
    });
}
