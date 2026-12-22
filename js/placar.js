// O que aparece por cima do desenho: tempo, medidor da onça e aviso de captura.

import { DISTANCIA_INICIAL, PERDA_NA_BATIDA } from './partida.js';

export function formatarTempo(segundos) {
    const inteiros = Math.floor(segundos);
    return `${Math.floor(inteiros / 60)}:${String(inteiros % 60).padStart(2, '0')}`;
}

export function criarPlacar(raiz, aoRecomecar) {
    const buscar = seletor => raiz.querySelector(seletor);
    const [tempo, medidor, barra, metros] = ['#tempo', '#medidor', '#barra', '#metros'].map(buscar);
    const [captura, tempoFinal] = ['#captura', '#tempo-final'].map(buscar);
    medidor.setAttribute('aria-valuemax', DISTANCIA_INICIAL);
    buscar('#de-novo').addEventListener('click', aoRecomecar);

    // Só mexe na página quando o valor muda.
    const mostrado = new Map();
    const mudou = (nome, valor) => mostrado.get(nome) !== valor && Boolean(mostrado.set(nome, valor));

    return {
        atualizar(partida) {
            const relogio = formatarTempo(partida.tempo);
            if (mudou('tempo', relogio)) tempo.textContent = relogio;

            const distancia = Math.ceil(partida.distancia);
            if (mudou('distancia', distancia)) {
                metros.textContent = `${distancia} m`;
                barra.style.width = `${distancia / DISTANCIA_INICIAL * 100}%`;
                medidor.setAttribute('aria-valuenow', distancia);
                // Vermelho: a próxima batida captura.
                medidor.classList.toggle('perigo', distancia <= PERDA_NA_BATIDA);
            }

            if (mudou('capturado', partida.capturado)) {
                tempoFinal.textContent = relogio;
                captura.hidden = !partida.capturado;
            }
        },
    };
}
