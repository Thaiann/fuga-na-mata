// Texturas do cenário, pintadas em código. As de chão, casca e pedra se repetem sem emenda.

import { CanvasTexture, NearestFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace } from '../bibliotecas/three/three.module.js';

export function criarSorteio(semente) {
    let a = semente >>> 0;
    const sortear = (de = 0, ate = 1) => {
        a = a + 0x6d2b79f5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return de + (ate - de) * ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return sortear;
}

// Ruído suave de 0 a 1 que se repete a cada volta (x e y de 0 a 1), somando camadas cada vez mais finas.
// Roda milhões de vezes na abertura do jogo: por isso não cria listas a cada ponto.
export function criarRuido(semente, celulas = 4, camadas = 5) {
    const sortear = criarSorteio(semente);
    const grades = Array.from({ length: camadas }, (_, i) => {
        const n = celulas * 2 ** i;
        return { n, valores: Float32Array.from({ length: n * n }, () => sortear()) };
    });
    return (x, y) => {
        x -= Math.floor(x);
        y -= Math.floor(y);
        let soma = 0;
        let peso = 1;
        let total = 0;
        for (let g = 0; g < camadas; g++) {
            const { n, valores } = grades[g];
            const px = x * n;
            const py = y * n;
            const i = Math.min(px | 0, n - 1);
            const j = Math.min(py | 0, n - 1);
            const fx = px - i;
            const fy = py - j;
            const linha = j * n;
            const i2 = i + 1 === n ? 0 : i + 1;
            const linha2 = j + 1 === n ? 0 : linha + n;
            const u = fx * fx * (3 - 2 * fx);
            const v = fy * fy * (3 - 2 * fy);
            const cima = valores[linha + i] * (1 - u) + valores[linha + i2] * u;
            const baixo = valores[linha2 + i] * (1 - u) + valores[linha2 + i2] * u;
            soma += (cima * (1 - v) + baixo * v) * peso;
            total += peso;
            peso *= 0.55;
        }
        return soma / total;
    };
}

function criarTela(largura, altura = largura) {
    const tela = document.createElement('canvas');
    [tela.width, tela.height] = [largura, altura];
    return [tela, tela.getContext('2d')];
}

function virarTextura(tela, repete = true) {
    const textura = new CanvasTexture(tela);
    textura.colorSpace = SRGBColorSpace;
    textura.anisotropy = 8;
    if (repete) textura.wrapS = textura.wrapT = RepeatWrapping;
    return textura;
}

// A mesma textura com poucos pontos quadrados e poucos tons, como nos bichos.
export function pixelar(textura, lado, tons = 9) {
    const [tela, ctx] = criarTela(lado);
    ctx.imageSmoothingEnabled = false;       // a média dos pontos apagaria as folhas do capim e as pedrinhas
    ctx.drawImage(textura.image, 0, 0, lado, lado);
    const imagem = ctx.getImageData(0, 0, lado, lado);
    const { data } = imagem;
    for (let q = 0; q < data.length; q += 4) {
        const luz = Math.max(data[q], data[q + 1], data[q + 2], 1);
        const escala = Math.round(luz / 255 * tons) / tons * 255 / luz;
        for (let c = 0; c < 3; c++) data[q + c] *= escala;
    }
    ctx.putImageData(imagem, 0, 0);
    const nova = virarTextura(tela);
    nova.magFilter = NearestFilter;
    return nova;
}

const rgb = hexadecimal => [hexadecimal >> 16, hexadecimal >> 8 & 255, hexadecimal & 255];

// Pinta cada ponto com uma escala de cores, conforme um valor de 0 a 1.
function preencher(tela, ctx, cores, valorEm) {
    const imagem = ctx.createImageData(tela.width, tela.height);
    const { data, width, height } = imagem;
    const escala = cores.map(rgb);
    for (let y = 0, q = 0; y < height; y++) for (let x = 0; x < width; x++, q += 4) {
        const t = Math.max(0, Math.min(0.9999, valorEm(x / width, y / height))) * (escala.length - 1);
        const i = Math.floor(t);
        const de = escala[i];
        const ate = escala[i + 1];
        for (let c = 0; c < 3; c++) data[q + c] = de[c] + (ate[c] - de[c]) * (t - i);
        data[q + 3] = 255;
    }
    ctx.putImageData(imagem, 0, 0);
}

// O mesmo, pintado na metade do tamanho e ampliado: quatro vezes mais rápido, e só some o que já era suave.
function preencherSuave(tela, ctx, cores, valorEm) {
    const [menor, pincel] = criarTela(tela.width / 2, tela.height / 2);
    preencher(menor, pincel, cores, valorEm);
    ctx.drawImage(menor, 0, 0, tela.width, tela.height);
}

// Desenha também do outro lado quando passa da borda, para a repetição não mostrar emenda.
function comVolta(ctx, tamanho, x, y, desenhar) {
    for (const dx of [-tamanho, 0, tamanho]) for (const dy of [-tamanho, 0, tamanho]) {
        if (x + dx < -40 || x + dx > tamanho + 40 || y + dy < -40 || y + dy > tamanho + 40) continue;
        ctx.save();
        ctx.translate(x + dx, y + dy);
        desenhar();
        ctx.restore();
    }
}

const contraste = (valor, forca) => (valor - 0.5) * forca + 0.5;

export function texturaDeGrama() {
    const [tela, ctx] = criarTela(1024);
    const [ruido, sortear] = [criarRuido(11, 4, 6), criarSorteio(12)];
    preencherSuave(tela, ctx, [0x1d5a22, 0x2f7d2a, 0x479a30, 0x6cb53a, 0x92c94a], (x, y) => contraste(ruido(x, y), 2.1));
    ctx.lineCap = 'round';
    for (let i = 0; i < 16000; i++) {
        const [x, y] = [sortear(0, 1024), sortear(0, 1024)];
        const claro = contraste(ruido(x / 1024, y / 1024), 2.1) + sortear(-0.35, 0.35);
        const [alto, vira] = [sortear(5, 13), sortear(-4, 4)];
        ctx.strokeStyle = `hsla(${sortear(88, 118)}, ${sortear(48, 66)}%, ${18 + claro * 30}%, 0.75)`;
        ctx.lineWidth = sortear(1, 2.2);
        comVolta(ctx, 1024, x, y, () => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(vira * 0.3, -alto * 0.6, vira, -alto);
            ctx.stroke();
        });
    }
    return virarTextura(tela);
}

