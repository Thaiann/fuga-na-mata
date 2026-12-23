// Mostra a tela em que o jogo está (js/fluxo.js) e liga os botões dela. A captura fica com o placar.

import { formatarTempo } from './placar.js';

// O que aparece em cada tela; o resto fica escondido.
const PARTES = {
    '#inicio': ['inicio'],
    '#placar': ['corrida', 'pausa', 'contagem', 'captura'],
    '#pausar': ['corrida', 'contagem'],
    '#pausa': ['pausa'],
    '#contagem': ['contagem'],
};
// O botão que Enter e espaço acionam ao abrir a tela. Na captura não há: quem ainda martela o pulo recomeçaria sem querer.
const PRINCIPAL = { inicio: '#jogar', pausa: '#continuar' };

// Com outro dedo na tela, o celular não manda o clique. Nos cartões, o botão vale ao soltar o dedo em cima dele:
// ao tocar, quem ainda desliza na hora da captura recomeçaria sem querer.
function aceitarSegundoDedo(botao) {
    botao.addEventListener('touchend', evento => {
        const { clientX: x, clientY: y } = evento.changedTouches[0];
        const { left, right, top, bottom } = botao.getBoundingClientRect();
        if (x < left || x > right || y < top || y > bottom) return;
        evento.preventDefault();         // sem um segundo clique
        botao.click();
    });
}

export function criarTelas(raiz, fluxo) {
    const buscar = seletor => raiz.querySelector(seletor);
    const partes = Object.entries(PARTES).map(([seletor, telas]) => [buscar(seletor), telas]);
    const [contagem, recorde] = ['#contagem', '#recorde-inicio'].map(buscar);
    for (const acao of ['jogar', 'pausar', 'continuar', 'recomecar']) buscar(`#${acao}`).addEventListener('click', fluxo[acao]);
    for (const botao of raiz.querySelectorAll('.voltar')) botao.addEventListener('click', fluxo.voltarAoInicio);
    for (const botao of raiz.querySelectorAll('.botao, .som')) aceitarSegundoDedo(botao);
    // A pausa vale já ao tocar; o preventDefault evita um clique atrasado no cartão que abriu.
    buscar('#pausar').addEventListener('touchstart', evento => {
        evento.preventDefault();
        fluxo.pausar();
    });

    let tela;
    let numero;
    return {
        // Só mexe na página quando algo muda.
        atualizar(melhor) {
            if (fluxo.numero !== numero) {
                numero = fluxo.numero;
                contagem.textContent = numero || '';
            }
            if (fluxo.tela === tela) return;
            tela = fluxo.tela;
            for (const [parte, telas] of partes) parte.hidden = !telas.includes(tela);
            recorde.hidden = !melhor;
            recorde.textContent = `Recorde: ${formatarTempo(melhor)}`;
            buscar(PRINCIPAL[tela])?.focus();
        },
    };
}

// O botão de som e a tecla M. A tecla fica aqui, e não no js/controles.js, porque o navegador só libera o som dentro
// do próprio evento, e lá os comandos esperam o próximo quadro.
export function ligarBotaoDeSom(raiz, som, alvo = window) {
    const botao = raiz.querySelector('#som');
    const mostrar = () => botao.setAttribute('aria-pressed', String(!som.mudo));
    const alternar = () => {
        som.alternar();
        mostrar();
    };
    botao.addEventListener('click', alternar);
    // Sem tomar o foco (o espaço continua pulando) nem pular o susto.
    botao.addEventListener('mousedown', evento => evento.preventDefault());
    botao.addEventListener('pointerdown', evento => evento.stopPropagation());
    alvo.addEventListener('keydown', evento => {
        if (evento.code === 'KeyM' && !evento.repeat && !evento.ctrlKey && !evento.altKey && !evento.metaKey) alternar();
    });
    mostrar();
}
