// Testes das contas do medidor de fluidez (?medir).

import { criarContas } from '../js/medidor.js';

export default function registrar({ teste, igual }) {
    teste('medidor: média, piores quadros, engasgos e a média de cada meio minuto', () => {
        const contas = criarContas();
        for (let i = 0; i < 30 * 60; i++) contas.anotar(1 / 60, 4);
        for (let i = 0; i < 30 * 30; i++) contas.anotar(1 / 30, 10);
        for (let i = 0; i < 40; i++) contas.anotar(0.08, 10);
        const { segundos, media, pior, engasgos, trabalho, trechos } = contas.resumo;
        igual(Math.round(segundos), 63);
        igual(media, 43);
        igual(pior, 80);
        igual(engasgos, 40);
        igual(trabalho > 6 && trabalho < 6.1, true, `processador ${trabalho}:`);
        igual(trechos.slice(0, 2), [60, 30], 'trechos:');
    });

    teste('medidor: sem corrida, com relógio estranho, não inventa número; a travada longa conta à parte', () => {
        const contas = criarContas();
        for (const dt of [0, -1, NaN, 5]) contas.anotar(dt, 4);
        igual(contas.resumo, { segundos: 0, engasgos: 0, travadas: 1, pior: 0, media: 0, trabalho: 0, trechos: [] });
    });
}
