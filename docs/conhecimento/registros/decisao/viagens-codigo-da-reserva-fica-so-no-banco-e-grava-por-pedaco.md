---
titulo: Viagens: o código da reserva fica só no banco e cada pedaço é gravado sozinho
tipo: decisao
categoria: seguranca
tags: viagens, privacidade, backup
estado: ativo
origem: revisão de segurança do lote de 29/12/2026
data: 2026-12-29
---

O localizador abre a reserva no site da companhia. Ele fica em viagens.bilhete.loc e não vai para aviso, IA, fonte externa, função viagens, cópia de segurança (rac_backup_ler) nem arquivo exportado (segLimpar). A gravação passa pela viagens_bilhete, que muda só o pedaço tocado.

## Motivo

O dono e a Fernanda usam a mesma viagem em celulares diferentes; o repositório e as cópias não podem carregar algo que cancela uma passagem.
