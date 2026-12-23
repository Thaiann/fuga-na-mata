// A música do jogo: um baião próprio, tocado nota a nota. Calmo na tela inicial; na corrida ganha baixo e percussão;
// com a onça perto, acelera e ganha instrumentos; à noite, a flauta toma o lugar da marimba e tudo fica mais suave.

import { ceuAos } from './ceu.js';
import { chiado, nota } from './efeitos.js';
import { DISTANCIA_VISIVEL } from './perseguicao.js';

const PASSOS = 8;                        // semicolcheias em cada compasso (2/4)
const ANTECEDENCIA = 0.2;                // segundos marcados à frente: um quadro demorado não fura a música
const ANDAMENTO = { calma: 80, corrida: 112, perigo: 150 };      // batidas por minuto
const SUMIR = 0.04;                      // segundos: a troca de música não estala
const REACAO = [0.7, 2];                 // segundos para o perigo entrar e para ir embora

// Um compasso por item, um passo por sinal: nota nova, "-" segura a anterior, "." silêncio.
const A = [
    'G4 . C5 . E5 - D5 C5', 'E5 . G5 - E5 - . .', 'A5 . G5 . F5 - D5 F5', 'E5 - - . C5 . G4 .',
    'A4 . C5 . E5 - D5 C5', 'D5 . F#5 - A5 - . .', 'G5 . F#5 . G5 . E5 .', 'D5 - - - . . G4 A4',
];
const RESPOSTA = [
    'G4 . C5 . E5 - D5 C5', 'E5 . G5 - E5 - . .', 'A5 . G5 . F5 - D5 F5', 'E5 - G5 - C6 - . .',
    'A5 . A5 G5 F5 . D5 .', 'G5 . F5 . E5 . D5 .', 'C5 - - . E5 . C5 .', 'C5 - - - . . . .',
];
const B = [
    'D5 - . D5 F5 - D5 .', 'C5 - . C5 F5 - C5 .', 'E5 . G5 . Bb5 - A5 G5', 'G5 - E5 - . . . .',
    'D5 . F5 . Bb5 - A5 F5', 'A5 . G5 . F5 - C5 .', 'D5 . G5 . B5 . A5 G5', 'G5 - - - F5 . D5 .',
];
// O baixo e as três notas do acorde.
const ACORDES = {
    C: ['C2', 'E4', 'G4', 'C5'], F: ['F2', 'F4', 'A4', 'C5'], G: ['G2', 'D4', 'G4', 'B4'],
    Am: ['A2', 'E4', 'A4', 'C5'], D: ['D2', 'D4', 'F#4', 'A4'], Bb: ['Bb2', 'D4', 'F4', 'Bb4'],
};
const HARMONIA = 'C C F C Am D G G  C C F C F G C C  Bb F C C Bb F G G  C C F C F G C C'.split(/\s+/);

