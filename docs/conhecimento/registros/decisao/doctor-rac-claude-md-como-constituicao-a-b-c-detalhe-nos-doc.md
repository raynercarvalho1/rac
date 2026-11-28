---
titulo: Doctor RAC: CLAUDE.md como constituição A/B/C, detalhe nos documentos especializados e consulta contextual compacta
tipo: decisao
categoria: documentacao
tags: doctor-rac, claude-md, contexto
estado: ativo
origem: Lote 4.1 Doctor RAC, 28/11/2026
data: 2026-11-28
---

O CLAUDE.md passou a ter três blocos: A regras permanentes, B protocolo de trabalho, C referências. O texto detalhado de publicação, Git e Supabase MCP foi movido SEM alteração para docs/nuvem.md; as exceções de IA do dono para docs/rac-intelligence.md; as regras de código de widgets e provedores para docs/planejamento/14 e 15. A política de autonomia, a segurança e o protocolo do RAC Knowledge ficaram no CLAUDE.md. A leitura integral do CLAUDE.md deixou de ser exigida a cada tarefa (só na primeira sessão relevante, mudança das regras, auditoria do arquivo, mudança arquitetural transversal ou dúvida de regra). A consulta contextual é: antes (compacto) para registros, mapa por termo, seções de documentos por arquivo e linha; --completo mantém o formato antigo. Registro substituído (texto 'supera <ref>') sai do contexto da antes mas continua guardado; novo registro parecido gera aviso, nunca bloqueio. Segurança, RLS, permissões e testes do módulo nunca são omitidos por economia. Fonte oficial por tipo: regras = CLAUDE.md; arquitetura e decisões dos lotes = docs/planejamento; conhecimento operacional = RAC Knowledge; cronologia = historico-diario; localização = docs/mapa.md. Guardas: tests/doctor_rac.test.mjs e fixtures em tests/fixtures/doctor-rac.

## Motivo

Pedido do dono (Lote 4.1, 28/11/2026): reduzir tokens, leituras repetidas e instruções duplicadas sem perder conhecimento.
