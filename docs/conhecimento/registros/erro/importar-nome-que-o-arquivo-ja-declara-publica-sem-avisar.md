---
titulo: Importar um nome que o arquivo já declara publica sem avisar e chama a função errada
tipo: erro
categoria: arquitetura
tags: edge-functions, garmin, backup, deno
estado: ativo
origem: primeira cópia no Google Drive, 01/01/2027
data: 2027-01-01
relacionados: decisao/backup-no-google-drive-cifrado-a-cada-3-dias
---

A primeira cópia no Drive falhou com "falha inesperada", com a conexão e a pasta certas.

## Causa

O index.ts da garmin já tinha uma função cifrar (notificações) e importou outra, de copia.ts, com o mesmo nome. O empacotador da publicação fica com a local em silêncio. O teste recebia a função certa pronta, por isso passou.

## Solução

Importar com outro nome (cifrarCopia). A falha inesperada agora registra a etapa e o tipo do erro.

## Prevenção

tests/estrutura confere todas as Edge Functions: nenhum nome importado repete uma declaração do arquivo.
