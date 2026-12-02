---
titulo: Diagnóstico do R2 (rac-arquivos) e CORS do bucket rac-arquivos
tipo: procedimento
categoria: operacao
tags: memorias, r2, diagnostico, cors
estado: ativo
origem: RAC Memórias 02/12/2026
data: 2026-12-02
---

Sem login de usuário: pelo SQL, net.http_post para functions/v1/rac-arquivos com Authorization = rac_chave_publica e x-rac-rotina = rac_rotina (Vault) e corpo {operacao:diagnostico_r2}; ler net._http_response pelo id. Responde Secrets presentes (sim/não), CORS (preflight e ETag exposto) e escreve, lê e apaga diagnostico/<uuid>.txt (fora dos espaços). CORS exigido no bucket: origem https://raynercarvalho.com.br, GET/PUT/HEAD, header content-type, expor ETag. O token R2 de objetos não altera CORS: é passo do dono no painel. Texto completo em docs/memorias.md.
