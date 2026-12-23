// Os efeitos do jogo, criados em código: cada um é uma receita de notas e chiados. Quem decide a hora é o js/escuta.js.
//
// saida: { ctx, destino }. quando: no relógio do ctx, em segundos. tom: em Hz; numa lista, o som passa por todos os valores.

const MUDO = 0.0001;                     // a queda exponencial não chega a zero
const chiados = new WeakMap();           // um por contexto: dois segundos de ruído, reaproveitados

export const sortear = (de, ate) => de + Math.random() * (ate - de);
const lista = valor => Array.isArray(valor) ? valor : [valor];

export function ruido(ctx) {
    if (!chiados.has(ctx)) {
        const amostras = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const dados = amostras.getChannelData(0);
        for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
        chiados.set(ctx, amostras);
    }
    return chiados.get(ctx);
}

function percorrer(parametro, valores, quando, dura) {
    parametro.setValueAtTime(valores[0], quando);
    valores.slice(1).forEach((valor, i) => parametro.exponentialRampToValueAtTime(valor, quando + dura * (i + 1) / (valores.length - 1)));
}

// Sobe em "ataque" segundos e cai até o fim. treme: vezes por segundo em que o volume oscila.
function envelope({ ctx, destino }, quando, { dura, volume, ataque = 0.004, treme = 0 }) {
    const ganho = ctx.createGain();
    ganho.gain.setValueAtTime(0, quando);
    ganho.gain.linearRampToValueAtTime(volume, quando + ataque);
    ganho.gain.exponentialRampToValueAtTime(MUDO, quando + dura);
    ganho.connect(destino);
    if (!treme) return ganho;
    const [tremor, onda, fundo] = [ctx.createGain(), ctx.createOscillator(), ctx.createGain()];
    tremor.gain.value = 0.55;
    fundo.gain.value = 0.45;
    onda.frequency.value = treme;
    onda.connect(fundo).connect(tremor.gain);
    onda.start(quando);
    onda.stop(quando + dura);
    tremor.connect(ganho);
    return tremor;
}

// vibra: [vezes por segundo, Hz para cada lado]. abafa: corta os agudos acima disso.
export function nota(saida, quando, { onda = 'sine', tom, dura, vibra, abafa, ...forma }) {
    const { ctx } = saida;
    const voz = ctx.createOscillator();
    voz.type = onda;
    percorrer(voz.frequency, lista(tom), quando, dura);
    let ponta = voz;
    if (abafa) {
        const filtro = ctx.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.value = abafa;
        ponta = voz.connect(filtro);
    }
    ponta.connect(envelope(saida, quando, { dura, ...forma }));
    if (vibra) {
        const [balanco, quanto] = [ctx.createOscillator(), ctx.createGain()];
        [balanco.frequency.value, quanto.gain.value] = vibra;
        balanco.connect(quanto).connect(voz.frequency);
        balanco.start(quando);
        balanco.stop(quando + dura);
    }
    voz.start(quando);
    voz.stop(quando + dura);
}

export function chiado(saida, quando, { filtro = 'bandpass', tom, foco = 1, dura, ...forma }) {
    const { ctx } = saida;
    const [fonte, peneira] = [ctx.createBufferSource(), ctx.createBiquadFilter()];
    fonte.buffer = ruido(ctx);
    fonte.loop = true;
    peneira.type = filtro;
    peneira.Q.value = foco;
    percorrer(peneira.frequency, lista(tom), quando, dura);
    fonte.connect(peneira).connect(envelope(saida, quando, { dura, ...forma }));
    fonte.start(quando, Math.random() * 1.5);
    fonte.stop(quando + dura);
}

const folhas = (saida, quando, volume, vezes = 4) => {
    for (let i = 0; i < vezes; i++) {
        chiado(saida, quando + i * 0.055 + sortear(0, 0.02), { tom: sortear(2800, 5200), foco: 0.9, dura: 0.12, volume: volume * sortear(0.6, 1), ataque: 0.012 });
    }
};

const espirrar = (saida, quando, volume) => {
    chiado(saida, quando, { tom: [2600, 700], foco: 0.6, dura: 0.5, volume, ataque: 0.01 });
    nota(saida, quando, { tom: [320, 90], dura: 0.2, volume: volume * 0.8 });
    for (let i = 0; i < 6; i++) {
        const tom = sortear(500, 1200);
        nota(saida, quando + 0.12 + i * 0.06 + sortear(0, 0.03), { tom: [tom, tom * 1.7], dura: 0.07, volume: volume * 0.3 });
    }
};

