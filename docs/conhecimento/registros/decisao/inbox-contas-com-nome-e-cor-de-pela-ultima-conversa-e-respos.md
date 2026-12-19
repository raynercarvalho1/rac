---
titulo: Inbox: contas com nome e cor, De pela última conversa e resposta pela conta que recebeu
tipo: decisao
categoria: inbox
tags: inbox, contas, envio, gestos
estado: ativo
origem: Entrevista de produto com o dono, 19/12/2026 (Lote 1 da evolução)
data: 2026-12-19
relacionados: decisao/inbox-assinatura-unica-e-desfazer-envio-de-5-segundos, decisao/inbox-categorias-so-no-rac-por-conta-e-message-id
---

Nomes: Gmail Rayner Carvalho = Pessoal (padrão das mensagens novas), iCloud = Profissional, Gmail Raynim = Antigo (consulta; fica na unificada e notifica, mas nunca é sugerido no De), Outlook mantém o nome. O De é sempre visível: mensagem nova sugere a conta da última conversa com o primeiro destinatário (NUCLEO.inbSugerirConta, no cache), nunca uma conta fora da sugestão; sem histórico, a padrão; escolha manual nunca é trocada sozinha. Responder, encaminhar e rascunho ficam na conta de origem. Preferências em PESSOAL.inboxContas {padrao, cor, semSugestao}; nome em inbox_contas.apelido. Gestos: ← curto Arquivar, ← longo Excluir (sem confirmação, com Desfazer), → curto Lida/Não lida, → longo Estrela; Desfazer de 5 s só nos gestos, achando a mensagem movida pelo Message-ID.

## Motivo

Na caixa unificada a mensagem nova saía pela primeira conta que envia, sem escolha, e as linhas não mostravam a conta: o dono não sabia qual e-mail estava usando. Trocar a conta numa resposta quebraria o encadeamento no provedor.
