# RAC Memórias · plano de implementação da entrega 1

> **Para agentes:** executar com superpowers:executing-plans (nativo), tarefa por tarefa; passos com caixa (`- [ ]`).

**Objetivo:** construir o módulo Memórias (etapas 1 a 3) com fotos e vídeos no Cloudflare R2, compartilhado entre Rayner e Fernanda.
**Arquitetura:** o aparelho envia direto ao R2 por URLs assinadas pela função `rac-arquivos`; o estado dos arquivos só muda por funções SQL chamadas pela função (conexão direta, `SUPABASE_DB_URL`, com `request.jwt.claims` do usuário, para `auth.uid()` e `rac_pode_no_espaco` valerem); momentos, álbuns, favoritos e legendas são gravados pela tela sob RLS do espaço Casa.
**Tecnologia:** JavaScript ES5 sem build (site), Deno/TypeScript (função, testes no Node 24 lendo `.ts`), PostgreSQL (testes em PGlite), Playwright (tela e visual), Leaflet já existente.
**Desenho:** `docs/planejamento/23-rac-memorias.md` (aprovado em 02/12/2026).

## Restrições globais
- ES5 puro, sem dependência nova no site; tudo global: conferir nome antes de criar (`tests/estrutura.test.mjs`).
- Funções puras em `nucleo.js` com prefixo `mem`/`arq`, teste em `tests/memorias_nucleo.test.mjs`.
- Tela nova só com Design System (`rk*`, tokens de `css/rac.css`, sem cor escrita); estados vazio, carregando, erro, sucesso; iPhone 440 × 956 primeiro; temas do dono e da casa.
- Bucket privado; chaves do R2 só nos Secrets da função; URL sempre temporária; códigos de erro fechados, nunca texto do R2 ou do banco.
- Tabela nova: RLS, `revoke all ... from anon`, trava "mfa", catálogo da 050, `tests/seguranca.test.mjs`, `NUCLEO.SEG_TABELAS` (`so:"exportar"`, `dep:"074"`).
- Parte do multipart: 10 MiB (`10485760`); até 3 partes em paralelo; URL de envio vale 15 min; URL de leitura vale 2 h, assinada com a hora arredondada.
- Lixeira: 30 dias. Variantes: `original.<ext>`, `mini.jpg` (lado maior 400 px), `leve.jpg` (lado maior 1600 px, JPEG 0,82), vídeo: `capa.jpg` no lugar de `leve.jpg`.
- `VERSAO` (sw.js) e `MOD_VERSAO` (js/app.js) trocadas juntas; CI completo verde antes do merge.

## Foco da revisão (casos que os testes precisam fixar)
1. Vídeo de 1 GB: nunca lido inteiro na memória; só `Blob.slice` de 10 MiB por vez (teste no motor, Tarefa 5).
2. O mesmo arquivo enviado de novo (mesmo hash e tamanho no espaço): não sobe outra vez; devolve o existente (Tarefa 2).
3. URL de parte vencida no meio do envio: o motor pede URLs novas por `estado_envio` e continua (Tarefa 5).
4. Foto sem EXIF ou vídeo sem data útil: data do arquivo, depois "sem data" no fim da linha do tempo; nunca a data de hoje inventada (Tarefa 1).
5. Exclusão definitiva com falha no R2: a linha não some; tenta de novo na próxima limpeza (Tarefa 4).

---

### Tarefa 1: regras puras no núcleo
**Arquivos:** modificar `nucleo.js` (bloco novo antes do `return` de `window.RACnucleo`, exportando os nomes); criar `tests/memorias_nucleo.test.mjs`.
**Produz** (todas em `NUCLEO`):
- `memExifData(buf: ArrayBuffer) -> "AAAA-MM-DDTHH:MM:SS" | null` (lê `DateTimeOriginal` do APP1 de um JPEG; PNG, HEIC ou lixo = null).
- `arqPartes(tamanho: number, parte?: number) -> [{n, ini, fim}]` (n começa em 1; `fim` exclusivo; tamanho 0 = []).
- `memDataItem(m) -> string | null` (data efetiva: `capturado_em` do arquivo, senão a do momento; `null` vai para "Sem data").
- `memLinha(midias, momentos) -> [{ano, mes, rotulo, grupos:[{tipo:"momento", momento, midias} | {tipo:"dia", dia, midias}]}]` (mais recente primeiro; grupo "Sem data" no fim).
- `memNesteDia(midias, hojeISO) -> [{anos, data, midias}]` (mesmo dia e mês, anos anteriores; 29/02 cai em 28/02 nos anos não bissextos).
- `memIdadeMeses(nascISO, dataISO) -> number | null` e `memRotuloIdade(meses) -> string` ("Recém-nascida", "1 mês", "11 meses", "1 ano", "1 ano e 2 meses", "2 anos").
- `memOlivia(midias, momentos, nascISO) -> [{meses, rotulo, midias}]` (só itens com pessoa "Olivia", própria ou herdada do momento, e data ≥ nascimento).
- `memPessoas(midia, momento) -> string[]` (união sem repetir) e `memBuscar(dados, filtro) -> {momentos, midias}` (filtro: `texto` sem acento sobre título, descrição, legenda, álbum, lugar, cidade, estado, país; `de`/`ate`; `pessoa`; `favoritos`).
- `memLixeiraVencida(excluidoEmISO, agoraMs, dias?=30) -> boolean`.
- [ ] Escrever os testes (um por função, com os casos do Foco 4 e do 29/02; `arqPartes(25*1048576)` → 3 partes, a última de 5 MiB) e ver falhar: `bash scripts/nuvem_testes.sh tests/memorias_nucleo.test.mjs`.
- [ ] Implementar e ver passar (mesmo comando); `tests/estrutura.test.mjs` também verde.
- [ ] Commit `Memórias: regras puras no núcleo`.