export function texturaDeTerra() {
    const [tela, ctx] = criarTela(1024);
    const [ruido, sortear] = [criarRuido(21, 4, 6), criarSorteio(22)];
    preencherSuave(tela, ctx, [0x7a4f2c, 0x9c6a3c, 0xb98650, 0xcfa069, 0xe0b981], (x, y) => contraste(ruido(x, y), 1.9));
    for (let i = 0; i < 1500; i++) {
        const [x, y, raio] = [sortear(0, 1024), sortear(0, 1024), sortear(1.5, i % 12 ? 5 : 13)];
        const [giro, achatado, luz] = [sortear(0, 3), sortear(0.55, 0.9), sortear(48, 70)];
        comVolta(ctx, 1024, x, y, () => {
            ctx.rotate(giro);
            ctx.scale(1, achatado);
            const disco = (dx, dy, r, estilo) => {
                ctx.fillStyle = estilo;
                ctx.beginPath();
                ctx.arc(dx, dy, r, 0, 7);
                ctx.fill();
            };
            disco(raio * 0.25, raio * 0.35, raio * 1.1, 'rgba(60, 34, 16, 0.5)');
            disco(0, 0, raio, `hsl(32, 26%, ${luz}%)`);
            disco(-raio * 0.25, -raio * 0.3, raio * 0.55, `hsl(38, 34%, ${luz + 13}%)`);
        });
    }
    return virarTextura(tela);
}

// A floresta e os obstáculos usam a mesma: é pintada uma vez só.
const umaVez = pintar => {
    let textura;
    return () => textura ??= pintar();
};

export const texturaDeCasca = umaVez(() => {
    const [tela, ctx] = criarTela(512);
    const [ruido, fino] = [criarRuido(31, 4, 5), criarRuido(32, 16, 3)];
    preencher(tela, ctx, [0x2c1a10, 0x4d3020, 0x75492c, 0x9a663c, 0xbd8a54], (x, y) => {
        const torto = x + ruido(x, y) * 0.12;
        const sulco = Math.abs(Math.sin((torto * 9 + ruido(torto, y * 0.5) * 1.5) * Math.PI));
        return 0.15 + sulco ** 0.7 * 0.55 + (fino(x * 2, y * 0.25) - 0.5) * 0.7;
    });
    return virarTextura(tela);
});

export function texturaDePedra() {
    const [tela, ctx] = criarTela(512);
    const [ruido, veio] = [criarRuido(41, 4, 6), criarRuido(42, 5, 4)];
    preencher(tela, ctx, [0x3a3f42, 0x62696a, 0x868c88, 0xa9aca2, 0xc9c8b8], (x, y) =>
        contraste(ruido(x, y), 1.9) - Math.max(0, 0.05 - Math.abs(veio(x, y) - 0.5)) * 7);
    return virarTextura(tela);
}

