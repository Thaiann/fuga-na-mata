// Controles do jogador. O resto do jogo só conhece o que ler() devolve;
// o toque do celular entra aqui no futuro, sem mudar mais nada.

const ACOES = {
    ArrowLeft: 'esquerda',
    ArrowRight: 'direita',
    ArrowUp: 'pulo',
    Space: 'pulo',
    Enter: 'recomecar',
    NumpadEnter: 'recomecar',
    KeyP: 'pausar',
};

export function criarControles(alvo = window) {
    const apertadas = new Set();
    const tocadas = new Set();           // desde a última leitura: o toque mais curto que um quadro também conta
    let pular = false;
    let recomecar = false;
    let pausar = false;

    alvo.addEventListener('keydown', evento => {
        const acao = ACOES[evento.code];
        if (!acao || evento.ctrlKey || evento.altKey || evento.metaKey) return;
        // Num botão focado, Enter e espaço são do navegador: acionam o botão.
        if ((acao === 'pulo' || acao === 'recomecar') && evento.target instanceof HTMLButtonElement) return;
        evento.preventDefault();         // seta e espaço não rolam a página
        // Segurar a tecla não repete o pulo.
        if (acao === 'pulo' && !evento.repeat) pular = true;
        if (acao === 'recomecar' && !evento.repeat) recomecar = true;
        if (acao === 'pausar' && !evento.repeat) pausar = true;
        apertadas.add(acao);
        tocadas.add(acao);
    });
    alvo.addEventListener('keyup', evento => apertadas.delete(ACOES[evento.code]));
    // Ao trocar de janela, o keyup não chega: solta tudo.
    alvo.addEventListener('blur', () => {
        apertadas.clear();
        tocadas.clear();
        [pular, recomecar, pausar] = [false, false, false];
    });

    return {
        // direcao: -1 esquerda, 0, 1 direita. pular, recomecar e pausar: verdadeiros uma vez por toque.
        ler() {
            const vale = acao => Number(apertadas.has(acao) || tocadas.has(acao));
            const comandos = {
                direcao: vale('direita') - vale('esquerda'),
                pular,
                recomecar,
                pausar,
            };
            tocadas.clear();
            [pular, recomecar, pausar] = [false, false, false];
            return comandos;
        },
    };
}
