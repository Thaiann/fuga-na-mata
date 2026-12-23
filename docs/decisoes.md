# Decisões

Decisão nova entra aqui com o porquê.

## Tecnologia (etapa 1, 22/12/2026)

- **Three.js 0.188, no modo WebGL (`WebGLRenderer`), com os arquivos dentro do projeto.** Licença MIT: gratuita, e permite vender o jogo, desde que o aviso de direitos autorais e o texto da licença fiquem junto da biblioteca (arquivo `LICENSE` ao lado dela). É código de terceiros, mas não traz arte nem som.
  - Por que não Babylon.js: serve, mas costuma ser bem maior, e o jogo não usa o que ele traz a mais.
  - Por que não sem biblioteca: teríamos que criar o motor 3D antes do jogo.
  - Por que não o `WebGPURenderer`: o manual do Three.js ainda o chama de experimental e recomenda o `WebGLRenderer` para quem só precisa de WebGL 2. Há também um teste de usuário (maio de 2026, versão 0.183) em que ele gastou cerca do dobro de processador com milhares de objetos separados. A falta de WebGPU em alguns aparelhos não é motivo: ele volta sozinho para WebGL 2.
  - Contra a escolha: o `WebGLRenderer` continua mantido, mas não deve ganhar grandes novidades. Trocar depois exige refazer os efeitos visuais escritos à mão (shaders).
  - Fontes: https://threejs.org/manual/pages/webgpurenderer.html e https://discourse.threejs.org/t/91904 (lidas); https://blog.logrocket.com/three-js-vs-babylon-js/ (tamanho do Babylon.js, só pelo resumo da busca e com versões antigas).

## Jogo (etapa 1, 22/12/2026)

- **Onça na tela:** aparece na parte de baixo quando está perto, e um medidor mostra a distância. Porquê: a câmera fica atrás do cervo, então a onça não é vista quando está longe.
- **Captura:** três batidas em pouco tempo (regra exata na etapa 3A, abaixo; desde a 3E, a terceira batida sempre captura). Correr sem bater recupera a distância, mas cada vez mais devagar. O final é cômico, sem violência. Porquê: um erro só não acaba com o jogo, e a partida sempre fica mais difícil.
- **Som dinâmico:** a música acelera com a onça perto; sapos à noite (os grilos saíram na 8B). Porquê: o som avisa do perigo e acompanha o cenário.
- **Recorde:** o melhor tempo fica salvo no navegador. Porquê: dá um motivo para jogar de novo, sem precisar de servidor.
- **Movimento:** livre para os lados, não em faixas fixas. Sair da trilha deixa o cervo mais lento. Porquê: é o jeito do Top Gear.
- **Pista:** curvas e morros sorteados a cada partida, sempre com passagem possível. A curva puxa o cervo para fora. Porquê: cada partida é diferente e nunca impossível.
- **Teclas:** setas para os lados movem; espaço ou seta para cima pula; P pausa.

## Ordem das etapas (etapa 1, 22/12/2026)

- **As regras vêm antes da arte:** o jogo fica jogável com formas simples na etapa 3. Porquê: testar cedo se é divertido, quando ainda é barato mudar.
- **Publicação no github.io junto com a etapa 9** (decidido na etapa 2, 22/12/2026). Porquê: a primeira versão pública já sai com a arte, o som e o README prontos. Mudou em 23/12/2026: a primeira publicação sai na etapa 5C, para o usuário testar no celular; a versão final continua na 9.
- **Celular só depois da etapa 9** (mudou em 23/12/2026: o toque entra na etapa 5B e a primeira publicação na 5C, porque o github.io abre também no celular), mas os controles já nascem separados do resto do código na etapa 2. Porquê: o toque entra depois sem refazer o jogo.

## Trilha e movimento (etapa 2, 22/12/2026)

- **Rumo limitado a ~52 graus para cada lado:** a pista sempre avança para o mesmo lado do mapa. Porquê: sem fim e sorteada, ela nunca cruza a si mesma.
- **O puxão da curva tem um teto, abaixo da velocidade de desvio** (60% na etapa 2, 40% desde a 3B). Porquê: garante que o jogador sempre vence a curva, em qualquer velocidade.
- **No ar, o desvio obedece mais devagar, e vale o chão de onde o pulo saiu:** da trilha, o mato embaixo não freia; do mato, o cervo continua lento. Porquê: o pulo vira uma escolha, com vantagem e risco, e pular sem parar no mato não anula a lentidão.
- **A 10 m do centro, o cervo não passa:** é o limite do mato fechado. Porquê: ele não se perde da trilha.
- **Faixas claras e escuras no chão,** como no Top Gear. Porquê: dão a sensação de velocidade.

