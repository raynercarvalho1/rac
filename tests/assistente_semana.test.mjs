// Entrega 2 do assistente pessoal e familiar (docs/planejamento/26): "Possivelmente acabando" na Lista (a regra de sempre, NUCLEO.previsaoCompras, por NUCLEO.acabandoSugestoes)
// e a retrospectiva "Sua semana" do RAC Hoje (NUCLEO.retroSemana sobre os PROVEDORES da Timeline, com o provedor novo das Memórias). Sem rede e sem navegador:
// banco simulado com a mesma regra de acesso do real (relógio só do dono; registros, compras e memórias da casa). Prova: previsão e adiamento, item já na Lista,
// histórico insuficiente, vários provedores, fonte que falha (parcial e erro), vazio, privacidade dono × casa, link para o original, sem IA e sem escrita.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (x) => JSON.parse(JSON.stringify(x));
const HOJE = "2026-12-11", dia = (n) => N.somaDiasISO(HOJE, n);

/* ---------- Parte A: possivelmente acabando ---------- */
const compras = (produto, datas, q = 1) => datas.map((d) => ({ data: d, produto, quantidade: q }));
const HIST = [...compras("Leite Integral", [dia(-28), dia(-21), dia(-14), dia(-7)]), ...compras("Café torrado", [dia(-60), dia(-40), dia(-20)]), ...compras("Sal", [dia(-30), dia(-2)])];

