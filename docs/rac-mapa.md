# RAC Mapa e Lugares (Lote 6 do novo RAC, 28/11/2026)

O Mapa (`#mapa`, só do dono) junta num lugar só **onde as coisas aconteceram**, sem copiar nada: as fontes originais continuam donas do dado. Decisão-mãe: N-22 (Documento 19). Arquitetura: Documento 15, seção 6. Visual: Documento 20, seção 14.

## O que existe e quem é dono de quê
| Camada | Fonte (autoridade) | O que o Mapa faz |
|---|---|---|
| Percursos | `garmin_ativ` (fonte da Saúde) e `garmin_rotas` | Só lê. Filtra por período; selecionar destaca o percurso. Treino sem linha em `garmin_rotas` = "rota ainda não buscada" (a busca continua na Saúde). |
| Estabelecimentos | visão `compras`, `mercados` e a tabela `lugares` | Só entra quem tem **lugar confirmado**. Filtro por período e por **área de consumo** (a mesma configuração da Central de Compras). Cada item abre `#mercado/estabelecimento/<nome>`. |
| Lugares salvos | tabela `lugares` | Criar, editar, marcar, trocar posição e remover. Mostra origem (manual, geocodificado, importado) e precisão (exata, aproximada, só a área). |
| Viagens | — | Reservada no registro `MP_CAMADAS` (chip desligado e explicado). O módulo de viagens é do Lote 7; o Mapa **não inventa viagens** a partir de treinos ou compras. |

Marcar um lugar **nunca altera compra, nota ou treino**: a única coisa gravada fora de `lugares` é o vínculo `mercados.lugar_id` (uma coluna, opcional, `on delete set null`).

## Arquivos
- `js/prov-lugares.js` — provedor e camada de dados (`mpdLer`, `mpdSalvar`, `mpdRemover`, `mpdVincular`, `mpdGeocodificar`, importação das marcações da Saúde) e a busca global por nome de lugar (`provRegistrar`, privado, sem coordenada).
- `js/mapa.js` — a tela `#mapa`, o desenho compartilhado `mapaDesenhar` (Leaflet/OpenStreetMap, o mesmo carregador de `js/saude.js`) e o corpo do widget `mapaWidgetCorpo`.
- `js/widgets-modulos.js` — widget `mapa.percursos` (período; camadas percursos, estabelecimentos e lugares).
- `nucleo.js` — `lug*` (as antigas de Lugares da Saúde ficam como estavam; novas: `lugBorrar`, `lugPublico`, `lugNormalizar`, `lugGeoChave`, `lugGeoPodeBuscar`, `lugGeoAguardar`, `lugGeoCache`, `lugPercursos`, `lugEstabelecimentos`, `lugPeriodo`, `lugAparar`, `lugResumoCamadas`).
- `supabase/073_lugares.sql` (+ `conferencias/073_previa_migracao.sql`, `073_conferir_producao.sql`, `propostas/073_reversao_lugares.sql`).
- `css/rac.css` (bloco "Mapa"), `js/rotas.js` (`#mapa`, ambiente Minha Vida), `index.html`, `sw.js`.

## Banco (073)
- `lugares`: `id, espaco_id, criado_por, nome, tipo (estabelecimento|casa|trabalho|viagem|outro), lat, lon (5 casas), precisao (exata|aproximada|area), endereco, origem (manual|geocodificado|importado), origem_ref, criado_em, atualizado_em` e as colunas **geradas** `lat_borrada/lon_borrada` (centro da célula de 0,01°, cerca de 1 km).
- `lugares_geocache`: cache persistente da geocodificação (resultado e **falha**), só do dono.
- `mercados.lugar_id` (opcional) com gatilho: só aceita lugar visível a quem vincula.
- `lug_publicos(espaço)`: a leitura para widgets e outras pessoas; casa e trabalho voltam **sempre borrados**, com precisão `area` e **sem endereço** (também para o autor).
- RLS por espaço (`rac_pode_no_espaco`), trava restritiva `mfa`, nada para `anon`, catálogo da auditoria e backup (`NUCLEO.SEG_TABELAS`, só exportam).

