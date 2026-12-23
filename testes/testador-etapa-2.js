// Testes escritos pelo subagente testador na etapa 2: casos-limite da pista e do movimento.

import { avancar, criarCervo, LIMITE_LATERAL } from '../js/movimento.js';
import { criarPista, INCLINACAO_MAXIMA, MEIA_LARGURA, RAIO_MINIMO, RUMO_MAXIMO } from '../js/pista.js';
import { velocidadeDaTrilha } from '../js/ritmo.js';

const SEMENTES = [0, 1, 2 ** 31, 2 ** 32 - 1, 4225124878, 3894350619];
const QUADRO = 1 / 60;
const reta = { ponto: () => ({ curva: 0 }) };

export default function registrar({ teste, igual }) {
    teste('testador: pular sem parar no mato não anula a lentidão de estar fora da trilha', () => {
        // intervalo entre o pouso e o próximo toque: no tempo certo, e com 50 e 100 ms de atraso
        const medias = [0, 0.05, 0.1].map(atraso => {
            const cervo = criarCervo();
            for (let t = 0; t < 5; t += QUADRO) avancar(cervo, reta, { direcao: 1, pular: false }, QUADRO);
            igual([cervo.lateral, cervo.foraDaTrilha], [LIMITE_LATERAL, true], 'antes de pular:');
            const inicio = cervo.s;
            let noChao = 0;
            for (let i = 0; i < 600; i++) {
                noChao = cervo.noAr ? 0 : noChao + QUADRO;
                avancar(cervo, reta, { direcao: 1, pular: noChao > atraso }, QUADRO);
                igual(cervo.lateral, LIMITE_LATERAL, 'saiu do mato:');
            }
            // Parte da velocidade que ele teria na trilha, no começo do trecho (a menor do trecho).
            return Number(((cervo.s - inicio) / 10 / velocidadeDaTrilha(inicio)).toFixed(2));
        });
        igual(medias.every(media => media < 0.8), true,
            `média de 10 s no mato, pulando com 0, 50 e 100 ms de atraso, como parte da velocidade na trilha: ${medias.join(', ')}:`);
    });

    teste('testador: limites e continuidade da pista em 40 km, com descarte', () => {
        for (const semente of SEMENTES) {
            const pista = criarPista(semente);
            let anterior = pista.ponto(0);
            for (let s = 2; s <= 40000; s += 2) {
                const p = pista.ponto(s);
                const certo = Math.abs(p.rumo) <= RUMO_MAXIMO + 0.01
                    && Math.abs(p.curva) <= 1 / RAIO_MINIMO + 1e-9
                    && Math.abs(p.inclinacao) <= INCLINACAO_MAXIMA + 1e-6
                    && Math.abs(p.curva - anterior.curva) < 0.002
                    && Math.abs(p.inclinacao - anterior.inclinacao) < 0.025
                    && p.z < anterior.z;
                if (!certo) throw new Error(`semente ${semente}, ${s} m: ${JSON.stringify(p)}`);
                anterior = p;
                pista.descartarAntesDe(s - 84);
            }
        }
    });

    teste('testador: dá para ficar na trilha com reação atrasada em 250 ms', () => {
        for (const semente of SEMENTES) {
            const [pista, cervo, vistas] = [criarPista(semente), criarCervo(), []];
            while (cervo.s < 6000) {
                vistas.push(cervo.lateral);
                const vista = vistas[Math.max(0, vistas.length - 16)];
                const direcao = Math.abs(vista) < 1 ? 0 : -Math.sign(vista);
                avancar(cervo, pista, { direcao, pular: false }, QUADRO);
                if (Math.abs(cervo.lateral) >= MEIA_LARGURA) throw new Error(`semente ${semente}, saiu em ${cervo.s} m`);
            }
        }
    });
}
