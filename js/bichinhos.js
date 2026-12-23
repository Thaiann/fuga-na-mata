// Os bichos pequenos: o coelho que cruza a trilha, a coruja que voa sobre ela e os que ficam nos lados (esquilo, passarinho e borboleta).
// São modelos 3D fotografados em pixel art na abertura, uma foto por pose: na corrida, só se troca a foto.

import {
    CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SphereGeometry,
} from '../bibliotecas/three/three.module.js';
import { folhaDaFigura, fotografarEmPixel } from './hd2d.js';
import { cor, criarCorpo, criarOlho, suave } from './modelagem.js';

const SEM_MANCHAS = { raioDaMancha: () => 0, corDaMancha: 0xffffff };
const DE_LADO = -Math.PI / 2;            // o modelo olha para -z; na foto, para a direita

const bola = (raio, color, [x, y, z] = [1, 1, 1]) => {
    const malha = new Mesh(new SphereGeometry(raio, 12, 10), new MeshLambertMaterial({ color }));
    malha.scale.set(x, y, z);
    return malha;
};

// Uma foto por pose. Depois delas, o modelo não ocupa mais a placa.
function fotografarPoses(renderizador, { grupo, posar }, poses, medidas) {
    grupo.rotation.y = medidas.giro ?? DE_LADO;
    const quadros = poses.map(pose => {
        posar(pose);
        return fotografarEmPixel(renderizador, grupo, medidas);
    });
    grupo.traverse(({ geometry, material, skeleton }) => {
        geometry?.dispose();
        material?.dispose();
        skeleton?.dispose();
    });
    return quadros;
}

const espelhados = montar => [['E', -1], ['D', 1]].forEach(([nome, lado]) => montar(nome, lado));

// Coelho baixo e comprido: 1,4 m de ponta a ponta, como o corpo que bate. Correndo, as orelhas deitam.
function criarCoelho({ pelo, dorso, barriga }) {
    const [PELO, DORSO, BARRIGA] = [pelo, dorso, barriga].map(cor);
    const ossos = {
        corpo: [null, 0, 0.36, 0.1],
        cabeca: ['corpo', 0, 0.5, -0.36],
    };
    const partes = [
        { osso: 'corpo', a: [0, 0.36, -0.2], b: [0, 0.38, 0.32], raios: [0.17, 0.24] },
        { osso: 'cabeca', a: [0, 0.54, -0.44], b: [0, 0.5, -0.56], raios: [0.16, 0.11] },
        { osso: 'corpo', a: [0, 0.46, 0.58], b: [0, 0.48, 0.6], raios: [0.1, 0.1], liga: 0.03 },
    ];
    espelhados((nome, lado) => {
        Object.assign(ossos, {
            [`orelha${nome}`]: ['cabeca', lado * 0.07, 0.64, -0.38],
            [`mao${nome}`]: ['corpo', lado * 0.1, 0.3, -0.2],
            [`coxa${nome}`]: ['corpo', lado * 0.14, 0.32, 0.34],
            [`pe${nome}`]: [`coxa${nome}`, lado * 0.14, 0.1, 0.4],
        });
        partes.push(
            { osso: `orelha${nome}`, a: [lado * 0.07, 0.7, -0.38], b: [lado * 0.09, 1.04, -0.36], raios: [0.055, 0.05], liga: 0.03 },
            { osso: `mao${nome}`, a: [lado * 0.1, 0.28, -0.22], b: [lado * 0.1, 0.05, -0.26], raios: [0.075, 0.05], liga: 0.04 },
            { osso: `coxa${nome}`, a: [lado * 0.14, 0.32, 0.32], b: [lado * 0.14, 0.12, 0.38], raios: [0.17, 0.08], liga: 0.05 },
            { osso: `pe${nome}`, a: [lado * 0.14, 0.06, 0.4], b: [lado * 0.14, 0.055, 0.16], raios: [0.055, 0.05], liga: 0.03 },
        );
    });
    const pintar = (x, y, z, normal) => PELO.clone()
        .lerp(DORSO, suave(0.3, 0.9, normal.y) * suave(-0.36, -0.2, z) * suave(0.62, 0.55, z))
        .lerp(BARRIGA, Math.max(suave(-0.2, -0.7, normal.y), suave(0.6, 0.64, z), suave(0.14, 0.08, y)))
        .lerp(BARRIGA, suave(-0.56, -0.62, z));
    const { grupo, osso, prender } = criarCorpo({ ossos, partes, pintar, ...SEM_MANCHAS });
    espelhados((nome, lado) => {
        prender(bola(0.05, 0x1d120e), 'cabeca', lado * 0.13, 0.58, -0.5);
        prender(bola(0.03, 0xf0a0a0, [1, 6, 0.6]), `orelha${nome}`, lado * 0.12, 0.87, -0.37);
    });
    prender(bola(0.035, 0xd9717c), 'cabeca', 0, 0.53, -0.67);

    // salto: de 0 (saindo do chão) a 1 (pousando). Sem ele, está sentado, atento, com as orelhas em pé.
    function posar({ salto }) {
        const sentado = salto === undefined;
        const estica = sentado ? 0 : Math.sin(salto * Math.PI);
        const bico = sentado ? 0.42 : Math.cos(salto * Math.PI) * 0.22;
        osso.corpo.position.y = sentado ? 0.38 : 0.36;
        osso.corpo.rotation.x = bico;
        osso.cabeca.rotation.x = -bico * 0.8;
        for (const nome of ['E', 'D']) {
            osso[`orelha${nome}`].rotation.x = sentado ? -0.05 : 1.1 + estica * 0.2;
            osso[`mao${nome}`].rotation.x = sentado ? -0.45 : -0.55 + estica * 1.75 + (nome === 'E' ? 0.2 : 0);
            osso[`coxa${nome}`].rotation.x = sentado ? -0.4 : 0.7 - estica * 1.9;
            osso[`pe${nome}`].rotation.x = sentado ? 0 : -estica * 0.9;
        }
    }
    return { grupo, posar };
}