## Regras do jogo (etapa 3A, 22/12/2026)

Os números ficam no topo de `js/partida.js`, `js/movimento.js` e `js/obstaculos.js`.

- **Etapa 3 dividida em 3A e 3B.** Porquê: juntava regras, obstáculos, tela e recorde.
- **Só a distância da onça decide a captura (desde a 3E, os corações também):** começa em 30 m (que é também o máximo), cada batida tira 12 m, e em zero o cervo é pego. Porquê: três batidas próximas capturam, sem precisar contar batidas, e o medidor mostra tudo o que importa.
- **Recuperação:** uma batida leva ~10 s para se recuperar no começo e ~40 s depois de alguns minutos. Tonto ou fora da trilha, não recupera. Porquê: a partida sempre fica mais difícil.
- **Fora da trilha, a onça se aproxima 3 m por segundo (4 desde a 3E),** além de o cervo correr à metade. Porquê: o mato serve para escapar de um aperto, não para fugir dos obstáculos o tempo todo.
- **Batida:** tira metade da velocidade e deixa tonto por 1,5 s, em que não conta outra batida. Porquê: um erro não vira dois em seguida.
- **A velocidade sobe com a distância percorrida,** de 18 a 38 m/s na 3A (números novos na 3B, abaixo). Porquê: é a ideia original ("quanto mais o cervo corre"), e assim cada trecho da pista tem uma velocidade conhecida, que o sorteio usa para espaçar os obstáculos.
- **Passagem garantida de qualquer ponto da trilha:** o galho se pula, o laguinho se pula ou se contorna, a pedra só se contorna. Entre as fileiras há sempre tempo de chegar à passagem contra a curva mais forte (conta na etapa 3B, abaixo). No aperto extremo (já correndo para fora, chegando à borda antes de reagir), a saída pode pisar no mato por um instante. Porquê: a derrota é sempre um erro do jogador, nunca do sorteio.

## Velocidade e dificuldade (etapa 3B, 22/12/2026)

Números provisórios: o usuário jogou, achou que melhorou e decidiu acertar o ponto ideal quando entrarem as demais coisas (onça e bichos, etapa 3C).

- **Etapa 3B dividida em 3B (velocidade e dificuldade) e 3C (onça, bichos e recorde).** Porquê: o tempo dos bichos cruzando depende da velocidade aprovada.
- **De 30 a 65 m/s, com ~52 em 1 minuto e ~62 em 2** (mais rápido desde a 3C, abaixo). Porquê: o usuário achou a 3A lenta e pediu a sensação do jogo do dinossauro do Chrome, que também dobra a velocidade em ~2 minutos (6 a 13 pixels por quadro). Fonte: https://github.com/wayou/t-rex-runner (cópia do código do Chromium).
- **Câmera mais perto, ângulo que abre com a velocidade, e névoa mais próxima:** o obstáculo surge ~4 s antes no começo e ~2 s antes no máximo. Porquê: ver tudo de longe dava a sensação de lento. A câmera não desceu porque os chifres tapavam as pedras à frente.
- **Desvio a 12 m/s, com a curva puxando até 40% disso.** Porquê: a 13 m/s e 60%, quem reage com 250 ms de atraso saía da trilha.
- **Mais pedras, até lado a lado, e menos galhos e laguinhos.** Porquê: a 3A estava fácil demais; pular sem parar, sem olhar, durava 78 s na mediana da simulação, e agora dura menos de 30 s.
- **Cada fileira ganha o tempo que a travessia dela exige,** em vez de um intervalo mínimo igual para todas. Porquê: com várias pedras a passagem pode ficar longe; assim o ritmo é apertado onde dá, sem fileira impossível.

## Onça, bichos e recorde (etapa 3C, 22/12/2026)