## Privacidade de casa e trabalho
1. **No banco:** só o **autor** lê, altera e apaga linhas de tipo `casa` ou `trabalho` (nem o proprietário do espaço, nem editor, administrador ou leitor). Outras pessoas veem só o centro borrado, pela `lug_publicos`.
2. **Na tela:** casa e trabalho são desenhados como **área** (círculo de 550 m no centro da célula), nunca como ponto; tooltip sem endereço; o endereço só aparece no formulário de edição do próprio autor.
3. **No widget:** lê só pela `lug_publicos` (nunca a tabela), nunca roda em espaço compartilhado (`compartilhavel:false`, `exige:{dono:true}`) e **corta o começo e o fim dos percursos** a até 900 m dos centros borrados (`lugAparar`).
4. Nenhuma coordenada real em código, teste, fixture ou documento (teste de texto da 073 e dados artificiais nos testes).

## Geocodificação (sob demanda)
ViaCEP para CEP; Nominatim (só Brasil) para endereço. Só ao tocar em **Buscar no mapa** (nunca por tecla). Intervalo mínimo de 1,1 s entre consultas ao Nominatim (`lugGeoAguardar`). Resultado e **falha** ficam em `lugares_geocache` (a falha vale 30 dias; "Tentar de novo" ignora o cache). O resultado é só uma **sugestão** (marcador verde "Posição a confirmar"): quem grava é **Salvar**. Só o texto digitado sai do navegador: nada de nome de compra, treino ou coordenada. Sem geocodificação em lote. Google Maps continua opcional e fora do Mapa (a Saúde mantém a rota com chave própria).

## Migração de `PESSOAL.saudeLugares`
Cada marcação de `saudeLugares.mercados` virou **um lugar** (estabelecimento, precisão exata, origem `importado`, `origem_ref 'saudeLugares:mercados:<nome>'`) no **espaço pessoal** do dono (preserva a regra "só do dono"; a Casa/Fernanda não ganha acesso). O mercado de mesmo nome ganha `lugar_id`. O cache `enderecos` virou linhas de `lugares_geocache`. A tabela `pessoal` **nunca é alterada**: o cartão Lugares da Saúde segue lendo e gravando nela. Marcações novas feitas depois na Saúde entram no Mapa pelo botão **Importar** (nunca sozinho). Idempotente (índice único + `on conflict do nothing`), preserva edições posteriores e tem reversão (`propostas/073_reversao_lugares.sql`). Contagens antes e depois e conferência: registro de publicação no RAC Knowledge.

## Ligação com a Saúde
O cartão "Lugares: compras e passeios" e o "Mapa geral dos percursos" continuam como eram; ganharam só o botão **Abrir no Mapa** (`#mapa/lugares`, `#mapa/percursos`). `#mapa/<camada>/<período>` abre o Mapa já na camada e no período; `#mapa/lugares/<id>` foca um lugar.

## Testes
`tests/lugares_sql.test.mjs` (PGlite: RLS por papel, borrado, MFA, anon, vínculo, migração, idempotência, reversão), `tests/mapa_nucleo.test.mjs`, `tests/mapa_tela.test.mjs` (Chromium: camadas, filtros, estados, CRUD, geocodificação e cache, privacidade, widget, Saúde), `tests/mapa_visual.test.mjs` (3 larguras × 2 temas), `tests/lugares.test.mjs` (regras antigas da Saúde, intactas).

## Limites conhecidos
- Marcações feitas na Saúde **depois** da migração só chegam ao Mapa pelo botão Importar; marcações editadas no Mapa **não** voltam para `PESSOAL.saudeLugares` (a Saúde continua com a cópia antiga até uma consolidação em lote próprio).
- Sugestão pelo GPS dos treinos (`lugSugerir`) continua só no cartão da Saúde.
- Marcadores do mapa não são focáveis por teclado: a lista ao lado é a alternativa acessível, com as mesmas ações.
- Validação no iPhone real é do dono (as medições são em Chromium).
