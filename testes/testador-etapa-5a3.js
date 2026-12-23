// Testes escritos pelo subagente testador na etapa 5A3: passagem da coruja vindo de qualquer fileira e a fileira
// depois dela, morro na frente dela, e a tecla de abaixar em quadros irregulares, na pausa e na partida seguinte.

import { criarControles } from '../js/controles.js';
import { criarFluxo } from '../js/fluxo.js';
import { avancar, criarCervo } from '../js/movimento.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida, encosta } from '../js/partida.js';
import { criarPista, MEIA_LARGURA } from '../js/pista.js';
import { distanciaAos, velocidadeDaTrilha, visaoEm } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const QUADROS = [1 / 60, 1 / 30, 1 / 144, 0.05, 0.1];    // irregulares
const REACAO = 0.25;
const MATO_MAXIMO = 0.7;                 // segundos, já correndo para fora na borda (docs/decisoes.md): saindo da coruja, o pior caso medido é 0,65
const reta = { ponto: () => ({ curva: 0 }) };
const limitar = (valor, limite) => Math.max(-limite, Math.min(limite, valor));
const agrupar = lista => [...Map.groupBy(lista, ({ s }) => s).values()];

function montar() {
    const alvo = new EventTarget();
    const tecla = (tipo, code, extra = {}) => alvo.dispatchEvent(new KeyboardEvent(tipo, { code, cancelable: true, ...extra }));
    const [controles, cervo] = [criarControles(alvo), criarCervo()];
    const quadros = quantos => { for (let i = 0; i < quantos; i++) avancar(cervo, reta, controles.ler(), QUADRO); };
    return { alvo, tecla, controles, cervo, quadros };
}

// O cervo deixando a fileira no pior momento: abaixado, com a tecla ainda apertada; em pulo tardio; ou batido, a meia velocidade.
function saida(fileira, lateral, inercia, fator = 1) {
    const [{ s, tipo, meioComprimento }] = fileira;
    const base = { lateral, velocidadeLateral: inercia, velocidade: velocidadeDaTrilha(s) * fator, foraDaTrilha: Math.abs(lateral) > MEIA_LARGURA };
    if (tipo === 'coruja') return { ...base, s: s + 0.5 + meioComprimento, abaixado: true, apertando: true, esperaAbaixado: 0.4 };
    if (['galho', 'bicho'].includes(tipo)) return { ...base, s: s - 0.85, altura: 0.7, velocidadeVertical: 8.2, noAr: true };
    const noCaminho = fileira.find(o => encosta({ s, lateral, altura: 0 }, o));
    if (!noCaminho) return { ...base, s: s + 0.5 + meioComprimento };
    if (noCaminho.tipo === 'laguinho') {
        return { ...base, s: s - noCaminho.meioComprimento - 0.5, altura: 0.06, velocidadeVertical: 10.3, noAr: true };
    }
    return { ...base, s, velocidade: base.velocidade / 2, tonto: 1.5 };
}

// Só age 250 ms depois de a fileira chegar a 85% da névoa. comandar(falta, reagiu) diz o pulo e a tecla de abaixar.
function passa(pista, estado, original, alvo, comandar, comeco) {
    const fileira = original.map(o => ({ ...o }));       // o bicho anda
    const partida = criarPartida(pista, { entre: () => fileira });
    const { cervo } = partida;
    Object.assign(cervo, estado);
    const [{ s }] = fileira;
    let viu = Infinity;
    let noMato = 0;
    for (let i = comeco; cervo.s < s + 4; i++) {
        const dt = QUADROS[i % 5];
        const falta = (s - cervo.s) / cervo.velocidade;
        if (s - cervo.s <= visaoEm(cervo.s) * 0.85) viu = Math.min(viu, partida.tempo);
        const reagiu = partida.tempo >= viu + REACAO;
        const rumo = !reagiu ? limitar(estado.lateral, 4)
            : Math.abs(alvo) > MEIA_LARGURA && falta > 0.3 ? Math.sign(alvo) * 4.6 : alvo;
        const desvio = rumo - cervo.lateral - cervo.velocidadeLateral / (cervo.noAr ? 3 : 12);
        partida.avancar({ direcao: partida.tempo < REACAO ? 0 : limitar(desvio * 4, 1), ...comandar(falta, reagiu) }, dt);
        if (partida.batidas || partida.capturado) return false;
        if (cervo.foraDaTrilha) noMato += dt;
    }
    return original[0].tipo === 'coruja' || noMato <= MATO_MAXIMO;       // da coruja, o mato também escapa
}

