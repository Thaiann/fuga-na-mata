// A floresta dos lados da trilha, em pixel art, com o mesmo traço do cervo e da onça.
// Cada planta ou pedra é modelada em 3D, fotografada uma vez em poucos pontos e mostrada como figura plana virada
// para a câmera. De perto e de longe é a mesma figura: nada muda de forma no caminho.

import {
    BufferAttribute, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh,
    MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Vector3,
} from '../bibliotecas/three/three.module.js';
import {
    BOLAS_DA_MOITA, criarCopa, criarMiolo, criarPedra, criarTronco, criarTufo, materialDePedra, materialDePlanta, ORDEM,
} from './bosque.js';
import { criarBichinhos } from './bichinhos.js';
import { folhaDaFigura, fotografarEmPixel, materialDeFigura, materialDeSombra } from './hd2d.js';
import { velocidadeDaTrilha, visaoEm } from './ritmo.js';
import { criarSorteio, texturaDeCapim, texturaDeCasca, texturaDeFlor, texturaDeFolhas } from './texturas.js';

const CANTEIRO = 64;                     // metros de trilha plantados de cada vez, no mínimo
const GUARDADOS = 14;                    // canteiros na memória; de ~5 minutos em diante, eles esticam com a visão
const ATRAS = 20;                        // o que ainda aparece atrás do cervo
const NA_NEVOA = 70;                     // cada canteiro nasce este tanto além da névoa, sem ninguém ver
const LONGE_DA_TRILHA = 12.5;            // árvore alguma fica mais perto que isto do centro, nem do outro lado da curva
const SOMBRA_EM = 3;                     // canteiros com sombra: só as árvores da beira, perto do cervo
// Nas curvas fechadas, nada alto fica entre a câmera e a trilha que o jogador precisa ver a tempo.
// lados: do centro da trilha; são as linhas do meio e das beiras, onde também há obstáculos.
const VISTA = { atras: 11, segundos: 1.1, folga: 4.5, passo: 8, lados: [-4, 0, 4] };

// Por canteiro. de e ate: distância do centro da trilha. O cervo chega a 10 m dele: até ali só há capim e flores.
const FILA = { porLado: 5, de: 13, ate: 15.5 };
const MATA = { porLado: 10, de: 19, ate: 46 };
const MOITAS = { total: 24, de: 11.5, ate: 24 };
const PEDRAS = { total: 8, de: 11.5, ate: 20 };
const CAPIM = { total: 380, de: 5.6, ate: 20 };
const FLORES = { total: 48, grupos: 12, de: 6.2, ate: 12 };

// Bichinhos na beira do mato, fora do alcance do cervo: ali ninguém os confunde com obstáculo. Só a borboleta,
// no ar, chega mais perto. chance: de cada vaga do canteiro ter um.
const BICHINHOS = {
    esquilo: { vagas: 1, chance: 0.6, de: 10.6, ate: 12.6 },
    passarinho: { vagas: 2, chance: 0.5, de: 10.6, ate: 13 },
    borboleta: { vagas: 3, chance: 0.6, de: 6.5, ate: 11, voo: [0.9, 1.7] },
};

const CONTORNO_DE_PLANTA = 'vec3(0.16, 0.2, 0.16)';

// Figura plana, em pé, que gira para a câmera. Escala x negativa na cópia: figura espelhada.
function criarFigura(renderizador, pecas, medidas, opcoes) {
    const modelo = new Group();
    modelo.add(...pecas.map(peca => new Mesh(...peca)));
    const map = fotografarEmPixel(renderizador, modelo, medidas);
    for (const [geometria] of pecas) geometria.dispose();      // depois da foto, o modelo não ocupa mais a placa
    return [folhaDaFigura(medidas), materialDeFigura(map, opcoes)];
}