- **O bicho cruza sozinho na fileira e é baixo:** pular sempre resolve, e dá para desviar por trás. Porquê: ele se mexe, então a passagem não pode depender de onde ele está.
- **Ele sai do mato quando o cervo chega a uma distância calculada pela velocidade do trecho,** para os dois se encontrarem dentro da trilha. Porquê: cruzar longe do cervo não seria obstáculo.
- **Velocidade de 44 a 95 m/s, com ~76 em 1 minuto e ~91 em 2 (sem teto desde a 3D, abaixo), e menos tempo para reagir:** obstáculo visível ~1,6 s antes na velocidade máxima (eram ~2,2) e fileiras a cada ~1,2 s (eram ~1,5). Porquê: para o usuário, o tempo de reação curto é o que traz a dificuldade; a rodada 1 de ajuste (36 a 78 m/s, com visão e espaço crescendo junto) não bastou.
- **O limite do aperto é a passagem:** mais curto que isso, começam a surgir fileiras sem saída para quem já corre para o lado errado (medido em milhares de saídas simuladas). Na 3C, 4 de 11.868 (0,03%) ficavam sem saída limpa, todas com o cervo a toda para o lado e 250 ms de reação.
- **Bichos só depois de 1.000 m (~20 s).** Porquê: o jogador aprende primeiro os obstáculos parados.
- **O coelho é maior que o real.** Porquê: no tamanho certo, não dava para vê-lo a tempo.
- **A onça aparece com 18 m ou menos no medidor (22 desde a 3D), logo atrás e ao lado do cervo; a câmera recua um pouco.** Porquê: uma batida já mostra o perigo, sem esconder o cervo nem a trilha.
- **O desenho da onça salta os obstáculos.** Porquê: só a distância decide a captura (e, desde a 3E, os corações); ela não pode atravessar pedra na tela.
- **Recorde em segundos inteiros,** como no placar. Porquê: "novo recorde" com o mesmo tempo na tela confundiria.
- **Modo `?gravar`:** o jogo resume cada partida em números, que o usuário copia; nada é enviado. Porquê: ajustar a dificuldade pelo que acontece nas partidas dele, e não por palpite. Retirado na etapa 4E: a dificuldade já foi aprovada.
- **Partida com `?semente=` não vale recorde.** Porquê: a pista repetida dá para decorar.
- **Sem armazenamento no navegador, o recorde vale só até fechar a página.** Porquê: o jogo não pode parar por isso.

## Dificuldade pelos dados das partidas (etapa 3D, 22/12/2026)

Substitui os números de velocidade e de visão da 3C. Números no topo de `js/ritmo.js`, `js/pista.js`, `js/obstaculos.js` e `js/perseguicao.js` (a onça).

- **A velocidade cresce de forma exponencial no tempo e nunca estabiliza:** ~73 m/s em 1 minuto, ~94 em 1min30, ~121 em 2, ~201 em 3. Porquê: o usuário quer partidas rápidas, com o aperto dos 3 minutos já em 1min30; antes, a velocidade quase parava de subir depois disso. No código ela sobe em linha reta com a distância, que dá o mesmo resultado e deixa o sorteio saber a velocidade de cada trecho.
- **A força da curva não muda.** Porquê: as partidas gravadas mostraram a curva em boa parte das batidas, e para o usuário é dela que vem a dificuldade boa. A proposta de suavizá-la foi recusada.
- **As retas encurtam conforme a corrida avança.** Porquê: mais tempo em curva, que é o que exige reflexo.
- **Acima de 95 m/s, curvas e morros esticam junto com a velocidade, e o morro não fica mais alto.** Porquê: sem isso, a curva passaria tão rápido que não chegaria a puxar o cervo; e um morro mais alto esconderia os obstáculos até a última hora.
- **A névoa se afasta: o fim dela fica sempre a pelo menos 1,1 s** (o obstáculo só fica nítido um pouco depois). Porquê: com os 150 m fixos, perto dos 3 minutos até um jogador perfeito batia.
- **No alto do morro, o obstáculo pode aparecer mais tarde que isso.** Porquê: já era assim na 3C; o pior galho medido aparece ~0,5 s antes, e ainda dá para escapar.
- **O intervalo entre fileiras cai pouco (de ~1,5 s para ~1,2 s; desde a 5A3, já começa em ~1,2 s, abaixo).** Porquê: menos que isso deixa fileiras sem saída.
- **A onça aparece com 22 m ou menos no medidor (eram 18).** Porquê: sumia ~1,5 s depois da primeira batida; agora fica de 5 a 8 s (mais, se a primeira batida vier depois de 1min30).
- **O salto da onça é medido em segundos (~0,4 s; mais, com o cervo lento depois da batida).** Porquê: medido em metros, virava um tranco em alta velocidade.
- **O recorde recomeçou do zero.** Porquê: o antigo era de um jogo mais fácil. Ele fica guardado com outro nome no navegador, sem uso.
- **A velocidade do cervo aparece no placar, em m/s (saiu na 5A2).** Porquê: pedido do usuário, para acompanhar o crescimento.

## Vida do cervo (etapa 3E, 22/12/2026)