### Tarefa 2: banco (migration 074)
**Arquivos:** criar `supabase/074_memorias.sql`, `tests/memorias_sql.test.mjs` (harness de `tests/captura_sql.test.mjs`: 002, 022, 050, 070, 073 e a 074 rodada duas vezes); modificar `tests/seguranca.test.mjs` (lista da linha 13), `nucleo.js` (`SEG_TABELAS`).
**Produz:** tabelas `arquivos`, `mem_midias`, `mem_momentos`, `mem_albuns`, `mem_album_itens` (colunas do desenho, seção 6); funções:
- `mem_espaco_casa() -> uuid` (security definer; o espaço com `casa_de` do dono ou da casa a que o usuário pertence; `null` se nenhum), executável por `authenticated`.
- `arq_iniciar(p_espaco uuid, p_modulo text, p_ext text, p_tipo text, p_tamanho bigint, p_hash text, p_capturado timestamptz, p_origem text, p_largura int, p_altura int, p_duracao numeric) -> table(id uuid, existente boolean)`; `arq_upload(p_id uuid, p_upload_id text)`; `arq_concluir(p_id uuid, p_pessoas text[], p_momento uuid) -> void` (marca `pronto` e cria `mem_midias`); `arq_apagar_linha(p_id uuid)`; `arq_vencidos(p_espaco uuid) -> setof uuid`. Todas security definer, conferem `rac_pode_no_espaco(espaco,'editar')` com `auth.uid()`, e **só** `service_role`/`postgres` executam (revogadas de `authenticated` e `anon`).
- `arq_lixeira(p_id uuid, p_sim boolean) -> void`: security definer, executável por `authenticated`, confere `'editar'`, grava/limpa `excluido_em` e `excluido_por`.
- `arquivos`: `authenticated` só lê (`'ler'`, sem os `enviando` de outros); `mem_*`: ler `'ler'`, escrever `'editar'`; `mem_midias.arquivo_id` e `mem_album_itens.arquivo_id` só de arquivo do mesmo espaço (chave composta com `espaco_id`).
- [ ] Testes: Rayner e Fernanda (linha em `membros`) leem e editam; X de fora e `anon` não; leitor não escreve; `authenticated` não executa `arq_iniciar`; reenvio com mesmo hash/tamanho → `existente = true` (Foco 2); `arq_lixeira` de um e o outro vê na lixeira; idempotência da migration; catálogo e "mfa" presentes. Ver falhar.
- [ ] Escrever a 074 (cabeçalho "pendente", rollback citado) e ver passar `bash scripts/nuvem_testes.sh tests/memorias_sql.test.mjs tests/seguranca.test.mjs tests/seguranca_catalogo.test.mjs`.
- [ ] Commit `Memórias: migration 074`.

### Tarefa 3: assinatura SigV4 para o R2
**Arquivos:** criar `supabase/functions/rac-arquivos/r2.ts`, `tests/arquivos_r2.test.mjs`.
**Produz:** `assinarUrl(o: {metodo, endpoint, bucket, chave, consulta?: Record<string,string>, expiraS, agora: Date, cred: {id, segredo}, regiao?: "auto"}) -> Promise<string>`; `pedidoAssinado(o: {metodo, endpoint, bucket, chave, consulta?, corpo?: string, agora, cred}) -> Promise<{url, headers}>`; `xmlConcluir(partes: {n, etag}[]) -> string`; `lerUploadId(xml) -> string | null`; `lerPartes(xml) -> {n, etag, tamanho}[]`. Só `crypto.subtle`, sem pacote.
- [ ] Teste com o exemplo oficial de URL pré-assinada da AWS (S3 SigV4, "GET object", chave `AKIAIOSFODNN7EXAMPLE`, `examplebucket`, `test.txt`, `20130524T000000Z`, 86400 s, us-east-1): a assinatura tem de ser a do documento. Mais: chave com espaço e acento codificada uma vez só; `xmlConcluir` em ordem de `n`. Ver falhar.
- [ ] Implementar; ver passar `bash scripts/nuvem_testes.sh tests/arquivos_r2.test.mjs`.
- [ ] Commit `Arquivos: assinatura do R2`.

