---
titulo: Central de Compras: a mesma nota é número + valor + emitente (nunca só lugar, data e valor); duplicata do histórico é arquivada com cópia, nunca apagada
tipo: decisao
categoria: compras
tags: central-compras, central-fiscal, duplicidade, integridade, banco
estado: ativo
origem: 20/12/2026, auditoria de integridade pedida pelo dono
data: 2026-12-20
relacionados: decisao/central-fiscal-e-a-entrada-de-tudo-pedidos-online-sem-recorr
---

A mesma nota = número + modelo + valor + emitente (CNPJ quando os dois têm; senão o nome só por letras e dígitos), série compatível e sem chaves divergentes; data e arquivo não entram. Vale no banco (nota_fiscal_confirmar + nf_existente_numero, sob trava por casa + número, migration 103) e no site (NUCLEO.nfMesmoNumero; fxExistentes lê pelo número). Estabelecimento + data + valor sozinhos nunca confirmam: no máximo "parecidas". Sem índice único pelo número (outra série ou outro valor é compra legítima). Revisão em #mercado/integridade (NUCLEO.cintAuditar): o dono ou a casa escolhe qual fica; a outra sai das tabelas vivas com cópia integral em compras_revisoes e volta com os mesmos ids em Desfazer. Detalhe: docs/central-compras.md ("Integridade das compras") e 19-registro-de-decisoes.md seção 35.

## Motivo

O caso real (Raia 69655) teve data lida diferente e hash diferente para a mesma foto. Arquivar na origem corrige de uma vez os cerca de 20 leitores de notas/itens/compras (totais, categorias, Radar, widgets, Edge Function garmin), sem marcar linha que algum leitor esquecido voltaria a somar.