- **Três corações: cada batida apaga um, e a terceira acaba com a partida.** Porquê: pedido do usuário, só 3 chances; zero corações na tela é o fim, sem dúvida.
- **A distância da onça continua capturando.** Porquê: sem isso, o medidor e a onça na tela perderiam o sentido.
- **Na última batida, a distância vai a zero na hora.** Porquê: o medidor, a onça e o aviso de captura contam a mesma história.
- **Nenhum coração volta.** Porquê: são só 3 chances. Se as partidas ficarem curtas demais, a ideia é devolver um depois de um tempo sem bater.
- **O medidor é verde com três corações, amarelo com dois e vermelho com um só, ou com a onça a 12 m ou menos.** Porquê: o usuário pediu o amarelo; o vermelho quer dizer "a próxima batida captura" e vale mais que ele.
- **Fora da trilha, a onça se aproxima 4 m por segundo (eram 3), sem tirar coração:** da distância máxima, chega em 7,5 s, e não em 10. Porquê: o usuário pediu um pouco mais de penalidade na grama; a lentidão, de metade da velocidade, continua igual.
- **O recorde recomeçou do zero.** Porquê: o antigo era de um jogo mais fácil.

## Estilo do jogo (etapa 4, 23/12/2026)

- **Visual HD-2D, inspirado no Dragon Quest III HD-2D Remake:** os bichos (e, desde a 4B, a floresta e o chão) são pixel art com contorno, num cenário com sombra, brilho, névoa, bordas escuras e desfoque de miniatura. Porquê: escolha do usuário; o filtro de pixel na tela inteira foi reprovado. Tudo é criado em código, sem arte de terceiros.
- **Os bichos são modelos 3D desenhados pequenos (120 pontos, 14 vezes por segundo) e mostrados como sprite.** Porquê: dá o aspecto de pixel art em qualquer ângulo e pose, sem desenhar quadro a quadro. O corpo e os chifres do modelo fazem a sombra.
- **Só o cervo fica tonto.** Porquê: decisão do usuário; a onça nunca bate, ela salta os obstáculos.
- **Câmera a 11 m (eram 6), com ângulo de 46 graus (eram 68).** Porquê: é o que dá o ar de maquete. O obstáculo longe aparece ~1,6 vez maior que antes; regras, névoa e velocidade não mudaram.
- **Pouco desfoque ao longe no jogo.** Porquê: os obstáculos precisam aparecer a tempo.
- **Alvo de ~60 quadros por segundo no computador do usuário (vídeo integrado).** O desenho tem um teto de ~850 mil pontos, e a nitidez cai sozinha se os quadros demorarem e volta aos poucos quando eles se firmam. Porquê: a primeira versão do estilo ficou lenta no computador dele.
- **Aviso de "Carregando…" na abertura (~2 s no computador do usuário; ~2,7 s desde a etapa 4B, com a floresta; ~3 s desde a 4C, com os obstáculos e bichos).** Porquê: texturas e bichos são calculados em código antes do primeiro quadro; sem o aviso, pareceria travado.
- **As pernas têm um ritmo máximo.** Porquê: seguindo a velocidade, virariam um borrão.
- **Com "menos movimento" ligado no sistema, a tontura balança menos e as estrelinhas não giram.** Porquê: acessibilidade.
- **Etapa 4 dividida em 4 e 4B (floresta e obstáculos, antiga 6), antes da abertura.** Porquê: o usuário quis o estilo no jogo todo, e a floresta é a maior parte dele.

## Floresta em pixel art (etapa 4B, 23/12/2026)

- **Árvores, moitas, pedras, capim, flores e chão no traço do cervo e da onça.** Porquê: escolha do usuário, depois de comparar com a floresta 3D detalhada no `estilo.html`; ela também pesava mais no computador dele.
- **Cada planta é uma figura plana, a mesma de perto e de longe.** Porquê: na versão anterior, a troca da foto pela árvore 3D fazia as árvores mudarem de forma de repente.
- **As plantas nascem além da névoa.** Porquê: nada pode surgir de repente.
- **Árvore, moita e pedra só a partir de ~11,5 m do centro da trilha.** Porquê: o cervo chega a 10 m, e pedra perto da beira pareceria obstáculo; as do cenário também são pequenas e têm musgo.
- **Nas curvas fechadas, nenhuma árvore ou moita fica na linha de visão de ~1,1 s à frente.** Porquê: do lado de dentro da curva, elas tapariam os obstáculos.
- **Só as árvores da beira, perto do cervo, fazem sombra.** Porquê: o usuário pediu menos sombras, e elas pesam.
- **A mesma pista tem sempre a mesma floresta.** Porquê: `?semente=` repete tudo, para conferir um defeito.
- **Faixas do chão mais fortes.** Porquê: sumiam no meio dos pontos do pixel art, e são elas que dão a sensação de velocidade.
- **Etapa 4B dividida em 4B (floresta) e 4C (obstáculos e bichos).** Porquê: o usuário testa a fluidez antes de os obstáculos mudarem.

## Obstáculos e bichos em pixel art (etapa 4C, 23/12/2026)

