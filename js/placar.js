// O que aparece por cima do desenho: tempo, corações, recorde, medidor da onça e aviso de captura.

import { desenharTempo, preencherDesenhos } from './desenhos-do-placar.js';
import { DISTANCIA_INICIAL, PERDA_NA_BATIDA } from './partida.js';

export function formatarTempo(segundos) {
    const inteiros = Math.floor(segundos);
    return `${Math.floor(inteiros / 60)}:${String(inteiros % 60).padStart(2, '0')}`;
}

export function criarPlacar(raiz, aoRecomecar) {
    const buscar = seletor => raiz.querySelector(seletor);
    const [tempo, medidor, metros] = ['#tempo', '#medidor', '#metros'].map(buscar);
    const [captura, tempoFinal] = ['#captura', '#tempo-final'].map(buscar);
    const [melhor, melhorFinal] = ['#recorde', '#recorde-final'].map(buscar);
    const vidas = buscar('#vidas');
    medidor.setAttribute('aria-valuemax', DISTANCIA_INICIAL);
    preencherDesenhos(raiz);
    buscar('#de-novo').addEventListener('click', aoRecomecar);

    // Só mexe na página quando o valor muda.
    const mostrado = new Map();
    const mudou = (nome, valor) => mostrado.get(nome) !== valor && Boolean(mostrado.set(nome, valor));

    // O recorde a bater: o de antes da captura, que já salva o novo.
    let meta = 0;

    return {
        atualizar(partida, recorde, valeRecorde = true) {
            const relogio = formatarTempo(partida.tempo);
            if (mudou('tempo', relogio)) {
                tempo.innerHTML = desenharTempo(relogio);
                tempo.setAttribute('aria-label', `Tempo: ${relogio}`);
            }

            if (mudou('vidas', partida.vidas)) {
                [...vidas.children].forEach((coracao, i) => coracao.classList.toggle('perdido', i >= partida.vidas));
                vidas.setAttribute('aria-label', `Corações: ${partida.vidas} de ${vidas.children.length}`);
            }

            if (!partida.capturado) meta = recorde.melhor;
            // Na captura, só se foi salvo mesmo: outra aba pode ter um maior.
            const bateu = valeRecorde && meta > 0 && Math.floor(partida.tempo) > meta && (!partida.capturado || recorde.novo);
            if (mudou('bateu', bateu)) tempo.classList.toggle('recorde-batido', bateu);

            const textoDoRecorde = bateu ? 'Novo recorde!' : `Recorde ${formatarTempo(recorde.melhor)}`;
            if (mudou('recorde', textoDoRecorde)) {
                melhor.textContent = textoDoRecorde;
                melhor.classList.toggle('novo', bateu);
                melhor.hidden = !recorde.melhor;
            }

            const distancia = Math.ceil(partida.distancia);
            if (mudou('distancia', distancia)) {
                metros.textContent = `${distancia} m`;
                medidor.style.setProperty('--distancia', distancia / DISTANCIA_INICIAL);     // 1 = longe; 0 = pegou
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
