# Central de Segurança, Backup e Recuperação

Página `#seguranca` (menu → Segurança), código em `js/seguranca.js`, funções puras em `nucleo.js` (`NUCLEO.seg*`) e o banco em
`supabase/022_seguranca.sql`. Feita em 31/10/2026.

**Estado (31/10/2026):** em produção. Passkeys ligadas no Supabase (RP ID `raynercarvalho.com.br`), 022 aplicado (21 travas "mfa" + "mfa cofres";
nenhum dado alterado; nenhuma conta com TOTP no dia), site na versão `2026-10-31.6`. Falta só o primeiro cadastro de Face ID num iPhone.

## O que a página tem

Ordem (pedido do dono, 01/01/2027): em cima, **O que você pode fazer** (Face ID, 2ª etapa, cópia no Drive, cópia fora do RAC, backup, restauração, backups no servidor); embaixo, **Informações e relatórios** (proteção da conta, registro, auditoria, se perder o acesso). A casa continua com a ordem de antes.

| Quadro | Quem vê | O que faz |
|---|---|---|
| Proteção da conta | todos | nota de 0 a 100 (senha, 2ª etapa, app reserva, trava no banco, backup baixado, backup do servidor, auditoria) |
| Verificação em duas etapas | todos | ativar (QR code + chave, confirma com um código), ver os apps cadastrados, cadastrar um reserva, desativar (pede um código atual) |
| Backup e exportação | dono | JSON estruturado (formato 2) ou o pacote .zip de antes (JSON + CSV, com ou sem fotos e PDFs) |
| Restaurar um backup | dono | lê `.json` ou `.zip`, confere, compara com o que existe hoje, mostra a prévia e só grava depois da confirmação |
| Backups no servidor | dono | backups automáticos do servidor (baixar, conferir, prévia da restauração) |
| Registro de segurança | dono | o que foi feito na página: backups, conferências, Face ID e códigos |
| Auditoria | dono | conferência de dentro do banco (`seguranca_estado()`) e o resultado da revisão do código |
| Se perder o acesso | todos | orientações de recuperação (abaixo) |

O painel "Backup e portabilidade" do Sistema virou um atalho para cá (nada duplicado). Quem é da casa vê só a proteção, a 2ª etapa e a recuperação.

## Backup

**Formato 2 (`rac-backup-AAAA-MM-DD.json`):**

```
{ formato: "rac-backup", versao: 2, site, criado, conta,
  tabelas: { mercados: [...], produtos: [...], notas: [...], itens: [...], orcamentos, registros, lista, bebe, pessoal,
             garmin_dia, garmin_ativ, newsletter_edicoes },
  resumo:  { <tabela>: { linhas, sha256 } },      // SHA-256 do JSON canônico (chaves em ordem) de cada tabela
  relacoes: [["notas.mercado_id","mercados.id"], ["itens.nota_id","notas.id"], ["itens.produto_id","produtos.id"]],
  fora: [ caminhos do que foi tirado ], falhas: [ tabelas que não abriram ] }
```

- As tabelas e a ordem (pai antes do filho) vêm de `NUCLEO.SEG_TABELAS`; o `.zip` do Sistema usa a mesma lista
  (antes faltavam `lista` e `bebe`).
- Os ids e as colunas de relação vão como estão, então o backup pode ir para outro banco.
- Só entram linhas que o RLS mostra para a conta. **Não entram**: `pessoal.atalho` (resumo da chave dos atalhos do iPhone;
  restaurar reativaria uma chave já trocada), `pessoal.googleMaps`, qualquer campo com nome de senha/token/chave de API
  em qualquer nível (`NUCLEO.segLimpar`), `push_inscricoes`, `rac_segredos`, `membros`, `erros`, `rotina_log`, `ia_*`,
  `newsletter_avisos` e o histórico de segurança.
- Cada exportação grava a data em `pessoal.ultimoBackup` (como antes) e um evento `exportacao` com o SHA-256 do arquivo.

## Backup automático

| Opção | Custo | Situação |
|---|---|---|
| Backup do RAC no servidor (função `garmin`, todo domingo às 6h, cofre privado `backups`, guarda os 8 mais novos, lê de volta para conferir) | grátis | **já existe**; desde a 105 copia as tabelas do catálogo (`seguranca_catalogo.backup`), menos `mf_*` e `inbox_*`, que o servidor não lê e só saem no backup baixado no site; as que faltarem vão em `falhas` e aparecem na prévia da restauração |
| Backup diário do Supabase (Database → Backups) | só no Pro (US$ 25/mês): 7 dias; Team: 14 | o projeto está no grátis: **não há** backup nativo |
| Point-in-Time Recovery | add-on do Pro: ~US$ 100/mês (7 dias), 200 (14), 400 (28) | não contratado |
| `supabase db dump` (CLI) | grátis | recomendação do Supabase para o plano grátis; precisa da senha do banco, então fica com o dono |

Escolha: manter o backup semanal do servidor (8 semanas de retenção, conferido na gravação) + o backup baixado pelo dono
todo mês (a Central e a agenda avisam depois de 30 dias; o automático parado há mais de 9 dias também vira aviso). Nada pago foi ligado.
Os backups do Supabase não incluem os arquivos do Storage: as fotos e PDFs só ficam guardados fora pelo "Pacote com fotos e PDFs".

