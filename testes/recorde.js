// Testes do recorde salvo no navegador, com uma gaveta de mentira no lugar do localStorage.

import { CHAVE, criarRecorde } from '../js/recorde.js';

function criarGaveta(inicial, chave = CHAVE) {
    const itens = new Map(inicial === undefined ? [] : [[chave, inicial]]);
    return { getItem: chave => itens.get(chave) ?? null, setItem: (chave, valor) => itens.set(chave, valor) };
}

export default function registrar({ teste, igual }) {
    teste('recorde: salva só o que melhora e continua lá ao reabrir', () => {
        const gaveta = criarGaveta();
        const recorde = criarRecorde(() => gaveta);
        const jogar = tempo => {
            recorde.registrar(tempo);
            return [recorde.melhor, recorde.novo];
        };
        igual([recorde.melhor, recorde.novo], [0, false], 'nunca jogou:');
        igual([jogar(42.9), jogar(42.95), jogar(30), jogar(43)], [[42, true], [42, false], [42, false], [43, true]]);
        igual(criarRecorde(() => gaveta).melhor, 43, 'ao reabrir:');
    });

    teste('recorde: valor salvo estragado conta como nenhum', () => {
        for (const valor of ['', 'abc', '-5', 'NaN', 'Infinity', '1e400', '12.5', '{}']) {
            igual(criarRecorde(() => criarGaveta(valor)).melhor, 0, `"${valor}":`);
        }
    });

    teste('recorde: acima de 10 minutos é adulterado e não conta, e o jogo nunca salva mais que isso', () => {
        for (const [valor, melhor] of [['600', 600], ['601', 0], ['999999999', 0], [String(Number.MAX_SAFE_INTEGER), 0]]) {
            igual(criarRecorde(() => criarGaveta(valor)).melhor, melhor, `"${valor}":`);
        }
        const gaveta = criarGaveta('999999999');
        const recorde = criarRecorde(() => gaveta);
        recorde.registrar(45);
        igual([recorde.melhor, recorde.novo, criarRecorde(() => gaveta).melhor], [45, true, 45], 'por cima do adulterado:');
        recorde.registrar(700);
        igual([recorde.melhor, criarRecorde(() => gaveta).melhor], [600, 600], 'partida de mais de 10 minutos:');
    });

    teste('recorde: os das dificuldades antigas não contam mais', () => {
        for (const antiga of ['fuga-na-mata:recorde', 'fuga-na-mata:recorde-2', 'fuga-na-mata:recorde-3', 'fuga-na-mata:recorde-4']) {
            igual(criarRecorde(() => criarGaveta('247', antiga)).melhor, 0, antiga);
        }
    });

    teste('recorde: com o armazenamento bloqueado, o jogo segue e o recorde vale na página', () => {
        const recorde = criarRecorde(() => { throw new Error('bloqueado'); });
        recorde.registrar(50);
        igual([recorde.melhor, recorde.novo], [50, true]);
    });

    teste('recorde: não apaga um tempo maior salvo por outra aba', () => {
        const gaveta = criarGaveta('20');
        const [a, b] = [criarRecorde(() => gaveta), criarRecorde(() => gaveta)];
        a.registrar(90);
        b.registrar(40);
        igual([b.melhor, b.novo, criarRecorde(() => gaveta).melhor], [90, false, 90]);
    });
}
