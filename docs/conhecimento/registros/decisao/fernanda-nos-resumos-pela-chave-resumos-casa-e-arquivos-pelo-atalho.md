---
titulo: Fernanda nos resumos pela chave resumos-casa (lista de permissão da casa) e arquivos do atalho pela função garmin
tipo: decisao
categoria: arquitetura
tags: assistente, fernanda, casa, push, resumos, captura, atalho, inbox
estado: substituido
origem: decisão do dono (Documento 26, seção 3, item 3) e Entrega 5, 12/12/2026
data: 2026-12-12
relacionados: estado/assistente-entrega-5-fernanda-nos-avisos-arquivos-pelo-atalho-e-email-na-caixa, decisao/fernanda-sem-notificacoes
---

Plano e estado em docs/planejamento/26-assistente-pessoal-e-familiar.md (seção 7) e docs/planejamento/19-registro-de-decisoes.md (seção 18).

## Motivo

O dono aprovou que a Fernanda receba só informações da família e itens compartilhados (Olivia, Eddie, carro, moto, compras e lista), nunca salário, cartões, saldos ou dados financeiros pessoais dele. Uma lista de permissão marcada na origem garante que qualquer fonte nova fique de fora por padrão. A preferência na linha do dono segue o padrão já aprovado das preferências da casa (057/064) e não abre nenhuma outra chave para ela. Arquivos pelo atalho reaproveitam a chave e a função existentes porque o iOS não oferece Web Share Target ao site.

## Decisão

Preferência da Fernanda em pessoal.resumos-casa na linha do dono (088 inclui a chave na política "casa compartilha"); a marca resumosEnviados-casa só o service_role grava. Ela liga os avisos em Segurança (pushPainel({casa:true})). No servidor, só registros da família entram como Evento.casa (com a rota da tela que os mostra); montarCasa usa só casa, chuva e acabando, e sem nada da casa não envia. Arquivo pelo atalho "RAC guarda": Base64 para a função garmin (tipo captura com arquivo), tipo e tamanho conferidos em captura.ts, gravação no bucket privado captura em <espaço>/<autor>/<id>/ e item criado por cap_atalho_arquivo (só service_role). E-mail para a Caixa: referência com assunto, remetente, data e #inbox/<conta>/<pasta>/<mensagem>, sem o corpo. Encaminhamento automático fica para um lote do Inbox.