## Cópia fora do RAC (Lote 8 da excelência, 22/12/2026)
- **O que faz:** depois do backup de domingo ser lido de volta sem falhas, a função `garmin` (`copia.ts`) cifra o mesmo JSON e manda para o balde privado `rac-backup` do Cloudflare R2, lê de volta, compara e guarda as 26 mais novas. O nome leva a data e a hora do envio, então repetir o dia nunca passa por cima de uma cópia boa. Com a chave já criada, qualquer motivo para a cópia não sair (segredo faltando, backup incompleto, R2 fora) vai para `erros` ("rotina: cópia externa") e aparece em Sistema, sem derrubar o backup. Recomendado no balde: uma trava (Bucket lock) de 90 dias, para que nem um token vazado apague as cópias recentes.
- **Quem abre:** só quem tem o arquivo da chave de recuperação. O par RSA de 3072 bits nasce no navegador do dono; a parte pública fica em `pessoal.backupChave` e a privada só no arquivo baixado. A chave passa a valer depois de o dono provar que o arquivo guardado abre. **Arquivo perdido = cópias antigas inúteis** (basta criar outra chave; as próximas usam a nova). A chave pública não volta por restauração, senão um backup antigo ressuscitaria uma chave perdida.
- **Formato `.racbkp`:** uma linha JSON (`rac, v, chave, criado, ek, iv`) + bytes de AES-256-GCM sobre o JSON em gzip, com a linha autenticada (AAD); `ek` é a chave do arquivo em RSA-OAEP-SHA-256. Dá para abrir fora do RAC com qualquer biblioteca de criptografia.
- **Segredos (Edge Functions → Secrets):** `COPIA_R2_ACCESS_KEY_ID` e `COPIA_R2_SECRET_ACCESS_KEY`, de um token só do balde `rac-backup`. **Nunca reutilizar os nomes `R2_*`:** são das Memórias e valem para todas as funções. A conta vem do `R2_ENDPOINT` (ou `COPIA_R2_ACCOUNT_ID`); outro balde, `COPIA_R2_BUCKET`.
- **Ensaio:** Segurança → Cópia fora do RAC → Ensaiar: baixa, abre com o arquivo da chave neste aparelho e mostra a prévia da restauração, sem gravar. **Sem o RAC:** o botão "Baixar o abridor" entrega `rac-abrir-copia.html`, uma página sozinha que abre a cópia com a chave, sem internet e sem login; guarde junto da chave.
- **Fora da cópia:** fotos, PDFs, Inbox e Minhas Finanças.

## Cópia no Google Drive, a cada 3 dias (01/01/2027, pedido do dono; migration 121)
- **O que faz:** o agendamento `rac-backup-drive` chama a função `garmin` todo dia às 6h40 (`{"tipo":"backup_drive"}`). Passados 3 dias de calendário da última cópia boa, ela monta um backup novo, cifra com a mesma chave pública da cópia do R2 (`.racbkp`) e envia para a pasta "RAC Backup" do Drive. Confere tamanho e SHA-256 com o que o Drive guardou e só então apaga o que passa de 30 cópias (três meses). Falhou ou saiu incompleto: nada é apagado, não conta como cópia e tenta no dia seguinte. As 8 cópias de domingo do cofre `backups` não mudam.
- **Autorização:** própria, com o escopo `drive.file`: o RAC só enxerga o que ele mesmo criou no Drive. Usa o cliente OAuth do Inbox (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `RAC_OAUTH_REDIRECT_URI`), sem segredo novo, e pede a **Google Drive API** ligada no mesmo projeto do Google Cloud. O refresh token fica no Vault; só `drive_reservar`, com a senha da rotina, chega a ele. O `state` começa com `drive_`, para o site levar o retorno à Segurança e não ao Inbox.
- **Nunca revogar por API:** o `/revoke` do Google derruba todas as autorizações da conta no projeto, inclusive o Gmail do Inbox. Desligar apaga só o token do cofre. Pelo mesmo motivo, o Inbox deixou de revogar quando a conta é a mesma do Drive ou quando a conta escolhida é a errada.
- **Parou de sair:** a rotina das 6h avisa por push do 4º dia sem cópia em diante (a cada 3 dias), mesmo que o agendamento da cópia esteja parado; a causa aparece em Segurança e em `erros` ("rotina: cópia no Google Drive"), sempre em texto fixo.
- **Abrir:** baixar o arquivo do Drive e usar "Abrir uma cópia baixada" em Cópia fora do RAC, ou o abridor, com o arquivo da chave. Sem a chave, ninguém abre.
- **Leva tudo (122, decisão do dono, 01/01/2027):** Minhas Finanças (`mf_*`) e Inbox (`inbox_*`) entram só nesta cópia, que já sai cifrada (`p_tudo` em `rac_backup_tabelas` e `rac_backup_ler`); o backup de domingo e a cópia do R2 continuam sem elas. Credenciais e autorizações nunca entram: seguem `backup = false` no catálogo.
- **Fotos, PDFs e vídeos (122):** cofres `familia` e `captura` (só a pasta do dono) e as Memórias (R2) vão uma vez só para a subpasta "Arquivos", em partes de até 16 MB, cifradas com a mesma chave (`.racarq`). O nome no Drive é só um número; o caminho verdadeiro vai dentro da cifra. Depois da cópia das 6h40, a função chama `{"tipo":"backup_drive_arquivos"}`: cada rodada vai até 60 segundos ou 50 MB e chama a próxima enquanto a fila andar; se uma cair no meio, a repescagem de hora em hora (`rac-backup-drive-arquivos`) retoma. `drive_backup_arquivos` guarda o que já foi; volta para a fila o que mudou, o que sumiu da pasta, a troca de pasta e a troca de chave. Três falhas seguidas de um arquivo: só no dia seguinte.
- **Nada bom some de vez:** a versão substituída de um arquivo e as cópias de dados além das 30 vão para a lixeira do Drive (30 dias). Na troca de chave, os arquivos vão de novo com a nova e os antigos ficam.
- **O que é apagado no RAC continua no Drive:** cópia de segurança não acompanha exclusão. Para tirar de vez, apagar também na pasta.
- **Abrir fotos e PDFs:** "Abrir fotos e PDFs baixados", no quadro do Drive, ou o abridor baixado de 01/01/2027 em diante (o anterior só abre os dados). No Chrome do computador, "Salvar todos numa pasta" devolve cada arquivo ao caminho de origem.
- **Rollback:** `select cron.unschedule('rac-backup-drive')` e desligar na tela; o resto está no cabeçalho da 121.

## Restauração

1. **Estrutura** (`NUCLEO.segLer`): é um backup do RAC, versão conhecida, cada tabela é uma lista, toda linha tem o identificador,
   nenhuma repetida, a quantidade bate com o resumo. Tabela desconhecida vira aviso e fica de fora.
2. **Integridade** (`NUCLEO.segHashes`): SHA-256 de cada tabela igual ao do resumo. Arquivo alterado ou corrompido para aqui.
   Backups antigos (servidor e `.zip`) não têm assinatura: aviso, e vale só a estrutura.
