# Inventário de dados e retenção do RAC

**Levantamento:** 07/12/2026  
**Finalidade:** identificar categorias de dados, localização, controles existentes e lacunas de retenção/recuperação.  
**Escopo:** inventário estrutural; não contém valores pessoais, documentos, tokens ou identificadores de contas.

## 1. Categorias de dados

| Domínio | Principais estruturas | Dados tratados | Acesso e proteção |
|---|---|---|---|
| Conta e espaços | Supabase Auth, `membros`, `espacos`, `espaco_membros`, `workspace_*` | Identidade, vínculo familiar, papéis, preferências e layouts | Autenticação; RLS; permissões por espaço; MFA/AAL2 quando há fator cadastrado |
| Finanças e compras | `mercados`, `notas`, `itens`, `produtos`, `orcamentos`, `compras_online*`, `pedidos*`, reembolsos e créditos | Compras, preços, valores, pagamentos, estabelecimentos e histórico | RLS; acesso do proprietário ou da casa conforme política; MFA condicional |
| Fiscal | `notas_fiscais*`, `notas_fiscais_entradas`, `notas_fiscais_consultas` | Dados de notas, emitentes, valores, itens, pagamentos, evidências, tentativas e metadados de documentos | RLS; MFA condicional; confirmação humana; Storage privado |
| Família e rotina | `pessoal`, `registros`, `bebe`, `lista`, rotinas e sinais | Anotações pessoais, eventos familiares, dados da criança e registros derivados | RLS; dados pessoais com MFA condicional; escopo do proprietário/casa conforme a tabela |
| Viagens | `viagens`, `viagens_precos`, `viagens_custos`, `viagens_silencio`, `viagens_uso`, `viagens_destinos` | Destinos desejados, trajeto e datas de viagens da casa (inclui quando a casa fica vazia), quantas pessoas viajam, preços, custos e o código da reserva (`bilhete.loc`) | RLS; dono e casa; MFA condicional. Sai para a SerpApi só trajeto, datas e composição do grupo, sem nomes; na busca de hotel, também o lugar que a pessoa digitou (pode ser um endereço), que fica guardado com o resultado em `viagens_precos` e vai ao Google Hotéis e ao Booking se ela tocar nos links; o aviso no celular não traz datas; o código da reserva não sai do banco nem vai às cópias |
| Saúde e atividade | `garmin_dia`, `garmin_ativ`, `garmin_rotas` | Atividade física, métricas de saúde e rotas simplificadas | RLS; rotas restritas ao proprietário; MFA condicional |
| Localização | `lugares`, `lugares_geocache` e dados de localização associados | Lugares salvos, geocodificação e referências geográficas | RLS; dados do proprietário; visualização de casa/trabalho com borramento onde documentado |
| E-mail | `inbox_contas`, `inbox_pastas`, `inbox_mensagens_ref`, `inbox_sincronizacao`, `inbox_credenciais`, `inbox_envios`, `inbox_regras`, `inbox_regras_feitas` | Metadados de cabeçalhos, pastas, cursores e controle de envio | RLS e MFA; credencial real no Vault; a tabela guarda apenas ponteiro |
| Fotos e vídeos | `arquivos`, `mem_midias`, `mem_momentos`, `mem_albuns`, `mem_album_itens` | Metadados, legendas, favoritos e referências a mídia | RLS por espaço; MFA condicional; objetos no bucket privado R2 com URLs temporárias |
| Segredos operacionais | `rac_segredos`, Supabase Vault e Secrets das Edge Functions | Chaves operacionais, credenciais e segredos de integração | Sem acesso direto do site; Vault/Secrets; não devem entrar em backups exportáveis nem no Git |
| Logs e monitoramento | `erros`, `rotina_log`, `sinais`, `seguranca_eventos` | Falhas, execuções e eventos de segurança | RLS; acesso restrito; vários registros são derivados ou excluídos do backup |

## 2. Arquivos e armazenamento

