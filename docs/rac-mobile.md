# RAC Mobile · experiência de app no iPhone

Fonte oficial da frente RAC Mobile (decisão do dono em 08/12/2026). Uso real: os dois iPhones abrem o RAC pelo **ícone na Tela de Início** (PWA instalada, modo app).

## Decisão de arquitetura (D-MOB-1, 08/12/2026)

**PWA instalada + camada mobile no mesmo código do site (ES5, sem framework, sem build).** Capacitor e Swift ficam fora por agora.

- **Motivo:** os problemas relatados (zoom, voltar, teclado, navegação) nascem na camada web; um app Capacitor usa o mesmo WebKit e herdaria todos. Push (VAPID), câmera, passkey com Face ID e sessão já funcionam na PWA.
- **Custo evitado do Capacitor (confirmado no código em 08/12/2026):** CORS das funções só aceita os domínios do site (`ORIGENS` em `rac-ia`, `rac-arquivos`, `garmin`, `radar`, `rac-inbox`); passkey (`signInWithPasskey`) não roda sozinha no WebView de um app; o Service Worker não roda no WebView do Capacitor (push e toque na notificação teriam de ir para APNs); os JSON dos robôs (`noticias.json` e outros) seriam cópias congeladas; build antigo × banco migrado; um build a cada publicação, com validade de 90 dias no TestFlight e US$ 99/ano.
- **Quando reabrir (gatilhos):** necessidade que a PWA não atende: widget na Tela de Início, compartilhar fotos da Galeria direto para o RAC, tarefa em segundo plano, bloqueio do app por Face ID. A camada mobile feita aqui serve de base.
- **Manutenção:** uma mudança no RAC é feita uma vez (mesmo arquivo), PR → CI → merge → GitHub Pages; o `sw.js` busca a rede primeiro e o iPhone recebe a versão nova na próxima abertura. O que é específico do iPhone fica em CSS por largura (`max-width:860px`, `pointer:coarse`) e no comportamento de navegação, nunca em cópia de tela.
- **Decisões do dono no mesmo dia:** zoom de pinça continua liberado (acessibilidade); barras inferiores por papel: dono **Hoje · Inbox · ＋ Captura · Compras · Mais**; Fernanda **Compras · Lista · Família · Memórias · Mais** (fecha a N-24 do `19-registro-de-decisoes.md`).

## Diagnóstico (auditoria de 08/12/2026)

| Problema | Causa | Lote |
|---|---|---|
| Zoom ao tocar num campo | Campos com fonte < 16px: o corpo do celular é 15px e `input,select{font:inherit}` (`index.html`); busca do cabeçalho 14px; login 14px | 1 (feito) |
| Zoom com toque duplo | sem `touch-action:manipulation` | 1 (feito) |
| Barra e botões deslocados pelo teclado | `position:fixed` com o teclado aberto (`erro/barra-inferior-fixa-sobe-...`, voltou duas vezes) | 1 (feito: modo teclado) |
| Voltar sem querer / perder o que digitou | telas internas (Inbox, folhas, formulários, Captura) fora do histórico; `scrollTo(0,0)` em toda troca de rota; formulários sem aviso de descartar; ← flutuante perto da barra | 2 |
| Navegação longa no celular | ~35 rotas, menu lateral; barra sem "Mais" | 3 |
| Foto com o app recarregado pelo iOS | sem rascunho salvo antes de abrir câmera ou galeria | 4 (feito) |

## Lotes

