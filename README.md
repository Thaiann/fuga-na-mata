# Fuga na Mata

Jogo de corrida em 3D para navegador, inspirado no estilo do clássico Top Gear, do Super Nintendo. Você controla um cervo que foge de uma onça por uma trilha na floresta, desviando de obstáculos e pulando. O objetivo é fugir pelo maior tempo possível.

**Situação:** em construção.

## Como rodar

O projeto é estático, sem PHP e sem instalação de pacotes, mas precisa de um servidor local (não abre com duplo clique).

1. Com o WAMP ligado e um alias `/fuga-na-mata` apontando para a pasta do projeto, abra http://localhost/fuga-na-mata/.
2. Qualquer outro servidor de arquivos estáticos também serve.

## Testes

- No navegador: http://localhost/fuga-na-mata/testes.html
- No terminal (Windows, com Chrome ou Edge): `powershell -NoProfile -ExecutionPolicy Bypass -File ferramentas/rodar-testes.ps1`

## Como foi feito

Projeto desenvolvido com o [Claude Code](https://claude.com/claude-code).

- **O que o Claude faz:** código, testes, documentação e revisões por um subagente revisor (o "juiz").
- **O que o autor faz:** define o que construir, revisa e testa cada etapa, e decide o plano e as escolhas de tecnologia.
