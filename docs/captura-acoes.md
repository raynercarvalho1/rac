# Central de Ações do botão + (Captura contextual)

Desde a versão `2026-12-21.2` o botão **+** da barra inferior (e o "Capturar" do topo no computador) abre uma **central de ações que entende a tela**: mostra o que dá para adicionar ali, usa o registro aberto como alvo e, fora de contexto, as ações mais usadas.

## Arquitetura
- **Catálogo único:** `js/acoes.js` (`RAC_ACOES`, declarado por módulo com `acaoDeclarar(mod, titulo, lista)`). Campos: `id`, `rot`, `desc`, `ico` (categoria do `RACcat`), `rota`, `telas`, `dest` (telas em que vai em destaque; `"*"` = global), `casa` (a Fernanda também vê), `ordem`, `ctx`/`soCtx` (tipo de registro aberto), `rotCtx` (rótulo com `{nome}`) e `ir` (como executar).
- **Formatos de `ir`:** `form:<tipo>` (formulário curto dentro da folha: compra, tarefa, lembrete, link, peso, gasto, km) · `#hash` (com `{alvo}` = id do registro aberto) · `pedir:#page:acao` (navega e o módulo abre o formulário dele, lido com `capTomar(rota)`, uso único, 30 s) · `foco:#page:css` (navega e foca o campo) · `clique:css` (aciona um botão que já existe na tela).
- **Regras puras:** `nucleo.js` (`acEscolher`, `acPode`, `acRotulo`, `acDestino`, `acUsar`, `acIr`, `acValidar`); até 4 destaques na tela, 6 no global (reordenados pelo uso contado no aparelho, `localStorage "rac-acoes-uso"`), "Todas as ações" agrupadas por módulo. Sem IA na escolha.
- **Contexto do registro:** o módulo chama `capContexto(tipo, id, nome, rota)` quando abre um registro (veículo, pessoa/pet, pedido online, delivery, momento, mensagem); `route()` limpa ao mudar de tela. Contexto ambíguo = fluxo normal, sem alvo. O nome do registro sempre aparece no rótulo.
- **Folha:** `abrirCaptura` em `js/app.js`: destaques → "Mais nesta tela" → compositor da Caixa (só o dono) → "Todas as ações".

## Permissões
- A Fernanda (papel casa) vê só ações com `casa:true` cujas telas estão nas rotas da casa; **nunca** finanças, Caixa, Inbox, Biblioteca. Páginas pausadas somem.

## Fluxos reaproveitados e correções do lote
- Nenhum formulário novo: todas as ações abrem formulários que já existiam (Família/Veículos, Remédios, Delivery, Biblioteca, Minhas Finanças, Finanças, Mapa, Inbox, Rede, Fiscal, Pedidos online, Memórias).
- Rascunho (sobrevive à câmera e ao recarregar) ganho em: registro novo de Família/Veículos (`fam:novo:<quem>`), Remédio novo (`rmd:novo`) e Delivery novo (`ali:novo`).
- Caixa → Fiscal passa a levar o arquivo anexado (`cxParaFiscal`); "Nova mensagem" abre o compositor mesmo com o Inbox ainda não carregado; o link "Registrar compra" do Radar vai para `#fiscal`.

## Como adicionar uma ação
1. Acrescente a entrada no bloco do módulo em `js/acoes.js` (fluxo que já existe; se for `pedir:`, o módulo lê `capTomar("<rota>")`).
2. `tests/captura_contextual.test.mjs` valida o catálogo (`acValidar`) e os destaques por tela; ajuste as expectativas.

## Lacunas (não viram ação até existir o fluxo)
Medição manual na Saúde, evento com horário na Agenda, contato/nota no Inbox, mamada/fralda manual do bebê, anexar arquivo a nota fiscal já salva, comprovante em movimentação financeira.

## Validação
Chromium 440 × 956, claro e escuro, dono e casa: `scripts/validacao_visual_captura_acoes.mjs`. iPhone real: validado pelo dono em 22/12/2026.
