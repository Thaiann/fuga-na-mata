// Ferramentas para criar animais em código: corpo liso com esqueleto, manchas, olhos, tubos e galope.
// O corpo é descrito por cápsulas presas a ossos. Elas se fundem numa pele só, que dobra nas juntas.

import {
    Bone, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, Mesh, MeshLambertMaterial,
    Skeleton, SkinnedMesh, SphereGeometry, TubeGeometry, Vector3,
} from '../bibliotecas/three/three.module.js';

const GRAO = 0.03;                       // metros entre os pontos da pele
const BLOCO = 4;                         // pontos por lado, para pular o que está longe da pele
const MACIEZ = 0.06;                     // o quanto a dobra se espalha em volta da junta
const FOLGA = 0.12;                      // em volta do corpo, para a pele fechar

export const cor = hexadecimal => new Color(hexadecimal);
export const suave = (de, ate, valor) => {
    const t = Math.max(0, Math.min(1, (valor - de) / (ate - de)));
    return t * t * (3 - 2 * t);
};

// Distância até uma cápsula que vai de a a b, com um raio em cada ponta; achatar muda a largura.
// Roda milhões de vezes na abertura do jogo: por isso não cria listas.
function distanciaDaParte({ a, b, raios, achatar = 1 }, x, y, z) {
    const px = (x - a[0]) / achatar;
    const py = y - a[1];
    const pz = z - a[2];
    const bx = b[0] - a[0];
    const by = b[1] - a[1];
    const bz = b[2] - a[2];
    const tamanho = bx * bx + by * by + bz * bz;
    const t = tamanho ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / tamanho)) : 0;
    const dx = px - bx * t;
    const dy = py - by * t;
    const dz = pz - bz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - raios[0] - (raios[1] - raios[0]) * t;
}

function distanciaDoCorpo(partes, x, y, z) {
    let total = Infinity;
    for (const parte of partes) {
        const d = distanciaDaParte(parte, x, y, z);
        const liga = parte.liga ?? 0.08;
        const h = Math.max(0, liga - Math.abs(total - d)) / liga;
        total = Math.min(total, d) - (h ? h * h * liga / 4 : 0);
    }
    return total;
}

// Transforma a forma em triângulos ("surface nets"): um ponto por cubinho que a superfície atravessa.
function criarPele(partes) {
    const limites = [0, 1, 2].map(e => {
        const pontas = partes.flatMap(({ a, b, raios }) => [a[e] - raios[0], a[e] + raios[0], b[e] - raios[1], b[e] + raios[1]]);
        return [Math.min(...pontas) - FOLGA, Math.max(...pontas) + FOLGA];
    });
    const n = limites.map(([de, ate]) => Math.ceil((ate - de) / GRAO) + 1);
    const saltos = [1, n[0], n[0] * n[1]];
    const valores = new Float32Array(n[0] * n[1] * n[2]);
    const lugar = (e, i) => limites[e][0] + i * GRAO;
    // Em blocos: longe da pele, a distância do meio serve para o bloco todo.
    const meio = (BLOCO - 1) / 2;
    const longe = (meio * Math.sqrt(3) + 1) * GRAO / Math.min(1, ...partes.map(({ achatar = 1 }) => achatar));
    for (let k0 = 0; k0 < n[2]; k0 += BLOCO) for (let j0 = 0; j0 < n[1]; j0 += BLOCO) for (let i0 = 0; i0 < n[0]; i0 += BLOCO) {
        const doMeio = distanciaDoCorpo(partes, lugar(0, i0 + meio), lugar(1, j0 + meio), lugar(2, k0 + meio));
        const pular = Math.abs(doMeio) > longe;
        for (let k = k0; k < Math.min(k0 + BLOCO, n[2]); k++) for (let j = j0; j < Math.min(j0 + BLOCO, n[1]); j++) {
            for (let i = i0; i < Math.min(i0 + BLOCO, n[0]); i++) {
                valores[i + j * saltos[1] + k * saltos[2]] = pular ? doMeio
                    : distanciaDoCorpo(partes, lugar(0, i), lugar(1, j), lugar(2, k));
            }
        }
    }

    const pontos = [];
    const pontoDoCubo = new Int32Array(valores.length).fill(-1);
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
        const base = i + j * saltos[1] + k * saltos[2];
        if (Math.abs(valores[base]) > longe) continue;
        const soma = [0, 0, 0];
        let cruzamentos = 0;
        for (let canto = 0; canto < 8; canto++) for (let e = 0; e < 3; e++) {
            if (canto >> e & 1) continue;
            const em = [canto & 1, canto >> 1 & 1, canto >> 2 & 1];
            const v1 = valores[base + em[0] + em[1] * saltos[1] + em[2] * saltos[2]];
            const v2 = valores[base + em[0] + em[1] * saltos[1] + em[2] * saltos[2] + saltos[e]];
            if (v1 < 0 === v2 < 0) continue;
            em[e] = v1 / (v1 - v2);
            for (let f = 0; f < 3; f++) soma[f] += em[f];
            cruzamentos++;
        }
        if (!cruzamentos) continue;
        pontoDoCubo[base] = pontos.length;
        pontos.push([i, j, k].map((c, e) => lugar(e, c + soma[e] / cruzamentos)));
    }

    const triangulos = [];
    for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
        const base = i + j * saltos[1] + k * saltos[2];
        for (let e = 0; e < 3; e++) {
            const dentro = valores[base] < 0;
            if (dentro === valores[base + saltos[e]] < 0) continue;
            const [u, v] = [saltos[(e + 1) % 3], saltos[(e + 2) % 3]];
            const quadro = [base - u - v, base - v, base, base - u].map(c => pontoDoCubo[c]);
            if (!dentro) quadro.reverse();
            triangulos.push([quadro[0], quadro[1], quadro[2]], [quadro[0], quadro[2], quadro[3]]);
        }
    }
    return { pontos, triangulos };
}

