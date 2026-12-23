// Cenário do estilo HD-2D: um trecho de floresta que se repete (LONGO metros), feito em código.
// Tudo é montado uma vez; na corrida só os trechos inteiros andam, o que custa pouco.

import {
    AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, HalfFloatType, IcosahedronGeometry,
    InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
    OrthographicCamera, PlaneGeometry, Quaternion, RepeatWrapping, Scene, Vector3, WebGLRenderTarget,
} from '../bibliotecas/three/three.module.js';
import { suave } from './modelagem.js';
import {
    criarRuido, criarSorteio, texturaDeCapim, texturaDeCasca, texturaDeCeu, texturaDeFacho, texturaDeFlor,
    texturaDeFolhas, texturaDeGrama, texturaDePedra, texturaDeRuido, texturaDeTerra,
} from './texturas.js';

export const LONGO = 96;                 // metros de cada trecho
const TRECHOS = 4;                       // um atrás da câmera e três à frente
const COM_DETALHE = 2;                   // os primeiros têm sombra, capim e árvores inteiras; depois, a névoa esconde a falta
const MEIA_TRILHA = 3.6;
const LADO_DA_TEXTURA = 8;               // metros; LONGO é múltiplo, para não haver emenda
const LARGO = 110;                       // do centro até onde vai o chão
// Do mais perto para o mais longe: o que já está coberto não é pintado de novo.
const ORDEM = { solido: 1, folha: 2, capim: 3, chao: 4, serra: 5, ceu: 6 };

// z vai de 0 a -LONGO dentro do trecho, e tudo que depende dele dá a volta completa.
const volta = (z, vezes = 1) => Math.sin(z / LONGO * Math.PI * 2 * vezes);
export const centroDaTrilha = z => volta(z) * 3.2 + volta(z, 2) * 0.9;

const relevo = criarRuido(5, 3, 3);
export function alturaDoChao(x, z) {
    const lado = Math.abs(x - centroDaTrilha(z));
    const morro = suave(6, 45, lado) * 9 * (0.55 + 0.45 * volta(z + Math.sign(x) * 20));
    const ondas = (relevo(x / LONGO, z / LONGO) - 0.5) * 2.2 * suave(MEIA_TRILHA, 10, lado);
    return morro + ondas - 0.12 * suave(MEIA_TRILHA, MEIA_TRILHA - 1.2, lado);
}

function geometriaDe({ posicoes, normais, uvs, cores, indices, extra }) {
    const geometria = new BufferGeometry();
    const por = (nome, lista, n) => lista && geometria.setAttribute(nome, new BufferAttribute(new Float32Array(lista), n));
    por('position', posicoes, 3);
    por('normal', normais, 3);
    por('uv', uvs, 2);
    por('color', cores, 3);
    por('trilha', extra, 1);
    geometria.setIndex(indices);
    if (!normais) geometria.computeVertexNormals();
    return geometria;
}

function criarChao() {
    const colunas = [];
    for (let x = -LARGO; x <= LARGO; x += Math.abs(x + 0.01) < 14 ? 0.5 : Math.abs(x) < 40 ? 2 : 7) colunas.push(x);
    const linhas = LONGO / 1.5;
    const dados = { posicoes: [], normais: [], uvs: [], extra: [], indices: [] };
    for (let j = 0; j <= linhas; j++) for (const [i, x] of colunas.entries()) {
        const z = -j * 1.5;
        dados.posicoes.push(x, alturaDoChao(x, z), z);
        const d = 0.4;
        const normal = new Vector3(
            alturaDoChao(x - d, z) - alturaDoChao(x + d, z), 2 * d, alturaDoChao(x, z - d) - alturaDoChao(x, z + d),
        ).normalize();
        dados.normais.push(...normal);
        dados.uvs.push(x / LADO_DA_TEXTURA, z / LADO_DA_TEXTURA);
        dados.extra.push(Math.abs(x - centroDaTrilha(z)));
        if (!i || !j) continue;
        const b = j * colunas.length + i;
        const a = b - colunas.length;
        dados.indices.push(a - 1, a, b, a - 1, b, b - 1);
    }
    const chao = new Mesh(geometriaDe(dados), materialDoChao(MEIA_TRILHA, 1));
    chao.receiveShadow = true;
    return chao;
}

