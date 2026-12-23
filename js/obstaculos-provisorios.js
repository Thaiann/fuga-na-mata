// Obstáculos provisórios, de formas simples. A arte final vem na etapa 4C.

import {
    BoxGeometry, CircleGeometry, CylinderGeometry, DodecahedronGeometry, Group, Mesh, MeshLambertMaterial,
} from '../bibliotecas/three/three.module.js';

const ACIMA_DO_CHAO = 0.08;              // a água não some dentro do chão

// Geometrias e materiais são compartilhados; cada obstáculo só tem as próprias malhas.
export function criarFabricaDeObstaculos() {
    const madeira = new MeshLambertMaterial({ color: 0x6b3f1d });
    const folha = new MeshLambertMaterial({ color: 0x2f8f3a, flatShading: true });
    const agua = new MeshLambertMaterial({ color: 0x2a8fe0, emissive: 0x0d3f78 });
    const margem = new MeshLambertMaterial({ color: 0x7a5230 });
    const rocha = new MeshLambertMaterial({ color: 0x8b8f99, flatShading: true });

    const pelos = [0xffffff, 0xe0532f].map(color => new MeshLambertMaterial({ color }));
    const escuro = new MeshLambertMaterial({ color: 0x3a2a20 });

    const caixa = new BoxGeometry(1, 1, 1);
    const tronco = new CylinderGeometry(1, 1, 2, 10).rotateZ(Math.PI / 2);
    const disco = new CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    const pedra = new DodecahedronGeometry(1);

    const peca = (grupo, geometria, material, posicao, escala) => {
        const malha = new Mesh(geometria, material);
        malha.position.set(...posicao);
        malha.scale.set(...escala);
        malha.castShadow = malha.receiveShadow = true;
        grupo.add(malha);
        return malha;
    };

    const montar = {
        galho(grupo, { meiaLargura, altura }) {
            const raio = altura / 2;
            peca(grupo, tronco, madeira, [0, raio, 0], [meiaLargura, raio, raio]);
            for (const x of [-0.8, -0.25, 0.4, 0.85]) {
                peca(grupo, pedra, folha, [x * meiaLargura, altura, 0], [0.45, 0.25, 0.3]);
            }
        },
        laguinho(grupo, { meiaLargura, meioComprimento }) {
            peca(grupo, disco, margem, [0, ACIMA_DO_CHAO, 0], [meiaLargura + 0.25, 1, meioComprimento + 0.25]);
            peca(grupo, disco, agua, [0, ACIMA_DO_CHAO * 2, 0], [meiaLargura, 1, meioComprimento]);
        },
        pedra(grupo, { id, meiaLargura, meioComprimento, altura }) {
            // O giro varia por pedra, para não parecerem cópias.
            peca(grupo, pedra, rocha, [0, altura * 0.4, 0], [meiaLargura, altura * 0.6, meioComprimento])
                .rotation.y = (id % 5 - 2) * 0.12;
        },
        // Coelho branco ou ruivo, virado para onde corre; grande de propósito, para ser visto de longe.
        bicho(grupo, { id, sentido }) {
            const pelo = pelos[id % 2];
            grupo.scale.setScalar(1.6);
            peca(grupo, caixa, pelo, [0, 0.36, 0], [0.75, 0.36, 0.36]);
            peca(grupo, caixa, pelo, [sentido * 0.42, 0.58, 0], [0.32, 0.3, 0.3]);
            peca(grupo, caixa, escuro, [sentido * 0.59, 0.58, 0], [0.06, 0.08, 0.1]);
            peca(grupo, caixa, escuro, [0, 0.1, 0], [0.55, 0.2, 0.26]);
            for (const z of [-0.09, 0.09]) peca(grupo, caixa, pelo, [sentido * 0.34, 0.88, z], [0.1, 0.36, 0.07]);
        },
    };

    // Põe o desenho no lugar do obstáculo; o bicho muda de lugar a cada quadro e vai aos saltinhos.
    function posicionar(grupo, { lateral, correndo }, ponto) {
        const salto = correndo ? Math.abs(Math.sin(lateral * 1.6)) * 0.4 : 0;
        grupo.position.set(
            ponto.x + Math.cos(ponto.rumo) * lateral,
            ponto.y + salto,
            ponto.z + Math.sin(ponto.rumo) * lateral,
        );
    }

    function criar(obstaculo, ponto) {
        const grupo = new Group();
        grupo.name = 'obstaculo';
        grupo.rotation.order = 'YXZ';
        grupo.rotation.set(Math.atan(ponto.inclinacao), -ponto.rumo, 0);
        posicionar(grupo, obstaculo, ponto);
        montar[obstaculo.tipo](grupo, obstaculo);
        return grupo;
    }

    return { criar, posicionar };
}
