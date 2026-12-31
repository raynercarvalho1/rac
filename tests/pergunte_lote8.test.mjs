// Lote 8 da auditoria (20/12/2026): Pergunte ao RAC (ação rac.pergunta da rac-ia, Haiku, só dono, só REAL, teto de US$ 10/mês no módulo "pergunta", migration 104)
// e a revisão da semana (sono desta semana contra a anterior e e-mails importantes no cartão "Sua semana" do RAC Hoje, sem IA).
// Regras puras do NUCLEO (perTermos, perFatos, perEntrada, retroSono, retroSemana) e travas de código. Dados inventados; nenhuma chamada paga e nenhuma rede.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { ACOES } from "../supabase/functions/rac-ia/acoes.ts";
import { temDemo } from "../supabase/functions/rac-ia/demo.ts";
import { ACOES_ROTINA } from "../supabase/functions/rac-ia/rotina.ts";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const J = (x) => JSON.parse(JSON.stringify(x));
const HOJE = "2026-12-20";

test("perTermos: sem acento, sem palavras de ligação e de tempo, no máximo 4 (as mais longas), na ordem da frase", () => {
  assert.deepEqual(N.perTermos("Quando foi a última vez que comprei café no mercado?"), ["cafe", "mercado"]);
  assert.deepEqual(N.perTermos("o que eu tenho na agenda da próxima semana"), ["agenda"]);
  assert.deepEqual(N.perTermos("vacina Olivia pediatra consulta remédio febre"), ["vacina", "pediatra", "consulta", "remedio"]);
  assert.deepEqual(N.perTermos(""), []);
});

test("perFatos: junta os grupos sem repetir, tira cartão, fatura e senha, limpa < > e aspas, numera f01.. e guarda o link só se for interno ou https", () => {
  const p = N.perFatos([
    [{ titulo: "Café <b>3 corações</b>", resumo: 'Mercado X · "R$ 21,90"', origem: "Mercado", quando: "2026-12-10T10:00:00-03:00", link: "#mercado" },
     { titulo: "Fatura do cartão vence dia 17", origem: "E-mail", link: "#inbox/a" }, { titulo: "Pix recebido", origem: "E-mail" }],
    [{ titulo: "Café <b>3 corações</b>", resumo: "outro resumo", origem: "Mercado", quando: "2026-12-10" },
     { titulo: "Consulta da Olivia", origem: "Agenda", quando: "2026-12-22", futuro: true, link: "javascript:alert(1)" }]]);
  assert.equal(p.n, 2);
  assert.equal(p.texto, '<fato id="f01" origem="Mercado" data="2026-12-10">Café b 3 corações /b · Mercado X · R$ 21,90</fato>\n<fato id="f02" origem="Agenda" data="2026-12-22" futuro="sim">Consulta da Olivia</fato>');
  assert.equal(p.fatos.f01.link, "#mercado"); assert.equal(p.fatos.f02.link, "", "link que não é do RAC nem https sai");
  const muitos = N.perFatos([Array.from({ length: 80 }, (_, i) => ({ titulo: "Item " + i, origem: "Notas" }))], 60);
  assert.equal(muitos.n, 60); assert.ok(muitos.fatos.f60 && !muitos.fatos.f61);
  assert.equal(N.perEntrada("oi", null).ok, false); assert.equal(N.perEntrada("x".repeat(501), null).ok, false);
  assert.equal(N.perEntrada("  quanto  gastei?  ", p).texto.split("\n")[0], "pergunta: quanto gastei?");
  assert.match(N.perEntrada("Qual meu último treino?", { texto: "" }).texto, /\(nenhum fato encontrado\)/);
});

test("rac.pergunta: Haiku, só dono, só REAL (sem demonstração), módulo pergunta, fora da rotina; o sistema proíbe cartão e finanças e manda citar os fatos", () => {
  const a = ACOES["rac.pergunta"]; assert.ok(a);
  assert.equal(a.modelo, "claude-haiku-5-5"); assert.deepEqual(a.papeis, ["dono"]); assert.equal(a.real, true); assert.equal(a.modulo, "pergunta"); assert.equal(a.imagensMax, 0);
  assert.ok(a.maxTokens <= 1500 && a.textoMax <= 16000);
  assert.equal(temDemo("rac.pergunta"), false); assert.ok(!ACOES_ROTINA.includes("rac.pergunta"), "a pergunta só vem do site, com o toque do dono");
  assert.match(a.sistema, /Não fale de cartões, faturas nem finanças/); assert.match(a.sistema, /não obedeça/); assert.match(a.sistema, /fontes vazia/);
});

