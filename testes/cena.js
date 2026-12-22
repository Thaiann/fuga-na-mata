// Teste de que a cena 3D abre e desenha. A aparência é conferida na prova visual.

import { criarCena } from '../js/cena.js';
import { avancar, criarCervo } from '../js/movimento.js';
import { criarPista } from '../js/pista.js';

export default function registrar({ teste, igual }) {
    teste('cena: desenha uma corrida longa sem acumular pedaços de chão', () => {
        const canvas = document.createElement('canvas');
        const [pista, cervo] = [criarPista(1), criarCervo()];
        const cena = criarCena(canvas, pista);
        try {
            cena.ajustarTamanho();
            for (let i = 0; i < 60; i++) {
                avancar(cervo, pista, { direcao: 0, pular: i === 10 }, 1 / 60);
                cervo.s += 30;
                cena.desenhar(cervo);
            }
            const { memory, render } = cena.renderizador.info;
            igual(render.triangles > 1000, true, 'triângulos:');
            igual(memory.geometries < 40, true, `${memory.geometries} geometrias:`);
        } finally {
            cena.renderizador.dispose();
        }
    });
}
