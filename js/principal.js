// Junta tudo: cria a partida e roda um quadro por vez.

import { DISPARADA, forcaDasSetas } from './abertura.js';
import { criarCena } from './cena.js';
import { criarControles } from './controles.js';
import { criarFluxo } from './fluxo.js';
import { criarMedidor } from './medidor.js';
import { criarObstaculos } from './obstaculos.js';
import { criarOrientacao } from './orientacao.js';
import { criarPartida } from './partida.js';
import { criarPista } from './pista.js';
import { criarPlacar } from './placar.js';
import { criarRecorde } from './recorde.js';
import { criarSom } from './som.js';
import { criarTelas, ligarBotaoDeSom } from './telas.js';

// ?semente=123 repete a mesma pista (para conferir um defeito); sem isso, cada partida sorteia a sua.
const endereco = new URLSearchParams(location.search);
const pedida = endereco.get('semente') ?? '';
const sementeFixa = /^\d+$/.test(pedida);
const escolherSemente = () => sementeFixa ? Number(pedida) : Math.floor(Math.random() * 2 ** 32);

function iniciar() {
    const tela = document.querySelector('#jogo');
    const controles = criarControles(window, tela, criarOrientacao());
    const cena = criarCena(tela);
    const fluxo = criarFluxo(novaPartida);
    const placar = criarPlacar(document, fluxo.recomecar);
    const telas = criarTelas(document, fluxo);
    const recorde = criarRecorde();
    const som = criarSom();
    const medidor = endereco.has('medir') ? criarMedidor(document, cena) : null;       // ?medir mostra a fluidez na tela
    const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    let partida;
    let obstaculos;
    let meta;                                  // o recorde a bater nesta partida; pista repetida não vale recorde

    function novaPartida() {
        const semente = escolherSemente();
        obstaculos = criarObstaculos(semente);
        const pista = criarPista(semente);
        recorde.novo = false;
        meta = sementeFixa ? 0 : recorde.melhor;
        partida = criarPartida(pista, obstaculos);
        cena.comecar(pista, obstaculos);
    }

    // Em que segundo da abertura a cena está: 0 na tela inicial; null quando a corrida é só a corrida.
    const tempoDoSusto = () => {
        if (fluxo.tela === 'inicio') return 0;
        if (fluxo.tela === 'susto') return fluxo.susto;
        return fluxo.emCena ? DISPARADA + partida.tempo : null;
    };

    novaPartida();
    ligarBotaoDeSom(document, som);
    cena.ajustarTamanho();
    window.addEventListener('resize', cena.ajustarTamanho);
    telas.atualizar(recorde.melhor);
    window.addEventListener('pointerdown', fluxo.pularCena);
    window.addEventListener('blur', fluxo.pausar);
    // O navegador leva um instante para virar, mesmo com o jogo sempre em pé: pausa. No computador, só a janela mudou de tamanho.
    const noDedo = window.matchMedia('(pointer: coarse)');
    window.matchMedia('(orientation: portrait)').addEventListener('change', () => { if (noDedo.matches) fluxo.pausar(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) fluxo.pausar(); });
    cena.desenhar(partida, 0, 0);              // o primeiro desenho é demorado: fica antes de o tempo contar

    let anterior;
    cena.renderizador.setAnimationLoop(agora => {
        const inicio = performance.now();
        const comandos = controles.ler();
        const dt = (agora - (anterior ?? agora)) / 1000;
        anterior = agora;
        const antes = fluxo.tela;
        fluxo.comandar(comandos);
        fluxo.avancar(dt);
        const { tela } = fluxo;
        // A tecla que trouxe até aqui (a que pulou o susto, por exemplo) não vira um pulo do cervo.
        if (tela === 'corrida' && antes === 'corrida') {
            const forca = fluxo.emCena ? forcaDasSetas(tempoDoSusto(), menosMovimento.matches) : 1;
            partida.avancar({ ...comandos, direcao: comandos.direcao * forca }, dt);
        } else {
            partida.esperar(comandos);
        }
        if (tela === 'corrida' && partida.capturado) {
            fluxo.capturar();
            // Pista repetida pelo endereço dá para decorar: não vale recorde.
            if (!sementeFixa) recorde.registrar(partida.tempo);
        }
        const congelado = tela === 'pausa' || tela === 'contagem';
        cena.desenhar(partida, congelado ? 0 : dt, tempoDoSusto());
        placar.atualizar(partida, recorde, !sementeFixa);
        telas.atualizar(recorde.melhor);
        som.atualizar({
            partida, obstaculos, fluxo, susto: tempoDoSusto(), calmo: menosMovimento.matches, meta, recordeNovo: recorde.novo,
        }, congelado ? 0 : dt);
        medidor?.anotar(tela === 'corrida' && antes === 'corrida', dt, performance.now() - inicio, agora);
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