- **Galho, laguinho, moita e coelho no traço do cervo, sem mudar o tamanho que bate.** Porquê: a dificuldade já foi aprovada.
- **As poses do coelho e dos bichinhos são fotografadas uma vez, na abertura; na corrida só se troca a foto.** Porquê: eles aparecem sempre de lado; redesenhar durante a corrida, como no cervo e na onça, pesaria mais.
- **O coelho corre com as orelhas deitadas e só as levanta parado, à espera no mato.** Porquê: antes, elas passavam de 1,7 m, e a batida vai só até 0,7 m; agora o desenho fica perto de 1 m.
- **O coelho continua maior que o real (~1,75 m de ponta a ponta).** Porquê: menor, sumia de longe no meio do capim.
- **As pedras da trilha viraram moitas, com o mesmo tamanho, sorteio e passagem** (o que as etapas antigas dizem das pedras vale para elas). Porquê: o usuário não achou as pedras bonitas.
- **A moita que bate é alta, fechada e com frutinhas vermelhas.** Porquê: não se confundir com as moitas baixas do mato.
- **O galho fica preso à trilha; as outras figuras viram para a câmera.** Porquê: ele vai de um lado ao outro, e o desenho precisa cobrir tudo o que bate.
- **Esquilo e passarinho ficam a mais de 10,5 m do centro da trilha; borboletas, a mais de 6,5 m, no ar, e nenhuma branca.** Porquê: nada nos lados pode parecer obstáculo, nem o coelho branco.

## Pendências de tela e desenho (etapa 4D, 23/12/2026)

- **A planta que tapa o cervo ganha um vão, de beira granulada, só na parte que o cobre.** Porquê: na beira do mato, uma copa passava entre a câmera e ele; afastar todas as árvores deixaria a floresta rala.
- **Nas curvas fechadas, a vista fica aberta também para as beiras da trilha, e não só para o meio.** Porquê: o obstáculo do lado de dentro ficava atrás de uma copa. Custa de 3 a 14% das árvores perto do cervo (medido de 30 s a 5min30); o mato já ficava mais ralo em alta velocidade antes disso.
- **Depois de ~5 minutos, os canteiros da floresta ficam mais compridos, com a mesma quantidade de plantas.** Porquê: as plantas continuam nascendo além da névoa sem pesar mais; naquela velocidade, a floresta mais espaçada quase não se nota.
- **O chão e a serra se afastam com a névoa, contando os cantos de uma tela 21:9.** Porquê: a névoa é medida para a frente, e no canto da tela ela só fecha bem mais longe. Tela 32:9 não está garantida.
- **A nitidez confere de novo, de tempos em tempos, se baixar ajuda.** Porquê: depois de um limite de 30 quadros por segundo ou de uma carga passageira, ela ficava presa no máximo com o jogo lento. Com o limite firme, isso custa alguns segundos de imagem menos nítida, cada vez mais raros.
- **Em tela estreita, o aviso de captura fica abaixo do placar.** Porquê: em 375 px ele tapava o fim do placar.

## Pendências de lógica e robustez (etapa 4E, 23/12/2026)

- **O laguinho também garante a folga de pouso (0,35 s), mas só quando a fileira seguinte vem perto demais;** o galho e o bicho continuam somando a folga sempre. Porquê: quem pula o laguinho ainda está no ar, e o ritmo já aprovado não afrouxa.
- **Recorde salvo acima de 10 minutos conta como nenhum.** Porquê: a velocidade cresce sem parar, e ninguém chega perto disso; só um número adulterado passa.
- **Se um arquivo do jogo faltar ou tiver erro, um aviso pede para recarregar a página.** Porquê: o "Carregando…" ficava para sempre. O código do aviso mora no `index.html`, para funcionar mesmo sem os arquivos.

## Telas (etapa 5, 23/12/2026)

- **Etapa 5 dividida em 5 (telas) e 5A (o susto).** Porquê: são duas entregas independentes, e o usuário testa uma de cada vez.
- **A tela inicial é uma cena viva: o cervo bebe num laguinho, e a onça espreita atrás de uma moita e de uma árvore.** Porquê: ideia do usuário; o susto da 5A parte dela. Quando o cervo levanta a cabeça, a onça se abaixa: é a graça da cena.
- **A cena fica na própria pista, onde o cervo larga.** Porquê: não há nada a carregar ao clicar em "Jogar", e a 5A pode seguir dela para a corrida sem trocar de cenário.
- **O título é um letreiro de desenho animado, com letras traçadas em código:** "FUGA" com as pintas da onça e "MATA" com os chifres do cervo, folhas estampadas e raminhos com as frutinhas da moita (desde a 5A: só o degradê parecia chapado). Porquê: pedido do usuário, e nenhuma fonte de terceiros entra no projeto.
- **A pausa volta com uma contagem 3-2-1, e trocar de janela também pausa.** Porquê: o jogo é rápido demais para voltar de repente.
- **A ajuda das teclas aparece só na tela inicial (até a 5A2, também na pausa).** Porquê: libera a tela enquanto se joga; o usuário pediu para tirá-la da pausa.
- **Na captura, nenhum botão vem selecionado.** Porquê: quem ainda aperta o pulo recomeçaria sem querer; Enter recomeça.

