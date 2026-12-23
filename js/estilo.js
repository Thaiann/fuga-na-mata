// Página de conferência: passeio pela floresta do jogo, sem obstáculos nem onça. ?semente=7 repete a mesma pista.

import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { criarPartida } from './partida.js';
import { criarPista } from './pista.js';

const pedida = Number(new URLSearchParams(location.search).get('semente'));
const pista = criarPista(pedida || Math.floor(Math.random() * 2 ** 32));
const semObstaculos = { entre: () => [], descartarAntesDe() {} };
const partida = criarPartida(pista, semObstaculos);
const cena = criarCena(document.querySelector('#estilo'));
const controles = criarControles();
cena.comecar(pista, semObstaculos);
cena.ajustarTamanho();
window.addEventListener('resize', cena.ajustarTamanho);

let correndo = true;
document.querySelector('#correr').addEventListener('click', ({ currentTarget: botao }) => {
    correndo = !correndo;
    botao.textContent = correndo ? 'Parar' : 'Correr';
    botao.blur();                        // senão o espaço do pulo apertaria o botão de novo
});

let anterior;
cena.renderizador.setAnimationLoop(agora => {
    const dt = (agora - (anterior ?? agora)) / 1000;
    anterior = agora;
    const comandos = controles.ler();
    if (correndo) partida.avancar(comandos, dt);
    Object.assign(partida, { distancia: 30, capturado: false });       // sair da trilha não traz a onça
    cena.desenhar(partida, correndo ? dt : 0);
});