1. **Base iOS (08/12/2026, versão 2026-12-08.2):** `css/rac.css` (fim, "RAC Mobile · Lote 1"): todo campo de digitação com `font-size:max(16px,1em)` no celular e em tela de toque; `html{touch-action:manipulation}`; `html.teclado` esconde `#barra`, ←, ↑, + e ☰ flutuante no celular. `js/app.js` (`iosModoTeclado`, junto de `iosAjuste`): liga a classe com campo de texto ou `contenteditable` em foco; desliga ao sair, na troca de página e quando o teclado fecha (`visualViewport`). Teste: `tests/mobile_base.test.mjs` (todas as rotas do dono e da casa a 440 × 956: nenhum campo < 16px e sem rolagem lateral; modo teclado; computador sem a regra).
2. **Navegação e histórico (08/12/2026, versão 2026-12-08.3):** "camadas no histórico" em `js/app.js` (`camadaAbrir`, `camadaFechar`, `popstate`). O gesto de voltar do iPhone (borda da tela, também no app instalado) e o ← desfazem a etapa: fecham a folha da Captura e o menu lateral; desfazem o passo do Inbox (`racPassoLocal` + `inboxTemPasso`, mesmas regras de `inboxVoltar`: leitura → lista → caixas → sai); e, com texto digitado num campo que tem botão Salvar/Registrar/Gravar/Enviar por perto, perguntam "Sair sem salvar?" (`GUARDA`; sem texto, a guarda é transparente). Ao voltar de página, a rolagem de antes volta (`HIST_Y`, `rolarPara`). Entrada "morta" (camada que fechou com navegação junto, ex.: tocar num módulo do menu) é pulada no mesmo sentido. Só no celular ou em tela de toque (`racToque`): no computador nada empilha histórico. Teste: `tests/mobile_navegacao.test.mjs`.
3. **Navegação mobile (08/12/2026, versão 2026-12-08.3):** `RAC_BARRA` em `js/rotas.js` (fonte única; o campo `barra` das rotas saiu). Dono: Hoje · Inbox · ＋ (Captura, com o contador de pendentes) · Compras · Mais. Casa: Compras · Lista · Olivia · Memórias · Mais; a Fernanda ganhou a barra e mantém o ＋ flutuante. "Mais" (`#barramenu`) abre o menu lateral com todos os módulos (nada saiu; Saúde e Esportes estão lá). O ☰ flutuante sai do celular; o ＋ flutuante sai só do dono. **"Família" virou "Olivia":** não existe página que junte Olivia e Eddie; o Eddie fica no Mais (ajustável se a Fernanda preferir).

**Para código novo:** folha, gaveta, tela interna ou passo de assistente que se fecha com "Voltar" usa `camadaAbrir(fechar)` ao abrir e `camadaFechar(id)` quando fecha sozinho (botão, salvar). Página com passos internos registra `VOLTAR_LOCAL` e `VOLTAR_LOCAL_TEM` e chama `racPassoLocal()` depois de desenhar.
4. **Formulários e fotos (11/12/2026, versão 2026-12-11.2):** motor único de rascunho em `js/rascunho.js` (`RACrascunho.ligar`), regras puras em `nucleo.js` (`NUCLEO.rasc*`). O formulário guarda o rascunho **neste aparelho**: o texto em localStorage (`rac-rasc:<pessoa>:<formulário>`) e as fotos escolhidas em IndexedDB (`rac-rascunho`). Ele guarda no toque que vai abrir a câmera ou a galeria (antes de o iPhone poder recarregar o app), a cada digitação e quando o app sai da frente. Ao voltar, o formulário reabre preenchido, as fotos voltam ao campo e aparece o aviso "Recuperei o que você tinha preenchido…", com "Descartar o rascunho". O rascunho só sai com o Salvar confirmado pelo banco, com Cancelar ou Descartar da pessoa, ou vence em 7 dias. Nunca vai ao banco nem a outro aparelho; é separado por pessoa (dono × Fernanda); ao sair da conta, é apagado (`rascLimparTudo`).
   - **Abastecimento** (`abForm`, `js/familia.js`): campos, tanque, fotos do painel, da bomba e extras e o **id do lançamento** vão no rascunho; o formulário novo reabre sozinho na página do veículo. A repetição (resposta perdida ou app recarregado depois de gravar) atualiza o mesmo registro e só sobe as fotos se ainda não subiram: nunca dois registros nem anexos em dobro (antes, a nova tentativa dizia "já lançado" e as fotos ficavam de fora).
   - **Central Fiscal** (`renderFiscal`): as notas escolhidas (arquivo e câmera) e "cada foto é uma nota" ficam até cada nota lida receber o "Estou de acordo" (ou ser recusada como duplicada) ou até a pessoa descartar. Ao voltar, a leitura **não recomeça sozinha** (a IA só no toque em "Ler").
   - **Memórias** (`mmAdicionar`): título, data, descrição, momento e "quem aparece". O envio das fotos já tinha retomada própria (`js/arquivos.js`). Corrigido: tocar em "quem aparece" redesenhava a tela e apagava o texto digitado.
   - **Captura** (`capCompositor`): o texto, o tipo e o id da tentativa. Se o iPhone recarregar com a câmera ou o seletor abertos (marca `rac-rasc-reabrir`, até 30 min, por pessoa), a folha reabre sozinha com o texto (`capReabrir`, `js/app.js`).
   - **Limite do iPhone:** a foto que a câmera estava tirando no instante do recarregamento não chega ao app; ela é tirada de novo. Vídeo grande (acima de 40 MB somados) não cabe no rascunho, e o aviso pede para escolher de novo.
   - Teste: `tests/mobile_rascunho.test.mjs` (núcleo; Chromium com a página **recarregada** no meio: Abastecimento, Captura, Central Fiscal) e o último caso de `tests/memorias_tela.test.mjs`.
