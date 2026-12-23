// Dia e noite: as cores do céu, da névoa e da luz em cada segundo da corrida. Só contas, sem desenho.

export const VOLTA = 90;                 // segundos de um dia inteiro

// Cores da tela (sRGB), de 0 a 1.
const rgb = cor => [cor >> 16, cor >> 8 & 255, cor & 255].map(parte => parte / 255);

// ceu: do alto para o horizonte. nuvem: a sombra e o lado claro. sol e ambiente: a cor e a força da luz; ambiente vem
// de cima e do chão. mata e destaque: por quanto se multiplica a cor das figuras planas, que não recebem a luz da cena;
// destaque é a dos bichos e dos obstáculos, que escurecem menos, para serem vistos a tempo. noite: o quanto a lua e as
// estrelas aparecem.
const DIA = {
    ceu: [0x1767c9, 0x3f9ae6, 0x8fd0f4, 0xd8f0f4].map(rgb), nuvem: [0x9cc3e6, 0xffffff].map(rgb), nevoa: rgb(0xb5dce4),
    sol: rgb(0xffe2ae), forcaDoSol: 4.2, ambiente: [0xd6ecff, 0x7d8f52].map(rgb), forcaDoAmbiente: 2.1,
    mata: [1, 1, 1], destaque: [1, 1, 1], noite: 0,
};
const ENTARDECER = {
    ceu: [0x3d4a9c, 0xa8629f, 0xf58a62, 0xffc777].map(rgb), nuvem: [0xa85f8c, 0xffc194].map(rgb), nevoa: rgb(0xf0a978),
    sol: rgb(0xff9c50), forcaDoSol: 3.6, ambiente: [0xffc3b0, 0x8a6a58].map(rgb), forcaDoAmbiente: 1.7,
    mata: [0.98, 0.68, 0.58], destaque: [1.05, 0.88, 0.8], noite: 0,
};
const NOITE = {
    ceu: [0x0b1340, 0x182a68, 0x2b4a8e, 0x4468a6].map(rgb), nuvem: [0x24386f, 0x5674ad].map(rgb), nevoa: rgb(0x34548c),
    sol: rgb(0xa9c4ff), forcaDoSol: 1.3, ambiente: [0x7f9fe8, 0x35507a].map(rgb), forcaDoAmbiente: 1.15,
    mata: [0.2, 0.28, 0.46], destaque: [0.68, 0.74, 0.92], noite: 1,
};
const AMANHECER = {
    ceu: [0x4a78c8, 0x93a4dc, 0xf7b7b4, 0xffe2b0].map(rgb), nuvem: [0xb490c0, 0xffdcd0].map(rgb), nevoa: rgb(0xf0c4b4),
    sol: rgb(0xffc48a), forcaDoSol: 3.4, ambiente: [0xffd9dc, 0x7d7c60].map(rgb), forcaDoAmbiente: 1.8,
    mata: [0.9, 0.76, 0.76], destaque: [1.02, 0.92, 0.9], noite: 0,
};

// Em que segundo da volta cada céu está inteiro; entre um e outro, a virada é suave.
const MOMENTOS = [[0, DIA], [25, DIA], [36, ENTARDECER], [46, NOITE], [70, NOITE], [80, AMANHECER], [VOLTA, DIA]];

const misturar = (a, b, quanto) => Array.isArray(a) ? a.map((parte, i) => misturar(parte, b[i], quanto)) : a + (b - a) * quanto;

// tempo: segundos de corrida. Toda partida começa de dia.
export function ceuAos(tempo) {
    const agora = tempo % VOLTA;
    const proximo = MOMENTOS.findIndex(([quando]) => quando > agora);
    const [[de, antes], [ate, depois]] = [MOMENTOS[proximo - 1], MOMENTOS[proximo]];
    if (antes === depois) return antes;
    const andado = (agora - de) / (ate - de);
    const quanto = andado * andado * (3 - 2 * andado);
    return Object.fromEntries(Object.keys(antes).map(nome => [nome, misturar(antes[nome], depois[nome], quanto)]));
}
