// Peças do cenário HD-2D, feitas em código: o material do chão, o horizonte (serra e céu) e os modelos das plantas
// e das pedras, que js/floresta.js fotografa em pixel art.

import {
    BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, Mesh,
    MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, ShaderMaterial, Vector3,
} from '../bibliotecas/three/three.module.js';
import { suave } from './modelagem.js';
import {
    criarRuido, criarSorteio, pixelar, texturaDeCeu, texturaDeGrama, texturaDeLua, texturaDePedra, texturaDeRuido, texturaDeTerra,
} from './texturas.js';

const LADO_EM_PONTOS = 256;              // a textura do chão cobre 8 m: 32 pontos por metro, como o cervo
// Do mais perto para o mais longe: o que já está coberto não é pintado de novo.
export const ORDEM = { solido: 1, folha: 2, capim: 3, chao: 4, serra: 5, ceu: 6 };

function geometriaDe({ posicoes, normais, uvs, cores, indices }) {
    const geometria = new BufferGeometry();
    const por = (nome, lista, n) => lista && geometria.setAttribute(nome, new BufferAttribute(new Float32Array(lista), n));
    por('position', posicoes, 3);
    por('normal', normais, 3);
    por('uv', uvs, 2);
    por('color', cores, 3);
    geometria.setIndex(indices);
    if (!normais) geometria.computeVertexNormals();
    return geometria;
}

// Grama e trilha de terra numa peça só. O atributo trilha diz a distância até o centro; faixa (0 a 1)
// escurece um pouco, para dar a sensação de velocidade. recorte: o quanto a beira é irregular.
// Em pixel art: pontos quadrados do tamanho dos do cervo, com poucas cores e a beira sem degradê.
export function materialDoChao(meiaTrilha, recorte) {
    const pronta = textura => pixelar(textura, LADO_EM_PONTOS);
    const material = new MeshLambertMaterial({ map: pronta(texturaDeGrama()) });
    material.onBeforeCompile = shader => {
        shader.uniforms.terra = { value: pronta(texturaDeTerra()) };
        shader.uniforms.ruido = { value: texturaDeRuido() };
        shader.vertexShader = `attribute float trilha; attribute float faixa; varying float vTrilha; varying float vFaixa;\n${shader.vertexShader}`
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrilha = trilha; vFaixa = faixa;');
        shader.fragmentShader = `uniform sampler2D terra; uniform sampler2D ruido; varying float vTrilha; varying float vFaixa;\n${shader.fragmentShader}`
            .replace('#include <map_fragment>', `
                vec3 grama = texture2D(map, vMapUv).rgb;
                float amplo = texture2D(ruido, vMapUv * 0.25).r;
                amplo = floor(amplo * 7.0 + texture2D(ruido, vMapUv * 4.0).r) / 7.0;
                grama *= mix(vec3(0.72, 0.74, 0.8), vec3(1.3, 1.08, 0.95), amplo);       // manchas grandes de luz e cor
                vec3 barro = texture2D(terra, vMapUv).rgb * (0.86 + 0.24 * amplo);
                float beira = ${meiaTrilha.toFixed(2)} - vTrilha + ((texture2D(ruido, vMapUv).r - 0.5) * 2.0
                    + (texture2D(ruido, vMapUv * 4.0).r - 0.5) * 0.7) * ${recorte.toFixed(2)};
                float caminho = step(0.0, beira);
                barro *= mix(0.5, 1.0, step(0.22, beira) * 0.6 + step(0.5, beira) * 0.4);      // a grama faz sombra na beira
                diffuseColor.rgb *= mix(grama, barro, caminho) * (1.0 - 0.26 * step(0.5, vFaixa));`);
    };
    return material;
}

