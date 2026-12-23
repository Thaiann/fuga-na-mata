// Os desenhos do placar, em SVG: os algarismos do tempo, no traço do título, e os corações e as carinhas, em pixel art.

// Cada algarismo é um traço dentro de 44 x 80; o mesmo traço, mais grosso e escuro por baixo, vira o contorno.
const TRACOS = {
    0: 'M22 0C4 0 0 20 0 40S4 80 22 80 44 60 44 40 40 0 22 0Z',
    1: 'M8 16 26 2V80',
    2: 'M2 18Q6 0 24 0 44 2 42 22 40 38 2 80H44',
    3: 'M2 10Q10 0 22 0 42 2 40 20 38 36 18 37 44 38 44 58 42 80 20 80 6 80 0 68',
    4: 'M32 80V2L0 54H46',
    5: 'M40 0H8L4 36Q14 28 26 30 44 34 44 54 42 80 20 80 6 80 0 68',
    6: 'M36 2Q4 10 0 52 0 80 22 80 44 80 44 56 42 34 22 34 4 36 0 54',
    7: 'M0 0H44L16 80',
    8: 'M22 38Q2 36 4 18 6 0 22 0 38 0 40 18 42 36 22 38 0 40 0 60 2 80 22 80 42 80 44 60 44 40 22 38Z',
    9: 'M8 78Q40 70 44 28 44 0 22 0 0 0 0 24 2 46 22 46 40 44 44 26',
    ':': 'M0 24h.01M0 60h.01',
};
const PASSO = 68;
const PASSO_DOS_PONTOS = 26;
const MARGEM = 20;

export function desenharTempo(relogio) {
    let x = MARGEM;
    let letras = '';
    for (const letra of relogio) {
        letras += `<path transform="translate(${x} ${MARGEM})" d="${TRACOS[letra]}"/>`;
        x += letra === ':' ? PASSO_DOS_PONTOS : PASSO;
    }
    const largura = x - PASSO + 44 + MARGEM;
    // O degradê fica neste SVG: os do título somem junto com a tela inicial.
    return `<svg viewBox="0 0 ${largura} 126" aria-hidden="true">
        <defs><linearGradient id="ouro" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="80"><stop offset="0" stop-color="#ffe25e"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient></defs>
        <g class="fundo" transform="translate(0 6)">${letras}</g><g class="fundo">${letras}</g><g class="cor">${letras}</g></svg>`;
}

const CORES = {
    k: '#2a1408', r: '#f5364f', R: '#b3173a', w: '#fff6dc', v: '#5a3216',
    m: '#c8702c', c: '#f6dcae', a: '#f0cf98', p: '#f2a48c', y: '#ffb52e', n: '#d9566b',
};

const CORACAO = [
    '..kkk.kkk..',
    '.krrrkrrrk.',
    'krwwrrrrrrk',
    'krwrrrrrrRk',
    'krrrrrrrrRk',
    '.krrrrrrRk.',
    '..krrrrRk..',
    '...krrRk...',
    '....kRk....',
    '.....k.....',
];
// Em que coluna o coração racha, em cada linha.
const RACHADURA = [5, 6, 5, 4, 5, 6, 5, 6, 5, 6];

const CARAS = {
    cervo: [
        'a..a.....a..a',
        '.a.a.....a.a.',
        '..aa.....aa..',
        '...akkkkka...',
        'kkk.kmmmk.kkk',
        'kmpkmmmmmkpmk',
        '.kkmmmmmmmkk.',
        '..kmkmmmkmk..',
        '..kmmmmmmmk..',
        '...kmcccmk...',
        '...kckkkck...',
        '....kkkkk....',
    ],
    onca: [
        '.kk.......kk.',
        'kyyk.....kyyk',
        'kypykkkkkypyk',
        '.kyyykykyyyk.',
        '.kykyyyyykyk.',
        'kyyyyyyyyyyyk',
        'kyykwyyywkyyk',
        'kkyyyyyyyyykk',
        'kyywwwnwwwyyk',
        '.kywwnnnwwyk.',
        '..kwwwkwwwk..',
        '...kkkkkkk...',
    ],
};

// Um caminho por cor, com um quadradinho por ponto.
function pintar(linhas) {
    const porCor = {};
    linhas.forEach((linha, y) => [...linha].forEach((cor, x) => {
        if (cor !== '.') porCor[cor] = `${porCor[cor] ?? ''}M${x} ${y}h1v1h-1z`;
    }));
    return Object.entries(porCor).map(([cor, d]) => `<path fill="${CORES[cor]}" d="${d}"/>`).join('');
}

function pintarCoracao() {
    const vazio = CORACAO.map(linha => linha.replace(/[rRw]/g, 'v'));
    const esquerda = CORACAO.map((linha, y) => linha.slice(0, RACHADURA[y]));
    const direita = CORACAO.map((linha, y) => '.'.repeat(RACHADURA[y]) + linha.slice(RACHADURA[y]));
    return `${pintar(vazio)}<g class="metade">${pintar(esquerda)}</g><g class="metade">${pintar(direita)}</g>`;
}

// Preenche cada <svg data-desenho="coracao | cervo | onca"> da página.
export function preencherDesenhos(raiz) {
    for (const svg of raiz.querySelectorAll('[data-desenho]')) {
        const nome = svg.dataset.desenho;
        const linhas = CARAS[nome] ?? CORACAO;
        svg.setAttribute('viewBox', `0 0 ${linhas[0].length} ${linhas.length}`);
        svg.innerHTML = nome === 'coracao' ? pintarCoracao() : pintar(linhas);
    }
}
