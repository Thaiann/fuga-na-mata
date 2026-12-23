// O desenho dos obstáculos em pixel art, no traço do cervo e da onça. O tamanho que bate está em js/obstaculos.js,
// e o desenho o acompanha: o galho e a moita são fotos de modelos 3D, o laguinho é pintado no chão.

import {
    Color, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, PlaneGeometry,
} from '../bibliotecas/three/three.module.js';
import { criarCoelhos, criarCorujas } from './bichinhos.js';
import { criarCopa, criarMiolo, materialDePlanta } from './bosque.js';
import { folhaDaFigura, fotografarEmPixel, materialDeFigura, materialDeSombra } from './hd2d.js';
import { criarTubo } from './modelagem.js';
import { MEIA_LARGURA } from './pista.js';
import { criarRuido, criarSorteio, texturaDeCasca, texturaDeFolhas, texturaDeLaguinho } from './texturas.js';

const ACIMA_DO_CHAO = 0.1;               // a água não some dentro do chão
const PONTOS_POR_METRO = 32;             // como no cervo
const GALHO = { metade: 5, alto: 0.7 };
const MOITA = { alto: 2.4, metades: [0.85, 1, 1.15] };        // uma foto por largura, para os pontos não esticarem
const LAGUINHO = { largura: 3.6, comprimento: 3.1, margem: 1.18 };
const COELHO = 1.25;                                          // maior que o modelo, para ser visto a tempo
const PULINHO = { comprimento: 2, altura: 0.18 };             // baixo: o coelho desenhado fica perto da altura que bate

const CORUJA = { tamanho: 1.4, metade: 1.8, porSegundo: 14, balanco: 0.05 };      // maior que a real, como o coelho; metros da ponta da asa ao meio; fotos por segundo

// Tronco caído de um lado ao outro da trilha, com tocos, folhas e cogumelos.
function fotografarGalho(renderizador, semente, mapaDaCasca, mapaDasFolhas) {
    const sortear = criarSorteio(semente);
    const ruido = criarRuido(semente, 5, 3);
    const raio = GALHO.alto / 2;
    const casca = new MeshLambertMaterial({ map: mapaDaCasca });
    casca.color.setRGB(1.75, 1.4, 1.15);                      // mais claro que a terra da trilha
    const tronco = new CylinderGeometry(raio, raio, GALHO.metade * 2 + 0.3, 20, 60).rotateZ(Math.PI / 2);
    const { position, uv } = tronco.attributes;
    for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        const grosso = 0.86 + ruido(x * 0.12, Math.atan2(z, y) / (Math.PI * 2)) * 0.24;
        position.setXYZ(i, x, y * grosso + raio, z * grosso);
        uv.setXY(i, uv.getX(i), uv.getY(i) * 4);
    }
    tronco.computeVertexNormals();
    const modelo = new Group();
    modelo.add(new Mesh(tronco, casca));

    const folhas = materialDePlanta(mapaDasFolhas);
    for (const inicio of [-4.1, -1.7, 1.2, 3.5]) {
        const x = inicio + sortear(-0.5, 0.5);
        const lado = sortear() < 0.5 ? -1 : 1;
        modelo.add(criarTubo([[x, raio, 0.1], [x + lado * 0.25, raio + 0.12, 0.35], [x + lado * 0.6, raio + 0.26, 0.42]], 0.12, 0.05, casca, 8));
        const bolas = [[x + lado * 0.7, raio + 0.2, 0.42, 0.24], [x + lado * 1, raio + 0.08, 0.4, 0.2]];
        modelo.add(new Mesh(criarMiolo(bolas), new MeshLambertMaterial({ color: 0x1d5a2c })));
        modelo.add(new Mesh(criarCopa(bolas, 34, 0.15, [0x24692f, 0xaee058], semente + inicio), folhas));
    }
    const [chapeu, pe] = [new MeshLambertMaterial({ color: 0xe23b2e }), new MeshLambertMaterial({ color: 0xfff1d8 })];
    for (const inicio of [-2.9, 0, 2.6]) for (const passo of [0, 0.22]) {
        const x = inicio + sortear(-0.3, 0.3) + passo;
        const alto = 0.14 + passo * 0.3;
        const haste = new Mesh(new CylinderGeometry(0.035, 0.045, alto, 6), pe);
        haste.position.set(x, 0.1 + alto / 2, raio + 0.1);
        const topo = new Mesh(new IcosahedronGeometry(0.11, 2).scale(1, 0.65, 1), chapeu);
        topo.position.set(x, 0.12 + alto, raio + 0.1);
        modelo.add(haste, topo);
    }
    const medidas = { largura: GALHO.metade * 2 + 0.7, altura: 1.3, salto: 0.12, dentro: 0.45 };
    const figura = { folha: folhaDaFigura(medidas), map: fotografarEmPixel(renderizador, modelo, medidas) };
    limpar(modelo);
    return figura;
}

