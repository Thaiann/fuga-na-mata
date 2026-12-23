// Testes das telas: o que leva de uma a outra, a contagem da volta da pausa e os botões na página de verdade.

import { DISPARADA } from '../js/abertura.js';
import { CONTAGEM, criarFluxo, TEMPO_DO_NUMERO } from '../js/fluxo.js';
import { criarTelas } from '../js/telas.js';

function montar() {
    let partidas = 0;
    const fluxo = criarFluxo(() => partidas++);
    const enter = () => fluxo.comandar({ recomecar: true });
    const p = () => fluxo.comandar({ pausar: true });
    return { fluxo, enter, p, partidas: () => partidas };
}
const assistir = fluxo => { for (let i = 0; i < 300 && fluxo.tela === 'susto'; i++) fluxo.avancar(1 / 60); };
const contar = fluxo => { for (let i = 0; i < 300 && fluxo.tela === 'contagem'; i++) fluxo.avancar(1 / 60); };

export default function registrar({ teste, igual }) {
    teste('fluxo: só pelo teclado, do início à captura e de volta à corrida', () => {
        const { fluxo, enter, p, partidas } = montar();
        const passos = [fluxo.tela];
        const anotar = () => passos.push(fluxo.tela);
        p(); anotar();                               // P não faz nada na tela inicial
        enter(); anotar();
        assistir(fluxo); anotar();
        enter(); anotar();                           // nem Enter na corrida
        p(); anotar();
        p(); anotar();
        contar(fluxo); anotar();
        p(); enter(); anotar();
        contar(fluxo);
        fluxo.capturar(); anotar();
        p(); anotar();                               // depois da captura não há o que pausar
        igual(partidas(), 0, 'até aqui, a mesma partida:');
        enter(); anotar();
        igual(passos, ['inicio', 'inicio', 'susto', 'corrida', 'corrida', 'pausa', 'contagem', 'corrida', 'contagem', 'captura', 'captura', 'corrida']);
        igual(partidas(), 1);
    });

    teste('fluxo: a contagem mostra 3, 2, 1, e um quadro longo não a engole', () => {
        const { fluxo } = montar();
        fluxo.jogar();
        assistir(fluxo);
        fluxo.pausar();
        fluxo.continuar();
        const numeros = [fluxo.numero];
        let tempo = 0;
        while (fluxo.tela === 'contagem' && tempo < 10) {
            fluxo.avancar(1 / 60);
            tempo += 1 / 60;
            if (fluxo.numero !== numeros.at(-1)) numeros.push(fluxo.numero);
        }
        igual(numeros, [3, 2, 1, 0]);
        igual(Math.abs(tempo - CONTAGEM * TEMPO_DO_NUMERO) < 0.05, true, `${tempo} s:`);
        fluxo.pausar();
        fluxo.continuar();
        for (const dt of [5, NaN, 0, -1]) fluxo.avancar(dt);
        igual([fluxo.tela, fluxo.numero], ['contagem', 3]);
    });

    teste('fluxo: pausar durante a contagem volta para a pausa, e a contagem recomeça inteira', () => {
        const { fluxo } = montar();
        fluxo.jogar();
        assistir(fluxo);
        fluxo.pausar();
        fluxo.continuar();
        for (let i = 0; i < 60; i++) fluxo.avancar(1 / 60);
        fluxo.pausar();
        igual([fluxo.tela, fluxo.numero], ['pausa', 0]);
        fluxo.continuar();
        igual(fluxo.numero, 3);
    });

    teste('fluxo: o susto dura até a disparada, e só depois dele a corrida ainda está na cena', () => {
        const { fluxo, partidas } = montar();
        fluxo.jogar();
        let tempo = 0;
        while (fluxo.tela === 'susto' && tempo < 10) {
            fluxo.avancar(1 / 60);
            tempo += 1 / 60;
        }
        igual([fluxo.tela, fluxo.emCena, partidas()], ['corrida', true, 0]);
        igual(Math.abs(tempo - DISPARADA) < 0.05, true, `${tempo} s:`);
        fluxo.pausar();
        fluxo.continuar();
        contar(fluxo);
        igual([fluxo.tela, fluxo.emCena], ['corrida', true], 'pausar no giro da câmera não o corta:');
        fluxo.capturar();
        fluxo.recomecar();
        igual([fluxo.tela, fluxo.emCena], ['corrida', false], 'jogar de novo, sem a cena:');
    });

    teste('fluxo: tecla, clique ou toque pula o susto, menos o clique duplo no Jogar', () => {
        for (const comando of [{ direcao: -1 }, { direcao: 1 }, { pular: true }, { abaixou: true }, { recomecar: true }, null]) {
            const { fluxo, partidas } = montar();
            const pular = () => comando ? fluxo.comandar(comando) : fluxo.pularCena();
            pular();
            if (!comando?.recomecar) igual(fluxo.tela, 'inicio', 'na tela inicial, não vale:');
            fluxo.jogar();
            pular();
            igual(fluxo.tela, 'susto', 'logo depois do clique:');
            for (let i = 0; i < 30; i++) fluxo.avancar(1 / 60);
            fluxo.comandar({ direcao: 0, pular: false, recomecar: false, pausar: false });
            igual(fluxo.tela, 'susto', 'sem tecla:');
            pular();
            igual([fluxo.tela, fluxo.emCena, partidas()], ['corrida', false, 0]);
        }
    });

    teste('fluxo: a seta que já vinha apertada no clique não pula o susto; soltar e apertar de novo, sim', () => {
        const { fluxo } = montar();
        fluxo.comandar({ direcao: 1, abaixar: true, abaixou: true });
        fluxo.jogar();
        for (let i = 0; i < 40; i++) {
            fluxo.comandar({ direcao: 1, abaixar: true });
            fluxo.avancar(1 / 60);
        }
        igual(fluxo.tela, 'susto');
        fluxo.comandar({ direcao: 0 });
        fluxo.comandar({ direcao: 1 });
        igual(fluxo.tela, 'corrida');
    });

    teste('fluxo: pausar no susto volta direto para a corrida, com a contagem', () => {
        const { fluxo, p, partidas } = montar();
        fluxo.jogar();
        p();
        igual([fluxo.tela, fluxo.emCena], ['pausa', false]);
        p();
        igual(fluxo.tela, 'contagem');
        contar(fluxo);
        igual([fluxo.tela, fluxo.emCena, partidas()], ['corrida', false, 0]);
    });

    teste('fluxo: recomeçar da pausa faz outra partida, sem contagem', () => {
        const { fluxo, partidas } = montar();
        fluxo.recomecar();
        igual([fluxo.tela, partidas()], ['inicio', 0], 'na tela inicial, não vale:');
        fluxo.jogar();
        assistir(fluxo);
        fluxo.pausar();
        fluxo.recomecar();
        igual([fluxo.tela, partidas()], ['corrida', 1]);
    });

    teste('fluxo: a tela inicial volta da pausa e da captura com outra partida, e o susto toca inteiro de novo', () => {
        const { fluxo, partidas } = montar();
        fluxo.voltarAoInicio();
        fluxo.jogar();
        fluxo.voltarAoInicio();
        igual([fluxo.tela, partidas()], ['susto', 0], 'fora da pausa e da captura, não vale:');
        const idas = [
            () => { assistir(fluxo); fluxo.capturar(); },
            () => { assistir(fluxo); fluxo.pausar(); },
            () => { fluxo.avancar(0.1); fluxo.pausar(); },           // no meio do susto
        ];
        idas.forEach((ir, i) => {
            ir();
            fluxo.voltarAoInicio();
            igual([fluxo.tela, fluxo.susto, fluxo.emCena, partidas()], ['inicio', 0, true, i + 1]);
            fluxo.jogar();
            igual(fluxo.tela, 'susto');
        });
        let tempo = 0;
        for (; fluxo.tela === 'susto' && tempo < 10; tempo += 1 / 60) fluxo.avancar(1 / 60);
        igual(Math.abs(tempo - DISPARADA) < 0.05, true, `${tempo} s:`);
    });

    teste('telas: com outro dedo na tela, os botões valem ao soltar em cima deles, uma vez só', async () => {
        const pagina = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
        criarTelas(pagina, montar().fluxo);
        for (const id of ['jogar', 'continuar', 'recomecar', 'de-novo']) {
            const botao = pagina.querySelector(`#${id}`);
            let cliques = 0;
            botao.addEventListener('click', () => cliques++);
            const soltar = x => {                    // fora da tela, o botão mede 0 por 0, no canto
                const evento = Object.assign(new Event('touchend', { cancelable: true }), { changedTouches: [{ clientX: x, clientY: 0 }] });
                botao.dispatchEvent(evento);
                return evento.defaultPrevented;
            };
            igual([soltar(50), cliques, soltar(0), cliques], [false, 0, true, 1], id);
        }
    });

    teste('telas: cada botão do index.html leva à tela certa, e só ela aparece', async () => {
        const pagina = new DOMParser().parseFromString(await (await fetch('index.html')).text(), 'text/html');
        const { fluxo } = montar();
        const telas = criarTelas(pagina, fluxo);
        const visiveis = () => ['inicio', 'placar', 'pausar', 'pausa', 'contagem'].filter(id => !pagina.querySelector(`#${id}`).hidden);
        const clicar = id => {
            pagina.querySelector(`#${id}`).click();
            telas.atualizar(0);
        };
        telas.atualizar(83);
        igual(visiveis(), ['inicio']);
        igual(pagina.querySelector('#recorde-inicio').textContent, 'Recorde: 1:23');
        clicar('jogar');
        igual(visiveis(), [], 'no susto, só a cena:');
        assistir(fluxo);
        telas.atualizar(0);
        igual(visiveis(), ['placar', 'pausar']);
        clicar('pausar');
        igual(visiveis(), ['placar', 'pausa']);
        clicar('continuar');
        igual(visiveis(), ['placar', 'pausar', 'contagem']);
        igual(pagina.querySelector('#contagem').textContent, '3');
        const toque = new Event('touchstart', { cancelable: true });      // com outro dedo na tela, não vem clique
        pagina.querySelector('#pausar').dispatchEvent(toque);
        telas.atualizar(0);
        igual([visiveis(), toque.defaultPrevented], [['placar', 'pausa'], true]);
        clicar('recomecar');
        igual(visiveis(), ['placar', 'pausar']);
        for (const [cartao, abrir] of [['pausa', fluxo.pausar], ['captura', fluxo.capturar]]) {
            abrir();
            telas.atualizar(0);
            pagina.querySelector(`#${cartao} .voltar`).click();
            telas.atualizar(95);
            igual([visiveis(), pagina.querySelector('#recorde-inicio').textContent], [['inicio'], 'Recorde: 1:35'], `${cartao}:`);
            clicar('jogar');
            assistir(fluxo);
        }
    });
}
