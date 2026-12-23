// Testes escritos pelo subagente testador na etapa 3D: velocidade sem teto, névoa que se afasta e a onça em alta velocidade.

import { Raycaster, Vector3 } from '../bibliotecas/three/three.module.js';
import { criarCena } from '../js/cena.js';
import { avancar, criarCervo } from '../js/movimento.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida, encosta } from '../js/partida.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const QUADROS = [1 / 60, 1 / 30, 1 / 144, 0.05, 0.1];    // irregulares
const REACAO = 0.25;
const MATO_MAXIMO = 0.45;                // segundos: "pisar no mato por um instante" (docs/decisoes.md); o pior caso medido é 0,39
const reta = { ponto: () => ({ x: 0, y: 0, z: 0, rumo: 0, curva: 0, inclinacao: 0 }), descartarAntesDe() {} };
const limitar = (valor, limite) => Math.max(-limite, Math.min(limite, valor));

// A cena de verdade, sem gastar tempo com o WebGL: fazer(cena, camera) entra no lugar do desenho.
function comCena(fazer) {
    const cena = criarCena(document.createElement('canvas'));
    let visto;
    // Os outros desenhos do quadro (os sprites e a lente) não têm névoa.
    cena.renderizador.render = (grafo, camera) => { if (grafo.fog) visto = [grafo, camera]; };
    try {
        cena.ajustarTamanho();
        fazer(cena, () => visto);
    } finally {
        cena.renderizador.dispose();
    }
}

// O cervo deixando a fileira no pior momento: pulo tardio, ou batida (tonto, a meia velocidade).
function saida(fileira, lateral, inercia) {
    const [{ s, tipo, meioComprimento }] = fileira;
    const base = { lateral, velocidadeLateral: inercia, velocidade: velocidadeDaTrilha(s) };
    if (['galho', 'bicho'].includes(tipo)) return { ...base, s: s - 0.85, altura: 0.7, velocidadeVertical: 8.2, noAr: true };
    const noCaminho = fileira.find(o => encosta({ s, lateral, altura: 0 }, o));
    if (!noCaminho) return { ...base, s: s + 0.5 + meioComprimento };
    if (noCaminho.tipo === 'laguinho') {
        return { ...base, s: s - noCaminho.meioComprimento - 0.5, altura: 0.06, velocidadeVertical: 10.3, noAr: true };
    }
    return { ...base, s, velocidade: base.velocidade / 2, tonto: 1.5 };
}

// Segura a faixa em que está; só vai ao alvo 250 ms depois de a fileira sair da névoa.
// antecedencia: quantos segundos antes da fileira ele pula (0 = não pula). Quem volta do mato precisa pular mais tarde, já na trilha.
function passa(pista, estado, fileira, alvo, antecedencia) {
    const partida = criarPartida(pista, { entre: () => fileira });
    const { cervo } = partida;
    Object.assign(cervo, estado);
    const [{ s }] = fileira;
    let viu = Infinity;
    let noMato = 0;
    for (let i = 0; cervo.s < s + 4; i++) {
        const dt = QUADROS[i % 4];
        const falta = (s - cervo.s) / cervo.velocidade;
        if (s - cervo.s <= visaoEm(cervo.s) * 0.85) viu = Math.min(viu, partida.tempo);
        const reagiu = partida.tempo >= viu + REACAO;
        const rumo = !reagiu ? limitar(estado.lateral, 4)
            : Math.abs(alvo) > MEIA_LARGURA && falta > 0.3 ? Math.sign(alvo) * 4.6 : alvo;
        const desvio = rumo - cervo.lateral - cervo.velocidadeLateral / (cervo.noAr ? 3 : 12);
        const direcao = partida.tempo < REACAO ? 0 : limitar(desvio * 4, 1);
        partida.avancar({ direcao, pular: falta > 0 && falta < antecedencia }, dt);
        if (partida.batidas || partida.capturado) return false;
        if (cervo.foraDaTrilha) noMato += dt;
    }
    return noMato <= MATO_MAXIMO;
}

