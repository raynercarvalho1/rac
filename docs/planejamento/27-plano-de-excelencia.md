# RAC · 27 · Plano de excelência (22/12/2026)

Plano aprovado pelo dono em 22/12/2026 ("quero fazer todas aquelas melhorias… isso faremos, isso não… pra frente em todas as frentes"), a partir da avaliação de excelência do produto. Cada lote é publicado inteiro (SQL → função → site) e só ganha ✅ depois de conferido em produção.

Situação: ⬜ a fazer · 🔨 em andamento · ✅ no ar e conferido.

## Faremos

### Lote 1 · Confiança
- ✅ Papel seguro: falha ao ler `membros` nunca vira "dono"; vale o último papel confirmado no aparelho.
- ✅ Fila sem internet que nunca descarta em silêncio: o que o banco recusa fica à vista, com Tentar de novo e Descartar.
- ✅ Registro finalizado ou arquivado deixa de avisar também no servidor (resumo, Siri, Telegram).
- ✅ Backup de domingo com as tabelas do catálogo (eram 11 fixas). Minhas Finanças e Inbox continuam fechadas para o servidor e saem só no backup baixado no site.
- ✅ Falhas do aparelho da Fernanda aparecem em Sistema.
- ✅ Testes só com dados fictícios da Olivia.

### Lote 2 · Olivia e Fernanda
- ✅ Arquivo do Napper (Registros ou Medidas) enviado pelo atalho "RAC guarda" entra sozinho, sem duplicar.
- ✅ Aba "Dia a dia" sai da tela da Olivia; o histórico continua guardado. Ficam vacinas, medidas mensais, consultas e documentos.
- ✅ Fernanda recebe um aviso por semana, aos domingos, com o gasto da Central de Compras. Nenhum outro.

### Lote 3 · Personalizar sem código
- ✅ "Personalizar" dentro do próprio RAC Hoje, com os componentes da Minha Casa. A Minha Casa já estava fora do menu (o dono a pausou); os endereços continuam valendo.
- ✅ Itens do dia: três à vista, com concluir, adiar e desfazer.
- ✅ Medidor de uso das telas (só a contagem, sem conteúdo), em Ajustes → Módulos.

### Lote 4 · No mercado e telas mais limpas
- ✅ Lista de compras: espelho da nota "Lista de compras" do Notas (o dono e a Fernanda usam só a nota). O teste no iPhone confirmou que o atalho entrega o que está marcado. Publicado (migration 111, função e site 2026-12-23.1) e provado pelo dono no iPhone em 23/12/2026. O Modo Mercado saiu do plano.
- ✅ Lembrete com hora, com aviso no celular do dono, e confirmação do arquivo do Napper (aviso e linha na tela da Olivia): migrations 107 e 108.
- ✅ Limpeza: um cabeçalho e uma busca por tela, lançamento em três campos (valor, descrição, categoria), "Fotografar nota" abre a câmera, textos de bastidor e erros crus fora, notícias sem marcação vazada.

### Lote 5 · Estrutura
- ✅ Menu em cinco lugares: Hoje, Casa, Família, Eu e Mais (`RAC_LUGARES` em `js/rotas.js`).
- ✅ Regra única da Agenda entre site e servidor (`NUCLEO.agendaAviso`, gerada por `scripts/nucleo_servidor.mjs`; a de gasto de Compras entrou no Lote 2).
- ✅ Leituras em páginas nas tabelas que só crescem (registros, produtos e notas; as maiores já eram) e teste de segurança em produção todo dia (`seguranca-diaria.yml`).
- ⏸️ Núcleo dividido por assunto: não recomendado. Medido em 22/12/2026 no Chromium: 23 ms para carregar (113 ms com a CPU 4x mais lenta) e 361 KB no download, só quando muda a versão. O ganho não paga o risco; refazer a conta se o arquivo dobrar.

### Lote 6 · O RAC prepara, você confirma
- ✅ "Preparado para você" no alto da Caixa de entrada: assinatura que renova, viagem, nota e garantia, sempre com conferência antes de gravar. Montado ao abrir a tela, sobre a lista de e-mails que o servidor já guarda: sem tabela nem função nova, e sem IA (as regras bastaram).
- ✅ Nota que se distribui (compra, baixa na Lista e, agora, garantia) e prazo de devolução das compras pela internet.

### Lote 7 · Integrações e memória
- ✅ Calendário do iPhone: assinatura só de leitura por endereço secreto (Agenda → No Calendário do iPhone). Contas, boletos e validade de remédio ficam de fora.
- ✅ Preparador de consulta (Olivia, Eddie e, na Saúde, o do dono), livro do primeiro ano (Olivia → Mês a mês) e Pergunte ao RAC que calcula: o RAC soma e a IA só escreve.

### Lote 8 · Continuidade
- 🔨 Cópia cifrada no Cloudflare R2 todo domingo e ensaio de restauração em Segurança. Depende do dono criar o balde, os dois segredos e a chave de recuperação.
- ❌ Folha de continuidade impressa: retirada em 30/12/2026 a pedido do dono (nunca foi preenchida).

## Escolhas do dono para os Lotes 5 a 8 (22/12/2026)
- **Menu:** Hoje (Agenda, Inbox, Caixa de entrada), Casa (Compras, Lista, Fiscal, Veículos, Documentos), Família (Olivia, Eddie, Memórias, Aniversários, Remédios), Eu (Saúde, MBA, Finanças, Carreira) e Mais (Newsletter, Esportes, Biblioteca, Sistema). Pausas mantidas; menu da Fernanda igual.
- **Itens preparados:** regras fixas sobre os e-mails primeiro; IA só quando a regra não entender, no limite de gasto atual. Nada é gravado sem Salvar.
- **Prazo de devolução:** compra online acima de R$ 100, 7 dias do recebimento, aviso 2 dias antes.
- **Calendário do iPhone:** assinatura só de leitura por endereço secreto, sem senha da Apple.
- **Livro do primeiro ano:** página no RAC com botão de imprimir.
- **Preparador de consulta:** Olivia, Eddie e o dono (o do dono só para ele).
- **Cópia externa:** cifrada, automática, no Cloudflare R2.
- **Continuidade:** folha impressa com o essencial e onde está cada coisa, sem senhas.

## Não faremos
Decisões do dono ou custo maior que o ganho. Não reabrir sem pedido novo.
- Verificação em duas etapas.
- Finanças unificadas ou conciliação de notas com o banco (os cartões têm outro fluxo).
- Fila compartilhada com a Fernanda, revisão semanal em casal ou outras notificações para ela.
- Diário e mamadas da Olivia.
- Vários agentes de IA, busca vetorial, mais resumos e mais feeds.
- Aplicativo nativo, troca de framework ou do Supabase, RAC como produto para terceiros.
