---
titulo: Entrada de nota curta: resumo, Salvar compra e Detalhes recolhido (30/11/2026)
tipo: decisao
categoria: fiscal
tags: fiscal, ux, central-fiscal
estado: ativo
origem: sessão 30/11/2026
data: 2026-11-30
relacionados: decisao/central-fiscal-e-a-entrada-de-tudo-pedidos-online-sem-recorr
---

Arquivos: js/fiscal.js (fxCartao, fxAvisosFrente, fxOpc, fxResumoEntrada, fxBlocoConfirmar), nucleo.js (nfDecisaoGravacao opts.tolerar_divergencia), css/rac.css. Sem migration, funcao ou IA. Site 2026-11-30.3.

## Motivo

O dono achou a tela de entrada de nota carregada de avisos (chave, SEFAZ, pendente, QR) que nao mudam o controle de compras, e a chave quase nunca e lida. Decidido: tela padrao com emitente, data, total, itens e resumo do Mercado, so avisos que afetam o dinheiro (duplicidade, conta que nao fecha, baixa confianca, dado faltando) e um botao Salvar compra (antes Estou de acordo); todo o resto em Detalhes recolhido. Chave e conflito de chave com o QR ficam silenciosos (conflito vira nota sem chave). Foto/PDF: conta que nao fecha so avisa (opcao tolerar_divergencia em nfDecisaoGravacao; o banco ja rateia); XML mantem o bloqueio. Confianca abaixo de 60% e cancelada/rejeitada continuam barrando. Nova tentativa automatica do Mercado e silenciosa na lista. Consulta SEFAZ em segundo plano: nao feita (sem canal oficial permitido); projeto separado se um dia houver.
