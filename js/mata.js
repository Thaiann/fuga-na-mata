// O som da floresta por trás do jogo: vento e, à noite, sapos.

import { ceuAos } from './ceu.js';
import { chiado, nota, ruido, sortear } from './efeitos.js';

const SUAVIDADE = 0.6;                   // segundos: nada entra nem sai de repente
const ENTRE_AJUSTES = 0.2;              // segundos: a cada quadro seria trabalho à toa
const ENTRE_SAPOS = [2.5, 6];
const VELOCIDADE_DO_VENTO = 150;         // m/s em que o vento já está no máximo

function coaxar(saida, quando) {
    const tom = sortear(170, 260);
    for (const depois of [0, 0.24]) {
        nota(saida, quando + depois, { onda: 'square', tom: [tom, tom * 1.25], dura: 0.17, volume: 0.05, abafa: 1100, treme: 45, ataque: 0.02 });
    }
    chiado(saida, quando, { tom: 700, foco: 3, dura: 0.1, volume: 0.02 });
}

export function criarMata(ctx, destino) {
    const [vento, fonte] = [ctx.createGain(), ctx.createBufferSource()];
    vento.gain.value = 0;
    const sopro = ctx.createBiquadFilter();
    sopro.type = 'lowpass';
    sopro.frequency.value = 400;
    Object.assign(fonte, { buffer: ruido(ctx), loop: true });
    fonte.connect(sopro).connect(vento).connect(destino);
    fonte.start();
    let [proximoAjuste, proximoSapo] = [0, ctx.currentTime + 1];

    // Cada sapo canta de um lado e de uma distância.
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
        vento.gain.setTargetAtTime((0.16 + 0.29 * rapido) * brisa, agora, SUAVIDADE);
        sopro.frequency.setTargetAtTime(380 + 900 * rapido, agora, SUAVIDADE);
        if (agora >= proximoSapo) {
            proximoSapo = agora + sortear(...ENTRE_SAPOS);
            if (noite > 0.5) coaxar(deUmLado(), agora);
        }
    };
}
