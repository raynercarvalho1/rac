// Remédios em casa (12/12/2026; docs/remedios.md): regras do núcleo (NUCLEO.med*), a migration 090 (RLS da casa, trava mfa, sem anon, catálogo),
// a ligação com Agenda, Sinais e o resumo da manhã (garmin/remedios.ts, também no da casa), a rota da casa e a tela no Chromium
// (dono e casa cadastram, celular 440 px no tema escuro).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { pular, abrirApp } from "./_app_simulado.mjs";
import { agendaAviso } from "../supabase/functions/garmin/nucleo_agenda.js";
import { filtrarResumo, secoesDoResumo } from "../supabase/functions/garmin/resumos.ts";

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../nucleo.js", import.meta.url), "utf8"), ctx);
const N = ctx.window.RACnucleo, J = (x) => JSON.parse(JSON.stringify(x));
const ler = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const somaDias = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const BASE = (hoje) => [
  { id: "1", nome: "Dipirona", quem: "casa", apresentacao: "gotas", validade: somaDias(hoje, -3), situacao: "guardado" },
  { id: "2", nome: "Amoxicilina", quem: "olivia", apresentacao: "xarope", validade: somaDias(hoje, 5), situacao: "em_uso" },
  { id: "3", nome: "Vermífugo", quem: "eddie", validade: somaDias(hoje, 200), situacao: "guardado" },
  { id: "4", nome: "Soro", quem: "casa", validade: null, situacao: "guardado" },
  { id: "5", nome: "Antialérgico", quem: "rayner", validade: somaDias(hoje, -10), situacao: "descartado", descartado_em: "2026-12-01T10:00:00Z" },
  { id: "6", nome: "Antigo", quem: "casa", validade: somaDias(hoje, -60), situacao: "guardado" }];

test("núcleo: validade, lista (filtros e ordem), contagem e o item da Agenda", () => {
  const h = "2026-12-12";
  assert.deepEqual(J(N.medValidade({ validade: "2026-12-11" }, h)), { estado: "vencido", dias: -1 });
  assert.deepEqual(J(N.medValidade({ validade: "2027-01-11" }, h)), { estado: "vence", dias: 30 });
  assert.deepEqual(J(N.medValidade({ validade: "2027-01-12" }, h)), { estado: "ok", dias: 31 });
  assert.deepEqual(J(N.medValidade({ validade: "" }, h)), { estado: "sem", dias: null });
  assert.deepEqual(J(N.medLista(BASE(h), {}, h).map((x) => x.m.id)), ["6", "1", "2", "3", "4"], "vencidos primeiro (o mais antigo antes), depois a vencer, ok e sem validade; descartado fora");
  assert.deepEqual(J(N.medLista(BASE(h), { vencendo: true }, h).map((x) => x.m.id)), ["6", "1", "2"]);
  assert.deepEqual(J(N.medLista(BASE(h), { quem: "olivia" }, h).map((x) => x.m.id)), ["2"]);
  assert.deepEqual(J(N.medLista(BASE(h), { arquivados: true }, h).map((x) => x.m.id)), ["5"]);
  assert.deepEqual(J(N.medContagem(BASE(h), h)), { total: 5, vencidos: 2, vencem: 1, porQuem: { casa: 3, olivia: 1, eddie: 1 } });
  const ag = N.medAgenda(BASE(h), h);
  assert.deepEqual(J(ag.map((e) => e.id)), ["med|1", "med|2"], "só ativos, vencidos há até 30 dias ou vencendo em 30");
  assert.equal(ag[1].sub, "validade do remédio · Olivia"); assert.equal(ag[0].sub, "validade do remédio", "o da casa não repete 'Casa'");
  const it = N.agendaItens({ hoje: h, dono: true, regs: [], fam: {}, ico: {}, tipoInfo: () => ({}), remedios: ag });
  const a = it.find((e) => e.id === "med|2"); assert.equal(a.tipo, "remedio"); assert.equal(a.href, "#remedios"); assert.equal(a.pre, "Validade");
  assert.equal(N.sgRegraAgenda(it, h).filter((s) => /Dipirona|Amoxicilina/.test(s.titulo)).length, 0, "a regra genérica da Agenda não repete o remédio");
  const sg = N.sgRegraRemedios(it, h);
  assert.equal(sg.find((s) => s.titulo === "Dipirona").severidade, "urgente"); assert.equal(sg.find((s) => s.titulo === "Amoxicilina").severidade, "atencao");
  assert.ok(sg.every((s) => s.tipo === "casa.remedio_vence" && s.link === "#remedios")); assert.ok(N.SG_TIPOS["casa.remedio_vence"]);
});

