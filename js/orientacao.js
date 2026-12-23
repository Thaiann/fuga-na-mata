// O jogo fica sempre em pé no celular. O navegador não deixa travar a tela (no iPhone, de jeito nenhum), então,
// com o celular deitado, o css/jogo.css gira a página ao contrário. Aqui fica para que lado girar e onde o dedo está nela.

// giro: graus que a página girou. Devolve o lugar visto do jogo, a menos de um ponto fixo: o toque só usa a diferença.
export function endireitar(giro, x, y) {
    if (giro === -90) return [-y, x];
    if (giro === 90) return [y, -x];
    return [x, y];
}

export function criarOrientacao(raiz = document.documentElement, janela = window) {
    // A mesma condição do css/jogo.css. Tablet e computador ficam como estão.
    const deitado = janela.matchMedia('(pointer: coarse) and (orientation: landscape) and (max-height: 500px)');
    let giro = 0;
    function atualizar() {
        const angulo = janela.screen.orientation?.angle ?? janela.orientation ?? 90;
        giro = !deitado.matches ? 0 : (angulo + 360) % 360 === 270 ? 90 : -90;
        raiz.classList.toggle('gira-para-a-direita', giro === 90);
    }
    atualizar();
    janela.addEventListener('resize', atualizar);
    // De um lado deitado direto para o outro, o tamanho não muda. O segundo aviso é o dos iPhones antigos.
    janela.screen.orientation?.addEventListener?.('change', atualizar);
    janela.addEventListener('orientationchange', atualizar);
    return { lugar: ({ clientX, clientY }) => endireitar(giro, clientX, clientY) };
}
