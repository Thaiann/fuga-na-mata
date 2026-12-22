// Cervo provisório, de formas simples, olhando para -z. O modelo de verdade vem na etapa 4.

import {
    BoxGeometry, CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry,
} from '../bibliotecas/three/three.module.js';

const PASSADA = 0.75;                    // radianos de perna por metro corrido

export function criarCervoProvisorio() {
    const pelo = new MeshLambertMaterial({ color: 0xb8692e });
    const claro = new MeshLambertMaterial({ color: 0xf6e3c0 });
    const escuro = new MeshLambertMaterial({ color: 0x5a3417 });

    const corpo = new Group();
    corpo.rotation.order = 'YXZ';
    const peca = (geometria, material, x, y, z, pai = corpo) => {
        const malha = new Mesh(geometria, material);
        malha.position.set(x, y, z);
        pai.add(malha);
        return malha;
    };

    peca(new BoxGeometry(0.62, 0.62, 1.4), pelo, 0, 1.15, 0);
    peca(new BoxGeometry(0.3, 0.3, 0.12), claro, 0, 1.3, 0.72);
    peca(new BoxGeometry(0.28, 0.75, 0.3), pelo, 0, 1.65, -0.7).rotation.x = -0.4;
    peca(new BoxGeometry(0.36, 0.34, 0.6), pelo, 0, 2.05, -0.98);
    peca(new BoxGeometry(0.2, 0.16, 0.14), escuro, 0, 1.98, -1.32);
    for (const lado of [-1, 1]) {
        peca(new BoxGeometry(0.3, 0.14, 0.08), claro, lado * 0.3, 2.18, -0.8).rotation.z = lado * 0.4;
        peca(new ConeGeometry(0.05, 0.7, 5), escuro, lado * 0.24, 2.5, -0.85).rotation.z = -lado * 0.45;
        peca(new ConeGeometry(0.04, 0.35, 5), escuro, lado * 0.38, 2.52, -0.95).rotation.z = -lado * 1.1;
    }

    // Cada perna gira pelo quadril.
    const geometriaPerna = new BoxGeometry(0.16, 0.9, 0.16);
    const pernas = [[-0.2, -0.52], [0.2, -0.52], [-0.2, 0.52], [0.2, 0.52]].map(([x, z]) => {
        const quadril = new Group();
        quadril.position.set(x, 0.9, z);
        peca(geometriaPerna, escuro, 0, -0.45, 0, quadril);
        corpo.add(quadril);
        return { quadril, dianteira: z < 0, atraso: x > 0 ? 0.5 : 0 };
    });

    // Estrelinhas que giram sobre a cabeça enquanto o cervo está tonto.
    const estrelas = new Group();
    estrelas.position.set(0, 2.95, -0.85);
    estrelas.visible = false;
    const [geometriaEstrela, brilho] = [new OctahedronGeometry(0.16), new MeshBasicMaterial({ color: 0xffe14d })];
    for (let i = 0; i < 5; i++) {
        const angulo = i / 5 * Math.PI * 2;
        peca(geometriaEstrela, brilho, Math.cos(angulo) * 0.75, 0, Math.sin(angulo) * 0.75, estrelas);
    }
    corpo.add(estrelas);

    // A sombra fica no chão e mostra a altura do pulo.
    const sombra = new Mesh(
        new CircleGeometry(0.95, 20).rotateX(-Math.PI / 2),
        new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
    );
    sombra.rotation.order = 'YXZ';

    const grupo = new Group();
    grupo.add(sombra, corpo);

    function atualizar(cervo, ponto) {
        const inclinacao = Math.atan(ponto.inclinacao);
        const desvio = Math.atan2(cervo.velocidadeLateral, Math.max(cervo.velocidade, 8));
        grupo.position.set(
            ponto.x + Math.cos(ponto.rumo) * cervo.lateral,
            ponto.y,
            ponto.z + Math.sin(ponto.rumo) * cervo.lateral,
        );
        sombra.rotation.set(inclinacao, -ponto.rumo, 0);
        sombra.position.y = 0.06;
        sombra.scale.setScalar(1 - Math.min(cervo.altura, 2) * 0.2);

        const fase = cervo.s * PASSADA;
        const galope = cervo.noAr ? 0 : Math.abs(Math.sin(fase)) * 0.14;
        corpo.position.y = cervo.altura + galope;
        corpo.rotation.set(inclinacao + cervo.velocidadeVertical * 0.03, -(ponto.rumo + desvio), Math.sin(cervo.tonto * 14) * 0.22);
        estrelas.visible = cervo.tonto > 0;
        estrelas.rotation.y = cervo.tonto * 7;
        for (const { quadril, dianteira, atraso } of pernas) {
            quadril.rotation.x = cervo.noAr
                ? (dianteira ? 0.9 : -0.9)
                : Math.sin(fase + atraso + (dianteira ? 0 : Math.PI)) * 0.8;
        }
    }

    return { grupo, atualizar };
}
