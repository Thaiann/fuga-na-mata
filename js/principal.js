// Junta tudo: cria a partida e roda um quadro por vez.

import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { criarGravador, ligarBotaoDeCopiar } from './gravador.js';
import { criarObstaculos } from './obstaculos.js';
import { criarPartida } from './partida.js';
import { criarPista } from './pista.js';
import { criarPlacar } from './placar.js';
import { criarRecorde } from './recorde.js';

// ?semente=123 repete a mesma pista (para conferir um defeito); sem isso, cada partida sorteia a sua.
const endereco = new URLSearchParams(location.search);
const pedida = endereco.get('semente') ?? '';
const sementeFixa = /^\d+$/.test(pedida);
const escolherSemente = () => sementeFixa ? Number(pedida) : Math.floor(Math.random() * 2 ** 32);

function iniciar() {
    const controles = criarControles();
    const cena = criarCena(document.querySelector('#jogo'));
    const placar = criarPlacar(document, novaPartida);
    const recorde = criarRecorde();
    // ?gravar: modo de teste que resume as partidas em números.
    const gravador = endereco.has('gravar') ? criarGravador() : null;
    const limparBotao = gravador && ligarBotaoDeCopiar(document, gravador);
    let partida;
    let pista;

    function novaPartida() {
        const semente = escolherSemente();
        const obstaculos = criarObstaculos(semente);
        pista = criarPista(semente);
        gravador?.iniciar(semente);
        limparBotao?.();
        recorde.novo = false;
        partida = criarPartida(pista, obstaculos);
        cena.comecar(pista, obstaculos);
    }

    novaPartida();
    cena.ajustarTamanho();
    window.addEventListener('resize', cena.ajustarTamanho);
    cena.desenhar(partida, 0);           // o primeiro desenho é demorado: fica antes de o tempo contar

    let anterior;
    cena.renderizador.setAnimationLoop(agora => {
        const comandos = controles.ler();
        if (partida.capturado && comandos.recomecar) novaPartida();
        const dt = (agora - (anterior ?? agora)) / 1000;
        anterior = agora;
        const jaCapturado = partida.capturado;
        partida.avancar(comandos, dt);
        if (!jaCapturado) gravador?.anotar(partida, comandos, pista, dt);
        // Pista repetida pelo endereço dá para decorar: não vale recorde.
        if (partida.capturado && !jaCapturado && !sementeFixa) recorde.registrar(partida.tempo);
        cena.desenhar(partida, dt);
        placar.atualizar(partida, recorde);
    });
}

// Espera um instante, para o aviso de "Carregando" aparecer: a preparação ocupa a página por ~2 s.
setTimeout(() => {
    try {
        iniciar();
    } catch (erro) {
        console.error(erro);
        document.querySelector('#erro').hidden = false;
    }
    document.querySelector('#carregando').hidden = true;
}, 50);
