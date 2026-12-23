// Modelo da onça-pintada, olhando para -z, com os pés em y = 0. Só desenho.

import {
    ConeGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry,
} from '../bibliotecas/three/three.module.js';
import { cor, criarCorpo, criarOlho, criarTubo, posarPernas, suave } from './modelagem.js';

const PELO = cor(0xf5a62b);
const DORSO = cor(0xdd8418);
const CREME = cor(0xfff1d6);
const PRETO = cor(0x2b1a10);

const ossos = {
    corpo: [null, 0, 0.86, 0],
    peito: ['corpo', 0, 0.86, -0.2],
    garupa: ['corpo', 0, 0.86, 0.2],
    pescoco: ['peito', 0, 0.96, -0.6],
    cabeca: ['pescoco', 0, 1.1, -0.84],
    rabo1: ['garupa', 0, 0.98, 0.7],
    rabo2: ['rabo1', 0, 0.98, 0.95],
    rabo3: ['rabo2', 0, 1.1, 1.17],
    rabo4: ['rabo3', 0, 1.32, 1.27],
};
const partes = [
    { osso: 'peito', a: [0, 0.86, -0.46], b: [0, 0.84, -0.16], raios: [0.31, 0.28], achatar: 0.95 },
    { osso: 'corpo', a: [0, 0.83, -0.1], b: [0, 0.84, 0.1], raios: [0.27, 0.26], achatar: 0.98 },
    { osso: 'garupa', a: [0, 0.85, 0.18], b: [0, 0.87, 0.46], raios: [0.26, 0.28], achatar: 0.98 },
    { osso: 'pescoco', a: [0, 0.96, -0.6], b: [0, 1.08, -0.82], raios: [0.24, 0.21], liga: 0.15 },
    { osso: 'cabeca', a: [0, 1.2, -0.92], b: [0, 1.18, -1.0], raios: [0.25, 0.24], achatar: 1.12, liga: 0.08 },
    { osso: 'cabeca', a: [-0.075, 1.08, -1.2], b: [-0.075, 1.07, -1.24], raios: [0.105, 0.1], liga: 0.07 },
    { osso: 'cabeca', a: [0.075, 1.08, -1.2], b: [0.075, 1.07, -1.24], raios: [0.105, 0.1], liga: 0.05 },
    { osso: 'cabeca', a: [0, 1.17, -1.14], b: [0, 1.14, -1.26], raios: [0.09, 0.07], liga: 0.08 },
    { osso: 'cabeca', a: [0, 0.99, -1.1], b: [0, 0.98, -1.18], raios: [0.1, 0.085], liga: 0.04 },
    { osso: 'rabo1', a: [0, 0.98, 0.7], b: [0, 0.98, 0.95], raios: [0.085, 0.068], liga: 0.08 },
    { osso: 'rabo2', a: [0, 0.98, 0.95], b: [0, 1.1, 1.17], raios: [0.068, 0.063], liga: 0.03 },
    { osso: 'rabo3', a: [0, 1.1, 1.17], b: [0, 1.32, 1.27], raios: [0.063, 0.062], liga: 0.03 },
    { osso: 'rabo4', a: [0, 1.32, 1.27], b: [0, 1.52, 1.22], raios: [0.062, 0.075], liga: 0.03 },
];
for (const [nome, x] of [['E', -0.19], ['D', 0.19]]) {
    Object.assign(ossos, {
        [`ombro${nome}`]: ['peito', x, 0.82, -0.46],
        [`joelho${nome}`]: [`ombro${nome}`, x, 0.44, -0.44],
        [`pe${nome}`]: [`joelho${nome}`, x, 0.14, -0.46],
        [`coxa${nome}`]: ['garupa', x, 0.84, 0.46],
        [`canela${nome}`]: [`coxa${nome}`, x, 0.52, 0.38],
        [`peTras${nome}`]: [`canela${nome}`, x, 0.33, 0.6],
    });
    partes.push(
        { osso: `ombro${nome}`, a: [x, 0.84, -0.46], b: [x, 0.44, -0.44], raios: [0.18, 0.115], liga: 0.1 },
        { osso: `joelho${nome}`, a: [x, 0.44, -0.44], b: [x, 0.14, -0.46], raios: [0.112, 0.095], liga: 0.04 },
        { osso: `pe${nome}`, a: [x, 0.105, -0.48], b: [x, 0.1, -0.58], raios: [0.1, 0.1], achatar: 1.2, liga: 0.04 },
        { osso: `coxa${nome}`, a: [x, 0.84, 0.46], b: [x, 0.52, 0.4], raios: [0.22, 0.15], liga: 0.1 },
        { osso: `canela${nome}`, a: [x, 0.52, 0.4], b: [x, 0.33, 0.6], raios: [0.14, 0.09], liga: 0.05 },
        { osso: `peTras${nome}`, a: [x, 0.33, 0.6], b: [x, 0.13, 0.55], raios: [0.09, 0.085], liga: 0.04 },
        { osso: `peTras${nome}`, a: [x, 0.105, 0.53], b: [x, 0.1, 0.43], raios: [0.1, 0.1], achatar: 1.2, liga: 0.04 },
    );
}

