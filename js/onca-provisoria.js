// Onça provisória, de formas simples, olhando para -z. O modelo de verdade vem na etapa 4.
// A distância da partida não cabe na tela em metros reais: aqui ela vira uma posição logo atrás do cervo.

import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from '../bibliotecas/three/three.module.js';
import { velocidadeDaTrilha } from './ritmo.js';

export const DISTANCIA_VISIVEL = 22;     // metros no medidor: uma batida (18) a mostra por 5 a 8 s
const ESCONDIDA = 7;                     // metros desenhados atrás do cervo; aqui a câmera não a vê
const ATRAS = [1.4, 3];                  // com o medidor em zero (o focinho alcança o cervo) e em DISTANCIA_VISIVEL
const AO_LADO = 1.3;                     // do cervo, para não o esconder
const RAPIDEZ = 3;                       // com que chega ao lugar, por segundo
const MEIO_SALTO = 0.2;                  // segundos antes e depois do obstáculo
const MEIO_CORPO = 0.4;                  // para o lado: a menos disso do obstáculo, o salto é inteiro
const VAO_LIVRE = 1.6;                   // a mais disso, não salta; entre os dois, salta em parte
const PASSADA = 0.45;

const alcanceDoSalto = s => velocidadeDaTrilha(s) * MEIO_SALTO;

// Até onde, atrás do cervo, os obstáculos ainda importam para o salto dela.
export const rastroDaOnca = s => ESCONDIDA + alcanceDoSalto(s);

export const lugarDaOnca = distancia => distancia > DISTANCIA_VISIVEL
    ? ESCONDIDA
    : ATRAS[0] + (ATRAS[1] - ATRAS[0]) * distancia / DISTANCIA_VISIVEL;

// Ela não bate em nada: salta por cima do que estiver no caminho.
export function saltoDaOnca(s, lateral, obstaculos) {
    const alcance = alcanceDoSalto(s);
    let altura = 0;
    for (const obstaculo of obstaculos.entre(s - alcance, s + alcance)) {
        const vao = Math.abs(lateral - obstaculo.lateral) - obstaculo.meiaLargura;
        const noCaminho = Math.max(0, Math.min(1, (VAO_LIVRE - vao) / (VAO_LIVRE - MEIO_CORPO)));
        const perto = Math.cos((obstaculo.s - s) / alcance * Math.PI / 2);
        altura = Math.max(altura, (obstaculo.altura + 0.4) * perto * noCaminho);
    }
    return altura;
}

export function criarOncaProvisoria() {
    const [pelo, claro, escuro, olho] = [0xf0a83a, 0xfff0d2, 0x3b2412, 0xd8f56a]
        .map(color => new MeshLambertMaterial({ color }));
    const caixa = new BoxGeometry(1, 1, 1);
    const grupo = new Group();
    grupo.rotation.order = 'YXZ';
    const peca = (material, posicao, escala, pai = grupo) => {
        const malha = new Mesh(caixa, material);
        malha.position.set(...posicao);
        malha.scale.set(...escala);
        pai.add(malha);
        return malha;
    };

    peca(pelo, [0, 0.85, 0], [0.6, 0.55, 1.5]);
    peca(pelo, [0, 1.15, -0.95], [0.56, 0.5, 0.5]);
    peca(claro, [0, 1.03, -1.25], [0.32, 0.24, 0.16]);
    peca(escuro, [0, 1.12, -1.34], [0.14, 0.1, 0.06]);
    for (const lado of [-1, 1]) {
        peca(pelo, [lado * 0.2, 1.47, -0.9], [0.16, 0.18, 0.1]);
        peca(olho, [lado * 0.15, 1.23, -1.21], [0.1, 0.1, 0.04]);
        peca(escuro, [lado * 0.16, 1.13, -0.3], [0.16, 0.03, 0.2]);          // manchas, no dorso e no lado
        peca(escuro, [lado * 0.15, 1.13, 0.4], [0.18, 0.03, 0.18]);
        peca(escuro, [lado * 0.3, 0.9, 0.1], [0.03, 0.18, 0.22]);
    }
    const rabo = new Group();
    rabo.position.set(0, 1.05, 0.7);
    rabo.rotation.x = -0.6;
    peca(pelo, [0, 0, 0.4], [0.12, 0.12, 0.8], rabo);
    peca(escuro, [0, 0, 0.86], [0.14, 0.14, 0.16], rabo);
    grupo.add(rabo);
    const pernas = [[-0.2, -0.55], [0.2, -0.55], [-0.2, 0.55], [0.2, 0.55]].map(([x, z]) => {
        const quadril = new Group();
        quadril.position.set(x, 0.7, z);
        peca(pelo, [0, -0.35, 0], [0.18, 0.7, 0.2], quadril);
        grupo.add(quadril);
        return { quadril, dianteira: z < 0 };
    });

    let atras;
    let lado;                            // do cervo: -1 a 1
    let corrida;                         // 1 correndo; na captura cai a 0, e ela pousa

    function esconder() {
        [atras, lado, corrida] = [ESCONDIDA, 1, 1];
        grupo.visible = false;
    }
    esconder();

    // De 0 (fora da tela) a 1 (chegou ao lugar mais afastado em que aparece, ou mais perto).
    const presenca = () => Math.min(1, (ESCONDIDA - atras) / (ESCONDIDA - ATRAS[1]));

    function atualizar(cervo, distancia, pista, obstaculos, dt) {
        const parte = dt > 0 ? 1 - Math.exp(-RAPIDEZ * dt) : 0;
        atras += (lugarDaOnca(distancia) - atras) * parte;
        corrida += (Number(distancia > 0) - corrida) * parte;
        // Fica do lado de dentro da trilha, onde há mais espaço na tela.
        if (Math.abs(cervo.lateral) > 1) lado += (-Math.sign(cervo.lateral) - lado) * parte;
        grupo.visible = presenca() > 0.02;
        if (!grupo.visible) return;

        const s = cervo.s - atras;
        const lateral = cervo.lateral + lado * AO_LADO;
        const ponto = pista.ponto(s);
        const fase = s * PASSADA;
        const altura = Math.max(saltoDaOnca(s, lateral, obstaculos), Math.abs(Math.sin(fase)) * 0.15) * corrida;
        grupo.position.set(
            ponto.x + Math.cos(ponto.rumo) * lateral,
            ponto.y + altura,
            ponto.z + Math.sin(ponto.rumo) * lateral,
        );
        grupo.rotation.set(Math.atan(ponto.inclinacao), -ponto.rumo, 0);
        rabo.rotation.y = Math.sin(fase * 0.7) * 0.4;
        for (const { quadril, dianteira } of pernas) {
            quadril.rotation.x = Math.sin(fase + (dianteira ? 0 : Math.PI)) * 0.8;
        }
    }

    return { grupo, atualizar, esconder, presenca };
}
