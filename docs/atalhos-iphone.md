# Atalhos do iPhone para o RAC

Guia do app **Atalhos** (Shortcuts) do iOS. Criado em 11/12/2026 (Assistente, Entrega 1). Os atalhos que conversam com o RAC usam a **chave dos atalhos**, criada em Lista → "📱 Siri e a nota do iPhone" (aparece uma vez; quem cria é o dono da chave).

## O que o iOS permite (e o que não permite)
- **Não há "Compartilhar com o RAC" na folha de compartilhamento:** o Safari e a PWA instalada não suportam Web Share Target no iOS. O `share_target` do manifest funciona só no Android/Chrome. No iPhone, o caminho é um atalho (abaixo).
- **Abrir uma tela do RAC por atalho abre no Safari**, não no app instalado na Tela de Início: o iOS não deixa o Atalhos abrir uma PWA num endereço. O app instalado abre sempre na tela inicial (RAC Hoje para o dono).
- **Não existem widgets nativos** do RAC na Tela de Início (só apps nativos têm). O atalho pode ir para a Tela de Início como ícone.
- Os `shortcuts` do manifest (toque longo no ícone) são ignorados pelo iOS.

## Atalhos com a Siri (gravam no RAC)
Em todos: ação **"Obter Conteúdo do URL"** com o Endereço da tela de chave, método **POST**, cabeçalhos `apikey` e `x-rac-atalho`, corpo **JSON** com `tipo`, `texto` e `formato = texto`; depois **"Mostrar Resultado"**, que mostra a confirmação do RAC.

| Atalho | Como falar | `tipo` | O que acontece |
|---|---|---|---|
| Lista RAC | "E aí Siri, Lista RAC" → "leite, pão e café" | `lista_add` | Itens entram na Lista de compras (sem repetir o que já está aberto) |
| Nota para o RAC | automação ao fechar o Notas | `lista_notas` | A Lista fica **igual à nota** (23/12/2026): entra, marca, desmarca e sai conforme ela, com as seções; o que é só do RAC não é tocado |
| **RAC para a nota** (30/12/2026) | automação ao abrir o Notas, ou o botão da Lista | `lista_para_nota` | Devolve (JSON, `itens`) o que está só no RAC e falta na nota; o iPhone põe cada um no topo da nota, com caixinha |
| **RAC anota** | "E aí Siri, RAC anota" → "precisamos comprar leite" | `captura` | O texto ditado entra em **Capturas** como pendente, para organizar depois; resposta "Anotado em Capturas do RAC." O mesmo texto repetido em 2 minutos não duplica |
| O que está acabando | sem texto | `acabando` | Responde a lista do que deve estar acabando |
| **Briefing do RAC** (Lote 9, 20/12/2026) | "E aí Siri, Briefing do RAC" | `briefing` | Responde o dia em frases para ouvir (ação "Falar Texto"): chuva, agenda de hoje e de amanhã, atrasados, o que deve estar acabando, a linha da Saúde da manhã, o último treino, a Caixa de entrada e alertas do Monitor. **Sem contas, boletos nem finanças** (decisão do dono). As seções seguem a Central de Notificações; só leitura, nada gravado. Regra em `montarBriefing` (`supabase/functions/garmin/resumos.ts`) |

Montagem do **RAC anota**: Novo atalho → "Ditar Texto" (Português do Brasil) → "Obter Conteúdo do URL" com `tipo = captura` e `texto = Texto Ditado` → "Mostrar Resultado". A captura vai para a Caixa de **quem criou a chave**; se a Fernanda usar a chave do dono, a anotação cai na Caixa do dono.

## RAC guarda: foto ou arquivo pela folha de compartilhar
O atalho não vem pronto: monta-se uma vez no app Atalhos (o passo a passo também está no site, em Lista → "📱 Siri e a nota do iPhone", Atalho 4). O iOS não deixa um site receber arquivos da folha de compartilhar; o atalho faz a ponte. Em qualquer app (Fotos, Arquivos, Mail, Safari), **Compartilhar → RAC guarda** manda a foto ou o arquivo para a **Caixa de entrada** como item pendente, guardado no armazenamento privado da Captura (só quem criou a chave vê).

