# RAC Memórias (documento técnico)

O arquivo da história da família: fotos, vídeos, momentos, lugares e pequenas histórias, compartilhado entre o dono e a casa (Fernanda). Desenho aprovado: `docs/planejamento/23-rac-memorias.md`; plano: `23-rac-memorias-plano.md`.

## Onde está cada coisa
| Parte | Arquivo |
|---|---|
| Tela (`#memorias`, rotas `linha`, `idade`, `momento/<id>`, `ver/<id>`, `albuns`, `album/<id>`, `mapa`, `olivia`, `busca`, `favoritos`, `lixeira`, `pessoas`, `pessoa/<nome>`, `adicionar`) | `js/memorias.js`, CSS `.mm-*` em `css/rac.css` |
| Motor de envio (partes de 10 MiB, 3 em paralelo, retomada, prévias por canvas) | `js/arquivos.js` (`window.RACarquivos`) |
| Regras puras (EXIF, partes, linha do tempo, Neste dia, idade, busca, lixeira) | `nucleo.js` (`mem*`, `arqPartes`) |
| Função (assinatura SigV4, multipart, leitura, lixeira, diagnóstico) | `supabase/functions/rac-arquivos/` (`r2.ts`, `contrato.ts`, `servico.ts`, `index.ts`) |
| Banco | `supabase/074_memorias.sql` (aplicada em 02/12/2026) |
| Testes | `memorias_nucleo`, `memorias_sql`, `arquivos_r2`, `arquivos_servico`, `arquivos_motor`, `memorias_tela`; visual: `scripts/validacao_visual_memorias.mjs` |

