# Arquitetura: o que cada arquivo faz

Arquivo novo entra aqui, com uma linha.

- `index.html`: página do jogo. Por enquanto, só o nome e "em construção".
- `testes.html`: mini executor de testes, sem dependências. Carrega os arquivos de `testes/` que estão na lista `ARQUIVOS`.
- `testes/`: um arquivo de testes por assunto.
  - `testes/exemplo.js`: teste de exemplo, a trocar pelos de verdade.
- `ferramentas/`: scripts de apoio.
  - `ferramentas/rodar-testes.ps1`: abre o `testes.html` no Chrome sem janela e mostra o resultado (0 = ok, 1 = falhou, 2 = não deu para rodar).