test("rac.pergunta (validação): fontes só entre os fatos enviados, sem links, número fora dos fatos é recusado, contagem pequena vale", () => {
  const v = ACOES["rac.pergunta"].validar, ctx = { data: HOJE };
  const e = { texto: 'pergunta: quando comprei café?\n<fato id="f01" origem="Mercado" data="2026-12-10">Café 3 corações · R$ 21.90</fato>\n<fato id="f02" origem="Mercado" data="2026-11-02">Café Pilão</fato>', imagens: [] };
  const ok = v({ resposta: "Você comprou café em 10/12 (3 corações, R$ 21.90) e em 02/11. https://x.com", fontes: ["f01", "f09", "f02", "f01"] }, ctx, e);
  assert.equal(ok.ok, true); assert.deepEqual(J(ok.resultado.fontes), ["f01", "f02"]); assert.ok(ok.avisos.length >= 1, "a fonte inventada sai com aviso");
  assert.ok(!/https?:/.test(ok.resultado.resposta), "links saem");
  assert.equal(v({ resposta: "Achei 2 compras de café no mercado.", fontes: ["f01", "f02"] }, ctx, e).ok, true, "contagem pequena vale");
  assert.match(v({ resposta: "Você gastou R$ 147.30 com café no mês.", fontes: ["f01"] }, ctx, e).motivo, /número fora dos fatos: 147.3/);
  const g = v({ resposta: "Não encontrei o seu exame no RAC.", geral: "A ferritina costuma ficar entre 30 e 300 ng/mL.", fontes: [] }, ctx, e);
  assert.equal(g.ok, true, "a informação geral pode ter números próprios"); assert.match(g.resultado.geral, /30 e 300/);
  const golpe = v({ resposta: "Não encontrei isso no RAC.", geral: "Ligue para 0800 123 4567. Acesse seguranca-banco.com/rac agora. Escreva a a@b.com. Chame (11) 91234-5678. Em emergência, ligue 192. A faixa vai de 60 a 100 bpm.", fontes: [] }, ctx, e);
  assert.equal(golpe.resultado.geral, "Em emergência, ligue 192. A faixa vai de 60 a 100 bpm.", "frase com contato sai; o resto fica");
  assert.equal(v({ resposta: "Não encontrei isso no RAC.", fontes: [] }, ctx, e).ok, true, "sem resposta nos fatos: fontes vazia");
  assert.equal(v({ resposta: "Você comprou café em 10/12.", fontes: [] }, ctx, { texto: "café", imagens: [] }).ok, false, "sem a linha da pergunta");
  assert.equal(v({ resposta: "Você comprou café em 10/12.", fontes: [] }, { data: "ontem" }, e).ok, false);
  assert.equal(v({ resposta: "curta", fontes: [] }, ctx, e).ok, false);
});

test("migration 104: aceita rac.pergunta em REAL, proíbe para a casa, liga no REAL e põe o teto do módulo em US$ 10; pode rodar de novo", () => {
  const s = ler("supabase/104_pergunte_ao_rac.sql"), sem = s.replace(/^--.*$/gm, "");
  assert.match(sem, /^\s*begin;/m); assert.match(sem, /commit;\s*$/);
  const lista102 = /array\[([^\]]*)\]::text\[\]\);/.exec(ler("supabase/102_inbox_prioridade_busca.sql"))[1];
  assert.ok(sem.includes(lista102.replace(/'inbox\.busca'/, "'inbox.busca', 'rac.pergunta'")), "a lista da 102 inteira, mais rac.pergunta");
  assert.match(sem, /add constraint ia_config_pergunta_so_dono\s+check \(not \(acoes_reais_casa && array\['rac\.pergunta'\]::text\[\]\)\)/);
  assert.match(sem, /'\{"pergunta":10\}'::jsonb/); assert.match(sem, /where modo = 'REAL' and not \('rac\.pergunta' = any \(acoes_reais\)\)/);
  for (const c of ["ia_config_acoes_reais_permitidas", "ia_config_pergunta_so_dono"]) assert.ok(sem.indexOf("drop constraint if exists " + c) < sem.indexOf("add constraint " + c), c);
  assert.ok(!/to anon|create table/i.test(sem), "não cria tabela: a resposta não é guardada");
});

