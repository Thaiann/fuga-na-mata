// O que aparece por cima do desenho: tempo, velocidade, recorde, medidor da onça e aviso de captura.

import { DISTANCIA_INICIAL, PERDA_NA_BATIDA } from './partida.js';

export function formatarTempo(segundos) {
    const inteiros = Math.floor(segundos);
    return `${Math.floor(inteiros / 60)}:${String(inteiros % 60).padStart(2, '0')}`;
}

export function criarPlacar(raiz, aoRecomecar) {
    const buscar = seletor => raiz.querySelector(seletor);
    const [tempo, velocidade, medidor, barra, metros] = ['#tempo', '#velocidade', '#medidor', '#barra', '#metros'].map(buscar);
    const [captura, tempoFinal] = ['#captura', '#tempo-final'].map(buscar);
    const [melhor, melhorFinal] = ['#recorde', '#recorde-final'].map(buscar);
    medidor.setAttribute('aria-valuemax', DISTANCIA_INICIAL);
    buscar('#de-novo').addEventListener('click', aoRecomecar);

    // Só mexe na página quando o valor muda.
    const mostrado = new Map();
    const mudou = (nome, valor) => mostrado.get(nome) !== valor && Boolean(mostrado.set(nome, valor));

    return {
        atualizar(partida, recorde) {
            const relogio = formatarTempo(partida.tempo);
            if (mudou('tempo', relogio)) tempo.textContent = relogio;

            const rapidez = Math.round(partida.cervo.velocidade);
            if (mudou('velocidade', rapidez)) velocidade.textContent = `${rapidez} m/s`;

            if (mudou('recorde', recorde.melhor)) {
                melhor.textContent = `Recorde ${formatarTempo(recorde.melhor)}`;
                melhor.hidden = !recorde.melhor;
            }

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
                melhorFinal.textContent = recorde.novo ? 'Novo recorde!' : `Recorde: ${formatarTempo(recorde.melhor)}`;
                melhorFinal.classList.toggle('novo', recorde.novo);
                melhorFinal.hidden = !recorde.melhor;
                captura.hidden = !partida.capturado;
            }
        },
    };
}
