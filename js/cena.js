// Desenho em 3D, no estilo HD-2D: horizonte, luz, trilha, chão, obstáculos, câmera e bichos.
// Lê a partida, nunca muda as regras dela.

import {
    BufferAttribute, BufferGeometry, DirectionalLight, Fog, Group, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera,
    Scene, Vector3, WebGLRenderer,
} from '../bibliotecas/three/three.module.js';
import { ARVORE, cameraDaAbertura, CERVO, encenar, ENFEITES, ONCA } from './abertura.js';
import { criarHorizonte, materialDoChao } from './bosque.js';
import { criarModeloDoCervo } from './cervo.js';
import { criarLente, criarSprite } from './hd2d.js';
import { criarFloresta } from './floresta.js';
import { criarNitidez } from './nitidez.js';
import { criarFabricaDeObstaculos } from './obstaculos-desenhados.js';
import { criarModeloDaOnca } from './onca.js';
import { criarPerseguicao, rastroDaOnca } from './perseguicao.js';
import { MEIA_LARGURA, PASSO, RUMO_MAXIMO } from './pista.js';
import { VELOCIDADE_INICIAL, visaoEm } from './ritmo.js';

// O terreno vai bem além da névoa, também para trás: com a trilha virada e o ângulo aberto,
// a borda dele fica mais perto da câmera. A névoa próxima faz os obstáculos surgirem ~3,4 s antes
// no começo e ~1,6 s em 1min30; depois ela se afasta, para nunca ser menos de 1,1 s (js/ritmo.js).
// A névoa é medida para a frente da câmera: no canto de uma tela larga, ela só fecha bem mais longe (NO_CANTO vezes).
const NO_CANTO = 2;                      // ângulo aberto até 120 graus na horizontal; numa tela 21:9 ele chega a ~107
const ALEM_DA_NEVOA = 200;               // a serra fica sempre isto a mais que a névoa
const COMECO_DA_NEVOA = 0.43;            // parte da distância em que ela começa
const FOLGA_OBSTACULOS = 40;             // surgem já escondidos pela névoa
const ATRAS_OBSTACULOS = 18;             // logo atrás da câmera
const PASSOS_POR_PEDACO = 32;
const PEDACO = PASSOS_POR_PEDACO * PASSO;
const PASSOS_POR_FAIXA = 4;              // faixas claras e escuras, como no Top Gear
const NEVOA = 0xb5dce4;
const HORIZONTE = 900;                   // até onde a câmera enxerga: a serra começa a 370 m, e o céu fica a 640
const SERRA = 370;

// Câmera mais longe e com ângulo fechado, como numa maquete; o ângulo abre com a velocidade.
const CAMERA_ATRAS = 11;
const CAMERA_ALTURA = 5.2;               // mais baixa, os chifres tapam as moitas à frente
const ANGULO = 46;                       // graus, na vertical
const ANGULO_EM_PE = 74;                 // o máximo em tela em pé, antes da velocidade
const ANGULO_VELOCIDADE = 0.2;           // a mais, por m/s ganho desde a largada
const ANGULO_GANHO_MAXIMO = 14;
const RECUO_DA_ONCA = 1.8;               // metros a mais para trás, com a onça na tela
const RAPIDEZ_DO_ANGULO = 3.7;           // por segundo
const FUNDO_MACIO = 0.15;                // pouco desfoque longe: os obstáculos precisam aparecer

const SOL = new Vector3(-26, 38, 10);    // de onde vem a luz, em relação ao cervo
const SOMBRA = { alcance: 34, pontos: 1024 };

// As pernas seguem a velocidade só até certo ponto: além dele, virariam um borrão.
const PASSADAS = { minimo: 1.4, maximo: 3.1, porVelocidade: 0.035 };     // por segundo

// Colunas do chão, do centro para fora. Até PERTO, a linha é perpendicular à trilha;
// depois segue o eixo x, para o chão não dobrar sobre si mesmo nas curvas.
const PERTO = 12;
const COLINA = 200;                      // onde a colina para de subir
const LONGE = 900;                       // no mínimo: a borda se afasta com a névoa
const METADE = [2.5, MEIA_LARGURA, 8, PERTO, 18, 26, 35, 50, 80, 120, COLINA, LONGE];
const COLUNAS = [...METADE.map(x => -x).reverse(), 0, ...METADE];
const TEXTURA = 8;                       // metros de cada repetição da textura
const VOLTA_DA_TEXTURA = 32;             // múltiplo dela: a conta fica pequena, e a precisão não cai longe da largada