## O susto (etapa 5A, 23/12/2026)

- **A onça dá o bote por cima da moita, o cervo escapa saltando o laguinho, e ela escorrega para dentro dele e sai se sacudindo.** Porquê: o bote é ideia do usuário; o tchibum, escolha dele, dá o tom de comédia e explica por que ela larga 30 m atrás.
- **O tempo conta desde a disparada, ainda com a câmera girando (~2,6 s). O pulo já vale; as setas ganham força aos poucos, enquanto a câmera chega atrás do cervo.** Com a força toda antes disso, ele sairia da tela. Porquê: a largada fica igual à do "jogar de novo", e o recorde continua justo. O primeiro obstáculo só chega ~2 s depois do giro.
- **Quem corre na cena é o cervo da partida;** a cena só o desenha um pouco para o lado e acima do chão, até ele chegar ao meio da trilha. Porquê: não há emenda para dar tranco.
- **A câmera passa por trás da onça antes de alcançar o cervo.** Porquê: indo direto para trás do cervo, a sacudida ficava fora da tela.
- **Tecla, clique ou toque pula a cena até a disparada, menos nos primeiros 0,4 s.** Porquê: o clique duplo no "Jogar" a pularia sem querer; depois da disparada, as teclas já são do jogo.
- **Pausar antes da disparada (ou trocar de janela) volta direto para a corrida, com a contagem.** Porquê: retomar a cena no meio não teria graça.
- **"Jogar de novo" e "Recomeçar" não repetem a cena.** Porquê: as partidas são rápidas.
- **Com "menos movimento" no sistema, a câmera corta para a corrida na disparada, e as setas já valem inteiras.** Porquê: acessibilidade; sem o giro, não há o que esperar. O tchibum não aparece.

## Placar (etapa 5A2, 23/12/2026)

- **Placar, cartões, botão de pausa e frases da tela inicial são plaquinhas de madeira com o contorno escuro do título.** Porquê: o usuário achou o placar simples demais perto do resto.
- **A velocidade saiu do placar.** Porquê: pedido do usuário ao aprovar o plano.
- **A distância da onça é uma trilha: a carinha dela chega perto da do cervo, e a faixa colorida é o que falta.** Verde, amarelo e vermelho seguem as regras da 3E. Os metros vão num balão que anda em cima da onça; no vermelho, o balão também fica vermelho, e ela pulsa. Porquê: conta a história da fuga num olhar, sem depender só da cor; o usuário não gostou da frase "Onça a 30 m", e o número junto da onça dispensa ler o placar.
- **O tempo fica dourado e dá um pulinho ao passar do recorde.** Sem recorde salvo, ou com `?semente=`, não há destaque. Porquê: não anunciar um recorde que não vale.
- **Com "menos movimento" no sistema, nada pula nem se parte: só troca.** Porquê: acessibilidade.

## A coruja (etapa 5A3, 23/12/2026)

- **Um pássaro que só se vence abaixando, com a seta para baixo.** Porquê: ideia do usuário, para o jogo exigir mais reflexo.
- **É uma coruja de asas abertas, voando de frente, violeta e maior que a real.** Porquê: é cômica, não se confunde com o passarinho do cenário, e nas cores naturais sumia contra a terra da trilha.
- **Ela bate em toda a largura da trilha, e o desenho acompanha o cervo de um lado ao outro.** Só o mato escapa dela, como no galho, com o custo de sempre. Porquê: se desse para desviar, quase ninguém abaixaria.
- **Pular bate, em qualquer ponto do pulo.** Porquê: é o que a separa do galho e do coelho.
- **Só a partir de 1.500 m (~30 s), sozinha na fileira, em ~12% delas (24% desde a 8B).** Porquê: o coelho entra aos ~20 s; uma novidade de cada vez.
- **Depois do que se pula, ela vem com 1 s ou mais.** Porquê: dá tempo de pousar antes de abaixar. Depois dela não há folga a mais: pular já levanta o cervo. No aperto extremo (na borda e já correndo para fora), a fileira seguinte pode exigir até ~0,65 s no mato; saindo de uma moita acontece o mesmo (até ~0,8 s).
- **Abaixado, ele continua desviando e não perde velocidade; o toque mais curto vale 0,4 s.** Porquê: o desafio é o reflexo, não o tempo exato da tecla.
- **Abaixar no ar faz o cervo descer mais rápido e pousar abaixado; quem pula com a tecla já apertada salta inteiro.** Porquê: conserta um pulo errado, sem encurtar um pulo certo.
- **Os obstáculos vêm mais juntos desde o começo:** ~47 fileiras por minuto nos primeiros 30 s (eram 39), ~51 de 30 a 60 s (eram 45) e ~51 daí em diante (eram 48 a 51). Porquê: o usuário jogou e pediu mais frequência. Substitui a folga do começo, que sumia aos poucos (3D): agora quem aperta com o tempo é a velocidade.
- **Mais frequência que isso, só encurtando o tempo de reação garantido (0,65 s) ou alargando a passagem.** Porquê: com 0,55 s, vários testes de passagem falharam. No ritmo novo, as fileiras sem saída não aumentaram (0,10% das saídas de pior caso simuladas; eram 0,12%, numa medição maior e diferente da 3C).
- **A onça passa por baixo da coruja.** Porquê: saltando, ela a atravessaria.
- **O recorde recomeçou do zero.** Porquê: o antigo era de um jogo mais fácil.

