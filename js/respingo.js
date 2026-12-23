// A água que espirra quando a onça cai no laguinho e quando ela se sacode: gotas quadradas, como pontos de pixel art.

import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Vector3 } from '../bibliotecas/three/three.module.js';
import { SACUDIDA, TCHIBUM } from './abertura.js';
import { criarSorteio } from './texturas.js';

const GOTAS = { tchibum: 60, sacudida: 50 };
const GRAVIDADE = 13;                    // mais leve que a do pulo: a água demora a cair, e dá para ver
const CORES = [0xffffff, 0xcdf1ff, 0x8fd8ff];

const sortear = criarSorteio(77);
const gota = (nasce, rapidez, sobe, altura) => {
    const giro = sortear(0, Math.PI * 2);
    return { nasce, altura, sobe, x: Math.cos(giro) * rapidez, z: Math.sin(giro) * rapidez, tamanho: sortear(0.08, 0.2) };
};
const gotas = [
    ...Array.from({ length: GOTAS.tchibum }, () => gota(TCHIBUM + sortear(0, 0.12), sortear(0.6, 3), sortear(3, 7.5), 0.1)),
    ...Array.from({ length: GOTAS.sacudida }, () => gota(sortear(SACUDIDA[0], SACUDIDA[1] - 0.2), sortear(2, 4), sortear(0.5, 3), 0.9)),
];

// Onde a gota está, em metros, a partir do meio do laguinho; null antes de nascer e depois de cair.
export function lugarDaGota({ nasce, altura, sobe, x, z }, t) {
    const idade = t - nasce;
    const y = altura + sobe * idade - GRAVIDADE * idade * idade / 2;
    return idade < 0 || y < 0 ? null : [x * idade, y, z * idade];
}

export function criarRespingo() {
    const malha = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial(), gotas.length);
    malha.frustumCulled = false;         // a caixa dela é a das gotas paradas
    gotas.forEach((_, i) => malha.setColorAt(i, new Color(CORES[i % CORES.length])));
    const [matriz, tamanho, lugar] = [new Matrix4(), new Vector3(), new Vector3()];
    return {
        malha,
        // camera: as gotas ficam sempre de frente para ela.
        atualizar(t, camera) {
            gotas.forEach((gota, i) => {
                const onde = lugarDaGota(gota, t);
                lugar.set(...onde ?? [0, 0, 0]);
                malha.setMatrixAt(i, matriz.compose(lugar, camera.quaternion, tamanho.setScalar(onde ? gota.tamanho : 0)));
            });
            malha.instanceMatrix.needsUpdate = true;
        },
    };
}
