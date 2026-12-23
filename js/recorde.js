// Melhor tempo, salvo no navegador. Sem armazenamento (bloqueado ou cheio), vale só até fechar a página.

// Segundos inteiros, como o placar mostra. O número no fim muda quando a dificuldade muda e o recorde recomeça do zero.
export const CHAVE = 'fuga-na-mata:recorde-5';

// Segundos. A velocidade cresce sem parar, e ninguém chega perto de 10 minutos: mais que isso foi adulterado.
export const RECORDE_MAXIMO = 600;

export function criarRecorde(abrirGaveta = () => window.localStorage) {
    function lerSalvo() {
        try {
            const salvo = Number(abrirGaveta().getItem(CHAVE));
            return Number.isInteger(salvo) && salvo > 0 && salvo <= RECORDE_MAXIMO ? salvo : 0;
        } catch {
            return 0;
        }
    }

    const recorde = { melhor: lerSalvo(), novo: false, registrar };

    function registrar(tempo) {
        const segundos = Math.min(RECORDE_MAXIMO, Math.floor(tempo));
        recorde.melhor = Math.max(recorde.melhor, lerSalvo());       // outra aba pode ter salvado um maior
        recorde.novo = segundos > recorde.melhor;
        if (!recorde.novo) return;
        recorde.melhor = segundos;
        try {
            abrirGaveta().setItem(CHAVE, String(segundos));
        } catch {
            // Sem onde salvar, o recorde continua valendo nesta página.
        }
    }

    return recorde;
}
