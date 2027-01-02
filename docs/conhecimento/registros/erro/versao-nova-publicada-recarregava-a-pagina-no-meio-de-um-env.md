---
titulo: Versão nova publicada recarregava a página no meio de um envio
tipo: erro
categoria: produto
tags: atualizacao, envio, memorias, captura
estado: ativo
origem: análise do agente, 02/01/2027
data: 2027-01-02
---

versaoChecar recarrega a página ao abrir uma seção nova quando há versão publicada, e não olhava se havia envio em andamento.

## Causa

Só o atuAtualizar consultava ATU.tarefas, e os envios de Capturas e Memórias nem registravam tarefa.

## Solução

versaoChecar não recarrega com ATU.tarefas ocupado; os envios usam atuTarefa ou atuDurante.

## Prevenção

Trabalho longo na página registra atuTarefa e encerra também na falha; há teste em caixa_tela.
