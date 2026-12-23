# Plano do Fuga na Mata

## Ideia do jogo

O que o usuário já pediu:

- **Estilo:** corrida como no Top Gear (Super Nintendo), com a câmera atrás do personagem e a pista vindo na direção do jogador.
- **História:** o jogador controla um animal (um cervo) que foge de outro (uma onça) por uma trilha livre na floresta.
- **Abertura:** os dois começam parados, um ao lado do outro. O cervo percebe a onça, se assusta e dispara; a onça corre atrás. Tom de comédia.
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
- **Plataforma:** navegador primeiro. Celular no futuro, com o jogo completo; vale prever isso desde o começo.

## Decidido na etapa 1

Biblioteca 3D, onça na tela, captura, som, recorde, movimento, pista e teclas: em `docs/decisoes.md`.

## Etapas

Etapa nova só entra aqui com o ok do usuário.

- [x] **Etapa 1: definir o plano com o usuário.** Entregou a escolha do Three.js, as 7 decisões do jogo e as etapas 2 a 9. Pedido: pesquisa curta da tecnologia 3D, resposta a cada decisão em aberto e lista das próximas etapas neste arquivo.
  - Pronto quando: todas as decisões em aberto têm resposta registrada em `docs/decisoes.md`, e as próximas etapas estão aqui, cada uma com pronto quando, teto, tamanho, testador e prova visual, com o ok do usuário.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: não entra.
  - Prova visual: não.
- [x] **Etapa 2: trilha e movimento.** Entregou a trilha sorteada com curvas e morros, e um cervo provisório que desvia e pula. Pedido: Three.js no projeto (com o `LICENSE`), câmera atrás do cervo, trilha com curvas e morros, controles separados do resto do código.
  - Pronto quando:
    - o cervo provisório corre, desvia e pula numa trilha com curvas e morros;
    - a pista muda a cada partida e sempre tem passagem: nesta etapa, dá para ficar na trilha em qualquer curva sorteada;
    - a curva puxa o cervo para fora;
    - fora da trilha, ele fica mais lento;
    - os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [x] **Etapa 3A: jogar até ser capturado.** Entregou a partida completa com formas simples, da largada à captura e ao "jogar de novo". Pedido: obstáculos parados (galho, laguinho e pedra), velocidade crescente, batida, tontura, distância da onça, captura, placar e jogar de novo, com formas simples.
  - Pronto quando: dá para jogar do início à captura e recomeçar; toda pista sorteada nos testes tem passagem até na velocidade máxima; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: entra.
  - `/code-review`: sim.
  - Prova visual: sim.
- [x] **Etapa 3B: velocidade e dificuldade.** Entregou o jogo de 30 a 65 m/s, com câmera mais perto e fileiras de várias pedras; os números são provisórios, e o ajuste fino fica para quando entrarem a onça e os bichos (decisão do usuário depois de jogar). Pedido: jogo mais rápido, com a sensação de velocidade do jogo do dinossauro do Chrome, e mais difícil (pedidos do usuário depois de jogar a 3A).
  - Pronto quando: o usuário jogou e aprovou a velocidade e a dificuldade; toda pista sorteada nos testes tem passagem até na velocidade máxima; pular sem olhar dura no máximo ~30 s na mediana da simulação; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [x] **Etapa 3C: onça, bichos e recorde.** Entregou coelhos cruzando, a onça na tela e o recorde salvo, com o jogo de 44 a 95 m/s e o modo de teste `?gravar`; a aprovação da dificuldade passou para a 3D (pedido do usuário). Pedido: onça provisória na parte de baixo da tela quando está perto, animais cruzando a trilha e o melhor tempo salvo no navegador.
  - Pronto quando: a onça aparece e some conforme a distância; os animais cruzam sem fechar a passagem; o recorde continua salvo ao reabrir o jogo; pular sem olhar dura no máximo ~30 s na mediana da simulação; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / M (uso do plano).
  - Testador: entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [x] **Etapa 3D: dificuldade pelos dados das partidas.** Entregou a velocidade que nunca estabiliza (~94 m/s em 1min30, ~121 em 2 min), mais curvas, a névoa que se afasta, a onça mais tempo na tela e a velocidade no placar. Pedido: analisar as partidas que o usuário gravou no modo `?gravar` e acertar velocidade, tempo de reação, curva e o tempo da onça na tela.
  - Ordem: analisar os dados antes de mudar qualquer número (a semente só refaz a pista com os números em que a partida foi jogada); mostrar o que causou as batidas; propor o ajuste; o usuário joga de novo.
  - Pronto quando: a causa de cada batida gravada foi explicada; o usuário jogou e aprovou a velocidade e a dificuldade; toda pista sorteada nos testes tem passagem até os 4 minutos de partida; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 rodadas de ajuste, e 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: entra se o ajuste mudar o sorteio ou o movimento.
  - `/code-review`: não.
  - Prova visual: sim, se mudar algo na tela.
