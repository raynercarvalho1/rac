# RAC Memórias · desenho aprovado para a entrega 1 (etapas 1 a 3)

**Estado (02/12/2026):** desenho aprovado pelo dono e implementado (plano em `23-rac-memorias-plano.md`; técnico em `docs/memorias.md`). Migration 074 aplicada e conferida; função `rac-arquivos` v3 (`rac-arquivos@1.2`, com as correções da revisão independente) publicada e com o R2 validado (escrita, leitura e exclusão de objeto temporário); site na versão `2026-12-02.4` pelo PR do lote. Falta a validação do dono no iPhone. Decisões do dono marcadas **(dono)**; o resto é escolha técnica do agente, marcada **(técnica)**, corrigível.

## 1. Intenção
O arquivo digital da história da família: fotos, vídeos, momentos, lugares e pequenas histórias que Rayner e Fernanda guardam e revisitam ao longo dos anos. Não é só galeria: linha do tempo, mapa, álbuns, momentos, "Neste dia" e o crescimento da Olivia. Prioridade para o iPhone (440 × 956 pt), bom também no desktop, bonito nos dois temas.

## 2. Decisões do dono
- **Escopo familiar e compartilhado (dono):** Rayner e Fernanda (papel casa) adicionam, editam, organizam, favoritam e **os dois podem excluir de vez**. A permissão vale só para Memórias; nada de outros dados pessoais se abre.
- **Armazenamento (dono):** Cloudflare R2, bucket privado `rac-arquivos`, token só de objetos daquele bucket; secrets `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT` nos Secrets das Edge Functions (informado pelo dono; **conferir** antes de publicar).
- **Originais sempre preservados (dono)**, com versões otimizadas à parte; envio em partes e com retomada; data original preservada e corrigível; lixeira antes da exclusão definitiva.
- **Mapa só com o que for escolhido (dono):** coordenada no arquivo não autoriza exibição.
- **Momentos manuais e sugeridos (dono);** a sugestão automática fica para a etapa de IA.
- **Entrega 1 = etapas 1 a 3 juntas (dono, opção C):** fundação R2 + linha do tempo, momentos, álbuns, favoritos, mapa selecionado, busca por data e local, Neste dia, Crescimento da Olivia, linha do tempo por idade.
- **Caminho A (dono):** envio direto do aparelho ao R2 com autorização temporária emitida pelo Supabase.
- Volume previsto (dono): ~300 fotos e ~100 vídeos por ano (≈ 18 GB/ano com vídeo 4K; ≈ US$ 0,12/mês no fim do 1º ano).

## 3. Não é desta entrega
Identificação de pessoas por IA (etapa 4, ainda não pedida; o Claude não reconhece pessoas pelo rosto, então o caminho é um modelo que rode no aparelho e agrupe os rostos para o dono dar o nome); importar do iCloud ou Google Fotos; mover os arquivos dos outros módulos (plano separado: backups → Família/Compras/Captura → notas fiscais); converter vídeo; link público; edição de imagem; widget na Minha Casa e provedor da Timeline/Busca do RAC (próximo lote, por `js/prov.js`).

## 4. Anti-objetivos (reprovam a entrega mesmo funcionando)
Bucket público ou URL permanente; chave do R2 no navegador; original substituído por versão comprimida; arquivo pela metade aparecendo como pronto; localização exibida sem escolha; a Fernanda enxergando dados pessoais de outros módulos; texto cortado ou rolagem lateral no iPhone; a experiência atual da Fernanda nos outros módulos alterada.

## 5. Abordagens consideradas
| | Como | Por que |
|---|---|---|
| **A · escolhida** | Função `rac-arquivos` assina URLs S3 temporárias (SigV4); o aparelho envia direto ao R2 em partes; leitura por URL temporária | Aguenta vídeo 4K, não passa arquivo pelo Supabase, custo zero, reaproveita as permissões do espaço; serve depois para os outros módulos |
| B · Worker porteiro com binding R2 | Arquivo passa pelo Worker | Segundo Worker para publicar e proteger, token atual sem permissão, CPU do plano grátis |
| C · Supabase Storage agora | — | Contradiz a decisão; 1 GB no plano grátis |

## 6. Arquitetura (técnica)
**Permissão:** tudo pertence ao espaço **Casa** do dono (`espacos.casa_de`, migration 070); ler = `rac_pode_no_espaco(espaco,'ler')`, escrever e excluir = `'editar'` (a Fernanda é editora pela regra viva de `membros`). Trava restritiva "mfa" (022), nada para `anon`, catálogo da auditoria (050), tabelas em `tests/seguranca.test.mjs` e em `NUCLEO.SEG_TABELAS` (só metadados; os arquivos do R2 não entram no backup do site: registrar no `docs/seguranca.md`).

