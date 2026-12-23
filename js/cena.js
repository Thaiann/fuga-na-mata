// Desenho em 3D: céu, luz, trilha, chão, obstáculos, câmera e cervo. Lê a partida, nunca muda as regras dela.

import {
    BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh,
    MeshLambertMaterial, PerspectiveCamera, Scene, WebGLRenderer,
} from '../bibliotecas/three/three.module.js';
import { criarCervoProvisorio } from './cervo-provisorio.js';
import { criarFabricaDeObstaculos } from './obstaculos-provisorios.js';
import { criarOncaProvisoria, rastroDaOnca } from './onca-provisoria.js';
import { MEIA_LARGURA, PASSO } from './pista.js';
import { VELOCIDADE_INICIAL, visaoEm } from './ritmo.js';

// O terreno vai bem além da névoa, também para trás: com a trilha virada e o ângulo aberto,
// a borda dele fica mais perto da câmera. A névoa próxima faz os obstáculos surgirem ~3,4 s antes
// no começo e ~1,6 s em 1min30; depois ela se afasta, para nunca ser menos de 1,1 s (js/ritmo.js).
const VISAO = 512;                       // até onde a pista é desenhada, no mínimo
const ALEM_DA_NEVOA = 200;               // e sempre isto a mais que a névoa
const COMECO_DA_NEVOA = 0.43;            // parte da distância em que ela começa
const FOLGA_OBSTACULOS = 40;             // surgem já escondidos pela névoa
const ATRAS_OBSTACULOS = 12;             // logo atrás da câmera
const PASSOS_POR_PEDACO = 32;
const PEDACO = PASSOS_POR_PEDACO * PASSO;
const ATRAS = 240;                       // o que é mantido atrás do cervo
const PASSOS_POR_FAIXA = 4;              // faixas claras e escuras, como no Top Gear
const CEU = 0x8fd3f5;

// Câmera perto do cervo; o ângulo abre com a velocidade.
const CAMERA_ATRAS = 6;
const CAMERA_ALTURA = 4;                 // mais baixa, os chifres tapam as pedras à frente
const ANGULO = 68;                       // graus, na vertical
const ANGULO_EM_PE = 85;                 // o máximo em tela em pé, antes da velocidade
const ANGULO_VELOCIDADE = 0.24;          // a mais, por m/s ganho desde a largada
const ANGULO_GANHO_MAXIMO = 18;
const RECUO_DA_ONCA = 2.2;               // metros a mais para trás, com a onça na tela
const SUAVIZAR_ANGULO = 0.06;            // parte do caminho andada por quadro

// Colunas do chão, do centro para fora. Até PERTO, a linha é perpendicular à trilha;
// depois segue o eixo x, para o chão não dobrar sobre si mesmo nas curvas.
const BORDA = MEIA_LARGURA + 0.6;
const PERTO = 12;
const COLINA = 200;                      // onde a colina para de subir
const LONGE = 900;
const COLUNAS = [-LONGE, -COLINA, -80, -35, -PERTO, -BORDA, -MEIA_LARGURA, MEIA_LARGURA, BORDA, PERTO, 35, 80, COLINA, LONGE];

const cor = hexadecimal => new Color(hexadecimal);
const CORES = [
    { trilha: cor(0xd9a566), borda: cor(0xf4e4b8), mato: cor(0x5cb544) },
    { trilha: cor(0xcf995a), borda: cor(0x9c6b38), mato: cor(0x4fa63b) },
];

function vertice(linha, coluna, s) {
    const distancia = Math.abs(coluna);
    const lado = Math.sign(coluna);
    const perto = lado * Math.min(distancia, PERTO);
    const longe = Math.max(0, distancia - PERTO);
    const colina = Math.min(1, longe / (COLINA - PERTO)) ** 1.3 * 24 * (0.7 + 0.3 * Math.sin(s * 0.021 + lado));
    return [
        linha.x + Math.cos(linha.rumo) * perto + lado * longe,
        linha.y + colina,
        linha.z + Math.sin(linha.rumo) * perto,
    ];
}

