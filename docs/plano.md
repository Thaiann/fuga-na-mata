# Plano do Fuga na Mata

## Ideia do jogo

O que o usuário já pediu:

- **Estilo:** corrida como no Top Gear (Super Nintendo), com a câmera atrás do personagem e a pista vindo na direção do jogador.
- **História:** o jogador controla um animal (um cervo) que foge de outro (uma onça) por uma trilha livre na floresta.
- **Abertura:** o cervo bebe num laguinho, e a onça espreita atrás dele, meio escondida (mudou na etapa 5). O cervo percebe a onça, se assusta e dispara; a onça corre atrás. Tom de comédia.
- **Controles:** setas para esquerda e direita, e um botão de pulo.
- **Obstáculos na trilha:** galhos, laguinhos, animais cruzando e coisas do gênero, para desviar ou pular.
- **Velocidade:** aumenta quanto mais o cervo corre, sem nunca estabilizar: as partidas são rápidas, e a dificuldade sempre vence no fim (mudou na etapa 3D).
- **Batida:** o cervo fica tonto, com um efeito visual, e perde velocidade; a onça se aproxima.
- **Objetivo:** fugir pelo maior tempo possível sem ser capturado.
- **Cenário:** mato, árvores e outros animaizinhos aparecendo dos lados da trilha; céu limpo; variação de dia e noite, com a luminosidade mudando.
- **Visual:** 3D se possível, alegre, bonito e chamativo, que agrade até uma criança, mas sem ser infantil demais.
- **Som:** agradável, com clima de floresta, e dinâmico.
- **Arte e som próprios:** criados pelo Claude, em código. Nada de terceiros, baixado ou pago.
- **Tecnologia:** a mais adequada e atual para esse tipo de jogo; a escolha é do Claude, com pesquisa antes.
- **Plataforma:** navegador primeiro. Celular pelo próprio navegador, desde a etapa 5B.

## Decidido na etapa 1

Biblioteca 3D, onça na tela, captura, som, recorde, movimento, pista e teclas: em `docs/decisoes.md`.

## Etapas

Etapa nova só entra aqui com o ok do usuário.

Etapa fechada fica em uma linha; o detalhe está em `docs/historico.md`.

- [x] **1.** Plano definido com o usuário: Three.js e as decisões do jogo.
- [x] **2.** Trilha sorteada com curvas e morros, e o cervo que desvia e pula.
- [x] **3A.** Partida completa com formas simples, da largada à captura.
- [x] **3B.** Jogo mais rápido e fileiras de várias pedras.
- [x] **3C.** Onça na tela, coelhos cruzando e recorde salvo.
- [x] **3D.** Velocidade que nunca estabiliza, acertada pelos dados das partidas.
- [x] **3E.** Três corações e a barra da onça.
- [x] **4.** Cervo e onça em pixel art, no estilo HD-2D.
- [x] **4B.** Floresta e chão em pixel art.
- [x] **4C.** Obstáculos em pixel art e bichinhos dos lados.
- [x] **4D.** Pendências de tela e desenho corrigidas.
- [x] **4E.** Pendências de lógica corrigidas, sem o modo `?gravar`.
- [x] **5.** Tela inicial com a cena do laguinho, pausa e captura.
- [x] **5A.** O susto entre o "Jogar" e a corrida.
- [x] **5A2.** Placar de madeira com a trilha da onça.
- [x] **5A3.** Seta para baixo e a coruja que obriga a abaixar.
- [x] **5B.** Jogo inteiro por deslize e, no celular, sempre em pé.
- [x] **5C.** Primeira publicação no github.io e medidor `?medir`.
- [x] **7.** Dia e noite, numa volta de 1min30.
- [x] **8A.** Efeitos sonoros, sons da floresta e botão de mudo.
- [x] **8B.** Música própria e botão "Tela inicial".
- [x] **9A.** Três defeitos pequenos corrigidos.
- [x] **9B.** README final e versão final no github.io.

Depois da etapa 9: versão para loja, se o usuário quiser.