**Migration `074_memorias.sql`** (numerar conferindo `supabase/` e `supabase/propostas/`):
- `arquivos` (camada compartilhada, reutilizável pelos outros módulos): espaço, criado_por, módulo, chave R2 do original (`<espaco>/<id>/original.<ext>`; derivados por convenção `mini.jpg` e `leve.jpg`, vídeo `capa.jpg`), tipo, tamanho, hash, largura, altura, duração, `capturado_em` + origem da data (`exif`, `arquivo`, `manual`), estado (`enviando`, `pronto`), `upload_id` e partes do multipart, `excluido_em`/`excluido_por` (lixeira), datas.
- `mem_midias` (1:1 com `arquivos`): momento (opcional), favorito (compartilhado), legenda, pessoas (para foto solta; a foto de um momento herda as pessoas dele). O envio oferece atalhos de pessoas (ex.: "Olivia aparece"), para o Crescimento da Olivia não depender de criar momento.
- `mem_momentos`: título, descrição, data (e data final opcional), `lugar_id` → `lugares` (073), cidade/estado/país (texto editável, preenchido do lugar quando houver), `mostrar_no_mapa` (padrão **falso**), pessoas (lista: Rayner, Fernanda, Olivia, Eddie e nomes livres), capa, favorito.
- `mem_albuns` (nome, descrição, capa, ordem) e `mem_album_itens` (álbum, arquivo, ordem; um arquivo em vários álbuns sem duplicar objeto).
- GPS das fotos: **gravado com o ponto exato desde 24/12/2026** (112, decisão do dono; antes não era); o lugar do momento continua à parte.

**Edge Function `rac-arquivos`** (`verify_jwt=true`; as chaves do R2 só aqui): `iniciar_envio` (confere 'editar', cria a linha `enviando`, abre o multipart e devolve URLs de partes de 10 MB e dos derivados, válidas por minutos), `estado_envio` (partes que faltam, para retomar), `concluir_envio` (completa o multipart, confere tamanho no R2 e só então marca `pronto`), `abortar_envio`, `urls_leitura` (em lote; variante mini, leve ou original; assinatura arredondada à hora para o navegador reaproveitar o cache), `excluir_definitivo` e `purgar_vencidos` (lixeira com mais de 30 dias; chamada pela própria tela ao abrir, sem cron novo). Assinatura SigV4 com `crypto.subtle`, sem dependência; teste com os vetores oficiais da AWS. Códigos de erro fechados; nenhum texto do R2 copiado.

**No aparelho** (`js/arquivos.js`, motor de envio, e `js/memorias.js`, tela; regras puras em `nucleo.js` com teste):
- Escolha pelo seletor do iPhone (várias fotos e vídeos). Gera miniatura (~400 px) e versão leve (~1600 px, JPEG) por canvas; vídeo ganha capa pelo primeiro quadro.
- Hash por parte com `crypto.subtle` (10 MB por vez, sem carregar o vídeo inteiro na memória) e hash composto do arquivo; o servidor confere tamanho e partes.
- Data: `DateTimeOriginal` do EXIF (leitor pequeno e puro no núcleo); sem EXIF, a data do arquivo; sempre corrigível.
- Envio de até 3 partes em paralelo, nova tentativa automática por parte. **Limite da plataforma:** com a página fechada o navegador perde o acesso ao arquivo; a retomada pede para escolher o mesmo arquivo de novo (reconhecido por nome, tamanho e data) e envia só as partes que faltam. Com o app em segundo plano, o iOS pausa e o envio continua ao voltar.
- Vídeo toca do R2 pela URL temporária; vídeo HEVC que o navegador não tocar (Chrome antigo) mostra a capa e "Baixar original".

## 7. Telas (rota `#memorias`, `casa:true`, ambiente Minha Casa; Design System `rk*` e tokens; equivalentes nos temas do dono e da casa)
- **Início:** "Memórias · Nossa história, em imagens", ＋ e busca; atalhos Linha do tempo, Mapa, Álbuns e Olivia; cartão grande **Neste dia** (mesma data em anos anteriores; vazio desenhado); faixas **Adicionadas recentemente** e **Favoritos**; aviso de envio pausado.
- **Linha do tempo:** por ano e mês com cabeçalho fixo; momento = cartão com mosaico de 1 a 4 fotos, título, data, lugar; fotos soltas agrupadas por dia; alternância **por data / pela idade da Olivia**.
- **Momento:** capa, título, data, lugar, pessoas, descrição, grade; editar; adicionar mídia.
- **Visualizador:** tela cheia, deslizar entre itens, favorito, informações (data e origem, momento, álbuns), excluir, baixar original.
- **Álbuns:** grade de capas; álbum com ordem, capa, descrição, incluir e tirar.
- **Mapa:** Leaflet do `js/mapa.js` (`carregarLeaflet`); um marcador por lugar com a contagem de momentos marcados `mostrar_no_mapa`; filtro por período; lista por cidade, estado e país.
- **Crescimento da Olivia:** por mês de vida (nascimento = registro `nascimento` da Olivia, como em `js/bebe.js`), a partir dos momentos com a pessoa Olivia; comparar dois meses lado a lado; marcos (1º mês, 6 meses, 1 ano…).
- **Busca:** texto (título, descrição, álbum, lugar, cidade, estado, país), período, pessoa, favoritos; funciona sem lugar nem pessoa.
- **Lixeira:** restaurar e excluir de vez (os dois); some sozinho em 30 dias.
- **Envio:** folha com os arquivos escolhidos, momento novo ou existente (opcional), progresso por arquivo, pausado/retomar, erro com tentar de novo.
Todos com estados vazio, carregando, erro e sucesso; validação primeiro no iPhone 16 Pro Max.