3. **Comparação** (`NUCLEO.segPlano`) com todas as tabelas de hoje. Cada linha vira **nova**, **igual**, **mudou** ou **inválida**.
   - Duplicidade por nome: mercado ou produto com o mesmo nome, nota com a mesma chave NFC-e (ou mesmo mercado, número e data),
     evento do bebê com a mesma chave → é o mesmo registro, e os filhos passam a apontar para o id de hoje.
   - Relações: item que aponta para nota inexistente é inválido e não entra; produto inexistente fica vazio (aviso).
   - Segredos não contam como diferença, e quando uma linha é trocada os segredos de hoje continuam nela (`segRepor`).
   - Backup de outra conta: troca o dono, o caminho dos anexos e tira o "criado por"; exige marcar uma caixa a mais.
   - `newsletter_edicoes` fica só no backup (a edição com IA depende do registro da chamada em `ia_uso`).
4. **Prévia**: tabela por tabela, avisos, as linhas que entram e os campos que mudaram. Nada foi gravado até aqui.
5. **Confirmação**: caixa "baixar uma cópia de hoje antes" (marcada), caixa "trocar as que mudaram" (desmarcada) e o `confirm()`.
   - Novas entram por `insert`: se a linha passar a existir nesse meio-tempo, o banco recusa em vez de sobrescrever.
   - Trocas só por `upsert` e só com a caixa marcada. Nada é apagado.
   - Anexos do `.zip` vão com `upsert:false`: os que já estão no cofre ficam como estão.
   - Se parar no meio, a mensagem diz o que entrou; abrir a prévia de novo mostra o resto (o que entrou aparece como igual).

A restauração antiga (Sistema → Restaurar) fazia `upsert` direto, sobrescrevia anexos e trazia a chave dos atalhos: foi removida.

### Central Fiscal: tentativas e histórico no backup (Lote 1.6)
`notas_fiscais_tentativas` e `notas_fiscais_situacoes` (migration 037) entram no backup (JSON, `.zip` e pacote completo) como `so:"exportar"`: o banco só deixa a função `nota_fiscal_salvar_doc` gravá-las, então a restauração **não** as escreve; `nota_id` e `tentativa_id` guardam o vínculo no arquivo. O pacote "com fotos e PDFs" inclui os originais guardados em tentativas (inclusive de nota bloqueada). Nada fiscal vai a destino público. A auditoria `seguranca_estado()` só enxerga a trava "mfa" dessas tabelas depois da migration 038 (proposta: rode `supabase/038_seguranca_estado_tentativas.sql` e confira com `supabase/conferencias/038_conferir_producao.sql`).

### Central Fiscal na restauração (Lote B)
Só as tabelas `notas_fiscais`, `notas_fiscais_itens` e `notas_fiscais_docs` têm regras próprias (veja docs/fiscal.md): nota conferida de hoje e os filhos dela não mudam (contados como "congelados" na prévia); o registro de documento nunca é trocado; a conferência original volta **depois** dos itens e documentos, com a autoria histórica; cada documento é conferido (tipo, arquivo no pacote, tamanho e SHA-256) antes de gravar e, em outra conta, ganha o caminho da conta nova. Anexo fiscal fora do plano é ignorado e contado, sem interromper os demais. **Nenhuma outra tabela e nenhum outro anexo mudou** (Compras, Eddie, Olivia, documentos).

## Verificação em duas etapas (TOTP)

- Supabase Auth: TOTP é grátis e vem ligado em todos os projetos; MFA por SMS é pago (não usado). Não existem códigos de
  recuperação: o Supabase recomenda **um segundo app autenticador** como reserva (até 10 por conta).
- Ativar: `auth.mfa.enroll` (QR code e chave) → `challengeAndVerify` com o primeiro código. Cadastro não confirmado é desfeito na próxima tentativa.
- Login: depois da senha, se `nextLevel` é `aal2` e a sessão está em `aal1`, o site pede o código **antes de ler qualquer tabela**
  (`mfaPrecisa`/`mfaPedir` em `js/app.js`). Sem app cadastrado, nada muda.
- Desativar: pede um código atual antes de `unenroll` (quem só tem a senha não desliga a proteção).
- **No banco (022)**: `rac_aal_ok()` + política `as restrictive` "mfa" em todas as tabelas pessoais e nos cofres `familia` e `backups`.
  Quem tem fator confirmado só lê e grava com a sessão `aal2`; quem não tem continua com `aal1`. Sem o 022 o código é pedido pelo site,
  mas o banco ainda aceitaria só a senha (a Central avisa).
- Nada liga MFA sozinho e nenhuma conta é bloqueada: vale só para quem cadastrar.
- As Edge Functions usam a chave do servidor (sem RLS): rotina, Garmin, atalhos do iPhone, IA e Newsletter não mudam.

## Entrar com Face ID (passkeys)

**Auditoria (31/10/2026):**
- SDK do site (`@supabase/supabase-js@2.117.3`): tem `auth.signInWithPasskey()`, `auth.registerPasskey()` e
  `auth.passkey.list/update/delete`. Ele mesmo faz a cerimônia WebAuthn (`navigator.credentials`), com credenciais
  *discoverable* (o iPhone mostra as contas que têm passkey ali; não precisa digitar o e-mail). O recurso é **experimental**
  no Supabase (a API pode mudar); o cliente liga a opção `experimental: { passkey: true }` em `mercado.js`.
- Projeto: `/auth/v1/settings` respondeu `passkeys_enabled: false` → hoje o servidor recusa com `passkey_disabled`
  (conferido no navegador; o site mostra "ainda não foi ligado"). A documentação não cita custo.
- **AAL**: no código do Supabase Auth (`internal/models/amr.go`), a entrada por passkey gera `amr: passkey` e sessão **aal1**,
  igual à senha; só TOTP, telefone, WebAuthn-MFA e código de recuperação dão aal2. Com o 022:
  - conta **sem** código (TOTP): Face ID entra direto e lê tudo (o 022 aceita aal1 de quem não tem fator);
  - conta **com** código: depois do Face ID o site pede o código **uma vez por entrada**; a sessão fica salva e renova sozinha
    (não pede ao abrir o app nem ao navegar). Cadastrar ou remover passkey também exige a sessão com código (regra do Supabase).
- Cada passkey é ligada à conta que estava logada quando foi cadastrada; `passkey.list()` só devolve as da própria conta.
  O site não usa a API de administrador.