// Folhagem: muitos ramos planos em volta de bolas. A luz usa a direção da bola, e a copa parece fofa.
export function materialDePlanta(map, alphaTest = 0.45) {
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

export const BOLAS_DA_MOITA = [[0, 0.45, 0, 0.75], [0.75, 0.3, 0.2, 0.55], [-0.7, 0.32, -0.1, 0.6]];

const vazio = () => ({ posicoes: [], normais: [], uvs: [], cores: [], indices: [] });

export function criarCopa(bolas, ramos, tamanho, [escura, clara], semente) {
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

// Miolo da copa: fecha os vãos entre os ramos na foto, e faz a sombra no lugar deles, que pesariam muito mais.
export function criarMiolo(bolas) {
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
export function criarTronco(alto, raio, galhos, semente) {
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

export function criarPedra(semente) {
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
export function materialDePedra() {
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

export function criarTufo() {
    const dados = vazio();
    const cima = new Vector3(0, 1, 0);
    for (const giro of [0.2, 1.25, 2.3]) {
        porPlano(dados, new Vector3(0, 0.48, 0), new Vector3(Math.cos(giro) * 0.5, 0, Math.sin(giro) * 0.5), new Vector3(0, 0.5, 0),
            cima, [[0.28, 0.42, 0.2], [1, 1, 1]]);
    }
    return geometriaDe(dados);
}

// As cores vêm de js/ceu.js como a tela as mostra (sRGB) e se misturam assim, como numa pintura.
const FRAGMENTO_DO_CEU = `
    uniform sampler2D desenho; uniform vec3 ceu[4]; uniform vec3 nuvem[2]; uniform float noite; varying vec2 vUv;
    void main() {
        float desce = 1.0 - vUv.y;
        vec3 c = mix(ceu[0], ceu[1], clamp(desce / 0.45, 0.0, 1.0));
        c = mix(c, ceu[2], clamp((desce - 0.45) / 0.3, 0.0, 1.0));
        c = mix(c, ceu[3], clamp((desce - 0.75) / 0.25, 0.0, 1.0));
        vec3 d = texture2D(desenho, vec2(vUv.x * -3.0, vUv.y)).rgb;
        c += d.b * noite * vec3(0.95, 0.95, 0.85);
        c = mix(c, mix(nuvem[0], nuvem[1], d.r / max(d.g, 0.001)), d.g);
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0);
    }`;
// giro: radianos à direita do rumo da largada. altura: do centro dela, atrás da serra (escondida) e no alto.
const LUA = { giro: 0.2, longe: 600, altura: [-60, 158], lado: 62 };

// Serra com neve e céu com nuvens e lua, em volta de tudo: acompanham a câmera e servem para qualquer rumo.
// nevoa: a cor dela de dia, com que o pé da serra se confunde.
export function criarHorizonte(nevoa) {
    const grupo = new Group();
    const textura = texturaDeCeu();
    textura.wrapS = RepeatWrapping;
    const cores = n => ({ value: Array.from({ length: n }, () => new Color()) });
    const uniforms = { desenho: { value: textura }, ceu: cores(4), nuvem: cores(2), noite: { value: 0 } };
    const ceu = new Mesh(new CylinderGeometry(640, 640, 520, 48, 1, true),
        new ShaderMaterial({
            uniforms, fragmentShader: FRAGMENTO_DO_CEU, depthWrite: false, side: BackSide,
            vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        }));
    ceu.position.y = 215;
    ceu.renderOrder = ORDEM.ceu;
    grupo.add(ceu);

    // Sempre desenhada, transparente e escondida de dia: a placa já a tem pronta quando anoitece.
    const lua = new Mesh(new PlaneGeometry(LUA.lado, LUA.lado),
        new MeshBasicMaterial({ map: texturaDeLua(), transparent: true, opacity: 0, fog: false, depthWrite: false }));
    lua.position.set(Math.sin(LUA.giro) * LUA.longe, LUA.altura[0], -Math.cos(LUA.giro) * LUA.longe);
    lua.rotation.y = -LUA.giro;
    grupo.add(lua);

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

    // agora: o céu de js/ceu.js; corDaNevoa: a de agora. A serra muda junto com ela, para o pé não se destacar.
    function pintar(agora, corDaNevoa) {
        for (const nome of ['ceu', 'nuvem']) agora[nome].forEach((cor, i) => uniforms[nome].value[i].fromArray(cor));
        uniforms.noite.value = agora.noite;
        // A lua nasce por trás da serra e se põe ali, já inteira: meio apagada, pareceria um fantasma no pôr do sol.
        lua.position.y = LUA.altura[0] + (LUA.altura[1] - LUA.altura[0]) * agora.noite;
        lua.material.opacity = Math.min(1, agora.noite * 5);
        serra.material.color.setRGB(corDaNevoa.r / longe.r, corDaNevoa.g / longe.g, corDaNevoa.b / longe.b);
    }

    return { grupo, pintar };
}
