---
titulo: Inbox: contatos e modelos ficam na preferência do dono; a IA do Inbox só roda no clique e guarda o REAL em inbox_ia
tipo: decisao
categoria: inbox
tags: inbox, contatos, ia, cache, decisao
estado: ativo
origem: 19/12/2026
data: 2026-12-19
relacionados: decisao/inbox-busca-no-provedor-grava-so-o-cabecalho-em-silencio-no-ca
---

Contatos são derivados das mensagens do cache (remetentes e destinatários do que foi enviado); só o que o dono edita (nome, favorito, grupo, observação, unir, separar, remover) fica em PESSOAL.inboxContatos, assim como os modelos (PESSOAL.inboxModelos), a assinatura por conta (PESSOAL.inboxAssinaturas) e os interruptores da IA (PESSOAL.inboxIa). Possíveis duplicados (mesmo nome completo) só são marcados. A IA do Inbox (inbox.resumo, inbox.extrair, inbox.resposta: Haiku, só dono, só REAL, sem demonstração) roda só no clique; a análise REAL validada fica em inbox_ia (gatilho confere a chamada em ia_uso; 400 por pessoa) e é reaproveitada sem custo; gerar de novo pede confirmação. A extração só vira item na Caixa de entrada pelo Guardar da conferência; a resposta sugerida só entra no editor. A orientação da resposta tem até 60 letras porque a rac-ia corta cada texto do contexto em 60.

## Motivo

Tabela de contatos ou de modelos duplicaria dado que já existe (as mensagens) ou que cabe na preferência do dono, sem ganho; o cache da IA evita pagar duas vezes pela mesma análise dentro do teto de US$ 5/mês decidido pelo dono, e o banco recusar linha sem chamada REAL impede guardar resposta inventada ou de demonstração.