// Ruído cinza para recortar a beira da trilha.
export function texturaDeRuido() {
    const [tela, ctx] = criarTela(256);
    const ruido = criarRuido(51, 6, 4);
    preencher(tela, ctx, [0x000000, 0xffffff], (x, y) => contraste(ruido(x, y), 1.8));
    return virarTextura(tela);
}

// Um ramo cheio de folhas, em fundo transparente.
// Folhas graúdas, para ainda parecerem folhas em pixel art.
export function texturaDeFolhas() {
    const [tela, ctx] = criarTela(256);
    const sortear = criarSorteio(61);
    const quantas = 46;
    for (let i = 0; i < quantas; i++) {
        const [angulo, longe] = [sortear(0, Math.PI * 2), Math.sqrt(sortear()) * 100];
        const tamanho = sortear(23, 42);
        const luz = 34 + i / quantas * 40 + sortear(-7, 7);
        ctx.save();
        ctx.translate(128 + Math.cos(angulo) * longe, 128 + Math.sin(angulo) * longe);
        ctx.rotate(angulo + sortear(-0.9, 0.9));
        const folha = escala => {
            ctx.beginPath();
            ctx.moveTo(-tamanho * escala, 0);
            ctx.quadraticCurveTo(0, -tamanho * 0.72 * escala, tamanho * escala, 0);
            ctx.quadraticCurveTo(0, tamanho * 0.72 * escala, -tamanho * escala, 0);
            ctx.fill();
        };
        ctx.fillStyle = `hsl(0, 0%, ${luz * 0.55}%)`;
        folha(1.12);
        ctx.fillStyle = `hsl(0, 0%, ${luz + 20}%)`;
        folha(0.92);
        ctx.restore();
    }
    return virarTextura(tela, false);
}

export function texturaDeCapim() {
    const [tela, ctx] = criarTela(128);
    const sortear = criarSorteio(71);
    for (let i = 0; i < 34; i++) {
        const [x, alto, largo] = [sortear(22, 106), sortear(55, 122), sortear(3, 6)];
        const ponta = x + (x - 64) * 0.45 + sortear(-12, 12);
        ctx.fillStyle = `hsl(0, 0%, ${sortear(58, 100)}%)`;
        ctx.beginPath();
        ctx.moveTo(x - largo, 128);
        ctx.quadraticCurveTo(x - largo * 0.6, 128 - alto * 0.6, ponta, 128 - alto);
        ctx.quadraticCurveTo(x + largo, 128 - alto * 0.5, x + largo, 128);
        ctx.fill();
    }
    return virarTextura(tela, false);
}

export function texturaDeFlor() {
    const [tela, ctx] = criarTela(64);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
        const angulo = i / 5 * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(32 + Math.cos(angulo) * 14, 32 + Math.sin(angulo) * 14, 11, 0, 7);
        ctx.fill();
    }
    ctx.fillStyle = '#ffc832';
    ctx.beginPath();
    ctx.arc(32, 32, 9, 0, 7);
    ctx.fill();
    return virarTextura(tela, false);
}

// O céu guarda números, e não cores, porque elas mudam ao longo do dia (js/bosque.js). Vermelho: o tom da nuvem, da
// sombra ao claro; verde: onde há nuvem; azul: estrelas.
export function texturaDeCeu() {
    const [tela, ctx] = criarTela(2048, 1024);
    const sortear = criarSorteio(82);
    const sortearEstrela = criarSorteio(83);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 2048, 1024);
    for (let n = 0; n < 420; n++) {
        const lado = sortearEstrela() < 0.12 ? 4 : sortearEstrela() < 0.5 ? 3 : 2;
        ctx.fillStyle = `rgb(0, 0, ${Math.round(sortearEstrela(110, 255))})`;
        ctx.fillRect(Math.floor(sortearEstrela(0, 2044)), Math.floor(sortearEstrela(0, 900)), lado, lado);
    }
    // Cada nuvem: bolas de sombra azulada e, por cima e mais para o alto, bolas claras.
    for (let n = 0; n < 11; n++) {
        const [x, y, largura] = [sortear(0, 2048), sortear(200, 840), sortear(80, 210)];
        const bolas = Array.from({ length: 34 }, () => {
            const lado = sortear(-1, 1);
            return [x + lado * largura, y - sortear(0, 1) * (1 - lado * lado) * largura * 0.42, sortear(0.12, 0.26) * largura * (1.15 - Math.abs(lado) * 0.7)];
        });
        for (const [dy, escala, tinta] of [[10, 1.04, '#00ff00'], [0, 0.96, '#96ff00'], [-9, 0.8, '#ffff00']]) {
            ctx.fillStyle = tinta;
            for (const [bx, by, raio] of bolas) for (const volta of [-2048, 0, 2048]) {      // sem emenda na volta do céu
                ctx.beginPath();
                ctx.arc(bx + volta, by + dy, raio * escala, 0, 7);
                ctx.fill();
            }
        }
    }
    const textura = virarTextura(tela, false);
    textura.colorSpace = NoColorSpace;
    return textura;
}

