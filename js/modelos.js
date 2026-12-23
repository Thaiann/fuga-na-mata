// Página de conferência: mostra o cervo e a onça de perto, com a mesma luz do jogo. Não faz parte da partida.

import {
    CircleGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial,
    PerspectiveCamera, Scene, WebGLRenderer,
} from '../bibliotecas/three/three.module.js';
import { criarModeloDoCervo } from './cervo.js';
import { criarModeloDaOnca } from './onca.js';

const PASSADAS = 2.3;                    // por segundo
const SALTO = 1.1;                       // segundos no ar
const PAUSA = 0.5;                       // correndo, entre um salto e outro
const ANGULOS = { frente: Math.PI, lado: -Math.PI / 2, costas: 0 };

const canvas = document.querySelector('#modelos');
const renderizador = new WebGLRenderer({ canvas, antialias: true });
const cena = new Scene();
cena.background = new Color(0x8fd3f5);
cena.add(new HemisphereLight(0xe8f7ff, 0x6b8f4a, 2.2));
const sol = new DirectionalLight(0xfff2d0, 2);
sol.position.set(0.5, 1, 0.4);
cena.add(sol);
const camera = new PerspectiveCamera(32, 1, 0.1, 100);

const disco = (raio, material, y) => {
    const malha = new Mesh(new CircleGeometry(raio, 64).rotateX(-Math.PI / 2), material);
    malha.position.y = y;
    return malha;
};
cena.add(disco(60, new MeshLambertMaterial({ color: 0x5cb544 }), -0.02), disco(2.6, new MeshLambertMaterial({ color: 0xd9a566 }), -0.01));

const bichos = { cervo: criarModeloDoCervo(), onca: criarModeloDaOnca() };
for (const bicho of Object.values(bichos)) {
    bicho.sombra = disco(0.75, new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), 0);
    cena.add(bicho.grupo, bicho.sombra);
}

const escolha = { mostrar: 'dois', movimento: 'parado', vista: 'girar' };
let angulo = 2.5;
for (const nome of Object.keys(escolha)) {
    const botoes = document.querySelectorAll(`#${nome} button`);
    for (const botao of botoes) {
        botao.addEventListener('click', () => {
            escolha[nome] = botao.value;
            for (const outro of botoes) outro.setAttribute('aria-pressed', outro === botao);
            if (nome === 'vista') angulo = ANGULOS[botao.value] ?? angulo;
        });
    }
}
canvas.addEventListener('pointerdown', evento => canvas.setPointerCapture(evento.pointerId));
canvas.addEventListener('pointermove', evento => {
    if (!canvas.hasPointerCapture(evento.pointerId)) return;
    if (escolha.vista !== 'livre') document.querySelectorAll('#vista button').forEach(b => b.setAttribute('aria-pressed', false));
    escolha.vista = 'livre';
    angulo -= evento.movementX * 0.01;
});

function ajustarTamanho() {
    renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderizador.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
}
ajustarTamanho();
window.addEventListener('resize', ajustarTamanho);

let anterior;
let fase = 0;
renderizador.setAnimationLoop(agora => {
    const tempo = agora / 1000;
    const dt = Math.min(0.1, tempo - (anterior ?? tempo));
    anterior = tempo;
    const { mostrar, movimento, vista } = escolha;
    const correndo = ['correr', 'pular', 'abaixar'].includes(movimento) ? 1 : 0;
    fase += dt * PASSADAS * Math.PI * 2;
    const noSalto = movimento === 'pular' ? tempo % (SALTO + PAUSA) / SALTO : 1;
    const voo = noSalto < 1 ? Math.min(1, Math.sin(noSalto * Math.PI) * 2.5) : 0;
    const altura = noSalto < 1 ? 4 * noSalto * (1 - noSalto) * 1.1 : 0;

    for (const [nome, { grupo, sombra, posar }] of Object.entries(bichos)) {
        grupo.visible = sombra.visible = mostrar === 'dois' || mostrar === nome;
        const x = mostrar !== 'dois' ? 0 : nome === 'cervo' ? 0.75 : -0.75;
        grupo.position.set(x, altura, 0);
        sombra.position.x = x;
        sombra.scale.setScalar(1 - altura * 0.25);
        posar({ tempo, fase, correndo, voo, subida: 1 - 2 * noSalto, tonto: movimento === 'tonto' ? 1 : 0, abaixado: movimento === 'abaixar' ? 1 : 0 });
    }

    if (vista === 'girar') angulo += dt * 0.5;
    const longe = (mostrar === 'dois' ? 7.8 : mostrar === 'cervo' ? 7.4 : 5.6) * Math.max(1, 0.95 / camera.aspect);
    camera.position.set(Math.sin(angulo) * longe, 1.2 + longe * 0.24, Math.cos(angulo) * longe);
    camera.lookAt(0, mostrar === 'onca' ? 0.45 : 0.8, 0);
    renderizador.render(cena, camera);
});
