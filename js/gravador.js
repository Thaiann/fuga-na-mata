// Modo de teste (?gravar no endereço): resume cada partida em números, para ajustar a dificuldade.
// Nada sai do navegador: o jogador copia o texto. A semente refaz a pista e os obstáculos depois.

import { DT_MAXIMO, puxaoDaCurva } from './movimento.js';

const ANTES_DA_BATIDA = 2;               // segundos de teclas guardados
const QUADRO_LENTO = 0.025;              // abaixo de 40 quadros por segundo

const curto = numero => Number(numero.toFixed(2));

export function criarGravador() {
    const partidas = [];
    let [atual, teclas, direcao, batidas, foraAntes] = [];

    function iniciar(semente) {
        atual = {
            semente, tempo: 0, metros: 0, segundosNoMato: 0, saidasDaTrilha: 0,
            quadros: 0, quadrosLentos: 0, piorQuadroMs: 0, batidas: [],
        };
        [teclas, direcao, batidas, foraAntes] = [[], 0, 0, false];
        partidas.push(atual);
    }

    // Um quadro já jogado: os comandos que valeram nele e como a partida ficou.
    function anotar(partida, comandos, pista, dt) {
        const { cervo, tempo } = partida;
        if (!(dt > 0)) return;
        atual.quadros++;
        if (dt > QUADRO_LENTO) atual.quadrosLentos++;
        atual.piorQuadroMs = Math.max(atual.piorQuadroMs, Math.round(dt * 1000));
        const andado = Math.min(dt, DT_MAXIMO);                      // o que a partida contou deste quadro
        atual.tempo = tempo;
        atual.metros = Math.round(cervo.s);
        if (cervo.foraDaTrilha) atual.segundosNoMato += andado;
        if (cervo.foraDaTrilha && !foraAntes) atual.saidasDaTrilha++;
        foraAntes = cervo.foraDaTrilha;

        const inicioDoQuadro = tempo - andado;
        if (comandos.direcao !== direcao) {
            direcao = comandos.direcao;
            teclas.push([inicioDoQuadro, direcao < 0 ? 'esquerda' : direcao > 0 ? 'direita' : 'solta']);
        }
        if (comandos.pular) teclas.push([inicioDoQuadro, 'pulo']);
        teclas = teclas.filter(([quando]) => tempo - quando <= ANTES_DA_BATIDA);

        if (partida.batidas === batidas) return;
        batidas = partida.batidas;
        const { tipo, s, lateral, meiaLargura } = partida.batido;
        atual.batidas.push({
            tempo: curto(tempo), tipo, s: curto(s),
            obstaculo: [curto(lateral), curto(meiaLargura)],
            cervo: curto(cervo.lateral), altura: curto(cervo.altura),
            velocidade: Math.round(cervo.velocidade * 2),            // a batida já cortou metade
            puxaoDaCurva: curto(puxaoDaCurva(pista.ponto(cervo.s).curva, cervo.velocidade * 2)),
            onca: curto(partida.distancia),
            segurando: direcao,
            teclas: teclas.map(([quando, tecla]) => [curto(quando - tempo), tecla]),
        });
    }

    // Uma linha por partida. O arredondamento é só aqui: a cada quadro, o erro se acumularia.
    const texto = () => partidas.map(partida => JSON.stringify({
        ...partida, tempo: curto(partida.tempo), segundosNoMato: curto(partida.segundosNoMato),
    })).join('\n');

    return { iniciar, anotar, texto, partidas };
}

// Botão na tela de captura. Sem acesso à área de transferência, mostra o texto para copiar à mão.
export function ligarBotaoDeCopiar(raiz, gravador, copiar = texto => navigator.clipboard.writeText(texto)) {
    const [botao, campo] = ['#copiar', '#dados'].map(seletor => raiz.querySelector(seletor));
    botao.hidden = false;
    botao.addEventListener('click', async () => {
        botao.blur();                    // o Enter volta a ser "jogar de novo"
        try {
            await copiar(gravador.texto());
            botao.textContent = `Copiado: ${gravador.partidas.length} partida(s)`;
        } catch {
            campo.value = gravador.texto();
            campo.hidden = false;
            campo.select();
        }
    });
    return () => {
        botao.textContent = 'Copiar dados';
        campo.hidden = true;
    };
}
