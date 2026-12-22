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
- 🔨 "Personalizar" dentro do próprio RAC Hoje, com os componentes da Minha Casa. A Minha Casa já estava fora do menu (o dono a pausou); os endereços continuam valendo.
- 🔨 Itens do dia: três à vista, com concluir, adiar e desfazer.
- 🔨 Medidor de uso das telas (só a contagem, sem conteúdo), em Ajustes → Módulos.

### Lote 4 · No mercado e telas mais limpas
- ⬜ Lista que abre sem internet e Modo Mercado (letras grandes, por corredor, tela acesa).
- ⬜ Limpeza: um cabeçalho por tela, gasto em três campos, lembrete com hora, câmera direta, textos de bastidor fora, contraste.

### Lote 5 · Estrutura
- ⬜ Menu em cinco lugares.
- ⬜ Núcleo dividido por assunto e regra única da Agenda entre site e servidor (a de gasto de Compras entrou no Lote 2: `scripts/nucleo_servidor.mjs`).
- ⬜ Leituras em páginas onde o limite do banco cortaria; teste de segurança em produção uma vez por dia.

### Lote 6 · O RAC prepara, você confirma
- ⬜ Assinatura, viagem, garantia e nota fiscal preparadas no servidor, sempre com conferência antes de gravar.
- ⬜ Nota que se distribui (compra, garantia, documento) e prazo de devolução.

### Lote 7 · Integrações e memória
- ⬜ Calendário do iPhone (primeiro uma prova isolada; depende de autorização do dono na Apple).
- ⬜ Preparador de consulta, livro do primeiro ano da Olivia e Pergunte ao RAC que calcula.

### Lote 8 · Continuidade
- ⬜ Cópia cifrada fora do Supabase e ensaio de restauração (depende do destino que o dono escolher).
- ⬜ Plano de continuidade: como a família acessa o essencial sem o dono.

## Não faremos
Decisões do dono ou custo maior que o ganho. Não reabrir sem pedido novo.
- Verificação em duas etapas.
- Finanças unificadas ou conciliação de notas com o banco (os cartões têm outro fluxo).
- Fila compartilhada com a Fernanda, revisão semanal em casal ou outras notificações para ela.
- Diário e mamadas da Olivia.
- Vários agentes de IA, busca vetorial, mais resumos e mais feeds.
- Aplicativo nativo, troca de framework ou do Supabase, RAC como produto para terceiros.
