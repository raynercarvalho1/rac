// Validação visual · Lote 9 da auditoria (20/12/2026): quadro "Metas da semana" da Saúde e os sinais novos (preço, quantidade, e-mail) na página Sinais,
// no app simulado com dados inventados. Mede rolagem lateral e texto cortado no iPhone 16 Pro Max (440 × 956), claro e escuro.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_lote9.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular } from "../tests/_app_simulado.mjs";
import { N, gerarDias, gerarAtivs } from "../tests/_saude_ambiente.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "lote9-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const d0 = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), dia = (n) => N.somaDiasISO(d0, n), agora = new Date().toISOString();
const dias = gerarDias(40, d0).map((d) => ({ ...d, atualizado: agora })), ativs = gerarAtivs(30, d0);
const compras = [];
for (const [p, q, v] of [["Leite integral 1 l", 6, 5], ["Café torrado e moído 500 g", 1, 20], ["Papel higiênico folha dupla 12 rolos", 1, 22]])
  [-90, -70, -50, -30].forEach((n, i) => compras.push({ id: p + i, nota_id: "n" + n, data: dia(n), mes: dia(n).slice(0, 7), mercado: "Mercado Exemplo", numero: "1" + i, categoria: "Mercearia", descricao: p, produto: p, quantidade: q, unidade: "un", valor_unitario: v, valor_total: q * v, desconto: 0 }));
compras.push({ id: "x1", nota_id: "nx", data: dia(-3), mes: dia(-3).slice(0, 7), mercado: "Mercado Exemplo", numero: "9", categoria: "Mercearia", descricao: "Leite", produto: "Leite integral 1 l", quantidade: 14, unidade: "un", valor_unitario: 6.2, valor_total: 86.8, desconto: 0 });
compras.push({ id: "x2", nota_id: "nx", data: dia(-3), mes: dia(-3).slice(0, 7), mercado: "Mercado Exemplo", numero: "9", categoria: "Mercearia", descricao: "Café", produto: "Café torrado e moído 500 g", quantidade: 1, unidade: "un", valor_unitario: 29.9, valor_total: 29.9, desconto: 0 });
const inbox_pastas = [{ id: "p1", conta_id: "c1", uso: "entrada", ativa: true }];
const inbox_mensagens_ref = [{ id: "m1", dono: "dono", conta_id: "c1", pasta_id: "p1", recebida_em: dia(-6) + "T13:00:00Z", assunto: "Proposta de orçamento da reforma do banheiro com prazo", remetente_nome: "Construtora Exemplo", remetente_endereco: "contato@exemplo.com", importante: true, sinalizada: false, respondida: false, lida: true }];
let falhas = 0;
for (const tema of ["light", "dark"]) {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: 440, altura: 956, hash: "#saude", tabelas: { garmin_dia: dias, garmin_ativ: ativs, garmin_series: [], garmin_rotas: [], saude_ia: [], compras, inbox_pastas, inbox_mensagens_ref, pessoal: [{ chave: "saudePrefs", valor: { passos: 9000 } }] }, contexto: { deviceScaleFactor: 2 } });
  try {
    const medir = (sel) => pag.evaluate((sel) => { const c = [...document.querySelectorAll(".rac-card")].find((x) => (x.querySelector(".rac-t-cartao") || {}).textContent === sel) || document.querySelector(sel);
      if (!c) return { achou: false };
      const cort = [...c.querySelectorAll("*")].filter((e) => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").length;
      const R = c.getBoundingClientRect(), fora = [...c.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > R.right + 1 || r.left < R.left - 1); }).length;
      c.scrollIntoView({ block: "start" }); window.scrollBy(0, -70);
      return { achou: true, cortado: cort, fora, lateral: document.documentElement.scrollWidth > innerWidth + 1, texto: c.textContent.slice(0, 160) }; }, sel);
    const verif = async (rot, sel, arq) => { await pag.waitForTimeout(500); const m = await medir(sel); console.log(tema, rot, JSON.stringify(m));
      if (!m.achou || m.cortado || m.fora || m.lateral) falhas++; await pag.waitForTimeout(200); await pag.screenshot({ path: `${SAIDA}/${arq}-${tema}.png` }); };
    await pag.waitForSelector(".sh-corpo .rac-card", { timeout: 15000 }); await pag.waitForTimeout(800);
    await verif("saúde/metas", "Metas da semana", "metas");
    await pag.evaluate(() => precisa(["sinais"]).then(() => { location.hash = "#sinais"; route(); })); await pag.waitForSelector("#sinais-view .rac-card", { timeout: 15000 }); await pag.waitForTimeout(1500);
    await verif("sinais", "#sinais-view", "sinais");
    const t = await pag.textContent("#sinais-view");
    for (const r of [/acima do preço habitual|acima do habitual/, /fora do padrão|quantidade de costume/, /E-mail importante sem resposta/]) if (!r.test(t)) { falhas++; console.log("  faltou:", r); }
    if (erros.length) { falhas++; console.log("  erros:", erros.slice(0, 3)); }
  } catch (e) { falhas++; console.log(tema, "FALHOU", e.message.split("\n")[0]); await pag.screenshot({ path: `${SAIDA}/erro-${tema}.png` }).catch(() => {}); } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado e sem elemento fora do cartão");
process.exit(falhas ? 1 : 0);
