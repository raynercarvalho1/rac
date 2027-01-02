// Central de Segurança sem rede e sem banco: o SQL 022 (trava da 2ª etapa, histórico, auditoria), a página e a integração
// com o login, as rotas e o service worker, e as regras de produção (nada apagado, nada sobrescrito sem pedir, garmin intocada).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { registro, rota } from "./_rotas.mjs";   // registro de rotas e do menu (js/rotas.js, Fase 2 · A3)

const raiz = new URL("../", import.meta.url);
const ler = (a) => fs.readFileSync(new URL(a, raiz), "utf8");
createRequire(import.meta.url)("../nucleo.js");
const N = globalThis.RACnucleo;
const sql = ler("supabase/022_seguranca.sql"), seg = ler("js/seguranca.js"), app = ler("js/app.js"), sis = ler("js/sistema.js");
/* tabelas que os .sql criam, menos as que não são de ninguém (preços da IA), que o site nem enxerga (segredos do servidor) ou o catálogo da
   auditoria (050, Fase 2 · A6: nenhum privilégio para o site; tests/seguranca_catalogo.test.mjs) */
const todasSql = fs.readdirSync(new URL("supabase/", raiz)).filter((f) => /^\d{3}_.*\.sql$|^schema\.sql$/.test(f)).map((f) => ler("supabase/" + f)).join("\n");
const tabelas = [...new Set([...todasSql.matchAll(/create table if not exists public\.([a-z_]+)/g)].map((m) => m[1]))].filter((t) => !["ia_precos", "rac_segredos", "seguranca_catalogo"].includes(t));
const listaMfa = (txt) => [...(/foreach t in array array\[([\s\S]*?)\] loop/.exec(txt) || [, ""])[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);

test("022: aplicado em produção em 31/10/2026 (sem a marca de pendente) e pode rodar de novo", () => {
  assert.ok(!/^-- status: pendente/.test(sql), "o 022 já rodou: tests/banco.test.mjs confere as funções e a tabela no banco");
  for (const m of sql.matchAll(/create policy "([^"]+)" on ([a-z_.]+\.[a-z_]+) /g)) assert.ok(sql.includes(`drop policy if exists "${m[1]}" on ${m[2]};`), `política ${m[1]} sem drop antes`);
  assert.match(sql, /drop policy if exists "mfa" on public\.%I/);
  assert.match(sql, /create table if not exists public\.seguranca_eventos/);
  assert.ok(!/^\s*(delete|update|truncate|drop table|alter table [^\n]* drop column)\b/im.test(sql), "não apaga nem altera dado existente");
  assert.ok(!/insert into auth\.|auth\.mfa_factors\s*\(|mfa\.enroll/i.test(sql), "não liga MFA para ninguém");
});

test("022: a trava da 2ª etapa cobre todas as tabelas pessoais e os cofres, como política restritiva", () => {
  const cobertas = listaMfa(sql), sql33 = ler("supabase/033_seguranca_compras_fiscal.sql"), cobertas33 = listaMfa(sql33);
  /* a 037 (Lote 1.5) cria as próprias tabelas e aplica a trava "mfa" no mesmo laço; seguranca_estado() ainda não as audita (entra na implementação) */
  const cobertas37 = listaMfa(ler("supabase/037_notas_fiscais_foto_pdf.sql"));
  assert.deepEqual(cobertas37, ["notas_fiscais_tentativas", "notas_fiscais_situacoes"]);
  /* a 043 (Radar de Preços) também aplica a trava "mfa" no próprio laço e recria seguranca_estado() com as suas seis tabelas */
  const cobertas43 = listaMfa(ler("supabase/043_radar_precos.sql"));
  assert.deepEqual(cobertas43, ["radar_config", "radar_lojas", "radar_itens", "radar_ofertas", "radar_coletas", "radar_precos"]);
  /* a 048 (Radar: descoberta e orçamento) aplica a trava "mfa" no próprio laço e recria seguranca_estado() com as suas três tabelas */
  const cobertas48 = listaMfa(ler("supabase/048_radar_descoberta.sql"));
  assert.deepEqual(cobertas48, ["radar_consultas", "radar_candidatos", "radar_historico"]);
  /* a 051 (RAC Inbox I1) aplica a trava "mfa" no próprio laço; a auditoria dela é o catálogo da 050 (a 051 se inclui nele), não a lista fixa */
  const cobertas52 = listaMfa(ler("supabase/052_inbox_cofre.sql")); assert.deepEqual(cobertas52, ["inbox_credenciais"]);   // a 052 (custódia no Vault) aplica a trava na própria tabela de ponteiros
  const cobertas56 = listaMfa(ler("supabase/056_inbox_envios.sql")); assert.deepEqual(cobertas56, ["inbox_envios"]);   // a 056 (controle de envio, I3) aplica a trava na própria tabela
  const cobertas59 = listaMfa(ler("supabase/059_central_fiscal_entrada_unica.sql")); assert.deepEqual(cobertas59, ["notas_fiscais_entradas"]);   // a 059 (confirmação única da Central Fiscal) aplica a trava na própria tabela
  const cobertas60 = listaMfa(ler("supabase/060_central_fiscal_rotinas.sql")); assert.deepEqual(cobertas60, ["notas_fiscais_consultas"]);   // a 060 (rotinas da Central Fiscal) aplica a trava na tabela das consultas oficiais
  const cobertas62 = listaMfa(ler("supabase/062_conhecimento.sql")); assert.deepEqual(cobertas62, ["conhecimento", "conhecimento_historico"]);   // a 062 (RAC Knowledge)
  const cobertas65 = listaMfa(ler("supabase/065_garmin_rotas.sql")); assert.deepEqual(cobertas65, ["garmin_rotas"]);   // a 065 (rotas do mapa geral, Lote 3)
  const cobertas98 = listaMfa(ler("supabase/098_garmin_series.sql")); assert.deepEqual(cobertas98, ["garmin_series"]);   // a 098 (séries de força, Saúde Lote 2) aplica a trava no próprio laço
  const cobertas99 = listaMfa(ler("supabase/099_saude_ia.sql")); assert.deepEqual(cobertas99, ["saude_ia"]);   // a 099 (IA da Saúde, Lote 3) aplica a trava no próprio laço
  const cobertas100 = listaMfa(ler("supabase/100_inbox_ia.sql")); assert.deepEqual(cobertas100, ["inbox_ia"]);   // a 100 (IA do Inbox, Evolução Lote 3) aplica a trava no próprio laço
  const cobertas67 = /create policy "mfa" on public\.sinais as restrictive/.test(ler("supabase/067_monitor_sinais.sql")) ? ["sinais"] : [];   // a 067 (sinais do Monitor, M3 e M4) cria a trava direto, sem laço
  assert.deepEqual(cobertas67, ["sinais"]);
  const cobertas70 = listaMfa(ler("supabase/070_espacos_e_workspace.sql")); assert.deepEqual(cobertas70, ["espacos", "espaco_membros", "workspace_paginas", "workspace_versoes", "workspace_pessoal"]);   // a 070 (Lote 1 do novo RAC) aplica a trava no próprio laço
  const cobertas73 = listaMfa(ler("supabase/073_lugares.sql")); assert.deepEqual(cobertas73, ["lugares", "lugares_geocache"]);   // a 073 (Lote 6 do novo RAC: Mapa e Lugares) aplica a trava no próprio laço
  const cobertas77 = listaMfa(ler("supabase/077_memorias_catalogo_localidades.sql")); assert.deepEqual(cobertas77, ["localidades_estados", "localidades_municipios"]); // 077 aplica MFA ao catálogo estático
  const cobertas74 = listaMfa(ler("supabase/074_memorias.sql")); assert.deepEqual(cobertas74, ["arquivos", "mem_momentos", "mem_midias", "mem_albuns", "mem_album_itens"]);   // a 074 (RAC Memórias) aplica a trava no próprio laço
  const cobertas71 = listaMfa(ler("supabase/071_captura_biblioteca.sql")); assert.deepEqual(cobertas71, ["captura_itens", "biblioteca_itens"]);   // a 071 (Lote 4 do novo RAC: Captura e Biblioteca) aplica a trava no próprio laço
  const cobertas90 = /create policy "mfa" on public\.medicamentos as restrictive/.test(ler("supabase/090_medicamentos.sql")) ? ["medicamentos"] : [];   // a 090 (Remédios em casa) cria a trava direto, sem laço
  assert.deepEqual(cobertas90, ["medicamentos"]);
  const cobertas116 = listaMfa(ler("supabase/116_viagens.sql")); assert.deepEqual(cobertas116, ["viagens", "viagens_precos", "viagens_custos", "viagens_silencio", "viagens_uso"]);   // a 116 (Viagens) aplica a trava no próprio laço
  const cobertas120 = /create policy "mfa" on public\.viagens_destinos as restrictive/.test(ler("supabase/120_viagens_feriados.sql")) ? ["viagens_destinos"] : [];   // a 120 (feriados de Viagens) cria a trava direto, sem laço
  assert.deepEqual(cobertas120, ["viagens_destinos"]);
  const cobertas121 = listaMfa(ler("supabase/121_backup_no_drive.sql")); assert.deepEqual(cobertas121, ["drive_backup", "drive_backup_pedidos"]);   // a 121 (backup no Google Drive) aplica a trava no próprio laço
  const cobertas122 = /create policy "mfa" on public\.drive_backup_arquivos as restrictive/.test(ler("supabase/122_drive_salva_tudo.sql")) ? ["drive_backup_arquivos"] : [];   // a 122 (o Drive salva tudo) cria a trava direto, sem laço
  assert.deepEqual(cobertas122, ["drive_backup_arquivos"]);
  const cobertas123 = listaMfa(ler("supabase/123_inbox_regras.sql")); assert.deepEqual(cobertas123, ["inbox_regras", "inbox_regras_feitas"]);   // a 123 (regras de e-mail) aplica a trava no próprio laço
  const cobertas96 = /create policy "mfa" on public\.notif_registro as restrictive/.test(ler("supabase/096_central_notificacoes.sql")) ? ["notif_registro"] : [];   // a 096 (Central de Notificações) cria a trava direto, sem laço
  assert.deepEqual(cobertas96, ["notif_registro"]);
  const cobertas97 = /create policy "mfa" on public\.pedidos_rac as restrictive/.test(ler("supabase/097_pedidos_rac.sql")) ? ["pedidos_rac"] : [];   // a 097 (Pedidos ao RAC) cria a trava direto, sem laço
  assert.deepEqual(cobertas97, ["pedidos_rac"]);
  const cobertas103 = /create policy "mfa" on public\.compras_revisoes as restrictive/.test(ler("supabase/103_compras_integridade.sql")) ? ["compras_revisoes"] : [];   // a 103 (integridade da Central de Compras) cria a trava direto, sem laço
  assert.deepEqual(cobertas103, ["compras_revisoes"]);
  /* a 091 (Minhas Finanças, só do dono) tem três laços: o da trava é o que cria a política "mfa" (os outros ligam gatilhos) */
  const cobertas91 = [...((/foreach t in array array\[([^\]]*)\] loop(?:(?!foreach)[\s\S])*?create policy "mfa"/.exec(ler("supabase/091_minhas_financas.sql")) || [, ""])[1]).matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(cobertas91, ["mf_config", "mf_conexoes", "mf_contas", "mf_cartoes", "mf_faturas", "mf_transacoes", "mf_pagamentos_fatura", "mf_saldos", "mf_orcamentos", "mf_compromissos", "mf_compromisso_baixas", "mf_metas", "mf_regras", "mf_sincronizacoes", "mf_alteracoes"]);
  const cobertas93 = listaMfa(ler("supabase/093_radar_entrega1.sql")); assert.deepEqual(cobertas93, ["radar_origens", "radar_relacoes"]);   // a 093 (Radar de Preços, Entrega 1) aplica a trava no próprio laço
  const cobertas124 = listaMfa(ler("supabase/124_radar_vigia.sql")); assert.deepEqual(cobertas124, ["radar_catalogo", "radar_mudancas", "radar_varreduras"]);   // a 124 (vigia de preços) aplica a trava no próprio laço
  const cobertas94 = listaMfa(ler("supabase/094_radar_entrega2.sql")); assert.deepEqual(cobertas94, ["radar_alertas"]);   // a 094 (Radar de Preços, Entrega 2) idem
  const cobertas51 = listaMfa(ler("supabase/051_inbox_fundacao.sql"));
  assert.deepEqual(cobertas51, ["inbox_contas", "inbox_pastas", "inbox_sincronizacao", "inbox_mensagens_ref"]);
  /* o 022 é histórico e não muda: as tabelas das migrations 030 a 032 são cobertas pelo 033 e as da 037 por ela mesma */
  for (const t of tabelas) if (t !== "seguranca_eventos") assert.ok(cobertas124.includes(t) || cobertas123.includes(t) || cobertas122.includes(t) || cobertas121.includes(t) || cobertas120.includes(t) || cobertas116.includes(t) || cobertas103.includes(t) || cobertas100.includes(t) || cobertas99.includes(t) || cobertas98.includes(t) || cobertas91.includes(t) || cobertas93.includes(t) || cobertas94.includes(t) || cobertas.includes(t) || cobertas33.includes(t) || cobertas37.includes(t) || cobertas43.includes(t) || cobertas48.includes(t) || cobertas51.includes(t) || cobertas52.includes(t) || cobertas56.includes(t) || cobertas59.includes(t) || cobertas60.includes(t) || cobertas62.includes(t) || cobertas65.includes(t) || cobertas67.includes(t) || cobertas70.includes(t) || cobertas71.includes(t) || cobertas73.includes(t) || cobertas74.includes(t) || cobertas77.includes(t) || cobertas90.includes(t) || cobertas96.includes(t) || cobertas97.includes(t), `${t} sem a trava da 2ª etapa no 022, no 033, na 037, na 043, na 048, na 051, na 052, na 056, na 059, na 060, na 062 nem na 070`);
  assert.match(sql, /create policy "mfa" on public\.%I as restrictive for all to authenticated using \(\(select public\.rac_aal_ok\(\)\)\) with check \(\(select public\.rac_aal_ok\(\)\)\)/);
  assert.match(sql, /create policy "mfa" on public\.seguranca_eventos as restrictive/);
  assert.match(sql, /create policy "mfa cofres" on storage\.objects as restrictive[\s\S]*'familia', 'backups'/);
  /* a conferência de dentro do banco olha a mesma lista (mais o histórico) */
  const audit = [...(/pessoais text\[\] := array\[([\s\S]*?)\];/.exec(sql)[1].matchAll(/'([a-z_]+)'/g))].map((m) => m[1]);
  assert.deepEqual(audit, [...cobertas, "seguranca_eventos"]);
  /* e a auditoria do 033 olha a lista do 022 mais as tabelas novas */
  const audit33 = [...(/pessoais text\[\] := array\[([\s\S]*?)\];/.exec(sql33)[1].matchAll(/'([a-z_]+)'/g))].map((m) => m[1]);
  assert.deepEqual(audit33, [...cobertas, ...cobertas33, "seguranca_eventos"]);
});

test("022: rac_aal_ok só deixa sem código quem não tem fator confirmado; funções fechadas para quem não entrou", () => {
  const f = /create or replace function public\.rac_aal_ok\(\)[\s\S]*?\$\$;/.exec(sql)[0];
  assert.match(f, /security definer set search_path = ''/);
  assert.match(f, /auth\.jwt\(\)->>'aal'\), 'aal1'\) = 'aal2'/);
  assert.match(f, /not exists \(select 1 from auth\.mfa_factors f where f\.user_id = \(select auth\.uid\(\)\) and f\.status = 'verified'\)/);
  for (const fn of ["rac_aal_ok", "seguranca_estado"]) {
    assert.match(sql, new RegExp(`revoke all on function public\\.${fn}\\(\\) from public, anon;`));
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}\\(\\) to authenticated;`));
  }
  assert.match(/create or replace function public\.seguranca_estado\(\)[\s\S]*?end \$\$;/.exec(sql)[0], /if \(select auth\.uid\(\)\) is null then raise exception/);
});

test("022: o histórico de segurança só acrescenta, só a própria conta lê, e o visitante não vê nada", () => {
  assert.match(sql, /alter table public\.seguranca_eventos enable row level security/);
  assert.match(sql, /revoke all on public\.seguranca_eventos from anon, authenticated;\r?\ngrant select, insert on public\.seguranca_eventos to authenticated;/);
  assert.ok(!/grant[^;]*(update|delete)[^;]*seguranca_eventos/i.test(sql), "ninguém altera nem apaga o histórico pelo site");
  assert.match(sql, /for select to authenticated using \(user_id = auth\.uid\(\)\)/);
  assert.match(sql, /for insert to authenticated\s+with check \(user_id = auth\.uid\(\)/);
  assert.match(ler("tests/seguranca.test.mjs"), /"seguranca_eventos"/, "a tabela nova está no teste de segurança com o banco");
});

test("backup: as tabelas do site são as do núcleo e cobrem o backup do servidor; o que é segredo ou interno fica fora", () => {
  const nomes = N.SEG_TABELAS.map((d) => d.t);
  assert.match(sis, /var BKP_TABELAS=NUCLEO\.SEG_TABELAS\.map/);
  /* desde a 105 o servidor não tem lista própria: segue seguranca_catalogo.backup (o mesmo de SEG_TABELAS, conferido em seguranca_catalogo), menos mf_* e inbox_* */
  const g = ler("supabase/functions/garmin/index.ts");
  assert.match(g, /adm\.rpc\("rac_backup_tabelas"/); assert.ok(!/for \(const t of \["/.test(g), "nenhuma lista fixa de tabelas");
  for (const t of ["push_inscricoes", "rac_segredos", "membros", "erros", "rotina_log", "ia_uso", "ia_config", "ia_cobranca", "newsletter_avisos", "seguranca_eventos"]) assert.ok(!nomes.includes(t), `${t} não entra no backup`);
  assert.deepEqual(Object.keys(N.SEG_CHAVES_FORA).sort(), ["atalho", "backupChave", "calendario", "googleMaps"]);
  assert.match(sis, /NUCLEO\.segLimpar\(t,l0\)/, "o .zip também sai sem segredos");
});

test("restauração: só depois da prévia e do confirm; novas por insert, troca só se pedir; anexos sem sobrescrever; nada apagado", () => {
  assert.ok(!/function restaurarBackup/.test(sis), "a restauração antiga (que sobrescrevia) saiu");
  assert.ok(!/upsert:true/.test(sis + seg), "nenhum envio de arquivo sobrescreve");
  assert.match(seg, /\.upload\(path,mime\?new Blob\(\[dados\],\{type:mime\}\):new Blob\(\[dados\]\),mime\?\{upsert:false,contentType:mime\}:\{upsert:false\}\)/, "sem tipo (Compras e demais): Blob e opções exatamente como antes; com tipo (anexo fiscal): o mime do registro");
  assert.ok(!/SB\.from\([^)]*\)\.(delete|update)\(|\.remove\(|\.truncate/.test(seg), "a Central não apaga nem altera linhas por fora do plano");
  assert.deepEqual([...seg.matchAll(/\.(delete|update)\(\{passkeyId/g)].length, 2, "só a passkey da própria conta é removida ou renomeada");
  assert.match(seg, /op\.op==="insert"\?SB\.from\(op\.t\)\.insert\(/);
  assert.match(seg, /NUCLEO\.segEscrita\(plano,cSub\.checked\)/, "troca só com a caixa marcada");
  const clique = /grava\.onclick=function\(\)\{([\s\S]*?)\n    area\.appendChild/.exec(seg)[1];
  assert.ok(clique.indexOf("confirm(") >= 0 && clique.indexOf("confirm(") < clique.indexOf("segGravar("), "confirmação antes de gravar");
  assert.match(seg, /grava\.disabled=[^;]*plano\.outraConta&&!cConta\.checked/, "outra conta exige marcar a caixa");
  assert.match(seg, /cCopia=h\("input",\{type:"checkbox",checked:""\}\)/, "cópia do que existe hoje, marcada por padrão");
  assert.match(seg, /if\(!H\.ok\)\{erro\(H\.problemas/, "assinatura errada para tudo antes de comparar");
});

test("MFA: o login pede o código antes de ler qualquer tabela, e nada liga MFA sozinho", () => {
  const ent = /function entrar\(\)\{([\s\S]*?)\n  function iniciar/.exec(app)[1];
  assert.ok(ent.indexOf("mfaPrecisa()") >= 0 && ent.indexOf("mfaPrecisa()") < ent.indexOf('SB.from("membros")'), "o código vem antes da primeira leitura");
  assert.match(app, /d\.nextLevel==="aal2"&&d\.currentLevel!=="aal2"/);
  assert.match(app, /challengeAndVerify\(\{factorId:sel\.value,code:c\}\)/);
  /* enroll só no clique de ativar; desativar pede um código atual antes */
  assert.equal((seg.match(/mfa\.enroll\(/g) || []).length, 1);
  assert.match(seg, /at\.onclick=function\(\)\{at\.disabled=true;segAtivar\(/);
  assert.match(seg, /challengeAndVerify\(\{factorId:fator\.id,code:c\}\)\.then\(function\(r\)\{if\(r\.error\)throw r\.error;return SB\.auth\.mfa\.unenroll/);
  assert.ok(!/mfa\.enroll|unenroll/.test(app), "o login nunca cadastra nem remove fator");
});

test("Central: rota, menu, seção, papel casa, service worker e versão", () => {
  const html = ler("index.html"), sw = ler("sw.js");
  const RT = registro(); assert.ok(RT.tabs.includes("seguranca")); assert.ok(RT.DA_CASA.includes("seguranca"));
  assert.deepEqual(RT.ROTA_MODS.seguranca, ["seguranca"]); assert.match(app, /seguranca:\["kit","sistema"\]/);
  const rs = rota("seguranca"); assert.ok(!rs.marcaPropria); assert.match(rs.abrirTexto, /renderSeguranca\(p\[1\]\)/);
  assert.match(RT.menu, /<a class="it" href="#seguranca" data-k="seguranca" data-casa="1" data-area="sis" data-amb="mais" style="--o:\d+">/); assert.match(html, /<section id="seguranca" hidden><div id="seguranca-view" class="stack"><\/div><\/section>/);
  assert.match(html, /html\.logado\.rt\.casa #navgrp a\.it:not\(\[data-casa\]\)/, "quem é da casa vê a Central (só MFA e recuperação): item com data-casa");
  assert.match(sw, /"\.\/js\/seguranca\.js"/);
  const casa = seg.indexOf("if(!isOwner()){[segProtecao(),segPasskeys(),segMfa(),segRecuperacao()].forEach(function(x){root.appendChild(x)});return}");
  assert.ok(casa > 0, "a casa vê só proteção, Face ID, 2ª etapa e recuperação, e a função termina ali");
  for (const x of ["segRestaurarPainel()", "drvPainel()", "copPainel(SEG", "segBackupPainel(),", "segServidor()", "segRegistro()", "segAuditoria()"]) {
    const usos = seg.split(x).length - 1 - (seg.includes("function " + x) ? 1 : 0), dono = seg.indexOf(x, casa);
    assert.ok(usos === 1 && dono > casa && seg.lastIndexOf(x, casa) < 0, x + " só para o dono"); }
  assert.match(sis, /href:"#seguranca",text:"Abrir a Central de Segurança"/, "o Sistema aponta para a Central em vez de repetir o backup");
});

test("restrições de produção: a função garmin e as outras Edge Functions não mudam, e a IA não entra na Central", () => {
  assert.ok(!/functions\/v1\/garmin|cron\.(un)?schedule/.test(sql), "o 022 não mexe na função nem na rotina da garmin");
  assert.ok(!/racIA\(|anthropic/i.test(seg));
  assert.ok(!/functions\.invoke/.test(seg), "a Central não chama Edge Function");
});

test("Face ID: botão no login só com suporte do navegador, senha continua igual, e a sessão passa pelo mesmo entrar()", () => {
  const html = ler("index.html"), merc = ler("mercado.js");
  assert.match(html, /<button type="button" id="gate-passkey" hidden>Entrar com Face ID<\/button>/);
  for (const id of ["gate-email", "gate-pw", "gate-enter", "gate-esqueci"]) assert.match(html, new RegExp(`id="${id}"`), `${id} continua na tela de entrar`);
  assert.match(app, /signInWithPassword\(/, "a senha continua como alternativa");
  assert.match(app, /if\(passkeyOk\(\)\)\{\$\("#gate-passkey"\)\.hidden=false/);
  const clique = /\$\("#gate-passkey"\)\.addEventListener\("click",function\(\)\{([\s\S]*?)\}\)\}\);/.exec(app)[1];
  assert.match(clique, /sb\.auth\.signInWithPasskey\(\)/);
  assert.match(clique, /entrar\(\)/, "depois do Face ID, o mesmo caminho da senha (papel, código se a conta usa TOTP)");
  assert.equal((app.match(/signInWithPasskey\(/g) || []).length, 1, "o Face ID só é pedido no toque do botão");
  assert.match(ler("js/dados.js"), /experimental: \{ passkey: true \}/, "opção do SDK para as passkeys (no cliente único, js/dados.js)");
  assert.ok(!/createClient/.test(merc), "o Mercado não cria outro cliente");
});

test("Face ID na Central: cada conta vê e cadastra só as suas; remover pede confirmação; nada de API de administrador", () => {
  assert.match(seg, /SB\.auth\.passkey\.list\(\)/);
  assert.ok(!/auth\.admin/.test(seg + app), "o site não usa a API de administrador (lista de outra conta)");
  assert.equal((seg.match(/registerPasskey\(/g) || []).length, 1);
  assert.match(seg, /cad\.onclick=function\(\)\{[^]*?SB\.auth\.registerPasskey\(\)/, "cadastro só no toque");
  const rm = /rm\.onclick=function\(\)\{([\s\S]*?)\};\r?\n/.exec(seg)[1];   // aceita LF (commit) e CRLF (checkout no Windows com autocrlf)
  assert.ok(rm.indexOf("confirm(") >= 0 && rm.indexOf("confirm(") < rm.indexOf("passkey.delete("), "confirma antes de remover");
  assert.match(seg, /if\(!isOwner\(\)\)\{\[segProtecao\(\),segPasskeys\(\),/, "quem é da casa também cadastra o seu Face ID");
  assert.match(sql, /'passkey_cadastrada', 'passkey_removida'/);
});

test("Face ID não enfraquece o banco: a sessão da passkey é aal1 e a trava do 022 continua exigindo aal2 de quem usa TOTP", () => {
  const f = /create or replace function public\.rac_aal_ok\(\)[\s\S]*?\$\$;/.exec(sql)[0];
  assert.ok(!/amr|passkey/i.test(f), "a trava não aceita a passkey no lugar do código");
  assert.ok(!/disable row level security|no force row level security/i.test(sql));
  assert.match(app, /d\.nextLevel==="aal2"&&d\.currentLevel!=="aal2"/, "o código continua sendo pedido uma vez por sessão para quem tem TOTP");
  assert.ok(!/mfa\.enroll|mfa\.unenroll|registerPasskey/.test(app), "o login não cadastra nada sozinho");
});
