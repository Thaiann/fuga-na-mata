// Testes do som: o que o jogo percebe, o que os efeitos produzem de verdade e quando tudo se cala.

import { DISPARADA } from '../js/abertura.js';
import { EFEITOS } from '../js/efeitos.js';
import { criarEscuta } from '../js/escuta.js';
import { criarFluxo } from '../js/fluxo.js';
import { criarMata } from '../js/mata.js';
import { criarPartida } from '../js/partida.js';
import { passadasPorSegundo } from '../js/ritmo.js';
import { CHAVE_DO_MUDO, criarSom } from '../js/som.js';
import { ligarBotaoDeSom } from '../js/telas.js';

const PARADO = { direcao: 0, pular: false };
const TAXA = 44100;

const pistaReta = { ponto: s => ({ x: 0, y: 0, z: -s, rumo: 0, curva: 0, inclinacao: 0 }) };
const trilha = (...itens) => ({ entre: (de, ate) => itens.filter(({ s }) => s >= de && s <= ate) });
const obstaculo = (id, tipo, s, mais) => ({ id, tipo, s, lateral: 0, meiaLargura: 5, meioComprimento: 0.35, altura: 0.7, ...mais });

// Uma corrida sem página: a cada quadro, os nomes do que soou.
function correr(obstaculos = trilha(), { tela = 'corrida', ...estado } = {}) {
    const jogo = { partida: criarPartida(pistaReta, obstaculos), obstaculos, fluxo: { tela, numero: 0 }, susto: null, ...estado };
    const escutar = criarEscuta();
    escutar(jogo, 0);
    const quadro = (comandos = PARADO, dt = 1 / 60) => {
        if (jogo.fluxo.tela === 'corrida') jogo.partida.avancar({ ...PARADO, ...comandos }, dt);
        return escutar(jogo, dt);
    };
    const nomes = (quadros, comandos) => Array.from({ length: quadros }, (_, i) => quadro(i ? { ...comandos, pular: false, abaixou: false } : comandos))
        .flat().map(([nome]) => nome).filter(nome => nome !== 'casco');
    return { jogo, quadro, nomes };
}

async function gravar(segundos, tocar) {
    const ctx = new OfflineAudioContext(2, TAXA * segundos, TAXA);
    tocar(ctx);
    return renderizar(ctx);
}

async function renderizar(ctx) {
    // O rodar-testes.ps1 usa um relógio acelerado, que não espera a gravação, mas para enquanto um arquivo é pedido.
    let pronta = false;
    const espera = ctx.startRendering().finally(() => { pronta = true; });
    while (!pronta) await fetch('testes.html', { method: 'HEAD', cache: 'no-store' });
    const gravacao = await espera;
    return [0, 1].map(canal => gravacao.getChannelData(canal));
}

function medir(canais, de = 0, ate = Infinity) {
    let [pico, soma, fim] = [0, 0, 0];
    const amostras = canais[0].slice(de * TAXA, Math.min(ate * TAXA, canais[0].length));
    amostras.forEach((valor, i) => {
        if (!Number.isFinite(valor)) throw new Error('amostra inválida');
        pico = Math.max(pico, Math.abs(valor));
        soma += valor * valor;
        if (Math.abs(valor) > 0.001) fim = i / TAXA;
    });
    return { pico, forca: Math.sqrt(soma / amostras.length), fim };
}

// Um áudio que se liga e desliga na mão: o de verdade não liga nos testes, sem um gesto.
function criarAudio(segundos = 1) {
    const offline = new OfflineAudioContext(2, TAXA * segundos, TAXA);
    const audio = { offline, estado: 'suspended', preso: false, vozes: 0, retomadas: 0 };    // preso: o navegador ainda espera um gesto
    audio.ctx = new Proxy(offline, {
        get(alvo, nome) {
            if (nome === 'state') return audio.estado;
            if (nome === 'resume') return async () => {
                audio.retomadas++;
                if (!audio.preso) audio.estado = 'running';
            };
            if (nome === 'suspend') return async () => { audio.estado = 'suspended'; };
            if (nome === 'createOscillator') audio.vozes++;
            const valor = alvo[nome];
            return typeof valor === 'function' ? valor.bind(alvo) : valor;
        },
    });
    return audio;
}

