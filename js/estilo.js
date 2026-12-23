// Página de teste do estilo HD-2D: o cervo foge da onça num trecho de floresta. Não tem regras nem batidas.

import {
    AdditiveBlending, BufferAttribute, BufferGeometry, DirectionalLight, Fog, HemisphereLight, PCFShadowMap,
    PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer,
} from '../bibliotecas/three/three.module.js';
import { alturaDoChao, centroDaTrilha, criarBosque, criarHorizonte } from './bosque.js';
import { criarModeloDoCervo } from './cervo.js';
import { criarLente, criarSprite } from './hd2d.js';
import { criarNitidez } from './nitidez.js';
import { criarModeloDaOnca } from './onca.js';
import { criarSorteio, texturaDeBrilho } from './texturas.js';

const NEVOA = 0xb5dce4;
const VELOCIDADE = 26;                   // m/s
const PASSADAS = 2.4;                    // por segundo
const GRAVIDADE = 24;
const IMPULSO = 9.5;
const LIMITE = 3;                        // do centro da trilha
const CAMERA = { atras: 12.5, altura: 5.2, angulo: 40 };

const canvas = document.querySelector('#estilo');
const renderizador = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderizador.shadowMap.enabled = true;
renderizador.shadowMap.type = PCFShadowMap;
const cena = new Scene();
cena.fog = new Fog(NEVOA, 40, 255);

const ceu = new HemisphereLight(0xd6ecff, 0x7d8f52, 2.1);
cena.add(ceu);
const sol = new DirectionalLight(0xffe2ae, 4.2);
sol.position.set(-26, 38, 10);
sol.target.position.set(0, 0, -22);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -30, right: 30, top: 40, bottom: -34, near: 1, far: 130 });
sol.shadow.bias = -0.0006;
sol.shadow.normalBias = 0.05;
cena.add(sol, sol.target);

const bosque = criarBosque(renderizador, [ceu, sol]);
cena.add(bosque.grupo, criarHorizonte(NEVOA));

const [cervo, onca] = [criarModeloDoCervo(), criarModeloDaOnca()];
const [spriteDoCervo, spriteDaOnca] = [criarSprite(cervo), criarSprite(onca)];
cena.add(spriteDoCervo.figura, spriteDaOnca.figura);

// Pólen que brilha no ar.
const sortear = criarSorteio(9);
const POLEN = 90;
const polen = new Points(new BufferGeometry(), new PointsMaterial({
    map: texturaDeBrilho(), color: 0xffeeaa, size: 0.13, transparent: true, blending: AdditiveBlending, depthWrite: false,
}));
const lugares = Array.from({ length: POLEN }, () => [sortear(-12, 12), sortear(0.4, 7), sortear(0, 40), sortear(0, 6)]);
polen.geometry.setAttribute('position', new BufferAttribute(new Float32Array(POLEN * 3), 3));
polen.frustumCulled = false;
cena.add(polen);

const camera = new PerspectiveCamera(CAMERA.angulo, 1, 0.5, 900);
const lente = criarLente(renderizador);

const nitidez = criarNitidez(() => ajustarTamanho());
function ajustarTamanho() {
    const [largura, altura] = nitidez.tamanho(canvas.clientWidth, canvas.clientHeight);
    renderizador.setSize(largura, altura, false);
    lente.ajustarTamanho(largura, altura);
    camera.aspect = largura / altura;
    camera.fov = camera.aspect < 1 ? 56 : CAMERA.angulo;
    camera.updateProjectionMatrix();
}
ajustarTamanho();
window.addEventListener('resize', ajustarTamanho);

const teclas = new Set();
let pediuPulo = false;                   // um toque mais curto que um quadro também vale
window.addEventListener('keydown', evento => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(evento.code)) evento.preventDefault();
    teclas.add(evento.code);
    if (['ArrowUp', 'Space'].includes(evento.code)) pediuPulo = true;
});
window.addEventListener('keyup', evento => teclas.delete(evento.code));
window.addEventListener('blur', () => teclas.clear());

