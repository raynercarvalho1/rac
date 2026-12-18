// Doctor RAC (Lote 4.1, 28/11/2026): auditoria, saneamento documental e otimização de contexto. O que este teste garante, sem rede e sem banco:
//   · o CLAUDE.md enxuto mantém TODAS as regras permanentes (as linhas literais do arquivo anterior seguem literais no CLAUDE.md ou no documento para onde o detalhe foi movido;
//     as reformuladas têm a regra conferida por frase) e tem a estrutura A (regras) · B (protocolo) · C (referências), com teto de tamanho para não voltar a crescer;
//   · nenhum registro do RAC Knowledge foi apagado (histórico preservado) e o índice, o `antes`, o `mapa` e o `verificar` seguem funcionando;
//   · as referências de caminho do CLAUDE.md e do mapa existem (as exceções são ausências ditas de propósito);
//   · o protocolo de consulta contextual recupera o contexto certo, com tamanho limitado, em três tarefas de exemplo (correção localizada, evolução transversal, lote novo);
//   · registro substituído sai do contexto mas continua guardado; registro novo parecido gera aviso.
// Ao mudar DE PROPÓSITO uma regra permanente, atualize tests/fixtures/doctor-rac/claude-linhas.json no mesmo commit (a fricção é intencional).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { superados, parecidos, palavrasDe, linhasDoMapa, secoesDeDocs, lerTudo, criar } from "../scripts/conhecimento.mjs";

const RAIZ = fileURLToPath(new URL("../", import.meta.url)), ler = (a) => fs.readFileSync(path.join(RAIZ, a), "utf8").replace(/\r\n/g, "\n");
createRequire(import.meta.url)("../nucleo.js");
const claude = ler("CLAUDE.md"), regrasCaminho = [".claude/rules/site.md", ".claude/rules/banco-e-funcoes.md"], instrucoes = [claude, ...regrasCaminho.map(ler)].join("\n"), fix = (n) => JSON.parse(ler("tests/fixtures/doctor-rac/" + n));
const rodar = (...args) => execFileSync("node", [path.join(RAIZ, "scripts/conhecimento.mjs"), ...args], { cwd: RAIZ, encoding: "utf8" });
const norm = (l) => l.replace(/\s+/g, " ").trim();