const criarPagina = () => Object.assign(new EventTarget(), { hidden: false });

function criarGaveta() {
    const itens = new Map();
    return { getItem: chave => itens.get(chave) ?? null, setItem: (chave, valor) => itens.set(chave, valor) };
}

function montarSom({ preso = true, segundos, ...opcoes } = {}) {
    const [audio, alvo, pagina, gaveta] = [criarAudio(segundos), new EventTarget(), criarPagina(), criarGaveta()];
    audio.preso = preso;
    let abertos = 0;
    const som = criarSom({
        novoContexto: () => {
            abertos++;
            return audio.ctx;
        }, abrirGaveta: () => gaveta, alvo, pagina, ...opcoes,
    });
    const { jogo } = correr(trilha(), { tela: 'inicio' });
    const mudarTela = tela => {              // toda troca de tela tem som: conta as vozes novas
        const antes = audio.vozes;
        jogo.fluxo.tela = tela;
        som.atualizar(jogo, 1 / 60);
        return audio.vozes > antes;
    };
    som.atualizar(jogo, 1 / 60);
    return { audio, alvo, pagina, gaveta, som, jogo, mudarTela, gesto: () => {
        audio.preso = false;
        alvo.dispatchEvent(new Event('click'));
    }, abertos: () => abertos };
}

const esperar = ms => new Promise(pronto => setTimeout(pronto, ms));