Montagem: Novo atalho → nos detalhes, ligar **"Mostrar na Folha de Compartilhamento"** (tipos: Imagens, Arquivos, PDFs, Mídia) → **"Repetir com Cada"** com a *Entrada do Atalho* (é o que aceita várias fotos; as duas ações seguintes ficam dentro dela) → **"Codificar em Base64"** com o *Item Repetido* (quebra de linha: Nenhuma) → **"Obter Conteúdo do URL"** com o Endereço da tela de chave, método **POST**, cabeçalhos `apikey` e `x-rac-atalho`, corpo **JSON** com `tipo = captura`, `formato = texto` e o campo `arquivo` do tipo **Dicionário** com `nome` = *Item Repetido → Nome* + `.` + *Item Repetido → Extensão do Arquivo* (ex.: `IMG_1234.HEIC`; o RAC descobre o formato pela extensão, porque o Atalhos não oferece o tipo MIME) e `base64` = *Texto Codificado*; opcionalmente `texto` com uma observação → depois de **"Fim da Repetição"**, **"Mostrar Resultado"** ("Guardado em Capturas do RAC: nome-do-arquivo").

**Quem montou antes de 24/12/2026:** falta só pôr as duas ações dentro de "Repetir com Cada" e trocar *Entrada do Atalho* por *Item Repetido* nas três referências. Sem isso também funciona: o servidor separa as fotos que o Atalhos junta num envio só (sem limite de quantidade, até 150 MB por vez, ou 100 MB se "Codificar em Base64" estiver com quebra de linha; 25/12/2026) e reconhece o tipo pelo conteúdo, não pelo nome.

**Local da foto:** na folha de compartilhar, toque em **Opções**, no alto, e deixe **Localização** ligada. A resposta do atalho diz se a foto chegou com data e local. O RAC manda um aviso que abre direto no item (várias fotos em 5 minutos viram um aviso só).

**Repetidos não entram (24/12/2026, migration 113):** o RAC compara o conteúdo do arquivo, não o nome. Se ele já está na Caixa ou em Memórias, o atalho responde "Esta foto já está em Memórias. Não guardei de novo." O mesmo vale para o botão + do site. Volta a entrar o que foi descartado na Caixa ou está na lixeira de Memórias.
A mesma foto em outra versão (reenviada com o local, editada ou convertida) tem outro conteúdo: ela entra, e a Caixa avisa **"Pode ser repetida"** quando a data e a hora são iguais às de outra foto pendente ou de Memórias, com o botão para descartar. Nada é descartado sozinho, porque fotos em sequência também caem no mesmo segundo. Vídeo e documento só são barrados quando o conteúdo é idêntico. Sem internet, o site confere só a fila do aparelho; o que passar repetido é avisado na Caixa quando subir.

Aceitos: fotos (JPG, PNG, HEIC, WebP, GIF), PDF, texto, CSV, Word, Excel, MP4 e MOV, até **25 MB** por arquivo. No envio junto que passa de 150 MB, o RAC guarda os primeiros e diz quantos leu, para mandar o resto; com "Repetir com Cada" não há limite somado. Foto vira item "foto"; o resto, "arquivo". Nome com caminho, acento ou caractere estranho é limpo antes de gravar. Na Caixa, a foto oferece criar uma memória ou entrar numa existente; o documento vem identificado e preenchido para conferir.

## E-mail para Capturas
No Inbox do RAC, ao ler uma mensagem, **"Guardar em Capturas"** cria uma referência (assunto, remetente, data e o atalho de volta para a mensagem). O corpo do e-mail não é copiado: a fonte continua sendo a caixa de e-mail. Uma regra de encaminhamento automático (e-mail → Caixa sem abrir o RAC) fica para um lote próprio do Inbox.

## Atalhos que só abrem o RAC
- **Abrir Hoje:** ação "Abrir URLs" com `https://raynercarvalho.com.br/#rachoje` (abre no Safari).
- **Abrir Captura:** "Abrir URLs" com `https://raynercarvalho.com.br/#captura`.
- O **app instalado** não pode ser aberto por atalho (o "Abrir App" só lista apps nativos); o caminho mais rápido é o ícone na Tela de Início.

## Segurança
- A chave é longa e aleatória; o RAC guarda só o hash (`pessoal.atalho`). Perdeu o iPhone: crie uma chave nova (a antiga para na hora).
- O atalho recebe de volta só a resposta do que pediu: a confirmação, o briefing, o que está acabando ou os itens da Lista que faltam na nota.
- Validação de cada atalho é no iPhone real; nada aqui foi provado só no Chromium.

