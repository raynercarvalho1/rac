// Validação visual · Olivia (Início e Remédios): abre #olivia no app completo sobre o banco simulado, com registros do dia (quatro vacinas, medicações com hora, consulta, peso…)
// e mais de 20 antigos (testa o "Ver mais"). Captura iPhone 16 Pro Max (440 × 956), tablet e computador, claro e escuro, e mede rolagem lateral e texto cortado.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_olivia.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular } from "../tests/_app_simulado.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "olivia-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
let n = 0;
const R = (tipo, d, titulo, extra = {}) => ({ id: "o" + ++n, quem: "olivia", tipo, data: iso(d), titulo, valor: null, dados: {}, arquivos: [], criado_em: new Date(Date.now() - n * 60000).toISOString(), ...extra });
const REGS = [
  R("vacina", 0, "Pentavalente · 2ª dose", { valor: "2ª dose", dados: { clinica: "Posto de saúde", lote: "ABXF46AB" } }), R("vacina", 0, "Pneumocócica 10V", { valor: "2ª dose" }), R("vacina", 0, "Rotavírus humano", { valor: "2ª dose" }), R("vacina", 0, "Poliomielite VIP", { valor: "2ª dose" }),
  R("medicacao", 0, "Paracetamol gotas", { valor: "2,5 ml", dados: { hora: "14:30", dose: 2.5, unidade: "ml", via: "Oral", motivo: "febre pós-vacina", vet: "Dra. Ana (pediatra)" }, detalhes: "Tomou tudo, sem vômito." }),
  R("medicacao", 0, "Paracetamol gotas", { valor: "2,5 ml", dados: { hora: "08:10", dose: 2.5, unidade: "ml", via: "Oral", motivo: "febre" } }), R("medicacao", -1, "Vitamina D", { valor: "2 gotas", dados: { hora: "09:00", dose: 2, unidade: "gotas", via: "Oral" } }),
  R("consulta", -1, "Consulta de rotina com a pediatra", { valor: "Dra. Ana" }), R("peso", -3, "Pesagem", { valor: "6,8", dados: { altura: 62, cabeca: 41.5 } }), R("alimentacao", -4, "Introdução alimentar: banana"), R("produto", -5, "Pacote de fraldas", { valor: "Pampers" }),
  R("momento", -6, "Primeiro passeio no parque", { valor: "Parque Ibirapuera" }), R("midia", -7, "Fotos do mêsversário", { arquivos: [{ path: "x/1.jpg", nome: "1.jpg", tipo: "image/jpeg" }, { path: "x/2.jpg", nome: "2.jpg", tipo: "image/jpeg" }] }),
  R("exame", -9, "Teste do pezinho"), R("pedido", -10, "Pedido de exames de controle"), R("nascimento", -120, "Nascimento", { valor: "Maternidade" }),
  ...Array.from({ length: 24 }, (_, i) => R("momento", -20 - i, "Momento antigo " + (i + 1))),
  R("tratamento", -2, "Receita da pediatra", { dados: { vet: "Dra. Ana", meds: [{ nome: "Amoxicilina", dose: "5 ml", como: "de 8 em 8 horas", dias: 7, inicio: iso(-2) }] } })];
let falhas = 0;
for (const tema of ["light", "dark"]) for (const [nome, w, h, f] of [["iphone", 440, 956, 3], ["tab", 820, 1100, 1], ["pc", 1440, 900, 1]]) {
  const { pag, erros, fechar } = await abrirApp({ tema, largura: w, altura: h, hash: "#olivia", tabelas: { registros: REGS }, contexto: f > 1 ? { deviceScaleFactor: 2 } : {},
    antesDeAbrir: (p) => p.addInitScript(() => { const c = window.supabase.createClient; window.supabase.createClient = (...a) => { const cli = c(...a), f = cli.storage.from; cli.storage.from = (b) => ({ ...f(b), createSignedUrls: () => Promise.resolve({ data: [], error: null }) }); return cli; }; }) });
  try {
    await pag.waitForSelector(".oli-linha", { timeout: 15000 });
    const m = await pag.evaluate(() => ({ lateral: document.documentElement.scrollWidth > innerWidth + 1, itens: document.querySelectorAll("#olivia-view .oli-linha").length, dias: [...document.querySelectorAll("#olivia-view .oli-lista .dayh")].map((e) => e.textContent), vac: [...document.querySelectorAll("#olivia-view .oli-linha")].filter((e) => /Vacina/.test(e.textContent) && /2ª dose|Pneumo|Rota|VIP|Penta/.test(e.textContent)).length, kpis: [...document.querySelectorAll("#olivia-view .oli-resumo > div")].map((e) => e.textContent),
      cortado: [...document.querySelectorAll("#olivia-view .oli-linha *")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").length, ico: document.querySelectorAll("#olivia-view .oli-lista .rac-cat-ico").length }));
    console.log(tema, nome, JSON.stringify(m)); if (m.lateral || m.cortado || m.vac !== 4 || m.ico) falhas++;
    await pag.screenshot({ path: `${SAIDA}/inicio-${nome}-${tema}.png`, fullPage: false });
    await pag.click(".oli-linha"); await pag.waitForTimeout(200); await pag.screenshot({ path: `${SAIDA}/inicio-aberto-${nome}-${tema}.png` });
    const mais = await pag.$(".oli-mais button"); if (mais) { await mais.click(); await pag.waitForTimeout(200); console.log("  ver mais →", await pag.evaluate(() => document.querySelectorAll("#olivia-view .oli-linha").length)); }
    await pag.click("text=Remédios"); await pag.waitForSelector(".oli-pormed", { timeout: 5000 }); await pag.waitForTimeout(200);
    const lat2 = await pag.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); if (lat2) { falhas++; console.log("  rolagem lateral em Remédios"); }
    await pag.screenshot({ path: `${SAIDA}/remedios-${nome}-${tema}.png` });
    if (erros.length) { falhas++; console.log("  erros:", erros.slice(0, 3)); }
  } catch (e) { falhas++; console.log(tema, nome, "FALHOU", e.message.split("\n")[0]); await pag.screenshot({ path: `${SAIDA}/erro-${nome}-${tema}.png` }).catch(() => {}); } finally { await fechar(); }
}
console.log(falhas ? "COM FALHAS: " + falhas : "OK"); process.exit(falhas ? 1 : 0);