### Tarefa 4: função `rac-arquivos`
**Arquivos:** criar `supabase/functions/rac-arquivos/contrato.ts` (operações e códigos), `servico.ts` (`atender(pedido, ctx)` puro, com `ctx = {usuario, banco, r2, agora, registrar}`), `index.ts` (Deno: `auth.getUser`, `aal` como o `rac-inbox`, conexão `postgres` por chamada com `set_config('request.jwt.claims', …, true)` dentro da transação, Secrets `R2_*`, CORS das mesmas origens do `rac-inbox`), `tests/arquivos_servico.test.mjs`.
**Consome:** Tarefa 2 (funções SQL) e 3 (`assinarUrl`, `pedidoAssinado`).
**Produz** (corpo JSON `{operacao, ...}`):
- `iniciar_envio {espaco_id, modulo:"memorias", nome, tipo, tamanho, hash, capturado_em, origem_data, largura, altura, duracao}` → `{id, existente, partes:[{n, url}], derivados:{mini, leve|capa}}` (se `existente`, sem URLs).
- `estado_envio {id}` → `{faltam:[n], partes:[{n, url}]}` (URLs novas só das que faltam).
- `concluir_envio {id, partes:[{n, etag}], pessoas, momento_id}` → `{ok}` (completa o multipart, `HEAD` confere o tamanho; divergência = `envio_incompleto`, nada marcado).
- `abortar_envio {id}`, `urls_leitura {ids, variante:"mini"|"leve"|"original"}` → `{urls:{id: url}}` (no máximo 120 ids), `excluir_definitivo {id}` (só da lixeira), `purgar_vencidos {espaco_id}` → `{apagados, falhas}`.
- Códigos: `nao_autenticado`, `mfa_exigida`, `sem_permissao`, `pedido_invalido`, `r2_nao_configurado`, `r2_indisponivel`, `envio_incompleto`, `nao_encontrado`.
- [ ] Testes com banco e R2 de mentira: sem Secrets → `r2_nao_configurado`; Fernanda inicia, conclui e lê; X recebe `sem_permissao` sem chamar o R2; tamanho divergente não marca pronto; Foco 5 (apagar no R2 falha → linha fica, `falhas: 1`); nenhuma chave do R2 em resposta nem registro. Ver falhar.
- [ ] Implementar; ver passar `bash scripts/nuvem_testes.sh tests/arquivos_r2.test.mjs tests/arquivos_servico.test.mjs`.
- [ ] Commit `Arquivos: função rac-arquivos`.

### Tarefa 5: motor de envio no aparelho
**Arquivos:** criar `js/arquivos.js`; modificar `js/app.js` (dependências: `arquivos:["kit"]`, `memorias:["kit","fonte-familia","mapa","arquivos"]`), `sw.js` (`SHELL` + `./js/arquivos.js`, `./js/memorias.js`); teste `tests/arquivos_motor.test.mjs` (Playwright, harness `tests/_timeline_comum.mjs`, `fetch` e `SB.functions.invoke` simulados).
**Produz** (`window.RACarquivos`): `preparar(file) -> Promise<{tipo, largura, altura, duracao, capturado_em, origem_data, mini: Blob, leve: Blob}>` (canvas; vídeo pelo primeiro quadro; data por `NUCLEO.memExifData` dos primeiros 128 KB, senão `file.lastModified`); `enviar(file, extra, aoProgresso) -> Promise<{id, existente}>`; `pendentes() -> [{id, nome, tamanho, modificado, feitas}]` (só metadados em `localStorage`, chave `rac-arq-pendentes`); `retomar(id, file) -> Promise` (confere nome, tamanho e data; manda só as partes que faltam).
- [ ] Testes: arquivo de 25 MiB → 3 PUTs com `slice` de 10 MiB (Foco 1: nenhum `arrayBuffer()` do arquivo inteiro); 403 numa parte → `estado_envio` e segue (Foco 3); falha de rede repete a parte até 3 vezes; reabrir a página mostra o pendente e `retomar` com outro arquivo é recusado. Ver falhar.
- [ ] Implementar; ver passar `bash scripts/nuvem_testes.sh tests/arquivos_motor.test.mjs`.
- [ ] Commit `Arquivos: motor de envio`.

