# Central de Notificações (Ajustes → Notificações)

Pedido do dono de 17/12/2026: controlar todos os avisos do RAC num lugar só, sem pedir mudança de código. Página `#ajustes/notificacoes` (só o dono), histórico em `#ajustes/historico`, sino no cabeçalho.

## Como funciona (o "carteiro")

Todo aviso do RAC passa por uma porta única no banco, a função `public.notif_destinos` (migration `096_central_notificacoes.sql`). Ela:

1. confere a preferência do dono (`pessoal.notificacoes`: chave geral → categoria → tipo de aviso, mais o canal push por categoria);
2. bloqueia qualquer membro da casa, com duas exceções decididas pelo dono: o gasto da semana (106, 22/12/2026) e os avisos de Viagens (116, 27/12/2026);
3. grava o aviso em `notif_registro` (o histórico e o sino), sem o conteúdo de e-mails (o Inbox registra só "E-mail novo");
4. devolve os aparelhos do dono **só** quando o push está permitido.

Desligar um aviso impede o envio na origem: as funções perguntam ao carteiro antes de montar ou mandar. Nenhuma Edge Function lê `push_inscricoes` diretamente (há teste).

| Origem (Edge Function) | Categoria · tipo | Interruptor que já existia (continua valendo) |
|---|---|---|
| `garmin` resumos | `resumos` · `manha`, `noite` | `pessoal.resumos` (hora e liga/desliga) |
| `garmin` alertas de preço | `compras` · `precos` | `mercado-alertas` (cfg.push.on) |
| `radar` catálogo | `radar` · `alertas` | `radar-config` (push.on) |
| `radar` rotina | `radar` · `oportunidades` | — |
| `rac-newsletter` | `ia` · `newsletter` | `newsletter.avisos` |
| `rac-inbox` | `inbox` · `email` | `inbox_contas.notificar` (por conta) |
| `monitor-alerta` | `sistema` · `monitor` | — |
| `garmin` rotina de hora em hora (`semanaDaCasa`) | `compras` · `semana_casa` (só a casa) | — |
| `viagens` rotina de hora em hora | `viagens` · `alvo` e `preco` (dono e casa) | `viagens_silencio` (cada um a sua) |
| `garmin` lembrete com hora (`lembretesComHora`, job `rac-lembretes`) | `agenda` · `lembrete` | — |
| `garmin` arquivo do Napper pelo atalho (`napperAvisar`) | `casa` · `napper` | — |
| `garmin` push de teste | `sistema` · `teste` | sempre push, nunca entra no histórico |

As seções dos resumos (agenda, chuva, casa, acabando, treino, Garmin, sinais, caixa) obedecem às categorias da Central: seção desligada não é nem lida (`secoesDoResumo` e `filtrarResumo` em `garmin/resumos.ts`).

## Onde está

- Banco: `supabase/096_central_notificacoes.sql` (tabela `notif_registro`, funções `notif_tipo_valido`, `notif_permitido`, `notif_destinos`, `notif_entregue`; limpeza das inscrições e chaves da casa; política "casa sem push", retirada na 106) e `supabase/106_aviso_da_casa_e_napper.sql` (o único aviso da casa).
- Catálogo e regras puras: `nucleo.js` (`NTF_CATALOGO`, `ntfDecidir`, `ntfAlterar`, `ntfEstadoCat`, `ntfStatus`). O catálogo do banco e o do núcleo são conferidos entre si por teste.
- Tela: `js/ajustes.js` (abas Notificações e Histórico), CSS no bloco "Ajustes · Central de Notificações" de `css/rac.css`; sino em `js/app.js` (`ntfSinoContar`).
- Testes: `tests/notificacoes.test.mjs` (catálogo, núcleo, carteiro no PGlite, funções e tela).

## Canais

Push (aparelhos do dono), Aviso no RAC (sino e histórico), E-mail do RAC (**não disponível**), Telegram (estado lido do último registro da rotina; aparece como "Não configurado" enquanto não houver). Contas externas: o Inbox por conta; bancos e outras instituições aparecem como **não suportado** (não há integração).

**Bancos (26/12/2026):** os bancos conectados em Minhas Finanças aparecem como "Sem avisos". A conexão pelo Open Finance sincroniza os dados, mas o banco não manda avisos ao RAC. A Central não lê `mf_*`: Minhas Finanças é isolada, e o estado de cada conexão fica na tela dela.

**Telegram (canal antigo da rotina das 6h da `garmin`, 26/12/2026):** obedece à Central como o resumo da manhã.
- Sem o bot configurado, nada é lido.
- Com o bot, só as seções ligadas são lidas e enviadas: chuva, acabando, compromissos e casa. A semana entra aos domingos só com Saúde (treino ou Garmin) ou Compras ligadas.
- Com tudo desligado, nada é processado.
- Se a leitura das preferências falhar, nada sai (falha fechada). Vale também para os resumos agendados: o erro vai para `erros` e o job tenta de novo na hora seguinte.

Em 18/12/2026 o bot não estava configurado em produção (`rotina_log`: "sem Telegram configurado").

**Histórico:** guarda todo aviso tratado. O que saiu com o sino desligado na categoria (`interno=false`) aparece marcado "fora do sino" e não conta no sino.

## Privacidade

Minhas Finanças não tem aviso próprio; a categoria aparece só para deixar isso claro. A Fernanda recebe os avisos de Viagens (116, decisão de 27/12/2026; ela silencia os dela no próprio módulo) e um aviso semanal (106, decisão de 22/12/2026): `compras` · `semana_casa`, aos domingos às 19h, com o gasto da Central de Compras. Ela ativa no aparelho dela em Compras → Resumo; o interruptor fica com o dono, em Ajustes. O carteiro recusa todos os outros tipos para qualquer membro, e esse aviso não entra no histórico. O histórico guarda 90 dias.
