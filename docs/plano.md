# Plano do Fuga na Mata

## Ideia do jogo

O que o usuário já pediu:

- **Estilo:** corrida como no Top Gear (Super Nintendo), com a câmera atrás do personagem e a pista vindo na direção do jogador.
- **História:** o jogador controla um animal (um cervo) que foge de outro (uma onça) por uma trilha livre na floresta.
- **Abertura:** os dois começam parados, um ao lado do outro. O cervo percebe a onça, se assusta e dispara; a onça corre atrás. Tom de comédia.
- **Controles:** setas para esquerda e direita, e um botão de pulo.
- **Obstáculos na trilha:** galhos, laguinhos, animais cruzando e coisas do gênero, para desviar ou pular.
- **Velocidade:** aumenta quanto mais o cervo corre, sem chegar a ficar impossível de controlar.
- **Batida:** o cervo fica tonto, com um efeito visual, e perde velocidade; a onça se aproxima.
- **Objetivo:** fugir pelo maior tempo possível sem ser capturado.
- **Cenário:** mato, árvores e outros animaizinhos aparecendo dos lados da trilha; céu limpo; variação de dia e noite, com a luminosidade mudando.
- **Visual:** 3D se possível, alegre, bonito e chamativo, que agrade até uma criança, mas sem ser infantil demais.
- **Som:** agradável, com clima de floresta, e dinâmico.
- **Arte e som próprios:** criados pelo Claude, em código. Nada de terceiros, baixado ou pago.
- **Tecnologia:** a mais adequada e atual para esse tipo de jogo; a escolha é do Claude, com pesquisa antes.
- **Plataforma:** navegador primeiro. Celular no futuro, com o jogo completo; vale prever isso desde o começo.

## Falta decidir (na etapa 1)

Sugestões do Claude, ainda sem o ok do usuário:

- **Biblioteca 3D:** Three.js (gratuita, de código aberto, com o arquivo dentro do projeto) ou WebGL/WebGPU sem biblioteca. Ela é código de terceiros, mas não traz arte nem som. Decidir depois da pesquisa.
- **Como a onça aparece com a câmera atrás do cervo:** surgir na parte de baixo da tela quando estiver perto, com um medidor de distância.
- **Quando acontece a captura:** depois de alguns erros seguidos; correr bem abre distância de novo.
- **Som dinâmico:** a música acelera quando a onça chega perto; grilos à noite.
- **Recorde:** guardar o melhor tempo no navegador.

## Etapas

Etapa nova só entra aqui com o ok do usuário.

- [ ] **Etapa 1: definir o plano com o usuário.** Pesquisa curta da tecnologia 3D, resposta a cada item de "Falta decidir" e lista das próximas etapas neste arquivo.
  - Pronto quando: todos os itens de "Falta decidir" têm resposta registrada em `docs/decisoes.md`, e as próximas etapas estão aqui, cada uma com pronto quando, teto, tamanho, testador e prova visual, com o ok do usuário.
  - Teto: no máximo 3 tentativas para o mesmo erro.
  - Tamanho: P (trabalho) / P (uso do plano).
  - Testador: não entra.
  - Prova visual: não.
