// Modelo do cervo, olhando para -z, com os pés em y = 0. Só desenho: as regras estão em js/partida.js.

import {
    ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, Shape,
    SphereGeometry, TorusGeometry, Vector2,
} from '../bibliotecas/three/three.module.js';
import { cor, criarCorpo, criarOlho, criarTubo, posarPernas, suave } from './modelagem.js';

const PELO = cor(0xc4712f);
const DORSO = cor(0x9c5120);
const CREME = cor(0xfbeed2);
const CANELA = cor(0x6b3a1c);
const CASCO = cor(0x2e1b12);

const ossos = {
    corpo: [null, 0, 1.2, 0],
    peito: ['corpo', 0, 1.2, -0.2],
    garupa: ['corpo', 0, 1.22, 0.2],
    pescoco: ['peito', 0, 1.4, -0.56],
    cabeca: ['pescoco', 0, 1.98, -0.86],
    rabo: ['garupa', 0, 1.4, 0.68],
};
const partes = [
    { osso: 'peito', a: [0, 1.2, -0.46], b: [0, 1.19, -0.16], raios: [0.29, 0.27], achatar: 0.88 },
    { osso: 'corpo', a: [0, 1.19, -0.1], b: [0, 1.2, 0.1], raios: [0.26, 0.25], achatar: 0.9 },
    { osso: 'garupa', a: [0, 1.21, 0.18], b: [0, 1.24, 0.46], raios: [0.25, 0.28], achatar: 0.92 },
    { osso: 'pescoco', a: [0, 1.36, -0.58], b: [0, 1.92, -0.84], raios: [0.2, 0.125], liga: 0.18 },
    { osso: 'cabeca', a: [0, 2.1, -0.92], b: [0, 2.08, -1.0], raios: [0.2, 0.185], liga: 0.1 },
    { osso: 'cabeca', a: [0, 2.03, -1.08], b: [0, 1.98, -1.3], raios: [0.135, 0.095], liga: 0.1 },
    { osso: 'rabo', a: [0, 1.4, 0.7], b: [0, 1.58, 0.84], raios: [0.06, 0.085], liga: 0.05 },
    { osso: 'rabo', a: [0, 1.58, 0.84], b: [0, 1.7, 0.84], raios: [0.085, 0.03], liga: 0.05 },
];
for (const [nome, x] of [['E', -0.16], ['D', 0.16]]) {
    Object.assign(ossos, {
        [`ombro${nome}`]: ['peito', x, 1.12, -0.46],
        [`joelho${nome}`]: [`ombro${nome}`, x, 0.6, -0.46],
        [`pe${nome}`]: [`joelho${nome}`, x, 0.16, -0.46],
        [`coxa${nome}`]: ['garupa', x, 1.16, 0.46],
        [`canela${nome}`]: [`coxa${nome}`, x, 0.76, 0.4],
        [`peTras${nome}`]: [`canela${nome}`, x, 0.5, 0.62],
    });
    partes.push(
        { osso: `ombro${nome}`, a: [x, 1.1, -0.46], b: [x, 0.6, -0.46], raios: [0.145, 0.068], liga: 0.1 },
        { osso: `joelho${nome}`, a: [x, 0.6, -0.46], b: [x, 0.16, -0.46], raios: [0.066, 0.048], liga: 0.03 },
        { osso: `pe${nome}`, a: [x, 0.14, -0.46], b: [x, 0.065, -0.5], raios: [0.05, 0.07], liga: 0.03 },
        { osso: `coxa${nome}`, a: [x, 1.14, 0.46], b: [x, 0.76, 0.42], raios: [0.2, 0.115], liga: 0.1 },
        { osso: `canela${nome}`, a: [x, 0.76, 0.42], b: [x, 0.5, 0.62], raios: [0.11, 0.058], liga: 0.05 },
        { osso: `peTras${nome}`, a: [x, 0.5, 0.62], b: [x, 0.14, 0.58], raios: [0.058, 0.048], liga: 0.03 },
        { osso: `peTras${nome}`, a: [x, 0.14, 0.58], b: [x, 0.065, 0.54], raios: [0.05, 0.07], liga: 0.03 },
    );
}

function pintar(x, y, z, normal) {
    const tinta = PELO.clone();
    const tronco = suave(0.75, 0.95, y) * suave(-0.75, -0.55, z);
    tinta.lerp(DORSO, tronco * suave(0.55, 0.95, normal.y) * 0.75);
    tinta.lerp(CREME, tronco * suave(-0.35, -0.75, normal.y));                          // barriga
    tinta.lerp(CREME, suave(0.6, 0.67, z) * suave(0.85, 1.0, y) * suave(0.24, 0.17, Math.abs(x))); // garupa branca
    tinta.lerp(CREME, suave(0.17, 0.04, Math.abs(x)) * suave(-0.3, -0.75, normal.z)
        * suave(0.85, 1.5, y));                                   // peito
    tinta.lerp(CREME, suave(-1.12, -1.2, z));                                           // focinho
    tinta.lerp(CREME, suave(-0.9, -1.0, z) * suave(2.02, 1.95, y));                     // queixo
    tinta.lerp(CANELA, suave(0.62, 0.35, y));
    return tinta.lerp(CASCO, suave(0.13, 0.1, y));
}

