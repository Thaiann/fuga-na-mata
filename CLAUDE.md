# Fuga na Mata

Jogo de corrida em 3D para navegador, no estilo do Top Gear (Super Nintendo): um cervo foge de uma onça por uma trilha na floresta, e vence quem foge por mais tempo.

O jogo roda por um servidor local (WAMP) em http://localhost/fuga-na-mata/. Projeto sem PHP.
O andamento detalhado fica no PROGRESSO.md (só local, fora do Git).

- Prova visual (skill verificar-site): URL http://localhost/fuga-na-mata/ · larguras 375 e 1280 · roteiro em docs/verificar-site.md
- Branch de trabalho: `trabalho`; a `main` só quando eu pedir.

## Índice: leia o arquivo do assunto antes de trabalhar nele

As regras desses arquivos valem tanto quanto as daqui; só ficam separadas para não carregar tudo sempre.

- `docs/plano.md`: **antes de começar ou planejar uma etapa** (a ideia do jogo, o que falta decidir e as etapas).
- `docs/historico.md`: **só para tirar uma dúvida sobre etapa fechada**; não ler no começo da etapa (o detalhe de cada etapa feita).
- `docs/arquitetura.md`: **antes de procurar onde algo mora no código ou de criar/mover um arquivo** (o que cada arquivo faz).
- `docs/decisoes.md`: **antes de mudar algo já decidido** (decisão nova entra lá, com o porquê).
- `docs/automacoes.md`: **antes de mexer em testes, hooks ou subagentes** (o que roda sozinho e o que vem da configuração global).
- `docs/verificar-site.md`: **antes de fazer a prova visual** (roteiro da skill global `verificar-site`).
- `docs/fechar-etapa.md`: **antes de fechar uma etapa** (passos que o projeto acrescenta à skill global `/fechar-etapa`).

## Regras de trabalho (sempre valem)

- Modelos, texturas e sons são criados pelo próprio projeto, em código. Nada de arte ou áudio de terceiros, baixado ou pago.
- Uma etapa por vez. Ao terminar uma etapa, pare e espere eu testar antes de seguir.
- No navegador, abra o jogo e os testes sempre pelo endereço acima, nunca como arquivo (file:///).
