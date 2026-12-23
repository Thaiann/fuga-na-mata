// Em que tela o jogo está e o que leva de uma a outra. Só lógica, sem página nem desenho.
//
// inicio -> corrida <-> pausa (a volta passa pela contagem) e corrida -> captura -> corrida.

export const CONTAGEM = 3;               // números antes de a corrida voltar da pausa
export const TEMPO_DO_NUMERO = 0.7;      // segundos de cada um
const PASSO_MAXIMO = 0.1;                // um quadro longo não engole a contagem

// novaPartida: chamada quando a corrida recomeça do zero. A primeira partida já está pronta na tela inicial.
export function criarFluxo(novaPartida) {
    let resta = 0;

    const fluxo = {
        tela: 'inicio',
        numero: 0,                       // o que a contagem mostra: 3, 2, 1; fora dela, 0
        jogar() {
            if (fluxo.tela === 'inicio') fluxo.tela = 'corrida';
        },
        pausar() {
            if (fluxo.tela !== 'corrida' && fluxo.tela !== 'contagem') return;
            [fluxo.tela, fluxo.numero] = ['pausa', 0];
        },
        continuar() {
            if (fluxo.tela !== 'pausa') return;
            [fluxo.tela, fluxo.numero, resta] = ['contagem', CONTAGEM, CONTAGEM * TEMPO_DO_NUMERO];
        },
        recomecar() {
            if (fluxo.tela !== 'pausa' && fluxo.tela !== 'captura') return;
            novaPartida();
            fluxo.tela = 'corrida';
        },
        capturar() {
            if (fluxo.tela === 'corrida') fluxo.tela = 'captura';
        },
        // As teclas: Enter segue em frente em qualquer tela, e P pausa e continua.
        comandar({ recomecar, pausar }) {
            if (recomecar) ({ inicio: fluxo.jogar, pausa: fluxo.continuar, captura: fluxo.recomecar })[fluxo.tela]?.();
            else if (pausar) (fluxo.tela === 'pausa' ? fluxo.continuar : fluxo.pausar)();
        },
        avancar(dt) {
            if (fluxo.tela !== 'contagem' || !(dt > 0)) return;
            resta -= Math.min(dt, PASSO_MAXIMO);
            fluxo.numero = Math.max(0, Math.ceil(resta / TEMPO_DO_NUMERO));
            if (!fluxo.numero) fluxo.tela = 'corrida';
        },
    };
    return fluxo;
}