export default function registrar({ teste, igual }) {
    teste('som: pulo, pouso, agachada e mergulho soam uma vez cada', () => {
        const { nomes } = correr();
        igual(nomes(60, { pular: true }), ['pulo', 'pouso']);
        igual(nomes(30, { abaixou: true, abaixar: true }), ['agachada'], 'segurar não repete:');
        igual(nomes(60), []);
        igual(nomes(10, { pular: true }), ['pulo']);
        igual(nomes(40, { abaixou: true, abaixar: true }), ['mergulho', 'pouso']);
    });

    teste('som: o pulo que emenda em outro no mesmo quadro também soa', () => {
        const { quadro } = correr();
        const pulos = [];
        for (let i = 0; i < 40; i++) pulos.push(...quadro({ pular: true }, 0.1).map(([nome]) => nome).filter(nome => nome === 'pulo'));
        igual(pulos.length >= 5, true, `${pulos.length} pulos em 4 s:`);
    });

    teste('som: o galope segue a passada, muda no mato e para no ar', () => {
        const { jogo, quadro } = correr();
        const contar = (quadros, comandos) => Array.from({ length: quadros }, () => quadro(comandos)).flat().filter(([nome]) => nome === 'casco');
        contar(240);
        const naTrilha = contar(120);
        igual(naTrilha.length >= 17 && naTrilha.length <= 20, true, `${naTrilha.length} cascos em 2 s:`);
        igual(naTrilha.some(([, { mato }]) => mato), false);
        contar(120, { direcao: 1 });
        igual(contar(30, { direcao: 1 }).every(([, { mato }]) => mato), true, 'no mato:');
        quadro({ pular: true });
        igual([contar(20).length, jogo.partida.cervo.noAr], [0, true], 'no ar:');
    });

    teste('som: na partida seguinte, os cascos continuam no passo das pernas do desenho', () => {
        const { jogo, quadro } = correr();
        let pernas = 0;                      // a conta da cena, que não volta a zero
        const partes = [];
        for (let i = 0; i < 700; i++) {
            if (i === 317) jogo.partida = criarPartida(pistaReta, jogo.obstaculos);
            const dt = i % 90 === 50 ? 0.25 : 1 / 120;
            const sons = quadro(PARADO, dt);
            const { velocidade } = jogo.partida.cervo;
            pernas += dt * passadasPorSegundo(velocidade) * Math.min(1, velocidade / 12);
            if (i > 320 && dt < 0.1 && sons.some(([nome, { casco } = {}]) => nome === 'casco' && casco === 0)) partes.push(pernas % 1);
        }
        igual(partes.length > 5 && partes.every(parte => parte < 0.03), true, `o primeiro casco cai em ${partes}:`);
    });

    teste('som: cada obstáculo tem a sua batida, e a última traz a captura', () => {
        for (const tipo of ['galho', 'laguinho', 'moita', 'bicho', 'coruja']) {
            const mais = { bicho: { sentido: 1, velocidade: 0, gatilho: 0 }, coruja: { base: 0 } }[tipo];
            const { quadro, jogo } = correr(trilha(...[60, 260, 460].map((s, i) => obstaculo(i, tipo, s, mais))));
            const sons = [];
            for (let i = 0; i < 60 * 40 && !jogo.partida.capturado; i++) sons.push(...quadro());
            igual(sons.filter(([nome]) => nome === 'batida').map(([, detalhes]) => detalhes),
                [false, false, true].map(ultima => ({ tipo, ultima })), tipo);
            igual(sons.filter(([nome]) => nome === 'captura').length, 1, `${tipo}, captura:`);
            igual(quadro(), [], 'depois da captura, nada:');
        }
    });

    teste('som: a onça rosna depois que aparece, e mais vezes quanto mais perto', () => {
        const contar = distancia => {
            const { jogo, quadro } = correr();
            let rosnados = 0;
            for (let i = 0; i < 600; i++) {
                jogo.partida.distancia = distancia;
                rosnados += quadro().filter(([nome]) => nome === 'rosnado').length;
            }
            return rosnados;
        };
        const [longe, noLimite, colada] = [29, 20, 3].map(contar);
        igual(longe, 0);
        igual(noLimite >= 2 && colada > noLimite, true, `${noLimite} e ${colada} em 10 s:`);
    });

    teste('som: cada coruja pia uma vez, antes de chegar', () => {
        const { jogo, quadro } = correr(trilha(obstaculo(4, 'coruja', 300), obstaculo(9, 'coruja', 500)));
        const pios = [];
        for (let i = 0; i < 60 * 12; i++) if (quadro({ abaixar: true }).some(([nome]) => nome === 'coruja')) pios.push(jogo.partida.cervo.s);
        igual(pios.length, 2);
        igual(pios[0] > 220 && pios[0] < 270 && pios[1] > 400 && pios[1] < 470, true, `pios em ${pios}:`);
    });

    teste('som: o susto toca na ordem, inteiro; com menos movimento, só até a disparada; pulando, nada sobra', () => {
        const assistir = (calmo, pular) => {
            const { jogo, quadro } = correr(trilha(), { tela: 'inicio', susto: 0, calmo });
            const sons = [];
            for (let i = 1; i < 300; i++) {
                const t = i / 60;
                jogo.fluxo.tela = t < DISPARADA ? 'susto' : 'corrida';
                jogo.susto = pular && t > 0.6 ? null : t;
                sons.push(...quadro().map(([nome]) => nome).filter(nome => nome !== 'casco'));
            }
            return sons;
        };
        igual(assistir(false), ['botao', 'folhas', 'bote', 'disparada', 'tchibum', 'sacudida']);
        igual(assistir(true), ['botao', 'folhas', 'bote', 'disparada']);
        igual(assistir(false, true), ['botao', 'folhas']);
    });

    teste('som: as telas do fluxo de verdade: pausa, contagem, a volta e o recomeço', () => {
        const { jogo, quadro } = correr(trilha(), { tela: 'inicio' });
        const fluxo = jogo.fluxo = criarFluxo(() => { jogo.partida = criarPartida(pistaReta, jogo.obstaculos); });
        const agora = () => quadro(PARADO, 0).map(([nome]) => nome);
        fluxo.jogar();
        igual(agora(), ['botao']);
        for (let i = 0; i < 40; i++) fluxo.avancar(1 / 60);
        fluxo.pularCena();
        agora();
        fluxo.pausar();
        igual(agora(), ['botao']);
        const outro = correr(trilha(), { tela: 'susto' });
        outro.jogo.fluxo.tela = 'pausa';
        igual(outro.quadro().map(([nome]) => nome), ['botao'], 'pausar no susto:');
        fluxo.continuar();
        const volta = agora();
        for (let i = 0; i < 180; i++) {
            fluxo.avancar(1 / 60);
            volta.push(...agora());
        }
        igual(volta, ['numero', 'botao', 'numero', 'numero', 'valendo']);
        fluxo.pausar();
        agora();
        fluxo.recomecar();
        igual(agora(), ['novaPartida', 'botao']);
    });

    teste('som: passar do recorde soa uma vez; sem recorde a bater, nunca', () => {
        for (const [meta, vezes] of [[2, 1], [0, 0]]) {
            const { nomes } = correr(trilha(), { meta });
            igual(nomes(60 * 6).filter(nome => nome === 'recorde').length, vezes, `meta ${meta}:`);
        }
    });

    teste('efeitos: todo som que o jogo pede existe, é audível, não estoura e termina', async () => {
        const casos = [
            ...Object.keys(EFEITOS).map(nome => [nome]),
            ...['galho', 'laguinho', 'moita', 'bicho', 'coruja'].map(tipo => ['batida', { tipo }]),
            ['casco', { casco: 2, mato: true, velocidade: 300 }], ['pouso', { mato: true }],
            ['rosnado', { perto: 0 }], ['rosnado', { perto: 1 }], ['captura', { recorde: true }],
        ];
        for (const [nome, detalhes] of casos) {
            const { pico, fim } = medir(await gravar(5, ctx => EFEITOS[nome]({ ctx, destino: ctx.destination }, 0.01, detalhes)));
            const qual = `${nome} ${JSON.stringify(detalhes) ?? ''}: pico ${pico.toFixed(2)}, até ${fim.toFixed(2)} s;`;
            igual([pico > 0.08, pico < 1, fim < 4.5], [true, true, true], qual);
        }
    });

    teste('mata: os sapos só cantam à noite, e o vento cresce com a velocidade', async () => {
        const audio = criarAudio();
        const vozesAos = tempo => {              // o relógio parado: basta passar da hora do primeiro sapo
            let agora = 0;
            const antes = audio.vozes;
            const ctx = new Proxy(audio.ctx, { get: (alvo, nome) => nome === 'currentTime' ? agora : alvo[nome] });
            const atualizar = criarMata(ctx, audio.ctx.createGain());
            for (; agora < 10; agora += 0.25) atualizar(tempo, 0);
            return audio.vozes - antes;
        };
        igual([vozesAos(5), vozesAos(58) > 0], [0, true]);
        const ouvir = async velocidade => medir(await gravar(3, ctx => criarMata(ctx, ctx.destination)(5, velocidade)), 1).forca;
        const [devagar, rapido] = [await ouvir(1), await ouvir(150)];
        igual(rapido > devagar * 1.5, true, `vento: ${devagar} e ${rapido};`);
    });

    teste('som: se o navegador deixa, a música começa sozinha ao abrir a página, menos com o mudo', () => {
        const { audio, abertos } = montarSom({ preso: false });
        igual([audio.estado, audio.vozes > 0, abertos()], ['running', true, 1]);
        const calada = montarSom({ preso: false, abrirGaveta: () => ({ getItem: () => '1', setItem() {} }) });
        igual([calada.audio.vozes, calada.abertos()], [0, 0]);
    });

    teste('som: se ele não deixa, nada soa antes de um gesto; depois dele, as telas soam', async () => {
        const { mudarTela, gesto, abertos } = montarSom();
        igual([mudarTela('susto'), abertos()], [false, 1]);
        gesto();
        gesto();
        await esperar(0);
        igual([mudarTela('corrida'), mudarTela('pausa'), abertos()], [true, true, 1]);     // na corrida, é a música
    });

    teste('som: o mudo cala, desliga o áudio, fica salvo, e ligar de novo volta a soar', async () => {
        const { mudarTela, gesto, som, audio, gaveta, abertos } = montarSom();
        gesto();
        som.alternar();
        igual([som.mudo, gaveta.getItem(CHAVE_DO_MUDO), mudarTela('pausa')], [true, '1', false]);
        await esperar(200);
        igual(audio.estado, 'suspended');
        som.alternar();
        await esperar(200);
        igual([som.mudo, gaveta.getItem(CHAVE_DO_MUDO), audio.estado, mudarTela('contagem'), abertos()], [false, '0', 'running', true, 1]);

        const outra = montarSom({ abrirGaveta: () => ({ getItem: () => '1', setItem() {} }) });
        outra.gesto();
        igual([outra.som.mudo, outra.abertos()], [true, 0], 'ao reabrir a página:');
        outra.som.alternar();
        igual([outra.som.mudo, outra.abertos()], [false, 1], 'ligado depois:');
    });

    teste('som: ligar de novo antes de o áudio terminar de desligar não deixa o jogo mudo', async () => {
        const { gesto, som, audio } = montarSom();
        gesto();
        await esperar(0);
        som.alternar();
        await esperar(200);
        audio.estado = 'running';            // o suspend() foi pedido, mas o estado ainda não mudou
        const antes = audio.retomadas;
        som.alternar();
        igual(audio.retomadas, antes + 1);
    });

    teste('som: a captura toca o final da música, e desligar o som no meio dele não deixa o resto para depois', async () => {
        const ouvir = async espera => {
            const { audio, gesto, jogo, mudarTela, som } = montarSom({ segundos: 5 });
            gesto();
            await esperar(0);
            mudarTela('corrida');
            jogo.partida.capturado = true;
            mudarTela('captura');
            som.alternar();
            await esperar(espera);
            som.alternar();
            // A partir dos 3,2 s, o "uá-uá" já acabou: só resta o fecho da música.
            return medir(await renderizar(audio.offline), 3.2, 4.9).pico;
        };
        const [depressa, cortado] = [await ouvir(0), await ouvir(200)];
        igual([depressa > 0.05, cortado < depressa / 5], [true, true], `picos ${depressa} e ${cortado}:`);
    });

    teste('som: sair da janela cala, e voltar liga de novo, menos com o mudo', async () => {
        const { mudarTela, gesto, som, audio, alvo, pagina } = montarSom();
        gesto();
        alvo.dispatchEvent(new Event('blur'));
        igual(mudarTela('pausa'), false);
        await esperar(200);
        igual(audio.estado, 'suspended');
        alvo.dispatchEvent(new Event('focus'));
        igual([audio.estado, mudarTela('contagem')], ['running', true]);
        pagina.hidden = true;
        pagina.dispatchEvent(new Event('visibilitychange'));
        await esperar(200);
        igual(audio.estado, 'suspended', 'aba escondida:');
        pagina.hidden = false;
        som.alternar();
        alvo.dispatchEvent(new Event('focus'));
        await esperar(200);
        igual(audio.estado, 'suspended', 'com o mudo:');
    });

    teste('som: sem áudio no navegador ou sem armazenamento, o jogo segue', () => {
        const aviso = console.warn;
        console.warn = () => {};
        try {
            const { mudarTela, gesto, som } = montarSom({
                novoContexto: () => { throw new Error('sem áudio'); }, abrirGaveta: () => { throw new Error('bloqueado'); },
            });
            gesto();
            igual(mudarTela('susto'), false);
            som.alternar();
            igual(som.mudo, true);
        } finally {
            console.warn = aviso;
        }
    });

    teste('som: o botão e a tecla M ligam e desligam, sem tomar o foco nem pular o susto', async () => {
        const pagina = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
        const { som } = montarSom();
        const alvo = new EventTarget();
        ligarBotaoDeSom(pagina, som, alvo);
        const botao = pagina.querySelector('#som');
        const ligado = () => [som.mudo, botao.getAttribute('aria-pressed')];
        igual(ligado(), [false, 'true']);
        botao.click();
        igual(ligado(), [true, 'false']);
        const teclar = mais => alvo.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', ...mais }));
        teclar();
        igual(ligado(), [false, 'true'], 'tecla M:');
        teclar({ repeat: true });
        teclar({ ctrlKey: true });
        igual(ligado(), [false, 'true'], 'segurando, ou com Ctrl:');
        let vazou = false;
        pagina.addEventListener('pointerdown', () => { vazou = true; });
        botao.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        const aperto = new Event('mousedown', { bubbles: true, cancelable: true });
        botao.dispatchEvent(aperto);
        igual([vazou, aperto.defaultPrevented], [false, true]);
    });
}
