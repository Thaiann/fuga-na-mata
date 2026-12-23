// Testes da floresta: onde as plantas nascem. A aparência é conferida na prova visual.

import { WebGLRenderer } from '../bibliotecas/three/three.module.js';
import { lugarNoChao } from '../js/cena.js';
import { criarFloresta } from '../js/floresta.js';
import { LIMITE_LATERAL } from '../js/movimento.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const VISAO = 150;

// Lugares ocupados por uma espécie: vaga vazia tem tamanho zero.
const lugaresDe = (floresta, nome) => floresta.grupo.children.filter(malha => malha.name === nome).flatMap(({ instanceMatrix: { array } }) =>
    Array.from({ length: array.length / 16 }, (_, i) => array.subarray(i * 16, i * 16 + 16)).filter(m => m[0]).map(m => [m[12], m[14]]));

export default function registrar({ teste, igual }) {
    const renderizador = new WebGLRenderer({ canvas: document.createElement('canvas') });
    const floresta = criarFloresta(renderizador);
    renderizador.dispose();

    const correr = (semente, ate, conferir = () => {}) => {
        const pista = criarPista(semente);
        const lugarEm = (...onde) => lugarNoChao(pista, ...onde);
        floresta.limpar(pista);
        for (let s = 20; s <= ate; s += 50) {
            floresta.atualizar(s, VISAO, pista, lugarEm);
            conferir(s, pista);
        }
    };

    teste('floresta: árvore, moita e pedra nunca nascem onde o cervo corre, nem do outro lado de uma curva', () => {
        let menor = Infinity;
        for (const semente of [1, 2, 3, 4, 5, 6]) correr(semente, 3000, (s, pista) => {
            if ((s - 20) % 200) return;
            const centro = Array.from({ length: 60 }, (_, i) => pista.ponto(s + i * 4));
            for (const nome of ['arvore', 'moita', 'pedra']) for (const [x, z] of lugaresDe(floresta, nome)) {
                for (const ponto of centro) menor = Math.min(menor, Math.hypot(ponto.x - x, ponto.z - z));
            }
        });
        igual(menor > LIMITE_LATERAL + 0.5, true, `a mais próxima ficou a ${menor.toFixed(1)} m:`);
    });

    teste('floresta: nem em curva fechada uma planta alta tapa a trilha 1 segundo à frente', () => {
        let menor = Infinity;
        for (const semente of [1, 2, 3, 4, 5, 6]) correr(semente, 7000, (s, pista) => {
            const altas = ['arvore', 'moita'].flatMap(nome => lugaresDe(floresta, nome));
            for (const lado of [-4, 0, 4]) {         // do meio e das beiras da trilha
                const [de, ate] = [pista.ponto(s - 11), pista.ponto(s + velocidadeDaTrilha(s))]
                    .map(({ x, z, rumo }) => ({ x: x + Math.cos(rumo) * lado, z: z + Math.sin(rumo) * lado }));
                const [dx, dz] = [ate.x - de.x, ate.z - de.z];
                for (const [x, z] of altas) {
                    const t = ((x - de.x) * dx + (z - de.z) * dz) / (dx * dx + dz * dz);
                    if (t > 0 && t < 1) menor = Math.min(menor, Math.hypot(de.x + dx * t - x, de.z + dz * t - z));
                }
            }
        });
        igual(menor > 3, true, `a mais próxima da linha de visão ficou a ${menor.toFixed(1)} m:`);
    });

    teste('floresta: até os 8 minutos, as plantas chegam além da névoa', () => {
        const pista = criarPista(3);
        floresta.limpar(pista);
        for (const minutos of [1, 3, 5, 5.5, 6, 7, 8]) {
            const s = distanciaAos(minutos * 60);
            floresta.atualizar(s, visaoEm(s), pista, (...onde) => lugarNoChao(pista, ...onde));
            const maisLonge = Math.min(...lugaresDe(floresta, 'capim').map(([, z]) => z));
            igual(maisLonge < pista.ponto(s + visaoEm(s)).z, true, `${minutos} min:`);
        }
    });

    teste('floresta: esquilo e passarinho ficam fora do alcance do cervo, e a borboleta, fora da trilha', () => {
        const [menor, quantos] = [{}, {}];
        for (const semente of [1, 2, 3, 4]) correr(semente, 3000, (s, pista) => {
            const centro = Array.from({ length: 120 }, (_, i) => pista.ponto(Math.max(0, s - 20 + i * 2)));
            for (const nome of ['esquilo', 'passarinho', 'borboleta']) for (const [x, z] of lugaresDe(floresta, nome)) {
                quantos[nome] = (quantos[nome] ?? 0) + 1;
                menor[nome] = Math.min(menor[nome] ?? Infinity, ...centro.map(ponto => Math.hypot(ponto.x - x, ponto.z - z)));
            }
        });
        igual(Object.keys(quantos).length, 3, 'espécies vistas:');
        for (const [nome, minimo] of [['esquilo', LIMITE_LATERAL], ['passarinho', LIMITE_LATERAL], ['borboleta', MEIA_LARGURA]]) {
            igual(menor[nome] > minimo, true, `${nome} a ${menor[nome].toFixed(1)} m:`);
        }
    });

    teste('floresta: a mesma pista tem a mesma floresta, e a pista seguinte não herda nada', () => {
        correr(7, 20);
        const [primeira, quantas] = [JSON.stringify(lugaresDe(floresta, 'arvore')), lugaresDe(floresta, 'capim').length];
        correr(8, 2000);
        igual(JSON.stringify(lugaresDe(floresta, 'arvore')) === primeira, false, 'outra pista, outra floresta:');
        correr(7, 20);
        igual(JSON.stringify(lugaresDe(floresta, 'arvore')) === primeira, true, 'mesma pista:');
        igual(lugaresDe(floresta, 'capim').length, quantas, 'capim:');
    });
}
