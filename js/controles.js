// Controles do jogador. O resto do jogo só conhece o que ler() devolve;
// o toque do celular entra aqui no futuro, sem mudar mais nada.

const ACOES = {
    ArrowLeft: 'esquerda',
    ArrowRight: 'direita',
    ArrowUp: 'pulo',
    Space: 'pulo',
};

export function criarControles(alvo = window) {
    const apertadas = new Set();
    let pular = false;

    alvo.addEventListener('keydown', evento => {
        const acao = ACOES[evento.code];
        if (!acao || evento.ctrlKey || evento.altKey || evento.metaKey) return;
        evento.preventDefault();         // seta e espaço não rolam a página
        // Segurar a tecla não repete o pulo.
        if (acao === 'pulo' && !evento.repeat) pular = true;
        apertadas.add(acao);
    });
    alvo.addEventListener('keyup', evento => apertadas.delete(ACOES[evento.code]));
    // Ao trocar de janela, o keyup não chega: solta tudo.
    alvo.addEventListener('blur', () => {
        apertadas.clear();
        pular = false;
    });

    return {
        // direcao: -1 esquerda, 0, 1 direita. pular: verdadeiro uma vez por toque.
        ler() {
            const comandos = {
                direcao: Number(apertadas.has('direita')) - Number(apertadas.has('esquerda')),
                pular,
            };
            pular = false;
            return comandos;
        },
    };
}
