// Testes do modo de gravação (?gravar): o resumo da partida e o botão de copiar.

import { criarGravador, ligarBotaoDeCopiar } from '../js/gravador.js';
import { criarPartida } from '../js/partida.js';

const QUADRO = 1 / 60;
const reta = { ponto: () => ({ curva: 0 }) };
const galho = { id: 1, s: 80, tipo: 'galho', lateral: 0, meiaLargura: 5, meioComprimento: 0.35, altura: 0.7 };

export default function registrar({ teste, igual }) {
    teste('gravador: anota a batida, as teclas de antes dela, o mato e os quadros lentos', () => {
        const gravador = criarGravador();
        const partida = criarPartida(reta, { entre: (de, ate) => [galho].filter(({ s }) => s >= de && s <= ate) });
        gravador.iniciar(7);
        const quadro = (comandos, dt = QUADRO) => {
            partida.avancar(comandos, dt);
            gravador.anotar(partida, comandos, reta, dt);
        };
        quadro({ direcao: 0, pular: false }, 0);
        quadro({ direcao: 0, pular: false }, 0.05);
        while (!partida.batidas) quadro({ direcao: partida.cervo.s > 65 ? 1 : 0, pular: false });
        for (let i = 0; i < 120; i++) quadro({ direcao: 1, pular: i === 0 });
        const [resumo] = JSON.parse(`[${gravador.texto()}]`);
        const [batida] = resumo.batidas;
        igual([resumo.semente, resumo.batidas.length, resumo.quadrosLentos, resumo.piorQuadroMs, resumo.saidasDaTrilha], [7, 1, 1, 50, 1]);
        igual(resumo.segundosNoMato > 0.5, true, 'no mato:');
        igual([batida.tipo, batida.s, batida.onca, batida.segurando, batida.teclas.length, batida.teclas[0][1]], ['galho', 80, 18, 1, 1, 'direita']);
        igual(batida.teclas[0][0] < -0.3 && batida.teclas[0][0] > -1 && batida.velocidade > 25, true, JSON.stringify(batida));
    });

    teste('gravador: o tempo no mato é o real em qualquer taxa de quadros, e a pausa da aba não conta', () => {
        for (const fps of [30, 60, 144, 240]) {
            const gravador = criarGravador();
            const partida = criarPartida(reta, { entre: () => [] });
            gravador.iniciar(1);
            let noMato = 0;
            for (let i = 0; i < fps * 6; i++) {
                const dt = i === fps * 4 ? 20 : 1 / fps;
                const antes = partida.tempo;
                partida.avancar({ direcao: 1, pular: false }, dt);
                gravador.anotar(partida, { direcao: 1, pular: false }, reta, dt);
                if (partida.cervo.foraDaTrilha) noMato += partida.tempo - antes;
            }
            const { segundosNoMato } = JSON.parse(gravador.texto());
            igual(noMato > 4 && Math.abs(segundosNoMato - noMato) < 0.02, true, `${fps} fps, ${segundosNoMato} em vez de ${noMato}:`);
        }
    });

    teste('gravador: cada partida vira uma linha, sem levar nada da anterior', () => {
        const gravador = criarGravador();
        gravador.iniciar(1);
        gravador.iniciar(2);
        const linhas = gravador.texto().split('\n').map(linha => JSON.parse(linha));
        igual(linhas.map(({ semente, batidas }) => [semente, batidas]), [[1, []], [2, []]]);
    });

    teste('gravador: o botão copia e, se não puder, mostra o texto', async () => {
        for (const bloqueado of [false, true]) {
            const raiz = document.createElement('div');
            raiz.innerHTML = '<button id="copiar" hidden></button><textarea id="dados" hidden></textarea>';
            const [botao, campo] = raiz.children;
            const gravador = criarGravador();
            gravador.iniciar(3);
            let copiado = '';
            const limpar = ligarBotaoDeCopiar(raiz, gravador, async texto => {
                if (bloqueado) throw new Error('bloqueado');
                copiado = texto;
            });
            botao.click();
            await new Promise(pronto => setTimeout(pronto));
            igual([botao.hidden, campo.hidden, bloqueado ? campo.value : copiado], [false, !bloqueado, gravador.texto()]);
            limpar();
            igual([botao.textContent, campo.hidden], ['Copiar dados', true]);
        }
    });
}
