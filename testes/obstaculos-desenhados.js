// Testes do desenho dos obstáculos: tamanho e movimento. A aparência é conferida na prova visual.

import {
    Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene, WebGLRenderer, WebGLRenderTarget,
} from '../bibliotecas/three/three.module.js';
import { criarFabricaDeObstaculos } from '../js/obstaculos-desenhados.js';

const PONTO = { x: 0, y: 0, z: 0, rumo: 0, inclinacao: 0 };
const PASSO = 0.05;

export default function registrar({ teste, igual }) {
    const renderizador = new WebGLRenderer({ canvas: document.createElement('canvas') });
    const fabrica = criarFabricaDeObstaculos(renderizador);

    // Metros ocupados pelos pontos pintados da figura: a folha em volta deles é transparente e não conta.
    function medir({ geometry, material: { map }, scale }, deitada = false) {
        const { width, height } = map.image;
        const alvo = new WebGLRenderTarget(width, height);
        const cena = new Scene();
        cena.add(new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ map, alphaTest: 0.4 })));
        renderizador.setRenderTarget(alvo);
        renderizador.setClearColor(0x000000, 0);
        renderizador.clear();
        renderizador.render(cena, new OrthographicCamera(-1, 1, 1, -1, -1, 1));
        const pontos = new Uint8Array(width * height * 4);
        renderizador.readRenderTargetPixels(alvo, 0, 0, width, height, pontos);
        renderizador.setRenderTarget(null);
        alvo.dispose();
        let [de, ate, pe, topo] = [width, -1, height, -1];
        for (let i = 0; i < width * height; i++) {
            if (!pontos[i * 4 + 3]) continue;
            [de, ate, pe, topo] = [Math.min(de, i % width), Math.max(ate, i % width), Math.min(pe, Math.floor(i / width)), Math.floor(i / width)];
        }
        geometry.computeBoundingBox();
        const { min, max } = geometry.boundingBox;
        return {
            largura: (ate - de + 1) / width * (max.x - min.x) * Math.abs(scale.x),
            pe: (min.y + pe / height * (max.y - min.y)) * scale.y,
            topo: deitada ? 0 : (min.y + (topo + 1) / height * (max.y - min.y)) * scale.y,
        };
    }

    teste('obstáculos desenhados: o que está pintado tem a largura e a altura que batem, com pouca sobra', () => {
        const medidas = [
            ...[0.8, 1, 1.2].map(meiaLargura => ({ tipo: 'moita', meiaLargura, meioComprimento: meiaLargura * 0.8, altura: 2.4 })),
            ...[1.3, 2.2].map(meiaLargura => ({ tipo: 'laguinho', meiaLargura, meioComprimento: 1.5, altura: 0 })),
            { tipo: 'galho', meiaLargura: 5, meioComprimento: 0.35, altura: 0.7 },
        ];
        for (const medida of medidas) for (const id of [0, 1, 2, 3]) {
            const { largura, topo } = medir(fabrica.criar({ ...medida, id, lateral: 0 }, PONTO).children[0], medida.tipo === 'laguinho');
            const [dosLados, emCima] = [largura - medida.meiaLargura * 2, topo - medida.altura];
            const nome = `${medida.tipo} ${id} de ${medida.meiaLargura} m`;
            igual(dosLados > -0.1 && dosLados < 0.75, true, `${nome} sobra ${dosLados.toFixed(2)} m dos lados:`);
            igual(emCima > -0.1 && emCima < 0.35, true, `${nome} sobra ${emCima.toFixed(2)} m em cima:`);
        }
    });

    teste('coruja desenhada: voa na altura que bate, em todas as poses, e acompanha o cervo sem sair da trilha', () => {
        const coruja = { id: 0, tipo: 'coruja', s: 100, lateral: 0, meiaLargura: 5, base: 1.3, altura: 3.2 };
        const grupo = fabrica.criar(coruja, PONTO);
        const { coruja: figura } = grupo.userData;
        const poses = new Set();
        for (let tempo = 0; tempo < 1.2; tempo += 0.03) {
            fabrica.posicionar(grupo, coruja, PONTO, { cervo: { s: 50, lateral: 0 }, tempo });
            poses.add(figura.material);
            const { pe, topo, largura } = medir(figura);
            const [embaixo, emCima] = [pe, topo].map(y => y + grupo.position.y + figura.position.y);
            igual(embaixo > 1.15 && emCima < 3.4 && emCima > 2.9 && largura > 2.5 && largura < 4.1, true,
                `de ${embaixo.toFixed(2)} a ${emCima.toFixed(2)} m, ${largura.toFixed(2)} m de largura:`);
        }
        igual(poses.size, 8, 'poses:');
        const lados = [[50, -2], [50, 9], [101, -9]].map(([s, lateral]) => {
            fabrica.posicionar(grupo, coruja, PONTO, { cervo: { s, lateral } });
            return Number(grupo.position.x.toFixed(2));
        });
        igual(lados, [-2, 3.2, 3.2], 'na frente do cervo, até passar por ele:');
    });

    teste('coelho desenhado: correndo, fica a menos de 60 cm da altura que bate', () => {
        for (const id of [0, 1]) {
            const coelho = { id, tipo: 'bicho', sentido: 1, lateral: 0, meiaLargura: 0.7, altura: 0.7, correndo: true };
            const grupo = fabrica.criar(coelho, PONTO);
            for (coelho.lateral = 0; coelho.lateral < 2; coelho.lateral += 0.2) {
                fabrica.posicionar(grupo, coelho, PONTO);
                const topo = medir(grupo.userData.coelho).topo + grupo.position.y;
                igual(topo > 0.7 && topo < 1.3, true, `topo a ${topo.toFixed(2)} m:`);
            }
        }
    });

    teste('coelho desenhado: vira para onde corre, e as poses do salto andam para a frente nos dois sentidos', () => {
        const ordens = [-1, 1].map(sentido => {
            const coelho = { id: 0, tipo: 'bicho', sentido, lateral: -sentido * 9, meiaLargura: 0.7, altura: 0.7 };
            const grupo = fabrica.criar(coelho, PONTO);
            const { coelho: figura } = grupo.userData;
            igual(Math.sign(figura.scale.x), sentido, 'lado:');
            const poses = [figura.material];
            coelho.correndo = true;
            let maisAlto = 0;
            for (let andado = 0; andado < 6; andado += PASSO) {
                coelho.lateral += sentido * PASSO;
                fabrica.posicionar(grupo, coelho, PONTO);
                maisAlto = Math.max(maisAlto, grupo.position.y);
                if (poses.at(-1) !== figura.material) poses.push(figura.material);
            }
            igual(maisAlto > 0.1 && maisAlto < 0.3, true, `salto de ${maisAlto.toFixed(2)} m:`);
            return poses.map(({ map }) => map.id);
        });
        igual(ordens[0], ordens[1]);
        igual(new Set(ordens[0]).size, 6, 'poses diferentes:');
        renderizador.dispose();          // o último teste do arquivo
    });
}
