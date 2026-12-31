---
titulo: Assinaturas e viagens vêm do e-mail e garantias das notas; nada grava sozinho
tipo: decisao
categoria: produto
tags: assinaturas, viagens, garantias, inbox, agenda, documentos
estado: ativo
origem: Lote 7 da auditoria
data: 2026-12-20
relacionados: decisao/roteiro-10-lotes-auditoria-2026-12-20, decisao/cartoes-e-financas-fora-das-automacoes
---

Assinaturas: NUCLEO.assDetectar agrupa por domínio os recibos do cache do Inbox (assinatura quando o assunto diz ou há ritmo regular mensal, trimestral ou anual; banco, cartão e compra avulsa fora); o valor é lido do texto do recibo (NUCLEO.assPreco, pelo ler_mensagem, no máximo 8 leituras por vez) e guardado em pessoal.assinaturasEmail. Viagens: NUCLEO.viaDetectar e viaDatas; o dono confirma a data antes do lembrete. Garantias: NUCLEO.garCandidatos sobre os itens das notas da Central Fiscal; "Guardar garantia" grava registros (quem docs, tipo garantia, dados.garantiaAte e notaItem). Lembrete, álbum (mem_albuns) e garantia só com o toque e com Desfazer. Sem IA.

## Motivo

O dono tirou cartão e finanças das automações; o valor e a data lidos do texto têm dúvida, então ficam como sugestão confirmada por toque, e a garantia de 1 ano é estimativa. O cartão do e-mail fica na Agenda (tudo é data) e só para o dono; as garantias ficam nos Documentos para o dono e a casa. Manuais: em 31/12/2026 entraram por busca ("Achar o manual"); a exclusão tinha sido do agente, não do dono.
