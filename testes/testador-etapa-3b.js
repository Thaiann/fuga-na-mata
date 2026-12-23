// Testes escritos pelo subagente testador na etapa 3B: passagem em velocidades intermediárias,
// saindo de um laguinho pulado ou de uma batida, e fileiras sem sobreposição.

import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida, encosta } from '../js/partida.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

const QUADROS = [1 / 60, 1 / 30, 1 / 144, 0.05];         // irregulares
const REACAO = 0.25;
const MATO_MAXIMO = 0.45;                // segundos: "pisar no mato por um instante" (docs/decisoes.md); o pior caso medido é 0,39
const TRECHOS = [[100, 700], [1500, 2100], [3500, 4100], [6000, 6600], ...[150, 240].map(t => [distanciaAos(t), distanciaAos(t + 7)])];

const agrupar = lista => [...Map.groupBy(lista, ({ s }) => s).values()];

// O estado do cervo ao deixar a fileira, no pior momento; null se ele não poderia estar ali.
function saida(fileira, lateral, inercia) {
    const [{ s, tipo }] = fileira;
    const velocidade = velocidadeDaTrilha(s);
    const base = { lateral, velocidadeLateral: inercia, velocidade };
    const noCaminho = fileira.find(o => encosta({ s, lateral, altura: 0 }, o));
    // Pulo o mais tarde possível: acabou de sair do chão.
    if (['galho', 'bicho'].includes(tipo)) return { ...base, s: s - 0.85, altura: 0.7, velocidadeVertical: 8.2, noAr: true };
    if (!noCaminho) return { ...base, s: s + 0.5 + fileira[0].meioComprimento };
    if (noCaminho.tipo === 'laguinho') {
        return { ...base, s: s - noCaminho.meioComprimento - 0.5, altura: 0.06, velocidadeVertical: 10.3, noAr: true };
    }
    return { ...base, s, velocidade: velocidade / 2, tonto: 1.5 };       // bateu na moita
}

// Solta as setas durante a reação e depois vai ao alvo, contando com a inércia (maior no ar).
// Devolve os segundos no mato, ou Infinity se bateu.
function tentar(pista, estado, fileira, alvo, pulaLaguinho) {
    const partida = criarPartida(pista, { entre: () => fileira });
    const { cervo } = partida;
    Object.assign(cervo, estado);
    let noMato = 0;
    for (let i = 0; cervo.s < fileira[0].s + 4; i++) {
        const dt = QUADROS[i % QUADROS.length];
        const falta = (fileira[0].s - cervo.s) / cervo.velocidade;
        // Pela borda: só pisa no mato na hora de passar a moita.
        const rumo = Math.abs(alvo) > MEIA_LARGURA && falta > 0.3 ? Math.sign(alvo) * 4.6 : alvo;
        const desvio = rumo - cervo.lateral - cervo.velocidadeLateral / (cervo.noAr ? 3 : 12);
        const direcao = partida.tempo < REACAO ? 0 : Math.max(-1, Math.min(1, desvio * 4));
        partida.avancar({ direcao, pular: pulaLaguinho && falta > 0 && falta < 0.33 }, dt);
        if (partida.batidas || partida.capturado) return Infinity;
        if (cervo.foraDaTrilha) noMato += dt;
    }
    return noMato;
}

export default function registrar({ teste, igual }) {
    teste('testador: do começo aos 4 minutos, depois de galho, laguinho, moita ou batida, dá para passar a próxima fileira', () => {
        const casos = { galho: 0, laguinho: 0, moita: 0, batida: 0 };
        for (let semente = 0; semente < 8; semente++) {
            const pista = criarPista(semente * 15485863);
            const fileiras = agrupar(criarObstaculos(semente * 15485863).entre(0, distanciaAos(250)));
            for (let i = 0; i + 1 < fileiras.length; i++) {
                const [de, ate] = [fileiras[i], fileiras[i + 1]];
                const moitas = ate.filter(({ tipo }) => tipo === 'moita');
                if (!moitas.length || !TRECHOS.some(([a, b]) => de[0].s >= a && de[0].s <= b)) continue;
                for (const lateral of [-4, -2, 0, 2, 4]) {
                    const alvos = [lateral, -5.5, 5.5, ...moitas.flatMap(o => [-1, 1].map(lado => o.lateral + lado * (o.meiaLargura + 0.5)))]
                        .filter(alvo => Math.abs(alvo) < MEIA_LARGURA + 0.6);
                    for (const inercia of [-12, 0, 12]) {
                        const estado = saida(de, lateral, inercia);
                        casos[estado.tonto ? 'batida' : estado.noAr && de[0].tipo === 'laguinho' ? 'laguinho' : estado.noAr ? 'galho' : 'moita']++;
                        const passou = alvos.some(alvo => [false, true].some(pula => tentar(pista, estado, ate, alvo, pula) <= MATO_MAXIMO));
                        if (!passou) throw new Error(`semente ${semente * 15485863}, fileira em ${ate[0].s} m, saindo de ${JSON.stringify(estado)}`);
                    }
                }
            }
        }
        igual(Object.values(casos).every(vezes => vezes > 50), true, `${JSON.stringify(casos)}:`);
    });

    teste('testador: fileiras em ordem e sem obstáculos sobrepostos, também pedindo e descartando em trechos quebrados', () => {
        for (let semente = 0; semente < 40; semente++) {
            const lista = criarObstaculos(semente * 7919).entre(0, 9000);
            let anterior = 0;
            for (const fileira of agrupar(lista)) {
                igual(fileira[0].s - anterior >= velocidadeDaTrilha(anterior) * 0.8, true, `semente ${semente * 7919}, menos de 0,8 s até ${fileira[0].s} m:`);
                anterior = fileira[0].s;
                const lados = fileira.map(o => [o.lateral - o.meiaLargura, o.lateral + o.meiaLargura]).sort(([a], [b]) => a - b);
                const sobrepostos = lados.some(([de], i) => i && de < lados[i - 1][1] - 1e-9);
                igual(sobrepostos, false, `semente ${semente * 7919}, sobreposição em ${anterior} m:`);
            }

            const picado = criarObstaculos(semente * 7919);
            const vistos = new Map();
            for (let i = 0, s = 0; s < 9000; s += [0.3, 71.7, 13, 160][i++ % 4]) {
                picado.entre(s + 100, s + 180);              // a cena pede antes da partida
                for (const obstaculo of picado.entre(s - 4, s + 180)) vistos.set(obstaculo.id, obstaculo);
                picado.descartarAntesDe(s - 12);
            }
            igual([...vistos.values()].filter(({ s }) => s <= 9000), lista, `semente ${semente * 7919}:`);
        }
    });
}
