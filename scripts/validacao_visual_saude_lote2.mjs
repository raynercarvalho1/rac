// Validação visual · Saúde Lote 2 (18/12/2026): Treinos (Exercícios de força, mapa com Linhas/Calor), Evolução (Caminhadas: km por semana) e a página de um treino
// de força (Pesos e exercícios), no app completo sobre o banco simulado, com dados inventados. Mede rolagem lateral e texto cortado; captura iPhone 16 Pro Max
// (440 × 956), tablet e computador, claro e escuro. As colunas dentro do gráfico rolável (.vbars, abre na ponta mais recente) não contam como "fora". Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_saude_lote2.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular } from "../tests/_app_simulado.mjs";
import { N, gerarDias, gerarAtivs, ativ } from "../tests/_saude_ambiente.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "saude-lote2-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const d0 = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), hoje = (n) => N.somaDiasISO(d0, n);
const agora = new Date().toISOString();
const dias = gerarDias(90, d0).map((d) => ({ ...d, atualizado: agora }));
const ativs = [...gerarAtivs(60, d0)];
for (let k = 0; k < 80; k++) ativs.push(ativ(7000 + k, hoje(-k) + "T18:" + String(10 + (k % 40)).padStart(2, "0") + ":00", "walking", { distancia: 2500 + (k % 7) * 600, duracao: 1900 }));
const EX = ["Supino", "Agachamento", "Remada", "Desenvolvimento", "Levantamento terra", "Rosca"];
const series = ativs.filter((a) => a.tipo === "strength_training").map((a, i) => ({ id: a.id,
  series: EX.slice(0, 4).flatMap((ex, j) => [0, 1, 2].map((s) => ({ ex: i % 5 === 0 && j === 3 ? "Musculação" : ex, reps: 12 - s * 2, kg: j === 3 ? undefined : 30 + j * 10 + Math.floor((20 - i) / 3) * 2.5 }))),
  ajustes: {} }));
let falhas = 0;
for (const tema of ["light", "dark"]) for (const [nome, w, h, f] of [["iphone", 440, 956, 2], ["tab", 820, 1100, 1], ["pc", 1440, 900, 1]]) {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: w, altura: h, hash: "#saude/treinos", tabelas: { garmin_dia: dias, garmin_ativ: ativs, garmin_series: series, garmin_rotas: [] }, contexto: f > 1 ? { deviceScaleFactor: f } : {} });
  try {
    const medir = (sel) => pag.evaluate((sel) => { const c = [...document.querySelectorAll(".rac-card")].find((x) => (x.querySelector(".rac-t-cartao") || {}).textContent === sel);
      if (!c) return { achou: false };
      const cort = [...c.querySelectorAll("*")].filter((e) => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").length;
      const fora = [...c.querySelectorAll("*")].filter((e) => !e.closest(".vbars")).filter((e) => { const r = e.getBoundingClientRect(), R = c.getBoundingClientRect(); return r.width && (r.right > R.right + 1 || r.left < R.left - 1); }).length;
      c.scrollIntoView({ block: "start" }); window.scrollBy(0, -70);
      return { achou: true, cortado: cort, fora, lateral: document.documentElement.scrollWidth > innerWidth + 1 }; }, sel);
    const verif = async (rot, sel, arq) => { await pag.waitForTimeout(400); const m = await medir(sel); console.log(tema, nome, rot, JSON.stringify(m));
      if (!m.achou || m.cortado || m.fora || m.lateral) falhas++; await pag.waitForTimeout(200); await pag.screenshot({ path: `${SAIDA}/${arq}-${nome}-${tema}.png` }); };
    await pag.waitForSelector(".sh-corpo .rac-card", { timeout: 15000 }); await pag.waitForTimeout(800);
    await verif("treinos/força", "Exercícios de força", "forca");
    await verif("treinos/mapa", "Mapa geral dos percursos", "mapa");
    await pag.evaluate(() => { location.hash = "#saude/evolucao"; }); await pag.waitForTimeout(900);
    await verif("evolução/caminhadas", "Caminhadas: km por semana", "caminhadas");
    const id = series[0].id; await pag.evaluate((id) => { location.hash = "#saude/treino/" + id; }, id); await pag.waitForTimeout(1200);
    await verif("treino/pesos", "Pesos e exercícios", "pesos");
    if (erros.length) { falhas++; console.log("  erros:", erros.slice(0, 3)); }
  } catch (e) { falhas++; console.log(tema, nome, "FALHOU", e.message.split("\n")[0]); await pag.screenshot({ path: `${SAIDA}/erro-${nome}-${tema}.png` }).catch(() => {}); } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado e sem elemento fora do cartão");
process.exit(falhas ? 1 : 0);