const rugir = (saida, quando, { tom, dura, volume, abafa = 900, treme = 27 }) => {
    nota(saida, quando, { onda: 'sawtooth', tom, dura, volume, abafa, treme, ataque: 0.08 });
    chiado(saida, quando, { tom: [500, 900, 400], foco: 0.8, dura, volume: volume * 0.5, treme, ataque: 0.08 });
};

// O "tóin" cômico, que toda batida tem no fim, com os passarinhos da tontura.
const ficarTonto = (saida, quando) => {
    nota(saida, quando, { onda: 'triangle', tom: [620, 190], dura: 0.42, volume: 0.2, vibra: [17, 45] });
    [1568, 1976, 1760, 2093, 1568].forEach((tom, i) => {
        nota(saida, quando + 0.42 + i * 0.17, { tom: [tom, tom * 1.12], dura: 0.1, volume: 0.05, ataque: 0.01 });
    });
};

const BATIDAS = {
    galho(saida, quando) {
        for (const depois of [0, 0.03, 0.075]) chiado(saida, quando + depois, { tom: sortear(1500, 2600), foco: 2.5, dura: 0.06, volume: 0.6, ataque: 0.001 });
        nota(saida, quando, { onda: 'triangle', tom: [260, 110], dura: 0.16, volume: 0.5 });
    },
    laguinho: (saida, quando) => espirrar(saida, quando, 0.42),
    moita(saida, quando) {
        folhas(saida, quando, 0.5, 6);
        nota(saida, quando, { tom: [170, 70], dura: 0.2, volume: 0.5 });
    },
    bicho(saida, quando) {
        nota(saida, quando, { tom: [190, 80], dura: 0.18, volume: 0.45 });
        nota(saida, quando + 0.05, { onda: 'triangle', tom: [1100, 2100, 1500], dura: 0.16, volume: 0.2 });
    },
    coruja(saida, quando) {
        nota(saida, quando, { tom: [210, 90], dura: 0.16, volume: 0.4 });
        for (let i = 0; i < 4; i++) chiado(saida, quando + i * 0.08, { tom: [900, 400], foco: 0.8, dura: 0.08, volume: 0.35, ataque: 0.02 });
        nota(saida, quando + 0.06, { onda: 'triangle', tom: [500, 900, 420], dura: 0.3, volume: 0.22, vibra: [24, 40] });
    },
};