// Pintas claras só no dorso, como as de um filhote.
const raioDaMancha = ([x, y, z]) => y > 1.22 && y < 1.6 && z > -0.5 && z < 0.55 && Math.abs(x) > 0.05 ? 0.036 : 0;

function criarOrelha(lado) {
    const perfil = [[0, 0], [0.045, 0.05], [0.085, 0.15], [0.075, 0.25], [0.035, 0.34], [0, 0.38]];
    const forma = new LatheGeometry(perfil.map(ponto => new Vector2(...ponto)), 16);
    const orelha = new Group();
    const fora = new Mesh(forma, new MeshLambertMaterial({ color: PELO }));
    fora.scale.z = 0.4;
    const dentro = new Mesh(forma, new MeshLambertMaterial({ color: 0xf3b9a0 }));
    dentro.scale.set(0.68, 0.8, 0.3);
    dentro.position.set(0, 0.035, -0.018);
    orelha.add(fora, dentro);
    orelha.rotation.set(0.1, 0, -lado * 1.05);
    return orelha;
}

function criarChifre(lado) {
    const material = new MeshLambertMaterial({ color: 0xe0bd8a });
    const p = (x, y, z) => [lado * x, y, z];
    const chifre = new Group();
    chifre.name = 'chifre';
    chifre.add(
        criarTubo([p(0, 0, 0), p(0.09, 0.17, 0.09), p(0.23, 0.34, 0.08), p(0.27, 0.52, -0.06)], 0.036, 0.012, material),
        criarTubo([p(0.05, 0.1, 0.05), p(0.07, 0.2, -0.06), p(0.08, 0.27, -0.12)], 0.026, 0.01, material, 8),
        criarTubo([p(0.16, 0.26, 0.09), p(0.15, 0.4, 0.04), p(0.13, 0.5, 0)], 0.025, 0.01, material, 8),
        criarTubo([p(0.24, 0.36, 0.07), p(0.34, 0.42, 0.06), p(0.41, 0.5, 0.02)], 0.022, 0.009, material, 8),
    );
    return chifre;
}

function criarEstrelas() {
    const forma = new Shape();
    for (let i = 0; i < 10; i++) {
        const [raio, angulo] = [i % 2 ? 0.06 : 0.14, i / 10 * Math.PI * 2 + Math.PI / 2];
        forma[i ? 'lineTo' : 'moveTo'](Math.cos(angulo) * raio, Math.sin(angulo) * raio);
    }
    const geometria = new ExtrudeGeometry(forma, { depth: 0.04, bevelEnabled: false });
    const material = new MeshBasicMaterial({ color: 0xffdf3d });
    const estrelas = new Group();
    for (let i = 0; i < 5; i++) {
        const estrela = new Mesh(geometria, material);
        const angulo = i / 5 * Math.PI * 2;
        estrela.position.set(Math.cos(angulo) * 0.6, 0, Math.sin(angulo) * 0.6);
        estrela.rotation.y = Math.PI / 2 - angulo;
        estrelas.add(estrela);
    }
    estrelas.visible = false;
    return estrelas;
}

