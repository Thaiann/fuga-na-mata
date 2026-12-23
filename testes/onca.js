// Testes da onça na tela: aparece e some conforme a distância e salta os obstáculos.

import { criarOncaProvisoria, DISTANCIA_VISIVEL, lugarDaOnca, saltoDaOnca } from '../js/onca-provisoria.js';
import { DISTANCIA_INICIAL, PERDA_NA_BATIDA } from '../js/partida.js';
import { criarCervo } from '../js/movimento.js';
import { criarPista } from '../js/pista.js';

const semObstaculos = { entre: () => [] };

export default function registrar({ teste, igual }) {
    teste('onça: aparece depois de uma batida, chega mais perto na captura e some na recuperação', () => {
        igual(DISTANCIA_INICIAL - PERDA_NA_BATIDA <= DISTANCIA_VISIVEL, true, 'uma batida basta:');
        igual(lugarDaOnca(0) < lugarDaOnca(6) && lugarDaOnca(6) < lugarDaOnca(18), true, 'mais perto:');
        const [onca, pista, cervo] = [criarOncaProvisoria(), criarPista(1), criarCervo()];
        const passar = (distancia, segundos) => {
            for (let i = 0; i < segundos * 60; i++) onca.atualizar(cervo, distancia, pista, semObstaculos, 1 / 60);
            return onca.grupo.visible;
        };
        igual([passar(30, 1), passar(18, 1), passar(0, 1), passar(19, 3)], [false, true, true, false]);
        passar(5, 1);
        onca.esconder();
        igual([onca.grupo.visible, onca.presenca()], [false, 0], 'partida nova:');
    });

    teste('onça: na captura, pousa mesmo com um obstáculo por perto', () => {
        const [onca, cervo] = [criarOncaProvisoria(), criarCervo()];
        const plana = { ponto: () => ({ x: 0, y: 0, z: 0, rumo: 0, inclinacao: 0 }) };
        const galho = { entre: () => [{ s: cervo.s + 1, lateral: 0, meiaLargura: 5, altura: 0.7 }] };
        for (const distancia of [5, 0]) {
            for (let i = 0; i < 180; i++) onca.atualizar(cervo, distancia, plana, galho, 1 / 60);
            igual(onca.grupo.position.y > 0.3, distancia > 0, `a ${distancia} m:`);
        }
    });

    teste('onça: salta por cima do obstáculo no caminho e ignora o que está ao lado', () => {
        const pedra = { s: 100, lateral: 2, meiaLargura: 1, altura: 2.4 };
        const obstaculos = { entre: (de, ate) => [pedra].filter(({ s }) => s >= de && s <= ate) };
        igual(saltoDaOnca(100, 2, obstaculos) > pedra.altura, true, 'em cima:');
        igual([saltoDaOnca(100, -2, obstaculos), saltoDaOnca(80, 2, obstaculos)], [0, 0], 'ao lado e longe:');
    });
}
