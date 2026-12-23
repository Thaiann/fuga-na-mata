// Testes escritos pelo subagente testador na etapa 9A: a seta para baixo na pausa, com os controles e o fluxo de verdade.

import { criarControles } from '../js/controles.js';
import { criarFluxo } from '../js/fluxo.js';
import { criarPartida } from '../js/partida.js';

const QUADRO = 1 / 60;

// O cervo pula com a seta para baixo já apertada, e o jogo pausa no ar. naPausa mexe nas teclas; devolve se, ao voltar, ele desce mais rápido.
function voltarDaPausa(naPausa) {
    const alvo = new EventTarget();
    const controles = criarControles(alvo);
    const partida = criarPartida({ ponto: () => ({ curva: 0 }) }, { entre: () => [] });
    const fluxo = criarFluxo(() => {});
    [fluxo.tela, fluxo.emCena] = ['corrida', false];
    alvo.addEventListener('blur', fluxo.pausar);
    const teclar = (tipo, code, repeat = false) => alvo.dispatchEvent(new KeyboardEvent(tipo, { code, repeat, cancelable: true }));
    // Como no js/principal.js.
    const quadros = quantos => {
        for (let i = 0; i < quantos; i++) {
            const comandos = controles.ler();
            const antes = fluxo.tela;
            fluxo.comandar(comandos);
            fluxo.avancar(QUADRO);
            if (fluxo.tela === 'corrida' && antes === 'corrida') partida.avancar(comandos, QUADRO);
            else partida.esperar(comandos);
        }
    };
    teclar('keydown', 'ArrowDown');
    quadros(5);
    teclar('keydown', 'Space');
    quadros(6);
    naPausa({ alvo, teclar, quadros });
    quadros(5);
    fluxo.continuar();
    while (fluxo.tela !== 'corrida') quadros(1);
    quadros(2);
    return [partida.cervo.noAr, partida.cervo.caindo];
}

export default function registrar({ teste, igual }) {
    teste('testador 9A: na pausa pela tecla P, a seta reapertada desce mais rápido; a que ficou apertada, não', () => {
        const pausar = ({ teclar, quadros }) => {
            teclar('keydown', 'KeyP');
            quadros(5);
        };
        igual(voltarDaPausa(pausar), [true, false], 'segurando:');
        igual(voltarDaPausa(mesa => {
            pausar(mesa);
            mesa.teclar('keyup', 'ArrowDown');
            mesa.teclar('keydown', 'ArrowDown');
        }), [true, true], 'reapertando:');
    });

    // Na troca de janela, os controles soltam tudo; na volta, a tecla que nunca foi solta só manda keydown com repeat.
    teste('testador 9A: trocar de janela no ar e voltar segurando a seta para baixo não vira um pedido novo', () => {
        igual(voltarDaPausa(({ alvo, teclar, quadros }) => {
            alvo.dispatchEvent(new Event('blur'));
            quadros(5);
            teclar('keydown', 'ArrowDown', true);
        }), [true, false], '[no ar, descendo mais rápido]:');
    });
}
