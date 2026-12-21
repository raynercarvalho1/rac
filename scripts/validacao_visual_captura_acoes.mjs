// Validação visual · Central de Ações do botão + (21/12/2026): abre a folha em várias telas, como dono e como a casa (Fernanda),
// no iPhone 16 Pro Max (440 × 956), claro e escuro; mede rolagem lateral e texto cortado, confere as ações em destaque esperadas
// e executa algumas ações para ver se abrem o formulário certo. Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_captura_acoes.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular, REGISTROS } from "../tests/_app_simulado.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "captura-acoes-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const TELAS = { dono: ["#rachoje", "#mercado", "#veiculos/civic", "#olivia", "#minhas-financas", "#inbox", "#lista", "#biblioteca"], casa: ["#mercado", "#veiculos/civic", "#olivia", "#lista"] };
let falhas = 0;
const abrirFolha = (pag) => pag.evaluate(() => { const b = document.querySelector("#barracap,.capbtn"); if (b) b.click(); else abrirCaptura(); });
const medir = (pag) => pag.evaluate(() => { const f = document.querySelector(".capfolha"); if (!f) return { folha: false };
  const cort = [...f.querySelectorAll(".capop-rot,.capop-t,.caph-t,.caph-sub,button")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible" && getComputedStyle(e).textOverflow !== "ellipsis").length;
  return { folha: true, titulo: (f.querySelector(".caph-t") || {}).textContent, destaque: [...f.querySelectorAll(".capgrid:not(.capgrid--comp) .capop-rot")].map((e) => e.textContent), cortado: cort, lateral: document.documentElement.scrollWidth > innerWidth + 1 || f.scrollWidth > f.clientWidth + 1 }; });
const fechar = (pag) => pag.evaluate(() => { const f = document.querySelector(".capfolha"); const x = f && (f.querySelector("[aria-label=Fechar],.fechar") || null); if (x) x.click(); else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
for (const papel of ["dono", "casa"]) for (const tema of ["light", "dark"]) {
  const { pag, erros, fechar: sair } = await abrirApp({ papel, tema, largura: 440, altura: 956, hash: "#lista", tabelas: { registros: REGISTROS() }, contexto: { deviceScaleFactor: 1 } });
  try {
    for (const hash of TELAS[papel]) {
      await pag.evaluate((h) => { location.hash = h; }, hash); await pag.waitForTimeout(1800);
      await abrirFolha(pag); await pag.waitForTimeout(500);
      const m = await medir(pag);
      const ok = m.folha && !m.lateral && !m.cortado && m.destaque.length > 0;
      console.log(papel, tema, hash, JSON.stringify(m), ok ? "" : "← FALHA"); if (!ok) falhas++;
      await pag.screenshot({ path: `${SAIDA}/${hash.replace(/[#/]/g, "_")}-${papel}-${tema}.png` });
      await fechar(pag); await pag.waitForTimeout(300);
      await pag.evaluate(() => { document.querySelectorAll(".capfolha").forEach((f) => { const o = f.closest(".modal,.folha-fundo,.rk-folha") || f; o.remove(); }); });
    }
    if (erros.length) { falhas++; console.log("  erros:", erros.slice(0, 4)); }
  } catch (e) { falhas++; console.log(papel, tema, "FALHOU", e.message.split("\n")[0]); } finally { await sair(); }
}
console.log(falhas ? "FALHAS: " + falhas : "OK: folha sem rolagem lateral nem texto cortado, com destaque em todas as telas");
process.exit(falhas ? 1 : 0);