// Moita alta e fechada, com frutinhas vermelhas: as do mato são baixas e não têm frutas.
function fotografarMoita(renderizador, semente, metade, mapaDasFolhas) {
    const sortear = criarSorteio(semente);
    const bolas = [
        [-0.45, 0.5, 0, 0.55], [0.45, 0.45, 0, 0.55], [0, 0.55, 0.25, 0.6],
        [-0.3, 1.1, 0, 0.55], [0.32, 1.05, 0.05, 0.52], [sortear(-0.12, 0.12), 1.6, 0, 0.5],
    ];
    const copa = criarCopa(bolas, 85, 0.2, [0x1c6a34, 0xa2ea5e], semente);
    const planta = new Group();
    planta.add(new Mesh(criarMiolo(bolas), new MeshLambertMaterial({ color: 0x1c6a34 })), new Mesh(copa, materialDePlanta(mapaDasFolhas)));
    const [fruta, vermelho] = [new IcosahedronGeometry(0.065, 2), new MeshLambertMaterial({ color: 0xf0281e })];
    for (const [x, y, z, raio] of bolas) for (let i = 0; i < 4; i++) {
        const [giro, sobe] = [(i - 1.5) * 0.55 + sortear(-0.2, 0.2), sortear(-0.35, 0.75)];
        const longe = raio + 0.16;
        const malha = new Mesh(fruta, vermelho);
        malha.position.set(x + Math.sin(giro) * Math.cos(sobe) * longe, y + Math.sin(sobe) * longe, z + Math.cos(giro) * Math.cos(sobe) * longe);
        planta.add(malha);
    }
    // Ajustada à caixa que bate, com o pé um pouco enterrado.
    copa.computeBoundingBox();
    const { min, max } = copa.boundingBox;
    const enterrada = 0.3;
    const altura = (MOITA.alto + 0.1 + enterrada) / (max.y - min.y);
    planta.scale.set((metade * 2 + 0.15) / (max.x - min.x), altura, metade * 1.6 / (max.z - min.z));
    planta.position.set(-(min.x + max.x) / 2 * planta.scale.x, -enterrada - min.y * altura, 0);
    const modelo = new Group();
    modelo.add(planta);
    const medidas = { largura: metade * 2 + 0.4, altura: MOITA.alto + 0.6, base: 0.3, salto: 0.3, dentro: 0.55 };
    const figura = { metade, folha: folhaDaFigura(medidas), map: fotografarEmPixel(renderizador, modelo, medidas) };
    limpar(modelo);
    return figura;
}

function limpar(modelo) {
    modelo.traverse(({ geometry, material }) => {
        geometry?.dispose();
        material?.dispose();
    });
}