**No site:** botão "Entrar com Face ID" na tela de entrar (só aparece se o navegador tem passkey), com a senha embaixo como
alternativa; na Central, o quadro "Entrar com Face ID" lista (nome, criada, último uso), cadastra ("Cadastrar o Face ID deste
aparelho", com o nome do aparelho e a data) e remove (com confirmação). A Fernanda vê e cadastra a dela. O Face ID não entra na
nota da proteção: ele facilita a entrada, mas a senha continua abrindo a conta.

**Decisão pendente (não implementada):** para quem tiver o código **e** o Face ID entrar sem digitar o código, a trava do 022
teria que aceitar `amr = passkey` como equivalente ao código. A passkey com Face ID é forte (aparelho + biometria, à prova de
phishing), mas o Supabase pede a verificação do usuário como "preferida", não "obrigatória": uma chave física sem PIN também
passaria. Por isso a trava ficou como está. Caminho recomendado hoje: usar **Face ID sem código**; quem quiser o código aceita
digitá-lo uma vez por entrada.

**Ligar (o dono, no painel):** Authentication → Passkeys → *Enable Passkey authentication*, com Relying Party Display Name
`Dia a Dia RAC`, Relying Party ID `raynercarvalho.com.br` e Origins `https://raynercarvalho.com.br,https://www.raynercarvalho.com.br`.
Não troque o RP ID depois: as passkeys cadastradas param de funcionar. O endereço `github.io` e o `localhost` não podem usar
passkeys desse RP ID (por isso o teste real só acontece no domínio, no iPhone).

**Teste no iPhone (depois de publicar):** Safari → entrar com a senha → Segurança → Cadastrar o Face ID → sair → Entrar com Face ID.
Repetir no app instalado na tela de início (ele tem a sessão separada do Safari, mas usa as mesmas passkeys do iCloud).
A Fernanda faz o mesmo no iPhone dela, com a conta dela.

## Recuperação de acesso

- **Senha esquecida**: Esqueci a senha (e-mail). Com MFA, o código continua sendo pedido.
- **Celular perdido**: entrar com o app reserva e desativar o perdido na Central.
- **Sem nenhum app**: o dono abre o painel do Supabase → Authentication → Users → a conta → remover o fator MFA. A conta volta a entrar só com a senha.
- **O dono sem nenhum app**: o próprio acesso ao painel do Supabase é a recuperação; proteja essa conta (com a 2ª etapa do Supabase).
- **Dados apagados por engano**: Restauração com o backup baixado ou o do servidor.

## Auditoria (31/10/2026)

| Item | Resultado |
|---|---|
| RLS | ligado em todas as tabelas de `public`; pessoais por `user_id = auth.uid()` (só o dono) ou `dono_da_casa()` (casa) |
| Visitante sem login (`anon`) | `revoke all` em todas as tabelas; `tests/seguranca.test.mjs` e `tests/banco.test.mjs` conferem no banco de verdade |
| Storage | `familia` e `backups` privados; caminho começa pela conta (`<dono>/...`); `backups` só leitura para o dono |
| Funções `security definer` | `search_path` vazio ou fixo, `execute` revogado de `public`/`anon`; só `ping()` é aberta (não lê dado) |
| Edge Functions | `garmin` (recusa membros da casa desde 20/12/2026, fora as notificações), `rac-ia`, `rac-newsletter`: recusam quem não entrou ou não tem a senha da rotina; CORS só para o site |
| Segredos | só a chave pública no código; VAPID em `rac_segredos` (sem acesso pelo site); senha da rotina no Vault |
| **Corrigido** | restauração que sobrescrevia linhas e anexos sem prévia; restauração que reativava a chave dos atalhos; backup sem `lista`/`bebe` e com a chave do Google Maps |
| **Novo** | a senha sozinha não bastava mesmo para quem quisesse 2ª etapa → trava `aal2` no banco (022) |
| Atenção | `pessoal.atalho` guarda só o SHA-256 da chave (a chave nunca é guardada) — fora do backup; `erros` aceita insert do próprio dono (registro de falhas, sem risco a terceiros) |
| Recomendado ao dono (painel) | Authentication → Policies/Providers: senha mínima de 8+ caracteres; "Leaked password protection" (só no Pro; o projeto está no Free, aviso do linter aceito pelo dono em 11/12/2026). **MFA: decisão do dono em 20/12/2026 de não usar 2ª etapa nem nenhum passo extra no login**; a trava `aal2` (022) só age para quem cadastra fator, então a proteção da conta é a senha. Compensações sem passo extra (auditoria de 20/12/2026): CSP no `index.html` (`tests/csp.test.mjs`), função `garmin` recusa membros da casa, actions dos workflows fixadas por SHA |

**Content-Security-Policy (20/12/2026):** meta no `<head>` do `index.html`. Só roda script do próprio site, de `cdn.jsdelivr.net`, `cdnjs.cloudflare.com`, `unpkg.com` e do Google (login e mapa); o único script embutido (tema) entra pela hash; `object-src 'none'`, `base-uri 'none'`. Biblioteca nova de outro host, ou mudança no script do tema, exige atualizar a política (o `tests/csp.test.mjs` reprova e, no Chromium, abre as telas do dono e da casa sem nenhuma violação). O GitHub Pages não envia cabeçalhos, então `frame-ancestors` não existe.

A conferência viva fica em `seguranca_estado()` (022): tabelas sem RLS, tabelas que `anon` lê, tabelas pessoais sem a trava,
cofres públicos e funções privilegiadas abertas a `anon`. Só nomes, nenhum dado.

### RAC Knowledge (062)
`conhecimento` e `conhecimento_historico` (`docs/conhecimento.md`): só o dono (a casa fica de fora), trava "mfa", `anon` e `service_role` sem privilégio, histórico só de leitura para o site (gravado pelo gatilho, que também recusa texto que pareça chave, token, chave privada ou CPF) e sem DELETE pelo site. Entram no catálogo e no backup (só exportam). Conferência: `supabase/conferencias/062_conferir_producao.sql`.

### Catálogo da auditoria

Fase 2 · A6 (13/11/2026). Até a 048, `seguranca_estado()` tinha uma **lista fixa** de tabelas pessoais e precisava ser recriada a cada tabela
nova (022, 033, 038, 043 e 048). A migration `supabase/050_seguranca_catalogo.sql` troca a lista por um catálogo no banco,
`public.seguranca_catalogo` (tabela, `trava_mfa`, `backup`, origem, motivo), preenchido com as mesmas 44 tabelas pessoais de antes, as duas
que ficavam de fora de propósito (`ia_precos` e `rac_segredos`) e o próprio catálogo. Só quem roda migration no SQL Editor escreve nele
(RLS ligado, nenhuma política, nenhum privilégio para `anon`, `authenticated` e `service_role`). A auditoria passa a conferir a trava "mfa"
de toda tabela do catálogo com `trava_mfa` e ganha dois itens informativos: `fora_do_catalogo` (tabela que existe e ninguém classificou:
aparece na Auditoria do dono como pendência e **não** entra sozinha na conferência, porque uma tabela não é confiável só por existir) e
`catalogo_sem_tabela`. RLS, visitante sem login, cofres e funções abertas continuam conferidos do mesmo jeito.

**Situação: APLICADA EM PRODUÇÃO em 27/11/2026** (migration `20261127163831`, Lote 1 do novo RAC; testes com Postgres de verdade no PGlite: `tests/seguranca_catalogo.test.mjs`).
Conferido por leitura: o hash do corpo de `seguranca_estado()` em produção é igual ao do arquivo; 47 linhas da própria 050 (44 com a trava "mfa", 35 no backup); o catálogo ficou sem privilégio de ninguém;
as 12 tabelas criadas depois da 050 (Inbox, Fiscal, RAC Knowledge, rotas do Garmin e sinais do Monitor) foram catalogadas com os mesmos blocos que as próprias migrations já traziam
(59 linhas), e depois a migration 070 acrescentou as 5 tabelas de espaços e Workspace (64 linhas). Nenhuma tabela fora do catálogo, nenhuma sem a trava, nenhuma legível por `anon`.
A conferência só de leitura é `supabase/conferencias/050_conferir_producao.sql` (a verificação 3 conta só as 47 da 050; as seguintes entram pelas suas migrations).
Desfazer: recriar `seguranca_estado()` com o texto da 048 e depois `drop table public.seguranca_catalogo`.

### Espaços e Workspace (070, Lote 1 do novo RAC, 27/11/2026)
`espacos`, `espaco_membros`, `workspace_paginas`, `workspace_versoes` e `workspace_pessoal`: RLS, trava "mfa" e nada para `anon`; `espacos`, `espaco_membros` e `workspace_versoes` sem escrita direta para o site
(só as funções `rac_*` e um gatilho gravam); quem pode o quê vem de `rac_papel_no_espaco` / `rac_pode_no_espaco` (derivadas de `auth.uid()`, nunca de parâmetro do cliente). Detalhe no
[Documento 16](planejamento/16-arquitetura-de-identidade-e-compartilhamento.md#estado-de-implementação-lote-1-27112026) e no teste `tests/espacos_sql.test.mjs`.

**Tabela nova, depois da 050** (na própria migration que cria a tabela):

1. RLS ligado, `revoke all ... from anon` e a política restritiva "mfa", como sempre;
2. `insert into public.seguranca_catalogo (tabela, trava_mfa, backup, origem, motivo) values ('nova', true, true, 'NNN', 'por quê') on conflict (tabela) do nothing;`
   (`trava_mfa` = dado pessoal, exige a trava; `backup` = entra no backup do site; tabela sem dado pessoal: `false, false` e o motivo);
3. **não** recriar `seguranca_estado()`;
4. se `backup`, a tabela em `NUCLEO.SEG_TABELAS` (com pk/fk); e sempre em `tests/seguranca.test.mjs` (sem login não lê).

`tests/seguranca_catalogo.test.mjs` falha se uma migration depois da 050 criar tabela sem catalogá-la, se o `backup` do catálogo divergir de
`NUCLEO.SEG_TABELAS`, se uma tabela com trava não tiver a política "mfa" ou se faltar no teste de segurança com o banco real.

## Casa (Fernanda) e Finanças e compras (decisão do dono, 16/11/2026)

O dono pediu que a Fernanda (papel casa, `membros`) tenha **acesso igual ao dele em toda a área Finanças e compras** (Central de Compras, Alimentação, Compras online,
Central Fiscal). Antes, o Radar de Preços, os alertas de preço, a junção de produtos, o canal da nota e a leitura de nota por IA eram só do dono. Como ficou
(migration `supabase/057_casa_radar_fiscal.sql`, **proposta, não aplicada** até o dono rodar; conferência só de leitura em `supabase/conferencias/057_conferir_producao.sql`):

| Parte | Antes | Agora |
|---|---|---|
| `pessoal` | só o dono | a casa lê e grava **7 chaves** (a sétima, `mercado-areas`, é da migration 064, aplicada em 20/11/2026) na linha do dono (política "casa compartilha"): `radar-config`, `radar-pagos`, `radar-vinculos`, `mercado-equivalencias`, `mercado-alertas`, `mercado-canais`. A chave `mercado-areas` (áreas de consumo e categorias, 20/11/2026) é a 7ª, liberada à casa pela **064** (aplicada em 20/11/2026): dono e Fernanda leem e gravam a mesma linha. Qualquer outra chave continua invisível para ela |
| Radar (9 tabelas) | política "so o dono" (`dono = auth.uid()` e fora de `membros`) | política "casa" (`dono = dono_da_casa()`); linhas novas nascem do dono da casa; a trava "mfa" continua |
| Função `radar` | 403 `sem_permissao` para membro | a casa usa na conta do dono; a rotina e o push seguem só para o dono |
| Central Fiscal (foto/PDF, situação, entrada no Mercado) | as 3 funções recusavam quem não era o dono da casa; políticas restritivas "foto so dono"; tentativas e histórico só do dono | sem a linha "só o dono da casa" (editada dentro da definição existente: **não ativa a 039/040 se ainda não aplicadas**; rodar a 057 de novo depois de aplicá-las); sem as políticas "foto so dono"; a casa lê tentativas e histórico |
| IA fiscal (`fiscal.nota`) | `acoes.ts` só `dono`; trava `ia_config_fiscal_so_dono` | `acoes.ts` aceita `casa`; a trava do banco sai; **só liga quando o dono roda `supabase/058_ligar_ia_fiscal_casa.sql`** (acrescenta `fiscal.nota` em `acoes_casa` e `acoes_reais_casa`; arquivo à parte porque é a única parte que gera custo), com a casa em REAL |

**Continua só do dono:** importar do Gmail (usa o e-mail dele), custos de IA, Sistema, backup e restauração, RAC Hoje (`hoje.analise`), Newsletter (`newsletter.resumo`),
aviso de preço por push (a rotina trata só o dono) e a função `garmin` (não foi tocada). O MFA (`rac_aal_ok()`) vale para a casa em tudo isso.
**Custos:** a Fernanda passa a poder disparar buscas pagas do Radar (mesma chave, mesmo limite e mesma conta do dono) e, quando o dono ligar, a leitura fiscal por IA
(mesmo orçamento de IA da casa). **Dados compartilhados:** ela edita os mesmos produtos, lojas, vínculos, junções e ajustes de alertas do dono, não uma cópia.
**Ordem de publicação:** SQL (057) → função `radar` → função `rac-ia` → site; por último a 058 (liga a IA fiscal para a casa; o mesmo arquivo traz o comando de desligar).

### Minhas Finanças: só o dono, inclusive diante da casa (091, 13/12/2026, aplicada)

**Minhas Finanças (`#minhas-financas`) não faz parte da área compartilhada "Finanças e compras".** Decisão do dono: é exclusivamente dele, e a Fernanda não vê nada. Detalhe em `docs/minhas-financas.md`, seções 1, 3.4 e 7.

- **Banco (15 tabelas `mf_*`):**
  - política "so o dono": `dono = auth.uid()` e quem está logado fora de `membros`;
  - trava "mfa" restritiva;
  - `revoke all` de `public`, `anon`, `authenticated` e **`service_role`**, com grants só a `authenticated`;
  - `mf_alteracoes` só leitura e apagar (grava apenas o gatilho `mf_registrar_alteracao`, SECURITY DEFINER e sem execução para ninguém);
  - filhas referenciam a pai por `(id, dono)`;
  - as 15 tabelas estão no catálogo da auditoria (050) com trava e backup.
- **Sem `service_role`:** nenhuma rotina do servidor (resumo da manhã, Monitor, backup semanal, IA) lê estes dados. O backup semanal do servidor usa uma lista fixa sem `mf_*`, então nada falha. Os dados vão só no backup baixado pelo dono (Sistema → Exportar tudo) como `so:"exportar"`: a restauração automática **não** os recoloca, o que fica como pendência registrada.
- **Função `minhas-financas`:**
  - `verify_jwt` ligado; JWT conferido e 2ª etapa;
  - membro da casa recebe 403 antes de ler;
  - grava **com o JWT do dono**, portanto sob a mesma RLS, e não usa chave de serviço;
  - credenciais do provedor só nos Secrets (`PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`);
  - resposta e log só com códigos e contagens.
- **Site:**
  - rota sem `casa:true` e guarda `isOwner()`;
  - nenhum provedor, widget, Busca, Timeline, RAC Hoje, Sinais, resumo ou Inbox lê `mf_*` (teste estático);
  - nada em `localStorage`; erro registrado só com o código.
- **Conferido no banco real em 13/12/2026** (transação desfeita no fim):
  - dono: lê, grava e o histórico registra;
  - Fernanda: 0 linhas; insert negado (42501), mesmo informando o id do dono; update e delete afetam 0 linhas;
  - `anon` e `service_role`: negados (42501).
- **Conferido na função publicada:** sem token 401; com a chave pública e sem usuário, 401 `sem_login`; GET 405.

### Central Fiscal: rotinas, consulta oficial e retomada (20/11/2026; migration 060 proposta, não aplicada; 061 reservada em `supabase/propostas/`; função `fiscal-consulta` não publicada e DESLIGADA por padrão)
- Tabela nova `notas_fiscais_consultas` (log das consultas oficiais): RLS ligado, sem `anon`, só `SELECT` para quem entrou (política da casa + trava restritiva "mfa"), no catálogo da auditoria e no backup (`SEG_TABELAS`, `dep: "060"`); **ninguém escreve direto**, só as funções `security definer` (`search_path` vazio). O `service_role` não herda privilégio de tabela: acessa só pelas funções, que só ele executa (`nf_validacao_pendentes`, `nf_validacao_registrar`, `nf_entradas_retomar`, `nf_entradas_reconciliar`, `nf_rotina_fiscal_sql`).
- **Situação fiscal só muda com evidência oficial** (origem `sefaz_ws`, mesma chave, cStat e protocolo válidos, evidência registrada); resultado sem evidência vira `invalida` e nada muda. Sem CPF no log (constraint `nf_tem_cpf`). Cancelamento posterior preserva compra e histórico.
- A função `fiscal-consulta` (consulta SEFAZ **não habilitada**: sem `FISCAL_CONSULTA_ATIVA=1` e certificado ela não consulta nem grava nada) entra só pela senha da rotina (`rac_rotina_ok`, Vault `rac_rotina`; nenhum segredo novo no banco); credenciais da SEFAZ (certificado e endereços) seriam **Secrets da função**, nunca no repositório nem no banco. Sem elas: "indisponível", nada muda. O portal público da SEFAZ não é raspado.
- O job `fiscal-entradas` (060, SQL, a cada 6 h) está no Monitor e no Documento 05; o `fiscal-validacao` (061) só existirá quando a consulta oficial for habilitada. Confirmação humana nunca é repetida nem criada pela rotina; a retomada usa as decisões já guardadas; a reconciliação só liga a compra existente (mesma chave) com `gera_despesa = false`.
- **Ordem:** 060 → site (a função e a 061 ficam para o lote da SEFAZ). Conferência: `supabase/conferencias/060_conferir_producao.sql`; diagnóstico: `060_diagnostico_notas.sql` (só leitura).

### Central Fiscal: confirmação única e a tabela `notas_fiscais_entradas` (16/11/2026; migration 059, proposta, não aplicada)
- Tabela nova **`notas_fiscais_entradas`** (uma linha por nota confirmada: quem clicou em "Estou de acordo", quando, as decisões de produto e o estado da entrada no Mercado): RLS ligado; política "casa" **só de leitura**; trava restritiva **"mfa"**; `revoke all` do anon e do authenticated e `grant select` só para quem entrou (**ninguém escreve direto**; só as funções); entra em `NUCLEO.SEG_TABELAS` (só exportar) e em `seguranca_estado()` (lista da trava "mfa").
- Funções `nota_fiscal_confirmar` e `nota_fiscal_entrada_mercado`: **SECURITY DEFINER** com `search_path` vazio (como a 037, para a trilha não ser forjável); conferem login, MFA (`rac_aal_ok()`) e a casa por conta própria e gravam sempre com `user_id = dono_da_casa()`; **dono e casa** (sem a linha "só o dono"). Os ajudantes `nf_mercado_lancar` e `nf_entrada_processar` **não são executáveis** por quem entrou. `anon` não executa nenhuma. Não chamam IA, não criam despesa e não alteram `notas_fiscais` nem os itens originais.
- A 059 **não enfraquece** RLS, MFA, validações nem a proteção do Storage; a gravação fiscal continua sendo a da 034/037/039. Limite conhecido: as funções chamadas por dentro rodam com o dono da função (RLS não se aplica ao que elas gravam; por isso cada gravação filtra a casa explicitamente e a validação de MFA/login é refeita).
- **Ordem:** 034 → 037 → 038 → 039 → (057, para a Fernanda gravar foto/PDF) → **059** → site. Depois: `supabase/conferencias/059_conferir_producao.sql`. A 040 foi substituída e **não deve ser aplicada**.

### Central de Compras: integridade e a tabela `compras_revisoes` (20/12/2026; migration 103)
- Tabela nova **`compras_revisoes`** (decisões sobre compras repetidas e a cópia integral do que foi arquivado): RLS ligado; política "casa" **só de leitura**; trava restritiva **"mfa"**; `revoke all` do anon e do authenticated e `grant select` só para quem entrou (**ninguém escreve direto**; só as funções); catálogo da auditoria (050) com backup; `NUCLEO.SEG_TABELAS` (só exportar).
- Funções `compras_repetida_arquivar`, `compras_repetida_legitima`, `compras_nf_repetida` e `compras_revisao_desfazer`: **SECURITY DEFINER** com `search_path` vazio, exigem login e **MFA (aal2)**, filtram pela casa (`dono_da_casa()`), travam o par (`pg_advisory_xact_lock`) e só arquivam compra do **mesmo estabelecimento e mesmo valor**. `nf_existente_numero` não é executável pelo site (só dentro de `nota_fiscal_confirmar`).

## Implantação (nesta ordem)

1. `node --test tests/*.test.mjs` passando.
2. SQL Editor: rodar `supabase/022_seguranca.sql` inteiro (pode rodar de novo). Depois, tirar a linha `-- status: pendente` do arquivo.
3. Conferir em Authentication → Multi-Factor que o TOTP está ligado (vem ligado) e ligar as Passkeys (seção Face ID acima).
4. `git push` (versão `2026-10-31.6`).
5. No site: Segurança → conferir a Auditoria (tudo ✓), baixar um backup, abrir a prévia da restauração com ele (deve dar tudo "igual").
6. Cadastrar o Face ID no iPhone (Safari e app instalado) e testar sair/entrar; a Fernanda faz o mesmo na conta dela.
7. Opcional: ativar o código (TOTP) e cadastrar um app reserva (com ele, o Face ID pede o código uma vez por entrada).

Não há Edge Function nova nem alterada. Desfazer o 022: `drop policy "mfa" on public.<tabela>` em cada tabela e `drop policy "mfa cofres" on storage.objects`
(o site continua funcionando, só o banco deixa de exigir o código).

## Testes

- `tests/nucleo.test.mjs`: limpeza de segredos, formato e assinatura, conferência (arquivo estranho, sem id, repetido, resumo errado,
  conteúdo alterado), plano (novas/iguais/mudadas, troca só se pedir, duplicidade por nome, relações, outra conta, segredos preservados), nota.
- `tests/central.test.mjs`: o 022 (pendente, reexecutável, trava em todas as tabelas pessoais e nos cofres, funções fechadas, histórico só
  acrescenta), regras da restauração (prévia, confirm, insert, upsert só com a caixa, anexos sem sobrescrever, nada apagado), login pede o
  código antes de ler, rotas, menu, papel casa, service worker, garmin intocada.
- `tests/navegador.test.mjs`: a página num iPhone (375 px) com banco simulado: quadros, sem rolagem lateral, backup sem segredos,
  prévia sem gravar, confirmação e só insert, cadastro do app e o código no login.
- `tests/seguranca.test.mjs`: `seguranca_eventos` fechada para quem não entrou (banco de verdade).

## Captura universal e Biblioteca (Lote 4, 28/11/2026)

- `captura_itens`: caixa de entrada da Captura, **privada do autor** (a política só deixa ler e mexer em `criado_por = auth.uid()`, mesmo em espaço compartilhado e mesmo para o dono do espaço). `biblioteca_itens`: por espaço (lê quem lê o espaço, edita quem edita). As duas têm RLS, nada para `anon`, trava restritiva `mfa`, catálogo da auditoria e backup (só exporta).
- Bucket **privado** `captura` (50 MB; imagens, PDF, texto, planilhas, documentos, zip e vídeo curto; sem SVG, HTML nem executável). Caminho `<espaço>/<autor>/<pasta>/<arquivo>`; a função `cap_arquivo_pode` decide: só o autor grava (em espaço que edita); quem lê o espaço só abre o arquivo que um item da Biblioteca daquele espaço aponta; arquivo apontado não se apaga; a trava `mfa` vale no bucket. Arquivos abrem só por **URL temporária** (120 s). Nenhuma URL pública, nenhum dado pessoal em log ou serviço externo; nada é enviado a IA.
- Conferência em produção: `supabase/conferencias/071_conferir_producao.sql`.

## RAC Memórias e o Cloudflare R2 (074, 02/12/2026)
- Fotos e vídeos ficam no bucket **privado** `rac-arquivos` do Cloudflare R2; as chaves (`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT`) só nos Secrets da função `rac-arquivos`, nunca no site, no repositório ou em resposta. O site recebe só URLs temporárias (envio 15 min, leitura 2 h).
- Tabelas `arquivos`, `mem_momentos`, `mem_midias`, `mem_albuns`, `mem_album_itens`: RLS por espaço (Casa), trava "mfa", nada para anon, catálogo da auditoria. O site só **lê** `arquivos`; criar, concluir e apagar passam pelas funções `arq_*`, executáveis só pelo servidor, que conferem login, 2ª etapa e papel no espaço com os claims do usuário.
- **Backup:** o backup do site exporta só os metadados (só-exportar, `dep:"074"`); **os objetos do R2 não entram no backup do site**. A cópia dos originais continua sendo responsabilidade do dono (ex.: biblioteca do iPhone/iCloud) até haver uma rotina de cópia do R2.
- **GPS das fotos (112, autorização expressa do dono em 24/12/2026):** o ponto exato é gravado em `mem_midias` (lê o espaço Casa) e, enquanto a foto está na Caixa de entrada, em `captura_itens.leitura` (só o autor). `mem_pontos` não devolve foto perto de casa ou trabalho, nem ponto algum sem casa cadastrada. Ao OpenStreetMap vai só o ponto arredondado (~1 km). Coordenada não vai a log, aviso, URL nem fila do aparelho (só a foto que o aparelho precisou recodificar leva a leitura na fila).
- **Limite aceito:** quem edita o espaço Casa lê `mem_midias` direto e, testando pontos, conseguiria deduzir onde ficam a casa e o trabalho; o espaço é só do casal.
- **Caixa de entrada inteligente:** só do dono. A cópia da foto que virou memória é apagada 30 dias depois, com a memória intacta e a observação já copiada (`cap_memorias_vencidas`/`cap_memorias_apagar`, só `service_role`).
- **Repetidos (113):** `cap_repetido` recebe a pessoa e só roda no servidor; o site usa `cap_repetido_meu`, sempre da pessoa conectada e com a trava da 2ª etapa. Responde só onde o arquivo está (Memórias dos espaços da pessoa ou a própria Caixa), nunca de outra pessoa.
- Diagnóstico do R2 sem login de usuário: só com a senha da rotina (Vault), testa um objeto temporário fora dos espaços (`docs/memorias.md`).


## RAC Memórias · migration 075 aplicada
A migration 075 (aplicada em 02/12/2026) acrescenta título, descrição e data própria da memória em `mem_midias`. A correção da data passa a gravar `memoria_em`, preservando `arquivos.capturado_em` como metadado original. Os objetos do R2 continuam fora do backup do site; a migration não altera bucket, chaves, URLs ou permissões de objetos.

## Inventário de dados sensíveis

O mapa de domínios, estruturas, armazenamento, retenção conhecida e lacunas está em `docs/inventario-dados-sensiveis.md`. Ele não define expurgo automático; prazos precisam de decisão explícita do proprietário.

## Auditoria técnica complementar · 07/12/2026

Auditoria de leitura no banco de produção, sem alteração de dados.

### Inventário e políticas

- 85 tabelas nos schemas `public` e `storage` examinadas: **nenhuma sem RLS**.
- Catálogo `public.seguranca_catalogo`: 75 entradas; nenhuma tabela pública fora do catálogo.
- Nenhuma tabela marcada com `trava_mfa` sem política restritiva `mfa`.
- Buckets `familia`, `backups` e `captura`: todos privados.
- `storage.objects`: RLS habilitado e 12 políticas verificadas; as políticas de acesso são destinadas a `authenticated`, com travas restritivas de MFA nos cofres.
- Cofre `backups`: 6 objetos no momento da auditoria; backup mais recente em 06/12/2026. O limite documentado é de 8 cópias semanais.
- Duas tabelas internas sem políticas próprias (`rac_segredos` e `seguranca_catalogo`) não concedem privilégios diretos de leitura ou escrita a `anon` ou `authenticated`.

### Funções privilegiadas

- 57 funções `SECURITY DEFINER` no schema `public`; todas têm `search_path` configurado.
- Nenhuma executável pelo papel `anon`.
- 24 executáveis por `authenticated`; as demais não são diretamente executáveis por esse papel.
- A única função com SQL dinâmico é o gatilho `rls_auto_enable()`: usa `search_path = pg_catalog` e formata identificadores com `%I`.
- As funções executáveis por usuários autenticados foram examinadas por finalidade e verificações de identidade/permissão. As rotinas de escrita privilegiada fiscal, IA e processamento permanecem sem execução direta por `authenticated`.

### Testes de identidade no banco real

Foram feitas consultas somente de leitura com o papel `authenticated`, usando:
- identidade do proprietário da casa;
- identidade de membro da casa;
- identidade externa sem vínculo com a casa.

O proprietário e o membro receberam os dados compartilhados conforme as regras existentes. A identidade externa recebeu zero linhas nos conjuntos pessoais examinados, incluindo notas, itens, produtos, dados pessoais, dados da criança, registros, notas e documentos fiscais, tentativas fiscais, credenciais do Inbox e Storage.

A função `seguranca_estado()`, executada com a identidade do proprietário, retornou listas vazias para: tabelas sem RLS, tabelas legíveis por anon, tabelas sem trava MFA, cofres públicos, funções SECURITY DEFINER abertas a anon, tabelas fora do catálogo e entradas do catálogo sem tabela correspondente. A mesma consulta informou zero fatores TOTP verificados na conta do proprietário: a trava MFA está corretamente configurada, mas só exige AAL2 depois que o usuário cadastra um fator.

### Melhorias de cobertura em andamento

- O teste de acesso anônimo ao Storage foi ampliado para verificar os três buckets (`familia`, `backups` e `captura`), não apenas o cofre da família.
- O workflow de segredos usa Gitleaks CLI v8.30.1, fixado por digest, com clone completo, `git --log-opts=--all` para percorrer todas as referências e varredura dos arquivos atuais. A primeira execução da Action oficial examinou apenas os 11 commits da PR; por isso não foi tratada como auditoria integral e foi substituída pela execução direta. A primeira tentativa de varredura do histórico foi bloqueada pelo Git no container (`dubious ownership`). Após corrigir o acesso seguro ao checkout, a varredura real do histórico percorreu 1.205 commits e aproximadamente 35,13 MB; a varredura dos arquivos atuais percorreu aproximadamente 13,30 MB. **As duas terminaram com zero achados.** Na triagem anterior, as ocorrências foram classificadas como fixtures sintéticas de testes sem rede e a chave `sb_publishable_` do Supabase, confirmada como idêntica à chave pública do site. Não foi identificado segredo real. As 17 fingerprints históricas únicas estão registradas em `.gitleaksignore`, cada uma vinculada a commit, arquivo, regra e linha; não há exclusões por diretório. Os falsos positivos atuais foram tratados com comentários de linha, allowlist restrita de regra/caminho/formato e divisão de fixtures. Resultado final: histórico e arquivos atuais sem achados.
- O shell principal do painel recebeu `noindex, nofollow`. Isso reduz indexação por mecanismos de busca, mas **não é controle de acesso**.

### Limites desta auditoria

A validação acima comprova os cenários de leitura consultados e o estado das políticas no momento da execução. Não substitui teste de escrita cruzada com duas contas autenticadas reais, teste de restauração de backup em ambiente isolado nem varredura Gitleaks concluída. Esses itens permanecem no plano de trabalho. A restauração não foi executada em produção para evitar risco aos dados.