export const EFEITOS = {
    casco(saida, quando, { casco = 0, mato = false, velocidade = 44 } = {}) {
        const forca = [0.8, 0.65, 1][casco] * sortear(0.85, 1);
        const tom = [150, 170, 125][casco] * (1 + Math.min(1, (velocidade - 44) / 150) * 0.35);
        nota(saida, quando, { tom: [tom * 1.5, tom * 0.7], dura: 0.075, volume: 0.28 * forca, ataque: 0.002 });
        if (mato) chiado(saida, quando, { tom: sortear(2500, 4200), foco: 0.7, dura: 0.1, volume: 0.13 * forca, ataque: 0.012 });
        else chiado(saida, quando, { tom: 850, foco: 1.2, dura: 0.035, volume: 0.17 * forca, ataque: 0.001 });
    },
    pulo(saida, quando) {
        nota(saida, quando, { onda: 'triangle', tom: [270, 640], dura: 0.2, volume: 0.22, ataque: 0.01 });
        chiado(saida, quando, { tom: [700, 2200], foco: 0.8, dura: 0.2, volume: 0.08, ataque: 0.04 });
    },
    pouso(saida, quando, { mato = false } = {}) {
        nota(saida, quando, { tom: [200, 75], dura: 0.13, volume: 0.36, ataque: 0.002 });
        if (mato) folhas(saida, quando, 0.18, 3);
        else chiado(saida, quando, { tom: [1100, 500], foco: 0.7, dura: 0.12, volume: 0.13 });
    },
    agachada(saida, quando) {
        nota(saida, quando, { onda: 'triangle', tom: [480, 210], dura: 0.15, volume: 0.17, ataque: 0.01 });
        chiado(saida, quando, { tom: [1800, 700], foco: 0.8, dura: 0.2, volume: 0.1, ataque: 0.02 });
    },
    mergulho(saida, quando) {
        nota(saida, quando, { onda: 'triangle', tom: [760, 200], dura: 0.17, volume: 0.17, ataque: 0.01 });
        chiado(saida, quando, { tom: [2600, 700], foco: 0.8, dura: 0.17, volume: 0.1, ataque: 0.02 });
    },
    batida(saida, quando, { tipo = 'moita', ultima = false } = {}) {
        BATIDAS[tipo]?.(saida, quando);
        if (!ultima) ficarTonto(saida, quando + 0.14);
    },
    coruja(saida, quando) {
        nota(saida, quando, { tom: [400, 440, 415], dura: 0.17, volume: 0.3, ataque: 0.03 });
        nota(saida, quando, { tom: [800, 880, 830], dura: 0.17, volume: 0.08, ataque: 0.03 });
        nota(saida, quando + 0.21, { tom: [390, 450, 350], dura: 0.42, volume: 0.34, ataque: 0.05, vibra: [9, 9] });
        nota(saida, quando + 0.21, { tom: [780, 900, 700], dura: 0.42, volume: 0.1, ataque: 0.05 });
    },
    rosnado(saida, quando, { perto = 0.5 } = {}) {
        rugir(saida, quando, { tom: [82, 105 + 25 * perto, 68], dura: 0.75 + 0.25 * perto, volume: 0.2 + 0.2 * perto });
    },
    // O rugido de vitória da onça, o bocejo descendo, a mordida que não machuca ninguém e, com recorde, a festa.
    captura(saida, quando, { recorde = false } = {}) {
        rugir(saida, quando + 0.12, { tom: [95, 215, 185, 70], dura: 1.35, volume: 0.42, abafa: 1700, treme: 24 });
        rugir(saida, quando + 0.14, { tom: [142, 318, 270, 104], dura: 1.2, volume: 0.2, abafa: 2400, treme: 31 });
        [392, 370, 349].forEach((tom, i) => {
            nota(saida, quando + 1.35 + i * 0.27, { onda: 'sawtooth', tom, dura: 0.25, volume: 0.17, abafa: 1300, ataque: 0.03 });
        });
        nota(saida, quando + 2.16, { onda: 'sawtooth', tom: [330, 322, 262], dura: 0.95, volume: 0.19, abafa: 1200, ataque: 0.04, vibra: [6, 9] });
        if (recorde) EFEITOS.festa(saida, quando + 3);
    },
    recorde(saida, quando) {
        [784, 988, 1175, 1568].forEach((tom, i) => nota(saida, quando + i * 0.07, { onda: 'triangle', tom, dura: 0.28, volume: 0.17 }));
    },
    festa(saida, quando) {
        for (const [depois, tom, dura] of [[0, 523, 0.16], [0.13, 659, 0.16], [0.26, 784, 0.16], [0.39, 1047, 0.3], [0.62, 784, 0.16], [0.75, 1047, 0.8]]) {
            nota(saida, quando + depois, { onda: 'triangle', tom, dura, volume: 0.24, ataque: 0.01 });
            nota(saida, quando + depois, { tom: tom * 1.5, dura, volume: 0.09, ataque: 0.01 });
        }
    },

    // O susto
    folhas: (saida, quando) => folhas(saida, quando, 0.42, 9),
    bote(saida, quando) {
        rugir(saida, quando, { tom: [110, 230, 120], dura: 0.8, volume: 0.4, abafa: 1400, treme: 32 });
        nota(saida, quando + 0.08, { onda: 'triangle', tom: [700, 1500, 1250], dura: 0.24, volume: 0.2, vibra: [28, 70], ataque: 0.01 });
    },
    disparada(saida, quando) {
        for (let i = 0; i < 6; i++) nota(saida, quando + i * 0.055, { tom: [300 + i * 25, 130], dura: 0.06, volume: 0.22 });
        chiado(saida, quando + 0.25, { tom: [600, 2600], foco: 1, dura: 0.35, volume: 0.2, ataque: 0.1 });
    },
    tchibum: (saida, quando) => espirrar(saida, quando, 0.6),
    sacudida(saida, quando) {
        for (let i = 0; i < 10; i++) chiado(saida, quando + i * 0.085, { tom: sortear(1800, 3600), foco: 0.9, dura: 0.08, volume: 0.46 * (1 - i * 0.07), ataque: 0.02 });
    },

    // As telas
    botao(saida, quando) {
        nota(saida, quando, { onda: 'triangle', tom: [520, 700], dura: 0.09, volume: 0.24 });
        chiado(saida, quando, { tom: 1500, foco: 2, dura: 0.025, volume: 0.12, ataque: 0.001 });
    },
    numero: (saida, quando) => nota(saida, quando, { onda: 'triangle', tom: 587, dura: 0.16, volume: 0.28 }),
    valendo(saida, quando) {
        nota(saida, quando, { onda: 'triangle', tom: 1175, dura: 0.4, volume: 0.26 });
        nota(saida, quando, { tom: 880, dura: 0.4, volume: 0.12 });
    },
};