function criarEsquilo() {
    const [PELO, BARRIGA, CAUDA] = [0xb5562a, 0xffe6c4, 0xd9773c].map(cor);
    const ossos = {
        corpo: [null, 0, 0.1, 0],
        cabeca: ['corpo', 0, 0.55, -0.05],
        cauda: ['corpo', 0, 0.12, 0.18],
        ponta: ['cauda', 0, 0.5, 0.34],
    };
    const partes = [
        { osso: 'corpo', a: [0, 0.2, 0.04], b: [0, 0.45, -0.04], raios: [0.19, 0.13] },
        { osso: 'cabeca', a: [0, 0.65, -0.08], b: [0, 0.62, -0.2], raios: [0.14, 0.08] },
        { osso: 'cauda', a: [0, 0.12, 0.24], b: [0, 0.5, 0.36], raios: [0.09, 0.15], liga: 0.03 },
        { osso: 'ponta', a: [0, 0.55, 0.36], b: [0, 0.82, 0.26], raios: [0.16, 0.13], liga: 0.06 },
        { osso: 'ponta', a: [0, 0.82, 0.26], b: [0, 0.84, 0.4], raios: [0.12, 0.05], liga: 0.06 },
    ];
    espelhados((nome, lado) => partes.push(
        { osso: 'cabeca', a: [lado * 0.08, 0.76, -0.05], b: [lado * 0.1, 0.87, -0.04], raios: [0.045, 0.015], liga: 0.03 },
        { osso: 'corpo', a: [lado * 0.09, 0.42, -0.1], b: [lado * 0.04, 0.38, -0.24], raios: [0.05, 0.04], liga: 0.03 },
        { osso: 'corpo', a: [lado * 0.13, 0.13, 0.04], b: [lado * 0.13, 0.04, -0.16], raios: [0.12, 0.05], liga: 0.04 },
    ));
    const pintar = (x, y, z, normal) => (z > 0.19 ? CAUDA : PELO).clone()
        .lerp(BARRIGA, suave(-0.35, -0.8, normal.z) * suave(0.1, 0.15, y) * suave(0.62, 0.55, y));
    const { grupo, osso, prender } = criarCorpo({ ossos, partes, pintar, ...SEM_MANCHAS });
    for (const lado of [-1, 1]) prender(bola(0.04, 0x1d120e), 'cabeca', lado * 0.11, 0.67, -0.15);
    prender(bola(0.03, 0x1d120e), 'cabeca', 0, 0.63, -0.28);
    prender(bola(0.07, 0x7a4a22, [1, 1.2, 1]), 'corpo', 0, 0.4, -0.27);      // a noz

    function posar({ roendo, abana }) {
        osso.cabeca.rotation.x = -roendo * 0.25;
        osso.cauda.rotation.x = abana * 0.08;
        osso.ponta.rotation.x = -abana * 0.25;
    }
    return { grupo, posar };
}

