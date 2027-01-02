// Testes de autenticação e permissões no Supabase de verdade: sem login, nada pessoal pode ser lido,
// a função "garmin" recusa quem não entrou e a rotina recusa quem não tem a senha dela.
// Usa só a chave pública (a mesma que está no site). Pule com SEM_REDE=1.
import { test } from "node:test";
import assert from "node:assert/strict";

const URL_SB = "https://hofnhbxnfebfnncwxrds.supabase.co", CHAVE = "sb_publishable_kpEqdxunDeIbStJrgxrngg_tNPv6VTL";
const H = { apikey: CHAVE, Authorization: "Bearer " + CHAVE };
const pular = process.env.SEM_REDE === "1";

/* Fase 2 · A6: orcamentos, ia_config, ia_uso, ia_cobranca, notas_fiscais_tentativas e notas_fiscais_situacoes (pessoais com a trava "mfa") faltavam
   aqui; o catálogo da auditoria (supabase/050) exige todas as pessoais nesta lista (tests/seguranca_catalogo.test.mjs) */
for (const t of ["pessoal", "drive_backup", "drive_backup_pedidos", "drive_backup_arquivos", "radar_catalogo", "radar_mudancas", "radar_varreduras", "registros", "medicamentos", "pedidos_rac", "mf_config", "mf_conexoes", "mf_contas", "mf_cartoes", "mf_faturas", "mf_transacoes", "mf_pagamentos_fatura", "mf_saldos", "mf_orcamentos", "mf_compromissos", "mf_compromisso_baixas", "mf_metas", "mf_regras", "mf_sincronizacoes", "mf_alteracoes", "radar_origens", "radar_relacoes", "garmin_dia", "garmin_ativ", "garmin_rotas", "garmin_series", "saude_ia", "inbox_ia", "sinais", "espacos", "espaco_membros", "workspace_paginas", "workspace_versoes", "workspace_pessoal", "captura_itens", "biblioteca_itens", "lugares", "lugares_geocache", "arquivos", "arquivos", "mem_momentos", "mem_midias", "mem_albuns", "mem_album_itens", "erros", "rotina_log", "notas", "itens", "produtos", "mercados", "membros", "lista", "bebe", "push_inscricoes", "rac_segredos", "newsletter_edicoes", "newsletter_avisos", "seguranca_eventos", "pedidos", "pedido_itens", "alimentacao_gastos", "compras_online", "compras_online_itens", "compras_online_docs", "compras_importacoes", "compras_reembolsos", "compras_reembolsos_estornos", "compras_creditos", "compras_creditos_historico", "notas_fiscais", "notas_fiscais_itens", "notas_fiscais_docs", "notas_fiscais_vinculos", "ia_custos", "radar_config", "radar_lojas", "radar_itens", "radar_ofertas", "radar_coletas", "radar_precos", "radar_consultas", "radar_candidatos", "radar_historico", "radar_precos_final", "orcamentos", "ia_config", "ia_uso", "ia_cobranca", "notas_fiscais_tentativas", "notas_fiscais_situacoes", "inbox_contas", "inbox_pastas", "inbox_sincronizacao", "inbox_mensagens_ref", "inbox_credenciais", "inbox_envios", "inbox_regras", "inbox_regras_feitas", "notas_fiscais_entradas", "notas_fiscais_consultas", "compras_revisoes", "conhecimento", "conhecimento_historico"]) {
  test(`sem login não lê a tabela ${t}`, { skip: pular }, async () => {
    const r = await fetch(`${URL_SB}/rest/v1/${t}?select=*&limit=1`, { headers: H });
    const corpo = await r.json().catch(() => null);
    const bloqueado = r.status === 401 || r.status === 403 || r.status === 404 || (Array.isArray(corpo) && corpo.length === 0);
    assert.ok(bloqueado, `${t} respondeu ${r.status}: ${JSON.stringify(corpo).slice(0, 120)}`);
  });
}

test("sem login não grava nada", { skip: pular }, async () => {
  const r = await fetch(`${URL_SB}/rest/v1/pessoal`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ chave: "teste", valor: {} }) });
  assert.ok(r.status >= 400, "inserção sem login foi recusada (" + r.status + ")");
});

