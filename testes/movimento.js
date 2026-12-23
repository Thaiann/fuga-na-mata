// Testes do movimento do cervo.

import {
    avancar, criarCervo, FATOR_FORA, LIMITE_LATERAL, puxaoDaCurva, VELOCIDADE_LATERAL,
} from '../js/movimento.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { INICIO, VELOCIDADE_INICIAL, velocidadeDaTrilha } from '../js/ritmo.js';

const reta = (curva = 0) => ({ ponto: () => ({ curva }) });
const QUADRO = 1 / 60;
// A velocidade buscada sobe com a distância: o cervo a segue com um passo de atraso.
const naVelocidade = (cervo, fator = 1) => Math.abs(cervo.velocidade - velocidadeDaTrilha(cervo.s) * fator) < 0.05;

function correr(cervo, pista, segundos, comandos = {}, quadro = QUADRO) {
    for (let i = 0; i < Math.round(segundos / quadro); i++) {
        avancar(cervo, pista, { direcao: 0, pular: false, ...comandos }, quadro);
    }
    return cervo;
}

function alturaDoPulo(quadro) {
    const cervo = correr(criarCervo(), reta(), 3);
    avancar(cervo, reta(), { direcao: 0, pular: true }, quadro);
    let [maior, tempo] = [cervo.altura, quadro];
    while (cervo.noAr) {
        avancar(cervo, reta(), { direcao: 0, pular: false }, quadro);
        maior = Math.max(maior, cervo.altura);
        tempo += quadro;
    }
    return { maior, tempo };
}