// Grama e trilha de terra numa peça só. O atributo trilha diz a distância até o centro; faixa (0 a 1)
// escurece um pouco, para dar a sensação de velocidade. recorte: o quanto a beira é irregular.
export function materialDoChao(meiaTrilha, recorte) {
    const material = new MeshLambertMaterial({ map: texturaDeGrama() });
    material.onBeforeCompile = shader => {
        shader.uniforms.terra = { value: texturaDeTerra() };
        shader.uniforms.ruido = { value: texturaDeRuido() };
        shader.vertexShader = `attribute float trilha; attribute float faixa; varying float vTrilha; varying float vFaixa;\n${shader.vertexShader}`
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrilha = trilha; vFaixa = faixa;');
        shader.fragmentShader = `uniform sampler2D terra; uniform sampler2D ruido; varying float vTrilha; varying float vFaixa;\n${shader.fragmentShader}`
            .replace('#include <map_fragment>', `
                vec3 grama = texture2D(map, vMapUv).rgb;
                float amplo = texture2D(ruido, vMapUv * 0.25).r;
                grama *= mix(vec3(0.72, 0.74, 0.8), vec3(1.3, 1.08, 0.95), amplo);       // manchas grandes de luz e cor
                vec3 barro = texture2D(terra, vMapUv).rgb * (0.86 + 0.24 * amplo);
                float beira = ${meiaTrilha.toFixed(2)} - vTrilha + ((texture2D(ruido, vMapUv).r - 0.5) * 2.0
                    + (texture2D(ruido, vMapUv * 4.0).r - 0.5) * 0.7) * ${recorte.toFixed(2)};
                float caminho = smoothstep(-0.12, 0.16, beira);
                barro *= mix(0.5, 1.0, smoothstep(0.0, 0.7, beira));                       // a grama faz sombra na beira
                diffuseColor.rgb *= mix(grama, barro, caminho) * (1.0 - 0.16 * vFaixa);`);
    };
    return material;
}

// Folhagem: muitos ramos planos em volta de bolas. A luz usa a direção da bola, e a copa parece fofa.
function materialDePlanta(map, alphaTest = 0.45) {
    const material = new MeshLambertMaterial({ map, alphaTest, vertexColors: true, side: DoubleSide });
    material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
            'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    return material;
}

function porPlano(dados, centro, eixoX, eixoY, normal, cores) {
    const base = dados.posicoes.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => {
        dados.posicoes.push(
            centro.x + eixoX.x * u + eixoY.x * v,
            centro.y + eixoX.y * u + eixoY.y * v,
            centro.z + eixoX.z * u + eixoY.z * v,
        );
        dados.normais.push(normal.x, normal.y, normal.z);
        dados.uvs.push((u + 1) / 2, (v + 1) / 2);
        dados.cores.push(...cores[i < 2 ? 0 : 1]);
    });
    dados.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

const BOLAS_DA_MOITA = [[0, 0.45, 0, 0.75], [0.75, 0.3, 0.2, 0.55], [-0.7, 0.32, -0.1, 0.6]];

const vazio = () => ({ posicoes: [], normais: [], uvs: [], cores: [], indices: [] });

function criarCopa(bolas, ramos, tamanho, [escura, clara], semente) {
    const sortear = criarSorteio(semente);
    const dados = vazio();
    const [baixo, alto] = [Math.min(...bolas.map(b => b[1] - b[3])), Math.max(...bolas.map(b => b[1] + b[3]))];
    const [frente, eixoX, eixoY] = [new Vector3(), new Vector3(), new Vector3()];
    const [sombra, luz] = [new Color(escura), new Color(clara)];
    for (const [x, y, z, raio] of bolas) {
        for (let i = 0; i < ramos; i++) {
            const normal = new Vector3(sortear(-1, 1), sortear(-0.75, 1), sortear(-1, 1)).normalize();
            const centro = normal.clone().multiplyScalar(raio * sortear(0.72, 1)).add(new Vector3(x, y, z));
            frente.set(normal.x + sortear(-0.6, 0.6), normal.y + sortear(-0.6, 0.6), normal.z + sortear(-0.6, 0.6)).normalize();
            const lado = sortear(0.75, 1.2) * tamanho;
            eixoX.set(sortear(-1, 1), sortear(-1, 1), sortear(-1, 1)).cross(frente).normalize().multiplyScalar(lado);
            eixoY.crossVectors(frente, eixoX).normalize().multiplyScalar(lado);
            const t = suave(baixo, alto, centro.y) * 0.6 + suave(-0.5, 1, normal.y) * 0.4 + sortear(-0.14, 0.14);
            const tinta = sombra.clone().lerp(luz, Math.max(0, Math.min(1, t)));
            const cor = [tinta.r, tinta.g, tinta.b];
            porPlano(dados, centro, eixoX, eixoY, normal.setY(normal.y + 0.35).normalize(), [cor, cor]);
        }
    }
    return geometriaDe(dados);
}

