// Desenho em 3D, no estilo HD-2D: horizonte, luz, trilha, chão, obstáculos, câmera e bichos.
// Lê a partida, nunca muda as regras dela.

import {
    BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera,
    Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from '../bibliotecas/three/three.module.js';
import {
    ARVORE, assustar, ATRAS_DA_ONCA, cameraDaAbertura, CERVO, encenar, ENFEITES, fimDoSusto, LAGUINHO, ONCA,
} from './abertura.js';
import { criarHorizonte, materialDoChao } from './bosque.js';
import { criarModeloDoCervo } from './cervo.js';
import { ceuAos } from './ceu.js';
import { criarLente, criarSprite } from './hd2d.js';
import { criarFloresta } from './floresta.js';
import { criarNitidez } from './nitidez.js';
import { criarFabricaDeObstaculos } from './obstaculos-desenhados.js';
import { criarModeloDaOnca } from './onca.js';
import { criarPerseguicao, rastroDaOnca } from './perseguicao.js';
import { MEIA_LARGURA, PASSO, RUMO_MAXIMO } from './pista.js';
import { criarRespingo } from './respingo.js';
import { VELOCIDADE_INICIAL, visaoEm } from './ritmo.js';

// O terreno vai bem além da névoa, também para trás: com a trilha virada e o ângulo aberto,
// a borda dele fica mais perto da câmera. A névoa próxima faz os obstáculos surgirem ~3,4 s antes
// no começo e ~1,6 s em 1min30; depois ela se afasta, para nunca ser menos de 1,1 s (js/ritmo.js).
// A névoa é medida para a frente da câmera: no canto de uma tela larga, ela só fecha bem mais longe (NO_CANTO vezes).
const NO_CANTO = 2;                      // ângulo aberto até 120 graus na horizontal; numa tela 21:9 ele chega a ~107
const ALEM_DA_NEVOA = 200;               // a serra fica sempre isto a mais que a névoa
const COMECO_DA_NEVOA = 0.43;            // parte da distância em que ela começa
const RAPIDEZ_AO_ABAIXAR = 25;           // por segundo: quase todo abaixado em ~0,1 s
const FOLGA_OBSTACULOS = 40;             // surgem já escondidos pela névoa
const ATRAS_OBSTACULOS = 18;             // logo atrás da câmera
const PASSOS_POR_PEDACO = 32;
const PEDACO = PASSOS_POR_PEDACO * PASSO;
const PASSOS_POR_FAIXA = 4;              // faixas claras e escuras, como no Top Gear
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
const ACOMPANHA = 0.5;                   // no susto, parte do que o cervo corre que a câmera de lado anda também
const FOCO_MINIMO = 6;                   // metros: quando a câmera passa por cima da onça, a lente a larga
const FUNDO_MACIO = 0.15;                // pouco desfoque longe: os obstáculos precisam aparecer

const SOL = new Vector3(-26, 38, 10);    // de onde vem a luz, em relação ao cervo: não muda ao longo do dia, para a sombra não tremer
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
    const naTela = (cor, [r, g, b]) => cor.setRGB(r, g, b, SRGBColorSpace);
    cena.fog = new Fog(naTela(new Color(), ceuAos(0).nevoa));      // as distâncias e a cor mudam a cada quadro
    const [ambiente, sol] = [new HemisphereLight(), new DirectionalLight()];      // as cores e a força vêm de js/ceu.js
    const [luzDaMata, luzDoDestaque] = [new Color(), new Color()];
    sol.castShadow = true;
    sol.shadow.mapSize.setScalar(SOMBRA.pontos);
    Object.assign(sol.shadow.camera, {
        left: -SOMBRA.alcance, right: SOMBRA.alcance, top: SOMBRA.alcance, bottom: -SOMBRA.alcance, near: 1, far: 130,
    });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.05;
    const { grupo: horizonte, pintar: pintarHorizonte } = criarHorizonte(cena.fog.color);
    cena.add(ambiente, sol, sol.target, horizonte);

    const camera = new PerspectiveCamera(ANGULO, 1, 0.5, HORIZONTE);
    const lente = criarLente(renderizador, FUNDO_MACIO);
    const nitidez = criarNitidez(() => ajustarTamanho());
    let anguloBase = ANGULO;
    let abertura = 0;                    // graus somados pela velocidade

    const [cervoDesenhado, oncaDesenhada] = [criarModeloDoCervo(), criarModeloDaOnca()];
    const [spriteDoCervo, spriteDaOnca] = [cervoDesenhado, oncaDesenhada].map(modelo => criarSprite(modelo, luzDoDestaque));
    cena.add(spriteDoCervo.figura, spriteDaOnca.figura);
    [cervoDesenhado.grupo.name, oncaDesenhada.grupo.name] = ['cervo', 'onca'];
    const onca = criarPerseguicao();
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    let tempo = 0;
    let fase = 0;                        // das pernas, em radianos
    let agachado = 0;                    // de 0 a 1: o cervo se abaixa em alguns quadros, sem tranco

    const materialChao = materialDoChao(MEIA_LARGURA, 0.45);
    const floresta = criarFloresta(renderizador, luzDaMata);
    cena.add(floresta.grupo);
    const pedacos = new Map();
    const fabrica = criarFabricaDeObstaculos(renderizador, luzDoDestaque);
    const obstaculosDesenhados = new Map();
    let pista;
    let obstaculos;
    let preparada = false;
    let enfeites = null;                 // o laguinho, a moita e a árvore da tela inicial, enquanto a cena dela dura
    const respingo = criarRespingo();
    let espreita = encenar(0);           // a pose da tela inicial: o susto parte dela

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
        agachado = 0;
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
        respingo.malha.position.copy(lugarNoChao(pista, LAGUINHO.s, LAGUINHO.lateral));
        enfeites.add(respingo.malha);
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

    function atualizarLuz(tempoDaPartida) {
        const agora = ceuAos(tempoDaPartida);
        naTela(cena.fog.color, agora.nevoa);
        naTela(sol.color, agora.sol);
        sol.intensity = agora.forcaDoSol;
        naTela(ambiente.color, agora.ambiente[0]);
        naTela(ambiente.groundColor, agora.ambiente[1]);
        ambiente.intensity = agora.forcaDoAmbiente;
        luzDaMata.fromArray(agora.mata);
        luzDoDestaque.fromArray(agora.destaque);
        pintarHorizonte(agora, cena.fog.color);
    }

    function atualizarObstaculos(cervo, visao) {
        const { s } = cervo;
        const agora = { cervo, tempo, calmo: menosMovimento.matches };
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
                if (obstaculo.correndo || obstaculo.tipo === 'coruja') fabrica.posicionar(desenhado, obstaculo, pista.ponto(obstaculo.s), agora);
                continue;
            }
            const grupo = fabrica.criar(obstaculo, pista.ponto(obstaculo.s), agora);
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

    // As vistas: de onde a câmera olha, para onde e com que ângulo.
    function vistaDaCorrida(cervo, chao, dt) {
        const atras = pista.ponto(cervo.s - CAMERA_ATRAS - RECUO_DA_ONCA * onca.presenca());
        const frente = pista.ponto(cervo.s + 12);
        const lateral = cervo.lateral * 0.8;
        abertura = abrirAngulo(abertura, cervo.velocidade, dt);
        const olho = new Vector3(
            atras.x + Math.cos(atras.rumo) * lateral,
            Math.max(atras.y, chao.y) + CAMERA_ALTURA + cervo.altura * 0.25,
            atras.z + Math.sin(atras.rumo) * lateral,
        );
        const alvo = new Vector3(
            frente.x + Math.cos(frente.rumo) * lateral * 0.7,
            frente.y + 1.5,
            frente.z + Math.sin(frente.rumo) * lateral * 0.7,
        );
        return { olho, alvo, angulo: anguloBase + abertura };
    }

    // andou: metros para a frente, a acompanhar o cervo que dispara.
    function vistaDeLado(andou = 0) {
        const { s, lateral, altura, alvo, angulo } = cameraDaAbertura(camera.aspect);
        const [olho, meio] = [lugarNoChao(pista, s + andou, lateral), lugarNoChao(pista, alvo.s + andou, alvo.lateral)];
        return { olho: new Vector3(olho.x, olho.y + altura, olho.z), alvo: new Vector3(meio.x, meio.y + alvo.altura, meio.z), angulo };
    }

    // Atrás da onça, olhando para o meio do caminho entre ela e o cervo.
    function vistaDeTras(s) {
        const olho = lugarNoChao(pista, ATRAS_DA_ONCA.s, ATRAS_DA_ONCA.lateral);
        const meio = lugarNoChao(pista, (LAGUINHO.s + s) / 2, LAGUINHO.lateral / 2);
        return {
            olho: new Vector3(olho.x, olho.y + ATRAS_DA_ONCA.altura, olho.z), alvo: new Vector3(meio.x, meio.y + 1.2, meio.z), angulo: anguloBase,
        };
    }

    const misturar = (a, b, quanto) => ({
        olho: a.olho.lerp(b.olho, quanto), alvo: a.alvo.lerp(b.alvo, quanto), angulo: a.angulo + (b.angulo - a.angulo) * quanto,
    });

    function aplicarVista({ olho, alvo, angulo }) {
        camera.position.copy(olho);
        camera.lookAt(alvo);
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

    // papel: no susto, o que a cena soma ao cervo da partida.
    function atualizarCervo(partida, chao, dt, papel) {
        const { cervo } = partida;
        const andando = Math.min(1, cervo.velocidade / 12) * (partida.capturado ? 0 : 1);
        const passadas = Math.min(PASSADAS.maximo, PASSADAS.minimo + cervo.velocidade * PASSADAS.porVelocidade);
        fase += dt * passadas * Math.PI * 2 * andando;
        agachado += (Number(cervo.abaixado) - agachado) * (1 - Math.exp(-RAPIDEZ_AO_ABAIXAR * dt));
        const calmo = menosMovimento.matches;
        const desvio = Math.atan2(cervo.velocidadeLateral, Math.max(cervo.velocidade, 8));
        const altura = Math.max(cervo.altura, papel?.altura ?? 0);
        const subida = papel && altura > cervo.altura ? papel.subida : cervo.velocidadeVertical / 9;
        spriteDoCervo.atualizar(renderizador, cena, camera, {
            lugar: naTrilha(chao, cervo.lateral + (papel?.lateral ?? 0)), rumo: (papel?.rumo ?? 0) - chao.rumo - desvio,
            inclinacao: Math.atan(chao.inclinacao), altura, tempo,
        }, agora => cervoDesenhado.posar({
            tempo: agora, fase, correndo: andando, calmo,
            voo: Math.min(1, altura * 2.5), subida: Math.max(-1, Math.min(1, subida)),
            tonto: Math.min(1, cervo.tonto * 3), bebendo: papel?.bebendo, susto: papel?.susto, abaixado: agachado,
        }));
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
        aplicarVista(vistaDeLado());
        const calmo = menosMovimento.matches;
        espreita = encenar(tempo, calmo);
        const parado = { fase: 0, correndo: 0, voo: 0, subida: 0 };
        spriteDoCervo.atualizar(renderizador, cena, camera, {
            lugar: lugarNoChao(pista, CERVO.s, CERVO.lateral), rumo: CERVO.rumo, altura: 0, tempo,
        }, agora => cervoDesenhado.posar({ ...parado, tempo: agora, tonto: 0, calmo, bebendo: espreita.bebendo }));
        encenarOnca({ ...ONCA, ...espreita, subida: 0 });
    }

    function encenarOnca({ s, lateral, rumo, altura, ...pose }) {
        spriteDaOnca.mostrar(true);
        spriteDaOnca.atualizar(renderizador, cena, camera, { lugar: lugarNoChao(pista, s, lateral), rumo, altura, tempo },
            agora => oncaDesenhada.posar({ ...pose, tempo: agora, fase: 0, correndo: 0, voo: Math.max(0, Math.min(1, altura * 1.5)) }));
    }

    // Do clique em "Jogar" até a câmera chegar atrás do cervo.
    function atualizarSusto(partida, chao, dt, susto) {
        const papeis = assustar(susto, espreita, partida.cervo.s - CERVO.s);
        const deLado = vistaDeLado((partida.cervo.s - CERVO.s) * ACOMPANHA);
        const deTras = misturar(deLado, vistaDeTras(partida.cervo.s), papeis.paraTras);
        aplicarVista(misturar(deTras, vistaDaCorrida(partida.cervo, chao, dt), papeis.alcance));
        atualizarCervo(partida, chao, dt, papeis.cervo);
        encenarOnca({ ...papeis.onca, rebolado: menosMovimento.matches ? 0 : papeis.onca.rebolado });
        return papeis.cervo;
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

    // susto: segundos desde o "Jogar"; 0 na tela inicial, e null na corrida sem a cena da abertura.
    function desenhar(partida, dt, susto = null) {
        const { cervo, distancia, tempo: corridos = 0 } = partida;
        const naCena = susto !== null && susto < fimDoSusto(menosMovimento.matches);
        const chao = pista.ponto(cervo.s);
        const visao = visaoEm(cervo.s);
        renderizador.info.reset();
        nitidez.anotar(dt);
        tempo += dt;
        atualizarNevoa(visao);
        atualizarLuz(corridos);
        atualizarChao(cervo.s, visao);
        floresta.atualizar(cervo.s, visao, pista, (...onde) => lugarNoChao(pista, ...onde));
        if (!menosMovimento.matches) floresta.animar(tempo);
        atualizarObstaculos(cervo, visao);
        porEnfeites(naCena);
        atualizarSol(chao, chao.rumo);
        let papel = null;
        if (naCena && susto > 0) {
            papel = atualizarSusto(partida, chao, dt, susto);
        } else if (naCena) {
            atualizarAbertura();
            papel = CERVO;
        } else {
            onca.atualizar(cervo, distancia, obstaculos, dt);
            aplicarVista(vistaDaCorrida(cervo, chao, dt));
            atualizarCervo(partida, chao, dt);
            spriteDaOnca.mostrar(onca.visivel);
            if (onca.visivel) desenharOnca();
        }
        if (naCena) respingo.atualizar(susto, camera);
        floresta.cervoVisto.copy(naTrilha(chao, cervo.lateral + (papel?.lateral ?? 0))).setY(chao.y + cervo.altura + 1).applyMatrix4(camera.matrixWorldInverse);
        const longe = ({ figura }) => camera.position.distanceTo(figura.position);
        // No susto, a lente segue o bicho mais próximo: a onça na água não pode ficar borrada.
        const foco = susto > 0 && naCena ? Math.min(longe(spriteDoCervo), Math.max(FOCO_MINIMO, longe(spriteDaOnca))) : longe(spriteDoCervo);
        if (!preparada) {
            // Tudo o que só aparece mais tarde é desenhado uma vez aqui: a placa se prepara, e a corrida não trava.
            preparada = true;
            const amostras = fabrica.criarAmostras(chao);
            cena.add(...amostras);
            if (!naCena) {
                spriteDaOnca.mostrar(true);
                Object.assign(onca, { s: cervo.s, lateral: cervo.lateral });
                desenharOnca();
            }
            lente.desenhar(cena, camera, foco);
            if (!naCena) spriteDaOnca.mostrar(onca.visivel);
            cena.remove(...amostras);
        }
        lente.desenhar(cena, camera, foco);
        pista.descartarAntesDe(cervo.s - alcanceDoChao(visao).atras - PEDACO);
        obstaculos.descartarAntesDe(cervo.s - Math.max(ATRAS_OBSTACULOS, rastroDaOnca(cervo.s)));
    }

    return { ajustarTamanho, camera, comecar, desenhar, nitidez, renderizador };
}