function criarArvores(renderizador, folhas, opcoes) {
    const sortear = criarSorteio(77);
    const casca = new MeshLambertMaterial({ map: texturaDeCasca(), vertexColors: true });
    const TIPOS = [
        { alto: 7.2, raio: 0.6, verdes: [0x1f5a2c, 0xb8e656] },
        { alto: 8.6, raio: 0.55, verdes: [0x17553c, 0x86d068] },
        { alto: 6, raio: 0.7, verdes: [0x33651f, 0xe2e257] },
    ];
    return TIPOS.flatMap(({ alto, raio, verdes }, tipo) => [0, 1].map(variante => {
        const semente = 300 + tipo * 10 + variante;
        const galhos = [0.4, 1.9, 3.3, 4.9].map((giro, i) => [giro + semente, 0.5 + i * 0.09, 2.5, 1.9]);
        const bolas = [[0, alto + 1, 0, 2.2]];
        for (let i = 0; i < 7; i++) {
            const giro = i / 7 * Math.PI * 2 + semente;
            const longe = sortear(1.8, 2.6);
            bolas.push([Math.cos(giro) * longe, alto + sortear(-1.7, 0.5), Math.sin(giro) * longe, sortear(1.2, 1.7)]);
        }
        const miolo = criarMiolo(bolas);
        const figura = criarFigura(renderizador, [
            [criarTronco(alto, raio, galhos, semente), casca],
            [miolo, new MeshLambertMaterial({ color: new Color(verdes[0]).multiplyScalar(0.55) })],
            [criarCopa(bolas, 110, 0.6, verdes, semente), folhas],
        ], { largura: 9.6, altura: alto + 4.4, salto: 0.9, dentro: 0.55 }, opcoes);
        return { figura, sombra: [miolo, new CylinderGeometry(raio * 0.6, raio * 1.2, alto, 7).translate(0, alto / 2, 0)] };
    }));
}

function criarMoitas(renderizador, folhas, opcoes) {
    return [[0x1d5a2c, 0x9ad656], [0x2f6420, 0xd0de58]].map((verdes, i) => criarFigura(renderizador, [
        [criarMiolo(BOLAS_DA_MOITA), new MeshLambertMaterial({ color: verdes[0] })],
        [criarCopa(BOLAS_DA_MOITA, 80, 0.28, verdes, 500 + i), folhas],
    ], { largura: 3.4, altura: 2, base: 0.35, salto: 0.5, dentro: 0.55 }, opcoes));
}

function criarFlores(renderizador) {
    const caule = new MeshBasicMaterial({ color: 0x3f8a34 });
    const haste = new CylinderGeometry(0.02, 0.02, 1, 4).translate(0, 0.5, 0);
    return [0xffffff, 0xffd23e, 0xff7f9e, 0xb98cff].map((tinta, tipo) => {
        const sortear = criarSorteio(800 + tipo);
        const petala = new MeshBasicMaterial({ map: texturaDeFlor(), color: tinta, alphaTest: 0.5 });
        const pecas = Array.from({ length: 5 }, (_, i) => {
            const [x, y, z] = [(i - 2) * 0.2 + sortear(-0.05, 0.05), sortear(0.28, 0.6), sortear(-0.1, 0.1)];
            return [
                [haste.clone().scale(1, y, 1).translate(x, 0, z), caule],
                [new PlaneGeometry(0.24, 0.24).translate(x, y, z + 0.05), petala],
            ];
        }).flat();
        return criarFigura(renderizador, pecas, { largura: 1.4, altura: 1, base: 0.1, contorno: CONTORNO_DE_PLANTA, dentro: 1 });
    });
}

// Onde cada canteiro começa. Todos juntos sempre passam da névoa: quando a visão pede, eles ficam mais compridos.
const comecos = [0];
function comecoDe(numero) {
    while (comecos.length <= numero) {
        const ultimo = comecos.at(-1);
        comecos.push(ultimo + Math.max(CANTEIRO, (visaoEm(ultimo) + NA_NEVOA + ATRAS) / (GUARDADOS - 2)));
    }
    return comecos[numero];
}