function criarPassarinho() {
    const [AZUL, PEITO, ASA] = [0x2f7fe0, 0xffb347, 0x1c4f9c].map(cor);
    const ossos = { corpo: [null, 0, 0.2, 0], asa: ['corpo', 0, 0.36, -0.02] };
    const partes = [
        { osso: 'corpo', a: [0, 0.28, 0.04], b: [0, 0.3, -0.04], raios: [0.15, 0.14] },
        { osso: 'corpo', a: [0, 0.46, -0.12], b: [0, 0.46, -0.13], raios: [0.12, 0.12], liga: 0.06 },
        { osso: 'corpo', a: [0, 0.3, 0.16], b: [0, 0.36, 0.42], raios: [0.07, 0.04], achatar: 1.4, liga: 0.04 },
    ];
    espelhados((nome, lado) => partes.push(
        { osso: 'asa', a: [lado * 0.14, 0.32, -0.02], b: [lado * 0.13, 0.27, 0.2], raios: [0.075, 0.03], liga: 0.02 },
    ));
    const pintar = (x, y, z, normal) => AZUL.clone()
        .lerp(PEITO, suave(-0.1, -0.5, normal.z + normal.y * 0.5) * suave(0.42, 0.36, y))
        .lerp(ASA, Math.max(suave(0.24, 0.3, z), suave(0.15, 0.17, Math.abs(x))));
    const { grupo, osso, prender } = criarCorpo({ ossos, partes, pintar, ...SEM_MANCHAS });
    for (const lado of [-1, 1]) {
        prender(bola(0.032, 0x120c0a), 'corpo', lado * 0.095, 0.49, -0.19);
        const perna = bola(0.02, 0xd9822b, [1, 4, 1]);
        perna.position.set(lado * 0.06, 0.08, 0);
        grupo.add(perna);
    }
    prender(bola(0.04, 0xf2a01e, [0.8, 0.7, 2]), 'corpo', 0, 0.45, -0.28);

    function posar({ bicando }) {
        osso.corpo.rotation.x = -bicando * 0.95;
        osso.asa.rotation.x = bicando * 0.15;
    }
    return { grupo, posar };
}

// Vista de frente, com as asas abrindo e fechando. Branca na foto: na floresta cada uma ganha a própria cor, nenhuma branca, para não
// parecer de longe o coelho que vai cruzar.
function criarBorboleta() {
    const grupo = new Group();
    const asas = [-1, 1].map(lado => {
        const asa = new Group();
        for (const [x, y, raio, tom] of [[0.17, 0.12, 0.17, 0xffffff], [0.13, -0.1, 0.12, 0xe4e4e4]]) {
            for (const [r, tinta, z] of [[raio, tom, 0], [raio * 0.4, 0xa8a8a8, 0.01]]) {
                const parte = new Mesh(new CircleGeometry(r, 16), new MeshBasicMaterial({ color: tinta, side: DoubleSide }));
                parte.position.set(lado * x, y, z);
                asa.add(parte);
            }
        }
        grupo.add(asa);
        return [asa, lado];
    });
    const corpo = bola(0.035, 0x33241c, [1, 5, 1]);
    corpo.position.z = 0.03;
    grupo.add(corpo);
    const posar = ({ fechada }) => { for (const [asa, lado] of asas) asa.rotation.y = -lado * fechada; };
    return { grupo, posar };
}