// Lua cheia em pixel art, com crateras.
export function texturaDeLua() {
    const LADO = 40;
    const [tela, ctx] = criarTela(LADO);
    const crateras = [[-0.35, -0.3, 0.24], [0.3, 0.1, 0.3], [-0.2, 0.45, 0.18], [0.35, -0.5, 0.14], [-0.6, 0.15, 0.12]];
    for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
        const [x, y] = [i, j].map(ponto => (ponto + 0.5) / LADO * 2 - 1);
        if (Math.hypot(x, y) > 0.98) continue;
        const naCratera = crateras.some(([cx, cy, raio]) => Math.hypot(x - cx, y - cy) < raio);
        ctx.fillStyle = naCratera ? '#d5d9e6' : Math.hypot(x + 0.25, y + 0.25) > 0.95 ? '#dfe3ee' : '#fffbe6';
        ctx.fillRect(i, j, 1, 1);
    }
    const textura = virarTextura(tela, false);
    textura.magFilter = NearestFilter;
    return textura;
}

// Laguinho visto de cima, em pixel art: barro na margem, beira clara, água em degraus de azul e vitórias-régias.
// margem: até onde o barro vai, com a água em 1.
export function texturaDeLaguinho(semente, largura, altura, margem) {
    const [tela, ctx] = criarTela(largura, altura);
    const sortear = criarSorteio(semente);
    const [torto, onda] = [criarRuido(semente, 4, 2), criarRuido(semente + 1, 5, 2)];
    const folhas = [0, 1, 2].map(i => {
        const giro = (i + sortear(-0.25, 0.25)) / 3 * Math.PI * 2 + semente;
        return { x: Math.cos(giro) * 0.6, y: Math.sin(giro) * 0.55, raio: sortear(0.15, 0.2), corte: sortear(0, 6), comFlor: !i };
    });
    const daFolha = (x, y) => {
        for (const { x: meioX, y: meioY, raio, corte, comFlor } of folhas) {
            const [dx, dy] = [x - meioX, y - meioY];
            const d = Math.hypot(dx, dy) / raio;
            if (d > 1.15 || (d > 0.2 && Math.cos(Math.atan2(dy, dx) - corte) > 0.94)) continue;
            if (comFlor && d < 0.5) return d < 0.2 ? 0xffd84a : 0xff9cc4;
            return d > 1 ? 0x14506e : d > 0.8 ? 0x2c7a34 : 0x55b045;
        }
        return null;
    };
    const daAgua = (x, y, longe) => {
        if (longe > 0.95) return 0xd8f6ff;
        if (longe > 0.86) return 0x7fd6f5;
        const brilho = onda(x * 0.35, y * 1.1);
        if (brilho > 0.66) return 0xc4f0ff;
        if (brilho > 0.58) return 0x58bdf0;
        return longe > 0.6 ? 0x2f9be4 : 0x1f7fd0;
    };
    const imagem = ctx.createImageData(largura, altura);
    for (let j = 0, q = 0; j < altura; j++) for (let i = 0; i < largura; i++, q += 4) {
        const [x, y] = [((i + 0.5) / largura * 2 - 1) * margem, ((j + 0.5) / altura * 2 - 1) * margem];
        const longe = Math.hypot(x, y) + (torto(Math.atan2(y, x) / (Math.PI * 2), 0.3) - 0.5) * 0.12;
        const fim = margem * 0.95;
        if (longe > fim) continue;
        const barro = longe > fim - 0.03 ? 0x3a2414 : torto(x * 2, y * 2) > 0.55 ? 0x8a6238 : 0x67452a;
        imagem.data.set([...rgb(longe > 1 ? barro : daFolha(x, y) ?? daAgua(x, y, longe)), 255], q);
    }
    ctx.putImageData(imagem, 0, 0);
    const textura = virarTextura(tela, false);
    textura.magFilter = NearestFilter;
    return textura;
}
