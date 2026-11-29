// Relógio simulado para os testes (Consolidação Técnica, C2). Uso: RAC_RELOGIO=2026-12-31T23:59:30Z node --import ./scripts/relogio_falso.mjs --test tests/x.test.mjs
// Faz Date.now() e new Date() (sem argumento) partirem do instante dado e seguirem andando; datas explícitas não mudam. Só vale no processo do Node (o navegador dos testes de tela tem o relógio dele).
const alvo = process.env.RAC_RELOGIO ? Date.parse(process.env.RAC_RELOGIO) : NaN;
if (!Number.isNaN(alvo)) {
  const Real = Date, deslocamento = alvo - Real.now();
  class DateSimulada extends Real {
    constructor(...a) { if (a.length === 0) super(Real.now() + deslocamento); else super(...a); }
    static now() { return Real.now() + deslocamento; }
  }
  globalThis.Date = DateSimulada;
}
