// Testes de exemplo: troque pelos de verdade, um arquivo por assunto.
// Arquivo novo entra na lista ARQUIVOS do testes.html.
// Para testar um módulo do projeto: import { algo } from '../js/algo.js';

export default function registrar({ teste, igual }) {
    teste('o esqueleto de testes roda', () => igual(1 + 1, 2));
}
