# Fuga na Mata

Jogo de corrida em 3D para navegador, inspirado no estilo do clássico Top Gear, do Super Nintendo. Você controla um cervo que foge de uma onça por uma trilha na floresta, desviando de obstáculos, pulando e se abaixando. O objetivo é fugir pelo maior tempo possível.

**Jogue:** https://thaiann.github.io/fuga-na-mata/ (computador ou celular)

**Situação:** em construção. Já dá para jogar do início à captura, todo em pixel art (estilo HD-2D), dos bichos à floresta e aos obstáculos: a trilha é sorteada a cada partida, a velocidade cresce sem parar, e há galhos, laguinhos, moitas, coelhos que cruzam a trilha e uma coruja que só se vence abaixando. O cervo tem três corações: cada batida apaga um, deixa o cervo tonto e aproxima a onça, que aparece logo atrás dele. A partida acaba na terceira batida ou quando a onça o alcança; correr na grama também a aproxima. O melhor tempo fica salvo no navegador. O placar, numa plaquinha de madeira, mostra o tempo (dourado ao passar do recorde), os corações, que se partem a cada batida, e a onça chegando perto do cervo. Dos lados da trilha há esquilos, passarinhos e borboletas. Durante a corrida, o dia vira entardecer, noite de lua e estrelas, e amanhece de novo. Já tem tela inicial animada (o cervo bebendo num laguinho, com a onça à espreita), à qual se volta pela pausa ou depois da captura, e pausa. A corrida começa com um susto: a onça dá o bote, o cervo escapa, e ela cai no laguinho.

**Teclas:** setas para os lados desviam; espaço ou seta para cima pula; seta para baixo abaixa (no ar, desce mais rápido); P pausa e continua; M liga e desliga o som; Enter começa e joga de novo depois da captura.

**Celular:** deslize para os lados para desviar, para cima para pular e para baixo para abaixar. O jogo fica sempre em pé.

**Som:** música própria (um baião que acelera e ganha instrumentos com a onça perto, e fica mais suave à noite), galope, batidas, bichos, vento e sapos à noite, tudo criado em código. O botão ao lado da pausa liga e desliga. Alguns navegadores só liberam o som depois do primeiro clique ou toque.

## Como rodar

O projeto é estático, sem PHP e sem instalação de pacotes, mas precisa de um servidor local (não abre com duplo clique).

1. Com o WAMP ligado e um alias `/fuga-na-mata` apontando para a pasta do projeto, abra http://localhost/fuga-na-mata/.
2. Qualquer outro servidor de arquivos estáticos também serve.

## Modos de teste

- `?semente=7` no endereço repete a mesma pista (não vale recorde).
- `?medir` mostra a fluidez na tela: quadros por segundo, engasgos e nitidez. Nada é enviado.

## Testes

- No navegador: http://localhost/fuga-na-mata/testes.html
- No terminal (Windows, com Chrome ou Edge): `powershell -NoProfile -ExecutionPolicy Bypass -File ferramentas/rodar-testes.ps1`

## Tecnologia

JavaScript puro, com módulos, e [Three.js](https://threejs.org/) 0.188 (licença MIT, em `bibliotecas/three/LICENSE`). Modelos, cenário e sons são criados em código (os sons, com a Web Audio do navegador).

## Como foi feito

Projeto desenvolvido com o [Claude Code](https://claude.com/claude-code).

- **O que o Claude faz:** código, testes, documentação e revisões por um subagente revisor (o "juiz").
- **O que o autor faz:** define o que construir, revisa e testa cada etapa, e decide o plano e as escolhas de tecnologia.