## Napper pelo atalho (22/12/2026, ampliado em 30/12/2026)
O Napper não tem API, atalho nem envio automático: o toque em Exportar continua sendo da pessoa. Depois dele, tudo é automático: Napper → Conta → Exportar → **Medidas** (ou Registros) → Compartilhar → **RAC guarda**.
- **Medidas** viram registros de peso e medidas da Olivia; dia que já tem medida guardada não muda.
- **Registros** entram no histórico (`bebe`), sem duplicar, e aparecem em **Olivia → Rotina** (desde 30/12/2026).
- Os dois arquivos podem ir juntos, ou no meio de outros: cada CSV do Napper entra na Olivia e o resto segue para a Caixa. Pelo **+** do site é igual.
- Sono, mamada ou despertar ainda em andamento (sem fim) espera a próxima exportação.
- Se o RAC não reconhecer o arquivo com certeza (só um tipo de medida, unidade em libras, data ambígua ou fora da vida da Olivia, coluna desconhecida), ele vai para Capturas, como qualquer outro. Também dá para importar em Olivia → Rotina ou Crescimento e vacinas.
- Leitura: `NUCLEO.napperArquivo` (`nucleo.js`), a mesma no servidor por `scripts/nucleo_servidor.mjs`.

## Nota para o RAC: a Lista espelha a nota (23/12/2026)
Testado pelo dono no iPhone em 22/12/2026: o Atalhos entrega a nota com `- [ ]` e `- [x]`. Montagem: "Buscar Notas" (Nome contém Lista de compras, limite 1) → "Obter Texto da Entrada" (Nota) → "Obter Conteúdo do URL" com `tipo = lista_notas`, `formato = texto` e `texto` = Texto → automação "Notas está Fechado". Monte a partir da leitura da nota, não duplicando o "RAC guarda" (não funcionou para o dono). Basta o cabeçalho `x-rac-atalho`; `apikey` é dispensável nesta função. A chave atual pode ser copiada dos cabeçalhos do "RAC guarda".
- **A nota manda** (`NUCLEO.notaLista`, `lista_nota_sincronizar`, migration 111). Só caixinhas viram item; a linha logo antes de uma caixinha é a seção; o resto da nota é ignorado e não é gravado. Item repetido vale como falta comprar.
- **O servidor nunca muda a nota.** O que foi posto no site, pela Siri ou pelo estoque da casa aparece em "Só no RAC", no alto da Lista, logo abaixo do campo de adicionar, com botão para copiar; quem acrescenta na nota é o iPhone, pelo atalho "RAC para a nota" (abaixo). Marcar no site vale até a marca mudar na nota ("marcado só aqui").
- **Leitura ruim não apaga:** texto vazio, só o título, de outra nota ou grande demais responde erro e a Lista fica como estava.

## RAC para a nota: o caminho de volta (30/12/2026)
Provado pelo dono no iPhone em 31/12/2026: um item posto no site entrou na nota com caixinha, e a leitura seguinte o encontrou lá. É a **mesma nota** "Lista de compras" compartilhada, não outra. O item entra **no topo**, logo abaixo do título (pedido do dono, provado no mesmo dia).

**Por que "Afixar à Nota" e não "Afixar Item de Checklist":** a ação de checklist não tem opção de lugar e põe o item depois da última caixinha da nota, que na nota do dono é a de outra seção. "Afixar à Nota" (iOS 27) tem "Prefixar", Título da Seção e Markdown. **O espaço entre os colchetes é obrigatório:** `- [ ]` vira caixinha; `- []` entra como texto com traço. A referência é sempre um título; não dá para apontar para um item.

Montagem (também no site, Atalho 6), a partir de uma **cópia de "Nota para o RAC"** (já traz a nota, o endereço e a chave): `tipo = lista_para_nota` e `formato = json` → "Obter Valor do Dicionário" (`itens`) → "Repetir com Cada" → "Afixar à Nota" (Append to Note: **Prefixar**; texto = `- [ ] ` + etiqueta "Item de Repetição"; Nota = Lista de compras; Título da Seção = `Lista de compras`; Ignorar Linhas Vazias e Interpretar como Markdown ligados) → "Parar Repetição" → "Executar Atalho" Nota para o RAC. Automação: Notas "Está Aberto". Só no iPhone do dono: a nota é compartilhada.
- **Não repete:** o servidor compara com o texto da nota na hora (`NUCLEO.notaFalta`) e não guarda o que já mandou. Item apagado da nota sai da Lista na leitura seguinte e não volta.
- **Sugestão do estoque da casa espera o toque** em "Pôr na nota" (`pessoal.notaEstoque`). O que a pessoa pôs no site ou pela Siri vai direto.
- **Só acrescenta:** marcar e apagar continuam sendo na nota.
- O botão "Mandar para a nota agora" só aparece no iPhone do dono e depois que o atalho rodou uma vez (`pessoal.notaEnvio`, gravado pela função).