## Como funciona
- **Permissão:** tudo pertence ao espaço **Casa** (070). Ler = `rac_pode_no_espaco(espaço,'ler')`; escrever, excluir e restaurar = `'editar'`. A Fernanda é editora pela regra viva de `membros`; nada de outros módulos se abre.
- **Envio:** o aparelho calcula o hash (SHA-256 da lista de SHA-256 de cada parte de 10 MiB) → `iniciar_envio` (mesmo hash e tamanho já pronto no espaço = não sobe de novo; envio do mesmo usuário em andamento = retoma) → PUT direto no R2 em partes por URL assinada (15 min; vencida = `estado_envio` dá novas) → `concluir_envio` (o servidor lista as partes **no próprio R2**, completa o multipart, confere o tamanho por HEAD e só então marca `pronto` e cria a mídia).
- **Objetos no R2:** `<espaço>/<id>/original.<ext>`, `mini.jpg` (400 px), `leve.jpg` (1600 px) ou `capa.jpg` (vídeo). Bucket privado `rac-arquivos`; leitura sempre por URL temporária (2 h, assinada com a hora arredondada para o navegador reaproveitar o cache).
- **Retomada:** com a página aberta, cada parte tenta até 3 vezes (rede caída e erro 5xx do R2 com espera crescente; URL vencida pede URLs novas); com a página fechada o navegador perde o arquivo: o Início mostra "envio pausado" e a pessoa escolhe **o mesmo arquivo** (nome, tamanho e data conferidos); só as partes que faltam sobem. Em `localStorage` (`rac-arq-pendentes`) ficam só metadados.
- **Data:** foto = `DateTimeOriginal` do EXIF (JPEG e HEIC); vídeo = criação do átomo `mvhd` do QuickTime/MP4 (lido em fatias pequenas, nunca o vídeo inteiro); sem nenhum dos dois, a data do arquivo (no iPhone pode ser a hora da escolha); sempre corrigível (`arq_corrigir_data`, vira "manual"). Hora local, sem fuso.
- **Local das fotos (112, autorização expressa do dono em 24/12/2026; substitui a regra antiga de não gravar o GPS):** o **ponto exato** vai para `mem_midias.lat/lon` e o nome da região para `local_texto`. Lê quem lê a Memórias (espaço Casa). O nome da região vem do OpenStreetMap só com o ponto arredondado (~1 km), nunca a foto.
- **Mapa:** momentos com `mostrar_no_mapa` (padrão falso) e lugar do mesmo espaço (nunca casa/trabalho), mais as fotos com ponto (`mem_pontos`). Foto a menos de 200 m da casa ou do trabalho (1 km se a posição for aproximada) **não sai no mapa**, e enquanto nenhuma casa estiver cadastrada nenhuma foto sai. Marca-se a casa em "Esta foto é na minha casa" ou em Mapa → Lugares.
- **Vídeo a partir de Capturas (01/01/2027):** vídeo pendente tem o mesmo cartão da foto (`js/caixa.js`): miniatura com o quadro dele, data e local do próprio arquivo (`RACarquivos.movInfo`, lido por partes, sem baixar o vídeo) e **Pôr em memória existente** (`cxiFormExistente`, nada vem escolhido). Desde 02/01/2027, por decisão do dono, Capturas só oferece memória; álbum (coleção de fotos de várias memórias) se cria em Memórias → Álbuns. Itens antigos mandados a um álbum continuam abrindo e desfazendo. A capa do vídeo é feita no envio; se o aparelho não conseguir, as telas mostram o primeiro quadro do original (`rkVideoMini`, `mmQuadro`).
- **Envio em andamento (02/01/2027):** quem sobe o arquivo é a página aberta. Dá para andar pelo RAC, mas fechar o site ou bloquear o iPhone pausa. As telas de envio dizem isso (`rkEnviando`, `RK_ENVIO`), e a troca automática de versão espera o envio acabar (`atuTarefa`).
- **Separar um conjunto em Capturas (01/01/2027):** arquivos do mesmo dia e lugar continuam num cartão, e **Selecionar** (`cxiSelecao`) deixa mandar cada parte para uma memória; o resto fica no cartão, ainda em modo de seleção. Os blocos de horário (`NUCLEO.cpBlocosHora`, pausa de mais de 30 min) marcam várias de uma vez. Vídeo repetido é avisado só contra vídeo, porque a foto ao vivo tem foto e vídeo na mesma hora.
- **Pessoas (26/12/2026):** qualquer nome, até 20 por foto. Não há cadastro: a lista vem das marcações (`NUCLEO.memPessoasLista`), e um nome sem foto nem momento some. O seletor é `js/pessoas.js` (`pesSeletor`), usado em Adicionar, foto aberta, momento e Caixa: os quatro da casa, os mais marcados e "＋ Pessoa" (acha ou cria; sem acento e maiúscula é o mesmo nome). Desde 02/01/2027 o que foi escrito nunca se perde: vírgula separa vários nomes (`NUCLEO.memPessoaPartes`), e Enter, sair do campo, "Pronto" ou tocar em qualquer botão (`pesConfirmar`) marcam o que está no campo. Na foto aberta, cada toque grava em fila, sem recarregar. `#memorias/pessoas` lista com a contagem; `#memorias/pessoa/<nome>` mostra as fotos e permite renomear, juntar e tirar pela função `mem_pessoa_trocar` (114, tudo ou nada, inclui a lixeira). Os quatro da casa não mudam de nome.
- **Várias fotos de uma vez (27/12/2026):** "Selecionar" na linha do tempo, momento, álbum, pessoa, busca e favoritos. Tocar escolhe em vez de abrir; "Selecionar estas N" pega o dia, e o cartão pega o momento inteiro. A escolha (`MMS.selec`) atravessa essas telas e acaba nas outras. "Quem aparece" marca ou tira pela função `mem_pessoas_marcar` (115): tudo ou nada, sem trocar o resto da lista de cada foto. Quem está no momento continua contando na foto, e a tela avisa.
- **Lixeira:** `arq_lixeira` (os dois); 30 dias depois some de vez: a tela chama `purgar_vencidos` uma vez por sessão ao abrir (sem cron), que também limpa envios abandonados há 7 dias. Excluir de vez e abortar conferem **editar** antes de tocar no R2 (quem só lê o espaço nunca apaga nada).
- **Recuperação (revisão de 02/12):** se o R2 concluiu o multipart mas o banco falhou, a nova tentativa só grava no banco (o servidor confere o original por HEAD); uploadId vencido abre outro; na retomada a extensão vem do registro existente; momento apagado no meio do envio = a foto entra sem momento. Arquivo repetido (mesmo hash) não sobe de novo, mas recebe o momento e as pessoas escolhidos. Excluir de vez: a função apaga no R2 **antes** da linha; falha no R2 = a linha fica e a limpeza tenta de novo.
- **Limites:** até 10 GiB por arquivo (1.000 partes). Vídeo HEVC que o navegador não toca (ex.: Chrome antigo) mostra a capa e "Baixar original". Sem prévia (ex.: HEIC no Chrome), o original sobe assim mesmo e a grade mostra o fundo neutro.

## Ponto das fotos antigas (rotina `gps_fotos`)
A função `rac-arquivos` lê só o começo do original no R2 (256 KB), 25 fotos por chamada, e grava o ponto de quem ainda não tem. Mesma chamada do diagnóstico abaixo, com `body := '{"operacao":"gps_fotos"}'`; repetir com `"depois":"<ultimo>"` até `fim: true`. Responde só contagens, nunca coordenada.

