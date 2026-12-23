// Onde a onça aparece na tela, atrás do cervo, e o salto dela sobre os obstáculos. Só números, sem desenho.
// A distância da partida não cabe na tela em metros reais: aqui ela vira uma posição logo atrás do cervo.

import { velocidadeDaTrilha } from './ritmo.js';

export const DISTANCIA_VISIVEL = 22;     // metros no medidor: uma batida (18) a mostra por 5 a 8 s
const ESCONDIDA = 14;                    // metros desenhados atrás do cervo; aqui a câmera não a vê
const ATRAS = [1.2, 3.2];                // com o medidor em zero (o focinho alcança o cervo) e em DISTANCIA_VISIVEL
const AO_LADO = 1.7;                     // do cervo, para não o esconder
const RAPIDEZ = 3;                       // com que chega ao lugar, por segundo
const MEIO_SALTO = 0.2;                  // segundos antes e depois do obstáculo
const MEIO_CORPO = 0.4;                  // para o lado: a menos disso do obstáculo, o salto é inteiro
const VAO_LIVRE = 1.6;                   // a mais disso, não salta; entre os dois, salta em parte

const alcanceDoSalto = s => velocidadeDaTrilha(s) * MEIO_SALTO;

// Até onde, atrás do cervo, os obstáculos ainda importam para o salto dela.
export const rastroDaOnca = s => ESCONDIDA + alcanceDoSalto(s);

export const lugarDaOnca = distancia => distancia > DISTANCIA_VISIVEL
    ? ESCONDIDA
    : ATRAS[0] + (ATRAS[1] - ATRAS[0]) * distancia / DISTANCIA_VISIVEL;

// Ela não bate em nada: salta por cima do que estiver no caminho, e passa por baixo da coruja.
export function saltoDaOnca(s, lateral, obstaculos) {
    const alcance = alcanceDoSalto(s);
    let altura = 0;
    for (const obstaculo of obstaculos.entre(s - alcance, s + alcance)) {
        if (obstaculo.base) continue;
        const vao = Math.abs(lateral - obstaculo.lateral) - obstaculo.meiaLargura;
        const noCaminho = Math.max(0, Math.min(1, (VAO_LIVRE - vao) / (VAO_LIVRE - MEIO_CORPO)));
        const perto = Math.cos((obstaculo.s - s) / alcance * Math.PI / 2);
        altura = Math.max(altura, (obstaculo.altura + 0.4) * perto * noCaminho);
    }
    return altura;
}

export function criarPerseguicao() {
    let atras;
    let lado;                            // do cervo: -1 a 1

    const onca = {
        visivel: false,
        s: 0,
        lateral: 0,
        altura: 0,
        subindo: 0,                      // m/s, para a pose do salto
        corrida: 1,                      // 1 correndo; na captura cai a 0, e ela pousa
        esconder,
        presenca,
        atualizar,
    };

    function esconder() {
        [atras, lado] = [ESCONDIDA, 1];
        Object.assign(onca, { visivel: false, altura: 0, subindo: 0, corrida: 1 });
    }

    // De 0 (fora da tela) a 1 (chegou ao lugar mais afastado em que aparece, ou mais perto).
    function presenca() {
        return Math.min(1, (ESCONDIDA - atras) / (ESCONDIDA - ATRAS[1]));
    }

    function atualizar(cervo, distancia, obstaculos, dt) {
        const parte = dt > 0 ? 1 - Math.exp(-RAPIDEZ * dt) : 0;
        atras += (lugarDaOnca(distancia) - atras) * parte;
        onca.corrida += (Number(distancia > 0) - onca.corrida) * parte;
        // Fica do lado de dentro da trilha, onde há mais espaço na tela.
        if (Math.abs(cervo.lateral) > 1) lado += (-Math.sign(cervo.lateral) - lado) * parte;
        onca.visivel = presenca() > 0.02;
        if (!onca.visivel) return;
        onca.s = cervo.s - atras;
        onca.lateral = cervo.lateral + lado * AO_LADO;
        const altura = saltoDaOnca(onca.s, onca.lateral, obstaculos) * onca.corrida;
        if (dt > 0) onca.subindo = (altura - onca.altura) / dt;
        onca.altura = altura;
    }

    esconder();
    return onca;
}