// Quanto da trilha tem chão, para a frente e para trás do cervo, em metros: com a trilha virada até RUMO_MAXIMO,
// a borda ainda fica além da névoa, até nos cantos da tela.
export const alcanceDoChao = visao => ({
    frente: Math.max(512, visao * NO_CANTO / Math.cos(RUMO_MAXIMO)),
    atras: Math.max(240, visao * NO_CANTO * Math.sin(RUMO_MAXIMO + Math.acos(1 / NO_CANTO) - Math.PI / 2) / Math.cos(RUMO_MAXIMO)),
});
export const larguraDoChao = s => Math.max(LONGE, visaoEm(s) * NO_CANTO * 1.1);

// Graus que a velocidade soma ao ângulo da câmera, aos poucos: igual em monitores de 60 e de 144 Hz.
export function abrirAngulo(abertura, velocidade, dt) {
    const ganho = Math.min(ANGULO_GANHO_MAXIMO, Math.max(0, velocidade - VELOCIDADE_INICIAL) * ANGULO_VELOCIDADE);
    return ganho + (abertura - ganho) * Math.exp(-RAPIDEZ_DO_ANGULO * dt);
}

function vertice(linha, coluna, s) {
    const distancia = Math.abs(coluna);
    const lado = Math.sign(coluna);
    const perto = lado * Math.min(distancia, PERTO);
    const longe = Math.max(0, distancia - PERTO);
    const colina = Math.min(1, longe / (COLINA - PERTO)) ** 1.3 * 8 * (0.7 + 0.3 * Math.sin(s * 0.021 + lado))
        + Math.sin(s * 0.05 + coluna * 0.08) * Math.min(1, longe / 25) * 1.1;
    return new Vector3(
        linha.x + Math.cos(linha.rumo) * perto + lado * longe,
        linha.y + colina,
        linha.z + Math.sin(linha.rumo) * perto,
    );
}

// Ponto do terreno a tantos metros do centro, na altura exata do chão desenhado.
export function lugarNoChao(pista, s, lateral, afunda = 0) {
    const linha = pista.ponto(Math.max(0, s));
    const c = COLUNAS.findIndex(coluna => coluna >= lateral);
    const [de, ate] = [COLUNAS[c - 1], COLUNAS[c]];
    const lugar = vertice(linha, de, s).lerp(vertice(linha, ate, s), (lateral - de) / (ate - de));
    return { x: lugar.x, y: lugar.y - afunda, z: lugar.z };
}

function criarPedaco(pista, numero, material) {
    const inicio = numero * PEDACO;
    const origem = pista.ponto(inicio);
    const [baseX, baseZ] = [origem.x, origem.z].map(valor => Math.floor(valor / VOLTA_DA_TEXTURA) * VOLTA_DA_TEXTURA);
    const listas = { position: [], normal: [], uv: [], trilha: [], faixa: [] };
    const indices = [];

    // Uma linha a mais de cada lado: a luz do chão continua igual de um pedaço para o outro.
    const linhas = Array.from({ length: PASSOS_POR_PEDACO + 3 }, (_, i) => {
        const s = inicio + (i - 1) * PASSO;
        const linha = pista.ponto(Math.max(0, s));
        return COLUNAS.map(coluna => vertice(linha, Math.abs(coluna) < LONGE ? coluna : Math.sign(coluna) * larguraDoChao(s), s));
    });
    const [aoLado, aFrente] = [new Vector3(), new Vector3()];
    for (let i = 0; i <= PASSOS_POR_PEDACO; i++) COLUNAS.forEach((coluna, c) => {
        const linha = linhas[i + 1];
        const lugar = linha[c];
        aoLado.subVectors(linha[Math.min(c + 1, COLUNAS.length - 1)], linha[Math.max(c - 1, 0)]);
        aFrente.subVectors(linhas[i + 2][c], linhas[i][c]);
        // Relativo à origem do pedaço: a precisão não cai nas partidas longas.
        listas.position.push(lugar.x - origem.x, lugar.y - origem.y, lugar.z - origem.z);
        listas.normal.push(...aoLado.cross(aFrente).normalize());
        listas.uv.push((lugar.x - baseX) / TEXTURA, (lugar.z - baseZ) / TEXTURA);
        listas.trilha.push(Math.abs(coluna));
        listas.faixa.push(Math.floor(i / PASSOS_POR_FAIXA) % 2);
        if (!i || !c) return;
        const b = i * COLUNAS.length + c;
        const a = b - COLUNAS.length;
        indices.push(a - 1, a, b, a - 1, b, b - 1);
    });

    const geometria = new BufferGeometry();
    for (const [nome, lista] of Object.entries(listas)) {
        geometria.setAttribute(nome, new BufferAttribute(new Float32Array(lista), lista.length / listas.trilha.length));
    }
    geometria.setIndex(indices);
    const malha = new Mesh(geometria, material);
    malha.name = 'chao';
    malha.position.set(origem.x, origem.y, origem.z);
    malha.receiveShadow = true;
    malha.renderOrder = 4;               // depois dos obstáculos: o que eles cobrem não é pintado duas vezes
    return malha;
}

