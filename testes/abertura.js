// Testes da cena da tela inicial. A aparência é conferida na prova visual.

import { Vector3 } from '../bibliotecas/three/three.module.js';
import {
    ARVORE, assustar, cameraDaAbertura, CERVO, DISPARADA, encenar, ENFEITES, FIM_DO_SUSTO, forcaDasSetas, LAGUINHO, ONCA, TCHIBUM,
} from '../js/abertura.js';
import { criarCena } from '../js/cena.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista } from '../js/pista.js';

const SEM_COMANDO = { direcao: 0, pular: false };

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

    // Uma partida de verdade emendada no susto, quadro a quadro. ver(t, partida) devolve o que comparar.
    function assistir(ver, passo = 1 / 60) {
        const partida = criarPartida(criarPista(1), criarObstaculos(1));
        for (let t = passo; t < FIM_DO_SUSTO + 0.2; t += passo) {
            if (t > DISPARADA) partida.avancar(SEM_COMANDO, passo);
            ver(t, partida);
        }
        return partida;
    }

    teste('susto: ninguém dá um tranco, de qualquer pose da tela inicial até o fim', () => {
        const trancos = [];
        for (const clique of [0, 2.5, 5.2, 6.5, 8.1]) {
            const espreita = encenar(clique);
            const juntar = ({ cervo, onca, paraTras, alcance }) => ({
                ...Object.fromEntries(Object.entries(cervo).map(([nome, valor]) => [`cervo.${nome}`, valor])),
                ...Object.fromEntries(Object.entries(onca).map(([nome, valor]) => [`onca.${nome}`, valor])), paraTras, alcance,
            });
            let antes = juntar(assustar(0, espreita));
            igual([antes['cervo.bebendo'], antes['onca.altura'], antes['onca.rebolado'], antes['onca.s'], antes['cervo.lateral']],
                [espreita.bebendo, espreita.altura, espreita.rebolado, ONCA.s, CERVO.lateral], 'começa na pose da tela inicial:');
            assistir((t, { cervo }) => {
                const agora = juntar(assustar(t, espreita, cervo.s - CERVO.s));
                for (const nome in agora) {
                    if (nome === 'cervo.subida') continue;       // vira ao sair do chão, com a altura em zero
                    if (!(Math.abs(agora[nome] - antes[nome]) < 0.3)) trancos.push([clique, nome, t]);
                }
                antes = agora;
            });
        }
        igual(trancos, []);
    });

    teste('susto: a onça passa raspando, cai na água, e o cervo salta o laguinho', () => {
        const espreita = encenar(0);
        let maisPerto = Infinity;
        const dentroDaAgua = [];
        assistir((t, { cervo }) => {
            const { cervo: papel, onca } = assustar(t, espreita, cervo.s - CERVO.s);
            maisPerto = Math.min(maisPerto, Math.hypot(cervo.s - onca.s, papel.lateral - onca.lateral));
            const naAgua = Math.abs(cervo.s - LAGUINHO.s) < LAGUINHO.meioComprimento;
            if (naAgua && papel.altura < 0.3) dentroDaAgua.push(t);
        });
        igual(dentroDaAgua, []);
        igual(maisPerto > 0.8 && maisPerto < 3, true, `chegou a ${maisPerto} m:`);
        const { onca } = assustar(TCHIBUM, espreita, 4);
        igual(Math.abs(onca.s - LAGUINHO.s) < LAGUINHO.meioComprimento && onca.altura < 0.05, true, 'na hora do tchibum ela está na água:');
    });

    teste('susto: a câmera não pula do lado até atrás do cervo, que fica sempre na tela, com qualquer seta', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            const telas = [[188, 334], [320, 180]];
            for (const [largura, altura, seta] of telas.flatMap(tela => [0, 1, -1].map(lado => [...tela, lado]))) {
                cena.renderizador.domElement.style.cssText = `position:fixed;width:${largura}px;height:${altura}px;visibility:hidden`;
                document.body.append(cena.renderizador.domElement);
                cena.ajustarTamanho();
                const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
                const partida = criarPartida(pista, obstaculos);
                cena.comecar(pista, obstaculos);
                cena.desenhar(partida, 0, 0);
                const problemas = [];
                let antes = null;
                const [frente, ponto] = [new Vector3(), new Vector3()];
                const passo = 1 / 30;
                for (let t = passo; t < FIM_DO_SUSTO + 0.3; t += passo) {
                    if (t > DISPARADA) partida.avancar({ direcao: seta * forcaDasSetas(t), pular: false }, passo);
                    cena.desenhar(partida, passo, t);
                    const { camera } = cena;
                    camera.getWorldDirection(frente);
                    const agora = { lugar: camera.position.clone(), frente: frente.clone(), angulo: camera.fov };
                    if (antes) {
                        const andou = agora.lugar.distanceTo(antes.lugar) / passo;
                        const virou = agora.frente.angleTo(antes.frente) * 180 / Math.PI / passo;
                        if (andou > 60 || virou > 140 || Math.abs(agora.angulo - antes.angulo) > 3) problemas.push(['tranco', t, andou, virou]);
                    }
                    antes = agora;
                    const { x, y, z, rumo } = pista.ponto(partida.cervo.s);
                    const deslocado = assustar(t, encenar(0), 0).cervo.lateral;      // zero depois do susto
                    const lateral = partida.cervo.lateral + deslocado;
                    // Enquanto o desenho está fora do lugar da regra, ela não pode contar o mato.
                    if (deslocado && partida.cervo.foraDaTrilha) problemas.push(['no mato', t]);
                    ponto.set(x + Math.cos(rumo) * lateral, y + 1.2, z + Math.sin(rumo) * lateral).project(camera);
                    if (Math.abs(ponto.x) > 0.95 || Math.abs(ponto.y) > 0.95 || ponto.z > 1) problemas.push(['fora da tela', t, ponto.x, ponto.y]);
                }
                igual(problemas, [], `${largura}x${altura}, seta ${seta}:`);
            }
        } finally {
            cena.renderizador.domElement.remove();
            cena.renderizador.dispose();
        }
    });

    teste('susto: as setas têm a força toda assim que a câmera está atrás do cervo, com e sem o giro', () => {
        igual([DISPARADA, FIM_DO_SUSTO, FIM_DO_SUSTO + 5].map(t => forcaDasSetas(t)), [0, 1, 1], 'com o giro:');
        igual([DISPARADA, DISPARADA + 0.5, FIM_DO_SUSTO].map(t => forcaDasSetas(t, true)), [1, 1, 1], 'com menos movimento:');
    });

    teste('susto: com menos movimento, a câmera corta para trás do cervo na disparada, sem girar', () => {
        const original = window.matchMedia;
        window.matchMedia = () => ({ matches: true });
        const cena = criarCena(document.createElement('canvas'));
        window.matchMedia = original;
        try {
            cena.ajustarTamanho();
            const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
            const partida = criarPartida(pista, obstaculos);
            cena.comecar(pista, obstaculos);
            const lugarEm = susto => {
                cena.desenhar(partida, 0, susto);
                return cena.camera.position.clone();
            };
            const [inicio, antes, depois, corrida] = [0, DISPARADA - 0.02, DISPARADA + 0.02, null].map(lugarEm);
            igual([inicio.distanceTo(antes) < 0.01, depois.distanceTo(corrida) < 0.01], [true, true]);
        } finally {
            cena.renderizador.dispose();
        }
    });

    teste('abertura: os enfeites somem quando a corrida começa e nada fica por preparar', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            const { programs, memory } = cena.renderizador.info;
            const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
            const partida = criarPartida(pista, obstaculos);
            cena.comecar(pista, obstaculos);
            cena.desenhar(partida, 0, 0);
            for (let i = 0; i < 30; i++) cena.desenhar(partida, 1 / 60, 0);
            const antes = [programs.length, memory.textures];
            for (let t = 1 / 60; t < FIM_DO_SUSTO; t += 1 / 60) cena.desenhar(partida, 1 / 60, t);     // o susto não prepara nada novo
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