function normalEm(partes, [x, y, z]) {
    const d = 0.01;
    const f = (dx, dy, dz) => distanciaDoCorpo(partes, x + dx, y + dy, z + dz);
    return new Vector3(f(d, 0, 0) - f(-d, 0, 0), f(0, d, 0) - f(0, -d, 0), f(0, 0, d) - f(0, 0, -d)).normalize();
}

// Quais ossos puxam este ponto da pele, e quanto (no máximo quatro).
function pesosEm(partes, nomes, [x, y, z]) {
    const perto = new Map();
    for (const parte of partes) {
        const d = distanciaDaParte(parte, x, y, z);
        perto.set(parte.osso, Math.min(d, perto.get(parte.osso) ?? Infinity));
    }
    const melhores = [...perto].sort((p, r) => p[1] - r[1]).slice(0, 4);
    const forcas = melhores.map(([, d]) => Math.exp((melhores[0][1] - d) / MACIEZ));
    const total = forcas.reduce((soma, forca) => soma + forca, 0);
    return [0, 1, 2, 3].map(i => melhores[i] ? [nomes.indexOf(melhores[i][0]), forcas[i] / total] : [0, 0]);
}

// Espalha centros de mancha pela pele, sem encostar uma na outra. raioDaMancha devolve 0 onde não há.
function espalharManchas(pontos, raioDaMancha) {
    const centros = [];
    let sorteio = 7;
    const ordem = pontos.map(ponto => {
        sorteio = (sorteio * 16807) % 2147483647;
        return [sorteio, ponto];
    }).sort((a, b) => a[0] - b[0]);
    for (const [, ponto] of ordem) {
        const raio = raioDaMancha(ponto);
        if (!raio) continue;
        const livre = centros.every(c => Math.hypot(c[0] - ponto[0], c[1] - ponto[1], c[2] - ponto[2]) > (c[3] + raio) * 1.2 + GRAO);
        if (livre) centros.push([...ponto, raio]);
    }
    return centros;
}

