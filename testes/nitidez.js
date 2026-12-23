// A nitidez que se ajusta ao computador: cai com a placa lenta, volta com ela folgada e não fica oscilando.

import { criarNitidez } from '../js/nitidez.js';

// Roda por alguns segundos. ritmo(fator) dá os ms de cada quadro com aquela nitidez.
function simular() {
    let mudancas = 0;
    const nitidez = criarNitidez(() => { mudancas++; });
    const cheia = nitidez.tamanho(1536, 816)[0];
    const fator = () => Number((nitidez.tamanho(1536, 816)[0] / cheia).toFixed(1));
    const rodar = (segundos, ritmo) => {
        mudancas = 0;
        for (let [i, tempo] = [0, 0]; tempo < segundos * 1000; i++) {
            const ms = ritmo(fator(), i);
            nitidez.anotar(ms / 1000);
            tempo += ms;
        }
        return mudancas;
    };
    return { fator, rodar };
}

// Monitor de 60: o quadro que não fica pronto a tempo espera o próximo.
const em60 = custo => fator => Math.ceil(custo * fator ** 2 / (1000 / 60)) * 1000 / 60;

export default function registrar({ teste, igual }) {
    teste('nitidez: a 60 e a 120 quadros por segundo, fica no máximo, mesmo com engasgos', () => {
        for (const ms of [1000 / 60, 1000 / 120]) {
            const { fator, rodar } = simular();
            rodar(30, (_, i) => i % 20 ? ms : 90);
            igual(fator(), 1, `${ms} ms:`);
        }
    });

    teste('nitidez: depois de um aperto passageiro, volta ao máximo num monitor de 60', () => {
        const { fator, rodar } = simular();
        rodar(3, () => 25);
        igual(fator() < 1, true, 'caiu:');
        rodar(60, em60(12));
        igual(fator(), 1);
    });

    teste('nitidez: com a placa no limite, acha o ponto fluido e quase não oscila', () => {
        const { fator, rodar } = simular();
        rodar(20, em60(28));
        igual(em60(28)(fator()) < 17, true, `nitidez ${fator()}:`);
        rodar(300, em60(28));
        const mudancas = rodar(120, em60(28));
        igual(mudancas <= 4, true, `${mudancas} mudanças em 2 minutos:`);
    });

    teste('nitidez: preso a 30 quadros por segundo pelo navegador, não perde qualidade à toa', () => {
        const { fator, rodar } = simular();
        rodar(60, () => 1000 / 30);
        igual(fator(), 1);
        rodar(60, em60(12));
        igual(fator(), 1, 'depois do limite:');
    });

    teste('nitidez: um limite de 30 que acaba não a deixa presa no máximo com o jogo lento', () => {
        const { fator, rodar } = simular();
        rodar(20, () => 1000 / 30);
        rodar(90, em60(28));
        igual(em60(28)(fator()) < 17, true, `nitidez ${fator()}:`);
    });

    teste('nitidez: se a carga sobe enquanto ela cai, ainda acha o ponto fluido depois', () => {
        const { fator, rodar } = simular();
        rodar(1, () => 20);
        rodar(8.5, () => 36);
        rodar(90, fator => 33 * fator ** 2);
        igual(33 * fator() ** 2 < 18.5, true, `nitidez ${fator()}:`);
    });

    teste('nitidez: com o limite de 30 firme, quase todo o tempo fica no máximo', () => {
        const { fator, rodar } = simular();
        let cheia = 0;
        for (let i = 0; i < 600; i++) {
            rodar(1, () => 1000 / 30);
            cheia += fator() === 1;
        }
        igual(cheia > 540, true, `${cheia} de 600 segundos:`);
    });

    teste('nitidez: computador muito lento também baixa, e aba parada não conta', () => {
        const { fator, rodar } = simular();
        rodar(200, () => 5000);
        igual(fator(), 1, 'aba parada:');
        rodar(60, fator => 180 * fator ** 2);
        igual(fator(), 0.5);
    });
}
