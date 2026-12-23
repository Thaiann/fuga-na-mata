# Arquitetura: o que cada arquivo faz

Arquivo novo entra aqui, com uma linha.

- `index.html`: página do jogo: a área do desenho, o placar, a ajuda das teclas, o aviso de captura e o aviso de quando o 3D não abre.
- `css/jogo.css`: estilos da página.
- `js/`: o jogo. A lógica (pista, movimento, obstáculos e partida) não conhece o desenho; a cena e o placar só a leem.
  - `js/principal.js`: cria cada partida (e a próxima, no "jogar de novo") e roda um quadro por vez. `?semente=123` no endereço repete a mesma pista.
  - `js/ritmo.js`: quanto a corrida acelera e aperta com a distância: velocidade, aperto (retas e intervalos menores), alcance da visão e escala das curvas.
  - `js/pista.js`: pista sorteada sem fim (centro da trilha, curvas e morros).
  - `js/movimento.js`: corrida, desvio, puxão da curva, lentidão fora da trilha e pulo. Os números de ajuste ficam no topo.
  - `js/obstaculos.js`: sorteio das fileiras de galhos, laguinhos, pedras e bichos que cruzam, sempre com passagem.
  - `js/partida.js`: regras: tempo, batida, corações, tontura, distância da onça, captura e o andar dos bichos. Os números de ajuste ficam no topo.
  - `js/recorde.js`: melhor tempo, salvo no navegador (`localStorage`).
  - `js/gravador.js`: modo de teste ligado por `?gravar` no endereço: resume cada partida (batidas, teclas, quadros lentos) para ajustar a dificuldade, com o botão "Copiar dados".
  - `js/controles.js`: teclas viram comandos (`direcao`, `pular` e `recomecar`); o toque do celular entra aqui no futuro.
  - `js/cena.js`: desenho em 3D: céu, luz, chão em pedaços, obstáculos e câmera.
  - `js/placar.js`: o que fica por cima do desenho: tempo, velocidade, corações, recorde, medidor da onça e aviso de captura.
  - `js/cervo-provisorio.js`: cervo de formas simples (e as estrelinhas da tontura), até a etapa 4.
  - `js/onca-provisoria.js`: onça de formas simples: onde ela aparece conforme a distância, e o salto sobre os obstáculos; até a etapa 4.
  - `js/obstaculos-provisorios.js`: obstáculos e bichos de formas simples, até a etapa 6.
- `bibliotecas/three/`: Three.js 0.188 (`build/` do pacote oficial do npm, sem mudanças) e o `LICENSE` dele, que precisa ficar junto.
- `testes.html`: mini executor de testes, sem dependências. Carrega os arquivos de `testes/` que estão na lista `ARQUIVOS`.
- `testes/`: um arquivo de testes por assunto.
  - `testes/pista.js`, `testes/movimento.js` e `testes/controles.js`: a lógica.
  - `testes/ritmo.js`: o que se enxerga à frente, e retas e intervalos que encurtam.
  - `testes/obstaculos.js`: sorteio e passagem, com um jogador simulado que corre dezenas de pistas sem bater.
  - `testes/partida.js`: regras da partida e o placar.
  - `testes/recorde.js`: salvar, reabrir e dados estragados.
  - `testes/gravador.js`: o resumo da partida e o botão de copiar.
  - `testes/onca.js`: a onça aparece, some, salta e pousa.
  - `testes/testador-etapa-2.js`: casos difíceis achados pelo testador (pulo no mato, pista de 40 km, reação atrasada).
  - `testes/testador-etapa-3a.js`: escapar das pedras de qualquer ponto da trilha com 250 ms de reação, e 50 km com quadros irregulares.
  - `testes/testador-etapa-3b.js`: passar de uma fileira à outra em qualquer velocidade, saindo de pulo ou de batida, e fileiras em ordem, sem sobreposição.
  - `testes/testador-etapa-3c.js`: escapar do bicho pulando ou só desviando, de qualquer saída e velocidade, e o salto da onça sem tranco.
  - `testes/testador-etapa-3d.js`: até os 5 minutos: passagem, colisão, bichos, pista esticada, morros que escondem e o salto da onça.
  - `testes/testador-etapa-3e.js`: a terceira batida em quadros longos e na grama, a tontura no último coração e o placar de verdade em duas partidas.
  - `testes/cena.js`: a cena 3D abre e não acumula pedaços de chão nem obstáculos entre partidas (a aparência é da prova visual).
- `ferramentas/`: scripts de apoio.
  - `ferramentas/rodar-testes.ps1`: abre o `testes.html` no Chrome sem janela e mostra o resultado (0 = ok, 1 = falhou, 2 = não deu para rodar).
