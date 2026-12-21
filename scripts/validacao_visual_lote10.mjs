// Validação visual · Lote 10 da auditoria (21/12/2026): telas da casa migradas do panel()/ghostbtn para o Design System (rkPainel, rac-btn).
// Abre cada tela como a casa (Fernanda) e como o dono no iPhone 16 Pro Max (440 × 956), claro e escuro; mede rolagem lateral, texto cortado
// e confere que não sobrou cartão antigo (.panel) nem botão antigo (.ghostbtn). Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_lote10.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular, REGISTROS } from "../tests/_app_simulado.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "lote10-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const TELAS = [["#olivia", "olivia"], ["#eddie", "eddie"], ["#veiculos", "veiculos"], ["#documentos", "documentos"], ["#lista", "lista"], ["#alimentacao", "alimentacao"], ["#compras", "compras"], ["#fiscal", "fiscal"], ["#seguranca", "seguranca"]];
let falhas = 0;
for (const papel of ["casa", "dono"]) for (const tema of ["light", "dark"]) {
  const { pag, erros, fechar } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#lista", tabelas: { registros: REGISTROS() }, contexto: { deviceScaleFactor: tema === "light" && papel === "casa" ? 2 : 1 } });
  try {
    for (const [hash, nome] of TELAS) {
      await pag.evaluate((h) => { location.hash = h; }, hash); await pag.waitForTimeout(1800);
      const m = await pag.evaluate((id) => { const s = document.getElementById(id) || document.querySelector("section:not([hidden])"); if (!s || s.hidden) return { visivel: false };
        const cort = [...s.querySelectorAll("h3,b,button,.rac-t-sec")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").length;
        return { visivel: true, cartoes: s.querySelectorAll(".rac-card").length, antigos: s.querySelectorAll(".panel,.ghostbtn").length, cortado: cort, lateral: document.documentElement.scrollWidth > innerWidth + 1 }; }, nome);
      const ok = !m.visivel || (!m.lateral && !m.cortado && !m.antigos);
      console.log(papel, tema, nome, JSON.stringify(m), ok ? "" : "← FALHA"); if (!ok) falhas++;
      if (m.visivel) await pag.screenshot({ path: `${SAIDA}/${nome}-${papel}-${tema}.png` });
    }
    if (erros.length) { falhas++; console.log("  erros:", erros.slice(0, 4)); }
  } catch (e) { falhas++; console.log(papel, tema, "FALHOU", e.message.split("\n")[0]); } finally { await fechar(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: sem rolagem lateral, sem texto cortado e sem cartão ou botão antigo nas telas migradas");
process.exit(falhas ? 1 : 0);
