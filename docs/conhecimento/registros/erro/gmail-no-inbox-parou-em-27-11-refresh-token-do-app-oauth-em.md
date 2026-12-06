---
titulo: Gmail no Inbox parou em 27/11: refresh token do app OAuth em modo Teste expira em 7 dias
tipo: erro
categoria: inbox
tags: inbox, gmail, oauth
estado: ativo
origem: conferência no banco, 05/12/2026
data: 2026-12-05
relacionados: procedimento/configurar-google-cloud-e-microsoft-entra-para-o-inbox
---

## Causa

As duas contas Gmail estão com inbox_credenciais.estado = invalida e inbox_contas.estado = erro_autenticacao; a última sincronização foi em 27/11/2026, cerca de 7 dias depois da conexão. O app OAuth do Google segue em modo Teste, em que o refresh token expira em 7 dias (limite já descrito em docs/inbox.md, configuração externa, passo A3). A rotina pula contas com credencial inválida, então ninguém percebeu.

## Solução

O dono publica o app no Google Cloud (Google Auth Platform, Público, Publicar app: Em produção, aceitando a tela de app não verificado para uso pessoal) e reconecta as duas contas Gmail em Inbox, Gerenciar contas. Sem publicar, reconectar dá só mais 7 dias. O botão Publicar app só fica ativo com o Branding completo: página inicial https://raynercarvalho.com.br/, Política de Privacidade https://raynercarvalho.com.br/privacidade.html (página do repositório) e contato do desenvolvedor; sem enviar logotipo (logotipo obriga verificação).

## Prevenção

Conta com credencial inválida precisa aparecer como alerta (monitor e Inbox), não só sair da rotina em silêncio; conferir inbox_contas e inbox_credenciais ao revisar o Inbox. Feito no Lote 3 (05/12/2026): o Monitor e o vigia monitor-alerta acusam a falha com o motivo (081) e aviso com Reconectar no topo da lista do Inbox (decisao/inbox-conta-sem-autorizacao-e-falha-visivel-no-monitor-e-no-inbox).
