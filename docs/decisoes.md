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
- **Captura:** três batidas em pouco tempo (regra exata na etapa 3A, abaixo). Correr sem bater recupera a distância, mas cada vez mais devagar. O final é cômico, sem violência. Porquê: um erro só não acaba com o jogo, e a partida sempre fica mais difícil.
- **Som dinâmico:** a música acelera com a onça perto; grilos à noite. Porquê: o som avisa do perigo e acompanha o cenário.
- **Recorde:** o melhor tempo fica salvo no navegador. Porquê: dá um motivo para jogar de novo, sem precisar de servidor.
- **Movimento:** livre para os lados, não em faixas fixas. Sair da trilha deixa o cervo mais lento. Porquê: é o jeito do Top Gear.
- **Pista:** curvas e morros sorteados a cada partida, sempre com passagem possível. A curva puxa o cervo para fora. Porquê: cada partida é diferente e nunca impossível.
- **Teclas:** setas para os lados movem; espaço ou seta para cima pula; P pausa.

## Ordem das etapas (etapa 1, 22/12/2026)

- **As regras vêm antes da arte:** o jogo fica jogável com formas simples na etapa 3. Porquê: testar cedo se é divertido, quando ainda é barato mudar.
- **Publicação no github.io junto com a etapa 9** (decidido na etapa 2, 22/12/2026). Porquê: a primeira versão pública já sai com a arte, o som e o README prontos.
- **Celular só depois da etapa 9,** mas os controles já nascem separados do resto do código na etapa 2. Porquê: o toque entra depois sem refazer o jogo.

## Trilha e movimento (etapa 2, 22/12/2026)

- **Rumo limitado a ~52 graus para cada lado:** a pista sempre avança para o mesmo lado do mapa. Porquê: sem fim e sorteada, ela nunca cruza a si mesma.
- **O puxão da curva tem um teto, abaixo da velocidade de desvio** (60% na etapa 2, 40% desde a 3B). Porquê: garante que o jogador sempre vence a curva, em qualquer velocidade.
- **No ar, o desvio obedece mais devagar, e vale o chão de onde o pulo saiu:** da trilha, o mato embaixo não freia; do mato, o cervo continua lento. Porquê: o pulo vira uma escolha, com vantagem e risco, e pular sem parar no mato não anula a lentidão.
- **A 10 m do centro, o cervo não passa:** é o limite do mato fechado. Porquê: ele não se perde da trilha.
- **Faixas claras e escuras no chão,** como no Top Gear. Porquê: dão a sensação de velocidade.

## Regras do jogo (etapa 3A, 22/12/2026)

Os números ficam no topo de `js/partida.js`, `js/movimento.js` e `js/obstaculos.js`.

- **Etapa 3 dividida em 3A e 3B.** Porquê: juntava regras, obstáculos, tela e recorde.
- **Só a distância da onça decide a captura:** começa em 30 m (que é também o máximo), cada batida tira 12 m, e em zero o cervo é pego. Porquê: três batidas próximas capturam, sem precisar contar batidas, e o medidor mostra tudo o que importa.
- **Recuperação:** uma batida leva ~10 s para se recuperar no começo e ~40 s depois de alguns minutos. Tonto ou fora da trilha, não recupera. Porquê: a partida sempre fica mais difícil.
- **Fora da trilha, a onça se aproxima 3 m por segundo,** além de o cervo correr à metade. Porquê: o mato serve para escapar de um aperto, não para fugir dos obstáculos o tempo todo.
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
- **Velocidade de 44 a 95 m/s, com ~76 em 1 minuto e ~91 em 2, e menos tempo para reagir:** obstáculo visível ~1,6 s antes na velocidade máxima (eram ~2,2) e fileiras a cada ~1,2 s (eram ~1,5). Porquê: para o usuário, o tempo de reação curto é o que traz a dificuldade; a rodada 1 de ajuste (36 a 78 m/s, com visão e espaço crescendo junto) não bastou.
- **O limite do aperto é a passagem:** mais curto que isso, começam a surgir fileiras sem saída para quem já corre para o lado errado (medido em milhares de saídas simuladas). No nível atual, 4 de 11.868 (0,03%) ficam sem saída limpa, todas com o cervo a toda para o lado e 250 ms de reação.
- **Bichos só depois de 1.000 m (~20 s).** Porquê: o jogador aprende primeiro os obstáculos parados.
- **O coelho é maior que o real.** Porquê: no tamanho certo, não dava para vê-lo a tempo.
- **A onça aparece com 18 m ou menos no medidor, logo atrás e ao lado do cervo; a câmera recua um pouco.** Porquê: uma batida já mostra o perigo, sem esconder o cervo nem a trilha.
- **O desenho da onça salta os obstáculos.** Porquê: só a distância decide a captura; ela não pode atravessar pedra na tela.
- **Recorde em segundos inteiros,** como no placar. Porquê: "novo recorde" com o mesmo tempo na tela confundiria.
- **Modo `?gravar`:** o jogo resume cada partida em números, que o usuário copia; nada é enviado. Porquê: ajustar a dificuldade pelo que acontece nas partidas dele, e não por palpite.
- **Partida com `?semente=` não vale recorde.** Porquê: a pista repetida dá para decorar.
- **Sem armazenamento no navegador, o recorde vale só até fechar a página.** Porquê: o jogo não pode parar por isso.
