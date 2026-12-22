// Obstáculos provisórios, de formas simples. A arte final vem na etapa 6.

import {
    CircleGeometry, CylinderGeometry, DodecahedronGeometry, Group, Mesh, MeshLambertMaterial,
} from '../bibliotecas/three/three.module.js';

const ACIMA_DO_CHAO = 0.08;              // a água não some dentro do chão

// Geometrias e materiais são compartilhados; cada obstáculo só tem as próprias malhas.
export function criarFabricaDeObstaculos() {
    const madeira = new MeshLambertMaterial({ color: 0x6b3f1d });
    const folha = new MeshLambertMaterial({ color: 0x2f8f3a, flatShading: true });
    const agua = new MeshLambertMaterial({ color: 0x2a8fe0, emissive: 0x0d3f78 });
    const margem = new MeshLambertMaterial({ color: 0x7a5230 });
    const rocha = new MeshLambertMaterial({ color: 0x8b8f99, flatShading: true });

    const tronco = new CylinderGeometry(1, 1, 2, 10).rotateZ(Math.PI / 2);
    const disco = new CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    const pedra = new DodecahedronGeometry(1);

    const peca = (grupo, geometria, material, posicao, escala) => {
        const malha = new Mesh(geometria, material);
        malha.position.set(...posicao);
        malha.scale.set(...escala);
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
    };

    return (obstaculo, ponto) => {
        const grupo = new Group();
        grupo.rotation.order = 'YXZ';
        grupo.rotation.set(Math.atan(ponto.inclinacao), -ponto.rumo, 0);
        grupo.position.set(
            ponto.x + Math.cos(ponto.rumo) * obstaculo.lateral,
            ponto.y,
            ponto.z + Math.sin(ponto.rumo) * obstaculo.lateral,
        );
        montar[obstaculo.tipo](grupo, obstaculo);
        return grupo;
    };
}
