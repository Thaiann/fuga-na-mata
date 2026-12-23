# Fuga na Mata

Um cervo, uma onça e uma trilha sem fim. Jogo de corrida em 3D para navegador, com visual em pixel art e a câmera atrás do personagem, como no clássico Top Gear, do Super Nintendo. Desvie, pule, abaixe e fuja pelo maior tempo possível.

### ▶ [Jogar agora](https://thaiann.github.io/fuga-na-mata/)

No computador ou no celular, sem instalar nada.

![Tela inicial: o cervo bebe num laguinho, e a onça espreita atrás de uma moita](docs/imagens/inicio.jpg)

## Como se joga

A onça começa 30 metros atrás do cervo, e a velocidade cresce sem parar. O cervo tem três corações: cada batida apaga um, deixa o cervo tonto e aproxima a onça. Correr na grama também a aproxima. A partida acaba na terceira batida ou quando a onça alcança o cervo.

| Ação | Computador | Celular |
| --- | --- | --- |
| Desviar | Setas para os lados | Deslizar para os lados |
| Pular | Espaço ou seta para cima | Deslizar para cima |
| Abaixar (no ar, desce mais rápido) | Seta para baixo | Deslizar para baixo |
| Pausar e continuar | P ou o botão | Botão |
| Ligar e desligar o som | M ou o botão | Botão |
| Começar e jogar de novo | Enter ou o botão | Botão |
| Voltar à tela inicial | Botão, na pausa ou na captura | Botão, na pausa ou na captura |

| Obstáculo | Como passar |
| --- | --- |
| Galho caído | Pulando |
| Laguinho | Pulando ou desviando |
| Moita | Só desviando |
| Coelho que cruza a trilha | Pulando ou desviando |
| Coruja | Só abaixando |

## O que tem no jogo

- **Trilha sorteada a cada partida**, com curvas e morros, e sempre com passagem entre os obstáculos.
- **Dia e noite durante a corrida:** o dia vira entardecer, noite de lua e estrelas, e amanhece de novo.
- **Abertura animada:** a onça dá o bote, o cervo escapa, e ela cai no laguinho.
- **Música própria:** um baião que acelera e ganha instrumentos com a onça perto, e fica mais suave à noite.
- **Efeitos sonoros** de galope, batidas, bichos, vento e sapos à noite.
- **Placar numa plaquinha de madeira:** tempo, corações e a distância da onça.
- **Recorde salvo no navegador.** O tempo fica dourado ao passar dele.
- **Bichinhos nos lados da trilha:** esquilos, passarinhos e borboletas.
- **No celular**, a corrida é toda por gestos, com o jogo sempre em pé.

Alguns navegadores só liberam o som depois do primeiro clique ou toque.

## Imagens

| De dia, com a onça por perto | Entardecer |
| --- | --- |
| ![O cervo corre ao lado da trilha, com a onça logo atrás e duas moitas à frente](docs/imagens/dia.jpg) | ![O cervo corre pela trilha sob um céu alaranjado](docs/imagens/entardecer.jpg) |
| **Noite, com uma coruja à frente** | **A captura** |
| ![O cervo corre à noite, sob a lua cheia, e uma coruja vem na direção dele](docs/imagens/noite.jpg) | ![Aviso "A onça te pegou!", com o tempo da fuga e os botões para jogar de novo](docs/imagens/captura.jpg) |

<img src="docs/imagens/celular.jpg" width="260" alt="O jogo na largura de um celular: o cervo pula um galho caído">

## Como rodar no seu computador

O projeto é estático, sem instalação de pacotes, mas precisa de um servidor local (não abre com duplo clique).

- Com o WAMP, crie um alias `/fuga-na-mata` apontando para a pasta do projeto e abra http://localhost/fuga-na-mata/.
- Qualquer outro servidor de arquivos estáticos também serve.

No endereço, `?semente=7` repete a mesma pista (não vale recorde), e `?medir` mostra a fluidez na tela: quadros por segundo, engasgos e nitidez. Nada é enviado.

### Testes

- No navegador: http://localhost/fuga-na-mata/testes.html
- No terminal (Windows, com Chrome ou Edge): `powershell -NoProfile -ExecutionPolicy Bypass -File ferramentas/rodar-testes.ps1`

## Tecnologia

- JavaScript puro, com módulos, sem etapa de compilação.
- [Three.js](https://threejs.org/) 0.188 para o 3D (licença MIT, em `bibliotecas/three/LICENSE`).
- Web Audio, do próprio navegador, para a música e os efeitos.
- Modelos, texturas, cenário e sons criados em código: nenhum arquivo de arte ou áudio de terceiros.

O que cada arquivo faz está em [docs/arquitetura.md](docs/arquitetura.md), e o porquê das escolhas, em [docs/decisoes.md](docs/decisoes.md).

## Como foi feito

Projeto desenvolvido com o [Claude Code](https://claude.com/claude-code), uma etapa por vez.

- **O que o Claude fez:** o código, a arte, a música, os testes e a documentação, com as entregas conferidas por um subagente revisor (o "juiz").
- **O que eu fiz:** defini a ideia do jogo, aprovei os planos, joguei e pedi mudanças. Vieram de mim, por exemplo, os três corações, a velocidade maior, a floresta em pixel art, um placar mais caprichado e o jogo sempre em pé no celular.
