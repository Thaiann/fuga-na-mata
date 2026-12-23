// Teste de que a cena 3D abre e desenha. A aparência é conferida na prova visual.

import { abrirAngulo, alcanceDoChao, criarCena, larguraDoChao } from '../js/cena.js';
import { criarObstaculos } from '../js/obstaculos.js';
import { criarPartida } from '../js/partida.js';
import { criarPista } from '../js/pista.js';
import { distanciaAos, visaoEm } from '../js/ritmo.js';

export default function registrar({ teste, igual }) {
    teste('cena: desenha três corridas longas, com obstáculos, sem acumular nada de uma para a outra', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            for (const semente of [1, 2, 3]) {
                const [pista, obstaculos] = [criarPista(semente), criarObstaculos(semente)];
                const partida = criarPartida(pista, obstaculos);
                const { cervo } = partida;
                cena.comecar(pista, obstaculos);
                for (let i = 0; i < 60; i++) {
                    partida.avancar({ direcao: 0, pular: i === 10 }, 1 / 60);
                    Object.assign(partida, { distancia: 10, capturado: false });      // com a onça na tela
                    cervo.s += 30;
                    cervo.tonto = i % 2;
                    cena.desenhar(partida, 1 / 60);
                }
                const { memory, render } = cena.renderizador.info;
                igual(render.triangles > 1000, true, 'triângulos:');
                igual(memory.geometries < 90, true, `${memory.geometries} geometrias:`);
                igual(render.calls < 145, true, `${render.calls} desenhos por quadro:`);
            }
        } finally {
            cena.renderizador.dispose();
        }
    });

    teste('cena: a onça já está pronta na placa quando aparece pela primeira vez', () => {
        const cena = criarCena(document.createElement('canvas'));
        try {
            cena.ajustarTamanho();
            const [pista, obstaculos] = [criarPista(1), criarObstaculos(1)];
            const partida = criarPartida(pista, obstaculos);
            const { programs, memory } = cena.renderizador.info;
            const contar = () => [programs.length, memory.geometries, memory.textures];
            cena.comecar(pista, obstaculos);
            cena.desenhar(partida, 0);
            const antes = contar();
            const desenhos = () => cena.renderizador.info.render.calls;
            cena.desenhar(partida, 1 / 60);
            const semOnca = desenhos();
            partida.distancia = 10;
            for (let i = 0; i < 60; i++) cena.desenhar(partida, 1 / 60);
            igual(desenhos() > semOnca, true, 'a onça apareceu:');
            igual(contar(), antes, 'programas, geometrias e texturas:');
        } finally {
            cena.renderizador.dispose();
        }
    });

    teste('cena: o ângulo da câmera abre igual em monitores de 60 e de 144 quadros por segundo', () => {
        const [a60, a144] = [60, 144].map(quadros => {
            let abertura = 0;
            for (let i = 0; i < quadros / 2; i++) abertura = abrirAngulo(abertura, 80, 1 / quadros);
            return abertura;
        });
        igual(a60 > 3 && a60 < 7.2, true, `${a60} graus em meio segundo:`);
        igual(Math.abs(a60 - a144) < 0.001, true, `${a60} e ${a144}:`);
    });

    teste('cena: até em tela 21:9, o chão vai além da névoa em todo canto da vista', () => {
        const MEIA_VISTA = 54;           // graus para cada lado, com o ângulo todo aberto
        const faltas = [];
        for (let semente = 1; semente <= 12; semente++) {
            const pista = criarPista(semente);
            for (let segundos = 0; segundos <= 300; segundos += 2) {
                const s = distanciaAos(segundos);
                const { frente, atras } = alcanceDoChao(visaoEm(s));
                const [olho, alvo] = [pista.ponto(Math.max(0, s - 11)), pista.ponto(s + 12)];
                const rumo = Math.atan2(alvo.x - olho.x, olho.z - alvo.z);
                const [fim, comeco] = [pista.ponto(s + frente), pista.ponto(Math.max(0, s - atras))];
                for (let graus = -MEIA_VISTA; graus <= MEIA_VISTA; graus += 6) {
                    const longe = visaoEm(s) / Math.cos(graus * Math.PI / 180);      // onde a névoa fecha
                    const [x, z] = [Math.sin(rumo + graus * Math.PI / 180) * longe, olho.z - Math.cos(rumo + graus * Math.PI / 180) * longe];
                    const largura = larguraDoChao(Math.max(0, s - atras));
                    if (z < fim.z + 12 || z > comeco.z - 12 || Math.abs(x) > largura) faltas.push([semente, segundos, graus]);
                }
            }
        }
        igual(faltas.length, 0, `${JSON.stringify(faltas[0])}:`);
    });
}