// As manchas são pintadas ponto a ponto na tela, para a borda ficar nítida mesmo de perto.
function criarPelo({ corDaMancha, corDoMiolo }) {
    const material = new MeshLambertMaterial({ vertexColors: true });
    material.onBeforeCompile = shader => {
        shader.uniforms.corDaMancha = { value: cor(corDaMancha) };
        shader.uniforms.corDoMiolo = { value: cor(corDoMiolo) };
        shader.vertexShader = `attribute vec4 mancha; varying vec4 vMancha; varying vec3 vRepouso;\n${shader.vertexShader}`
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMancha = mancha; vRepouso = position;');
        shader.fragmentShader = `uniform vec3 corDaMancha; uniform vec3 corDoMiolo; varying vec4 vMancha; varying vec3 vRepouso;\n${shader.fragmentShader}`
            .replace('#include <color_fragment>', `#include <color_fragment>
                if (vMancha.w > 0.0) {
                    vec3 v = vRepouso - vMancha.xyz;
                    float giro = atan(v.y + v.x, v.z);
                    float acaso = dot(vMancha.xyz, vec3(91.0, 57.0, 73.0));
                    float d = length(v) / vMancha.w + 0.1 * sin(giro * 3.0 + acaso) + 0.06 * sin(giro * 5.0 - acaso);
                    float roseta = step(0.07, vMancha.w);
                    float falha = roseta * smoothstep(0.55, 0.8, sin(giro * 3.0 - acaso * 1.7));
                    float dentro = 1.0 - smoothstep(0.88, 0.96, d);
                    float miolo = roseta * (1.0 - smoothstep(0.5, 0.58, d));
                    diffuseColor.rgb = mix(diffuseColor.rgb, corDoMiolo, dentro * roseta);
                    diffuseColor.rgb = mix(diffuseColor.rgb, corDaMancha, dentro * (1.0 - miolo) * (1.0 - falha));
                }`);
    };
    return material;
}

// ossos: { nome: [pai, x, y, z] }, com o pai antes do filho. partes: cápsulas presas aos ossos.
export function criarCorpo({ ossos, partes, pintar, raioDaMancha, corDaMancha, corDoMiolo = corDaMancha }) {
    const nomes = Object.keys(ossos);
    const { pontos, triangulos } = criarPele(partes);
    const manchas = espalharManchas(pontos, raioDaMancha);
    const dados = pontos.map(ponto => {
        const normal = normalEm(partes, ponto);
        return { ponto, normal, tinta: pintar(...ponto, normal), pesos: pesosEm(partes, nomes, ponto) };
    });

    const listas = { position: [], normal: [], color: [], mancha: [], skinIndex: [], skinWeight: [] };
    for (const triangulo of triangulos) {
        const [x, y, z] = [0, 1, 2].map(e => triangulo.reduce((soma, i) => soma + pontos[i][e], 0) / 3);
        const mancha = manchas.find(c => Math.hypot(c[0] - x, c[1] - y, c[2] - z) < c[3] * 1.2 + GRAO) ?? [0, 0, 0, 0];
        for (const i of triangulo) {
            const { ponto, normal, tinta, pesos } = dados[i];
            listas.position.push(...ponto);
            listas.normal.push(normal.x, normal.y, normal.z);
            listas.color.push(tinta.r, tinta.g, tinta.b);
            listas.mancha.push(...mancha);
            for (const [indice, peso] of pesos) {
                listas.skinIndex.push(indice);
                listas.skinWeight.push(peso);
            }
        }
    }
    const geometria = new BufferGeometry();
    for (const [nome, lista] of Object.entries(listas)) {
        const tamanho = ['position', 'normal', 'color'].includes(nome) ? 3 : 4;
        const Tipo = nome === 'skinIndex' ? Uint16Array : Float32Array;
        geometria.setAttribute(nome, new BufferAttribute(new Tipo(lista), tamanho));
    }

    const grupo = new Group();
    const osso = {};
    for (const [nome, [pai, ...lugar]] of Object.entries(ossos)) {
        osso[nome] = new Bone();
        const origem = pai ? ossos[pai].slice(1) : [0, 0, 0];
        osso[nome].position.set(...lugar.map((valor, e) => valor - origem[e]));
        (pai ? osso[pai] : grupo).add(osso[nome]);
    }
    grupo.updateMatrixWorld(true);
    const pele = new SkinnedMesh(geometria, criarPelo({ corDaMancha, corDoMiolo }));
    pele.frustumCulled = false;          // a caixa dela é a da pose parada
    grupo.add(pele);
    pele.bind(new Skeleton(nomes.map(nome => osso[nome])));

    // Prende um objeto a um osso; o lugar é dado com o animal parado, como nas partes.
    const prender = (objeto, nome, x, y, z) => {
        const [, ox, oy, oz] = ossos[nome];
        objeto.position.set(x - ox, y - oy, z - oz);
        osso[nome].add(objeto);
        return objeto;
    };
    return { grupo, osso, prender };
}