function pintar(x, y, z, normal) {
    const tinta = PELO.clone();
    const tronco = suave(0.45, 0.6, y) * suave(-0.8, -0.6, z) * suave(0.85, 0.7, z);
    tinta.lerp(DORSO, tronco * suave(0.6, 1, normal.y) * 0.8);
    tinta.lerp(CREME, tronco * suave(-0.4, -0.8, normal.y));                            // barriga
    tinta.lerp(CREME, suave(-0.6, -0.75, z) * suave(1.0, 0.9, y));                      // garganta
    tinta.lerp(CREME, suave(-1.12, -1.18, z) * suave(1.16, 1.12, y));                   // focinho e queixo
    tinta.lerp(CREME, suave(-1.0, -1.05, z) * suave(1.05, 1.0, y));
    if (z > 0.8) {                                                                      // anéis e ponta do rabo
        tinta.lerp(PRETO, y > 1.4 ? 1 : suave(0.45, 0.75, Math.sin((y * 1.2 + z) * 24)));
    }
    return tinta.lerp(CREME, suave(0.12, 0.05, y) * 0.6);
}

// Rosetas no tronco; pintas cheias e menores nas pernas, no pescoço e na testa.
function raioDaMancha([x, y, z]) {
    if (z > 0.76) return 0;
    if (z < -0.86) return y > 1.3 && z > -1.12 ? 0.026 : 0;
    if (z < -0.62) return y > 0.95 ? 0.038 : 0;
    if (y < 0.16) return 0;
    if (y < 0.62) return Math.abs(x) > 0.2 || Math.abs(z) > 0.3 ? 0.036 : 0;
    return 0.078;
}

const lambert = color => new MeshLambertMaterial({ color });

function criarOrelha(lado) {
    const orelha = new Group();
    const disco = (raio, color, z, y = 0, achatado = 0.42) => {
        const malha = new Mesh(new SphereGeometry(raio, 18, 14), lambert(color));
        malha.scale.z = achatado;
        malha.position.set(0, y, z);
        orelha.add(malha);
    };
    disco(0.1, 0x2b1a10, 0.012);
    disco(0.092, PELO, -0.012);
    disco(0.064, 0xf6b89c, -0.034, -0.005);
    disco(0.04, 0xfff1d6, 0.044, 0.01, 0.4);                     // a pinta clara atrás da orelha
    orelha.rotation.set(-0.1, -lado * 0.35, -lado * 0.35);
    return orelha;
}