test("CLAUDE.md: 'Antes de codificar' guarda o útil do antigo Brainstorm e Grill Me (reaproveitar, opção mais simples, casos que quebram), sem rodada obrigatória; a troca está explicada em docs/nuvem.md", () => {
  const i = claude.indexOf("## Antes de codificar"), sec = claude.slice(i, claude.indexOf("\n## ", i + 5));
  assert.ok(i > claude.indexOf("# B · PROTOCOLO DE TRABALHO") && i < claude.indexOf("# C · REFERÊNCIAS"), "no protocolo B");
  for (const t of ["Reaproveite o que existe", "opção mais simples", "dado vazio e erro", "`DA_CASA`", "tema escuro", "440 × 956", "rolagem lateral", "19-registro-de-decisoes.md"]) assert.ok(sec.includes(t), "Antes de codificar cita: " + t);
  const n = ler("docs/nuvem.md"); assert.match(n, /## Skills, plugins e hooks do agente/); assert.match(n, /\*\*Brainstorm e Grill Me:\*\* a rodada obrigatória de 02\/12\/2026/);
});

test("CLAUDE.md: estrutura A · B · C, enxuto (teto); o detalhe de código mora nas regras por caminho (18/12/2026)", () => {
  const a = claude.indexOf("# A · REGRAS PERMANENTES"), b = claude.indexOf("# B · PROTOCOLO DE TRABALHO"), c = claude.indexOf("# C · REFERÊNCIAS");
  assert.ok(a > 0 && b > a && c > b, "A, B e C, nessa ordem");
  assert.ok(claude.indexOf("POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL") > a && claude.indexOf("POLÍTICA PERMANENTE DE AUTONOMIA OPERACIONAL") < b, "a política está nas regras permanentes");
  assert.ok(claude.indexOf("## Contexto sob demanda: RAC Knowledge") > b && claude.indexOf("## Testes e critério de conclusão") > b && claude.indexOf("## Planejamento e histórico diário") > b, "o protocolo está em B");
  assert.ok(Buffer.byteLength(claude) <= 20000, "teto de 20 KB (09/12/2026 o harness modernizado deixou ≈ 16 KB; antes: 23,6 KB); detalhe novo vai para o documento especializado, não para cá: " + Buffer.byteLength(claude));
  assert.ok(claude.split("\n").length <= 100, "teto de 100 linhas (antes: 138)");
  /* o aviso "não precisa ser relido" saiu em 18/12/2026: o arquivo já chega no contexto e a instrução era para modelos antigos */
  for (const r of regrasCaminho) { const t = ler(r); assert.match(t, /^---\npaths:\n(  - "[^"\n]+"\n)+---\n/, r + ": frontmatter paths"); assert.ok(claude.includes("`" + r + "`"), "o CLAUDE.md aponta para " + r); }
  for (const f of ["docs/mapa.md", "docs/planejamento/", "docs/conhecimento.md", "docs/nuvem.md", "docs/rac-intelligence.md", "docs/seguranca.md", "docs/design-system.md", "historico-diario.md"]) assert.ok(claude.includes(f), "a seção C aponta para " + f);
});

test("preservação: as linhas literais do CLAUDE.md anterior continuam literais no CLAUDE.md ou nos documentos para onde o detalhe foi movido (nenhuma regra sumiu)", () => {
  const corpus = ["CLAUDE.md", ...regrasCaminho, "docs/nuvem.md", "docs/rac-intelligence.md", "docs/planejamento/14-arquitetura-do-workspace.md", "docs/planejamento/15-arquitetura-de-integracao.md"].map(ler).join("\n");
  const atuais = new Set(corpus.split("\n").map(norm).filter((l) => l.length >= 60).map((l) => createHash("sha1").update(l).digest("hex").slice(0, 16)));
  const f = fix("claude-linhas.json").linhas; assert.ok(f.length >= 60, "o fixture tem as " + f.length + " linhas");
  const faltam = f.filter((x) => !atuais.has(x.h)).map((x) => x.t);
  assert.deepEqual(faltam, [], "regras do CLAUDE.md anterior que deixaram de existir (literais)");
  /* o que foi movido está de fato nos documentos especializados, sem perder o texto */
  assert.match(ler("docs/nuvem.md"), /## Operação de produção pelo agente: publicação, Git e Supabase/); assert.match(ler("docs/nuvem.md"), /Servidor remoto oficial, só do projeto `hofnhbxnfebfnncwxrds`/); assert.match(ler("docs/nuvem.md"), /Tabela pessoal nova: entra no backup/);
  assert.match(ler("docs/rac-intelligence.md"), /Regras de produto da IA e exceções do dono/); assert.match(ler("docs/rac-intelligence.md"), /newsletter\.resumo/); assert.match(ler("docs/rac-intelligence.md"), /Segunda exceção \(decisão do dono em 22\/11\/2026\)/);
  assert.match(ler("docs/planejamento/14-arquitetura-do-workspace.md"), /widgetRegistrar/); assert.match(ler("docs/planejamento/15-arquitetura-de-integracao.md"), /provedores\*\* \(`js\/prov\.js`/);
});

test("preservação: as regras que o CLAUDE.md reformulou (protocolo de trabalho, consulta ao conhecimento, código) continuam presentes, cada uma com a sua frase-chave", () => {
  const regras = [/Dono do produto|\*\*dono\*\* define objetivos, prioridades e decisões pessoais, financeiras, de conta, privacidade e produto/, /\*\*Claude Code\*\* é o desenvolvedor principal/, /\*\*ChatGPT\*\* é arquiteto e revisor/, /não transfere ao dono o que um agente pode executar/,
    /lotes completos e coerentes, em batch, sem aprovação técnica intermediária/, /nunca contornar bloqueios/, /[Nn]ão parar por formalidade, por custo, por exclusão de dados ou por risco rotineiro/, /falta de acesso ou credencial que só o dono pode conceder/,
    /O que fizemos · O que estamos fazendo · O que faremos/, /Nunca declarar concluído o que só foi planejado/, /nunca ocultar falhas, limites do ambiente ou validações que não foram possíveis/,
    /fonte permanente entre chats e sessões/, /Decisões permanentes vão para `docs\/planejamento\/07-decisoes-e-pendencias\.md`/, /não criar documentos paralelos de continuidade nem duplicar informação/, /sem pedir ao dono para reconstruir o histórico/,
    /Repetir erro registrado ou desfazer decisão aprovada é falha/, /Se um registro contradiz o que o dono pediu, parar e consultar o dono/, /\*\*Nunca\*\* registrar senha, chave, token, CPF/, /Os agentes leem o conhecimento por arquivos, não pelo banco/,
    /Tudo é global: antes de criar função ou variável de topo/, /Funções puras e testáveis vão em `nucleo\.js`/, /JavaScript ES5 puro, sem framework, sem build e sem dependências novas/, /racDica\.ligar/, /string crua/, /Widgets de Minha Casa: só leitura/, /provedores\*\* \(`js\/prov\.js`\)/,
    /RLS ligado, `revoke all \.\.\. from anon`/, /trava "mfa" da 022/, /A IA nunca grava/, /Preços só em `ia_precos`/, /Toda IA passa pela função `rac-ia`/, /SQL → função → site/, /`VERSAO` \(sw\.js\) e `MOD_VERSAO` \(js\/app\.js\) trocadas juntas/,
    /git add -A/, /--force-with-lease/, /Pedir \(ask\): vazio/, /nunca declarar aplicado sem conferir/, /nunca pedir nem guardar senha do banco/, /Planejado nunca é registrado como concluído/];
  for (const r of regras) assert.match(instrucoes, r, "regra ausente (CLAUDE.md ou regra por caminho): " + r);
});

test("RAC Knowledge: nenhum registro anterior foi apagado; o índice está em dia; antes, mapa, ver, buscar e verificar funcionam", () => {
  const existem = new Set(lerTudo().itens.map((i) => i.ref)); const sumiram = fix("refs-antes.json").refs.filter((r) => !existem.has(r)); assert.deepEqual(sumiram, [], "registros que sumiram");
  assert.match(rodar("verificar"), /^ok: \d+ registros, índice em dia/); assert.match(rodar("antes", "qualquer tarefa de teste"), /^# RAC Knowledge · antes de implementar/);
  assert.match(rodar("mapa", "mercado"), /linha \d+\) \| Mercado/); assert.match(rodar("buscar", "garmin"), /\[regra\/a-funcao-garmin-e-intocavel\]/); assert.match(rodar("ver", "regra/autorizacoes-do-dono"), /Proibido interromper/);
  assert.equal(JSON.parse(ler("docs/conhecimento/indice.json")).registros.length, existem.size);
});

test("referências: os caminhos citados no CLAUDE.md e no mapa existem (menos as ausências ditas de propósito)", () => {
  const AUSENCIAS = new Set([".claude/settings.local.json", "tests/estrutura", "tests/inbox_gestao_oauth", "supabase/propostas/061_", "experimentos/icloud-probe/", ".claude/skills/", "docs/planejamento/15"]);
  const quebradas = [];
  for (const arq of ["CLAUDE.md", "docs/mapa.md", "docs/conhecimento.md", "docs/nuvem.md"]) for (const m of ler(arq).matchAll(/`((?:docs|js|tests|scripts|supabase|css|\.github|\.claude)\/[A-Za-z0-9_./-]+)`/g)) {
    const p = m[1].replace(/[.,;:)]+$/, ""); if (AUSENCIAS.has(p) || /[*<>]/.test(p)) continue; if (!fs.existsSync(path.join(RAIZ, p))) quebradas.push(arq + " -> " + p);
  }
  assert.deepEqual([...new Set(quebradas)], [], "caminhos que não existem");
  for (const m of ler("docs/mapa.md").matchAll(/`docs\/planejamento\/(\d\d-[a-z0-9-]+\.md)`/g)) assert.ok(fs.existsSync(path.join(RAIZ, "docs/planejamento", m[1])), m[1]);
});

test("mapa: os marcadores de migration batem com a produção conferida (050, 057 a 060 e 062 a 071 aplicadas; só 041, 044 e 061 sem registro)", () => {
  const mapa = ler("docs/mapa.md");
  for (const velho of ["(**preparada, não aplicada**", "(**pendente, não aplicada**)", "(**propostas, não aplicadas**)", "(**proposta, não aplicada**; a `supabase/propostas/061"]) assert.ok(!mapa.includes(velho), "marcador desatualizado: " + velho);
  assert.match(mapa, /sem registro de aplicação:\*\* só as propostas 041, 044 e 061/); assert.match(mapa, /062 a 071/);
});

/* ---------- o protocolo de consulta contextual, em três tarefas de exemplo ---------- */
const TAREFAS = {
  localizada: "corrigir o gráfico de preços do Mercado que não mostra a dica",
  transversal: "evolução arquitetural transversal de permissões e espaços compartilhados no Workspace e na Timeline",
  lote: "Lote 5 Intelligence: sinais, preferências e IA opcional",
};
const TETO = 14000;   // bytes por consulta (antes do Doctor RAC: de 30 a 34 KB)

test("consulta contextual · correção localizada (Mercado): regra do gráfico, linha do Mercado no mapa e a seção do documento do Mercado, sem carregar o histórico", () => {
  const s = rodar("antes", TAREFAS.localizada); assert.ok(Buffer.byteLength(s) < TETO, "tamanho " + Buffer.byteLength(s));
  assert.match(s, /\[regra\/grafico-novo-usa-racdica\]/); assert.match(s, /\| Mercado \(`#mercado`\) \| `mercado\.js`/); assert.match(s, /docs\/mercado-consumo\.md:\d+/);
  assert.ok(!/Lote 5 · Intelligence/.test(s), "nada de outro lote");
  assert.match(s, /\[regra\/javascript-es5-puro\]/, "as regras permanentes estão sempre lá (uma linha cada)");
});

test("consulta contextual · evolução arquitetural transversal: decisões de espaços e permissões, documentos 14, 16 e de segurança por seção", () => {
  const s = rodar("antes", TAREFAS.transversal); assert.ok(Buffer.byteLength(s) < TETO, "tamanho " + Buffer.byteLength(s));
  assert.match(s, /\[decisao\/novo-rac-arquitetura-aprovada-no-lote-0/); assert.match(s, /\[decisao\/lote-1-do-novo-rac-espacos-permissoes-e-workspace/);
  assert.match(s, /docs\/planejamento\/14-arquitetura-do-workspace\.md:\d+/); assert.match(s, /docs\/planejamento\/16-arquitetura-de-identidade-e-compartilhamento\.md:\d+/); assert.match(s, /docs\/seguranca\.md:\d+/);
});

test("consulta contextual · lote novo (Lote 5): a seção do roadmap e do Documento 04 pelo número da linha, e o estado vigente (hoje, o Lote 5 publicado) sem os estados substituídos (o Lote 4 publicado passou a ser substituído)", () => {
  const s = rodar("antes", TAREFAS.lote); assert.ok(Buffer.byteLength(s) < TETO, "tamanho " + Buffer.byteLength(s));
  assert.match(s, /docs\/planejamento\/18-roadmap-tecnico\.md:\d+ · Lote 5 · Intelligence/); assert.match(s, /docs\/planejamento\/04-rac-intelligence\.md:\d+/);
  assert.match(s, /\[estado\/novo-rac-lote-6-mapa-e-lugares/); assert.ok(!/\[estado\/novo-rac-lote-5-rac-intelligence-publicado-e-verificado/.test(s), "o estado do Lote 5 foi substituído pelo do Lote 6"); assert.ok(!/\[estado\/novo-rac-lote-4-publicado-e-verificado/.test(s), "o estado do Lote 4 foi substituído pelo do Lote 5"); assert.ok(!/\[estado\/novo-rac-lote-4-captura-caixa-e-biblioteca-implementado/.test(s), "o estado substituído fica fora do contexto");
  assert.match(s, /\[regra\/toda-ia-passa-pela-rac-ia\]/, "a regra de IA aparece");
});

test("economia: a consulta compacta é muito menor que a completa e a completa continua disponível por --completo (os registros inteiros)", () => {
  for (const t of Object.values(TAREFAS)) { const c = rodar("antes", t), full = rodar("antes", t, "--completo"); assert.ok(Buffer.byteLength(c) < Buffer.byteLength(full) / 2, "compacto menos da metade do completo"); assert.match(full, /## Regras permanentes \(valem sempre\)/); assert.match(full, /Proibido interromper/); }
});

/* ---------- substituição e duplicidade ---------- */
const reg = (tipo, nome, titulo, conteudo) => ({ ref: tipo + "/" + nome, tipo, titulo, conteudo: conteudo || "texto", estado: "ativo", tags: [], categoria: "" });

test("substituição: 'supera <ref>' marca o citado (continua guardado); ponto final e referência inexistente são tratados; ninguém substitui a si mesmo", () => {
  const itens = [reg("estado", "a", "Estado A"), reg("estado", "b", "Estado B", "Este registro supera estado/a."), reg("estado", "c", "Estado C", "supera estado/nao-existe e supera estado/c")];
  const m = superados(itens); assert.equal(m.get("estado/a"), "estado/b"); assert.equal(m.size, 1);
  /* no repositório real: os cinco "supera" de hoje apontam para registros que existem */
  const real = lerTudo().itens, sup = superados(real); assert.ok(sup.size >= 4, "substituídos conhecidos: " + sup.size); for (const [alvo] of sup) assert.ok(real.some((i) => i.ref === alvo), alvo + " continua guardado");
});

test("duplicidade: título parecido do mesmo tipo gera aviso e NÃO impede o registro; tipos diferentes não se comparam; palavras vazias não contam", () => {
  const itens = [reg("estado", "x", "Novo RAC: Lote 4 publicado e verificado (site 2026-11-28.1)"), reg("decisao", "y", "Novo RAC: Lote 4 publicado e verificado (site 2026-11-28.1)")];
  assert.deepEqual(parecidos(itens, { tipo: "estado", titulo: "Novo RAC: Lote 4 publicado e verificado em produção" }).map((i) => i.ref), ["estado/x"]);
  assert.deepEqual(parecidos(itens, { tipo: "erro", titulo: "Novo RAC: Lote 4 publicado e verificado" }), []); assert.deepEqual(parecidos(itens, { tipo: "estado", titulo: "Garmin: endpoint 404 na Personal API" }), []);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rac-doctor-")); try { const d = path.join(tmp, "r"), a = path.join(tmp, "i.json"); assert.ok(criar({ tipo: "estado", titulo: "Titulo valido um", nome: "reg-um", conteudo: "texto do estado" }, d, a).ok); assert.ok(criar({ tipo: "estado", titulo: "Titulo valido dois", nome: "reg-dois", conteudo: "texto do estado" }, d, a).ok, "o aviso não impede"); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("auxiliares: palavras da tarefa sem as de enchimento; mapa e seções por termo (acento e prefixo)", () => {
  assert.deepEqual(palavrasDe("Corrigir o novo gráfico de preços do Mercado"), ["grafico", "precos", "mercado"]);
  assert.ok(linhasDoMapa(["mercado"]).length > 0); assert.ok(secoesDeDocs(["compartilhados"]).some((x) => /compartilhamento/i.test(x.arq + x.t)), "prefixo: compartilhados casa compartilhamento"); assert.deepEqual(linhasDoMapa([]), []);
});
