// Testes das regras da partida: batida, tontura, distância da onça e captura.

import {
    criarPartida, DISTANCIA_INICIAL, encosta, PERDA_NA_BATIDA, recuperacao, TEMPO_TONTO, VIDAS,
} from '../js/partida.js';
import { criarPlacar, formatarTempo } from '../js/placar.js';
import { distanciaAos, velocidadeDaTrilha } from '../js/ritmo.js';

const QUADRO = 1 / 60;
const reta = { ponto: () => ({ curva: 0 }) };
const NADA = { direcao: 0, pular: false };

const galho = (id, s) => ({ id, s, tipo: 'galho', lateral: 0, meiaLargura: 5, meioComprimento: 0.35, altura: 0.7 });
const comObstaculos = (...lista) => criarPartida(reta, { entre: (de, ate) => lista.filter(({ s }) => s >= de && s <= ate) });

function correr(partida, segundos, comandos = NADA, quadro = QUADRO) {
    for (let i = 0; i < Math.round(segundos / quadro); i++) partida.avancar(comandos, quadro);
    return partida;
}

export default function registrar({ teste, igual }) {
    teste('partida: a velocidade cresce a cada segundo, sem estabilizar, e a mesma parte a cada 30 s', () => {
        const partida = correr(comObstaculos(), 5);
        const velocidades = [];
        for (let segundo = 5; segundo < 300; segundo++) {
            const antes = partida.cervo.velocidade;
            correr(partida, 1);
            igual(partida.cervo.velocidade > antes * 1.008, true, `aos ${segundo} s:`);
            velocidades[segundo + 1] = partida.cervo.velocidade;
        }
        const perto = (segundo, esperada) => Math.abs(velocidades[segundo] / esperada - 1) < 0.03;
        igual([perto(60, 73), perto(90, 94), perto(120, 121), perto(180, 201)], [true, true, true, true],
            `${[60, 90, 120, 180].map(segundo => velocidades[segundo].toFixed(1))}:`);
    });

    teste('partida: a batida tira distância e metade da velocidade, e deixa tonto por um tempo', () => {
        const partida = comObstaculos(galho(1, 80));
        while (!partida.batidas) partida.avancar(NADA, QUADRO);
        const { cervo, distancia } = partida;
        igual([distancia, cervo.velocidade < velocidadeDaTrilha(80) * 0.6], [DISTANCIA_INICIAL - PERDA_NA_BATIDA, true]);
        correr(partida, TEMPO_TONTO - 0.1);
        igual([cervo.tonto > 0, partida.distancia], [true, distancia], 'ainda tonto:');
        correr(partida, 0.3);
        igual([cervo.tonto, partida.distancia > distancia, partida.batidas], [0, true, 1], 'depois:');
    });

    teste('partida: soltar a seta para baixo e apertá-la de novo na pausa, no ar, desce mais rápido; segurá-la, não', () => {
        const pousar = (...naPausa) => {
            const partida = correr(comObstaculos(), 2);
            partida.avancar({ ...NADA, abaixar: true, abaixou: true }, QUADRO);
            partida.avancar({ ...NADA, abaixar: true, pular: true }, QUADRO);
            correr(partida, 0.1, { ...NADA, abaixar: true });
            for (const comandos of naPausa) partida.esperar({ ...NADA, abaixou: false, ...comandos });
            const { abaixar } = naPausa.at(-1);
            let quadros = 0;
            for (; partida.cervo.noAr; quadros++) partida.avancar({ ...NADA, abaixar }, QUADRO);
            return quadros;
        };
        const [aperta, solta] = [{ abaixar: true }, { abaixar: false }];
        const segurando = pousar(aperta, aperta);
        const reapertando = pousar(aperta, solta, { abaixar: true, abaixou: true }, aperta);
        igual([pousar(aperta, solta), pousar(aperta, { abaixar: true, abaixou: true }, aperta)], [segurando, reapertando], 'só soltar, e o toque num quadro só:');
        igual(reapertando < segurando * 0.7, true, `${reapertando} e ${segurando} quadros:`);
    });

    teste('partida: da coruja só escapa quem está abaixado, no chão; em pé ou em qualquer ponto do pulo, bate', () => {
        const coruja = { id: 1, s: 80, tipo: 'coruja', lateral: 0, meiaLargura: 5, meioComprimento: 0.35, base: 1.3, altura: 3.2 };
        const passar = (comandar, lateral = 0) => {
            const partida = comObstaculos(coruja);
            Object.assign(partida.cervo, { velocidade: 44, lateral });
            while (partida.cervo.s < 85) partida.avancar({ ...NADA, ...comandar(80 - partida.cervo.s) }, QUADRO);
            return partida.batidas;
        };
        for (const lateral of [-5, 0, 5]) igual([passar(() => ({}), lateral), passar(() => ({ abaixar: true }), lateral)], [1, 0], `a ${lateral} m do centro:`);
        for (let antes = 1; antes < 34; antes++) {
            igual(passar(falta => ({ pular: Math.abs(falta - antes) < 0.4 })), 1, `pulo a ${antes} m:`);
        }
        igual(passar(falta => ({ pular: falta > 25 && falta < 26, abaixar: falta < 12 })), 0, 'pulou, abaixou no ar e pousou a tempo:');
        igual(passar(() => ({}), 6), 0, 'no mato, fora do alcance dela:');
    });

    teste('partida: tonto, não conta outra batida', () => {
        const partida = correr(comObstaculos(galho(1, 80), galho(2, 88)), 6);
        igual(partida.batidas, 1);
    });

    teste('partida: três batidas próximas capturam, e a partida para', () => {
        const partida = correr(comObstaculos(galho(1, 80), galho(2, 145), galho(3, 210)), 15);
        igual([partida.batidas, partida.distancia, partida.capturado], [3, 0, true]);
        const antes = JSON.stringify(partida);
        correr(partida, 1, { direcao: 1, pular: true });
        igual(JSON.stringify(partida), antes);
    });

    teste('partida: cada batida apaga um coração, nenhum volta, e a terceira captura mesmo com a onça longe', () => {
        const partida = comObstaculos(galho(1, 80), galho(2, 2000), galho(3, 5000));
        igual(partida.vidas, VIDAS);
        for (const [vidas, s] of [[2, 1990], [1, 4990]]) {
            while (partida.cervo.s < s) partida.avancar(NADA, QUADRO);
            igual([partida.vidas, partida.distancia, partida.capturado], [vidas, DISTANCIA_INICIAL, false], `em ${s} m:`);
        }
        correr(partida, 1);
        igual([partida.batidas, partida.vidas, partida.distancia, partida.capturado], [3, 0, 0, true]);
    });

    teste('partida: fora da trilha a onça chega em cerca de 8 s, sem tirar coração', () => {
        const partida = comObstaculos();
        while (!partida.capturado && partida.tempo < 60) partida.avancar({ direcao: 1, pular: false }, QUADRO);
        igual([partida.tempo > 7.5 && partida.tempo < 9, partida.vidas], [true, VIDAS], `${partida.tempo} s:`);
    });

    teste('partida: a recuperação de uma batida vai de ~10 s a ~40 s, e não passa da distância inicial', () => {
        igual([Math.round(PERDA_NA_BATIDA / recuperacao(0)), Math.round(PERDA_NA_BATIDA / recuperacao(900))], [10, 40]);
        igual(correr(comObstaculos(), 5).distancia, DISTANCIA_INICIAL);
    });

    teste('partida: pular passa o galho e o laguinho, mas não a moita', () => {
        const cervo = { s: 0, lateral: 0, altura: 1.8 };
        const moita = { s: 0, lateral: 0, meiaLargura: 1, meioComprimento: 1, altura: 2.4 };
        const laguinho = { ...moita, altura: 0 };
        igual([encosta(cervo, galho(1, 0)), encosta(cervo, laguinho), encosta(cervo, moita)], [false, false, true]);
        igual(encosta({ ...cervo, altura: 0 }, laguinho), true, 'laguinho no chão:');
    });

    teste('partida: nem aos 5 minutos um galho é atravessado, nem a 10 quadros por segundo', () => {
        for (const quadro of [1 / 144, QUADRO, 0.1]) {
            for (let i = 0; i < 40; i++) {
                const s = distanciaAos(300);
                const partida = comObstaculos(galho(1, s + 60 + i * 0.1));
                Object.assign(partida.cervo, { s, velocidade: velocidadeDaTrilha(s) });
                correr(partida, 3, NADA, quadro);
                igual(partida.batidas, 1, `quadro de ${quadro} s, posição ${i}:`);
            }
        }
    });

    teste('partida: o bicho espera, cruza junto com o cervo e bate em quem não pula', () => {
        const bicho = () => ({
            id: 1, s: 1000, tipo: 'bicho', lateral: -9, meiaLargura: 0.5, meioComprimento: 0.3, altura: 0.7,
            sentido: 1, velocidade: 6, gatilho: 1.5 * velocidadeDaTrilha(1000),
        });
        for (const pula of [false, true]) {
            const cruzando = bicho();
            const partida = comObstaculos(cruzando);
            const { cervo } = partida;
            Object.assign(cervo, { s: 900, velocidade: velocidadeDaTrilha(900) });
            while (cervo.s < 1000 - cruzando.gatilho - 1) partida.avancar(NADA, QUADRO);
            igual(cruzando.lateral, -9, 'antes de o cervo chegar perto:');
            while (cervo.s < 1000 && !partida.batidas) {
                partida.avancar({ direcao: 0, pular: pula && (1000 - cervo.s) / cervo.velocidade < 0.33 }, QUADRO);
            }
            igual(Math.abs(cruzando.lateral) < 0.8, true, `encontro em ${cruzando.lateral}:`);
            igual(partida.batidas, pula ? 0 : 1, pula ? 'pulando:' : 'sem pular:');
        }
    });

    teste('partida: tempo inválido não muda nada, e o pulo pedido nesse quadro não se perde', () => {
        const partida = correr(comObstaculos(), 1);
        const { tempo } = partida;
        for (const dt of [0, -1, NaN]) partida.avancar({ direcao: 0, pular: true }, dt);
        igual(partida.tempo, tempo);
        partida.avancar(NADA, QUADRO);
        igual(partida.cervo.noAr, true);
    });

    teste('placar: mostra tempo, corações, distância, perigo e captura, e some ao recomeçar', () => {
        igual([0, 9.99, 60, 754].map(formatarTempo), ['0:00', '0:09', '1:00', '12:34']);
        const raiz = document.createElement('div');
        raiz.innerHTML = `<p id="tempo"></p><div id="vidas"><i></i><i></i><i></i></div><p id="recorde" hidden></p><p id="metros"></p><div id="medidor"></div>
            <section id="captura" hidden><b id="tempo-final"></b><p id="recorde-final" hidden></p><button id="de-novo"></button></section>`;
        let cliques = 0;
        const placar = criarPlacar(raiz, () => cliques++);
        const ler = () => [
            raiz.querySelector('#metros').textContent, raiz.querySelector('#medidor').classList.contains('perigo'),
            raiz.querySelector('#captura').hidden, raiz.querySelector('#tempo-final').textContent,
        ];
        const recorde = { melhor: 0, novo: false };
        const [melhor, melhorFinal] = ['#recorde', '#recorde-final'].map(seletor => raiz.querySelector(seletor));
        placar.atualizar({ tempo: 5, distancia: 30, vidas: 3, capturado: false }, recorde);
        igual(raiz.querySelector('#tempo').getAttribute('aria-label'), 'Tempo: 0:05');
        const vidas = () => [raiz.querySelectorAll('#vidas .perdido').length, raiz.querySelector('#vidas').getAttribute('aria-label')];
        igual(vidas(), [0, 'Corações: 3 de 3']);
        const amarelo = () => raiz.querySelector('#medidor').classList.contains('alerta');
        igual(amarelo(), false, 'três corações:');
        igual(melhor.hidden, true, 'sem recorde:');
        igual(ler().slice(0, 3), ['30 m', false, true]);
        placar.atualizar({ tempo: 61, distancia: 12, vidas: 2, capturado: false }, recorde);
        igual(ler().slice(0, 3), ['12 m', true, true]);
        igual(vidas(), [1, 'Corações: 2 de 3']);
        placar.atualizar({ tempo: 61, distancia: 13, vidas: 2, capturado: false }, recorde);
        igual([amarelo(), ler()[1]], [true, false], 'dois corações e a onça a mais de uma batida:');
        placar.atualizar({ tempo: 61, distancia: 30, vidas: 1, capturado: false }, recorde);
        igual(ler().slice(0, 3), ['30 m', true, true], 'último coração:');
        igual(amarelo(), false, 'último coração, sem amarelo:');
        Object.assign(recorde, { melhor: 62, novo: true });
        placar.atualizar({ tempo: 62, distancia: 0, vidas: 0, capturado: true }, recorde);
        igual([melhor.textContent, melhorFinal.textContent, melhorFinal.hidden], ['Recorde 1:02', 'Novo recorde!', false]);
        igual(ler(), ['0 m', true, false, '1:02']);
        raiz.querySelector('#de-novo').click();
        recorde.novo = false;
        placar.atualizar({ tempo: 0, distancia: 30, vidas: 3, capturado: false }, recorde);
        igual([cliques, ...ler().slice(0, 3)], [1, '30 m', false, true]);
        igual(vidas()[0], 0, 'corações de volta:');
        placar.atualizar({ tempo: 9, distancia: 0, vidas: 2, capturado: true }, recorde);
        placar.atualizar({ tempo: 0, distancia: 30, vidas: 3, capturado: false }, recorde);
        igual([amarelo(), ler()[1]], [false, false], 'partida nova depois da captura com dois corações:');
        placar.atualizar({ tempo: 20, distancia: 0, vidas: 1, capturado: true }, recorde);
        igual(melhorFinal.textContent, 'Recorde: 1:02', 'sem bater o recorde:');
    });

    // O placar da página de verdade, e um jeito curto de atualizá-lo.
    async function placarDaPagina() {
        const pagina = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
        const placar = criarPlacar(pagina, () => {});
        const mostrar = (partida, recorde, vale) => placar.atualizar({ tempo: 0, distancia: 30, vidas: 3, capturado: false, ...partida }, recorde, vale);
        return { buscar: seletor => pagina.querySelector(seletor), mostrar };
    }

    teste('placar: passar do recorde destaca o tempo, continua na captura e some na partida seguinte', async () => {
        const { buscar, mostrar } = await placarDaPagina();
        const ver = () => [buscar('#tempo').classList.contains('recorde-batido'), buscar('#recorde').textContent];
        const recorde = { melhor: 60, novo: false };
        mostrar({ tempo: 60.9 }, recorde);
        igual(ver(), [false, 'Recorde 1:00'], 'empate:');
        mostrar({ tempo: 61 }, recorde);
        igual(ver(), [true, 'Novo recorde!'], 'passou:');
        Object.assign(recorde, { melhor: 65, novo: true });
        mostrar({ tempo: 65, capturado: true }, recorde);
        igual(ver(), [true, 'Novo recorde!'], 'captura:');
        recorde.novo = false;
        mostrar({}, recorde);
        igual(ver(), [false, 'Recorde 1:05'], 'partida nova:');
    });

    teste('placar: sem recorde salvo, com pista repetida ou com um maior salvo em outra aba, nada de novo recorde', async () => {
        const { buscar, mostrar } = await placarDaPagina();
        const ver = () => [buscar('#tempo').classList.contains('recorde-batido'), buscar('#recorde').textContent];
        mostrar({ tempo: 50 }, { melhor: 0, novo: false });
        igual([ver()[0], buscar('#recorde').hidden], [false, true], 'primeira partida:');
        mostrar({ tempo: 50, capturado: true }, { melhor: 50, novo: true });
        igual(ver(), [false, 'Recorde 0:50'], 'primeira captura:');
        mostrar({ tempo: 70 }, { melhor: 50, novo: false }, false);
        igual(ver(), [false, 'Recorde 0:50'], 'pista repetida:');
        mostrar({ tempo: 70 }, { melhor: 50, novo: false });
        mostrar({ tempo: 71, capturado: true }, { melhor: 90, novo: false });
        igual(ver(), [false, 'Recorde 1:30'], 'outra aba:');
    });

    teste('placar: a onça anda na trilha conforme a distância, e os desenhos estão todos lá', async () => {
        const { buscar, mostrar } = await placarDaPagina();
        const posicoes = [30, 15, 0].map(distancia => {
            mostrar({ distancia }, { melhor: 0, novo: false });
            return Number(buscar('#medidor').style.getPropertyValue('--distancia'));
        });
        igual(posicoes, [1, 0.5, 0]);
        for (const desenho of buscar('#placar').querySelectorAll('[data-desenho]')) igual(desenho.querySelectorAll('path').length > 2, true, desenho.dataset.desenho);
        for (const [tempo, letras] of [[83, 4], [754, 5]]) {
            mostrar({ tempo }, { melhor: 0, novo: false });
            igual(buscar('#tempo').querySelectorAll('.cor path').length, letras, `${tempo} s:`);
        }
        igual(buscar('#tempo').innerHTML.includes('undefined'), false);
    });
}
