// Testes da música: o arranjo de cada momento, a troca entre as telas e o som gravado de verdade, sem buraco nem estouro.

import { criarFluxo } from '../js/fluxo.js';
import { andamento, arranjar, criarMusica, MELODIA, perigoEm, tomDe } from '../js/musica.js';

const TAXA = 44100;
const partidaEm = (tempo = 5, distancia = 30) => ({ tempo, distancia });
const nomesDe = estado => [...new Set(MELODIA.flatMap((_, passo) => arranjar(passo, estado)).map(([nome]) => nome))].sort();
const forcaDe = (instrumento, estado) => MELODIA.flatMap((_, passo) => arranjar(passo, estado))
    .reduce((soma, [nome, volume]) => soma + (nome === instrumento ? volume : 0), 0);

// Um áudio com o relógio na mão: tudo é marcado antes, e a gravação toca depois. vozes: a hora em que cada nota começa.
function criarAudio(segundos) {
    const offline = new OfflineAudioContext(2, TAXA * segundos, TAXA);
    const audio = { offline, agora: 0, vozes: [] };
    audio.ctx = new Proxy(offline, {
        get(alvo, nome) {
            if (nome === 'currentTime') return audio.agora;
            const valor = alvo[nome];
            if (nome !== 'createOscillator') return typeof valor === 'function' ? valor.bind(alvo) : valor;
            return () => {
                const voz = alvo.createOscillator();
                const comecar = voz.start.bind(voz);
                voz.start = quando => {
                    audio.vozes.push(quando);
                    comecar(quando);
                };
                return voz;
            };
        },
    });
    audio.musica = criarMusica(audio.ctx, offline.destination);
    audio.tocar = (partida, tela, ate, dt = 1 / 60) => {
        for (; audio.agora < ate; audio.agora += dt) audio.musica.atualizar(partida, tela);
    };
    return audio;
}

// Como no testes/som.js: o relógio acelerado só espera enquanto um arquivo é pedido.
// Grava todos ao mesmo tempo, para caber no limite do rodar-testes.ps1.
async function gravar(audios) {
    let pronta = false;
    const espera = Promise.all(audios.map(({ offline }) => offline.startRendering())).finally(() => { pronta = true; });
    while (!pronta) await fetch('testes.html', { method: 'HEAD', cache: 'no-store' });
    return (await espera).map(gravacao => gravacao.getChannelData(0));
}

const medir = (amostras, de, ate) => {
    const parte = amostras.subarray(Math.floor(de * TAXA), Math.floor(ate * TAXA));
    return { pico: parte.reduce((maior, valor) => Math.max(maior, Math.abs(valor)), 0), forca: Math.sqrt(parte.reduce((soma, valor) => soma + valor * valor, 0) / parte.length) };
};

