// Lote 6 da auditoria (20/12/2026): experiência. Paleta de comandos (⌘K, "/" e a lupa do topo), número no ícone do app,
// aviso de sem internet, entrada suave da página e login no padrão RAC Tech.
// Regra pura (NUCLEO.cmdFiltrar) e travas de código: a paleta só navega e abre telas; a única escrita é "Pôr na Lista" pela fila de sempre;
// a busca no conteúdo é só do dono e carregada sob demanda; nada de IA.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const tit = (l) => l.map((x) => x.titulo);
const PAGS = [{ titulo: "Lista de compras" }, { titulo: "Central de Compras", palavras: "mercado notas" }, { titulo: "Remédios em casa" }, { titulo: "Saúde" }, { titulo: "Inbox", palavras: "email e-mail" }];

test("cmdFiltrar: sem texto devolve na ordem até o limite; com texto, cada palavra é começo de palavra do título ou dos extras, sem acento", () => {
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "", 3)), ["Lista de compras", "Central de Compras", "Remédios em casa"]);
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "remedio")), ["Remédios em casa"], "sem acento acha com acento");
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "SAUDE")), ["Saúde"]);
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "ompras")), [], "só começo de palavra, nunca meio");
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "lis com")), ["Lista de compras"], "todas as palavras precisam casar");
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "email")), ["Inbox"], "as palavras extras também contam");
});

test("cmdFiltrar: título que começa com o texto vem antes de palavra do meio, que vem antes dos extras; empate mantém a ordem", () => {
  assert.deepEqual(tit(N.cmdFiltrar(PAGS, "compras")), ["Lista de compras", "Central de Compras"], "empate (palavra do meio): ordem original");
  assert.deepEqual(tit(N.cmdFiltrar([{ titulo: "Notas da casa" }, { titulo: "Central", palavras: "notas" }, { titulo: "Minhas notas" }], "notas")), ["Notas da casa", "Minhas notas", "Central"]);
  assert.deepEqual(N.cmdFiltrar(null, "x"), [], "lista ausente: vazio, sem erro");
});

test("a paleta só navega e abre telas: a única escrita é a Lista pela fila; sem IA; busca no conteúdo só do dono e sob demanda", () => {
  const c = ler("js/comandos.js");
  assert.equal((c.match(/bancoOuFila\(/g) || []).length, 1, "uma só escrita");
  assert.match(c, /bancoOuFila\(\{t:"lista",acao:"insert"/);
  assert.doesNotMatch(c, /racIA|SB\.from|\.insert\(|\.update\(|\.delete\(|\.upsert\(/, "nada de IA nem de gravação direta");
  assert.match(c, /if\(!isOwner\(\)\|\|t\.length<2\)\{cmdMontar\(\);return\}/, "a casa não busca no conteúdo");
  assert.match(c, /precisa\(\["busca"\]\)\.then\(function\(\)\{return buscaRapida\(t\)\}\)/);
  assert.match(c, /if\(vez!==CMD\.vez\|\|!CMD\.aberto\)return/, "resposta velha é ignorada");
  assert.match(c, /isOwner\(\)&&t\.length>=2\)fixos\.push\(\{tipo:"acao",titulo:"Buscar/, "'Buscar em tudo' só para o dono");
  assert.match(c, /isOwner\(\)\)l\.push\(\{tipo:"acao",titulo:"Capturar ou adicionar"/, "Capturar ou adicionar (Central de Ações do +) só para o dono");
  assert.match(c, /#side a\.it\[href\^='#'\]/, "as páginas vêm do menu que a pessoa vê");
  assert.match(c, /camadaAbrir\(/, "o gesto de voltar do celular fecha a paleta");
  assert.match(c, /role:"dialog","aria-modal":"true"/); assert.match(c, /role:"combobox"/); assert.match(c, /role:"listbox"/);
});

test("atalhos: ⌘K/Ctrl+K, '/' fora de campo e a lupa do topo abrem a paleta; só com papel conhecido; carrega sob demanda", () => {
  const a = ler("js/app.js");
  assert.match(a, /function cmdChamar\(e\)\{if\(!PAPEL\)return;/);
  assert.match(a, /\(e\.metaKey\|\|e\.ctrlKey\)&&k==="k"\)\{cmdChamar\(e\)/);
  assert.match(a, /k==="\/"&&!campo&&/);
  assert.match(a, /\$\("#buscabtn"\)\.addEventListener\("click",function\(e\)\{if\(e\.metaKey\|\|e\.ctrlKey\|\|e\.shiftKey\)return;cmdChamar\(e\)\}\)/);
  assert.match(a, /comandos:\["kit"\]/, "MOD_DEPS da paleta");
  assert.match(ler("sw.js"), /"\.\/js\/comandos\.js"/, "a paleta vai no cache do app (abre sem internet)");
});

test("número no ícone do app: o mesmo total da Entrada, no login e na volta ao app; erro na leitura não zera", () => {
  const a = ler("js/app.js"), ini = a.indexOf("/*BARRA-INBOX*/"), fim = a.indexOf("/*FIM-BARRA-INBOX*/"), b = a.slice(ini, fim);
  assert.match(b, /var n=NUCLEO\.inbContadorBarra\(l\);inboxBarraMostrar\(n\);appSelo\(n\)\},function\(\)\{inboxBarraMostrar\(0\)\}/, "o erro só esconde o selo da barra");
  assert.match(b, /function appSelo\(n\)\{try\{if\(typeof navigator==="undefined"\)return;var f=n>0\?navigator\.setAppBadge:navigator\.clearAppBadge/);
  assert.match(a, /if\(typeof inboxBarraAtualizar==="function"\)inboxBarraAtualizar\(\);/, "a volta ao app reconta");
});

test("sem internet: aviso discreto ligado aos eventos online/offline; entrada da página só quando a página muda", () => {
  const a = ler("js/app.js"), css = ler("css/rac.css");
  assert.match(a, /window\.addEventListener\("online",redeAviso\);window\.addEventListener\("offline",redeAviso\);redeAviso\(\);/);
  assert.match(a, /id:"semrede",class:"semrede",role:"status"/);
  assert.match(a, /if\(!mudou\|\|ROTA_REFRESH\)return;/, "o redesenho automático não anima");
  assert.match(css, /@keyframes rota-entra\{from\{opacity:0\}to\{opacity:1\}\}/, "só opacidade (transform deslocaria os elementos fixos)");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\{\.rota-entra\{animation:none\}\}/);
  assert.match(css, /\.semrede\[hidden\]\{display:none\}/);
});

test("login RAC Tech: marca no lugar do cadeado e tokens próprios no claro e no escuro", () => {
  const html = ler("index.html"), css = ler("css/rac.css");
  assert.match(html, /<div class="gate-marca" aria-hidden="true"><svg class="rt-sinal"/);
  assert.match(css, /--rac-gate-fonte:/, "fonte do login (Inter, igual nos dois temas)");
  for (const t of ["--rac-gate-card", "--rac-gate-acento", "--rac-gate-botao"]) assert.ok((css.match(new RegExp(t + ":", "g")) || []).length >= 3, t + " no claro, no escuro automático e no escuro escolhido");
  assert.match(css, /html:not\(\.logado\) \.bgimg\{display:none\}/);
});
