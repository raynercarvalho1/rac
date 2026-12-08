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
| Foto com o app recarregado pelo iOS | sem rascunho salvo antes de abrir câmera ou galeria | 4 |

## Lotes

1. **Base iOS (08/12/2026, versão 2026-12-08.2):** `css/rac.css` (fim, "RAC Mobile · Lote 1"): todo campo de digitação com `font-size:max(16px,1em)` no celular e em tela de toque; `html{touch-action:manipulation}`; `html.teclado` esconde `#barra`, ←, ↑, + e ☰ flutuante no celular. `js/app.js` (`iosModoTeclado`, junto de `iosAjuste`): liga a classe com campo de texto ou `contenteditable` em foco; desliga ao sair, na troca de página e quando o teclado fecha (`visualViewport`). Teste: `tests/mobile_base.test.mjs` (todas as rotas do dono e da casa a 440 × 956: nenhum campo < 16px e sem rolagem lateral; modo teclado; computador sem a regra).
2. **Navegação e histórico (08/12/2026, versão 2026-12-08.3):** "camadas no histórico" em `js/app.js` (`camadaAbrir`, `camadaFechar`, `popstate`). O gesto de voltar do iPhone (borda da tela, também no app instalado) e o ← desfazem a etapa: fecham a folha da Captura e o menu lateral; desfazem o passo do Inbox (`racPassoLocal` + `inboxTemPasso`, mesmas regras de `inboxVoltar`: leitura → lista → caixas → sai); e, com texto digitado num campo que tem botão Salvar/Registrar/Gravar/Enviar por perto, perguntam "Sair sem salvar?" (`GUARDA`; sem texto, a guarda é transparente). Ao voltar de página, a rolagem de antes volta (`HIST_Y`, `rolarPara`). Entrada "morta" (camada que fechou com navegação junto, ex.: tocar num módulo do menu) é pulada no mesmo sentido. Só no celular ou em tela de toque (`racToque`): no computador nada empilha histórico. Teste: `tests/mobile_navegacao.test.mjs`.
3. **Navegação mobile (08/12/2026, versão 2026-12-08.3):** `RAC_BARRA` em `js/rotas.js` (fonte única; o campo `barra` das rotas saiu). Dono: Hoje · Inbox · ＋ (Captura, com o contador de pendentes) · Compras · Mais. Casa: Compras · Lista · Olivia · Memórias · Mais; a Fernanda ganhou a barra e mantém o ＋ flutuante. "Mais" (`#barramenu`) abre o menu lateral com todos os módulos (nada saiu; Saúde e Esportes estão lá). O ☰ flutuante sai do celular; o ＋ flutuante sai só do dono. **"Família" virou "Olivia":** não existe página que junte Olivia e Eddie; o Eddie fica no Mais (ajustável se a Fernanda preferir).

**Para código novo:** folha, gaveta, tela interna ou passo de assistente que se fecha com "Voltar" usa `camadaAbrir(fechar)` ao abrir e `camadaFechar(id)` quando fecha sozinho (botão, salvar). Página com passos internos registra `VOLTAR_LOCAL` e `VOLTAR_LOCAL_TEM` e chama `racPassoLocal()` depois de desenhar.
4. **Formulários e fotos:** formulário mobile padrão; rascunho antes da câmera; Abastecimento, Nota fiscal, Memórias e Captura.
5. **Consolidação visual por tela** (antes × depois), as mais usadas no celular primeiro.

## Validação

Chromium a 440 × 956 prova as regras (tamanho de fonte, classes, rolagem lateral); o zoom e o teclado em si só existem no WebKit do iPhone: a confirmação final é do dono no aparelho, pelo ícone da Tela de Início (`docs/validacao-visual.md`, "Limites conhecidos").
