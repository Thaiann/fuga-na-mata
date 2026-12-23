// Testes escritos pelo subagente testador na etapa 3C: bicho sempre evitável, e a onça ao lado das pedras.

import { criarObstaculos } from '../js/obstaculos.js';
import { saltoDaOnca } from '../js/onca-provisoria.js';
import { criarPartida, encosta } from '../js/partida.js';
import { criarPista } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

const QUADROS = [1 / 60, 1 / 30, 1 / 144, 0.05, 0.1];    // irregulares
const REACAO = 0.25;
const pedra = { id: 1, s: 100, tipo: 'pedra', lateral: 0, meiaLargura: 1, meioComprimento: 0.8, altura: 2.4 };

// O estado do cervo ao deixar a fileira, no pior momento; fator: parte da velocidade normal que ele tem.
function saida(fileira, lateral, inercia, fator) {
    const [{ s, tipo, meioComprimento }] = fileira;
    const base = { lateral, velocidadeLateral: inercia, velocidade: velocidadeDaTrilha(s) * fator };
    if (['galho', 'bicho'].includes(tipo)) return { ...base, s: s - 0.85, altura: 0.7, velocidadeVertical: 8.2, noAr: true };
    const noCaminho = fileira.find(o => encosta({ s, lateral, altura: 0 }, o));
    if (!noCaminho) return { ...base, s: s + 0.5 + meioComprimento };
    if (noCaminho.tipo === 'laguinho') {
        return { ...base, s: s - noCaminho.meioComprimento - 0.5, altura: 0.06, velocidadeVertical: 10.3, noAr: true };
    }
    return { ...base, s, velocidade: base.velocidade / 2, tonto: 1.5 };      // bateu na pedra
}

// alvo null: não aperta nada. atraso: quanto mais devagar o cervo vinha, mais o bicho já andou.
function passa(pista, estado, original, alvo, pula, atraso) {
    const bicho = { ...original };
    const jaAndou = (bicho.gatilho - (bicho.s - estado.s)) / velocidadeDaTrilha(bicho.s);
    if (jaAndou > 0) bicho.lateral += bicho.sentido * bicho.velocidade * jaAndou * atraso;
    const partida = criarPartida(pista, { entre: () => [bicho] });
    const { cervo } = partida;
    Object.assign(cervo, estado);
    for (let i = 0; cervo.s < bicho.s + 4; i++) {
        const falta = (bicho.s - cervo.s) / cervo.velocidade;
        const desvio = alvo === null ? 0 : alvo - cervo.lateral - cervo.velocidadeLateral / (cervo.noAr ? 3 : 12);
        const reagiu = partida.tempo >= REACAO;
        partida.avancar({
            direcao: reagiu ? Math.max(-1, Math.min(1, desvio * 4)) : 0,
            pular: pula && reagiu && falta > 0 && falta < 0.33,
        }, QUADROS[i % QUADROS.length]);
        if (partida.batidas) return false;
    }
    return true;
}

export default function registrar({ teste, igual }) {
    teste('testador: do bicho se escapa pulando e também só desviando, vindo de qualquer fileira, rápido ou lento', () => {
        let distraidos = 0;
        for (let semente = 0; semente < 8; semente++) {
            const pista = criarPista(semente * 15485863);
            const lista = criarObstaculos(semente * 15485863).entre(0, distanciaAos(240));
            const fileiras = [...Map.groupBy(lista, ({ s }) => s).values()];
            for (let i = 1; i < fileiras.length; i++) {
                const [de, [bicho]] = [fileiras[i - 1], fileiras[i]];
                if (bicho.tipo !== 'bicho') continue;
                for (const lateral of [-5, -2.5, 0, 2.5, 5]) for (const inercia of [-12, 0, 12]) for (const [fator, atraso] of [[1, 1], [0.5, 1], [0.5, 2]]) {
                    const estado = saida(de, lateral, inercia, fator);
                    const tentar = (alvo, pula) => passa(pista, estado, bicho, alvo, pula, atraso);
                    if (!tentar(null, false)) distraidos++;
                    const pulando = tentar(Math.max(-4, Math.min(4, lateral)), true);
                    const desviando = [lateral, 0, -4.6, 4.6, -2.5, 2.5].some(alvo => tentar(alvo, false));
                    if (!pulando || !desviando) {
                        throw new Error(`semente ${semente * 15485863}, ${JSON.stringify({ pulando, desviando, bicho, estado })}`);
                    }
                }
            }
        }
        igual(distraidos > 50, true, `${distraidos} batidas de quem não faz nada:`);
    });

    teste('testador: ao passar do lado de uma pedra, 2 cm para o lado não jogam a onça para o alto de um quadro para outro', () => {
        const obstaculos = { entre: () => [pedra] };
        const [dentro, fora] = [saltoDaOnca(100, 1.59, obstaculos), saltoDaOnca(100, 1.61, obstaculos)];
        igual(Math.abs(dentro - fora) < 1, true, `de ${fora} m para ${dentro} m:`);
    });
}
