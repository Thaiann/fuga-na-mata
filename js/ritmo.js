// Ritmo da partida: quanto a corrida acelera e aperta com a distância. Só números, sem desenho.
//
// A velocidade cresce em linha reta com a distância; no tempo, isso dá um crescimento
// exponencial, que nunca estabiliza (~73 m/s em 1 minuto, ~94 em 1min30, ~121 em 2, ~201 em 3).

export const INICIO = 20;                // o cervo larga um pouco à frente do começo da pista
export const VELOCIDADE_INICIAL = 44;    // m/s

const CRESCIMENTO = Math.log(94 / 44) / 90;      // por segundo: de 44 a 94 m/s em 1min30
const DISTANCIA_APERTO = 3600;
const VISAO_MINIMA = 150;                // metros
const SEGUNDOS_VISIVEIS = 1.1;           // sem isso, perto dos 3 minutos não daria tempo de desviar
const VELOCIDADE_DE_REFERENCIA = 95;

// Velocidade que o cervo busca na trilha: quanto mais longe chegou, mais rápido corre.
export const velocidadeDaTrilha = s => VELOCIDADE_INICIAL + CRESCIMENTO * Math.max(0, s - INICIO);

// Onde o cervo está depois de correr esse tempo sem bater.
export const distanciaAos = segundos =>
    INICIO + VELOCIDADE_INICIAL * (Math.exp(CRESCIMENTO * segundos) - 1) / CRESCIMENTO;

// Quanto a pista já apertou: 0 no começo, tende a 1.
export const apertoEm = s => 1 - Math.exp(-Math.max(0, s) / DISTANCIA_APERTO);

// Até onde se enxerga, em metros: a névoa se afasta quando a velocidade pede.
export const visaoEm = s => Math.max(VISAO_MINIMA, velocidadeDaTrilha(s) * SEGUNDOS_VISIVEIS);

// Acima da velocidade de referência, curvas e morros esticam junto com ela: continuam durando
// o mesmo tempo. Sem isso, passariam rápido demais para a curva puxar o cervo.
export const escalaDaPista = s => Math.max(1, velocidadeDaTrilha(s) / VELOCIDADE_DE_REFERENCIA);

// Passadas do cervo por segundo: seguindo a velocidade sem teto, as pernas virariam um borrão. O desenho e o som do galope as usam.
const PASSADAS = { minimo: 1.4, maximo: 3.1, porVelocidade: 0.035 };
export const passadasPorSegundo = velocidade => Math.min(PASSADAS.maximo, PASSADAS.minimo + velocidade * PASSADAS.porVelocidade);
