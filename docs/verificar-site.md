# Roteiro da prova visual do fuga-na-mata

O que a skill global `verificar-site` faz neste projeto em cada etapa que mexe no que aparece na tela (o índice fica no `CLAUDE.md`; etapa sem mudança na tela grava `prints/etapa-<n>/PULADA.txt` com o motivo, e também a etapa em que o usuário dispensou a prova ao aprovar o plano). Navegador: o embutido do Code (Claude Browser). Larguras: 375 px (celular) e 1280 px (computador). Prints em `prints/etapa-<n>/` (fora do Git).

Roteiro básico, nas duas larguras (prova que nada quebrou em volta do que a etapa mudou):

1. Abrir http://localhost/fuga-na-mata/ (projeto com `ferramentas/servir.ps1`: ligue o servidor antes). Print `<largura>-01-inicio`: título, cervo no laguinho, onça atrás da moita e "Jogar". Começar por "Jogar" (numa largura) e por Enter (na outra), e ver a cena do susto inteira (~4 s: bote, tchibum, sacudida e a câmera chegando atrás do cervo); numa segunda vez, pular a cena com um clique.
2. Console sem erros.
3. Usar `?semente=7` no endereço para repetir a mesma pista: esperar ~5 s (curva à direita), pular com espaço, segurar a seta para baixo (o cervo corre abaixado, e levanta ao soltar; no ar, desce mais rápido) e segurar a seta para a direita até sair da trilha.
4. Pausar pelo botão (numa largura) e pelo P (na outra): o tempo para; "Continuar" conta 3-2-1, e "Recomeçar" zera tudo.
5. Deixar o cervo correr sozinho até bater (estrelinhas, medidor da onça desce, um coração se apaga) e até a captura: aparece "A onça te pegou!" com o tempo.
6. Clicar em "Jogar de novo" (numa largura) e apertar Enter (na outra): tempo em 0:00, medidor em 30 m e os três corações de volta.
   - "Tela inicial", na pausa e na captura: volta ao laguinho, e "Jogar" mostra o susto de novo.
   - Captura com a linha do recorde (sem `?semente=`, que não vale recorde; no fim, apagar a chave que a prova criou): o cartão fica mais alto e não pode cobrir o cervo.

7. Em 375 e em tela deitada (740x360, que ainda conta como celular no navegador embutido): jogar com dedos simulados (`PointerEvent` com `pointerType: 'touch'` no `#jogo`): deslizar para os lados, para cima e para baixo; virar a tela pausa. Deitado, o jogo aparece em pé (de lado no print). Conferir a ajuda com os gestos e que os cartões não cobrem o cervo nem o placar.

Se o painel segurar os quadros (janela atrás de outra), troque na página o `requestAnimationFrame` e o `performance.now` por um relógio avançado à mão, quadro a quadro.

Depois do roteiro, clicar no que a etapa mudou (do pedido da etapa) e tirar os prints disso (`<largura>-02-...`, `<largura>-03-...`).

Quando o projeto ganhar telas e fluxos, acrescente aqui os passos fixos (ex.: entrar numa tela, preencher algo, clicar no botão principal). Não clicar em nada que baixe arquivo, envie dados para fora ou apague dados.