function criarPedaco(pista, numero, material) {
    const inicio = numero * PEDACO;
    const origem = pista.ponto(inicio);
    const posicoes = [];
    const cores = [];
    const indices = [];

    for (let i = 0; i < PASSOS_POR_PEDACO; i++) {
        const [s1, s2] = [inicio + i * PASSO, inicio + (i + 1) * PASSO];
        const [linha1, linha2] = [pista.ponto(s1), pista.ponto(s2)];
        const paleta = CORES[Math.floor(i / PASSOS_POR_FAIXA) % 2];
        for (let c = 0; c < COLUNAS.length - 1; c++) {
            const meio = Math.abs(COLUNAS[c] + COLUNAS[c + 1]) / 2;
            const tinta = meio < MEIA_LARGURA ? paleta.trilha : meio < BORDA ? paleta.borda : paleta.mato;
            const base = posicoes.length / 3;
            for (const [x, y, z] of [
                vertice(linha1, COLUNAS[c], s1), vertice(linha1, COLUNAS[c + 1], s1),
                vertice(linha2, COLUNAS[c + 1], s2), vertice(linha2, COLUNAS[c], s2),
            ]) {
                // Relativo à origem do pedaço: a precisão não cai nas partidas longas.
                posicoes.push(x - origem.x, y - origem.y, z - origem.z);
                cores.push(tinta.r, tinta.g, tinta.b);
            }
            indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
    }

    const geometria = new BufferGeometry();
    geometria.setAttribute('position', new BufferAttribute(new Float32Array(posicoes), 3));
    geometria.setAttribute('color', new BufferAttribute(new Float32Array(cores), 3));
    geometria.setIndex(indices);
    geometria.computeVertexNormals();
    const malha = new Mesh(geometria, material);
    malha.position.set(origem.x, origem.y, origem.z);
    return malha;
}

export function criarCena(canvas) {
    const renderizador = new WebGLRenderer({ canvas, antialias: true });
    const cena = new Scene();
    cena.background = cor(CEU);
    cena.fog = new Fog(CEU);             // as distâncias mudam a cada quadro
    cena.add(new HemisphereLight(0xe8f7ff, 0x6b8f4a, 2.2));
    const sol = new DirectionalLight(0xfff2d0, 2);
    sol.position.set(0.5, 1, 0.4);
    cena.add(sol);

    const camera = new PerspectiveCamera(ANGULO, 1, 0.1, 600);
    let anguloBase = ANGULO;
    let abertura = 0;                    // graus somados pela velocidade
    const cervoDesenhado = criarCervoProvisorio();
    const oncaDesenhada = criarOncaProvisoria();
    cena.add(cervoDesenhado.grupo, oncaDesenhada.grupo);

    const materialChao = new MeshLambertMaterial({ vertexColors: true });
    const pedacos = new Map();
    const fabrica = criarFabricaDeObstaculos();
    const obstaculosDesenhados = new Map();
    let pista;
    let obstaculos;

    // Troca de pista: a cena (e o WebGL) continua a mesma de uma partida para outra.
    function comecar(novaPista, novosObstaculos) {
        for (const malha of pedacos.values()) {
            cena.remove(malha);
            malha.geometry.dispose();
        }
        cena.remove(...obstaculosDesenhados.values());
        pedacos.clear();
        obstaculosDesenhados.clear();
        [pista, obstaculos] = [novaPista, novosObstaculos];
        abertura = 0;
        oncaDesenhada.esconder();
    }

    function atualizarNevoa(visao) {
        cena.fog.near = visao * COMECO_DA_NEVOA;
        cena.fog.far = visao;
        camera.far = Math.max(600, visao + ALEM_DA_NEVOA);       // vale no updateProjectionMatrix da câmera
    }

    function atualizarObstaculos(s, visao) {
        const visiveis = obstaculos.entre(s - ATRAS_OBSTACULOS, s + visao + FOLGA_OBSTACULOS);
        const ids = new Set(visiveis.map(({ id }) => id));
        for (const [id, grupo] of obstaculosDesenhados) {
            if (ids.has(id)) continue;
            cena.remove(grupo);
            obstaculosDesenhados.delete(id);
        }
        for (const obstaculo of visiveis) {
            const desenhado = obstaculosDesenhados.get(obstaculo.id);
            if (desenhado) {
                if (obstaculo.correndo) fabrica.posicionar(desenhado, obstaculo, pista.ponto(obstaculo.s));
                continue;
            }
            const grupo = fabrica.criar(obstaculo, pista.ponto(obstaculo.s));
            obstaculosDesenhados.set(obstaculo.id, grupo);
            cena.add(grupo);
        }
    }

    function atualizarChao(s, visao) {
        const primeiro = Math.max(0, Math.floor((s - ATRAS) / PEDACO));
        const ultimo = Math.floor((s + Math.max(VISAO, visao + ALEM_DA_NEVOA)) / PEDACO);
        for (const [numero, malha] of pedacos) {
            if (numero >= primeiro) continue;
            cena.remove(malha);
            malha.geometry.dispose();
            pedacos.delete(numero);
        }
        for (let numero = primeiro; numero <= ultimo; numero++) {
            if (pedacos.has(numero)) continue;
            const malha = criarPedaco(pista, numero, materialChao);
            pedacos.set(numero, malha);
            cena.add(malha);
        }
    }

    function atualizarCamera(cervo, chao) {
        const atras = pista.ponto(cervo.s - CAMERA_ATRAS - RECUO_DA_ONCA * oncaDesenhada.presenca());
        const frente = pista.ponto(cervo.s + 14);
        const lateral = cervo.lateral * 0.8;
        camera.position.set(
            atras.x + Math.cos(atras.rumo) * lateral,
            Math.max(atras.y, chao.y) + CAMERA_ALTURA + cervo.altura * 0.25,
            atras.z + Math.sin(atras.rumo) * lateral,
        );
        camera.lookAt(
            frente.x + Math.cos(frente.rumo) * lateral * 0.7,
            frente.y + 1.2,
            frente.z + Math.sin(frente.rumo) * lateral * 0.7,
        );
        const ganho = Math.max(0, cervo.velocidade - VELOCIDADE_INICIAL) * ANGULO_VELOCIDADE;
        abertura += (Math.min(ANGULO_GANHO_MAXIMO, ganho) - abertura) * SUAVIZAR_ANGULO;
        camera.fov = anguloBase + abertura;
        camera.updateProjectionMatrix();
    }

    function ajustarTamanho() {
        const [largura, altura] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
        renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderizador.setSize(largura, altura, false);
        camera.aspect = largura / altura;
        // Tela em pé: abre o ângulo vertical para a trilha inteira caber na largura.
        const vertical = 2 * Math.atan(Math.tan(Math.PI / 7.5) / camera.aspect) * 180 / Math.PI;
        anguloBase = Math.min(ANGULO_EM_PE, Math.max(ANGULO, vertical));
    }

    function desenhar({ cervo, distancia }, dt) {
        const chao = pista.ponto(cervo.s);
        const visao = visaoEm(cervo.s);
        atualizarNevoa(visao);
        atualizarChao(cervo.s, visao);
        atualizarObstaculos(cervo.s, visao);
        cervoDesenhado.atualizar(cervo, chao);
        oncaDesenhada.atualizar(cervo, distancia, pista, obstaculos, dt);
        atualizarCamera(cervo, chao);
        renderizador.render(cena, camera);
        pista.descartarAntesDe(cervo.s - ATRAS - PEDACO);
        obstaculos.descartarAntesDe(cervo.s - Math.max(ATRAS_OBSTACULOS, rastroDaOnca(cervo.s)));
    }

    return { ajustarTamanho, comecar, desenhar, renderizador };
}