const SEMITOM = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACIDENTE = { '#': 1, b: -1 };
export function tomDe(nome) {
    const [, letra, acidente, oitava] = /^([A-G])([#b]?)(\d)$/.exec(nome);
    return 440 * 2 ** ((SEMITOM[letra] + (ACIDENTE[acidente] ?? 0) - 9) / 12 + Number(oitava) - 4);
}

// Cada passo da melodia: { tom, passos } onde uma nota começa, null no resto.
export const MELODIA = [...A, ...RESPOSTA, ...B, ...RESPOSTA].flatMap(compasso => compasso.split(' ')).map((sinal, i, todos) => {
    if (sinal === '-' || sinal === '.') return null;
    let passos = 1;
    while (todos[i + passos] === '-') passos++;
    return { tom: tomDe(sinal), passos };
});
const TONS = Object.fromEntries(Object.entries(ACORDES).map(([nome, notas]) => [nome, notas.map(tomDe)]));

// De 0 (a onça nem aparece) a 1 (colada no cervo). Aparecer já conta: é o aviso.
export const perigoEm = distancia => distancia > DISTANCIA_VISIVEL ? 0 : 0.35 + 0.65 * (1 - distancia / DISTANCIA_VISIVEL);

export const andamento = (calma, perigo) => calma ? ANDAMENTO.calma : ANDAMENTO.corrida + (ANDAMENTO.perigo - ANDAMENTO.corrida) * perigo;

// O que soa num passo: uma lista de [instrumento, volume, tom, passos]. Só contas.
export function arranjar(passo, { calma = false, perigo = 0, noite = 0 } = {}) {
    const [sons, noCompasso] = [[], passo % PASSOS];
    const tocar = (instrumento, volume, tom, passos) => { if (volume > 0.02) sons.push([instrumento, volume, tom, passos]); };
    const [grave, ...acorde] = TONS[HARMONIA[Math.floor(passo / PASSOS)]];
    const melodia = MELODIA[passo];

    if (calma) {
        if (melodia) tocar('flauta', 0.7, melodia.tom, melodia.passos);
        if (noCompasso % 2 === 0) tocar('marimba', 0.45, acorde[[0, 1, 2, 1][noCompasso / 2]]);
        if (noCompasso === 0) tocar('marimba', 0.5, grave * 2);
        return sons;
    }

    const suave = noite * (1 - 0.7 * perigo);        // com a onça perto, a noite deixa de ser calma
    if (melodia) {
        tocar('marimba', 1 - suave, melodia.tom);
        tocar('flauta', Math.max(0.75 * suave, 0.6 * perigo), melodia.tom * (perigo > suave ? 2 : 1), melodia.passos);
    }
    if ([2, 5, 7].includes(noCompasso)) for (const tom of acorde) tocar('marimba', 0.28 - 0.08 * suave, tom);
    const baixo = { 0: [grave, 3], 3: [grave * 1.5, 3], 6: [grave * 2, 2] }[noCompasso];
    if (baixo) tocar('baixo', 1 - 0.3 * suave, ...baixo);

    // A levada do baião: a zabumba grave no 1 e no "e" seguinte, o bacalhau por cima e o triângulo corrido.
    if (noCompasso === 0 || noCompasso === 3) tocar('zabumba', 1 - 0.6 * suave);
    if (noCompasso === 6) tocar('bacalhau', 0.7 * (1 - 0.8 * suave));
    tocar('triangulo', (noCompasso % 4 === 2 ? 1 : 0.4) * (1 - 0.6 * suave), undefined, noCompasso % 4 === 2 ? 2 : 1);

    if (perigo > 0.1) {
        tocar('ganza', perigo * (noCompasso % 2 ? 0.6 : 1));
        if (noCompasso % 2 === 0) tocar('zabumba', perigo * 0.5);
    }
    // Colada: um grave que sobe e desce meio tom, como passos chegando.
    if (perigo > 0.6) tocar('ameaca', perigo, grave * 2 * (noCompasso % 4 === 3 ? 2 ** (1 / 12) : 1));
    return sons;
}

// dura: segundos que a nota tem até a próxima.
const INSTRUMENTOS = {
    marimba(saida, quando, volume, tom) {
        nota(saida, quando, { tom, dura: 0.42, volume: 0.2 * volume, ataque: 0.003 });
        nota(saida, quando, { tom: tom * 3.93, dura: 0.09, volume: 0.06 * volume, ataque: 0.002 });
    },
    flauta({ ctx, destino }, quando, volume, tom, dura) {
        const [voz, ganho, balanco, quanto] = [ctx.createOscillator(), ctx.createGain(), ctx.createOscillator(), ctx.createGain()];
        const fim = quando + Math.max(0.12, dura * 0.95);
        voz.type = 'triangle';
        voz.frequency.value = tom;
        balanco.frequency.value = 5.2;
        quanto.gain.setValueAtTime(0, quando);
        quanto.gain.linearRampToValueAtTime(tom * 0.008, fim);       // o vibrato só cresce nas notas longas
        ganho.gain.setValueAtTime(0, quando);
        ganho.gain.linearRampToValueAtTime(0.13 * volume, quando + 0.035);
        ganho.gain.setValueAtTime(0.13 * volume, fim - 0.05);
        ganho.gain.linearRampToValueAtTime(0, fim);
        balanco.connect(quanto).connect(voz.frequency);
        voz.connect(ganho).connect(destino);
        for (const fonte of [voz, balanco]) {
            fonte.start(quando);
            fonte.stop(fim);
        }
    },
    baixo(saida, quando, volume, tom, dura) {
        nota(saida, quando, { onda: 'triangle', tom, dura: dura * 1.1, volume: 0.3 * volume, abafa: 700, ataque: 0.008 });
        nota(saida, quando, { tom: tom * 2, dura: dura * 0.8, volume: 0.09 * volume, ataque: 0.008 });     // para a caixinha do celular
    },
    zabumba(saida, quando, volume) {
        nota(saida, quando, { tom: [135, 58], dura: 0.2, volume: 0.32 * volume, ataque: 0.003 });
    },
    bacalhau(saida, quando, volume) {
        chiado(saida, quando, { tom: 1900, foco: 0.8, dura: 0.07, volume: 0.13 * volume, ataque: 0.001 });
    },
    triangulo(saida, quando, volume, tom, dura) {
        nota(saida, quando, { tom: 4650, dura: Math.max(0.06, dura), volume: 0.02 * volume, ataque: 0.001 });
        nota(saida, quando, { tom: 7130, dura: Math.max(0.05, dura * 0.7), volume: 0.012 * volume, ataque: 0.001 });
    },
    ganza(saida, quando, volume) {
        chiado(saida, quando, { filtro: 'highpass', tom: 5200, dura: 0.055, volume: 0.05 * volume, ataque: 0.012 });
    },
    ameaca(saida, quando, volume, tom) {
        nota(saida, quando, { onda: 'sawtooth', tom, dura: 0.13, volume: 0.13 * volume, abafa: 800, ataque: 0.005 });
    },
};

// O final cômico, por baixo do "uá-uá" da captura (js/efeitos.js), que vem depois do rugido: a banda desaba degrau por degrau e, sem recorde,
// fecha com o "tcham-tcham". Com recorde, quem fecha é a festa.
const QUEDA = [[1.35, 'C3', 'E4'], [1.62, 'B2', 'D#4'], [1.89, 'Bb2', 'D4'], [2.16, 'A2', 'C#4']];
const FECHO = [[3.22, 'G2', ['B4', 'D5', 'F5']], [3.46, 'C3', ['C5', 'E5', 'G5']]];

export function criarMusica(ctx, destino) {
    let qual = null;                     // 'calma', 'corrida' ou null, em silêncio
    let deQuem = null;                   // a partida que ela acompanha: outra partida, música do começo
    let saida = null;                    // uma por música: trocar cala o que já estava marcado
    let passo = 0;
    let proximo = 0;
    let perigo = 0;
    let antes = 0;

    function trocar(nova) {
        const agora = ctx.currentTime;
        saida?.destino.gain.setTargetAtTime(0, agora, SUMIR);
        const canal = ctx.createGain();
        canal.connect(destino);
        saida = { ctx, destino: canal };
        [qual, passo, proximo, perigo, antes] = [nova, 0, agora + 0.08, 0, agora];
    }

    return {
        // partida: de onde vêm o tempo (dia ou noite) e a distância da onça. No susto, silêncio: a corrida entra de surpresa.
        atualizar(partida, tela) {
            if (tela === 'pausa') return;            // continua de onde parou
            const pedida = { inicio: 'calma', corrida: 'corrida', contagem: 'corrida' }[tela] ?? null;
            if (pedida !== qual || (pedida && partida !== deQuem)) trocar(pedida);
            deQuem = partida;
            if (!qual) return;
            const agora = ctx.currentTime;
            const alvo = perigoEm(partida.distancia);
            perigo += (alvo - perigo) * (1 - Math.exp((antes - agora) / REACAO[Number(alvo < perigo)]));
            antes = agora;
            if (proximo < agora) proximo = agora + 0.03;       // depois da pausa ou de um engasgo, sem atropelar
            const calma = qual === 'calma';
            const { noite } = ceuAos(partida.tempo);
            while (proximo < agora + ANTECEDENCIA) {
                const dura = 15 / andamento(calma, perigo);
                for (const [nome, volume, tom, passos = 1] of arranjar(passo, { calma, perigo, noite })) {
                    INSTRUMENTOS[nome](saida, proximo, volume, tom, passos * dura);
                }
                proximo += dura;
                passo = (passo + 1) % MELODIA.length;
            }
        },
        // O som foi desligado: o final da captura não continua do meio quando ele voltar.
        largarFinal() {
            if (qual) return;
            saida?.destino.disconnect();
            saida = null;
        },
        // Na captura, depois do atualizar() que calou a corrida.
        acabar({ recorde = false } = {}) {
            if (!saida) return;                      // o som acabou de ser ligado: não havia música para terminar
            const quando = ctx.currentTime;
            for (const [depois, grave, agudo] of QUEDA) {
                INSTRUMENTOS.baixo(saida, quando + depois, 0.8, tomDe(grave), 0.25);
                INSTRUMENTOS.marimba(saida, quando + depois, 0.8, tomDe(agudo));
            }
            if (recorde) return;
            for (const [depois, grave, acorde] of FECHO) {
                INSTRUMENTOS.baixo(saida, quando + depois, 1, tomDe(grave), 0.35);
                INSTRUMENTOS.zabumba(saida, quando + depois, 1);
                for (const agudo of acorde) INSTRUMENTOS.marimba(saida, quando + depois, 0.8, tomDe(agudo));
            }
        },
    };
}