for (const bucket of ["familia", "backups", "captura"]) {
  test(`sem login não lista anexos no bucket ${bucket}`, { skip: pular }, async () => {
    const r = await fetch(`${URL_SB}/storage/v1/object/list/${bucket}`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 5 }) });
    const corpo = await r.json().catch(() => null);
    assert.ok(r.status >= 400 || (Array.isArray(corpo) && corpo.length === 0), `${bucket}: cofre de anexos fechado (${r.status})`);
  });
}

test("função garmin recusa quem não fez login", { skip: pular }, async () => {
  const r = await fetch(`${URL_SB}/functions/v1/garmin`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: '{"tipo":"dias"}' });
  assert.equal(r.status, 401);
});

test("rotina recusa senha errada", { skip: pular }, async () => {
  const r = await fetch(`${URL_SB}/functions/v1/garmin`, { method: "POST", headers: { "Content-Type": "application/json", "x-rac-rotina": "senha-errada" }, body: '{"tipo":"rotina"}' });
  assert.ok(r.status === 401 || r.status === 500, "rotina não rodou (" + r.status + ")");
  const j = await r.json().catch(() => ({}));
  assert.ok(!j.ok, "não executou");
});

test("a função só libera o navegador do próprio site (CORS)", { skip: pular }, async () => {
  const origem = async (o) => (await fetch(`${URL_SB}/functions/v1/garmin`, { method: "OPTIONS", headers: { Origin: o, "Access-Control-Request-Method": "POST" } })).headers.get("access-control-allow-origin");
  assert.notEqual(await origem("https://site-estranho.example"), "https://site-estranho.example", "outro site não pode chamar a função pelo navegador");
  assert.notEqual(await origem("https://site-estranho.example"), "*", "sem liberar para qualquer site");
  assert.equal(await origem("https://raynercarvalho.com.br"), "https://raynercarvalho.com.br", "o site continua podendo chamar");
});

// RAC Intelligence: a função rac-ia foi publicada na Fase C (pela CLI, sem a chave da Anthropic): estes testes valem.
const RAC_IA_PUBLICADA = true;
const opIa = { skip: pular, todo: RAC_IA_PUBLICADA ? false : "publicar a função rac-ia (Fase C)" };
test("rac-ia recusa quem não fez login, sem chamar a IA", opIa, async () => {
  const r = await fetch(`${URL_SB}/functions/v1/rac-ia`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Origin: "https://raynercarvalho.com.br" },
    body: JSON.stringify({ versao: 1, modulo: "abastecimento", acao: "abastecimento.interpretar", idempotencia: "teste-sem-login-1", entrada: { texto: "6 litros" } }) });
  assert.equal(r.status, 401);
});
test("rac-ia só libera o navegador do próprio site (CORS)", opIa, async () => {
  const origem = async (o) => (await fetch(`${URL_SB}/functions/v1/rac-ia`, { method: "OPTIONS", headers: { Origin: o, "Access-Control-Request-Method": "POST" } })).headers.get("access-control-allow-origin");
  assert.notEqual(await origem("https://site-estranho.example"), "https://site-estranho.example");
  assert.equal(await origem("https://raynercarvalho.com.br"), "https://raynercarvalho.com.br");
});

// Newsletter: a função rac-newsletter só é chamada pelo agendamento do banco, com a senha da rotina. Ainda não foi
// publicada (docs/newsletter.md): depois de publicar, troque para true e estes testes passam a valer.
const RAC_NEWSLETTER_PUBLICADA = true;
const opNl = { skip: pular, todo: RAC_NEWSLETTER_PUBLICADA ? false : "publicar a função rac-newsletter" };
test("rac-newsletter recusa quem não manda a senha da rotina", opNl, async () => {
  const r = await fetch(`${URL_SB}/functions/v1/rac-newsletter`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: '{"tipo":"rotina"}' });
  assert.equal(r.status, 401);
});
test("rac-newsletter recusa senha errada, sem mandar aviso", opNl, async () => {
  const r = await fetch(`${URL_SB}/functions/v1/rac-newsletter`, { method: "POST", headers: { "Content-Type": "application/json", "x-rac-rotina": "senha-errada" }, body: '{"tipo":"rotina"}' });
  assert.ok(r.status === 401 || r.status === 500, "não rodou (" + r.status + ")");
  assert.ok(!(await r.json().catch(() => ({}))).ok);
});