| Local | Conteúdo | Estado de proteção | Recuperação |
|---|---|---|---|
| Supabase Storage `familia` | Anexos e originais fiscais/familiares | Bucket privado; RLS; MFA condicional | Pacote de backup com fotos/PDFs para os fluxos já suportados |
| Supabase Storage `backups` | Backups semanais do RAC | Bucket privado; acesso restrito | 8 cópias semanais como limite documentado; 6 objetos encontrados em 07/12/2026 |
| Supabase Storage `captura` | Arquivos temporários/da Captura | Bucket privado; RLS | Confirmar política de retenção e inclusão no pacote de recuperação |
| Cloudflare R2 `rac-arquivos` | Originais e derivados de fotos/vídeos de Memórias | Bucket privado; URLs temporárias; acesso mediado pela função `rac-arquivos` | **Não incluído no backup do RAC.** Limitação já documentada e aceita no planejamento de Memórias: o proprietário mantém os originais na biblioteca do iPhone/iCloud até existir rotina independente de cópia do R2. Não é uma falha recém-introduzida; permanece como risco residual |



### Volume observado em 07/12/2026

- Cloudflare R2 / Memórias: 57 objetos ativos, aproximadamente 700.347.017 bytes (cerca de 668 MiB), sem objetos marcados como excluídos na tabela de metadados.
- Supabase Storage / backups: 6 objetos, aproximadamente 11.564.007 bytes (cerca de 11 MiB).
- O volume atual do R2 é pequeno o suficiente para estudar uma cópia incremental independente, mas o destino e os limites/custos do plano precisam ser confirmados antes da implementação.

## 3. Retenção conhecida

| Dado | Retenção documentada | Situação |
|---|---|---|
| Backups semanais do RAC | Mantém os 8 mais recentes | Automático; 6 encontrados na auditoria |
| Fotos/vídeos em Memórias excluídos | Lixeira de 30 dias | Limpeza ao abrir a tela; não há cron dedicado |
| Cache de cabeçalhos do Inbox | Reconstruível e apagável pelo proprietário; exclusão da conta remove os registros em cascata | Corpos e anexos não são armazenados pelo RAC |
| Corpos e anexos de e-mail | Não persistidos | Lidos sob demanda e mantidos apenas em memória/arquivo local |
| Logs, erros e eventos operacionais | Sem política global de expurgo confirmada neste levantamento | Definir prazo e mecanismo |
| Notas fiscais e documentos | Sem expurgo automático identificado | Preservação histórica; definir política de exclusão pelo titular |
| Objetos R2 de Memórias | Sem cópia de segurança independente confirmada | Lacuna de recuperação |
| Demais dados pessoais e de compras | Sem política global de retenção/expurgo confirmada | Definir prazo por domínio, sem apagar histórico automaticamente |

**Importante:** retenção de backup não é retenção do dado original. Excluir uma linha ou arquivo pode deixar cópias em backups antigos até a rotação correspondente.

## 4. Controles verificados em 07/12/2026

- RLS habilitado nas 85 tabelas examinadas nos schemas `public` e `storage`.
- Catálogo de segurança com 75 entradas; nenhuma tabela pública fora do catálogo.
- Nenhuma tabela marcada com trava MFA sem a política restritiva correspondente.
- Buckets `familia`, `backups` e `captura` privados.
- Nenhuma função `SECURITY DEFINER` do schema `public` executável por `anon`.
- Teste de leitura com identidade externa sem vínculo: zero linhas nos conjuntos pessoais examinados.
- Proprietário e membro da casa receberam dados compartilhados conforme as políticas.
- O TOTP do proprietário não estava cadastrado no momento da auditoria; a exigência AAL2 só é efetiva para contas que cadastram fator.

## 5. Ações recomendadas

1. **Alta — MFA:** cadastrar TOTP nas contas que acessam dados sensíveis; manter método autenticador reserva.
2. **R2 — risco residual aceito:** manter os originais na biblioteca do iPhone/iCloud, conforme decisão já registrada em `docs/planejamento/23-rac-memorias.md`. Se essa cópia deixar de existir ou se desejar recuperação independente do iCloud, avaliar uma segunda cópia fora da conta Cloudflare e testar restauração/hash antes de ativá-la.
3. **Média — retenção:** definir prazos para logs, eventos operacionais, metadados do Inbox e documentos fiscais.
4. **Média — restauração:** executar simulado de restauração em ambiente isolado, incluindo Storage.
5. **Média — exclusão:** documentar o que a exclusão de conta remove em cada serviço, inclusive Vault, Storage e R2.
6. **Contínua — segredos:** executar Gitleaks sobre o histórico Git e rotacionar qualquer credencial encontrada.

## 6. Limites

Este inventário descreve estruturas e controles observados; não é uma certificação de conformidade LGPD nem uma avaliação jurídica. Os prazos de retenção ainda não definidos precisam de decisão do proprietário antes de qualquer expurgo automático. Nenhum dado foi apagado ou alterado durante o levantamento.