### Tarefa 6: tela Memórias
**Arquivos:** criar `js/memorias.js` (`renderMemorias(sub, id)`), CSS `.mem-*` em `css/rac.css` (só tokens); modificar `js/rotas.js` (entrada `{id:"memorias", area:"vida", titulo:"Memórias", grupo:"Painel", mods:["memorias"], casa:true, acoes:[...], abrir:function(p){renderMemorias(p[1],p[2])}, ico:...}`), `index.html` (`<section id="memorias" hidden><div id="memorias-view" class="stack"></div></section>`); teste `tests/memorias_tela.test.mjs` (Playwright).
**Consome:** Tarefas 1, 2 (`mem_espaco_casa`, `arq_lixeira`, tabelas), 4 (`urls_leitura`, `excluir_definitivo`, `purgar_vencidos`), 5.
**Rotas:** `#memorias` (Início), `#memorias/linha`, `#memorias/idade`, `#memorias/momento/<id>`, `#memorias/albuns`, `#memorias/album/<id>`, `#memorias/mapa`, `#memorias/olivia`, `#memorias/busca`, `#memorias/favoritos`, `#memorias/lixeira`, `#memorias/ver/<arquivo>` (visualizador), folha "Adicionar".
- [ ] Testes: cada rota com dados simulados nos 4 estados; Fernanda (casa) vê e edita; mapa só com `mostrar_no_mapa`; Neste dia; Olivia por mês; busca sem acento; lixeira restaura e apaga de vez; envio pausado aparece no Início; 440, 820 e 1440 px nos dois temas sem rolagem lateral e alvos de 44 px; as outras telas da Fernanda iguais. Ver falhar.
- [ ] Implementar (layout do desenho, seção 7; "Neste dia" como cartão grande; mosaico de 1 a 4 fotos por momento; visualizador com deslizar); trocar `VERSAO` e `MOD_VERSAO`.
- [ ] Ver passar `bash scripts/nuvem_testes.sh tests/memorias_tela.test.mjs tests/memorias_nucleo.test.mjs tests/estrutura.test.mjs` e a validação visual `bash scripts/nuvem_testes.sh --node scripts/validacao_visual_memorias.mjs` (criar no molde de `scripts/validacao_visual_olivia.mjs`, capturas a 440 × 956, 3x).
- [ ] Commit `Memórias: tela`.

### Tarefa 7: documentação, conhecimento e publicação
**Arquivos:** criar `docs/memorias.md` (técnico: fluxo, operações, limites, passo CORS); modificar `docs/mapa.md` (linha nova), `docs/seguranca.md` (R2 fora do backup do site), `docs/planejamento/historico-diario.md`, `docs/planejamento/07-decisoes-e-pendencias.md`, `docs/planejamento/23-rac-memorias.md` (estado); registros em `docs/conhecimento/registros/` (decisão R2 + caminho A; procedimento CORS; estado).
- [ ] `node scripts/conhecimento.mjs indice` e `verificar`; suíte completa `bash scripts/nuvem_testes.sh` (toca `nucleo.js`, `app.js`, `rotas.js`, `sw.js`, `index.html`).
- [ ] Commit, push, PR, CI verde, merge.
- [ ] Produção na ordem: conferir os Secrets `R2_*` (lista de nomes); aplicar a 074 (Supabase MCP, mesmo texto do arquivo) e conferir por leitura; publicar `rac-arquivos` (`verify_jwt=true`); conferir o CORS do bucket (pedido `OPTIONS` de teste); site no ar com a versão nova.
- [x] Validação real confirmada pelo dono em 04/12/2026 no iPhone: fotos, vídeos 4K, retomada de upload, Neste dia e localidades.
- [x] Validação adicional confirmada pelo dono em 06/12/2026 no iPhone: leitura, exclusão e restauração de arquivos testadas e funcionando. A validação real da entrega 1 de Memórias está concluída.


### Atualização de metadados das Memórias (migration 075, aplicada)
- `mem_midias.titulo`, `mem_midias.descricao` e `mem_midias.memoria_em` pertencem à mídia e são compartilhados entre dono e casa sob a mesma RLS/MFA da 074.
- A data efetiva segue a precedência: data própria da memória → data do momento → captura original. A correção nunca modifica `arquivos.capturado_em`.
- A migration 075 foi aplicada em 02/12/2026 (versão `20261202224150`), é aditiva e não mexe nos objetos do R2, nos registros de captura, nem no escopo de permissões.
