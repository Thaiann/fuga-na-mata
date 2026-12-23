// Testes do ritmo da partida: quanto se enxerga, as retas que encurtam e as curvas que esticam.

import { criarObstaculos } from '../js/obstaculos.js';
import { criarPista } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const SEMENTES = Array.from({ length: 30 }, (_, i) => i * 7919 + 1);
const media = lista => lista.reduce((soma, valor) => soma + valor, 0) / lista.length;

// Segundos de cada reta entre duas curvas, num trecho da partida.
function retas(semente, de, ate) {
    const pista = criarPista(semente);
    const duracoes = [];
    let metros = 0;
    for (let s = distanciaAos(de); s < distanciaAos(ate); s += 2) {
        if (Math.abs(pista.ponto(s).curva) < 1e-6) metros += 2;
        else if (metros) {
            duracoes.push(metros / velocidadeDaTrilha(s));
            metros = 0;
        }
    }
    return duracoes;
}

function intervalos(semente, de, ate) {
    const fileiras = [...new Set(criarObstaculos(semente).entre(distanciaAos(de), distanciaAos(ate)).map(({ s }) => s))];
    return fileiras.slice(1).map((s, i) => (s - fileiras[i]) / velocidadeDaTrilha(s));
}

export default function registrar({ teste, igual }) {
    teste('ritmo: sempre se enxerga pelo menos 1,1 s à frente, e nunca menos de 150 m', () => {
        for (let segundos = 0; segundos <= 300; segundos += 5) {
            const s = distanciaAos(segundos);
            const visao = visaoEm(s);
            igual(visao >= 150 && visao / velocidadeDaTrilha(s) >= 1.1 - 1e-9, true, `aos ${segundos} s, ${visao} m:`);
        }
    });

    teste('ritmo: aos 2 minutos as retas são mais curtas que no começo, e os intervalos já começam curtos e não crescem', () => {
        const comparar = medir => [[5, 35], [120, 150]].map(trecho => media(SEMENTES.flatMap(semente => medir(semente, ...trecho))));
        for (const [nome, medir, parte] of [['retas', retas, 0.9], ['intervalos', intervalos, 1]]) {
            const [cedo, tarde] = comparar(medir);
            igual(tarde < cedo * parte, true, `${nome}, de ${cedo} s para ${tarde} s:`);
        }
    });

    teste('ritmo: no começo, as fileiras já vêm com menos de 1,3 s entre elas, em média', () => {
        const cedo = media(SEMENTES.flatMap(semente => intervalos(semente, 5, 35)));
        igual(cedo < 1.3, true, `${cedo} s:`);
    });
}
