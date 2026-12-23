// Em que tela o jogo está e o que leva de uma a outra. Só lógica, sem página nem desenho.
//
// inicio -> susto -> corrida <-> pausa (a volta passa pela contagem) e corrida -> captura -> corrida.
// Da pausa e da captura também se volta ao inicio.

import { DISPARADA } from './abertura.js';

export const CONTAGEM = 3;               // números antes de a corrida voltar da pausa
export const TEMPO_DO_NUMERO = 0.7;      // segundos de cada um
const ANTES_DE_PULAR = 0.4;              // segundos: o clique duplo no "Jogar" não pula o susto
const PASSO_MAXIMO = 0.1;                // um quadro longo não engole a contagem nem o susto

// novaPartida: chamada quando a corrida recomeça do zero. A primeira partida já está pronta na tela inicial.
export function criarFluxo(novaPartida) {
    let resta = 0;
    let ultimaDirecao = 0;

    const fluxo = {
        tela: 'inicio',
        numero: 0,                       // o que a contagem mostra: 3, 2, 1; fora dela, 0
        susto: 0,                        // segundos do susto, antes da disparada
        emCena: true,                    // a primeira corrida ainda emenda na cena da abertura
        jogar() {
            if (fluxo.tela === 'inicio') fluxo.tela = 'susto';
        },
        pularCena() {
            if (fluxo.tela !== 'susto' || fluxo.susto < ANTES_DE_PULAR) return;
            [fluxo.tela, fluxo.emCena] = ['corrida', false];
        },
        pausar() {
            if (!['susto', 'corrida', 'contagem'].includes(fluxo.tela)) return;
            if (fluxo.tela === 'susto') fluxo.emCena = false;        // a volta é direto na corrida
            [fluxo.tela, fluxo.numero] = ['pausa', 0];
        },
        continuar() {
            if (fluxo.tela !== 'pausa') return;
            [fluxo.tela, fluxo.numero, resta] = ['contagem', CONTAGEM, CONTAGEM * TEMPO_DO_NUMERO];
        },
        recomecar() {
            if (fluxo.tela !== 'pausa' && fluxo.tela !== 'captura') return;
            novaPartida();
            [fluxo.tela, fluxo.emCena] = ['corrida', false];
        },
        // Sair pela pausa abandona a partida: só a captura registra o recorde.
        voltarAoInicio() {
            if (fluxo.tela !== 'pausa' && fluxo.tela !== 'captura') return;
            novaPartida();
            [fluxo.tela, fluxo.susto, fluxo.emCena] = ['inicio', 0, true];
        },
        capturar() {
            if (fluxo.tela === 'corrida') fluxo.tela = 'captura';
        },
        // As teclas: Enter segue em frente em qualquer tela, e P pausa e continua. No susto, qualquer outra o pula.
        comandar({ direcao, pular, abaixou, recomecar, pausar }) {
            const outraSeta = direcao && direcao !== ultimaDirecao;      // a que já vinha apertada não pula o susto
            ultimaDirecao = direcao;
            if (fluxo.tela === 'susto' && (outraSeta || pular || abaixou || recomecar)) fluxo.pularCena();
            else if (recomecar) ({ inicio: fluxo.jogar, pausa: fluxo.continuar, captura: fluxo.recomecar })[fluxo.tela]?.();
            else if (pausar) (fluxo.tela === 'pausa' ? fluxo.continuar : fluxo.pausar)();
        },
        avancar(dt) {
            if (!(dt > 0)) return;
            const passo = Math.min(dt, PASSO_MAXIMO);
            if (fluxo.tela === 'susto') {
                fluxo.susto += passo;
                if (fluxo.susto >= DISPARADA) fluxo.tela = 'corrida';
            }
            if (fluxo.tela !== 'contagem') return;
            resta -= passo;
            fluxo.numero = Math.max(0, Math.ceil(resta / TEMPO_DO_NUMERO));
            if (!fluxo.numero) fluxo.tela = 'corrida';
        },
    };
    return fluxo;
}