// Miolo da copa: não aparece, só faz a sombra no lugar dos ramos, que pesariam muito mais.
function criarMiolo(bolas) {
    const dados = { posicoes: [], normais: [], indices: [] };
    const bola = new IcosahedronGeometry(1, 1).attributes.position;
    for (const [x, y, z, raio] of bolas) for (let i = 0; i < bola.count; i++) {
        const [nx, ny, nz] = [bola.getX(i), bola.getY(i), bola.getZ(i)];
        dados.indices.push(dados.posicoes.length / 3);
        dados.posicoes.push(x + nx * raio * 0.85, y + ny * raio * 0.85, z + nz * raio * 0.85);
        dados.normais.push(nx, ny, nz);
    }
    return geometriaDe(dados);
}

// Tronco largo embaixo, com raízes que se espalham, e galhos que entram na copa.
function criarTronco(alto, raio, galhos, semente) {
    const sortear = criarSorteio(semente);
    const dados = { posicoes: [], uvs: [], indices: [], cores: [] };
    const raizes = Array.from({ length: 6 }, (_, i) => [i / 6 * Math.PI * 2 + sortear(-0.3, 0.3), sortear(0.6, 1.2)]);
    const tubo = (pontoEm, raioEm, voltas, lados) => {
        const base = dados.posicoes.length / 3;
        for (let j = 0; j <= voltas; j++) for (let i = 0; i <= lados; i++) {
            const [t, a] = [j / voltas, i / lados * Math.PI * 2];
            const [x, y, z] = pontoEm(t);
            const r = raioEm(t, a);
            dados.posicoes.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
            dados.uvs.push(i / lados * 2, y * 0.35);
            const tom = 0.6 + 0.5 * suave(0, 1.6, y);
            dados.cores.push(tom, tom, tom);
            if (!i || !j) continue;
            const c = base + j * (lados + 1) + i;
            const b = c - lados - 1;
            dados.indices.push(b, c, b - 1, c, c - 1, b - 1);
        }
    };
    tubo(
        t => [Math.sin(t * 2.4) * 0.25, t * t * alto - 0.35 * (1 - t), Math.cos(t * 2) * 0.2 - 0.2],
        (t, a) => {
            const pe = Math.exp(-t * t * alto * 1.5);
            const raiz = raizes.reduce((soma, [onde, forca]) => soma + Math.max(0, Math.cos(a - onde)) ** 10 * forca, 0);
            return raio * (1 - t * 0.5) * (1 + 0.07 * Math.sin(a * 5 + t * 5)) + raio * pe * (0.35 + raiz * 1.9);
        }, 13, 24,
    );
    for (const [giro, comeco, longe, sobe] of galhos) {
        tubo(
            t => [Math.cos(giro) * longe * t, comeco * alto + sobe * t ** 0.8, Math.sin(giro) * longe * t],
            t => raio * 0.42 * (1 - t * 0.75), 5, 6,
        );
    }
    return geometriaDe(dados);
}