export function criarCena(canvas) {
    const renderizador = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderizador.shadowMap.enabled = true;
    renderizador.shadowMap.type = PCFShadowMap;
    renderizador.info.autoReset = false;       // conta todos os desenhos do quadro, não só o último
    const cena = new Scene();
    cena.fog = new Fog(NEVOA);           // as distâncias mudam a cada quadro
    cena.add(new HemisphereLight(0xd6ecff, 0x7d8f52, 2.1));
    const sol = new DirectionalLight(0xffe2ae, 4.2);
    sol.castShadow = true;
    sol.shadow.mapSize.setScalar(SOMBRA.pontos);
    Object.assign(sol.shadow.camera, {
        left: -SOMBRA.alcance, right: SOMBRA.alcance, top: SOMBRA.alcance, bottom: -SOMBRA.alcance, near: 1, far: 130,
    });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.05;
    const horizonte = criarHorizonte(NEVOA);
    cena.add(sol, sol.target, horizonte);

    const camera = new PerspectiveCamera(ANGULO, 1, 0.5, HORIZONTE);
    const lente = criarLente(renderizador, FUNDO_MACIO);
    const nitidez = criarNitidez(() => ajustarTamanho());
    let anguloBase = ANGULO;
    let abertura = 0;                    // graus somados pela velocidade

    const [cervoDesenhado, oncaDesenhada] = [criarModeloDoCervo(), criarModeloDaOnca()];
    const [spriteDoCervo, spriteDaOnca] = [criarSprite(cervoDesenhado), criarSprite(oncaDesenhada)];
    cena.add(spriteDoCervo.figura, spriteDaOnca.figura);
    [cervoDesenhado.grupo.name, oncaDesenhada.grupo.name] = ['cervo', 'onca'];
    const onca = criarPerseguicao();
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    let tempo = 0;
    let fase = 0;                        // das pernas, em radianos

    const materialChao = materialDoChao(MEIA_LARGURA, 0.45);
    const floresta = criarFloresta(renderizador);
    cena.add(floresta.grupo);
    const pedacos = new Map();
    const fabrica = criarFabricaDeObstaculos(renderizador);
    const obstaculosDesenhados = new Map();
    let pista;
    let obstaculos;
    let preparada = false;
    let enfeites = null;                 // o laguinho, a moita e a árvore da tela inicial, enquanto ela aparece

    // Troca de pista: a cena (e o WebGL) continua a mesma de uma partida para outra.
    function comecar(novaPista, novosObstaculos) {
        for (const malha of pedacos.values()) {
            cena.remove(malha);
            malha.geometry.dispose();
        }
        cena.remove(...obstaculosDesenhados.values());
        pedacos.clear();
        obstaculosDesenhados.clear();
        floresta.limpar(novaPista);
        porEnfeites(false);
        [pista, obstaculos] = [novaPista, novosObstaculos];
        abertura = 0;
        onca.esconder();
    }

    function porEnfeites(mostrar) {
        if (mostrar === Boolean(enfeites)) return;
        spriteDoCervo.mostrar(false);    // a câmera corta: a foto dele é refeita já neste quadro, e não no próximo da animação
        spriteDoCervo.mostrar(true);
        if (enfeites) {
            cena.remove(enfeites);       // as formas e os materiais são os da pista: não se apagam
            enfeites = null;
            return;
        }
        enfeites = new Group();
        const arvore = floresta.criarArvoreSolta();
        arvore.scale.setScalar(ARVORE.tamanho);
        arvore.position.copy(lugarNoChao(pista, ARVORE.s, ARVORE.lateral, 0.15));
        enfeites.add(arvore, ...ENFEITES.map(enfeite => {
            const desenhado = fabrica.criar(enfeite, pista.ponto(enfeite.s));
            desenhado.position.y = lugarNoChao(pista, enfeite.s, enfeite.lateral).y;
            return desenhado;
        }));
        cena.add(enfeites);
    }

    function atualizarNevoa(visao) {
        cena.fog.near = visao * COMECO_DA_NEVOA;
        cena.fog.far = visao;
        // Nas partidas longas a névoa passa da serra: o horizonte cresce junto.
        const escala = Math.max(1, Math.max(visao + ALEM_DA_NEVOA, visao * NO_CANTO) / SERRA);
        horizonte.scale.setScalar(escala);
        camera.far = HORIZONTE * escala;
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
        const { frente, atras } = alcanceDoChao(visao);
        const primeiro = Math.max(0, Math.floor((s - atras) / PEDACO));
        const ultimo = Math.floor((s + frente) / PEDACO);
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

    function atualizarCamera(cervo, chao, dt) {
        const atras = pista.ponto(cervo.s - CAMERA_ATRAS - RECUO_DA_ONCA * onca.presenca());
        const frente = pista.ponto(cervo.s + 12);
        const lateral = cervo.lateral * 0.8;
        camera.position.set(
            atras.x + Math.cos(atras.rumo) * lateral,
            Math.max(atras.y, chao.y) + CAMERA_ALTURA + cervo.altura * 0.25,
            atras.z + Math.sin(atras.rumo) * lateral,
        );
        camera.lookAt(
            frente.x + Math.cos(frente.rumo) * lateral * 0.7,
            frente.y + 1.5,
            frente.z + Math.sin(frente.rumo) * lateral * 0.7,
        );
        abertura = abrirAngulo(abertura, cervo.velocidade, dt);
        aplicarCamera(anguloBase + abertura);
    }

    function aplicarCamera(angulo) {
        camera.fov = angulo;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        horizonte.position.set(camera.position.x, camera.position.y - 6, camera.position.z);
    }

    // A luz acompanha o cervo aos saltos de um ponto da sombra: sem isso, a borda dela tremeria.
    const [paraOLado, paraCima] = [new Vector3(), new Vector3()];
    paraOLado.crossVectors(new Vector3(0, 1, 0), SOL).normalize();
    paraCima.crossVectors(SOL, paraOLado).normalize();
    function atualizarSol(lugar, rumo) {
        const ponto = 2 * SOMBRA.alcance / SOMBRA.pontos;
        const alvo = sol.target.position.set(lugar.x + Math.sin(rumo) * 18, lugar.y, lugar.z - Math.cos(rumo) * 18);
        for (const eixo of [paraOLado, paraCima]) {
            const valor = alvo.dot(eixo);
            alvo.addScaledVector(eixo, Math.round(valor / ponto) * ponto - valor);
        }
        sol.position.copy(alvo).add(SOL);
    }

    const naTrilha = (ponto, lateral) => new Vector3(
        ponto.x + Math.cos(ponto.rumo) * lateral, ponto.y, ponto.z + Math.sin(ponto.rumo) * lateral,
    );

    function atualizarBichos(partida, chao, dt) {
        const { cervo } = partida;
        const andando = Math.min(1, cervo.velocidade / 12) * (partida.capturado ? 0 : 1);
        const passadas = Math.min(PASSADAS.maximo, PASSADAS.minimo + cervo.velocidade * PASSADAS.porVelocidade);
        fase += dt * passadas * Math.PI * 2 * andando;
        const calmo = menosMovimento.matches;
        const desvio = Math.atan2(cervo.velocidadeLateral, Math.max(cervo.velocidade, 8));
        spriteDoCervo.atualizar(renderizador, cena, camera, {
            lugar: naTrilha(chao, cervo.lateral), rumo: -(chao.rumo + desvio), inclinacao: Math.atan(chao.inclinacao), altura: cervo.altura, tempo,
        }, agora => cervoDesenhado.posar({
            tempo: agora, fase, correndo: andando, calmo,
            voo: Math.min(1, cervo.altura * 2.5), subida: Math.max(-1, Math.min(1, cervo.velocidadeVertical / 9)),
            tonto: Math.min(1, cervo.tonto * 3),
        }));

        spriteDaOnca.mostrar(onca.visivel);
        if (onca.visivel) desenharOnca();
    }

    function desenharOnca() {
        const ponto = pista.ponto(onca.s);
        spriteDaOnca.atualizar(renderizador, cena, camera, {
            lugar: naTrilha(ponto, onca.lateral), rumo: -ponto.rumo, inclinacao: Math.atan(ponto.inclinacao), altura: onca.altura, tempo,
        }, agora => oncaDesenhada.posar({
            tempo: agora, fase: fase + 1.3, correndo: onca.corrida,
            voo: Math.min(1, onca.altura * 1.5), subida: Math.max(-1, Math.min(1, onca.subindo / 8)),
        }));
    }

    // A tela inicial: a câmera de lado, o cervo no laguinho e a onça à espreita.
    function atualizarAbertura() {
        const { s, lateral, altura, alvo, angulo } = cameraDaAbertura(camera.aspect);
        const [olho, meio] = [lugarNoChao(pista, s, lateral), lugarNoChao(pista, alvo.s, alvo.lateral)];
        camera.position.set(olho.x, olho.y + altura, olho.z);
        camera.lookAt(meio.x, meio.y + alvo.altura, meio.z);
        aplicarCamera(angulo);

        const calmo = menosMovimento.matches;
        const cenaAgora = encenar(tempo, calmo);
        const parado = { fase: 0, correndo: 0, voo: 0, subida: 0 };
        spriteDoCervo.atualizar(renderizador, cena, camera, {
            lugar: lugarNoChao(pista, CERVO.s, CERVO.lateral), rumo: CERVO.rumo, altura: 0, tempo,
        }, agora => cervoDesenhado.posar({ ...parado, tempo: agora, tonto: 0, calmo, bebendo: cenaAgora.bebendo }));
        spriteDaOnca.mostrar(true);
        spriteDaOnca.atualizar(renderizador, cena, camera, {
            lugar: lugarNoChao(pista, ONCA.s, ONCA.lateral), rumo: ONCA.rumo, altura: cenaAgora.altura, tempo,
        }, agora => oncaDesenhada.posar({ ...parado, tempo: agora, rebolado: cenaAgora.rebolado }));
    }

    function ajustarTamanho() {
        const [largura, altura] = nitidez.tamanho(canvas.clientWidth || 1, canvas.clientHeight || 1);
        renderizador.setSize(largura, altura, false);
        lente.ajustarTamanho(largura, altura);
        camera.aspect = largura / altura;
        // Tela em pé: abre o ângulo vertical para a trilha inteira caber na largura.
        const vertical = 2 * Math.atan(Math.tan(Math.PI / 7.5) / camera.aspect) * 180 / Math.PI;
        anguloBase = Math.min(ANGULO_EM_PE, Math.max(ANGULO, vertical));
    }

    // naAbertura: a tela inicial, antes de a partida andar.
    function desenhar(partida, dt, naAbertura = false) {
        const { cervo, distancia } = partida;
        const chao = pista.ponto(cervo.s);
        const visao = visaoEm(cervo.s);
        renderizador.info.reset();
        nitidez.anotar(dt);
        tempo += dt;
        atualizarNevoa(visao);
        atualizarChao(cervo.s, visao);
        floresta.atualizar(cervo.s, visao, pista, (...onde) => lugarNoChao(pista, ...onde));
        if (!menosMovimento.matches) floresta.animar(tempo);
        atualizarObstaculos(cervo.s, visao);
        porEnfeites(naAbertura);
        atualizarSol(chao, chao.rumo);
        if (naAbertura) {
            atualizarAbertura();
        } else {
            onca.atualizar(cervo, distancia, obstaculos, dt);
            atualizarCamera(cervo, chao, dt);
            atualizarBichos(partida, chao, dt);
        }
        const lateral = naAbertura ? CERVO.lateral : cervo.lateral;
        floresta.cervoVisto.copy(naTrilha(chao, lateral)).setY(chao.y + cervo.altura + 1).applyMatrix4(camera.matrixWorldInverse);
        const foco = camera.position.distanceTo(spriteDoCervo.figura.position);
        if (!preparada) {
            // Tudo o que só aparece mais tarde é desenhado uma vez aqui: a placa se prepara, e a corrida não trava.
            preparada = true;
            const amostras = fabrica.criarAmostras(chao);
            cena.add(...amostras);
            if (!naAbertura) {
                spriteDaOnca.mostrar(true);
                Object.assign(onca, { s: cervo.s, lateral: cervo.lateral });
                desenharOnca();
            }
            lente.desenhar(cena, camera, foco);
            if (!naAbertura) spriteDaOnca.mostrar(onca.visivel);
            cena.remove(...amostras);
        }
        lente.desenhar(cena, camera, foco);
        pista.descartarAntesDe(cervo.s - alcanceDoChao(visao).atras - PEDACO);
        obstaculos.descartarAntesDe(cervo.s - Math.max(ATRAS_OBSTACULOS, rastroDaOnca(cervo.s)));
    }

    return { ajustarTamanho, comecar, desenhar, renderizador };
}
