---
titulo: Lugares: entidade própria, casa e trabalho só do autor e borrados no servidor (Lote 6, 28/11/2026)
tipo: decisao
categoria: mapa
tags: lugares, mapa, privacidade, lote6
estado: ativo
origem: Lote 6 do novo RAC
data: 2026-11-28
relacionados: decisao/lugares-busca-por-cep-ou-endereco-via-viacep-e-nominatim-so, decisao/lugares-marcacao-manual-em-pessoal-e-sugestao-pelo-gps-com-l
---

## Motivo

Tabela lugares por espaço (073). Casa e trabalho: só o autor lê/altera/apaga; os demais veem o centro da célula de 0,01° pela função lug_publicos, sem endereço (colunas lat_borrada/lon_borrada geradas, mesma conta de NUCLEO.lugBorrar). Migração de PESSOAL.saudeLugares para o espaço pessoal do dono, sem tocar na origem (a Saúde segue lendo pessoal; novas marcações entram no Mapa por Importar). Widget mapa.percursos privado, lê só lug_publicos e corta o começo e o fim dos percursos a 900 m dos centros borrados. Geocodificação só sob demanda, cache de resultado e falha (30 dias), 1,1 s entre consultas ao Nominatim. Viagens só reservadas. N-63 a N-70 no Documento 19, seção 12; detalhes em docs/rac-mapa.md.