// Árvore de longe: uma foto dela num plano que gira para a câmera. Pesa 2 triângulos, e não mais de mil.
function fotografarArvore(renderizador, pecas, luzes) {
    const [LARGURA, ALTURA] = [10, 13];
    const alvo = new WebGLRenderTarget(320, 416, {
        type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter,
    });
    const estudio = new Scene();
    estudio.add(...luzes.map(luz => {
        const copia = luz.clone();
        copia.castShadow = false;
        return copia;
    }), ...pecas.map(peca => new Mesh(...peca)));
    const camera = new OrthographicCamera(-LARGURA / 2, LARGURA / 2, ALTURA - 0.3, -0.3, 0.1, 60);
    camera.position.set(0, 0, 30);
    renderizador.setRenderTarget(alvo);
    renderizador.setClearColor(0x24481f, 0);
    renderizador.clear();
    renderizador.render(estudio, camera);
    renderizador.setRenderTarget(null);

    const material = new MeshBasicMaterial({ map: alvo.texture, alphaTest: 0.4 });
    material.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
            vec3 direita = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
            float escala = length(instanceMatrix[0].xyz);
            vec4 lugar = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            lugar.xyz += (direita * position.x + vec3(0.0, position.y, 0.0)) * escala;
            vec4 mvPosition = viewMatrix * lugar;
            gl_Position = projectionMatrix * mvPosition;`);
    };
    return [new PlaneGeometry(LARGURA, ALTURA).translate(0, ALTURA / 2 - 0.3, 0), material];
}

function criarPedra(semente) {
    const ruido = criarRuido(semente, 3, 3);
    const geometria = new IcosahedronGeometry(1, 5);
    const lugar = geometria.attributes.position;
    const [v, uvs] = [new Vector3(), []];
    for (let i = 0; i < lugar.count; i++) {
        v.fromBufferAttribute(lugar, i);
        const caroco = Math.round((ruido(v.x * 0.24 + 0.5, v.y * 0.24 + v.z * 0.2 + 0.5)) * 7) / 7;
        uvs.push(v.x * 0.5 + v.z * 0.3, v.y * 0.5 + v.z * 0.2);
        v.multiplyScalar(0.6 + caroco * 0.75);
        lugar.setXYZ(i, v.x, v.y * 0.78, v.z);
    }
    geometria.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    geometria.computeVertexNormals();
    return geometria;
}

// Pedra com musgo onde ela olha para cima.
function materialDePedra() {
    const material = new MeshLambertMaterial({ map: texturaDePedra() });
    material.onBeforeCompile = shader => {
        shader.vertexShader = `varying float vCima;\n${shader.vertexShader}`
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCima = normal.y;');
        shader.fragmentShader = `varying float vCima;\n${shader.fragmentShader}`
            .replace('#include <map_fragment>', `#include <map_fragment>
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.3, 0.07) * (0.6 + diffuseColor.g), smoothstep(0.45, 0.8, vCima + diffuseColor.r * 0.4 - 0.1));`);
    };
    return material;
}

function criarTufo() {
    const dados = vazio();
    const cima = new Vector3(0, 1, 0);
    for (const giro of [0.2, 1.25, 2.3]) {
        porPlano(dados, new Vector3(0, 0.48, 0), new Vector3(Math.cos(giro) * 0.5, 0, Math.sin(giro) * 0.5), new Vector3(0, 0.5, 0),
            cima, [[0.28, 0.42, 0.2], [1, 1, 1]]);
    }
    return geometriaDe(dados);
}

export function criarBosque(renderizador, luzes) {
    const sortear = criarSorteio(2026);
    const trechos = Array.from({ length: TRECHOS }, () => new Group());
    const chao = criarChao();
    trechos.forEach((trecho, i) => trecho.add(i ? new Mesh(chao.geometry, chao.material) : chao));
    trechos.forEach(({ children: [malha] }) => Object.assign(malha, { receiveShadow: true, renderOrder: ORDEM.chao }));

    // Espalha cópias de uma peça pelo trecho; as cópias de todos os trechos dividem a mesma lista de lugares.
    const espalhar = (pecas, lugares, { sombra = true, soPerto = false, soLonge = false, ordem = ORDEM.solido, cores } = {}) => {
        const [m, q, eixo, escala] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0), new Vector3()];
        for (const [geometria, material] of pecas) {
            const modelo = new InstancedMesh(geometria, material, lugares.length);
            lugares.forEach(({ x, z, tamanho, afunda = 0, giro = sortear(0, 6.28), alto = 1 }, i) => {
                q.setFromAxisAngle(eixo, giro);
                escala.set(tamanho, tamanho * alto, tamanho);
                modelo.setMatrixAt(i, m.compose(new Vector3(x, alturaDoChao(x, z) - afunda, z), q, escala));
                if (cores) modelo.setColorAt(i, cores[i % cores.length]);
            });
            modelo.computeBoundingSphere();
            for (const [i, trecho] of trechos.entries()) {
                if (soPerto && i >= COM_DETALHE || soLonge && i < COM_DETALHE) continue;
                const copia = new InstancedMesh(geometria, material, lugares.length);
                copia.instanceMatrix = modelo.instanceMatrix;
                copia.instanceColor = modelo.instanceColor;
                copia.boundingSphere = modelo.boundingSphere;
                copia.castShadow = sombra && i < COM_DETALHE;
                copia.receiveShadow = true;
                copia.renderOrder = ordem;
                trecho.add(copia);
            }
        }
    };
    const naBeira = (de, ate, lado = sortear() < 0.5 ? -1 : 1) => {
        const z = -sortear(0, LONGO);
        return { x: centroDaTrilha(z) + lado * sortear(de, ate), z };
    };

    const folhas = materialDePlanta(texturaDeFolhas());
    const casca = new MeshLambertMaterial({ map: texturaDeCasca(), vertexColors: true });
    const miolo = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const VERDES = [[0x2c6a2c, 0xc2ec5c], [0x1f6340, 0x8fd668], [0x3a6b24, 0xe6e85a]];
    const arvores = VERDES.map((verdes, tipo) => {
        const [alto, raio] = [[7.5, 0.62], [9, 0.55], [6.2, 0.75]][tipo];
        const galhos = [0.4, 1.9, 3.3, 4.9].map((giro, i) => [giro + tipo, 0.5 + i * 0.09, 2.5, 1.9]);
        const bolas = [[0, alto + 0.9, 0, 2.3]];
        for (let i = 0; i < 7; i++) {
            const giro = i / 7 * Math.PI * 2 + tipo;
            const longe = sortear(1.9, 2.7);
            bolas.push([Math.cos(giro) * longe, alto + sortear(-1.7, 0.4), Math.sin(giro) * longe, sortear(1.3, 1.85)]);
        }
        return {
            solidas: [[criarTronco(alto, raio, galhos, 300 + tipo), casca], [criarMiolo(bolas), miolo]],
            copa: [[criarCopa(bolas, 46, 0.7, verdes, 400 + tipo), folhas]],
        };
    });
    // Duas filas perto da trilha, regulares, e a mata mais atrás.
    const [lugares, mata] = [[[], [], []], [[], [], []]];
    for (const lado of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
            const z = -(i + 0.5 + sortear(-0.3, 0.3) + (lado > 0 ? 0.4 : 0)) / 9.5 * LONGO;
            lugares[i % 3].push({ x: centroDaTrilha(z) + lado * sortear(7.8, 10.5), z, tamanho: sortear(0.85, 1.15), afunda: 0.1 });
        }
        for (let i = 0; i < 22; i++) {
            const { x, z } = naBeira(12, 36, lado);
            mata[i % 3].push({ x, z, tamanho: sortear(0.95, 1.4), afunda: 0.1 });
        }
    }
    // Só as árvores da beira, de perto, são inteiras e fazem sombra na trilha.
    arvores.forEach(({ solidas, copa }, tipo) => {
        const foto = [fotografarArvore(renderizador, [solidas[0], ...copa], luzes)];
        const daBeira = lugares[tipo].map(lugar => ({ ...lugar, giro: sortear(0, 6.28) }));
        espalhar(solidas, daBeira, { soPerto: true });
        espalhar(copa, daBeira, { sombra: false, soPerto: true, ordem: ORDEM.folha });
        espalhar(foto, daBeira, { sombra: false, soLonge: true, ordem: ORDEM.folha });
        espalhar(foto, mata[tipo], { sombra: false, ordem: ORDEM.folha });
    });

    const moita = criarCopa(BOLAS_DA_MOITA, 34, 0.34, [0x23602e, 0xa4dc5a], 500);
    const moitas = Array.from({ length: 46 }, () => ({ ...naBeira(5.6, 16), tamanho: sortear(0.8, 1.7), giro: sortear(0, 6.28) }));
    espalhar([[criarMiolo(BOLAS_DA_MOITA), miolo]], moitas, { soPerto: true });
    espalhar([[moita, folhas]], moitas, { sombra: false, ordem: ORDEM.folha });
    espalhar([[criarPedra(601), materialDePedra()]], Array.from({ length: 24 }, (_, i) =>
        ({ ...naBeira(4.6, 13), tamanho: i % 4 ? sortear(0.22, 0.5) : sortear(0.8, 1.3), afunda: 0.1 })));

    const verdes = [0x6fae48, 0x8cc452, 0xb4d862, 0x5c9c4a].map(tinta => new Color(tinta));
    espalhar([[criarTufo(), materialDePlanta(texturaDeCapim(), 0.4)]],
        Array.from({ length: 1400 }, (_, i) => ({ ...naBeira(i % 3 ? 3.7 : 6, i % 3 ? 6.5 : 18), tamanho: sortear(0.4, 0.8), alto: sortear(0.55, 0.95) })),
        { sombra: false, soPerto: true, ordem: ORDEM.capim, cores: verdes });
    const petalas = [0xffffff, 0xffd84a, 0xff8fa8, 0xc9a2ff].map(tinta => new Color(tinta));
    const flor = new PlaneGeometry(0.24, 0.24).rotateX(-0.9).translate(0, 0.36, 0);
    flor.setAttribute('color', new BufferAttribute(new Float32Array(12).fill(1), 3));
    const canteiros = Array.from({ length: 26 }, () => naBeira(4.4, 9));
    espalhar([[flor, materialDePlanta(texturaDeFlor())]],
        Array.from({ length: 230 }, (_, i) => {
            const { x, z } = canteiros[Math.floor(i / 4) % canteiros.length];
            return { x: x + sortear(-0.9, 0.9), z: Math.min(0, z + sortear(-0.9, 0.9)), tamanho: sortear(0.7, 1.2), giro: sortear(-0.5, 0.5) };
        }), { sombra: false, soPerto: true, ordem: ORDEM.capim, cores: petalas });

    // Fachos de sol entre as árvores.
    const luz = new MeshBasicMaterial({
        map: texturaDeFacho(), color: 0xffe6a8, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide,
    });
    for (let i = 0; i < 2; i++) {
        const z = -(i + 0.5) / 2 * LONGO;
        const lado = i % 2 ? 1 : -1;
        const largura = sortear(3, 5.5);
        for (const trecho of trechos.slice(0, 2)) {
            const facho = new Mesh(new PlaneGeometry(largura, 15), luz);
            facho.position.set(centroDaTrilha(z) + lado * 4.5, 5.2, z);
            facho.rotation.z = -0.62;
            trecho.add(facho);
        }
    }

    const grupo = new Group();
    grupo.add(...trechos);
    // s: metros já corridos. Quem corre fica parado em z = 0, e o cenário vem.
    const andar = s => trechos.forEach((trecho, i) => { trecho.position.z = s % LONGO - (i - 1) * LONGO; });
    return { grupo, andar };
}

// Serra com neve e céu com nuvens, em volta de tudo: acompanham a câmera e servem para qualquer rumo.
export function criarHorizonte(nevoa) {
    const grupo = new Group();
    const textura = texturaDeCeu();
    textura.wrapS = RepeatWrapping;
    textura.repeat.set(-3, 1);
    const ceu = new Mesh(new CylinderGeometry(640, 640, 520, 48, 1, true),
        new MeshBasicMaterial({ map: textura, fog: false, depthWrite: false, side: BackSide }));
    ceu.position.y = 215;
    ceu.renderOrder = ORDEM.ceu;
    grupo.add(ceu);

    const [ruido, fino] = [criarRuido(701, 9, 6), criarRuido(702, 24, 4)];
    const [colunas, linhas] = [320, 26];
    const dados = { posicoes: [], cores: [], indices: [] };
    const [mata, rocha, neve] = [new Color(0x3f8060), new Color(0x4c6796), new Color(0xe2edf8)];
    const longe = new Color(nevoa);
    const altoEm = (u, v) => {
        const crista = 1 - Math.abs(ruido(u, v * 0.25) * 2 - 1);
        return Math.sin(v * Math.PI * 0.9) * (20 + crista ** 1.6 * 92 + fino(u * 2, v) * 14);
    };
    for (let j = 0; j <= linhas; j++) for (let i = 0; i <= colunas; i++) {
        const [u, v] = [i / colunas, j / linhas];
        const alto = altoEm(u, v);
        const [giro, raio] = [u * Math.PI * 2, 370 + v * 200];
        dados.posicoes.push(Math.sin(giro) * raio, alto - 8, -Math.cos(giro) * raio);
        const tinta = mata.clone().lerp(rocha, suave(20, 34, alto + fino(u * 6, v * 2) * 14));
        tinta.lerp(neve, suave(84, 92, alto + fino(u * 8, v * 3) * 22));
        const luz = 0.75 + (altoEm(u + 0.004, v) - altoEm(u - 0.004, v)) * 0.045 - (altoEm(u, v + 0.03) - alto) * 0.012;
        tinta.multiplyScalar(Math.max(0.35, Math.min(1.7, luz)));
        tinta.lerp(longe, 0.22 + 0.78 * suave(58, 22, alto));
        dados.cores.push(tinta.r, tinta.g, tinta.b);
        if (!i || !j) continue;
        const b = j * (colunas + 1) + i;
        const a = b - colunas - 1;
        dados.indices.push(a - 1, a, b, a - 1, b, b - 1);
    }
    const serra = new Mesh(geometriaDe(dados), new MeshBasicMaterial({ vertexColors: true, fog: false }));
    serra.renderOrder = ORDEM.serra;
    grupo.add(serra);
    for (const parte of grupo.children) parte.frustumCulled = false;
    return grupo;
}
