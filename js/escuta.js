// O que aconteceu no jogo neste quadro e merece um som. Só lógica: quem toca é o js/som.js.

import { BOTE, DISPARADA, REBOLADO_DO_BOTE, SACUDIDA, TCHIBUM } from './abertura.js';
import { DISTANCIA_VISIVEL } from './perseguicao.js';
import { passadasPorSegundo } from './ritmo.js';

const CASCOS = [0, 0.17, 0.36];          // partes da passada em que um casco bate no chão: o "pa-ta-tum" do galope
const AVISO_DA_CORUJA = 1.3;             // segundos antes de ela chegar: já dá para vê-la
const ESPERA_DO_ROSNADO = 0.8;           // segundos depois de a onça aparecer: a batida soa primeiro
const ENTRE_ROSNADOS = [1.5, 3.2];       // com a onça colada e com ela no limite da vista
const CORRENDO = 3;                      // m/s: mais devagar que isso, não há galope

// O susto, em segundos desde o "Jogar".
const DO_SUSTO = [
    [REBOLADO_DO_BOTE, 'folhas'], [BOTE[0], 'bote'], [DISPARADA, 'disparada'], [TCHIBUM, 'tchibum'], [SACUDIDA[0], 'sacudida'],
];

export function criarEscuta() {
    let antes = null;                    // o que valia no quadro anterior
    let passada = 0;                     // voltas inteiras das pernas; como na cena, segue de uma partida para a outra
    let coruja = -1;                     // a última que piou
    let rosnado = 0;                     // segundos até o próximo

    // fluxo: js/fluxo.js. susto: segundos da abertura, ou null fora dela. calmo: menos movimento no sistema.
    // meta: o recorde a bater, ou 0. Devolve uma lista de [nome, detalhes].
    return function escutar({ partida, obstaculos, fluxo, susto, calmo = false, meta = 0, recordeNovo = false }, dt) {
        const { cervo } = partida;
        const agora = {
            partida, tela: fluxo.tela, numero: fluxo.numero, susto,
            noAr: cervo.noAr, subindo: cervo.velocidadeVertical, abaixado: cervo.abaixado,
            batidas: partida.batidas, capturado: partida.capturado,
            bateuMeta: meta > 0 && Math.floor(partida.tempo) > meta,
        };
        const [de, sons] = [antes, []];
        antes = agora;
        if (!de) return sons;

        dasTelas(de, agora, sons);
        const nova = de.partida !== partida;
        if (nova) {
            [coruja, rosnado] = [-1, 0];
            sons.unshift(['novaPartida']);
            return sons;
        }
        if (susto !== null) doSusto(de.susto ?? 0, susto, calmo, sons);

        // A velocidade para cima só aumenta num pulo novo: assim conta também o que emenda em outro no mesmo quadro.
        const pulou = agora.noAr && (!de.noAr || agora.subindo > de.subindo);
        if (de.noAr && (!agora.noAr || pulou)) sons.push(['pouso', { mato: cervo.foraDaTrilha }]);
        if (pulou) sons.push(['pulo']);
        if (agora.abaixado && !de.abaixado) sons.push([agora.noAr ? 'mergulho' : 'agachada']);
        if (agora.batidas > de.batidas) sons.push(['batida', { tipo: partida.batido.tipo, ultima: agora.capturado }]);
        if (agora.capturado && !de.capturado) sons.push(['captura', { recorde: recordeNovo }]);
        if (agora.bateuMeta && !de.bateuMeta && !agora.capturado) sons.push(['recorde']);
        if (agora.tela === 'corrida' && !agora.capturado && dt > 0) {
            galope(cervo, dt, sons);
            piarCoruja(cervo, obstaculos, sons);
            rosnar(partida, dt, sons);
        }
        return sons;
    };

    function dasTelas(de, agora, sons) {
        if (agora.numero && agora.numero !== de.numero) sons.push(['numero', { numero: agora.numero }]);
        if (de.tela === agora.tela) return;
        if (de.tela === 'contagem' && agora.tela === 'corrida') sons.push(['valendo']);
        else if (agora.tela !== 'captura' && !(de.tela === 'susto' && agora.tela === 'corrida')) sons.push(['botao']);
    }

    function doSusto(de, ate, calmo, sons) {
        for (const [quando, nome] of DO_SUSTO) {
            if (de >= quando || ate < quando) continue;
            // Com menos movimento, a câmera corta para a corrida na disparada: o resto não aparece.
            if (!calmo || quando <= DISPARADA) sons.push([nome]);
        }
    }

    function galope(cervo, dt, sons) {
        const de = passada;
        passada += dt * passadasPorSegundo(cervo.velocidade) * Math.min(1, cervo.velocidade / 12);
        if (cervo.noAr || cervo.velocidade < CORRENDO) return;
        CASCOS.forEach((parte, casco) => {
            if (Math.floor(passada - parte) > Math.floor(de - parte)) {
                sons.push(['casco', { casco, mato: cervo.foraDaTrilha, velocidade: cervo.velocidade }]);
            }
        });
    }

    function piarCoruja(cervo, obstaculos, sons) {
        const perto = obstaculos.entre(cervo.s, cervo.s + cervo.velocidade * AVISO_DA_CORUJA)
            .find(({ id, tipo }) => tipo === 'coruja' && id > coruja);
        if (!perto) return;
        coruja = perto.id;
        sons.push(['coruja']);
    }

    function rosnar({ distancia }, dt, sons) {
        if (distancia > DISTANCIA_VISIVEL) {
            rosnado = ESPERA_DO_ROSNADO;
            return;
        }
        rosnado -= dt;
        if (rosnado > 0) return;
        const perto = 1 - distancia / DISTANCIA_VISIVEL;
        rosnado = ENTRE_ROSNADOS[1] + (ENTRE_ROSNADOS[0] - ENTRE_ROSNADOS[1]) * perto;
        sons.push(['rosnado', { perto }]);
    }
}