5. **Consolidação visual por tela (11/12/2026, versão 2026-12-11.2):** auditoria medida a 440 × 956 com toque emulado, nos temas claro e escuro, como dono (Hoje, Inbox, Captura, Compras, Veículos e Abastecimento, Central Fiscal, Memórias, Olivia, Lista, Minha Casa) e como Fernanda (Compras, Lista, Olivia, Memórias, Veículos, Central Fiscal, Minha Casa). Resultado de antes: nenhuma rolagem lateral, áreas seguras do iPhone já tratadas e 0 erro de página. Correções pontuais (`css/rac.css`, bloco "RAC Mobile · Lote 5"), sem reformulação:
   - fim da página com folga para o ← e o ↑ flutuantes (o último conteúdo ficava colado neles);
   - alvos de toque de 44 px nos links de uma linha das listas (notícias e compras do Hoje: 21 px), no "Ver as N categorias ›" (17 px) e no "abrir" dos cartões (28 px de largura), sem mudar o desenho; caixas de seleção e opções de 13 px passam a 22 px no toque;
   - listas de cartão (`ul.wl`) quebram o título no celular em vez de cortar com "…" (manchetes da Newsletter no Hoje);
   - abas de atalho da Central Fiscal quebram em linhas (o último rótulo era cortado);
   - fotos do Abastecimento numa coluna no celular (o nome do arquivo era cortado).
   O ← flutuante continua (decisão do dono de 08/12). Depois: 0 rolagem lateral e 0 texto cortado visível; só a caixa "cada foto é uma nota" tem 22 px, e a linha do rótulo inteira é tocável.

## Validação

**Validado pelo dono no iPhone 16 Pro Max em 11/12/2026, versão 2026-12-11.2: tudo correu bem.** Roteiro usado (reaproveitável nos próximos lotes):
1. Abastecimento: foto do painel, abrir a câmera da bomba e, se o iPhone recarregar, conferir que tudo volta. Para forçar: abra vários apps pesados com a câmera do RAC aberta.
2. Central Fiscal: fotografar uma nota, sair do app e voltar.
3. Memórias: escrever o título, marcar "Olivia aparece" e escolher fotos.
4. Captura: escrever, tocar em 📷 e voltar.
5. Tela de bloqueio no meio de um formulário e retorno.
6. As telas do Lote 5 nos temas claro e escuro.

Chromium a 440 × 956 prova as regras (tamanho de fonte, classes, rolagem lateral); o zoom e o teclado em si só existem no WebKit do iPhone: a confirmação final é do dono no aparelho, pelo ícone da Tela de Início (`docs/validacao-visual.md`, "Limites conhecidos").