// luz: a cor que multiplica todas as plantas e bichinhos, e que muda ao longo do dia.
export function criarFloresta(renderizador, luz = new Color(1, 1, 1)) {
    const grupo = new Group();
    grupo.name = 'floresta';
    const especies = [];

    // Uma malha por espécie, com vagas fixas para cada canteiro: a quantidade de desenhos nunca muda.
    const criarEspecie = (nome, [geometria, material], porCanteiro, ordem = ORDEM.folha, cores) => {
        const malha = new InstancedMesh(geometria, material, porCanteiro * GUARDADOS);
        malha.instanceMatrix.setUsage(DynamicDrawUsage);
        Object.assign(malha, { name: nome, frustumCulled: false, renderOrder: ordem });
        if (cores) for (let i = 0; i < malha.count; i++) malha.setColorAt(i, cores[i % cores.length]);
        grupo.add(malha);
        especies.push(malha);
        return { malha, porCanteiro };
    };

    const folhas = materialDePlanta(texturaDeFolhas());
    const cervoVisto = new Vector3(0, 0, -1);        // o cervo, visto da câmera: planta alguma o tapa
    const opcoes = { abrePara: { value: cervoVisto } };
    const modelos = criarArvores(renderizador, folhas, opcoes);
    const arvores = modelos.map(({ figura }) => criarEspecie('arvore', figura, 2 * (FILA.porLado + MATA.porLado) / modelos.length));
    const moitas = criarMoitas(renderizador, folhas, opcoes).map(figura => criarEspecie('moita', figura, MOITAS.total / 2));
    const rocha = materialDePedra();
    const pedras = [601, 602].map(semente => criarEspecie(
        'pedra', criarFigura(renderizador, [[criarPedra(semente), rocha]], { largura: 2.8, altura: 1.6, base: 0.5, salto: 0.35 }), PEDRAS.total / 2));
    const folhaDeCapim = criarTufo();
    folhaDeCapim.setAttribute('color', new BufferAttribute(new Float32Array(folhaDeCapim.attributes.position.count * 3).fill(1), 3));
    const capim = criarEspecie(
        'capim', criarFigura(renderizador, [[folhaDeCapim, materialDePlanta(texturaDeCapim(), 0.4)]],
            { largura: 1.3, altura: 1.2, base: 0.1, contorno: CONTORNO_DE_PLANTA, dentro: 1 }),
        CAPIM.total, ORDEM.capim, [0x5f9c3c, 0x7cb44a, 0xa2c858, 0x4c8a40].map(tinta => new Color(tinta)),
    );
    const flores = criarFlores(renderizador).map(figura => criarEspecie('flor', figura, FLORES.total / 4, ORDEM.capim));

    const bichinhos = criarBichinhos(renderizador).map(({ nome, folha, quadros, porSegundo, cores }) => {
        const material = materialDeFigura(quadros[0]);
        const especie = criarEspecie(nome, [folha, material], BICHINHOS[nome].vagas, ORDEM.folha, cores);
        return { ...especie, ...BICHINHOS[nome], material, quadros, porSegundo };
    });

    for (const { material } of especies) material.color = luz;

    // As figuras são planas: quem faz a sombra é um modelo 3D simples, que não aparece.
    const invisivel = materialDeSombra();
    const sombras = modelos[0].sombra.map(geometria => {
        const malha = new InstancedMesh(geometria, invisivel, 2 * FILA.porLado * SOMBRA_EM);
        Object.assign(malha, { castShadow: true, frustumCulled: false, renderOrder: ORDEM.solido });
        grupo.add(malha);
        return malha;
    });

    const plantados = new Map();         // número do canteiro -> lugares das árvores da beira
    let primeiro = 0;                    // o canteiro mais atrás dos que ainda aparecem
    let sombreado = -1;
    let origem = 0;                      // muda com a pista: a mesma pista tem sempre a mesma floresta
    let tudoNovo = false;                // a placa recebe a lista inteira, e não só as vagas mexidas
    const [matriz, NADA] = [new Matrix4(), new Matrix4().makeScale(0, 0, 0)];
    const escrever = (malha, i, planta) => malha.setMatrixAt(i, planta
        ? matriz.makeScale(planta.tamanho * planta.espelho, planta.tamanho, planta.tamanho).setPosition(planta.x, planta.y, planta.z) : NADA);

    // Linhas de visão que passam por um canteiro: da câmera até onde o cervo estará pouco depois.
    function vistasDe(numero, pista) {
        const [inicio, fim] = [comecoDe(numero), comecoDe(numero + 1)];
        const aoLado = ({ x, z, rumo }, lado) => ({ x: x + Math.cos(rumo) * lado, z: z + Math.sin(rumo) * lado });
        const alcance = s => velocidadeDaTrilha(s) * VISTA.segundos;
        const vistas = [];
        for (let s = Math.max(0, inicio - alcance(inicio)); s <= fim + VISTA.atras; s += VISTA.passo) {
            const [de, ate] = [pista.ponto(Math.max(0, s - VISTA.atras)), pista.ponto(s + alcance(s))];
            for (const lado of VISTA.lados) vistas.push([aoLado(de, lado), aoLado(ate, lado)]);
        }
        return vistas;
    }

    // lugarEm(s, lateral, afunda): ponto do chão. A pista serve para não plantar em cima de outro trecho da trilha.
    function plantar(numero, pista, lugarEm) {
        const sortear = criarSorteio(origem + numero * 7919);
        const vaga = numero % GUARDADOS;
        const [inicio, comprimento] = [comecoDe(numero), comecoDe(numero + 1) - comecoDe(numero)];
        const espelho = () => sortear() < 0.5 ? -1 : 1;
        const lado = espelho;
        const por = ({ malha, porCanteiro }, plantas) => {
            const primeira = vaga * porCanteiro;
            for (let i = 0; i < porCanteiro; i++) escrever(malha, primeira + i, plantas[i]);
            if (!tudoNovo) malha.instanceMatrix.addUpdateRange(primeira * 16, porCanteiro * 16);
            malha.instanceMatrix.needsUpdate = true;
        };
        const planta = (s, lateral, tamanho, afunda = 0) => ({ ...lugarEm(s, lateral, afunda), tamanho, espelho: espelho() });
        const naBeira = ({ de, ate }, qualLado = lado()) => [inicio + sortear() * comprimento, qualLado * sortear(de, ate)];

        const perto = [];
        for (let s = comecoDe(Math.max(0, numero - 1)); s <= comecoDe(numero + 2); s += 6) perto.push(pista.ponto(s));
        const vistas = vistasDe(numero, pista);
        const naVista = ({ x, z }) => vistas.some(([de, ate]) => {
            const [dx, dz] = [ate.x - de.x, ate.z - de.z];
            const t = Math.max(0, Math.min(1, ((x - de.x) * dx + (z - de.z) * dz) / (dx * dx + dz * dz)));
            return Math.hypot(de.x + dx * t - x, de.z + dz * t - z) < VISTA.folga;
        });
        const livre = arvore => !naVista(arvore) && perto.every(({ x, z }) => Math.hypot(x - arvore.x, z - arvore.z) > LONGE_DA_TRILHA);

        const [fila, mata] = [[], []];
        for (const qualLado of [-1, 1]) {
            for (let i = 0; i < FILA.porLado; i++) {
                const s = inicio + (i + 0.5 + sortear(-0.28, 0.28)) / FILA.porLado * comprimento;
                fila.push(planta(s, qualLado * sortear(FILA.de, FILA.ate), sortear(0.9, 1.1), 0.15));
            }
            for (let i = 0; i < MATA.porLado; i++) mata.push(planta(...naBeira(MATA, qualLado), sortear(0.95, 1.25), 0.3));
        }
        // Embaralhadas, para a ordem das espécies não se repetir a cada canteiro.
        const todas = [...fila, ...mata].map(arvore => [sortear(), livre(arvore) ? arvore : null]).sort(([a], [b]) => a - b);
        arvores.forEach((especie, tipo) => por(especie, todas.filter((_, i) => i % arvores.length === tipo).map(([, arvore]) => arvore)));
        plantados.set(numero, fila.filter(livre));

        const varias = (medida, tamanho, afunda) => Array.from({ length: medida.total / 2 }, () => planta(...naBeira(medida), sortear(...tamanho), afunda));
        for (const especie of moitas) por(especie, varias(MOITAS, [0.85, 1.3]).map(moita => naVista(moita) ? null : moita));
        for (const especie of pedras) por(especie, varias(PEDRAS, [0.35, 0.65]));
        por(capim, Array.from({ length: CAPIM.total }, (_, i) =>
            planta(...naBeira(i % 3 ? { de: CAPIM.de, ate: 10.5 } : CAPIM), sortear(0.5, 0.85))));
        const grupos = Array.from({ length: FLORES.grupos }, () => naBeira(FLORES));
        flores.forEach((especie, tipo) => por(especie, Array.from({ length: especie.porCanteiro }, (_, i) => {
            const [s, lateral] = grupos[(i % 3) * 4 + tipo];
            return planta(Math.max(0, s + sortear(-1.1, 1.1)), lateral + Math.sign(lateral) * sortear(0, 1.6), sortear(0.85, 1.1));
        })));
        for (const especie of bichinhos) por(especie, Array.from({ length: especie.vagas }, () => {
            const bichinho = planta(...naBeira(especie), sortear(0.9, 1.1), especie.voo ? -sortear(...especie.voo) : 0);
            return sortear() < especie.chance ? bichinho : null;
        }));
    }

    function sombrear(primeiro) {
        sombreado = primeiro;
        const lugares = Array.from({ length: SOMBRA_EM }, (_, i) => plantados.get(primeiro + i) ?? []).flat();
        for (const malha of sombras) {
            malha.count = lugares.length;
            lugares.forEach((arvore, i) => escrever(malha, i, { ...arvore, espelho: 1 }));
            malha.instanceMatrix.needsUpdate = true;
        }
    }

    function atualizar(s, visao, pista, lugarEm) {
        while (comecoDe(primeiro + 1) <= s - ATRAS) primeiro++;
        let ultimo = primeiro;
        while (ultimo < primeiro + GUARDADOS - 1 && comecoDe(ultimo + 1) <= s + visao + NA_NEVOA) ultimo++;
        for (const numero of plantados.keys()) if (numero < primeiro) plantados.delete(numero);
        let mudou = false;
        for (let numero = primeiro; numero <= ultimo; numero++) {
            if (plantados.has(numero)) continue;
            plantar(numero, pista, lugarEm);
            mudou = true;
        }
        tudoNovo = false;
        if (mudou || primeiro !== sombreado) sombrear(primeiro);
    }

    // As poses se alternam em todos os da espécie ao mesmo tempo: não pesa mais com mais bichos.
    function animar(tempo) {
        for (const { material, quadros, porSegundo } of bichinhos) material.map = quadros[Math.floor(tempo * porSegundo) % quadros.length];
    }

    // Pista nova: some tudo o que foi plantado na anterior.
    function limpar(pista) {
        plantados.clear();
        [primeiro, sombreado] = [0, -1];
        origem = Math.round(Math.abs(pista.ponto(400).x) * 1000);
        tudoNovo = true;
        for (const { instanceMatrix } of especies) {
            instanceMatrix.array.fill(0);
            instanceMatrix.clearUpdateRanges();
            instanceMatrix.needsUpdate = true;
        }
    }

    // Uma árvore só, fora dos canteiros, para a tela inicial.
    const criarArvoreSolta = () => new Mesh(...modelos[0].figura);

    return { grupo, cervoVisto, atualizar, animar, limpar, criarArvoreSolta };
}
