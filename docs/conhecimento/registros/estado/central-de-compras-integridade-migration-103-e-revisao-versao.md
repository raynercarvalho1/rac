---
titulo: Central de Compras: integridade (migration 103 e revisão #mercado/integridade), versão 2026-12-20.2
tipo: estado
categoria: compras
tags: central-compras, central-fiscal, duplicidade, integridade, versao
estado: ativo
origem: 20/12/2026, auditoria de integridade
data: 2026-12-20
relacionados: decisao/central-de-compras-a-mesma-nota-e-numero-valor-e-emitente-dupl, erro/a-mesma-foto-de-cupom-entrou-duas-vezes-sha-256-diferente-sem
---

Migration 103 APLICADA em produção em 20/12/2026 e conferida por leitura (7 funções, compras_revisoes com RLS só leitura + trava mfa + catálogo, nota_fiscal_confirmar com nf_existente_numero). Histórico auditado: 79 compras (813 itens), 41 notas fiscais, 3 pedidos online; 1 duplicidade confirmada (Raia 69655, arquivada com cópia; dezembro −R$ 47,78) e 1 nota fiscal repetida só na Central Fiscal (Tauste 65541, ligada à mesma compra); nenhuma outra inconsistência de valor, data ou item. Site 2026-12-20.2 com a tela de revisão, o aviso no Resumo e a conferência pelo número antes de enviar. Publicado: PR #307 (CI verde) mesclado na main e site real servindo 2026-12-20.2, conferido. Validação no iPhone: pendente do dono. Pendente do dono: conferir no cupom se a compra da Raia é de 16 ou 19/12 (hoje ficou a de 16/12).
