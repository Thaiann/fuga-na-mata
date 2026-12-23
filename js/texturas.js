// Texturas do cenário, pintadas em código. As de chão, casca e pedra se repetem sem emenda.

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../bibliotecas/three/three.module.js';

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

export function texturaDeCasca() {
    const [tela, ctx] = criarTela(512);
    const [ruido, fino] = [criarRuido(31, 4, 5), criarRuido(32, 16, 3)];
    preencher(tela, ctx, [0x2c1a10, 0x4d3020, 0x75492c, 0x9a663c, 0xbd8a54], (x, y) => {
        const torto = x + ruido(x, y) * 0.12;
        const sulco = Math.abs(Math.sin((torto * 9 + ruido(torto, y * 0.5) * 1.5) * Math.PI));
        return 0.15 + sulco ** 0.7 * 0.55 + (fino(x * 2, y * 0.25) - 0.5) * 0.7;
    });
    return virarTextura(tela);
}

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
export function texturaDeFolhas() {
    const [tela, ctx] = criarTela(256);
    const sortear = criarSorteio(61);
    for (let i = 0; i < 190; i++) {
        const [angulo, longe] = [sortear(0, Math.PI * 2), Math.sqrt(sortear()) * 100];
        const tamanho = sortear(11, 20);
        const luz = 34 + i / 190 * 40 + sortear(-7, 7);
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

export function texturaDeCeu() {
    const [tela, ctx] = criarTela(2048, 1024);
    const sortear = criarSorteio(82);
    const fundo = ctx.createLinearGradient(0, 0, 0, 1024);
    for (const [parada, tinta] of [[0, '#1767c9'], [0.45, '#3f9ae6'], [0.75, '#8fd0f4'], [1, '#d8f0f4']]) fundo.addColorStop(parada, tinta);
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, 2048, 1024);
    // Cada nuvem: bolas de sombra azulada e, por cima e mais para o alto, bolas claras.
    for (let n = 0; n < 11; n++) {
        const [x, y, largura] = [sortear(0, 2048), sortear(200, 840), sortear(80, 210)];
        const bolas = Array.from({ length: 34 }, () => {
            const lado = sortear(-1, 1);
            return [x + lado * largura, y - sortear(0, 1) * (1 - lado * lado) * largura * 0.42, sortear(0.12, 0.26) * largura * (1.15 - Math.abs(lado) * 0.7)];
        });
        for (const [dy, escala, tinta] of [[10, 1.04, '#9cc3e6'], [0, 0.96, '#d6e9f7'], [-9, 0.8, '#ffffff']]) {
            ctx.fillStyle = tinta;
            for (const [bx, by, raio] of bolas) for (const volta of [-2048, 0, 2048]) {      // sem emenda na volta do céu
                ctx.beginPath();
                ctx.arc(bx + volta, by + dy, raio * escala, 0, 7);
                ctx.fill();
            }
        }
    }
    return virarTextura(tela, false);
}

// Mancha redonda e macia (partículas) e facho de luz que some nas bordas.
export function texturaDeBrilho() {
    const [tela, ctx] = criarTela(64);
    const brilho = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    brilho.addColorStop(0, 'rgba(255, 255, 255, 1)');
    brilho.addColorStop(0.3, 'rgba(255, 255, 255, 0.6)');
    brilho.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = brilho;
    ctx.fillRect(0, 0, 64, 64);
    return virarTextura(tela, false);
}

export function texturaDeFacho() {
    const [tela, ctx] = criarTela(128, 256);
    const imagem = ctx.createImageData(128, 256);
    const ruido = criarRuido(91, 5, 3);
    for (let y = 0, q = 0; y < 256; y++) for (let x = 0; x < 128; x++, q += 4) {
        const lados = Math.sin(x / 127 * Math.PI) ** 2;
        const pontas = Math.sin(Math.min(1, y / 255) * Math.PI) ** 0.8;
        const valor = lados * pontas * (0.35 + ruido(x / 128, 0.3) * 0.9) * 255;
        imagem.data.set([valor, valor, valor, 255], q);
    }
    ctx.putImageData(imagem, 0, 0);
    return virarTextura(tela, false);
}