## Diagnóstico do R2 (só servidor; não toca em arquivo da família)
Pelo banco, com a senha da rotina do Vault (a mesma das outras rotinas):
```sql
select net.http_post(url := 'https://hofnhbxnfebfnncwxrds.supabase.co/functions/v1/rac-arquivos', headers := jsonb_build_object('Content-Type','application/json',
  'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'rac_chave_publica'),
  'x-rac-rotina', (select decrypted_secret from vault.decrypted_secrets where name = 'rac_rotina')), body := '{"operacao":"diagnostico_r2"}'::jsonb, timeout_milliseconds := 60000);
-- depois: select status_code, content from net._http_response where id = <o número devolvido>;
```
Responde se cada Secret existe (sim/não, nunca o valor), o CORS do bucket para o site e o teste de escrever, ler e apagar `diagnostico/<uuid>.txt`. Resultado em 02/12/2026 (v1.0, v1.1 e v1.2): tudo ok (CORS `GET, PUT, HEAD` para `https://raynercarvalho.com.br`, ETag exposto).

## CORS do bucket (passo do dono, já feito)
Cloudflare → R2 → `rac-arquivos` → Settings → CORS: origem `https://raynercarvalho.com.br`, métodos `GET`, `PUT`, `HEAD`, cabeçalho permitido `content-type`, cabeçalho exposto `ETag`.

## Fora desta entrega
Reconhecimento de rostos por IA (etapa 4; caminho técnico em `docs/planejamento/23-rac-memorias.md`, seção 3), importar do iCloud/Google Fotos, mover os arquivos dos outros módulos para o R2 (plano: backups → Família/Compras/Captura → notas fiscais), conversão de vídeo, link público, widget na Minha Casa e provedor da Timeline/Busca. A capacidade inicial planejada continua sendo 100 GB; isso é uma meta de dimensionamento, não um pacote fixo contratado.


## Atualização 02/12/2026 · migration 075 (aplicada)
- Separar a data original de captura (arquivos.capturado_em) da data atribuída à memória (mem_midias.memoria_em) e da data do momento (mem_momentos.data).
- Precedência da data efetiva para linha do tempo, Neste dia, crescimento e busca: data da memória explícita → data do momento → captura original.
- Mídias soltas passam a guardar título e descrição próprios (mem_midias.titulo, mem_midias.descricao).
- A correção de data (arq_corrigir_data) altera somente mem_midias.memoria_em; a captura original e sua origem permanecem intactas.
- O formulário Adicionar recebe título, data e descrição; o visualizador permite editar os metadados e limpar a data explícita para voltar à precedência automática.
- Estado: migration 075 aplicada em produção em 02/12/2026 (versão `20261202224150`); a interface e o contrato foram publicados no lote correspondente.

- Segurança adicional da 075: `memoria_em` não recebe grant de UPDATE direto; a alteração passa pela RPC `arq_corrigir_data`, que valida o intervalo e a permissão de editor.


## Atualização 02/12/2026 · localidades estruturadas (migration 076)
- Aplicada em produção: `lugares` e `mem_momentos` receberam `pais_codigo` (ISO alpha-2), `uf_codigo` e `municipio_codigo_ibge` (7 dígitos), preservando os campos textuais e todos os registros existentes.
- `lugares` também recebeu `cidade`, `estado` e `pais` para manter os metadados da localidade junto à entidade lugar.
- A função/trigger `mem_localidade_guarda` valida o vínculo do momento com um lugar do mesmo espaço e completa os campos legados/códigos quando houver dados estruturados no lugar.
- A migration não tenta inferir códigos a partir de textos antigos ambíguos. Catálogo oficial offline e seletores dependentes (país → UF → município) ainda são a etapa de interface/dados, não incluída nesta alteração de banco.


## Atualização 03/12/2026 · catálogo próprio de localidades (migration 077)
- Criadas `localidades_estados` (27 UFs) e `localidades_municipios` (5.570 municípios), com chave estrangeira do município para o estado e carga estática versionada na migration 077.
- O catálogo não depende de API em tempo de execução e não usa códigos IBGE como identificadores. `lugares` e `mem_momentos` receberam `estado_id` e `municipio_id`; os campos de códigos oficiais da 076 permanecem opcionais e não recebem IDs internos.
- O formulário de momento permite escolher Brasil → estado → município; a troca de estado limpa a seleção municipal. Para outro país, os seletores brasileiros ficam ocultos e país/cidade continuam como texto.
- RLS habilitado: catálogo somente leitura para usuários autenticados, sem acesso anônimo. A carga estática contém 27 estados e 5.570 municípios.

- Correção de segurança 03/12: catálogo de localidades submetido à política restritiva `rac_aal_ok()` (MFA); migration 078 aplicada para corrigir a 077 já executada em produção.
