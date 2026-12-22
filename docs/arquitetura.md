# Arquitetura: o que cada arquivo faz

Arquivo novo entra aqui, com uma linha.

- `index.html`: página do jogo: a área do desenho, a ajuda das teclas e o aviso de quando o 3D não abre.
- `css/jogo.css`: estilos da página.
- `js/`: o jogo. A lógica (pista e movimento) não conhece o desenho; a cena lê as duas e não as altera.
  - `js/principal.js`: cria a partida e roda um quadro por vez. `?semente=123` no endereço repete a mesma pista.
  - `js/pista.js`: pista sorteada sem fim (centro da trilha, curvas e morros).
  - `js/movimento.js`: corrida, desvio, puxão da curva, lentidão fora da trilha e pulo. Os números de ajuste ficam no topo.
  - `js/controles.js`: teclas viram comandos (`direcao` e `pular`); o toque do celular entra aqui no futuro.
  - `js/cena.js`: desenho em 3D: céu, luz, chão em pedaços e câmera.
  - `js/cervo-provisorio.js`: cervo de formas simples, até a etapa 4.
- `bibliotecas/three/`: Three.js 0.188 (`build/` do pacote oficial do npm, sem mudanças) e o `LICENSE` dele, que precisa ficar junto.
- `testes.html`: mini executor de testes, sem dependências. Carrega os arquivos de `testes/` que estão na lista `ARQUIVOS`.
- `testes/`: um arquivo de testes por assunto.
  - `testes/pista.js`, `testes/movimento.js` e `testes/controles.js`: a lógica.
  - `testes/testador-etapa-2.js`: casos difíceis achados pelo testador (pulo no mato, pista de 40 km, reação atrasada).
  - `testes/cena.js`: a cena 3D abre e não acumula pedaços de chão (a aparência é da prova visual).
- `ferramentas/`: scripts de apoio.
  - `ferramentas/rodar-testes.ps1`: abre o `testes.html` no Chrome sem janela e mostra o resultado (0 = ok, 1 = falhou, 2 = não deu para rodar).