- [x] **Etapa 3E: vida do cervo.** Entregou os três corações (a terceira batida acaba com a partida), a barra da onça em verde, amarelo e vermelho, a grama um pouco mais cara e o recorde zerado. Pedido: três corações na tela, com só 3 chances de bater e continuar correndo (pedido do usuário).
  - Regras decididas com o usuário: em `docs/decisoes.md`.
  - Pronto quando: os corações aparecem na tela, cada batida apaga um, e a partida acaba pela regra combinada; "jogar de novo" devolve os três; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [x] **Etapa 4: cervo, onça e estilo HD-2D no jogo.** Entregou os dois em pixel art, com o cenário, a luz, a lente e a câmera do novo estilo, fluido no PC do usuário. Pedido: modelos e animações criados em código, e o visual do Dragon Quest III HD-2D Remake (escolha do usuário): bichos em pixel art num cenário 3D detalhado, com luz, sombra e lente de miniatura.
  - Pronto quando:
    - os dois têm modelo próprio e animação de correr e pular, e o cervo, também de ficar tonto (a onça não bate em nada);
    - o jogo roda a cerca de 60 quadros por segundo no PC do usuário, na janela que ele usa;
    - o usuário jogou e aprovou;
    - os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [x] **Etapa 4B: floresta em pixel art no jogo.** Entregou a floresta e o chão no traço dos bichos, na pista sorteada, sem mudança súbita e com a vista aberta nas curvas fechadas. Pedido: árvores, moitas, pedras, capim, flores e chão no traço do cervo e da onça, na pista sorteada (escolha do usuário depois do teste no `estilo.html`).
  - Pronto quando:
    - a floresta aparece na pista sorteada, e nada muda de forma nem surge de repente;
    - o jogo roda a cerca de 60 quadros por segundo no PC do usuário, também em alta velocidade;
    - os obstáculos continuam visíveis a tempo;
    - o usuário jogou e aprovou;
    - os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [ ] **Etapa 4C: obstáculos e bichos em pixel art.** Galho, laguinho e pedra no mesmo traço, sem mudar o tamanho que bate; coelho em pixel art, com as orelhas mais próximas da altura que bate; bichinhos dos lados da trilha.
  - Pronto quando: tudo isso aparece na pista, a cerca de 60 quadros por segundo no PC do usuário; o usuário jogou e aprovou; os testes passam, e o console fica sem erros em 375 e 1280 px.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / M (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [ ] **Etapa 5: abertura e telas.** Susto inicial em tom de comédia e as telas do jogo.
  - Pronto quando: funcionam o susto inicial, o início, a pausa, a captura e o "jogar de novo".
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [ ] **Etapa 7: dia e noite.** Céu e luz variando durante a partida.
  - Pronto quando: o céu e a luz mudam aos poucos, e os obstáculos continuam visíveis à noite.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim.
- [ ] **Etapa 8: som.** Música e efeitos criados em código.
  - Pronto quando: música, floresta e efeitos reagem ao jogo, com botão de mudo.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: não entra.
  - `/code-review`: não.
  - Prova visual: sim (botão de mudo).
- [ ] **Etapa 9: acabamento e publicação.** Ajuste da dificuldade, desempenho, README e o jogo no github.io.
  - Pronto quando: a dificuldade foi ajustada com o usuário, o jogo roda fluido no PC dele, o README tem prints e o jogo abre pelo endereço do github.io.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: M (trabalho) / M (uso do plano).
  - Testador: entra.
  - `/code-review`: não.
  - Prova visual: sim.

Depois da etapa 9: versão para celular, com etapas a definir com o usuário.