test("núcleo: o registro que a tela grava (campos limpos, listas fechadas, descarte coerente)", () => {
  const r = N.medRegistro({ nome: "  Dipirona   gotas ", quem: "ninguem", apresentacao: "bala", validade: "31/12/2026", local: "", situacao: "x" }, "2026-12-12T10:00:00Z");
  assert.deepEqual(J(r), { nome: "Dipirona gotas", quem: "casa", apresentacao: null, concentracao: null, validade: null, quantidade: null, local: null, observacao: null, situacao: "guardado", aberto_em: null, descartado_em: null });
  const d = N.medRegistro({ nome: "X", situacao: "descartado", validade: "2026-12-31", quem: "olivia" }, "2026-12-12T10:00:00Z");
  assert.equal(d.descartado_em, "2026-12-12T10:00:00Z"); assert.equal(d.validade, "2026-12-31"); assert.equal(d.quem, "olivia");
  assert.equal(N.medRegistro({ nome: "X", situacao: "guardado", descartado_em: "2026-12-01" }).descartado_em, null, "voltou para casa: sem data de descarte (a tabela exige)");
  assert.ok(N.SEG_TABELAS.some((t) => t.t === "medicamentos" && t.dep === "090"), "entra no backup");
});

test("banco: 090 é da casa (RLS, trava mfa), sem anon, servidor só lê, no catálogo da auditoria", () => {
  const s = ler("supabase/090_medicamentos.sql");
  assert.match(s, /create table if not exists public\.medicamentos/);
  assert.match(s, /user_id\s+uuid not null default public\.dono_da_casa\(\)/);
  assert.match(s, /alter table public\.medicamentos enable row level security/);
  assert.match(s, /using \(user_id = public\.dono_da_casa\(\)\) with check \(user_id = public\.dono_da_casa\(\)\)/);
  assert.match(s, /create policy "mfa" on public\.medicamentos as restrictive for all to authenticated using \(\(select public\.rac_aal_ok\(\)\)\)/);
  assert.match(s, /revoke all on public\.medicamentos from public, anon, authenticated, service_role/);
  assert.match(s, /grant select on public\.medicamentos to service_role/);
  assert.ok(!/grant (insert|update|delete)[^;]*to service_role/.test(s), "o servidor nunca grava remédios");
  assert.match(s, /\('medicamentos', true, true, '090'/);
});

test("servidor: o aviso entra no resumo da manhã do dono (seção casa.eventos), com a tela de Remédios como destino", () => {
  const med = (id, nome, quem, validade, situacao = "guardado") => ({ id, nome, quem, validade, situacao });
  assert.deepEqual(agendaAviso({ hoje: "2026-12-12", pessoal: { ultimoBackup: "2026-12-12" }, meds: [med("a", "Dipirona", "casa", "2026-12-12"), med("b", "Amoxicilina", "olivia", "2026-12-13"), med("c", "Longe", "casa", "2027-01-05"), med("d", "Jogado fora", "casa", "2026-12-12", "descartado")] }),
    [{ data: "2026-12-12", t: "Validade do remédio Dipirona", href: "./#remedios", casa: true }, { data: "2026-12-13", t: "Validade do remédio Amoxicilina (Olivia)", href: "./#remedios", casa: true }]);
  /* a casa (Fernanda) não recebe resumo desde 17/12/2026 (096); o remédio é evento da casa: some só se o dono desligar "Família e Minha Casa" na Central */
  const ag = { dia: "2026-12-12", agenda: [{ data: "2026-12-12", t: "Validade do remédio X", casa: true, href: "./#remedios" }, { data: "2026-12-12", t: "Conta: Água", href: "./#financas" }] };
  assert.deepEqual(filtrarResumo(ag, secoesDoResumo({})).agenda.map((e) => e.t), ["Validade do remédio X", "Conta: Água"]);
  assert.deepEqual(filtrarResumo(ag, secoesDoResumo({ cats: { casa: { ativo: false } } })).agenda.map((e) => e.t), ["Conta: Água"]);
  const idx = ler("supabase/functions/garmin/index.ts");
  assert.match(idx, /from\("medicamentos"\)\.select\("id,nome,quem,validade,situacao"\)\.eq\("user_id", uid\)\.in\("situacao", \["guardado", "em_uso"\]\)/);
});

test("ligações: rota da casa no menu, módulo com kit e familia, seção, cache, Agenda e Sinais", () => {
  const rotas = ler("js/rotas.js"), app = ler("js/app.js"), html = ler("index.html"), sw = ler("sw.js"), fa = ler("js/fonte-agenda.js"), sn = ler("js/sinais.js"), rm = ler("js/remedios.js");
  const linha = rotas.split("\n").find((l) => l.includes('{id:"remedios"')); assert.ok(linha && /casa:true/.test(linha) && /mods:\["remedios"\]/.test(linha) && /grupo:"Painel"/.test(linha));
  assert.match(app, /remedios:\["kit","familia"\]/); assert.match(html, /<section id="remedios" hidden><div id="remedios-view" class="stack"><\/div><\/section>/); assert.match(sw, /"\.\/js\/remedios\.js"/);
  assert.match(fa, /remedios:NUCLEO\.medAgenda\(meds,hoje\)/); assert.match(fa, /falhou\("remédios",e\)/);
  assert.match(sn, /N\.sgRegraRemedios\(d\.agenda,hoje\)/);
  assert.ok(!/\bpanel\(|ghostbtn|isOwner\(\)/.test(rm), "Design System e sem barrar a casa");
  assert.ok(!/racIA\(/.test(rm), "sem IA");
});

/* ---------- Chromium: a tela de verdade ---------- */
const hojeLocal = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const abrir = (o = {}) => abrirApp({ hash: "#remedios", tabelas: { medicamentos: BASE(hojeLocal()) }, ...o });
/* captura o que a tela manda gravar (o banco falso não grava) */
const espiar = (pag) => pag.evaluate(() => { window.__grav = []; const f = SB.from.bind(SB);
  SB.from = (t) => { const b = f(t), ins = b.insert, upd = b.update; b.insert = (r) => { window.__grav.push({ t, op: "insert", r }); return ins.call(b, r); }; b.update = (r) => { window.__grav.push({ t, op: "update", r }); return upd.call(b, r); }; return b; }; });

for (const papel of ["dono", "casa"]) {
  test("tela (" + papel + "): lista e indicadores iguais ao núcleo, filtro Vencendo, cadastro com erro no campo, Descartei", { skip: pular, timeout: 120000 }, async () => {
    const { pag, erros, fechar } = await abrir({ papel });
    try {
      await pag.waitForSelector("#remedios-view .rmd-lista li");
      const hoje = hojeLocal();
      const nomes = await pag.$$eval("#remedios-view .rmd-lista > li .rac-t-cartao", (l) => l.map((x) => x.textContent));
      assert.deepEqual(nomes, J(N.medLista(BASE(hoje), {}, hoje).map((x) => x.m.nome)));
      const kpi = await pag.$$eval("#remedios-view .rmd-kpis .rac-kpi .rac-t-num", (l) => l.map((x) => x.textContent));
      assert.deepEqual(kpi, ["5", "2", "1"]);
      await pag.getByRole("button", { name: /^Vencendo/ }).click();
      assert.equal(await pag.locator("#remedios-view .rmd-lista > li").count(), 3);
      await espiar(pag);
      await pag.click("text=+ Novo remédio");
      await pag.click(".rmd-form .rac-btn--pri");
      assert.equal(await pag.getAttribute("#rmd-nome", "aria-invalid"), "true");
      await pag.fill("#rmd-nome", "Paracetamol"); await pag.selectOption("#rmd-quem", "fernanda"); await pag.fill("#rmd-val", "2027-05-31");
      await pag.click(".rmd-form .rac-btn--pri");
      await pag.waitForSelector(".rac-alerta--ok");
      const g = await pag.evaluate(() => window.__grav);
      const ins = g.find((x) => x.op === "insert"); assert.equal(ins.t, "medicamentos"); assert.equal(ins.r.nome, "Paracetamol"); assert.equal(ins.r.quem, "fernanda"); assert.equal(ins.r.validade, "2027-05-31");
      assert.ok(!("user_id" in ins.r), "o dono da casa vem do banco (default), nunca da tela");
      await pag.locator("#remedios-view .rmd-lista > li", { hasText: "Dipirona" }).getByRole("button", { name: "Editar Dipirona" }).click();
      await pag.click("text=Descartei");
      await pag.waitForSelector(".rac-alerta--ok");
      const up = (await pag.evaluate(() => window.__grav)).find((x) => x.op === "update"); assert.equal(up.r.situacao, "descartado"); assert.ok(up.r.descartado_em);
      if (papel === "casa") assert.equal(await pag.locator('.side a[data-k="remedios"]').count() > 0, true, "a casa tem o item no menu");
      assert.deepEqual(erros, [], "console limpo");
    } finally { await fechar(); }
  });
}

test("tela no iPhone 16 Pro Max (440 × 956), tema escuro, com o formulário aberto: sem rolagem lateral, sem texto cortado, alvos de 44 px", { skip: pular, timeout: 120000 }, async () => {
  const { pag, erros, fechar } = await abrir({ tema: "dark", largura: 440, altura: 956, contexto: { isMobile: true, hasTouch: true } });
  try {
    await pag.waitForSelector("#remedios-view .rmd-lista li");
    await pag.click("text=+ Novo remédio");
    const med = await pag.evaluate(() => {
      const cortados = [...document.querySelectorAll("#remedios-view .rac-t-cartao, #remedios-view .rac-t-num, #remedios-view .rac-btn, #remedios-view .rac-selo, #remedios-view .rac-chip")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
      const pequenos = [...document.querySelectorAll("#remedios-view .rac-btn, #remedios-view .rac-chip")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent);
      return { lateral: document.documentElement.scrollWidth - innerWidth, cortados, pequenos };
    });
    assert.ok(med.lateral <= 0, "sem rolagem lateral (" + med.lateral + " px a mais)");
    assert.deepEqual(med.cortados, []); assert.deepEqual(med.pequenos, []);
    assert.deepEqual(erros, []);
  } finally { await fechar(); }
});
