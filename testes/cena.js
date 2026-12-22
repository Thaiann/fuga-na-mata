// Teste de que a cena 3D abre e desenha. A aparência é conferida na prova visual.

import { criarCena } from '../js/cena.js';
import { avancar, criarCervo } from '../js/movimento.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPista } from '../js/pista.js';

export default function registrar({ teste, igual }) {
    teste('cena: desenha três corridas longas, com obstáculos, sem acumular nada de uma para a outra', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            for (const semente of [1, 2, 3]) {
                const [pista, obstaculos, cervo] = [criarPista(semente), criarObstaculos(semente), criarCervo()];
                cena.comecar(pista, obstaculos);
                for (let i = 0; i < 60; i++) {
                    avancar(cervo, pista, { direcao: 0, pular: i === 10 }, 1 / 60);
                    cervo.s += 30;
                    cervo.tonto = i % 2;
                    cena.desenhar(cervo);
                }
                const { memory, render } = cena.renderizador.info;
                igual(render.triangles > 1000, true, 'triângulos:');
                igual(memory.geometries < 40, true, `${memory.geometries} geometrias:`);
                igual(render.calls < 120, true, `${render.calls} desenhos por quadro:`);
            }
        } finally {
            cena.renderizador.dispose();
        }
    });
}
