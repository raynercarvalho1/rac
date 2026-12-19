// Garmin: repescagem à tarde (faxina 11/12/2026). Texto da função e da migration 084: só os passos da Garmin, nada de push nem rotina_log, e só quando hoje ainda não sincronizou.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const ler = (a) => fs.readFileSync(new URL("../" + a, import.meta.url), "utf8");
const F = ler("supabase/functions/garmin/index.ts"), M = ler("supabase/084_garmin_repescagem.sql");

test("função garmin: a repescagem roda só a Garmin e só se hoje ainda não sincronizou", () => {
  assert.match(F, /if \(corpoRotina\?\.tipo === "garmin_repescagem"\) return await repescagemGarmin\(adm, uid, hoje\);/, "depois da senha da rotina (rac_rotina_ok)");
  assert.ok(F.indexOf("rac_rotina_ok") < F.indexOf('corpoRotina?.tipo === "garmin_repescagem"'), "a senha é conferida antes");
  const corpo = F.slice(F.indexOf("async function repescagemGarmin"), F.indexOf("Deno.serve("));
  assert.match(corpo, /from\("garmin_dia"\)\.select\("data"\)\.eq\("user_id", uid\)\.gte\("atualizado", inicioDia\)/);
  assert.match(corpo, /nada a fazer: a Garmin já sincronizou hoje/);
  for (const p of ["garmin_token", "garmin_dias", "garmin_treinos", "garmin_extras", "garmin_rotas"]) assert.ok(corpo.includes('"' + p + '"'), p);
  for (const nao of ["pushPara", "telegram", "chuvaHoje", "backupSemanal", "rotina_log", "resumoAlertasPreco"]) assert.ok(!corpo.includes(nao), "não faz " + nao);
  assert.match(corpo, /origem: "rotina: " \+ nome \+ " \(repescagem\)"/, "falha identificável em erros");
  /* Saúde Lote 3: já sincronizou mas sem o sono de hoje → busca só os dias de novo (o resumo do dia com IA depende do sono) */
  assert.match(corpo, /dados\?\.sono\?\.total\) return responder\(\{ ok: true, repescagem: "nada a fazer/);
  assert.match(corpo, /repescagem: "sono de hoje", garmin_dias: await sincDias\(adm, await token\(\), uid, \{\}, hoje, 1\)/);
});

test("migration 084: agenda a repescagem às 13h15 e 18h15 de Brasília, com a senha do Vault, e pode rodar de novo", () => {
  assert.match(M, /cron\.unschedule\('garmin-repescagem'\) where exists/);
  assert.match(M, /cron\.schedule\('garmin-repescagem', '15 16,21 \* \* \*'/);
  assert.match(M, /'\{"tipo":"garmin_repescagem"\}'::jsonb/);
  assert.match(M, /vault\.decrypted_secrets where name = 'rac_rotina'/);
  assert.ok(!/service_role|sb_secret_|eyJ/.test(M), "nenhuma chave no arquivo");
});
