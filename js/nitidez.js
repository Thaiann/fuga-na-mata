// A nitidez do cenário se ajusta ao computador: cai quando os quadros demoram e volta quando eles se firmam.
//
// O monitor prende o ritmo dos quadros, então o tempo entre eles não mostra se há folga. Por isso a volta é
// uma tentativa: se os quadros piorarem logo depois, ela é desfeita e a próxima demora mais.

const PONTOS = 850000;                   // teto do desenho, em pontos
const DENSIDADE_MAXIMA = 1.5;
const [MINIMA, DEGRAU] = [0.5, 0.1];
const LENTO = 18.5;                      // ms por quadro
const FIRME = 17.6;                      // um monitor de 60 quadros por segundo dá 16,7
const JANELA = 45;                       // quadros em cada medida
const TROPECOS = 4;                      // os piores de cada medida não contam: são engasgos, não falta de placa
const ESPERA = [8, 128];                 // medidas firmes antes de tentar subir: a primeira vez e o máximo
const GANHO_MINIMO = 0.9;                // no mínimo de nitidez, o quadro tem de cair a isto do que era
const VALIDADE = [40, 320];              // medidas em que o teto vale, sem nova conferida: a primeira vez e o máximo
const PARADO = 1;                        // segundos: aba escondida, não quadro lento

export function criarNitidez(aoMudar) {
    let fator = 1;
    let tempos = [];
    let firmes = 0;
    let espera = ESPERA[0];
    let tentativa = false;               // acabou de subir: a próxima medida diz se deu certo
    let queda = null;                    // { fator, media } de quando começou a cair
    let teto = 0;                        // ritmo que baixar a nitidez não melhora (economia de energia, por exemplo)
    let validade = VALIDADE[0];
    let restam = 0;                      // medidas até conferir o teto de novo: a carga ou o limite podem ter mudado

    // Tamanho do desenho, em pontos, para uma área da tela.
    function tamanho(largura, altura) {
        const densidade = Math.min(window.devicePixelRatio, DENSIDADE_MAXIMA);
        const escala = densidade * Math.min(1, Math.sqrt(PONTOS / (largura * altura * densidade ** 2))) * fator;
        return [largura, altura].map(lado => Math.max(1, Math.round(lado * escala)));
    }

    function mudar(novo) {
        const limitado = Math.round(Math.max(MINIMA, Math.min(1, novo)) * 100) / 100;
        firmes = 0;
        if (limitado === fator) return;
        fator = limitado;
        aoMudar();
    }

    function avaliar(media) {
        if (teto && --restam <= 0) [teto, queda] = [0, null];
        const lento = media > Math.max(LENTO, teto * 1.1);
        if (lento) {
            if (tentativa) espera = Math.min(ESPERA[1], espera * 2);
            tentativa = false;
            queda ??= { fator, media };
            if (fator > MINIMA) return mudar(fator - DEGRAU);
            // Chegou ao mínimo e quase nada melhorou: o limite não é a placa. Volta ao que era.
            if (media > queda.media * GANHO_MINIMO) {
                teto = media;
                restam = validade;
                validade = Math.min(VALIDADE[1], validade * 2);
                mudar(queda.fator);
            }
            queda = null;
            return;
        }
        tentativa = false;
        if (media > FIRME && media > teto * 1.1) return;
        queda = null;
        if (media <= FIRME) [teto, validade] = [0, VALIDADE[0]];
        if (fator === 1 || ++firmes < espera) return;
        mudar(fator + DEGRAU);
        tentativa = true;
    }

    function anotar(dt) {
        if (!(dt > 0 && dt < PARADO)) return;
        tempos.push(dt * 1000);
        if (tempos.length < JANELA) return;
        const uteis = tempos.sort((a, b) => a - b).slice(0, JANELA - TROPECOS);
        tempos = [];
        avaliar(uteis.reduce((soma, tempo) => soma + tempo) / uteis.length);
    }

    return { tamanho, anotar, get fator() { return fator; } };
}
