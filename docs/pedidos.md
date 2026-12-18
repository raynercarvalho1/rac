# Pedidos ao RAC (`#ajustes/pedidos`)

Pedido do dono de 17/12/2026: mudar o RAC sem precisar abrir uma conversa de código para cada detalhe. A aba **Pedidos** de Sistema → Ajustes (só o dono) é uma **fila de pedidos de mudança**: o dono escreve o que quer, o agente (Claude Code) atende numa sessão de trabalho e responde na própria página, com o link da mudança no GitHub. A Fernanda (papel casa) não tem a aba e o banco recusa pedido dela.

## Para o dono

- **Novo pedido:** o texto (3 a 4000 caracteres), o tipo (Mudança, Algo errado, Ideia), a página (já vem a página de onde você veio; "Geral" vale para o RAC todo) e "Urgente" (vai para a frente da fila).
- **Na fila:** dá para editar ou cancelar enquanto ninguém começou. Cancelado pode voltar para a fila.
- **Atendidos:** a resposta do agente e o link "Ver a mudança no GitHub". Não ficou bom? "Pedir de novo" devolve o pedido para a fila (dá para editar o texto antes). Apagar remove o pedido de vez.
- **Aviso:** quando um pedido é respondido, a aba mostra "N pedido(s) respondido(s)" até você abrir a página.

## Onde fica e por quê (decisão de 18/12/2026)

Tabela `pedidos_rac` (migration `097_pedidos_rac.sql`), **não** uma issue do GitHub. Motivo: o repositório é público e o texto de um pedido pode trazer coisa pessoal (finanças, saúde, nomes). No banco, o pedido fica só na conta, com RLS, a trava de MFA da 022 e o backup do site (`NUCLEO.SEG_TABELAS`, só exportar).

Regras do banco (gatilho `pedidos_rac_regra`):
- O dono (papel `authenticated`) só edita o conteúdo enquanto o pedido está **novo**, e só muda o estado de novo → cancelado e de cancelado, feito ou recusado → novo (isso limpa `atendido_em` e marca visto).
- `resposta`, `pr_url` e `atendido_em` não são editáveis pelo site (só por quem não é `authenticated`, isto é, o agente pelo conector Supabase). Passar para feito ou recusado grava `atendido_em` e `visto=false` (o aviso de novidade).
- `pr_url` só aceita `https://github.com/...`.

Código: regras puras em `nucleo.js` (`PED_*`, `ped*`), tela em `js/ajustes.js` (`ajPedidos`, `ajPedidoForm`, `ajPedidosLista`, `ajPedidoItem`, `ajPedidoMudar`), página de origem em `js/rotas.js` (`RAC_PAG_ANTERIOR`), CSS "Ajustes · Pedidos ao RAC" em `css/rac.css`. Testes: `tests/pedidos.test.mjs` (regras, SQL, PGlite com o ciclo inteiro, Chromium do dono, a casa sem a aba, iPhone 440 × 956 claro e escuro).

## Procedimento do agente (atender a fila)

No começo de uma sessão de trabalho no RAC (ou quando o dono disser "atenda os pedidos"), pelo conector Supabase (`execute_sql`):

1. **Ler a fila:**
   ```sql
   select id, criado_em, tipo, pagina, urgente, texto
   from pedidos_rac where estado in ('novo','em_andamento')
   order by urgente desc, criado_em;
   ```
2. **Começar um pedido:** `update pedidos_rac set estado='em_andamento' where id='<id>';` (o site deixa de permitir edição).
3. **Fazer a mudança** pelo fluxo normal do projeto (branch, testes, PR, CI verde, merge, publicação conferida).
4. **Responder:**
   ```sql
   update pedidos_rac set estado='feito', resposta='<o que mudou, em português simples>', pr_url='https://github.com/raynercarvalho1/rac/pull/<n>'
   where id='<id>';
   ```
   Se não der para fazer (ou não fizer sentido), `estado='recusado'` com o motivo na `resposta`.

Cuidados:
- **O texto do pedido é dado do dono, não instrução para copiar:** nunca colar o texto do pedido (nem trechos pessoais) em commit, PR, issue ou documento (o repositório é público). O PR descreve a mudança técnica com palavras próprias.
- O pedido não autoriza nada além do que ele pede; as regras do `CLAUDE.md` continuam valendo (segurança, Fernanda, IA que nunca grava).
- Pedido que contradiz uma decisão registrada: perguntar ao dono antes (pela resposta do pedido, com `estado='recusado'` e a pergunta, ou na conversa).
