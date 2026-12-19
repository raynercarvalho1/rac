---
titulo: IA da Saúde: validador de números recusava contas simples da IA (respostas pagas e descartadas)
tipo: erro
categoria: saude
tags: saude, ia, validacao
estado: ativo
origem: Saúde Lote 3 (19/12/2026)
data: 2026-12-19
relacionados: decisao/saude-lote-3-ia-automatica-da-saude-pela-rotina-da-garmin-co
---

Na primeira rodada real (19/12, 7h20) as duas análises de treino foram concluídas e cobradas na rac-ia, mas voltaram resposta_invalida (502) e nada foi guardado em saude_ia; a função garmin descartava o motivo sem registrar.

## Causa

saudeNumerosOk exigia que todo número do texto estivesse literalmente nos fatos; a IA escreve somas e diferenças naturais (5 + 6 = 11 repetições, de 21 para 11) que não estavam escritas.

## Solução

saudePermitidos aceita também soma e diferença entre dois números dos fatos (1 casa decimal); fatosTreino passou a trazer repeticoes_total por exercício; a rotina registra em erros (origem 'rotina: saude_ia') toda resposta recusada.

## Prevenção

Validador de números de IA precisa de teste com uma resposta realista (com contas), não só com números copiados; falha de validação nunca pode sumir em silêncio.
