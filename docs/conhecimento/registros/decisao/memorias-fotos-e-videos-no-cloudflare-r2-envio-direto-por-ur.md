---
titulo: Memórias: fotos e vídeos no Cloudflare R2, envio direto por URL assinada e permissão do espaço Casa
tipo: decisao
categoria: arquitetura
tags: memorias, r2, arquivos, casa
estado: ativo
origem: RAC Memórias 02/12/2026
data: 2026-12-02
---

Fotos e vídeos ficam no bucket privado rac-arquivos (R2); o aparelho envia direto em partes de 10 MiB por URLs SigV4 assinadas pela função rac-arquivos (15 min); leitura por URL temporária de 2 h. Metadados e permissão no Supabase (074): tudo no espaço Casa (070), ler = rac_pode_no_espaco ler, escrever/excluir = editar; a Fernanda é editora pela regra viva de membros. O site só lê arquivos; criar/concluir/apagar só pelas funções arq_* executadas pelo servidor com os claims do usuário. Tabela arquivos é compartilhada para a migração futura dos outros módulos (backups, Família/Compras/Captura, notas fiscais por último). Desde 24/12/2026 (112) o GPS exato das fotos é gravado, por autorização do dono; ver decisao/caixa-inteligente-e-gps-exato-das-fotos.

## Motivo

Decisão do dono (R2, opção C, caminho A, Fernanda com acesso e exclusão). R2 sem custo de saída e com multipart; Worker porteiro descartado (segundo Worker, token sem permissão, CPU do plano grátis); Supabase Storage descartado (1 GB no plano grátis).
