// Validação visual · Olivia (Início e Remédios): abre #olivia no app completo sobre o banco simulado, com registros do dia (quatro vacinas, medicações com hora, sintoma de texto longo, consulta, peso…)
// e mais de 20 antigos (testa o "Ver mais"). Mede o alinhamento de cada cartão (ícone, título, data, descrição), a primeira seção após as abas e a barra inferior durante a rolagem. Captura iPhone 16 Pro Max (440 × 956), tablet e computador, claro e escuro, e mede rolagem lateral e texto cortado.
// Uso: bash scripts/nuvem_testes.sh --node scripts/validacao_visual_olivia.mjs <saida>
import fs from "node:fs";
import { abrirApp, pular } from "../tests/_app_simulado.mjs";

if (pular) { console.log(pular); process.exit(0); }
const SAIDA = process.argv[2] || "olivia-visual"; fs.mkdirSync(SAIDA, { recursive: true });
const iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
let n = 0;
const R = (tipo, d, titulo, extra = {}) => ({ id: "o" + ++n, quem: "olivia", tipo, data: iso(d), titulo, valor: null, dados: {}, arquivos: [], criado_em: new Date(Date.now() - n * 60000).toISOString(), ...extra });
const REGS = [
  R("sintoma", 0, "Vacinas e Febre 6 meses", { detalhes: "Hoje a Olivia teve febre de 38.5 graus no final do dia por volta das 18h depois das vacinas. Dei paracetamol e ela dormiu bem durante a noite toda." }),
  R("vacina", 0, "Vacina meningocócica ACWY conjugada reforço com título muito comprido para quebrar linha no celular", { valor: "reforço", dados: { clinica: "Clínica de vacinas particular com nome longo", lote: "ABXF46ABCDEF12345" } }),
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
    const m = await pag.evaluate(() => {
      const raiz = document.querySelector("#olivia-view"), tabs = raiz.querySelector(".famvista"), primeira = [...raiz.querySelectorAll(".panel")].find((p) => tabs.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING);
      const R = (e) => e.getBoundingClientRect(), mid = (r) => (r.top + r.bottom) / 2, falhas = [];
      const linhas = [...raiz.querySelectorAll(".oli-linha")].filter((e) => e.offsetParent);
      linhas.forEach((l, i) => { const ic = R(l.querySelector(".oli-ico")), ti = R(l.querySelector(".oli-tit")), qu = R(l.querySelector(".oli-quando")), de = R(l.querySelector(".oli-desc")), L = R(l), t = l.querySelector(".oli-tit").textContent.slice(0, 30);
        const um = ti.height <= 34, f = (msg) => falhas.push(i + " " + t + ": " + msg);
        if (Math.round(ic.width) !== 32 || Math.round(ic.height) !== 32) f("ícone " + ic.width + "x" + ic.height);
        if (um && Math.abs(mid(ic) - mid(ti)) > 2) f("ícone e título não alinhados em y");
        if (Math.abs(ti.top - qu.top) > 2) f("data fora da linha do título");
        if (ti.right > qu.left + 0.5) f("título sobrepõe a data");
        if (Math.abs(de.left - ti.left) > 1) f("descrição fora da coluna do título");
        if (de.top < Math.max(ti.bottom, ic.bottom) - 1) f("descrição sobe sobre o título");
        if (qu.right > L.right + 0.5 || de.right > L.right + 0.5 || ti.left < L.left) f("elemento fora do cartão"); });
      return { lateral: document.documentElement.scrollWidth > innerWidth + 1, itens: linhas.length, primeira: primeira && (primeira.querySelector(".oli-lista") ? "lista de atividades" : (primeira.querySelector("h2")?.textContent || "outro")), resumo: /Resumo de hoje/.test(raiz.textContent), quadro: !!raiz.querySelector(".faminicio .oli-rapido") || /Atividades recentes/.test(raiz.querySelector(".faminicio").textContent), falhas, vac: linhas.filter((e) => /^Vacina |^Pentavalente|^Pneumo|^Rotav|^Poliomi/.test(e.querySelector(".oli-tit").textContent)).length, ico: raiz.querySelectorAll(".oli-lista .rac-cat-ico").length };
    });
    console.log(tema, nome, JSON.stringify({ ...m, falhas: m.falhas.length }), m.falhas.slice(0, 4).join(" | ")); if (m.lateral || m.falhas.length || m.vac !== 5 || m.ico || m.resumo || m.primeira !== "lista de atividades" || m.quadro) falhas++;
    await pag.evaluate(() => { window.scrollTo(0, 0); document.querySelector("#olivia-view .oli-lista").scrollIntoView({ block: "start" }); window.scrollBy(0, 40); }); await pag.waitForTimeout(250); await pag.screenshot({ path: `${SAIDA}/cartoes-${nome}-${tema}.png` });
    /* barra inferior e botões flutuantes colados ao fundo da janela no começo, no meio e no fim da rolagem (Chromium; o deslocamento do iPhone só aparece no WebKit do aparelho) */
    const posBarra = []; for (const pos of ["topo", "meio", "fim"]) {
      await pag.evaluate((p) => { const max = document.documentElement.scrollHeight - innerHeight; window.scrollTo(0, p === "topo" ? 0 : p === "meio" ? max / 2 : max); }, pos); await pag.waitForTimeout(250);
      const b = await pag.evaluate(() => { const bar = document.getElementById("barra"), r = bar && bar.getBoundingClientRect(), cap = document.querySelector(".capbtn"), c = cap && cap.getBoundingClientRect(); return { barra: r && Math.round(r.bottom) - innerHeight, visivel: !!bar && getComputedStyle(bar).display !== "none" && r.height > 0, cap: c && Math.round(c.bottom) - innerHeight }; });
      posBarra.push(JSON.stringify(b)); if (w <= 480 && (!b.visivel || b.barra !== 0 || (b.cap != null && b.cap > 0))) { falhas++; console.log("  barra fora do fundo em", pos, JSON.stringify(b)); }
    }
    if (w <= 480 && new Set(posBarra).size !== 1) { falhas++; console.log("  barra mudou de posição durante a rolagem", posBarra); }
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
