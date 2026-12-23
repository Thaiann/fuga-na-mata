// Testes da pista sorteada.

import { criarPista, INCLINACAO_MAXIMA, RAIO_MINIMO, RUMO_MAXIMO } from '../js/pista.js';

const SEMENTES = Array.from({ length: 60 }, (_, i) => i * 7919);
const percorrer = (pista, ate, passo = 2) =>
    Array.from({ length: Math.floor(ate / passo) + 1 }, (_, i) => pista.ponto(i * passo));

export default function registrar({ teste, igual }) {
    teste('pista: a mesma semente repete a pista, e outra semente muda', () => {
        const [a, b, c] = [5, 5, 6].map(semente => percorrer(criarPista(semente), 1000));
        igual(a, b);
        igual(JSON.stringify(a) === JSON.stringify(c), false);
    });

    teste('pista: a ordem das consultas não muda o sorteio', () => {
        const pista = criarPista(9);
        pista.ponto(900);
        igual(pista.ponto(333), criarPista(9).ponto(333));
    });

    teste('pista: tem curvas para os dois lados, subidas e descidas', () => {
        for (const semente of SEMENTES) {
            const pontos = percorrer(criarPista(semente), 4000);
            igual([
                pontos.some(p => p.curva > 0.004), pontos.some(p => p.curva < -0.004),
                pontos.some(p => p.inclinacao > 0.03), pontos.some(p => p.inclinacao < -0.03),
            ], [true, true, true, true], `semente ${semente}:`);
        }
    });

    teste('pista: respeita os limites e sempre avança', () => {
        for (const semente of SEMENTES) {
            const pontos = percorrer(criarPista(semente), 4000);
            pontos.forEach((p, i) => {
                const certo = Math.abs(p.curva) <= 1 / RAIO_MINIMO + 1e-9
                    && Math.abs(p.rumo) <= RUMO_MAXIMO + 0.03
                    && Math.abs(p.inclinacao) <= INCLINACAO_MAXIMA + 1e-6
                    && (i === 0 || p.z < pontos[i - 1].z);
                if (!certo) throw new Error(`semente ${semente}, ${i * 2} m: ${JSON.stringify(p)}`);
            });
        }
    });

    teste('pista: descartar o que passou não muda o que vem', () => {
        const [inteira, descartada] = [criarPista(3), criarPista(3)];
        for (let s = 0; s < 3000; s += 50) {
            descartada.descartarAntesDe(s);
            igual(descartada.ponto(s + 10), inteira.ponto(s + 10));
        }
    });

    teste('pista: descartar com distância inválida não muda nada', () => {
        const [inteira, descartada] = [criarPista(3), criarPista(3)];
        descartada.ponto(500);
        descartada.descartarAntesDe(100);
        descartada.descartarAntesDe(NaN);
        for (const s of [100, 300, 900]) igual(descartada.ponto(s), inteira.ponto(s), `${s} m:`);
    });

    teste('pista: distância inválida dá erro em vez de travar', () => {
        for (const s of [Infinity, NaN]) {
            let erro;
            try { criarPista(1).ponto(s); } catch (e) { erro = e.name; }
            igual(erro, 'RangeError');
        }
    });
}
