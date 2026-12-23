// O som da floresta por trás do jogo: vento, passarinhos de dia, grilos e sapos à noite.

import { ceuAos } from './ceu.js';
import { chiado, nota, ruido, sortear } from './efeitos.js';

const VOLTA_DOS_GRILOS = 3;              // segundos da gravação, que se repete
const SUAVIDADE = 0.6;                   // segundos: nada entra nem sai de repente
const ENTRE_CANTOS = [0.5, 2.2];         // de um passarinho ao próximo
const ENTRE_AJUSTES = 0.2;              // segundos: a cada quadro seria trabalho à toa
const ENTRE_SAPOS = [2.5, 6];
const VELOCIDADE_DO_VENTO = 150;         // m/s em que o vento já está no máximo

// Dois grilos: [tom, segundos entre os cantos, pulsos de cada canto, lado].
const GRILOS = [[4300, 0.6, 4, 0], [3750, 0.75, 3, 1]];

function gravarGrilos(ctx) {
    const { sampleRate: taxa } = ctx;
    const gravacao = ctx.createBuffer(2, taxa * VOLTA_DOS_GRILOS, taxa);
    const [pulso, passo] = [Math.floor(0.018 * taxa), Math.floor(0.03 * taxa)];
    for (const [tom, intervalo, pulsos, lado] of GRILOS) {
        const canais = [gravacao.getChannelData(lado), gravacao.getChannelData(1 - lado)];
        for (let canto = 0; canto < Math.round(VOLTA_DOS_GRILOS / intervalo); canto++) {
            for (let p = 0; p < pulsos; p++) {
                const inicio = Math.floor((canto * intervalo + 0.1) * taxa) + p * passo;
                for (let i = 0; i < pulso; i++) {
                    const valor = Math.sin(2 * Math.PI * tom * i / taxa) * Math.sin(Math.PI * i / pulso) ** 2;
                    canais[0][inicio + i] += valor * 0.8;
                    canais[1][inicio + i] += valor * 0.3;
                }
            }
        }
    }
    return gravacao;
}

// Cada canto recebe a saída, a hora e quanto o tom daquele passarinho varia.
const CANTOS = [
    // Bem-te-vi
    (saida, t, k) => {
        nota(saida, t, { tom: [2300 * k, 2650 * k], dura: 0.16, volume: 0.09, ataque: 0.02 });
        nota(saida, t + 0.2, { tom: 2100 * k, dura: 0.09, volume: 0.06, ataque: 0.02 });
        nota(saida, t + 0.33, { tom: [2500 * k, 3100 * k, 2300 * k], dura: 0.32, volume: 0.1, ataque: 0.03 });
    },
    // Sabiá: frase de assobios redondos
    (saida, t, k) => {
        for (let i = 0, quando = t; i < 5; i++, quando += sortear(0.17, 0.26)) {
            const tom = [1760, 2093, 2349, 2637][Math.floor(Math.random() * 4)] * k;
            nota(saida, quando, { tom: [tom, tom * sortear(0.88, 1.14)], dura: 0.17, volume: 0.075, ataque: 0.03 });
        }
    },
    // Trinado
    (saida, t, k) => {
        for (let i = 0; i < 9; i++) nota(saida, t + i * 0.06, { tom: [4100 * k, 3300 * k], dura: 0.05, volume: 0.045, ataque: 0.008 });
    },
];

function coaxar(saida, quando) {
    const tom = sortear(170, 260);
    for (const depois of [0, 0.24]) {
        nota(saida, quando + depois, { onda: 'square', tom: [tom, tom * 1.25], dura: 0.17, volume: 0.05, abafa: 1100, treme: 45, ataque: 0.02 });
    }
    chiado(saida, quando, { tom: 700, foco: 3, dura: 0.1, volume: 0.02 });
}

export function criarMata(ctx, destino) {
    const emRepeticao = (gravacao, saida) => {
        const fonte = ctx.createBufferSource();
        Object.assign(fonte, { buffer: gravacao, loop: true });
        fonte.connect(saida);
        fonte.start();
    };

    const [vento, grilos] = [ctx.createGain(), ctx.createGain()];
    vento.gain.value = grilos.gain.value = 0;
    const sopro = ctx.createBiquadFilter();
    sopro.type = 'lowpass';
    sopro.frequency.value = 400;
    emRepeticao(ruido(ctx), sopro);
    sopro.connect(vento).connect(destino);
    emRepeticao(gravarGrilos(ctx), grilos);
    grilos.connect(destino);
    let [proximoAjuste, proximoCanto, proximoSapo] = [0, ctx.currentTime + 0.4, ctx.currentTime + 1];

    // Cada bicho canta de um lado e de uma distância.
    function deUmLado() {
        const [lado, longe] = [ctx.createStereoPanner(), ctx.createGain()];
        lado.pan.value = sortear(-0.8, 0.8);
        longe.gain.value = sortear(0.45, 1);
        lado.connect(longe).connect(destino);
        return { ctx, destino: lado };
    }

    // tempo: segundos de corrida, que dizem se é noite. velocidade: m/s do cervo; parado, só a brisa.
    return function atualizar(tempo, velocidade) {
        const agora = ctx.currentTime;
        if (agora < proximoAjuste) return;
        proximoAjuste = agora + ENTRE_AJUSTES;
        const { noite } = ceuAos(tempo);              // de 0 a 1
        const rapido = Math.min(1, velocidade / VELOCIDADE_DO_VENTO);
        const brisa = 1 + 0.35 * Math.sin(agora * 0.7) + 0.2 * Math.sin(agora * 1.9);
        vento.gain.setTargetAtTime((0.22 + 0.4 * rapido) * brisa, agora, SUAVIDADE);
        sopro.frequency.setTargetAtTime(380 + 900 * rapido, agora, SUAVIDADE);
        grilos.gain.setTargetAtTime(0.13 * noite, agora, SUAVIDADE);
        if (agora >= proximoCanto) {
            proximoCanto = agora + sortear(...ENTRE_CANTOS);
            if (noite < Math.random() * 0.8) CANTOS[Math.floor(Math.random() * CANTOS.length)](deUmLado(), agora, sortear(0.9, 1.12));
        }
        if (agora >= proximoSapo) {
            proximoSapo = agora + sortear(...ENTRE_SAPOS);
            if (noite > 0.5) coaxar(deUmLado(), agora);
        }
    };
}