test("acabando: reaproveita previsaoCompras (mesmos itens e status), sem segundo motor; só o que está perto do fim", () => {
  const r = N.acabandoSugestoes(HIST, HOJE, {}, []);
  const base = N.previsaoCompras(HIST, HOJE, {}).filter((x) => x.status !== "ok");
  assert.deepEqual(J(r.itens), J(base), "a mesma regra de antes");
  assert.equal(r.motivo, null); assert.ok(r.itens.some((x) => x.produto === "Leite Integral" && x.status === "acabando"));
  assert.ok(!r.itens.some((x) => x.produto === "Sal"), "comprado 2 vezes não entra");
  for (const x of r.itens) { assert.equal(typeof x.intervalo, "number"); assert.ok(!("estoque" in x) && !("restante" in x), "nunca inventa estoque nem quantidade"); }
});
test("acabando: item já aberto na Lista não é sugerido de novo (pela palavra ou pela chave) e a contagem diz quantos já estão lá; item marcado como feito não conta", () => {
  assert.equal(N.acabandoSugestoes(HIST, HOJE, {}, [{ item: "leite" }]).itens.some((x) => x.produto === "Leite Integral"), false);
  assert.equal(N.acabandoSugestoes(HIST, HOJE, {}, [{ item: "Leite integral" }]).naLista, 1);
  const so = compras("Leite Integral", [dia(-28), dia(-21), dia(-14), dia(-7)]);
  const r = N.acabandoSugestoes(so, HOJE, {}, [{ item: "leite integral" }]);
  assert.deepEqual([r.itens.length, r.motivo, r.naLista], [0, "nada", 1]);
});
test("acabando: sem histórico e histórico insuficiente têm motivos próprios (a tela explica em vez de sumir)", () => {
  assert.equal(N.acabandoSugestoes([], HOJE, {}, []).motivo, "sem_historico");
  assert.equal(N.acabandoSugestoes(compras("Sal", [dia(-30), dia(-2)]), HOJE, {}, []).motivo, "insuficiente");
  assert.equal(N.acabandoSugestoes(compras("Arroz", [dia(-90), dia(-60), dia(-55)]), HOJE, {}, []).motivo, "nada", "tem 3 compras, mas nada perto do fim");
});
test("acabando: 'Ainda tem' respeita o adiamento de sempre (metade do intervalo, mínimo 3 dias), limpa datas vencidas e a sugestão volta depois", () => {
  const a = N.acabandoAdiar({ velho: dia(-1), hoje: HOJE }, "leite integral", 7, HOJE);
  assert.deepEqual(a, { hoje: HOJE, "leite integral": dia(4) }, "round(7/2)=4 dias; o vencido sai");
  assert.equal(N.acabandoAdiar({}, "x", 2, HOJE).x, dia(3), "mínimo de 3 dias");
  assert.equal(N.acabandoSugestoes(HIST, HOJE, a, []).itens.some((x) => x.produto === "Leite Integral"), false, "adiado some");
  assert.equal(N.acabandoSugestoes(HIST, dia(5), a, []).itens.some((x) => x.produto === "Leite Integral"), true, "passado o adiamento, volta");
});
test("Lista: título 'Possivelmente acabando', Design System, estados vazio/erro; '+ Lista' só por clique; 'Ainda tem' continua só do dono (acabandoAdiado não é chave da casa)", () => {
  const t = ler("js/lista.js"), f = t.slice(t.indexOf("function listaPrevisao()"), t.indexOf("function listaAtalhos()"));
  assert.match(f, /rkCard\("Possivelmente acabando"/); assert.ok(!/Deve estar acabando/.test(t));
  assert.match(f, /NUCLEO\.acabandoSugestoes\(/); assert.match(f, /NUCLEO\.acabandoAdiar\(/);
  assert.match(f, /rkEstado\("erro"/); assert.match(f, /motivo==="insuficiente"/); assert.match(f, /motivo==="sem_historico"/);
  assert.match(f, /tem=isOwner\(\)\?rkBtn\("ter","Ainda tem"/, "Fernanda não adia");
  assert.match(f, /por\.onclick=function\(\)\{por\.disabled=true;listaAdicionar\(\[x\.produto\],"compra"\)/);
  assert.equal((f.match(/listaAdicionar\(/g) || []).length, 1, "'+ Lista' continua por clique; a única adição sozinha é a do estoque da casa (Lote 5), pela regra exata");
  assert.match(f, /var auto=isOwner\(\)\?NUCLEO\.estoqueAutomaticos\(l,PESSOAL\.estoqueAuto\):\[\];if\(auto\.length\)\{listaEstoqueAuto\(auto\)/, "o estoque automático só na sessão do dono, pela regra do núcleo");
  assert.ok(!/acabandoAdiado/.test(ler("js/app.js").match(/PESSOAL_CASA\s*=\s*\[[^\]]*\]/)[0]), "permissão da casa não mudou");
  assert.match(t, /listaCarregar\(\)\.then\(function\(\)\{desenharLista\(\);if\(COMPRAS\.tipo==="compra"\)listaPrevisao\(\)\}\)/, "o que a outra pessoa adiciona tira a sugestão em tempo real");
  assert.match(ler("js/app.js"), /lista:\["kit"\]/);
});

/* ---------- Parte B: retrospectiva semanal ---------- */
const ev = (id, q, titulo, extra = {}) => ({ id, quando: N.tlQuandoDe(q), titulo, link: "#x", origem: "O", ...extra });
test("retroSemana: agrupa vários provedores, conta destaques sem somar dinheiro, mantém o link do original e corta o que está fora dos 7 dias", () => {
  const R = N.retroSemana({ hoje: HOJE, provedores: ["saude", "mercado", "compras", "memorias", "registros", "agenda", "lembretes"], eventos: [
    ev("saude:garmin_ativ:1", dia(-1), "Corrida", { link: "#saude/treino/1", origem: "Saúde" }), ev("saude:garmin_ativ:2", dia(-3), "Bike", { link: "#saude/treino/2" }),
    ev("mercado:notas:n1", dia(-2), "Mercado Alfa", { resumo: "R$ 120,50", link: "#mercado" }), ev("compras:compras_online:c1", dia(-4), "Amazon", { link: "#compras" }),
    ev("memorias:mem_momentos:m1", dia(-5), "Aniversário", { link: "#memorias/momento/m1", tipo: "memorias.momento" }), ev("memorias:arquivos:dia_" + dia(-1), dia(-1), "8 fotos e vídeos adicionados", { tipo: "memorias.midias", link: "#memorias/linha" }),
    ev("familia:registros:r1", dia(0), "Vacina", { link: "#olivia" }), ev("agenda:itens:a1", dia(-2), "Responder avaliação", { pendente: true }),
    ev("lembretes:pessoal:l1", dia(-1), "Pagar IPVA", { pendente: true }), ev("lembretes:pessoal:l2", dia(-2), "Ligar dentista", { pendente: false }),
    ev("saude:garmin_ativ:9", dia(-9), "Antigo")] });
  assert.equal(R.estado, "ok"); assert.equal(R.de, dia(-6));
  const d = Object.fromEntries(R.destaques.map((x) => [x.k, x.texto]));
  assert.deepEqual(d, { saude: "2 treinos", mercado: "1 ida ao mercado", compras: "1 pedido online", memorias: "1 momento nas Memórias", midias: "1 dia com fotos novas", familia: "1 registro da família e da casa", pendencias: "2 pendências em aberto", cumpridos: "1 lembrete cumprido" });
  assert.ok(!R.destaques.some((x) => /R\$/.test(x.texto)), "nenhum total inventado");
  const s = Object.fromEntries(R.secoes.map((x) => [x.k, x]));
  assert.deepEqual(Object.keys(s), ["memorias", "saude", "compras", "familia", "pendencias"]);
  assert.equal(s.saude.itens[0].link, "#saude/treino/1"); assert.equal(s.saude.itens[0].dia, "qui 10/12"); assert.equal(s.compras.itens.find((i) => i.titulo === "Mercado Alfa").resumo, "R$ 120,50", "o valor é o do registro");
  assert.equal(s.memorias.itens.find((i) => i.titulo === "Aniversário").link, "#memorias/momento/m1");
  assert.deepEqual([s.saude.itens[0].cat, s.compras.itens[0].cat, s.pendencias.itens[0].cat, s.familia.itens[0].cat], ["saude", "compras", "agenda", "familia"], "ícone pela categoria do tipo");
  assert.ok(!JSON.stringify(R).includes("Antigo"), "fora da janela não entra"); assert.equal(R.total, 10);
});
test("retroSemana: fonte que falha deixa o cartão parcial (com o nome da fonte), todas falhando é erro, nada registrado é vazio; os próximos 7 dias entram à parte", () => {
  const p = N.retroSemana({ hoje: HOJE, provedores: ["saude", "mercado"], falhas: [{ dominio: "mercado", rotulo: "Mercado" }, { rotulo: "Mercado" }], eventos: [ev("saude:garmin_ativ:1", dia(-1), "Corrida")] });
  assert.deepEqual([p.estado, p.falhas], ["parcial", ["Mercado"]]); assert.equal(p.secoes[0].k, "saude");
  assert.equal(N.retroSemana({ hoje: HOJE, provedores: ["saude"], falhas: [{ rotulo: "Saúde" }] }).estado, "erro");
  assert.equal(N.retroSemana({ hoje: HOJE, provedores: ["saude"] }).estado, "vazio");
  const q = N.retroSemana({ hoje: HOJE, provedores: ["agenda"], proximos: [ev("agenda:itens:b", dia(3), "Aula"), ev("agenda:itens:a", dia(1), "Reunião"), ev("agenda:itens:z", dia(12), "Longe")] });
  assert.deepEqual(q.proximos.itens.map((i) => i.titulo), ["Reunião", "Aula"], "em ordem e só até 7 dias"); assert.equal(q.estado, "ok");
  const muitos = Array.from({ length: 7 }, (_, i) => ev("saude:garmin_ativ:" + i, dia(-i), "T" + i));
  const m = N.retroSemana({ hoje: HOJE, provedores: ["saude"], eventos: muitos }); assert.deepEqual([m.secoes[0].itens.length, m.secoes[0].mais, m.secoes[0].itens[0].titulo], [4, 3, "T0"]);
});

/* ---------- provedores de verdade sobre o banco simulado ---------- */
function banco(tabelas, politica, quem, falhar) {
  const campo = (r, c) => (c.includes("->>") ? (r[c.split("->>")[0]] || {})[c.split("->>")[1]] : r[c]);
  const log = [];
  function from(t) {
    const f = [], ord = []; let lim = null; const q = {
      select: () => q, eq: (c, v) => (f.push((r) => campo(r, c) === v), q), gte: (c, v) => (f.push((r) => String(campo(r, c)) >= v), q), lte: (c, v) => (f.push((r) => String(campo(r, c)) <= v), q),
      in: (c, l) => (f.push((r) => l.includes(campo(r, c))), q), is: (c, v) => (f.push((r) => (campo(r, c) == null) === (v === null)), q), not: (c, op) => (f.push((r) => campo(r, c) != null), q),
      or: () => q, order: (c, o) => (ord.push([c, o && o.ascending === false ? -1 : 1]), q), limit: (n) => ((lim = n), q),
      then: (ok, no) => { log.push(t); if (falhar && falhar[t]) return Promise.reject(new Error("fetch failed")).then(ok, no);
        let l = (tabelas[t] || []).filter((r) => (politica[t] ? politica[t](r, quem()) : true)).filter((r) => f.every((g) => g(r)));
        for (const [c, d] of ord.slice().reverse()) l.sort((a, b) => (campo(a, c) > campo(b, c) ? 1 : campo(a, c) < campo(b, c) ? -1 : 0) * d);
        if (lim) l = l.slice(0, lim); return Promise.resolve({ data: J(l), error: null }).then(ok, no); } };
    return q;
  }
  return { SB: { from }, log };
}
const POL = { garmin_ativ: (r, u) => u.dono && r.user_id === u.id, registros: (r, u) => u.casa, compras_online: (r, u) => u.casa, notas: (r, u) => u.casa, mem_momentos: (r, u) => u.casa, arquivos: (r, u) => u.casa, mem_midias: (r, u) => u.casa };
const TAB = {
  garmin_ativ: [{ user_id: "dono", id: 11, inicio: dia(-1) + "T07:10:00", tipo: "running", dados: { distancia: 5200, duracao: 1750 } }],
  registros: [{ id: "r1", quem: "olivia", tipo: "vacina", data: dia(-2), titulo: "Vacina V10", arquivos: [], criado_em: dia(-2) + "T10:00:00Z" }],
  notas: [{ id: "mn1", data: dia(-1), numero: "555", total: 120.5, created_at: dia(-1) + "T19:00:00Z", mercados: { nome: "Mercado Alfa (Centro)" } }],
  compras_online: [],
  mem_momentos: [{ id: "m1", titulo: "Primeiro passo", data: dia(-3), pessoas: ["Olivia"], cidade: "Sorocaba", atualizado_em: dia(-3) + "T12:00:00Z" }, { id: "m0", titulo: "Antigo", data: "2026-01-01", pessoas: [] }, { id: "m2", titulo: "Sem data", data: null, pessoas: [] }],
  /* 2 fotos das Memórias no dia -1 (uma às 23h30 de Brasília = 02h30 UTC do dia seguinte), 1 na lixeira, 1 arquivo de outro módulo */
  arquivos: [{ id: "a1", criado_em: dia(-1) + "T15:00:00Z", excluido_em: null }, { id: "a2", criado_em: dia(0) + "T02:30:00Z", excluido_em: null }, { id: "a3", criado_em: dia(-1) + "T16:00:00Z", excluido_em: dia(0) + "T10:00:00Z" }, { id: "a4", criado_em: dia(-1) + "T17:00:00Z", excluido_em: null }],
  mem_midias: [{ arquivo_id: "a1" }, { arquivo_id: "a2" }, { arquivo_id: "a3" }] };
const DONO = { id: "dono", dono: true, casa: true }, FERNANDA = { id: "fernanda", dono: false, casa: true };
function ambiente(usuario, { falhar = null, pessoal = { lembretes: [{ id: "l1", data: dia(-1), t: "Pagar o IPVA", feito: false }, { id: "l2", data: dia(2), t: "Reunião da escola", feito: false }] } } = {}) {
  const atual = { u: usuario }, b = banco(TAB, POL, () => atual.u, falhar), FONTES = { agenda: () => ({ v: [{ data: dia(-2), t: "Responder avaliação", tipo: "mba", href: "#mba" }, { data: dia(3), t: "Aula de SQL", tipo: "mba", href: "#mba" }] }) };
  const ctx = { NUCLEO: N, SB: b.SB, PESSOAL: pessoal, console, setTimeout, clearTimeout, Promise, JSON, Object, Array, String, Date, Number, Math, RegExp, isFinite, logErro() {}, hojeISO: () => HOJE,
    dataBR: (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4), sbOk: (r) => { if (r.error) throw new Error(r.error.message); return r.data; }, isOwner: () => atual.u.dono, precisa: () => Promise.resolve(),
    fonteOuErro: (n, c) => Promise.resolve().then(() => FONTES[n](c || {})).then(N.fonteContrato), fonteRegistrar: (n, f) => { FONTES[n] = f; }, dadosPaginar: () => Promise.resolve([]) };
  vm.createContext(ctx); vm.runInContext(ler("js/fonte-familia.js"), ctx); vm.runInContext(ler("js/fonte-saude.js"), ctx);
  ["js/prov.js", "js/prov-registros.js", "js/prov-saude.js", "js/prov-compras.js", "js/prov-lembretes.js", "js/prov-agenda.js", "js/prov-memorias.js"].forEach((a) => vm.runInContext(ler(a), ctx));
  /* a mesma montagem do cartão (js/hoje.js, hjCardRetro), sem tela */
  const retro = () => Promise.all([ctx.provJanela({ de: dia(-6), ate: HOJE, limite: 200, provedores: ["registros", "saude", "compras", "mercado", "lembretes", "agenda", "memorias"] }),
    ctx.provProximos({ ate: dia(7), limite: 30, provedores: ["agenda", "lembretes"] })]).then(([r, p]) => J(N.retroSemana({ hoje: HOJE, de: dia(-6), eventos: r.eventos, proximos: p.eventos, falhas: r.falhas.concat(p.falhas), provedores: r.provedores })));
  return { ctx, log: b.log, retro, como: (u) => { atual.u = u; } };
}

test("provedor memorias: registra como da casa e compartilhável; momento pela data (com link ao momento) e fotos ADICIONADAS por dia de Brasília, sem lixeira nem arquivo de outro módulo", async () => {
  const a = ambiente(DONO), d = J(a.ctx.provLista().find((x) => x.dominio === "memorias"));
  assert.deepEqual([d.espaco, d.compartilhavel, d.categoria, !!d.exige], ["casa", true, "familia", false]);
  const r = J(await a.ctx.provJanela({ de: dia(-6), ate: HOJE, limite: 50, provedores: ["memorias"] }));
  assert.equal(r.parcial, false);
  const mom = r.eventos.find((e) => e.tipo === "memorias.momento"), mid = r.eventos.find((e) => e.tipo === "memorias.midias");
  assert.deepEqual([mom.titulo, mom.link, mom.resumo, mom.origem], ["Primeiro passo", "#memorias/momento/m1", "Olivia · Sorocaba", "Memórias"]);
  assert.deepEqual([mid.titulo, mid.link, mid.id], ["2 fotos e vídeos adicionados", "#memorias/linha", "memorias:arquivos:dia_" + dia(-1)], "23h30 de Brasília conta no dia certo; lixeira e outro módulo ficam de fora");
  assert.ok(!r.eventos.some((e) => /Antigo|Sem data/.test(e.titulo)));
  const src = ler("js/prov-memorias.js"); assert.ok(!/\.(insert|update|upsert|delete|rpc)\(/.test(src), "só lê"); assert.ok(!/signed|rac-arquivos|functions\.invoke/i.test(src), "nenhuma URL de imagem");
});
test("retrospectiva do DONO pelos provedores: treino, mercado, família, memórias, pendências e próximos; cada item abre o original", async () => {
  const R = await ambiente(DONO).retro();
  assert.equal(R.estado, "ok", JSON.stringify(R.falhas));
  const k = R.secoes.map((s) => s.k); assert.deepEqual(k, ["memorias", "saude", "compras", "familia", "pendencias"]);
  const links = R.secoes.flatMap((s) => s.itens.map((i) => i.link)); assert.ok(links.includes("#saude/treino/11") && links.includes("#olivia") && links.includes("#mercado") && links.includes("#memorias/momento/m1"));
  assert.ok(links.every((l) => /^#/.test(l)), "todo item tem destino no RAC");
  assert.deepEqual(R.proximos.itens.map((i) => i.titulo).sort(), ["Aula: Aula de SQL", "Reunião da escola"].map((t) => t.replace("Aula: ", "")).sort());
});
test("retrospectiva para a FERNANDA (casa): nada do que é privado do dono (relógio, Agenda, lembretes) é consultado nem exibido; o da casa continua", async () => {
  const a = ambiente(FERNANDA), R = await a.retro();
  assert.ok(!a.log.includes("garmin_ativ"), "o relógio nem é consultado");
  const tudo = JSON.stringify(R); for (const t of ["Corrida", "Pagar o IPVA", "Responder avaliação", "Aula de SQL", "treino"]) assert.ok(!tudo.includes(t), t + " vazou");
  assert.deepEqual(R.secoes.map((s) => s.k), ["memorias", "compras", "familia"]); assert.equal(R.proximos.n, 0);
  assert.ok(!R.destaques.some((d) => ["saude", "pendencias", "cumpridos", "proximos"].includes(d.k)));
});
test("retrospectiva com uma fonte fora do ar: parcial, com o nome da fonte, e o resto aparece", async () => {
  const R = await ambiente(DONO, { falhar: { mem_momentos: true } }).retro();
  assert.equal(R.estado, "parcial"); assert.deepEqual(R.falhas, ["Memórias"]); assert.ok(R.secoes.some((s) => s.k === "saude"));
});
test("RAC Hoje: o cartão 'Sua semana' usa os provedores e NUCLEO.retroSemana, tem carregando/vazio/erro/parcial, sem IA, sem leitura direta de tabela e sem escrita; o RAC Hoje segue só do dono", () => {
  const t = ler("js/hoje.js"), f = t.slice(t.indexOf("var HJ_RETRO_MODS"), t.indexOf("  function hjDesenhar(){"));
  for (const r of [/provJanela\(/, /provProximos\(/, /NUCLEO\.retroSemana\(/, /rkEstado\("carregando"/, /rkEstado\("vazio"/, /rkEstado\("erro"/, /rkAlerta\("aviso","Leitura parcial"/, /href:i\.link/, /"prov-memorias"/]) assert.match(f, r);
  assert.ok(!/racIA|SB\.from|SB\.rpc|insert|update\(|upsert|delete\(|localStorage/.test(f), "sem IA, sem tabela direta e sem gravar");
  /* desde 18/12/2026 o cartão é o "semana" do catálogo do dono (Ajustes → Hoje e Início); cada cartão largo é montado dentro de um try */
  assert.match(t, /semana:function\(\)\{return hjCardRetro\(\)\}/, "o cartão 'semana' é a Sua semana");
  assert.match(t, /try\{var el=HJ_LARGOS\[t\.id\]\(x,cx\);if\(el\)corpo\.appendChild\(el\)\}catch\(e\)\{logErro/, "um erro do cartão não derruba a tela");
  assert.match(t, /if\(!isOwner\(\)\)\{root\.appendChild\(h\("div",\{class:"panel"\},h\("p",\{class:"empty",text:"O RAC Hoje é só da conta do dono\."/);
  assert.match(ler("js/app.js"), /"prov-memorias":\["prov"\]/); assert.match(ler("sw.js"), /"\.\/js\/prov-memorias\.js"/);
  assert.match(ler("css/rac.css"), /\.rh-retro-grade\{display:grid;[^}]*minmax\(min\(100%,300px\),1fr\)/, "coluna única no celular, sem rolagem lateral");
});