export function criarModeloDoCervo() {
    const { grupo, osso, prender } = criarCorpo({ ossos, partes, pintar, raioDaMancha, corDaMancha: CREME });
    const orelhas = [];
    const pupilas = [];
    const olhos = [];
    for (const lado of [-1, 1]) {
        orelhas.push(prender(criarOrelha(lado), 'cabeca', lado * 0.15, 2.2, -0.88));
        prender(criarChifre(lado), 'cabeca', lado * 0.075, 2.26, -0.93);
        const { olho, pupila } = criarOlho({ raio: 0.104, iris: 0x7a4320, palpebra: 0x9c5120, abertura: 1.15, bravo: -lado * 0.3 });
        olho.rotation.y = -lado * 0.5;
        prender(olho, 'cabeca', lado * 0.115, 2.14, -1.1);
        pupilas.push(pupila);
        olhos.push(olho);
    }
    const nariz = new Mesh(new SphereGeometry(0.062, 18, 14), new MeshLambertMaterial({ color: 0x2a1a14 }));
    nariz.scale.set(1.15, 0.8, 0.75);
    prender(nariz, 'cabeca', 0, 2.025, -1.385);
    const boca = new Mesh(new TorusGeometry(0.05, 0.008, 6, 14, Math.PI), new MeshLambertMaterial({ color: 0x6b3a1c }));
    boca.rotation.set(-0.3, 0, Math.PI);
    prender(boca, 'cabeca', 0, 1.968, -1.394);
    const estrelas = prender(criarEstrelas(), 'cabeca', 0, 2.72, -0.95);

    const pernas = [['E', -1], ['D', 1]].flatMap(([nome, lado]) => [
        { quadril: osso[`ombro${nome}`], joelho: osso[`joelho${nome}`], pe: osso[`pe${nome}`], dianteira: true, lado },
        { quadril: osso[`coxa${nome}`], joelho: osso[`canela${nome}`], pe: osso[`peTras${nome}`], dianteira: false, lado },
    ]);

    // susto, de 0 a 1: olhos arregalados, orelhas em pé e pescoço esticado.
    // bebendo, de 0 a 1: focinho na água e patas da frente abertas.
    // abaixado, de 0 a 1: pernas dobradas, pescoço para a frente e chifres deitados para trás.
    // calmo: menos balanço, para quem pede menos movimento no sistema. correndo, voo e tonto vão de 0 a 1; subida, de 1 (saindo do chão) a -1 (caindo). tempo em segundos.
    function posar({ tempo, fase, correndo, voo, subida, tonto, calmo = false, bebendo = 0, susto = 0, abaixado = 0 }) {
        const galope = correndo * (1 - voo);
        const onda = Math.sin(fase);
        const forca = tonto * (calmo ? 0.25 : 1);
        const zonzo = forca * Math.sin(tempo * 7);
        posarPernas(pernas, { fase, correndo, voo, subida });
        osso.corpo.position.y = 1.2 + galope * (0.05 + 0.07 * Math.cos(fase * 1 + 0.6));
        osso.corpo.rotation.set(galope * 0.07 * onda + voo * subida * 0.22, 0, zonzo * 0.14);
        osso.peito.rotation.x = galope * 0.1 * onda;
        osso.garupa.rotation.x = -galope * 0.2 * onda;
        osso.pescoco.rotation.set(-galope * (0.22 + 0.12 * onda) - voo * 0.15 + susto * 0.3, 0, zonzo * 0.2);
        osso.cabeca.rotation.set(
            galope * (0.2 + 0.05 * onda) + forca * 0.18 * Math.cos(tempo * 7),
            forca * 0.25 * Math.cos(tempo * 5),
            zonzo * 0.35,
        );
        if (bebendo) beber(tempo, bebendo, calmo);
        else pernas.forEach(({ quadril }) => { quadril.rotation.z = 0; });
        if (abaixado) agachar(abaixado);
        osso.rabo.rotation.set(0.1 + galope * 0.2 * Math.cos(fase), 0, Math.sin(tempo * 9) * 0.12);
        orelhas.forEach((orelha, i) => {
            orelha.rotation.x = 0.1 + correndo * 0.35 * (1 - susto);
            orelha.rotation.z = (i ? -1 : 1) * (1.05 - susto * 0.75 + galope * 0.12 * Math.cos(fase) + tonto * 0.5);
        });
        pupilas.forEach((pupila, i) => {
            const giro = tempo * 9 * (i ? 1 : -1);
            pupila.rotation.set(Math.sin(giro) * 0.4 * forca, Math.cos(giro) * 0.4 * forca, 0);
            pupila.scale.setScalar(1 - susto * 0.3);
            olhos[i].scale.setScalar(1 + susto * 0.6);
        });
        estrelas.visible = tonto > 0;
        estrelas.rotation.y = calmo ? 0 : tempo * 5;
    }

    function agachar(quanto) {
        osso.corpo.position.y -= 0.6 * quanto;
        osso.pescoco.rotation.x -= 1.2 * quanto;
        osso.cabeca.rotation.x += 1.75 * quanto;
        for (const { quadril, joelho, pe } of pernas) {
            quadril.rotation.x += 0.95 * quanto;
            joelho.rotation.x -= 1.75 * quanto;
            pe.rotation.x += 0.8 * quanto;
        }
    }

    function beber(tempo, bebendo, calmo) {
        const gole = calmo ? 0 : Math.sin(tempo * 6) * 0.03;
        osso.corpo.position.y -= 0.12 * bebendo;
        osso.corpo.rotation.x -= 0.22 * bebendo;
        osso.pescoco.rotation.x -= (1.75 + gole) * bebendo;
        osso.cabeca.rotation.x += (0.95 - gole) * bebendo;
        for (const { quadril, dianteira, lado } of pernas) {
            quadril.rotation.x += (dianteira ? 0.42 : 0.2) * bebendo;
            quadril.rotation.z = dianteira ? lado * 0.2 * bebendo : 0;
        }
    }

    return { grupo, posar };
}
