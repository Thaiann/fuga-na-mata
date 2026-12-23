// O som do jogo: abre o áudio do navegador, toca o que o js/escuta.js percebe e cuida do mudo.
// Tenta tocar assim que a página abre. Muitos navegadores só deixam depois do primeiro gesto: aí ele começa nesse gesto.
// Nada toca com o mudo ligado ou com a janela sem foco.

import { EFEITOS } from './efeitos.js';
import { criarEscuta } from './escuta.js';
import { criarMata } from './mata.js';
import { criarMusica } from './musica.js';

export const CHAVE_DO_MUDO = 'fuga-na-mata:mudo';

const VOLUME = 0.9;
const VOLUME_DA_MATA = 0.8;
const VOLUME_DA_MUSICA = 0.6;
const SUMIR = 0.02;                      // segundos: sem isso, o corte estala
const ESPERA_DO_CORTE = 120;             // milissegundos até desligar de vez
const ACORDANDO = 600;                   // milissegundos: o áudio leva um instante para ligar, e o clique já vale
const GESTOS = ['click', 'keydown', 'pointerup', 'touchend'];
const DAS_TELAS = new Set(['botao', 'numero', 'valendo']);       // soam também com o jogo pausado

export function criarSom({
    novoContexto = () => new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }),
    abrirGaveta = () => window.localStorage,
    alvo = window,
    pagina = document,
} = {}) {
    const escutar = criarEscuta();
    let mudo = lerMudo();
    let fora = pagina.hidden;            // a janela está sem foco ou escondida
    let quebrado = false;
    let ctx = null;
    let mesa = null;                     // geral, mundo (some na pausa), efeitos e telas
    let mata = null;
    let musica = null;
    let pausado = false;
    let liberado = false;                // já houve um gesto
    let acordou = -Infinity;
    let corte;

    function lerMudo() {
        try {
            return abrirGaveta().getItem(CHAVE_DO_MUDO) === '1';
        } catch {
            return false;
        }
    }

    // O jogo não pode parar por causa do som.
    function comCuidado(fazer) {
        if (quebrado) return;
        try {
            fazer();
        } catch (erro) {
            quebrado = true;
            console.warn('O jogo segue sem som:', erro);
            ctx?.close?.()?.catch?.(() => {});
        }
    }

    function novoCanal(destino, volume = 1) {
        const canal = ctx.createGain();
        canal.gain.value = volume;
        canal.connect(destino);
        return canal;
    }

    function montar() {
        ctx = novoContexto();
        const limite = ctx.createDynamicsCompressor();       // vários sons juntos não estouram
        limite.threshold.value = -10;
        limite.ratio.value = 12;
        limite.attack.value = 0.002;
        limite.release.value = 0.15;
        limite.connect(ctx.destination);
        const geral = novoCanal(limite, 0);
        const mundo = novoCanal(geral);
        mesa = { geral, mundo, efeitos: novoCanal(mundo), telas: novoCanal(geral) };
        mata = criarMata(ctx, novoCanal(mundo, VOLUME_DA_MATA));
        musica = criarMusica(ctx, novoCanal(mundo, VOLUME_DA_MUSICA));
    }

    const mudar = (canal, volume, demora = SUMIR) => canal.gain.setTargetAtTime(volume, ctx.currentTime, demora);

    // Cala o que ainda estiver tocando.
    function cortar() {
        mesa.efeitos.disconnect();
        mesa.efeitos = novoCanal(mesa.mundo);
    }

    // Liga ou desliga conforme o mudo e a janela.
    const acertar = (gesto = false) => comCuidado(() => {
        const calado = mudo || fora;
        liberado ||= gesto;
        if (!ctx && calado) return;
        if (!ctx) montar();
        clearTimeout(corte);
        mudar(mesa.geral, calado ? 0 : VOLUME);
        if (calado) {
            corte = setTimeout(() => comCuidado(() => {
                cortar();
                musica.largarFinal();        // sem o "uá-uá", que o cortar() levou, o resto dele soaria solto
                ctx.suspend().catch(() => {});
            }), ESPERA_DO_CORTE);
        } else {
            // Mesmo com o estado "running": o suspend() de um instante atrás pode ainda não ter terminado.
            if (liberado) acordou = performance.now();
            ctx.resume().catch(() => {});        // também sai do "interrupted" do iPhone, depois de uma ligação
        }
    });

    const presenca = ausente => () => {
        fora = ausente || pagina.hidden;
        acertar();
    };
    for (const gesto of GESTOS) {
        alvo.addEventListener(gesto, () => {
            fora = pagina.hidden;
            if (!mudo && ctx?.state !== 'running') acertar(true);
        }, true);
    }
    alvo.addEventListener('blur', presenca(true));
    alvo.addEventListener('focus', presenca(false));
    pagina.addEventListener('visibilitychange', presenca(false));
    acertar();

    return {
        get mudo() { return mudo; },
        // Precisa ser chamado de dentro do clique ou da tecla: é o gesto que libera o som.
        alternar() {
            mudo = !mudo;
            try {
                abrirGaveta().setItem(CHAVE_DO_MUDO, mudo ? '1' : '0');
            } catch {
                // Sem onde salvar, a escolha vale só nesta página.
            }
            acertar(true);
        },
        // estado: o que o js/escuta.js pede.
        atualizar(estado, dt) {
            comCuidado(() => {
                const sons = escutar(estado, dt);
                if (!ctx || mudo || fora) return;
                if (ctx.state !== 'running' && performance.now() - acordou > ACORDANDO) return;
                const { partida, fluxo } = estado;
                if (pausado !== (fluxo.tela === 'pausa')) {
                    pausado = !pausado;
                    mudar(mesa.mundo, pausado ? 0 : 1);
                }
                const correndo = fluxo.tela === 'corrida' ? partida.cervo.velocidade : 0;
                mata(partida.tempo, correndo);
                musica.atualizar(partida, fluxo.tela);
                for (const [nome, detalhes] of sons) {
                    if (nome === 'captura') musica.acabar(detalhes);
                    if (nome === 'novaPartida') cortar();
                    else EFEITOS[nome]({ ctx, destino: DAS_TELAS.has(nome) ? mesa.telas : mesa.efeitos }, ctx.currentTime, detalhes);
                }
            });
        },
    };
}
