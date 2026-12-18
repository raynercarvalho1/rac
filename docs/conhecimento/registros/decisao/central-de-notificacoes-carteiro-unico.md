---
titulo: Central de Notificações: carteiro único no banco (notif_destinos) decide, registra e entrega todo aviso
tipo: decisao
categoria: arquitetura
tags: notificacoes, push, central, ajustes, sino
estado: ativo
origem: pedido do dono, 17/12/2026 (Etapa A)
data: 2026-12-17
relacionados: decisao/fernanda-sem-notificacoes
---

Toda Edge Function pede os aparelhos a public.notif_destinos(uid, cat, tipo, titulo, corpo, url) (096): preferência em pessoal.notificacoes (geral, categoria, tipo, push por categoria), casa bloqueada, registro em notif_registro (sino e histórico, 90 dias, sem conteúdo de e-mail) e aparelhos só se o push vale. Os interruptores que já existiam nos módulos continuam a fonte deles; a Central só guarda o que não tinha lugar. Resultado so_interno ou bloqueado conta como tratado na origem (não repete). Catálogo em NUCLEO.NTF_CATALOGO, conferido com notif_tipo_valido por teste. Doc: docs/notificacoes.md.

## Motivo

O dono quer controlar os avisos sem pedir código, e desligar precisa parar o envio na origem, não só esconder. Cada função tinha sua cópia de Web Push e lia push_inscricoes direto; uma porta única no banco aplica a mesma regra a todas sem compartilhar código entre funções (decisão de 26/11).
