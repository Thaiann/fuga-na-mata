// Testes das telas: o que leva de uma a outra, a contagem da volta da pausa e os botões na página de verdade.

import { CONTAGEM, criarFluxo, TEMPO_DO_NUMERO } from '../js/fluxo.js';
import { criarTelas } from '../js/telas.js';

function montar() {
    let partidas = 0;
    const fluxo = criarFluxo(() => partidas++);
    const enter = () => fluxo.comandar({ recomecar: true });
    const p = () => fluxo.comandar({ pausar: true });
    return { fluxo, enter, p, partidas: () => partidas };
}
const contar = fluxo => { for (let i = 0; i < 300 && fluxo.tela === 'contagem'; i++) fluxo.avancar(1 / 60); };

export default function registrar({ teste, igual }) {
    teste('fluxo: só pelo teclado, do início à captura e de volta à corrida', () => {
        const { fluxo, enter, p, partidas } = montar();
        const passos = [fluxo.tela];
        const anotar = () => passos.push(fluxo.tela);
        p(); anotar();                               // P não faz nada na tela inicial
        enter(); anotar();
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
        igual(passos, ['inicio', 'inicio', 'corrida', 'corrida', 'pausa', 'contagem', 'corrida', 'contagem', 'captura', 'captura', 'corrida']);
        igual(partidas(), 1);
    });

    teste('fluxo: a contagem mostra 3, 2, 1, e um quadro longo não a engole', () => {
        const { fluxo } = montar();
        fluxo.jogar();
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
        fluxo.pausar();
        fluxo.continuar();
        for (let i = 0; i < 60; i++) fluxo.avancar(1 / 60);
        fluxo.pausar();
        igual([fluxo.tela, fluxo.numero], ['pausa', 0]);
        fluxo.continuar();
        igual(fluxo.numero, 3);
    });

    teste('fluxo: recomeçar da pausa faz outra partida, sem contagem', () => {
        const { fluxo, partidas } = montar();
        fluxo.recomecar();
        igual([fluxo.tela, partidas()], ['inicio', 0], 'na tela inicial, não vale:');
        fluxo.jogar();
        fluxo.pausar();
        fluxo.recomecar();
        igual([fluxo.tela, partidas()], ['corrida', 1]);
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
        igual(visiveis(), ['placar', 'pausar']);
        clicar('pausar');
        igual(visiveis(), ['placar', 'pausa']);
        clicar('continuar');
        igual(visiveis(), ['placar', 'pausar', 'contagem']);
        igual(pagina.querySelector('#contagem').textContent, '3');
        clicar('pausar');
        clicar('recomecar');
        igual(visiveis(), ['placar', 'pausar']);
    });
}
