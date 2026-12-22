// Junta tudo: cria a partida e roda um quadro por vez.

import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { avancar, criarCervo } from './movimento.js';
import { criarPista } from './pista.js';

// ?semente=123 repete a mesma pista (para conferir um defeito); sem isso, cada partida sorteia a sua.
function escolherSemente() {
    const pedida = new URLSearchParams(location.search).get('semente') ?? '';
    return /^\d+$/.test(pedida) ? Number(pedida) : Math.floor(Math.random() * 2 ** 32);
}

function iniciar() {
    const pista = criarPista(escolherSemente());
    const cervo = criarCervo();
    const controles = criarControles();
    const cena = criarCena(document.querySelector('#jogo'), pista);

    cena.ajustarTamanho();
    window.addEventListener('resize', cena.ajustarTamanho);

    let anterior;
    cena.renderizador.setAnimationLoop(agora => {
        avancar(cervo, pista, controles.ler(), (agora - (anterior ?? agora)) / 1000);
        anterior = agora;
        cena.desenhar(cervo);
    });
}

try {
    iniciar();
} catch (erro) {
    console.error(erro);
    document.querySelector('#erro').hidden = false;
}
