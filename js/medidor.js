// O medidor de fluidez (?medir no endereço): quadros por segundo da corrida, engasgos e nitidez, num quadrinho na tela.
// Serve para ver o desempenho no celular de verdade. Nada é salvo nem enviado.

import { formatarTempo } from './placar.js';

const TRECHO = 30;                       // segundos em cada média da lista: mostra se o jogo pesa com o tempo
const ENGASGO = 50;                      // ms: um quadro assim já se percebe
const TRAVADA = 1;                       // segundos: contada à parte, para um quadro só não estragar a média
const [FAIXA, FAIXAS] = [1, 200];        // os tempos dos quadros, contados de 1 em 1 ms

// Só as contas. Junta todas as partidas desde que a página abriu.
export function criarContas() {
    const contagem = new Uint32Array(FAIXAS + 1);
    const trechos = [];                  // { quadros, segundos }
    let [quadros, segundos, conta, engasgos, travadas] = [0, 0, 0, 0, 0];

    // dt: segundos desde o quadro anterior; trabalho: ms que o processador gastou no jogo nesse quadro.
    function anotar(dt, trabalho) {
        if (!(dt > 0)) return;
        if (dt >= TRAVADA) {
            travadas++;
            return;
        }
        const trecho = trechos[Math.floor(segundos / TRECHO)] ??= { quadros: 0, segundos: 0 };
        trecho.quadros++;
        trecho.segundos += dt;
        quadros++;
        segundos += dt;
        conta += trabalho;
        engasgos += dt * 1000 >= ENGASGO;
        contagem[Math.min(FAIXAS, Math.floor(dt * 1000 / FAIXA))]++;
    }

    // O tempo que só 1 em cada 100 quadros passa, em ms.
    function pior() {
        let faltam = Math.max(1, Math.ceil(quadros / 100));
        let faixa = FAIXAS;
        while (faixa > 0 && (faltam -= contagem[faixa]) > 0) faixa--;
        return faixa * FAIXA;
    }

    return {
        anotar,
        get resumo() {
            const porSegundo = ({ quadros, segundos }) => segundos ? Math.round(quadros / segundos) : 0;
            return {
                segundos, engasgos, travadas, pior: quadros ? pior() : 0,
                media: porSegundo({ quadros, segundos }),
                trabalho: quadros ? conta / quadros : 0,
                trechos: Array.from(trechos, trecho => trecho ? porSegundo(trecho) : 0),
            };
        },
    };
}

function placaDeVideo(renderizador) {
    const gl = renderizador.getContext();
    const extensao = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(extensao?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
}

export function criarMedidor(raiz, { renderizador, nitidez }) {
    const contas = criarContas();
    const quadro = raiz.createElement('pre');
    quadro.className = 'medidor-de-fluidez';
    raiz.body.append(quadro);
    const placa = placaDeVideo(renderizador);
    let proxima = 0;

    function escrever() {
        const { segundos, media, pior, engasgos, travadas, trabalho, trechos } = contas.resumo;
        quadro.hidden = segundos === 0;      // antes da primeira corrida, cobriria a ajuda
        const { width, height } = renderizador.domElement;
        quadro.textContent = [
            `${media} quadros/s em ${formatarTempo(segundos)} de corrida`,
            `a cada ${TRECHO} s: ${trechos.slice(-10).join(' ') || '-'}`,
            `piores: ${pior} ms   engasgos: ${engasgos}   travadas: ${travadas}`,
            `processador: ${trabalho.toFixed(1)} ms   nitidez: ${Math.round(nitidez.fator * 100)}%`,
            `desenho: ${width}x${height}   tela: ${innerWidth}x${innerHeight} x${devicePixelRatio.toFixed(2)}`,
            placa,
        ].join('\n');
    }

    escrever();
    return {
        // Fora da corrida, só escreve: o tempo parado na pausa ou no cartão não é fluidez.
        anotar(correndo, dt, trabalho, agora) {
            if (correndo) contas.anotar(dt, trabalho);
            if (agora < proxima) return;
            proxima = agora + 500;       // escrever a cada quadro pesaria na própria medida
            escrever();
        },
    };
}
