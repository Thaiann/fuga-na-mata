// Junta tudo: cria a partida e roda um quadro por vez.

import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { criarFluxo } from './fluxo.js';
import { criarObstaculos } from './obstaculos.js';
import { criarPartida } from './partida.js';
import { criarPista } from './pista.js';
import { criarPlacar } from './placar.js';
import { criarRecorde } from './recorde.js';
import { criarTelas } from './telas.js';

// ?semente=123 repete a mesma pista (para conferir um defeito); sem isso, cada partida sorteia a sua.
const endereco = new URLSearchParams(location.search);
const pedida = endereco.get('semente') ?? '';
const sementeFixa = /^\d+$/.test(pedida);
const escolherSemente = () => sementeFixa ? Number(pedida) : Math.floor(Math.random() * 2 ** 32);

function iniciar() {
    const controles = criarControles();
    const cena = criarCena(document.querySelector('#jogo'));
    const fluxo = criarFluxo(novaPartida);
    const placar = criarPlacar(document, fluxo.recomecar);
    const telas = criarTelas(document, fluxo);
    const recorde = criarRecorde();
    let partida;

    function novaPartida() {
        const semente = escolherSemente();
        const obstaculos = criarObstaculos(semente);
        const pista = criarPista(semente);
        recorde.novo = false;
        partida = criarPartida(pista, obstaculos);
        cena.comecar(pista, obstaculos);
    }

    novaPartida();
    cena.ajustarTamanho();
    window.addEventListener('resize', cena.ajustarTamanho);
    telas.atualizar(recorde.melhor);
    window.addEventListener('blur', fluxo.pausar);
    document.addEventListener('visibilitychange', () => { if (document.hidden) fluxo.pausar(); });
    cena.desenhar(partida, 0, true);           // o primeiro desenho é demorado: fica antes de o tempo contar

    let anterior;
    cena.renderizador.setAnimationLoop(agora => {
        const comandos = controles.ler();
        const dt = (agora - (anterior ?? agora)) / 1000;
        anterior = agora;
        fluxo.comandar(comandos);
        fluxo.avancar(dt);
        const { tela } = fluxo;
        if (tela === 'corrida') partida.avancar(comandos, dt);
        if (tela === 'corrida' && partida.capturado) {
            fluxo.capturar();
            // Pista repetida pelo endereço dá para decorar: não vale recorde.
            if (!sementeFixa) recorde.registrar(partida.tempo);
        }
        const congelado = tela === 'pausa' || tela === 'contagem';
        cena.desenhar(partida, congelado ? 0 : dt, tela === 'inicio');
        placar.atualizar(partida, recorde);
        telas.atualizar(recorde.melhor);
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
    document.querySelector('#falha').hidden = true;      // um erro de fora do jogo durante a carga (uma extensão, por exemplo) não o cobre
}, 50);