export function criarModeloDaOnca() {
    const { grupo, osso, prender } = criarCorpo({
        ossos, partes, pintar, raioDaMancha, corDaMancha: PRETO, corDoMiolo: 0xc26a12,
    });
    const bigode = lambert(0xffffff);
    for (const lado of [-1, 1]) {
        prender(criarOrelha(lado), 'cabeca', lado * 0.2, 1.42, -0.92);
        const { olho } = criarOlho({ raio: 0.078, iris: 0xb9d92f, palpebra: 0xdd8418, abertura: 0.3, bravo: lado * 0.35 });
        olho.rotation.y = -lado * 0.28;
        prender(olho, 'cabeca', lado * 0.12, 1.245, -1.175);
        const boca = new Mesh(new TorusGeometry(0.05, 0.009, 6, 14, Math.PI), lambert(PRETO));
        boca.rotation.z = Math.PI;
        prender(boca, 'cabeca', lado * 0.05, 1.06, -1.335);
        const dente = new Mesh(new ConeGeometry(0.018, 0.06, 8), lambert(0xffffff));
        dente.rotation.x = Math.PI;
        prender(dente, 'cabeca', lado * 0.07, 0.99, -1.315);
        for (const altura of [-0.03, 0.01, 0.05]) {
            const fio = criarTubo([[0, 0, 0], [lado * 0.12, altura * 0.6, 0.02], [lado * 0.24, altura * 0.8 - 0.02, 0.08]], 0.005, 0.002, bigode, 6, 5);
            prender(fio, 'cabeca', lado * 0.13, 1.08 + altura * 0.6, -1.29);
        }
    }
    const nariz = new Mesh(new SphereGeometry(0.055, 18, 14), lambert(0xc65a4a));
    nariz.scale.set(1.2, 0.75, 0.7);
    prender(nariz, 'cabeca', 0, 1.155, -1.33);

    const pernas = [['E', -1], ['D', 1]].flatMap(([nome, lado]) => [
        { quadril: osso[`ombro${nome}`], joelho: osso[`joelho${nome}`], pe: osso[`pe${nome}`], dianteira: true, lado },
        { quadril: osso[`coxa${nome}`], joelho: osso[`canela${nome}`], pe: osso[`peTras${nome}`], dianteira: false, lado },
    ]);

    // mergulho, de 0 a 1: de barriga e de cara, com as patas esticadas. sacudida, de 0 a 1: para tirar a água do pelo.
    // correndo, voo e rebolado (a garupa se ajeita para o bote) vão de 0 a 1; subida, de 1 (saindo do chão) a -1 (caindo). tempo em segundos.
    function posar({ tempo, fase, correndo, voo, subida, rebolado = 0, mergulho = 0, sacudida = 0 }) {
        const galope = correndo * (1 - voo);
        const onda = Math.sin(fase);
        posarPernas(pernas, { fase, correndo, voo, subida, alcance: 0.9 });
        osso.corpo.position.y = 0.86 + galope * 0.06 * Math.cos(fase + 0.6);
        osso.corpo.rotation.x = galope * 0.06 * onda + voo * subida * 0.2;
        osso.peito.rotation.x = galope * 0.14 * onda;            // a coluna dobra mais que a do cervo
        osso.garupa.rotation.set(-galope * 0.28 * onda, 0, rebolado * 0.22 * Math.sin(tempo * 16));
        osso.pescoco.rotation.x = -galope * 0.12 * onda - voo * 0.1;
        osso.cabeca.rotation.x = -galope * 0.05 * onda;
        const treme = sacudida * Math.sin(tempo * 27);
        osso.corpo.position.y -= 0.42 * mergulho;
        osso.corpo.rotation.set(osso.corpo.rotation.x - 0.24 * mergulho, 0, treme * 0.3);
        osso.cabeca.rotation.z = -treme * 0.7;
        if (mergulho) for (const { quadril, joelho, pe, dianteira } of pernas) {
            const esticada = [dianteira ? 1.5 : -1.2, 0, 0];
            [quadril, joelho, pe].forEach((junta, i) => { junta.rotation.x += (esticada[i] - junta.rotation.x) * mergulho; });
        }
        const balanco = Math.sin(tempo * 2.2) * 0.2 * (1 - correndo) + Math.sin(fase * 0.5) * 0.16 * correndo;
        ['rabo1', 'rabo2', 'rabo3', 'rabo4'].forEach((nome, i) => {
            osso[nome].rotation.y = balanco * (1 + i * 0.35);
            osso[nome].rotation.x = galope * 0.1 * Math.cos(fase - i * 0.6);
        });
    }

    return { grupo, posar };
}