export default function registrar({ teste, igual }) {
    teste('movimento: o cervo acelera até a velocidade da trilha', () => {
        const cervo = correr(criarCervo(), reta(), 4);
        igual([naVelocidade(cervo), cervo.lateral, cervo.s > INICIO + 50], [true, 0, true]);
    });

    teste('movimento: desvia para os dois lados', () => {
        igual(correr(criarCervo(), reta(), 0.4, { direcao: -1 }).lateral < -1, true);
        igual(correr(criarCervo(), reta(), 0.4, { direcao: 1 }).lateral > 1, true);
    });

    teste('movimento: a curva puxa para fora, e nas duas direções', () => {
        igual(correr(criarCervo(), reta(1 / 70), 3).lateral < -2, true, 'curva à direita:');
        igual(correr(criarCervo(), reta(-1 / 70), 3).lateral > 2, true, 'curva à esquerda:');
    });

    teste('movimento: a curva nunca vence o desvio, nem em alta velocidade', () => {
        igual(Math.abs(puxaoDaCurva(1 / 70, 500)) < VELOCIDADE_LATERAL, true);
    });

    teste('movimento: fora da trilha fica mais lento, e volta a correr na trilha', () => {
        const cervo = correr(criarCervo(), reta(), 4);
        correr(cervo, reta(), 3, { direcao: 1 });
        igual([cervo.lateral, naVelocidade(cervo, FATOR_FORA), cervo.foraDaTrilha], [LIMITE_LATERAL, true, true]);
        correr(cervo, reta(), 1, { direcao: -1 });
        correr(cervo, reta(), 3);
        igual([naVelocidade(cervo), cervo.foraDaTrilha], [true, false]);
    });

    teste('movimento: o pulo sobe, pousa e é quase igual em 30, 60 e 144 quadros por segundo', () => {
        for (const fps of [30, 60, 144]) {
            const { maior, tempo } = alturaDoPulo(1 / fps);
            igual(maior > 1.7 && maior < 1.9 && tempo > 0.65 && tempo < 0.78, true, `${fps} fps, ${maior} m, ${tempo} s:`);
        }
    });

    teste('movimento: não pula de novo no ar, mas lembra o pulo pedido perto do chão', () => {
        const cervo = criarCervo();
        avancar(cervo, reta(), { direcao: 0, pular: true }, QUADRO);
        correr(cervo, reta(), 0.2);
        const antes = cervo.velocidadeVertical;
        avancar(cervo, reta(), { direcao: 0, pular: true }, QUADRO);
        igual(cervo.velocidadeVertical < antes, true, 'no ar:');
        correr(cervo, reta(), 0.4);
        avancar(cervo, reta(), { direcao: 0, pular: true }, QUADRO);
        correr(cervo, reta(), 0.15);
        igual(cervo.noAr, true, 'perto do chão:');
    });

    // Segundos no ar e altura maior, abaixando depois de tantos segundos de pulo.
    function pularEAbaixar(depois) {
        const cervo = criarCervo();
        avancar(cervo, reta(), { direcao: 0, pular: true }, QUADRO);
        let [tempo, maior] = [QUADRO, 0];
        for (; cervo.noAr; tempo += QUADRO) {
            maior = Math.max(maior, cervo.altura);
            avancar(cervo, reta(), { direcao: 0, pular: false, abaixar: tempo >= depois }, QUADRO);
        }
        return { cervo, tempo, maior };
    }

    teste('movimento: abaixa enquanto a tecla está apertada, e um toque vale 0,4 s, sem perder velocidade', () => {
        const [cervo, livre] = [correr(criarCervo(), reta(), 4), correr(criarCervo(), reta(), 4)];
        const passar = (abaixar, quadros) => {
            for (let i = 0; i < quadros; i++) for (const c of [cervo, livre]) avancar(c, reta(), { direcao: 0, pular: false, abaixar: abaixar && c === cervo }, QUADRO);
            return cervo.abaixado;
        };
        igual([passar(true, 1), passar(false, 22), passar(false, 4)], [true, true, false], 'toque:');
        igual([passar(true, 120), passar(false, 1)], [true, false], 'segurada:');
        igual(cervo.velocidade, livre.velocidade);
    });

    teste('movimento: abaixar no ar desce mais rápido e pousa abaixado', () => {
        const [normal, rapido] = [pularEAbaixar(Infinity), pularEAbaixar(0.3)];
        igual(rapido.tempo < normal.tempo - 0.15, true, `${rapido.tempo} s de ${normal.tempo} s:`);
        igual([normal.cervo.abaixado, rapido.cervo.abaixado], [false, true]);
    });

    teste('movimento: pular levanta quem está abaixado, e segurar a tecla não encurta o pulo', () => {
        const solto = pularEAbaixar(Infinity);
        const cervo = criarCervo();
        avancar(cervo, reta(), { direcao: 0, pular: false, abaixar: true }, QUADRO);
        avancar(cervo, reta(), { direcao: 0, pular: true, abaixar: true }, QUADRO);
        let maior = 0;
        for (; cervo.noAr; maior = Math.max(maior, cervo.altura)) {
            igual(cervo.abaixado, false, 'no ar:');
            avancar(cervo, reta(), { direcao: 0, pular: false, abaixar: true }, QUADRO);
        }
        igual(Math.abs(maior - solto.maior) < 0.02, true, `${maior} m de ${solto.maior} m:`);
        igual(cervo.abaixado, true, 'ao pousar:');
    });

    teste('movimento: tempo inválido não move, e aba parada não vira um salto', () => {
        const cervo = correr(criarCervo(), reta(), 4);
        const antes = cervo.s;
        for (const dt of [0, -1, NaN]) avancar(cervo, reta(), { direcao: 0, pular: false }, dt);
        igual(cervo.s, antes);
        avancar(cervo, reta(), { direcao: 0, pular: false }, 60);
        igual(cervo.s - antes <= VELOCIDADE_INICIAL * 0.1 * 1.05, true);
    });

    teste('movimento: em qualquer pista sorteada dá para ficar na trilha só com as setas', () => {
        for (let semente = 0; semente < 60; semente++) {
            const [pista, cervo] = [criarPista(semente * 104729), criarCervo()];
            let maior = 0;
            while (cervo.s < 3000) {
                const direcao = Math.abs(cervo.lateral) < 0.5 ? 0 : -Math.sign(cervo.lateral);
                avancar(cervo, pista, { direcao, pular: false }, QUADRO);
                maior = Math.max(maior, Math.abs(cervo.lateral));
            }
            igual(maior < MEIA_LARGURA, true, `semente ${semente * 104729}, saiu ${maior} m:`);
        }
    });
}