export default function registrar({ teste, igual }) {
    teste('testador: da coruja se escapa abaixando 250 ms depois de vê-la, vindo de qualquer fileira, até os 5 minutos', () => {
        const casos = { galho: 0, bicho: 0, laguinho: 0, moita: 0, coruja: 0 };
        for (let semente = 0; semente < 12; semente++) {
            const pista = criarPista(semente * 15485863);
            const fileiras = agrupar(criarObstaculos(semente * 15485863).entre(0, distanciaAos(305)));
            for (let i = 1; i < fileiras.length; i++) {
                const [de, ate] = [fileiras[i - 1], fileiras[i]];
                if (ate[0].tipo !== 'coruja') continue;
                for (const lateral of [-10, -4.9, 0, 4.9, 10]) for (const inercia of [-12, 0, 12]) for (const fator of [1, 0.5]) {
                    const estado = saida(de, lateral, inercia, fator);
                    casos[de[0].tipo]++;
                    const segurando = passa(pista, estado, ate, limitar(lateral, 4), (falta, reagiu) => ({ abaixar: reagiu }), i);
                    const emCima = passa(pista, estado, ate, limitar(lateral, 4), (falta, reagiu) => ({ abaixar: reagiu && falta < 0.3 }), i);
                    if (!segurando || !emCima) {
                        throw new Error(`semente ${semente * 15485863}, coruja em ${ate[0].s} m, ${JSON.stringify({ segurando, emCima, estado })}`);
                    }
                }
            }
        }
        igual(Object.values(casos).every(vezes => vezes > 100), true, `${JSON.stringify(casos)}:`);
    });

    teste('testador: saindo abaixado da coruja, com a tecla ainda apertada, dá para passar a fileira seguinte, até os 5 minutos', () => {
        const casos = { galho: 0, bicho: 0, laguinho: 0, moita: 0, coruja: 0 };
        for (let semente = 0; semente < 12; semente++) {
            const pista = criarPista(semente * 15485863);
            const fileiras = agrupar(criarObstaculos(semente * 15485863).entre(0, distanciaAos(305)));
            for (let i = 1; i < fileiras.length; i++) {
                const [de, ate] = [fileiras[i - 1], fileiras[i]];
                if (de[0].tipo !== 'coruja') continue;
                const moitas = ate.filter(({ tipo }) => tipo === 'moita');
                for (const lateral of [-4, 0, 4]) for (const inercia of [-12, 0, 12]) {
                    const estado = saida(de, lateral, inercia);
                    const alvos = [lateral, 0, ...moitas.flatMap(o => [-1, 1].map(lado => o.lateral + lado * (o.meiaLargura + 0.5))), -5.5, 5.5]
                        .filter(alvo => Math.abs(alvo) < MEIA_LARGURA + 0.6);
                    casos[ate[0].tipo]++;
                    const passou = alvos.some(alvo => [0.33, 0.2, 0.1, 0].some(antes => passa(pista, estado, ate, alvo, (falta, reagiu) => ({
                        pular: ate[0].tipo !== 'coruja' && falta > 0 && falta < antes,
                        abaixar: !reagiu || ate[0].tipo === 'coruja',
                    }), i)));
                    if (!passou) throw new Error(`semente ${semente * 15485863}, ${ate[0].tipo} em ${ate[0].s} m, saindo de ${JSON.stringify(estado)}`);
                }
            }
        }
        igual(Object.values(casos).every(vezes => vezes > 50), true, `${JSON.stringify(casos)}:`);
    });

    teste('testador: o morro não esconde a coruja até menos de 0,5 s antes, até os 5 minutos', () => {
        const escondidas = [];
        let corujas = 0;
        for (let semente = 3; semente < 60 * 7919; semente += 7919) {
            const pista = criarPista(semente);
            for (const { s, tipo, base, altura } of criarObstaculos(semente).entre(0, distanciaAos(300))) {
                if (tipo !== 'coruja') continue;
                corujas++;
                // Da câmera (11 m atrás e 5,2 m acima do cervo) ao meio da coruja, 0,5 s antes de chegar nela.
                const cervo = s - velocidadeDaTrilha(s) * 0.5;
                const olho = cervo - 11;
                const alturaDoOlho = Math.max(pista.ponto(olho).y, pista.ponto(cervo).y) + 5.2;
                const meio = pista.ponto(s).y + (base + altura) / 2;
                for (let x = olho + 2; x < s - 1; x += 2) {
                    if (pista.ponto(x).y <= alturaDoOlho + (meio - alturaDoOlho) * (x - olho) / (s - olho)) continue;
                    escondidas.push(`semente ${semente} em ${Math.round(s)} m`);
                    break;
                }
            }
        }
        igual([escondidas.slice(0, 5), corujas > 500], [[], true], `de ${corujas} corujas:`);
    });

    teste('testador: para baixo e depois para cima no mesmo quadro, vale o último pedido: o cervo pula', () => {
        const { tecla, cervo, quadros } = montar();
        tecla('keydown', 'ArrowDown');
        tecla('keyup', 'ArrowDown');
        tecla('keydown', 'ArrowUp');
        quadros(1);
        igual([cervo.noAr, cervo.abaixado], [true, false], 'baixo, cima [noAr, abaixado]:');
    });

    teste('testador: para cima e depois para baixo no mesmo quadro, vale o último pedido: o cervo abaixa', () => {
        const { tecla, cervo, quadros } = montar();
        tecla('keydown', 'ArrowUp');
        tecla('keydown', 'ArrowDown');
        quadros(1);
        igual([cervo.noAr, cervo.abaixado], [false, true], 'cima, baixo [noAr, abaixado]:');
    });

    teste('testador: no ar, soltar e apertar de novo a seta para baixo no mesmo quadro faz o cervo descer', () => {
        const { tecla, cervo, quadros } = montar();
        tecla('keydown', 'ArrowDown');
        quadros(1);
        tecla('keydown', 'ArrowUp');
        quadros(8);
        igual([cervo.noAr, cervo.caindo], [true, false], 'salta inteiro com a tecla segurada:');
        tecla('keyup', 'ArrowDown');
        tecla('keydown', 'ArrowDown');
        quadros(1);
        igual(cervo.caindo, true, 'apertou de novo:');
    });

    teste('testador: a seta para baixo também pula a cena do susto, como as outras teclas do jogo', () => {
        for (const code of ['ArrowLeft', 'ArrowUp', 'Space', 'ArrowDown']) {
            const { tecla, controles } = montar();
            const fluxo = criarFluxo(() => {});
            fluxo.jogar();
            for (let i = 0; i < 40; i++) {
                fluxo.comandar(controles.ler());
                fluxo.avancar(QUADRO);
            }
            igual(fluxo.tela, 'susto', 'antes da tecla:');
            tecla('keydown', code);
            fluxo.comandar(controles.ler());
            igual(fluxo.tela, 'corrida', `${code}:`);
        }
    });

    teste('testador: com a tecla de abaixar, tempo zero, inválido ou longo não estraga nada, e o toque num quadro sem tempo conta', () => {
        const cervo = criarCervo();
        avancar(cervo, reta, { direcao: 0, abaixar: true }, 0);
        avancar(cervo, reta, { direcao: 0, abaixar: false }, QUADRO);
        igual(cervo.abaixado, true, 'toque com dt 0:');
        avancar(cervo, reta, { direcao: 0, pular: true }, QUADRO);
        for (let i = 0; i < 600; i++) {
            const antes = cervo.s;
            avancar(cervo, reta, { direcao: 0, pular: i % 40 === 0, abaixar: i % 2 === 0 }, [NaN, 0, -1, undefined, QUADRO, 5][i % 6]);
            const certo = cervo.altura >= 0 && cervo.altura < 2 && cervo.s >= antes && cervo.s - antes < 6
                && Object.values(cervo).every(valor => typeof valor === 'boolean' || Number.isFinite(valor));
            if (!certo) throw new Error(`quadro ${i}: ${JSON.stringify(cervo)}`);
        }
        for (let i = 0; i < 120; i++) avancar(cervo, reta, { direcao: 0, abaixar: false }, QUADRO);
        igual([cervo.abaixado, cervo.noAr, cervo.caindo], [false, false, false], 'soltou:');
    });

    teste('testador: a tecla solta na pausa ou na troca de janela levanta o cervo, e a segurada abaixa na partida seguinte', () => {
        for (const soltar of ['keyup', 'blur']) {
            const { alvo, tecla, controles, cervo, quadros } = montar();
            tecla('keydown', 'ArrowDown');
            quadros(60);
            igual(cervo.abaixado, true, 'segurada:');
            if (soltar === 'blur') alvo.dispatchEvent(new Event('blur'));
            else tecla('keyup', 'ArrowDown');
            controles.ler();                     // a pausa lê as teclas, mas o cervo não anda
            quadros(1);
            igual(cervo.abaixado, false, `${soltar}:`);
            tecla('keydown', 'ArrowDown', { repeat: soltar === 'blur' });
            controles.ler();                     // a captura e o "jogar de novo"
            const novo = criarCervo();
            avancar(novo, reta, controles.ler(), QUADRO);
            igual([novo.abaixado, novo.noAr], [true, false], `partida seguinte, depois de ${soltar}:`);
        }
    });
}