## 8. Ações do dono antes da publicação
1. Cloudflare → R2 → `rac-arquivos` → Settings → **CORS Policy**: origem `https://raynercarvalho.com.br`, métodos `GET`, `PUT`, `HEAD`, cabeçalhos permitidos `content-type` e `x-amz-checksum-sha256`, cabeçalho exposto `ETag`, idade máxima 3600.
2. Nada mais: o agente confere os secrets, aplica a migration, publica a função e o site.

## 9. O que fica para quem constrói
Formato exato das respostas da função e do motor de envio; se o R2 aceita `x-amz-checksum-sha256` nas partes (se aceitar, o R2 rejeita parte corrompida; se não, fica a conferência de tamanho e partes); tamanhos finos das miniaturas; ordem dos commits do lote; nomes de funções conferidos contra os globais existentes.

## 10. Critério de conclusão
Rayner e Fernanda, cada um no seu iPhone: enviar fotos e um vídeo 4K grande, interromper e retomar; ver na linha do tempo do outro; criar momento com lugar e pessoas; montar álbum; favoritar; ver no mapa só o momento marcado; buscar por data e lugar; Neste dia e Crescimento da Olivia com dados reais; excluir, restaurar e excluir de vez. CI verde, migration conferida por leitura, função e site publicados e verificados.


## Atualização 02/12/2026 · datas e metadados por mídia (migration 075, aplicada)
- `mem_midias` ganha título, descrição e `memoria_em`, permitindo memórias sem momento vinculado.
- Datas independentes: captura original em `arquivos.capturado_em`; data atribuída à memória em `mem_midias.memoria_em`; data do acontecimento em `mem_momentos.data`.
- Regra única da data efetiva: `memoria_em` explícita → data do momento → captura original. A mídia com data própria aparece nessa data na linha do tempo mesmo que esteja vinculada a outro momento.
- A função `arq_corrigir_data` mantém o contrato RPC, mas passa a atualizar somente `memoria_em`. Campo vazio remove a data explícita e restaura a precedência automática.
- O formulário Adicionar registra título, data e descrição; o visualizador permite editar esses metadados.
- A migration 075 foi aplicada em produção em 02/12/2026 (versão `20261202224150`), preservando captura, data da memória e data do momento como informações distintas.


## Atualização 02/12/2026 · localidades estruturadas (migration 076)
- Migration 076 aplicada em produção: códigos de país ISO alpha-2, UF e município IBGE em `lugares` e `mem_momentos`; `lugares` também guarda cidade/estado/país como metadados próprios.
- Preservados os campos textuais legados e todos os registros; nenhuma inferência automática de códigos foi feita a partir de textos livres.
- Trigger `mem_localidade_guarda` valida lugar no mesmo espaço e propaga localidade estruturada para o momento quando disponível.
- Pendente como etapa seguinte: catálogo versionado offline (27 UFs, municípios IBGE, países/territórios) e atualização dos formulários para listas dependentes e preenchimento automático.


## Atualização 03/12/2026 · localidades (migration 077)
- Decisão simplificada: catálogo relacional próprio do RAC, sem API IBGE, sem códigos oficiais como chaves e sem catálogo mundial de cidades.
- `localidades_estados` contém 27 UFs; `localidades_municipios` contém 5.570 municípios e FK para estado. Carga SQL estática, versionada e sem dependência externa em runtime.
- `lugares` e `mem_momentos` passam a referenciar `estado_id` e `municipio_id`; os campos `uf_codigo` e `municipio_codigo_ibge` da 076 são preservados por compatibilidade e não recebem IDs inventados.
- Formulário de momento: país Brasil exibe estado e município dependente; trocar estado limpa município; país estrangeiro oculta os seletores brasileiros e mantém cidade/país como texto.