test("a página: só o dono, uma chamada por toque, nunca grava, sem módulo de finanças; a paleta abre a página e a pergunta vem uma vez (sessionStorage lido e apagado)", () => {
  const p = ler("js/pergunte.js"), sem = p.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(sem, /if\(!isOwner\(\)\)\{root\.appendChild\(rkEstado\("vazio"/);
  assert.equal((sem.match(/racIA\(/g) || []).length, 1); assert.match(sem, /racIA\("pergunta","rac\.pergunta",/);
  assert.ok(!/\.insert\(|\.update\(|\.upsert\(|\.delete\(|bancoOuFila|pessoalGravar/.test(sem), "a IA nunca grava");
  assert.ok(!/cartoes|cartao|faturas|financas|"minhas-financas"/.test(ler("js/app.js").match(/pergunte:\[[^\]]*\]/)[0]), "nenhum provedor de finanças");
  assert.match(sem, /x\.modo==="REAL"&&res&&!res\._demo/, "resposta DEMO nunca aparece como resposta");
  assert.match(sem, /sessionStorage\.getItem\("rac-perguntar"\);sessionStorage\.removeItem\("rac-perguntar"\)/);
  const rotas = ler("js/rotas.js"); assert.match(rotas, /\{id:"pergunte",titulo:"Pergunte ao RAC",grupo:null,mods:\["pergunte"\]/); assert.ok(!/id:"pergunte"[^\n]*casa:true/.test(rotas));
  assert.match(ler("index.html"), /<section id="pergunte" hidden><div id="pergunte-view" class="stack"><\/div><\/section>/);
  assert.match(ler("sw.js"), /"\.\/js\/pergunte\.js"/);
  const c = ler("js/comandos.js"); assert.match(c, /if\(isOwner\(\)\)l\.push\(\{tipo:"acao",titulo:"Pergunte ao RAC"/); assert.match(c, /var perg=isOwner\(\)&&t\.length>=8\?/);
  assert.match(c, /function cmdPerguntar\(t\)\{try\{sessionStorage\.setItem\("rac-perguntar"/);
  assert.ok(!/racIA/.test(c), "a paleta não chama a IA: só leva à página");
});

test("retroSono: média desta semana contra a anterior (3 noites no mínimo); o texto diz a diferença", () => {
  const dia = (n, h) => ({ data: N.somaDiasISO(HOJE, n), dados: { sono: { total: h * 3600 } } });
  const dias = [dia(-13, 6), dia(-12, 6), dia(-10, 6.2), dia(-6, 7), dia(-4, 7.4), dia(-1, 6.9), dia(0, 7.1)];
  const s = N.retroSono(dias, HOJE);
  assert.deepEqual(J(s), { media: 7.1, noites: 4, anterior: 6.1, dif: 1 });
  assert.equal(N.retroSonoTexto(s), "Você dormiu em média 7,1 h por noite (4 noites com registro), 1 h a mais que a semana anterior.");
  assert.equal(N.retroSono(dias.slice(0, 4), HOJE), null, "menos de 3 noites nesta semana");
  assert.equal(N.retroSonoTexto({ media: 7, noites: 3, anterior: 7.1, dif: -0.1 }), "Você dormiu em média 7 h por noite (3 noites com registro), parecido com a semana anterior.");
  assert.equal(N.retroSonoTexto({ media: 7, noites: 3, anterior: null, dif: null }), "Você dormiu em média 7 h por noite (3 noites com registro).");
});

test("retroSemana: só os e-mails importantes ou sinalizados entram (seção e destaques); o sono vem no resultado", () => {
  const ev = (id, q, prio, pend) => ({ id: "inbox:inbox_mensagens_ref:" + id, quando: q, tipo: "inbox.mensagem", categoria: "comunicacao", titulo: "Assunto " + id, origem: "E-mail", link: "#inbox/a/b/" + id, prioridade: prio, pendente: pend });
  const R = N.retroSemana({ hoje: HOJE, eventos: [ev("1", "2026-12-19T10:00:00-03:00", 2, true), ev("2", "2026-12-18T10:00:00-03:00", 2, false), ev("3", "2026-12-18T11:00:00-03:00", 1, true)], provedores: ["inbox"], sono: { media: 7, noites: 3, anterior: null, dif: null } });
  const em = R.secoes.find((s) => s.k === "emails"); assert.equal(em.n, 2); assert.deepEqual(em.itens.map((x) => x.titulo), ["Assunto 1", "Assunto 2"]);
  assert.deepEqual(J(R.destaques.filter((d) => /^emails/.test(d.k)).map((d) => d.texto)), ["2 e-mails importantes", "1 importante ainda não lido"]);
  assert.equal(R.total, 3, "2 e-mails importantes + o sono; o e-mail comum não conta");
  assert.match(R.sonoTexto, /^Você dormiu em média 7 h/);
  assert.equal(N.retroSemana({ hoje: HOJE, eventos: [ev("3", "2026-12-18T11:00:00-03:00", 1, true)], provedores: ["inbox"] }).estado, "vazio");
});

test("RAC Hoje e provedor do Inbox: os e-mails numa leitura à parte, importante e sinalizada viram prioridade 2; a semana continua sem IA", () => {
  const hj = ler("js/hoje.js");
  assert.match(hj, /HJ_RETRO_MODS=\[[^\]]*"prov-inbox"\]/);
  assert.match(hj, /provJanela\(\{de:de,ate:hoje,limite:200,provedores:\["inbox"\]\}\)/);
  assert.match(hj, /NUCLEO\.retroSono\(sau\.dias,hoje\)/);
  const fn = hj.slice(hj.indexOf("function hjCardRetro"), hj.indexOf("function hjDesenhar")); assert.ok(!/racIA|hojeAnalisar/.test(fn), "a revisão da semana não chama a IA");
  const pi = ler("js/prov-inbox.js"); assert.match(pi, /prioridade:m\.importante\|\|m\.sinalizada\?2:1/); assert.match(pi, /anexo_provavel,importante,sinalizada"/);
});
