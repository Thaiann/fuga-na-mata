// O que aparece por cima do desenho: tempo, velocidade, corações, recorde, medidor da onça e aviso de captura.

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
    const vidas = buscar('#vidas');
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

            if (mudou('vidas', partida.vidas)) {
                [...vidas.children].forEach((coracao, i) => coracao.classList.toggle('perdido', i >= partida.vidas));
                vidas.setAttribute('aria-label', `Corações: ${partida.vidas} de ${vidas.children.length}`);
            }

            if (mudou('recorde', recorde.melhor)) {
                melhor.textContent = `Recorde ${formatarTempo(recorde.melhor)}`;
                melhor.hidden = !recorde.melhor;
            }

            const distancia = Math.ceil(partida.distancia);
            if (mudou('distancia', distancia)) {
                metros.textContent = `${distancia} m`;
                barra.style.width = `${distancia / DISTANCIA_INICIAL * 100}%`;
                medidor.setAttribute('aria-valuenow', distancia);
            }

            // Amarelo: já perdeu um coração. Vermelho, que vale mais: a próxima batida captura.
            const alerta = partida.vidas === 2;
            if (mudou('alerta', alerta)) medidor.classList.toggle('alerta', alerta);
            const perigo = distancia <= PERDA_NA_BATIDA || partida.vidas <= 1;
            if (mudou('perigo', perigo)) medidor.classList.toggle('perigo', perigo);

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
