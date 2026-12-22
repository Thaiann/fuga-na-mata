// Junta tudo: cria a partida e roda um quadro por vez.

import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { criarObstaculos } from './obstaculos.js';
import { criarPartida } from './partida.js';
import { criarPista } from './pista.js';
import { criarPlacar } from './placar.js';

// ?semente=123 repete a mesma pista (para conferir um defeito); sem isso, cada partida sorteia a sua.
function escolherSemente() {
    const pedida = new URLSearchParams(location.search).get('semente') ?? '';
    return /^\d+$/.test(pedida) ? Number(pedida) : Math.floor(Math.random() * 2 ** 32);
}

function iniciar() {
    const controles = criarControles();
    const cena = criarCena(document.querySelector('#jogo'));
    const placar = criarPlacar(document, novaPartida);
    let partida;

    function novaPartida() {
        const semente = escolherSemente();
        const [pista, obstaculos] = [criarPista(semente), criarObstaculos(semente)];
        partida = criarPartida(pista, obstaculos);
        cena.comecar(pista, obstaculos);
    }

    novaPartida();
    cena.ajustarTamanho();
    window.addEventListener('resize', cena.ajustarTamanho);

    let anterior;
    cena.renderizador.setAnimationLoop(agora => {
        const comandos = controles.ler();
        if (partida.capturado && comandos.recomecar) novaPartida();
        partida.avancar(comandos, (agora - (anterior ?? agora)) / 1000);
        anterior = agora;
        cena.desenhar(partida.cervo);
        placar.atualizar(partida);
    });
}

try {
    iniciar();
} catch (erro) {
    console.error(erro);
    document.querySelector('#erro').hidden = false;
}