## Toque e tela do celular (etapa 5B, 23/12/2026)

- **Tudo é deslize, em qualquer lugar da tela: para os lados desvia, para cima pula, para baixo abaixa.** Desviar e abaixar duram enquanto o dedo ficar. Porquê: o usuário jogou no celular dele e preferiu isso a segurar um lado da tela.
- **Para trocar de lado, basta deslizar de volta, sem soltar; um deslize curtinho desvia por 0,15 s.** Porquê: serve tanto para um ajuste quanto para uma curva inteira.
- **O dedo que desvia também pula e abaixa sem parar de desviar; com dois dedos, vale quem deslizou de lado por último.** Porquê: dá para jogar com um polegar ou com dois.
- **O deslize para cima ou para baixo não puxa o cervo para o lado, mesmo meio torto.** Porquê: o pulo não pode tirá-lo do lugar.
- **Só movimento rápido conta como pulo ou abaixar (24 pontos em 0,15 s).** Porquê: ajeitar o dedo não pode virar pulo.
- **O mouse não conta como toque.** Porquê: no computador nada muda.
- **No celular, o jogo fica sempre em pé.** Porquê: pedido do usuário. O navegador não deixa travar a tela (no iPhone, de jeito nenhum); por isso, com o celular deitado, a página gira ao contrário. Tablet e computador ficam como estão.
- **Virar o celular durante a corrida pausa o jogo.** Porquê: mesmo com o jogo em pé, o navegador leva um instante para virar a tela.
- **Num celular pequeno, os cartões de pausa e captura ficam mais baixos.** Porquê: não cobrir o cervo nem o placar.

## Publicação (etapa 5C, 23/12/2026)

- **Cada arquivo do jogo é pedido com a versão dele (`?v=`), pelo mapa de importação do `index.html`.** Porquê: o github.io guarda os arquivos por 10 minutos, e o navegador misturaria novos e antigos depois de uma atualização. A versão sai do conteúdo: só o que mudou é baixado de novo. Resta um caso raro: página antiga ainda guardada pedindo um arquivo que o navegador não tinha. Navegador antigo, sem o mapa, abre o jogo do mesmo jeito, só sem essa proteção.
- **O medidor (`?medir`) mostra a fluidez na tela, sem salvar nem enviar nada.** Porquê: o desempenho no celular só se sabe no aparelho de verdade.
- **O histórico do Git foi para o GitHub como estava.** Porquê: só tem um caminho de pasta, sem senha nem e-mail pessoal.
- **Nenhum modo mais leve para o celular.** Porquê: o do usuário (Android, placa Mali-G720) fez 78 quadros por segundo de média em 2:33 de corrida, sem engasgos e com a nitidez no máximo.

## Dia e noite (etapa 7, 23/12/2026)

Os números ficam em `js/ceu.js`.

- **Um dia inteiro dura 1min30 de corrida:** dia até 25 s, noite de 46 s a 1min10, amanhecer aos 1min20. Porquê: as partidas são rápidas, e assim uma partida comum já vê o entardecer.
- **Quem manda é o tempo da partida:** a tela inicial e toda partida nova são de dia, e a pausa para o céu.
- **A noite é clara e azulada, e os bichos e os obstáculos escurecem menos que a mata.** Porquê: o obstáculo precisa ser visto a tempo; as regras e o recorde não mudaram.
- **As figuras planas são escurecidas por uma cor que as multiplica.** Porquê: elas não recebem a luz da cena; só o chão e o laguinho recebem.
- **A direção da luz não muda, só a cor e a força.** Porquê: com o sol andando, as sombras tremeriam.
- **A lua nasce por trás da serra e se põe ali.** Porquê: aparecendo aos poucos no lugar, ela ficava como um fantasma no pôr do sol.