export default function registrar({ teste, igual }) {
    teste('testador: na tela, a onça que salta desce aos poucos, sem despencar de um quadro para outro', () => {
        comCena((cena, visto) => {
            const quedas = [0, 30, 60, 90, 120].map(segundos => {
                const s = distanciaAos(segundos) + 100;
                const cervo = Object.assign(criarCervo(), { s, velocidade: velocidadeDaTrilha(s) });
                const obstaculos = criarObstaculos(7919);
                cena.comecar(reta, obstaculos);
                let [antes, maior] = [null, 0];
                for (let i = 0; i < 480; i++) {
                    cena.desenhar({ cervo, distancia: 10 }, QUADRO);
                    const onca = visto()[0].children.find(({ name }) => name === 'onca');
                    if (antes !== null) maior = Math.max(maior, antes - onca.position.y);
                    antes = onca.position.y;
                    cervo.s += velocidadeDaTrilha(cervo.s) * QUADRO;
                }
                return Number(maior.toFixed(2));
            });
            igual(quedas.every(queda => queda < 0.6), true,
                `maior queda num quadro de 1/60 s, largando aos 0, 30, 60, 90 e 120 s: ${quedas.join(', ')} m:`);
        });
    });

    teste('testador: aos 4 minutos, chão e obstáculos vão até o fim da névoa, e a câmera alcança', () => {
        comCena((cena, visto) => {
            for (const segundos of [0, 90, 180, 240, 300]) {
                const s = distanciaAos(segundos);
                const [pista, obstaculos] = [criarPista(5), criarObstaculos(5)];
                const cervo = Object.assign(criarCervo(), { s, velocidade: velocidadeDaTrilha(s) });
                cena.comecar(pista, obstaculos);
                cena.desenhar({ cervo, distancia: 30 }, QUADRO);
                const [grafo, camera] = visto();
                grafo.updateMatrixWorld(true);
                const { far } = grafo.fog;
                igual(far >= 150 && far / cervo.velocidade >= 1.1 - 1e-9 && camera.far > far, true, `névoa aos ${segundos} s:`);
                const chao = grafo.children.filter(({ name }) => name === 'chao');
                for (let d = 0; d <= far; d += far / 20) {
                    const { x, y, z } = pista.ponto(s + d);
                    const raio = new Raycaster(new Vector3(x, y + 50, z), new Vector3(0, -1, 0));
                    igual(raio.intersectObjects(chao).length > 0, true, `sem chão a ${d} m, aos ${segundos} s:`);
                }
                const desenhados = grafo.children.filter(({ name }) => name === 'obstaculo').length;
                igual(desenhados >= obstaculos.entre(s, s + far).length, true, `obstáculos aos ${segundos} s:`);
            }
        });
    });

    teste('testador: só com as setas e 250 ms de atraso, dá para ficar na trilha até os 5 minutos', () => {
        for (let semente = 0; semente < 12; semente++) {
            const [pista, cervo, vistas] = [criarPista(semente * 7919), criarCervo(), []];
            for (let i = 0; i < 300 * 60; i++) {
                vistas.push(cervo.lateral);
                const vista = vistas[Math.max(0, i - 15)];
                avancar(cervo, pista, { direcao: Math.abs(vista) < 1 ? 0 : -Math.sign(vista), pular: false }, QUADRO);
                if (cervo.foraDaTrilha) throw new Error(`semente ${semente * 7919}, saiu aos ${i / 60} s, em ${cervo.s} m`);
            }
        }
    });

    teste('testador: vendo só até 85% da névoa, com 250 ms de reação, há saída de pulo e de batida até os 4min30', () => {
        let saidas = 0;
        for (let semente = 0; semente < 3; semente++) {
            const pista = criarPista(semente * 15485863);
            const lista = criarObstaculos(semente * 15485863).entre(distanciaAos(80), distanciaAos(270));
            const fileiras = [...Map.groupBy(lista, ({ s }) => s).values()];
            for (let i = 1; i < fileiras.length; i++) {
                const [de, ate] = [fileiras[i - 1], fileiras[i]];
                const moitas = ate.filter(({ tipo }) => tipo === 'moita');
                if (!moitas.length) continue;
                for (const lateral of [-4, 0, 4]) for (const inercia of [-12, 0, 12]) {
                    const estado = saida(de, lateral, inercia);
                    const alvos = [lateral, 0, -5.5, 5.5, ...moitas.flatMap(o => [-1, 1].map(lado => o.lateral + lado * (o.meiaLargura + 0.5)))]
                        .filter(alvo => Math.abs(alvo) < MEIA_LARGURA + 0.6);
                    saidas++;
                    if (!alvos.some(alvo => [0, 0.33, 0.1].some(antecedencia => passa(pista, estado, ate, alvo, antecedencia)))) {
                        throw new Error(`semente ${semente * 15485863}, fileira em ${ate[0].s} m, saindo de ${JSON.stringify(estado)}`);
                    }
                }
            }
        }
        igual(saidas > 1000, true, `${saidas} saídas:`);
    });

    teste('testador: até os 10 minutos, com quadros irregulares, nada é atravessado sem bater', () => {
        // Os menores de cada tipo, no meio do caminho.
        const menores = [['galho', 0.35, 0.7], ['bicho', 0.35, 0.7], ['moita', 0.64, 2.4], ['laguinho', 1.2, 0], ['coruja', 0.35, 3.2]];
        for (const segundos of [0, 90, 240, 600]) for (const [tipo, meioComprimento, altura] of menores) for (let i = 0; i < 30; i++) {
            const s = distanciaAos(segundos);
            const parado = { id: 1, s: s + 60 + i * 1.37, tipo, lateral: 0, meiaLargura: 0.7, meioComprimento, altura, base: tipo === 'coruja' ? 1.3 : 0, sentido: 1, velocidade: 0, gatilho: 0 };
            const partida = criarPartida(reta, { entre: (de, ate) => [parado].filter(o => o.s >= de && o.s <= ate) });
            Object.assign(partida.cervo, { s, velocidade: velocidadeDaTrilha(s) });
            for (let q = i; partida.cervo.s < parado.s + 5; q++) partida.avancar({ direcao: 0, pular: false }, QUADROS[q % 5]);
            igual(partida.batidas, 1, `${tipo}, aos ${segundos} s, posição ${i}:`);
        }
    });

    teste('testador: até os 4min30, todo bicho sai do mato de 0,7 a 2,3 s antes e está na trilha quando o cervo chega', () => {
        let quantos = 0;
        for (let semente = 0; semente < 6; semente++) {
            const obstaculos = criarObstaculos(semente * 7919);
            const partida = criarPartida(reta, obstaculos);
            const { cervo } = partida;
            const saiu = new Map();
            for (let i = 0; partida.tempo < 270; i++) {
                partida.avancar({ direcao: 0, pular: false }, QUADROS[i % 5]);
                Object.assign(partida, { distancia: 30, vidas: 3, capturado: false });      // sem captura nem freada
                Object.assign(cervo, { tonto: 0, velocidade: velocidadeDaTrilha(cervo.s) });
                for (const bicho of obstaculos.entre(cervo.s - 4, cervo.s + cervo.velocidade * 2.5)) {
                    if (!bicho.correndo) continue;
                    const falta = (bicho.s - cervo.s) / cervo.velocidade;
                    if (!saiu.has(bicho.id)) saiu.set(bicho.id, falta);
                    if (falta > 0.1 || saiu.get(bicho.id) === null) continue;
                    const aviso = saiu.get(bicho.id);
                    if (aviso < 0.7 || aviso > 2.3 || Math.abs(bicho.lateral) > MEIA_LARGURA) throw new Error(`${aviso} s, ${JSON.stringify(bicho)}`);
                    saiu.set(bicho.id, null);
                    quantos++;
                }
                obstaculos.descartarAntesDe(cervo.s - 12);
            }
        }
        igual(quantos > 40, true, `${quantos} bichos:`);
    });

    teste('testador: o morro não esconde um galho até menos de 0,5 s antes (na etapa 3C, o pior caso medido era ~0,52 s)', () => {
        const escondidos = [];
        let galhos = 0;
        for (let semente = 3; semente < 60 * 7919; semente += 7919) {
            const pista = criarPista(semente);
            for (const { s, altura, tipo } of criarObstaculos(semente).entre(200, distanciaAos(240))) {
                if (tipo !== 'galho') continue;
                galhos++;
                // Da câmera (11 m atrás e 5,2 m acima do cervo) ao topo do galho, 0,5 s antes de chegar nele.
                const cervo = s - velocidadeDaTrilha(s) * 0.5;
                const olho = cervo - 11;
                const alturaDoOlho = Math.max(pista.ponto(olho).y, pista.ponto(cervo).y) + 5.2;
                const topo = pista.ponto(s).y + altura;
                for (let x = olho + 2; x < s - 1; x += 2) {
                    if (pista.ponto(x).y <= alturaDoOlho + (topo - alturaDoOlho) * (x - olho) / (s - olho)) continue;
                    escondidos.push(`semente ${semente} em ${Math.round(s)} m`);
                    break;
                }
            }
        }
        igual(escondidos.length, 0, `de ${galhos} galhos, escondidos: ${escondidos.slice(0, 5).join('; ')}:`);
    });
}