export default function registrar({ teste, igual }) {
    teste('música: a partitura tem 32 compassos inteiros, e as notas estão afinadas', () => {
        igual(MELODIA.length, 32 * 8);
        igual([tomDe('A4'), Math.round(tomDe('C5') * 10) / 10, Math.round(tomDe('Bb4') * 10) / 10], [440, 523.3, 466.2]);
        igual(MELODIA.every((_, passo) => arranjar(passo).every(([, volume, tom]) => volume > 0 && (tom === undefined || tom > 60 && tom < 2100))), true);
    });

    teste('música: calma no início, com percussão na corrida e mais instrumentos com a onça perto', () => {
        igual(nomesDe({ calma: true }), ['flauta', 'marimba']);
        igual(nomesDe({}), ['bacalhau', 'baixo', 'marimba', 'triangulo', 'zabumba']);
        igual(nomesDe({ perigo: 1 }), ['ameaca', 'bacalhau', 'baixo', 'flauta', 'ganza', 'marimba', 'triangulo', 'zabumba']);
        igual([perigoEm(30), perigoEm(22) > 0.3, perigoEm(0)], [0, true, 1]);
        igual(andamento(true, 0) < andamento(false, 0) && andamento(false, 0) < andamento(false, 0.5) && andamento(false, 0.5) < andamento(false, 1), true);
    });

    teste('música: à noite a flauta assume e a percussão abaixa; a onça traz a força de volta', () => {
        const [dia, noite, fuga] = [{}, { noite: 1 }, { noite: 1, perigo: 1 }];
        igual([forcaDe('flauta', dia), forcaDe('flauta', noite) > 10], [0, true]);
        igual(forcaDe('zabumba', noite) < forcaDe('zabumba', dia) / 2, true);
        igual(forcaDe('zabumba', fuga) > forcaDe('zabumba', noite) * 2, true);
    });

    teste('música: a volta ao começo não tem emenda, e um engasgo não atropela as notas', () => {
        const audio = criarAudio(1);
        audio.tocar(partidaEm(), 'corrida', 45);         // uma volta leva ~34 s
        const horas = [...new Set(audio.vozes)].sort((a, b) => a - b);
        const passo = 15 / andamento(false, 0);
        igual(horas.slice(1).every((hora, i) => Math.abs(hora - horas[i] - passo) < 0.001), true);
        audio.agora += 3;
        const antes = audio.vozes.length;
        audio.musica.atualizar(partidaEm(), 'corrida');
        const novas = [...new Set(audio.vozes.slice(antes))];
        igual([novas.length <= 2, novas.every(hora => hora >= audio.agora)], [true, true], `${novas.length} passos de uma vez:`);
    });

    teste('música: a onça perto acelera aos poucos, e longe volta ao andamento normal', () => {
        const audio = criarAudio(1);
        // A mesma partida, para a música não recomeçar.
        const partida = partidaEm();
        const contar = (distancia, segundos) => {
            partida.distancia = distancia;
            const antes = audio.vozes.length;
            audio.tocar(partida, 'corrida', audio.agora + segundos);
            return new Set(audio.vozes.slice(antes)).size;
        };
        const longe = contar(30, 6);
        contar(2, 4);
        const perto = contar(2, 6);
        contar(30, 10);
        const depois = contar(30, 6);
        igual([perto > longe * 1.2, Math.abs(depois - longe) <= 1], [true, true], `${longe}, ${perto} e ${depois} passos em 6 s:`);
    });

    teste('música: cala no susto e na pausa, e a pausa não a recomeça', () => {
        const audio = criarAudio(1);
        const partida = partidaEm();
        const soam = (tela, segundos = 2) => {
            const antes = audio.vozes.length;
            audio.tocar(partida, tela, audio.agora + segundos);
            return audio.vozes.length > antes;
        };
        igual(['inicio', 'susto', 'corrida', 'pausa', 'contagem', 'corrida', 'captura', 'inicio'].map(tela => soam(tela)),
            [true, false, true, false, true, true, false, true]);
        const ligadoNaCaptura = criarAudio(1);
        ligadoNaCaptura.musica.atualizar(partida, 'captura');
        ligadoNaCaptura.musica.acabar();
        igual(ligadoNaCaptura.vozes.length, 0, 'som ligado só na captura:');
    });

    teste('música: gravada de verdade, é audível, não estoura, e o final da captura termina', async () => {
        const casos = {
            calma: [partidaEm(0), 'inicio'], corrida: [partidaEm(5), 'corrida'], noite: [partidaEm(58), 'corrida'], perigo: [partidaEm(5, 2), 'corrida'],
        };
        const musicas = Object.values(casos).map(onde => {
            const audio = criarAudio(5);
            audio.tocar(...onde, 5);
            return audio;
        });
        const finais = [false, true].map(recorde => {
            const audio = criarAudio(6);
            const partida = partidaEm();
            audio.tocar(partida, 'corrida', 1);
            audio.musica.atualizar(partida, 'captura');
            audio.musica.acabar({ recorde });
            return audio;
        });
        const gravacoes = await gravar([...musicas, ...finais]);
        const volumes = {};
        Object.keys(casos).forEach((nome, i) => {
            const { pico, forca } = medir(gravacoes[i], 2, 5);
            volumes[nome] = forca;
            igual([forca > 0.01, pico < 1.2], [true, true], `${nome}: pico ${pico.toFixed(2)}, força ${forca.toFixed(3)};`);
        });
        const { calma, corrida, noite, perigo } = volumes;
        igual([calma < corrida, noite < corrida, corrida < perigo], [true, true, true], JSON.stringify(volumes));

        gravacoes.slice(-2).forEach((amostras, i) => {
            igual([medir(amostras, 2.35, 3.6).pico > 0.05, medir(amostras, 4.2, 4.9).pico > 0.05, medir(amostras, 5.4, 6).pico < 0.001],
                [true, !i, true], i ? 'com recorde:' : 'sem recorde:');
        });
    });

    teste('música: o fluxo de verdade volta à tela inicial com outra partida, e a música recomeça calma', () => {
        const audio = criarAudio(1);
        let partida = partidaEm();
        const fluxo = criarFluxo(() => { partida = partidaEm(0); });
        fluxo.jogar();
        for (let i = 0; i < 300 && fluxo.tela === 'susto'; i++) fluxo.avancar(1 / 60);
        audio.tocar(partida, fluxo.tela, 3);
        fluxo.pausar();
        fluxo.voltarAoInicio();
        const antes = audio.vozes.length;
        audio.tocar(partida, fluxo.tela, 9);
        const horas = [...new Set(audio.vozes.slice(antes))].sort((a, b) => a - b);
        igual(Math.abs(horas[2] - horas[0] - 60 / andamento(true, 0)) < 0.001, true, `${horas.slice(0, 3)}:`);
    });
}