## Som: efeitos, floresta e mudo (etapa 8A, 23/12/2026)

- **Etapa 8 dividida em 8A (efeitos, floresta e mudo) e 8B (música).** Porquê: a música depende muito do gosto do usuário, e ele a julga separada.
- **Web Audio, que já vem no navegador, sem biblioteca.** Porquê: os sons são simples. O Tone.js também cria som, mas seria mais uma biblioteca para carregar; o Howler.js serve para tocar arquivos prontos, e o projeto não usa nenhum. Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices, https://tonejs.github.io/ e https://github.com/goldfire/howler.js
- **O som só começa no primeiro clique, toque ou tecla.** Porquê: é regra dos navegadores. Mudou na 8B: o jogo tenta tocar ao abrir.
- **A coruja pia ~1,3 s antes de chegar, e a onça rosna mais vezes quanto mais perto.** Porquê: o som avisa do perigo. Os dois já estão à vista nessa hora, e as regras não mudaram.
- **Cada obstáculo tem a sua batida, e todas terminam no mesmo "tóin" de tontura.** Porquê: tom de comédia.
- **O galope segue as pernas do desenho, que têm um ritmo máximo.** Porquê: som e imagem andam juntos.
- **Na pausa só soam os botões e a contagem; fora da janela, nada.** Porquê: quem pausa quer silêncio.
- **O botão de som fica ao lado da pausa (na tela inicial, no canto) e não anda quando o jogo pausa.** Porquê: um segundo toque no mesmo lugar desligaria o som sem querer.
- **O mudo fica salvo no navegador.** Porquê: quem joga sem som não precisa desligar de novo.
- **Se o áudio falhar, o jogo segue sem som.** Porquê: o jogo não pode parar por isso.

## Música, tela inicial e mais bichos (etapa 8B, 23/12/2026)

- **A música é um baião próprio, tocado nota a nota em código, em Web Audio puro.** Porquê: tem cara de Brasil, é alegre sem ser infantil, e assim cada instrumento entra e sai conforme o jogo.
- **Calma na tela inicial, silêncio no susto, percussão na corrida; com a onça perto, acelera aos poucos (112 a 150 batidas por minuto) e ganha instrumentos; à noite, a flauta assume.** Porquê: o som avisa do perigo, e o silêncio faz a corrida entrar de surpresa.
- **O jogo tenta tocar a música assim que a página abre; se o navegador não deixar, ela começa no primeiro gesto.** Porquê: pedido do usuário; o bloqueio é do navegador e não dá para contornar.
- **Sem passarinhos nem grilos no som da floresta; ficaram o vento, mais baixo, e os sapos.** Porquê: o usuário não gostou do assobio, que brigava com a música.
- **Na captura, a onça ruge, e o "uá-uá" cômico vem depois.** Porquê: pedido do usuário.
- **"Tela inicial" na pausa e na captura; sair pela pausa abandona a partida, que não conta para o recorde.** Porquê: pedido do usuário; só a captura fecha uma partida.
- **Os botões da captura ficam lado a lado; os da pausa também, na tela estreita (no celular pequeno, os três numa linha).** Porquê: empilhados, os cartões cobriam o cervo.
- **Mais corujas (24% das fileiras; eram 12%) e coelhos (22%; eram 15%), no lugar de moitas e laguinhos.** O ritmo das fileiras e os tempos de reação não mudaram. Porquê: o usuário achou poucos, principalmente a coruja.
- **O recorde recomeçou do zero.** Porquê: a dificuldade mudou; decisão do usuário.

## Ajustes finais (etapa 9A, 23/12/2026)

- **Etapa 9 dividida em 9A (ajustes do jogo) e 9B (README e versão final no github.io).** Porquê: são frentes independentes, e o celular só se confere depois da publicação.
- **A dificuldade fica como está.** Porquê: o usuário jogou com mais corujas e coelhos e a achou no ponto.
- **Fluidez: só se otimiza se a média ficar abaixo de 55 quadros por segundo no celular, ou se o usuário sentir travar.** Porquê: na 5C, o aparelho dele fez 78, sem engasgos; falta só confirmar com a noite e a música.
- **Desligar o som no final da captura descarta o resto dele.** Porquê: o corte já leva o "uá-uá", e a música sozinha soaria solta ao religar.
- **Na pausa, só apertar de novo a seta para baixo conta como pedido; soltar, não.** Porquê: ao trocar de janela, os controles soltam tudo, e a tecla ainda segurada volta sozinha.