// Folhas e materiais são compartilhados; cada obstáculo só tem as próprias malhas.
// luz: a cor que multiplica as figuras, e que muda ao longo do dia; o laguinho recebe a luz da cena, como o chão.
export function criarFabricaDeObstaculos(renderizador, luz = new Color(1, 1, 1)) {
    const [casca, folhagem] = [texturaDeCasca(), texturaDeFolhas()];
    const moitas = MOITA.metades.flatMap(metade => [611, 612].map(semente => {
        const { map, ...resto } = fotografarMoita(renderizador, semente, metade, folhagem);
        return { ...resto, material: materialDeFigura(map) };
    }));
    const galhos = [621, 622].map(semente => {
        const { folha, map } = fotografarGalho(renderizador, semente, casca, folhagem);
        return { folha, material: materialDeFigura(map, { presa: true }) };      // atravessa a trilha: não vira para a câmera
    });
    const pocas = [631, 632, 633].map(semente => new MeshLambertMaterial({
        map: texturaDeLaguinho(semente, ...[LAGUINHO.largura, LAGUINHO.comprimento].map(lado => Math.round(lado * LAGUINHO.margem * PONTOS_POR_METRO)), LAGUINHO.margem),
        alphaTest: 0.5, emissive: 0x0b2f52,
    }));
    const chao = new PlaneGeometry(2 * LAGUINHO.margem, 2 * LAGUINHO.margem).rotateX(-Math.PI / 2);
    const { folha: folhaDoCoelho, coelhos } = criarCoelhos(renderizador);
    const materiaisDoCoelho = coelhos.map(({ sentado, quadros }) => ({
        sentado: materialDeFigura(sentado), quadros: quadros.map(quadro => materialDeFigura(quadro)),
    }));

    const { folha: folhaDaCoruja, quadros: fotosDaCoruja } = criarCorujas(renderizador);
    const batidaDaCoruja = fotosDaCoruja.map(foto => materialDeFigura(foto));
    const figuras = [...moitas, ...galhos].map(({ material }) => material);
    for (const { sentado, quadros } of materiaisDoCoelho) figuras.push(sentado, ...quadros);
    for (const material of [...figuras, ...batidaDaCoruja]) material.color = luz;

    const invisivel = materialDeSombra();
    const [bola, tronco] = [new IcosahedronGeometry(1, 1), new CylinderGeometry(1, 1, 2, 8).rotateZ(Math.PI / 2)];

    const por = (grupo, geometria, material, [x, y, z] = [1, 1, 1], altura = 0) => {
        const malha = new Mesh(geometria, material);
        malha.scale.set(x, y, z);
        malha.position.y = altura;
        grupo.add(malha);
        return malha;
    };
    const porSombra = (...peca) => {
        const malha = por(...peca);
        malha.castShadow = true;
        return malha;
    };
    const espelho = id => id % 4 < 2 ? 1 : -1;

    const montar = {
        galho(grupo, { id, meiaLargura, altura }) {
            const { folha, material } = galhos[id % galhos.length];
            por(grupo, folha, material, [meiaLargura / GALHO.metade * espelho(id), altura / GALHO.alto, 1]);
            porSombra(grupo, tronco, invisivel, [meiaLargura, altura / 2, altura / 2], altura / 2);
        },
        laguinho(grupo, { id, meiaLargura, meioComprimento }) {
            por(grupo, chao, pocas[id % pocas.length], [meiaLargura, 1, meioComprimento], ACIMA_DO_CHAO).receiveShadow = true;
        },
        moita(grupo, { id, meiaLargura, meioComprimento, altura }) {
            const perto = moitas.reduce((a, b) => Math.abs(b.metade - meiaLargura) < Math.abs(a.metade - meiaLargura) ? b : a);
            const { metade, folha, material } = moitas[moitas.indexOf(perto) + id % 2];
            por(grupo, folha, material, [meiaLargura / metade * espelho(id), altura / MOITA.alto, 1]);
            porSombra(grupo, bola, invisivel, [meiaLargura * 0.9, altura * 0.55, meioComprimento * 0.9], altura * 0.4);
        },
        bicho(grupo, { id, sentido }, { rumo }) {
            grupo.userData.coelho = por(grupo, folhaDoCoelho, materiaisDoCoelho[id % 2].sentado, [sentido * COELHO, COELHO, 1]);
            porSombra(grupo, bola, invisivel, [0.75, 0.3, 0.27], 0.42).rotation.y = -rumo;
        },
        coruja(grupo, { base }, { rumo }) {
            grupo.userData.coruja = por(grupo, folhaDaCoruja, batidaDaCoruja[0], [CORUJA.tamanho, CORUJA.tamanho, 1], base);
            porSombra(grupo, bola, invisivel, [CORUJA.metade, 0.3, 0.45], base + 1).rotation.y = -rumo;
        },
    };

    // Põe o desenho no lugar do obstáculo; o bicho muda de lugar a cada quadro e vai aos saltinhos.
    // A coruja bate em toda a largura da trilha: o desenho fica na frente do cervo até passar por ele.
    function posicionar(grupo, { id, s, tipo, lateral, sentido, correndo }, ponto, { cervo, tempo = 0, calmo = false } = {}) {
        let altura = 0;
        if (correndo) {
            const andado = lateral * sentido / PULINHO.comprimento;
            const salto = andado - Math.floor(andado);
            const { quadros } = materiaisDoCoelho[id % 2];
            altura = Math.sin(salto * Math.PI) * PULINHO.altura;
            grupo.userData.coelho.material = quadros[Math.floor(salto * quadros.length)];
        }
        if (tipo === 'coruja') {
            const limite = MEIA_LARGURA - CORUJA.metade;
            if (cervo && cervo.s <= s) grupo.userData.lateral = Math.max(-limite, Math.min(limite, cervo.lateral));
            lateral = grupo.userData.lateral ?? 0;
            altura = calmo ? 0 : Math.sin(tempo * 5 + id) * CORUJA.balanco;
            grupo.userData.coruja.material = batidaDaCoruja[Math.floor(tempo * CORUJA.porSegundo + id) % batidaDaCoruja.length];
        }
        grupo.position.set(
            ponto.x + Math.cos(ponto.rumo) * lateral,
            ponto.y + altura,
            ponto.z + Math.sin(ponto.rumo) * lateral,
        );
    }

    function criar(obstaculo, ponto, agora) {
        const grupo = new Group();
        grupo.name = 'obstaculo';
        // Só o que fica preso ao chão acompanha a trilha; as outras figuras viram para a câmera.
        if (obstaculo.tipo === 'galho' || obstaculo.tipo === 'laguinho') {
            grupo.rotation.order = 'YXZ';
            grupo.rotation.set(Math.atan(ponto.inclinacao), -ponto.rumo, 0);
        }
        montar[obstaculo.tipo](grupo, obstaculo, ponto);
        posicionar(grupo, obstaculo, ponto, agora);
        return grupo;
    }

    // Um de cada, para desenhar na abertura: a placa prepara tudo ali, e não no meio da corrida.
    function criarAmostras(ponto) {
        const medidas = { lateral: 0, meiaLargura: 1, meioComprimento: 1, altura: 1, base: 1, sentido: 1 };
        const tipos = ['galho', 'moita', 'bicho', 'coruja', ...pocas.map(() => 'laguinho')];
        const amostras = tipos.map((tipo, id) => criar({ ...medidas, id, tipo }, ponto));
        for (const amostra of amostras) amostra.traverse(parte => { parte.frustumCulled = false; });
        return amostras;
    }

    return { criar, criarAmostras, posicionar };
}