const SALTO_DO_COELHO = 5;               // fotos de cada salto
const MEDIDAS_DO_COELHO = { largura: 2, altura: 1.6, base: 0.2, salto: 0.12, dentro: 0.4 };

// Um coelho branco e um ruivo, olhando para a direita. quadros: as fotos do salto; sentado: a da espera no mato.
export function criarCoelhos(renderizador) {
    const pelagens = [
        { pelo: 0xfaf6f0, dorso: 0xd9d3d6, barriga: 0xffffff },
        { pelo: 0xe0602a, dorso: 0xb8431c, barriga: 0xffe9cf },
    ];
    const poses = [{}, ...Array.from({ length: SALTO_DO_COELHO }, (_, i) => ({ salto: (i + 0.5) / SALTO_DO_COELHO }))];
    return {
        folha: folhaDaFigura(MEDIDAS_DO_COELHO),
        coelhos: pelagens.map(pelagem => {
            const [sentado, ...quadros] = fotografarPoses(renderizador, criarCoelho(pelagem), poses, MEDIDAS_DO_COELHO);
            return { sentado, quadros };
        }),
    };
}

// Coruja de asas abertas, violeta para se destacar da terra e do mato. O modelo olha para -z; na foto, para a câmera.
function criarCoruja() {
    const [PENA, ESCURA, CREME, LILAS] = [0x7450d8, 0x33206e, 0xfff0d2, 0xc3a8ff].map(cor);
    const AMARELO = cor(0xf2a01e);
    const ossos = { corpo: [null, 0, 0.7, 0], cabeca: ['corpo', 0, 0.9, 0] };
    const partes = [
        { osso: 'corpo', a: [0, 0.45, 0.04], b: [0, 0.75, 0], raios: [0.25, 0.27] },
        { osso: 'cabeca', a: [-0.1, 1.02, -0.04], b: [0.1, 1.02, -0.04], raios: [0.27, 0.27], liga: 0.05 },
    ];
    espelhados((nome, lado) => {
        Object.assign(ossos, {
            [`asa${nome}`]: ['corpo', lado * 0.24, 0.8, 0.06],
            [`ponta${nome}`]: [`asa${nome}`, lado * 0.78, 0.92, 0.06],
        });
        partes.push(
            { osso: 'cabeca', a: [lado * 0.2, 1.2, -0.04], b: [lado * 0.29, 1.34, -0.02], raios: [0.08, 0.05], liga: 0.05 },
            { osso: `asa${nome}`, a: [lado * 0.24, 0.78, 0.06], b: [lado * 0.78, 0.92, 0.06], raios: [0.12, 0.09], liga: 0.04 },
            { osso: `ponta${nome}`, a: [lado * 0.78, 0.92, 0.06], b: [lado * 1.24, 0.8, 0.06], raios: [0.09, 0.06], liga: 0.04 },
            ...[[0.4, 0.42], [0.58, 0.4], [0.76, 0.42]].map(([x, y]) => (
                { osso: `asa${nome}`, a: [lado * x, 0.8, 0.08], b: [lado * (x + 0.03), y, 0.1], raios: [0.09, 0.07], liga: 0.02 })),
            ...[[0.94, 0.46], [1.1, 0.52], [1.24, 0.62]].map(([x, y]) => (
                { osso: `ponta${nome}`, a: [lado * x, 0.82, 0.08], b: [lado * (x + 0.05), y, 0.1], raios: [0.08, 0.06], liga: 0.02 })),
            { osso: 'corpo', a: [lado * 0.11, 0.24, -0.06], b: [lado * 0.11, 0.14, -0.14], raios: [0.06, 0.05], liga: 0.03 },
        );
    });
    const pintar = (x, y, z) => {
        const lado = Math.abs(x);
        if (y < 0.2 && lado < 0.25) return AMARELO.clone();
        const rosto = Math.min(...[-1, 1].map(olho => Math.hypot(x - olho * 0.14, y - 1.03)));
        const listras = suave(0.2, 0.6, Math.sin(y * 34 + lado * 5)) * 0.75;
        if (y > 0.86 && lado < 0.36) return PENA.clone().lerp(CREME, suave(0.21, 0.18, rosto) * suave(-0.08, -0.14, z));
        if (lado < 0.24) return CREME.clone().lerp(PENA, Math.max(listras * 0.6, suave(-0.05, 0.05, z)));
        return PENA.clone().lerp(LILAS, suave(0.76, 0.84, y)).lerp(ESCURA, Math.max(listras * suave(0.8, 0.7, y), suave(0.54, 0.46, y)));
    };
    const { grupo, osso, prender } = criarCorpo({ ossos, partes, pintar, ...SEM_MANCHAS });
    for (const lado of [-1, 1]) {
        prender(criarOlho({ raio: 0.13, iris: 0xffc400, palpebra: 0x4a2fa0, abertura: 1.1, bravo: -lado * 0.35 }).olho, 'cabeca', lado * 0.14, 1.04, -0.25);
    }
    prender(bola(0.05, 0xf2a01e, [0.9, 1.6, 1.2]), 'cabeca', 0, 0.93, -0.33);

    // bate: de 1 (asas no alto) a -1 (embaixo).
    function posar({ bate }) {
        espelhados((nome, lado) => {
            osso[`asa${nome}`].rotation.z = lado * (bate * 0.3 + 0.02);
            osso[`ponta${nome}`].rotation.z = lado * bate * 0.25;
        });
        osso.corpo.position.y = 0.7 - bate * 0.03;
    }
    return { grupo, posar };
}

