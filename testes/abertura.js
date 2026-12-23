// Testes da cena da tela inicial. A aparência é conferida na prova visual.

import { ARVORE, cameraDaAbertura, CERVO, encenar, ENFEITES, ONCA } from '../js/abertura.js';
import { criarCena } from '../js/cena.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista } from '../js/pista.js';

export default function registrar({ teste, igual }) {
    teste('abertura: a onça se esconde antes de o cervo levantar a cabeça e só volta quando ele já bebe', () => {
        const saltos = [];
        let escondeu = false;
        let antes = encenar(0);
        for (let t = 0; t < 27; t += 1 / 60) {
            const agora = encenar(t);
            if (agora.bebendo < 0.5 && agora.altura > -0.6) saltos.push(['à vista', t]);
            if (Math.abs(agora.bebendo - antes.bebendo) > 0.1 || Math.abs(agora.altura - antes.altura) > 0.1) saltos.push(['tranco', t]);
            if ([agora.bebendo, agora.rebolado].some(valor => valor < 0 || valor > 1)) saltos.push(['fora de 0 a 1', t]);
            escondeu ||= agora.altura < -0.7;
            antes = agora;
        }
        igual(saltos, []);
        igual(escondeu, true);
        igual([encenar(1, true), encenar(6, true)].map(({ altura, bebendo }) => [altura, bebendo]), [[0, 1], [0, 1]], 'com menos movimento:');
    });

    teste('abertura: a onça e o cervo cabem na tela, em pé ou deitada', () => {
        for (const aspecto of [0.45, 375 / 667, 0.75, 1, 4 / 3, 16 / 9, 21 / 9]) {
            const { s, lateral, angulo } = cameraDaAbertura(aspecto);
            const meia = Math.tan(angulo * Math.PI / 360) * aspecto;
            // focinho do cervo na água e cabeça da onça
            for (const [onde, aoLado] of [[CERVO.s + 1.5, CERVO.lateral], [ONCA.s - 0.3, ONCA.lateral]]) {
                igual(Math.abs(onde - s) / (lateral - aoLado) < meia, true, `aspecto ${aspecto}, s ${onde}:`);
            }
        }
        const moita = ENFEITES.find(({ tipo }) => tipo === 'moita');
        igual(moita.lateral > ONCA.lateral && ARVORE.lateral > ONCA.lateral, true, 'a moita e a árvore ficam entre a câmera e a onça:');
    });

    teste('abertura: os enfeites somem quando a corrida começa e nada fica por preparar', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            const { programs, memory } = cena.renderizador.info;
            const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
            const partida = criarPartida(pista, obstaculos);
            cena.comecar(pista, obstaculos);
            cena.desenhar(partida, 0, true);
            for (let i = 0; i < 30; i++) cena.desenhar(partida, 1 / 60, true);
            const antes = [programs.length, memory.textures];
            // Sem o tempo andar, só a troca de cena refaz a foto do cervo: senão ele ainda apareceria de lado, bebendo.
            const [corte, depois] = [0, 0].map(dt => {
                cena.desenhar(partida, dt);
                return cena.renderizador.info.render.calls;
            });
            igual(corte > depois, true, 'a foto do cervo é refeita no corte:');
            // O maior de vários quadros: a foto do cervo só é refeita em alguns deles.
            const desenhosDaCorrida = () => Math.max(...Array.from({ length: 12 }, () => {
                cena.desenhar(partida, 1 / 60);
                return cena.renderizador.info.render.calls;
            }));
            const depoisDaAbertura = desenhosDaCorrida();
            cena.comecar(pista, obstaculos);
            igual(depoisDaAbertura, desenhosDaCorrida(), 'desenhos por quadro, com e sem abertura antes:');
            partida.distancia = 10;
            for (let i = 0; i < 60; i++) cena.desenhar(partida, 1 / 60);
            igual([programs.length, memory.textures], antes, 'programas e texturas:');
        } finally {
            cena.renderizador.dispose();
        }
    });
}