let correndo = true;
document.querySelector('#correr').addEventListener('click', evento => {
    correndo = !correndo;
    evento.currentTarget.textContent = correndo ? 'Parar' : 'Correr';
    evento.currentTarget.blur();
});

const estado = { s: 0, lateral: 0, lado: 0, altura: 0, subida: 0, tempo: 0 };
let anterior;
renderizador.setAnimationLoop(agora => {
    const dt = Math.min(0.05, (agora - (anterior ?? agora)) / 1000);
    anterior = agora;
    nitidez.anotar(dt);
    estado.tempo += dt;
    estado.s += correndo ? VELOCIDADE * dt : 0;
    const direcao = (teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('ArrowLeft') ? 1 : 0);
    estado.lado += (direcao * 7 - estado.lado) * Math.min(1, dt * 9);
    estado.lateral = Math.max(-LIMITE, Math.min(LIMITE, estado.lateral + estado.lado * dt));
    if (estado.altura === 0 && (pediuPulo || teclas.has('Space') || teclas.has('ArrowUp'))) estado.subida = IMPULSO;
    pediuPulo = false;
    estado.altura = Math.max(0, estado.altura + estado.subida * dt);
    estado.subida = estado.altura > 0 ? estado.subida - GRAVIDADE * dt : 0;

    bosque.andar(estado.s);
    // z do mundo -> z dentro do cenário, que já andou s metros.
    const lugarEm = (z, lateral) => {
        const x = centroDaTrilha(z - estado.s) + lateral;
        return { x, y: alturaDoChao(x, z - estado.s), z };
    };
    const rumoEm = z => Math.atan2(centroDaTrilha(z + 0.5 - estado.s) - centroDaTrilha(z - 0.5 - estado.s), 1);
    const doCervo = lugarEm(0, estado.lateral);
    const daOnca = lugarEm(2.2, estado.lateral + (estado.lateral > 0 ? -1.8 : 1.8));

    camera.position.set(doCervo.x * 0.75 + centroDaTrilha(CAMERA.atras - estado.s) * 0.25, CAMERA.altura + estado.altura * 0.15, CAMERA.atras);
    const adiante = centroDaTrilha(-14 - estado.s);
    camera.lookAt(doCervo.x * 0.65 + adiante * 0.35, 2.5, -6);
    camera.updateMatrixWorld();

    const passo = tempo => ({ tempo, fase: tempo * PASSADAS * Math.PI * 2, correndo: correndo ? 1 : 0 });
    const noAr = Math.min(1, estado.altura * 2.5);
    spriteDoCervo.atualizar(renderizador, cena, camera,
        { lugar: doCervo, rumo: rumoEm(0) - estado.lado * 0.05, altura: estado.altura, tempo: estado.tempo },
        tempo => cervo.posar({ ...passo(tempo), voo: noAr, subida: Math.max(-1, estado.subida / IMPULSO), tonto: 0 }));
    spriteDaOnca.atualizar(renderizador, cena, camera,
        { lugar: daOnca, rumo: rumoEm(2), altura: 0, tempo: estado.tempo + 0.03 },
        tempo => onca.posar({ ...passo(tempo + 0.2), voo: 0, subida: 0 }));

    const pontos = polen.geometry.attributes.position;
    lugares.forEach(([x, y, z, acaso], i) => pontos.setXYZ(i,
        camera.position.x + x + Math.sin(estado.tempo + acaso) * 0.5, y + Math.sin(estado.tempo * 0.7 + acaso) * 0.4,
        (z + estado.s * 0.6 + estado.tempo * 0.4) % 40 - 32));
    pontos.needsUpdate = true;

    lente.desenhar(cena, camera, camera.position.distanceTo(spriteDoCervo.figura.position));
});