const BATIDA_DA_CORUJA = 8;              // fotos de cada batida de asas
const MEDIDAS_DA_CORUJA = { largura: 3, altura: 1.8, base: 0.2, salto: 0.1, dentro: 0.4, giro: Math.PI };

export function criarCorujas(renderizador) {
    const poses = Array.from({ length: BATIDA_DA_CORUJA }, (_, i) => ({ bate: Math.cos(i / BATIDA_DA_CORUJA * Math.PI * 2) }));
    return { folha: folhaDaFigura(MEDIDAS_DA_CORUJA), quadros: fotografarPoses(renderizador, criarCoruja(), poses, MEDIDAS_DA_CORUJA) };
}

// Os que ficam nos lados da trilha. porSegundo: trocas de foto; cores: as que se revezam entre os da espécie.
export function criarBichinhos(renderizador) {
    const especies = [
        {
            nome: 'esquilo', criar: criarEsquilo, porSegundo: 5, medidas: { largura: 1.2, altura: 1.2, base: 0.1, salto: 0.1 },
            poses: [[0, 0], [1, 0], [0, 0], [1, 0], [0, 1], [0, 1]].map(([roendo, abana]) => ({ roendo, abana })),
        },
        {
            nome: 'passarinho', criar: criarPassarinho, porSegundo: 6, medidas: { largura: 1.1, altura: 0.8, base: 0.1, salto: 0.1 },
            poses: [0, 0, 0, 0.6, 1, 0.6, 1, 0].map(bicando => ({ bicando })),
        },
        {
            nome: 'borboleta', criar: criarBorboleta, porSegundo: 12, medidas: { largura: 0.8, altura: 0.7, base: 0.35, giro: 0, dentro: 1 },
            poses: [0, 0.7, 1.2, 0.7].map(fechada => ({ fechada })), cores: [0xffc21f, 0xff7a3d, 0x7fb8ff, 0xd08cff].map(cor),
        },
    ];
    return especies.map(({ nome, criar, porSegundo, medidas, poses, cores }) => ({
        nome, porSegundo, cores, folha: folhaDaFigura(medidas), quadros: fotografarPoses(renderizador, criar(), poses, medidas),
    }));
}