// Tubo que afina da base para a ponta: chifres e bigodes.
export function criarTubo(pontos, raioBase, raioPonta, material, voltas = 14, lados = 8) {
    const curva = new CatmullRomCurve3(pontos.map(p => new Vector3(...p)));
    const geometria = new TubeGeometry(curva, voltas, 1, lados);
    const posicoes = geometria.attributes.position;
    const [v, centro] = [new Vector3(), new Vector3()];
    for (let i = 0; i < posicoes.count; i++) {
        const t = Math.floor(i / (lados + 1)) / voltas;
        curva.getPointAt(t, centro);
        v.fromBufferAttribute(posicoes, i).sub(centro).multiplyScalar(raioBase + (raioPonta - raioBase) * t).add(centro);
        posicoes.setXYZ(i, v.x, v.y, v.z);
    }
    return new Mesh(geometria, material);
}

const lambert = color => new MeshLambertMaterial({ color });

const esfera = new SphereGeometry(1, 18, 14);       // a mesma para todos os olhos

// Olho de desenho animado, olhando para -z. A pálpebra dá a expressão: aberta (susto) ou caída (malícia).
export function criarOlho({ raio, iris, palpebra, abertura, bravo = 0 }) {
    const olho = new Group();
    const bola = (r, material, z, x = 0, y = 0, pai = olho) => {
        const malha = new Mesh(esfera, material);
        malha.scale.setScalar(r);
        malha.position.set(x, y, z);
        pai.add(malha);
        return malha;
    };
    bola(raio, lambert(0xffffff), 0);
    const pupila = new Group();
    bola(raio * 0.72, lambert(iris), -raio * 0.38, 0, 0, pupila);
    bola(raio * 0.5, lambert(0x17100c), -raio * 0.68, 0, 0, pupila);
    bola(raio * 0.17, lambert(0xffffff), -raio * 1.08, raio * 0.2, raio * 0.24, pupila);
    olho.add(pupila);
    const tampa = new Mesh(new SphereGeometry(raio * 1.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lambert(palpebra));
    tampa.rotation.set(abertura, 0, bravo);
    olho.add(tampa);
    return { olho, pupila };
}

// Pernas: { quadril, joelho, pe } de cada uma. fase em radianos: uma volta é uma passada inteira.
// Girar para o lado positivo leva o pé para a frente.
export function posarPernas(pernas, { fase, correndo, voo, subida, alcance = 0.8 }) {
    for (const { quadril, joelho, pe, dianteira, lado } of pernas) {
        const f = fase + lado * 0.28 + (dianteira ? 0 : Math.PI * 0.85);
        const passo = Math.sin(f) * alcance * correndo;
        const dobra = Math.max(0, Math.cos(f)) * correndo;       // o pé sobe enquanto vai para a frente
        const chao = dianteira
            ? [passo + 0.1 * correndo, -1.35 * dobra, -0.5 * dobra]
            : [passo - 0.05 * correndo, -0.75 * dobra, 1.0 * dobra];
        // No ar: subindo, encolhe a frente e estica atrás; descendo, a frente procura o chão.
        const ar = dianteira
            ? [0.75 + 0.25 * subida, -0.85 - 0.85 * subida, -0.3]
            : [-0.45 - 0.45 * subida, -0.35 + 0.25 * subida, 0.35 - 0.3 * subida];
        [quadril, joelho, pe].forEach((junta, i) => { junta.rotation.x = chao[i] * (1 - voo) + ar[i] * voo; });
    }
}
