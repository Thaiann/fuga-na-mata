// O toque do celular, traduzido para os mesmos comandos das teclas (js/controles.js). Tudo é deslize, em qualquer lugar da tela:
// para um lado, desvia enquanto o dedo ficar; para cima, pula; para baixo, abaixa enquanto o dedo ficar.

const DESLIZE = 24;                      // pontos da tela, na vertical, para contar como gesto
const JANELA = 0.15;                     // segundos em que eles precisam caber: ajeitar o dedo devagar não é gesto
const PARADO = 0.05;                     // sem notícia do dedo por mais que isso, ele estava parado
const DESLIZE_DE_LADO = 16;              // pontos para começar a desviar, ou para trocar de lado
const EMBALO = 0.15;                     // segundos que o deslize de lado mais curto ainda desvia

// tela: o elemento que recebe os dedos; os botões por cima dele ficam de fora. relogio: em segundos.
// lugar: onde o dedo está, visto do jogo (js/orientacao.js).
export function criarToque(tela, relogio = () => performance.now() / 1000, lugar = ({ clientX, clientY }) => [clientX, clientY]) {
    // Cada dedo: lado (-1, 0 ou 1) e vez (quando começou); andou, menor e maior (na horizontal); abaixando;
    // pontos (o rastro recente), sentido e ate (do último gesto na vertical).
    const dedos = new Map();
    let embalo = { lado: 0, ate: 0 };
    let ladoTocado = 0;                  // desde a última leitura: o deslize mais curto que um quadro também conta
    let pular = false;
    let abaixou = false;

    // Vale o dedo que deslizou de lado por último; ao soltá-lo, volta a valer o outro.
    const quemDesvia = () => [...dedos.values()]
        .filter(({ lado }) => lado)
        .reduce((ultimo, dedo) => !ultimo || dedo.vez >= ultimo.vez ? dedo : ultimo, null);

    function desviar(dedo, dx, agora) {
        dedo.andou += dx;
        dedo.menor = Math.min(dedo.menor, dedo.andou);
        dedo.maior = Math.max(dedo.maior, dedo.andou);
        const lado = dedo.andou - dedo.menor >= DESLIZE_DE_LADO ? 1 : dedo.maior - dedo.andou >= DESLIZE_DE_LADO ? -1 : 0;
        if (!lado) return;
        if (lado !== dedo.lado) {
            embalo = { lado, ate: agora + EMBALO };
            ladoTocado = lado;
        }
        [dedo.lado, dedo.vez, dedo.menor, dedo.maior] = [lado, agora, dedo.andou, dedo.andou];
    }

    function gesto(dedo, sentido, agora) {
        const continua = dedo.sentido === sentido && agora <= dedo.ate;
        [dedo.sentido, dedo.ate] = [sentido, agora + JANELA];
        dedo.menor = dedo.maior = dedo.andou;        // o começo torto do gesto não conta para o lado
        if (continua) return;            // um deslize comprido é um gesto só
        dedo.abaixando = sentido > 0;
        if (sentido < 0) pular = true;
        else [abaixou, pular] = [true, false];
    }

    function mover(evento) {
        const dedo = dedos.get(evento.pointerId);
        if (!dedo) return;
        const agora = relogio();
        const [x, y] = lugar(evento);
        const ultimo = dedo.pontos.at(-1);
        // Só o movimento mais deitado que em pé desvia: o pulo meio torto não puxa o cervo.
        if (Math.abs(x - ultimo.x) > Math.abs(y - ultimo.y)) desviar(dedo, x - ultimo.x, agora);
        ultimo.quando = Math.max(ultimo.quando, agora - PARADO);
        dedo.pontos = dedo.pontos.filter(({ quando }) => agora - quando <= JANELA);
        const de = dedo.pontos.find(ponto => Math.abs(y - ponto.y) >= DESLIZE && Math.abs(y - ponto.y) > Math.abs(x - ponto.x));
        if (de) {
            gesto(dedo, Math.sign(y - de.y), agora);
            dedo.pontos = [];
        }
        dedo.pontos.push({ x, y, quando: agora });
    }

    tela.addEventListener('pointerdown', evento => {
        if (evento.pointerType !== 'touch') return;
        const [x, y] = lugar(evento);
        dedos.set(evento.pointerId, {
            lado: 0, vez: 0, andou: 0, menor: 0, maior: 0, abaixando: false, pontos: [{ x, y, quando: relogio() }], sentido: 0, ate: 0,
        });
    });
    tela.addEventListener('pointermove', mover);
    tela.addEventListener('pointerup', evento => {
        mover(evento);                   // o deslize mais rápido que um quadro só aparece aqui
        dedos.delete(evento.pointerId);
    });
    tela.addEventListener('pointercancel', evento => dedos.delete(evento.pointerId));
    // Segurar o dedo não abre o menu do navegador.
    tela.addEventListener('contextmenu', evento => {
        if (dedos.size || evento.pointerType === 'touch') evento.preventDefault();
    });

    return {
        ler() {
            const comandos = {
                direcao: ladoTocado || (quemDesvia()?.lado ?? (relogio() < embalo.ate ? embalo.lado : 0)),
                abaixar: abaixou || [...dedos.values()].some(({ abaixando }) => abaixando),
                pular,
                abaixou,
            };
            [ladoTocado, pular, abaixou] = [0, false, false];
            return comandos;
        },
        soltar() {
            dedos.clear();
            embalo = { lado: 0, ate: 0 };
            [ladoTocado, pular, abaixou] = [0, false, false];
        },
    };
}
