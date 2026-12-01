# CI · medições e causa raiz da instalação do Playwright (01/12/2026)
Linha de base e execuções do PR #155 (workflow `Testes`). Tempos tirados da API do GitHub Actions (jobs e etapas) e dos logs dos jobs; as execuções **com falha ou lentas ficam registradas de propósito**. Runner: `ubuntu-latest`, que em 01/12/2026 é **Ubuntu 26.04** (imagem `ubuntu26/20261122.9`), 4 vCPU, Azure centralus. Espera por runner: 1 a 2 s em todos os jobs (não é gargalo).

## Linha de base (job único em série, sem a mudança; 8 execuções bem-sucedidas de 01/12/2026)
Parede de 8 min 33 s a 12 min 1 s, **mediana 9 min 25 s**. Execução detalhada (id 46655312236): instalação 55 s, Grupo 1 414 s, Grupo 2 32 s.

## Execuções do PR #155
| # | Commit | Resultado | Parede | Partes do Grupo 1 (job) | Instalação (parte 1/2/3) | Cache do navegador |
|---|---|---|---|---|---|---|
| 1 | `17d61e3` (id 46657684052) | sucesso | 11 min 36 s | 184 / 199 / **685** s | 18 / 18 / **470** s | miss nas 3 partes (178 MB gravados depois) |
| 2 | `b87533f` (46659942657) | **falha** | 4 min 56 s | 217 / 162 / 284 s (parte 3 falhou) | parte 3: `apt` falhou após ≈ 4 min 30 s | hit exato (178 MB restaurados) |
| 3 | `82cd8fb` (46660942039) | sucesso | 3 min 18 s | 191 / 170 / 182 s | 29 / 13 / 9 s | hit por restore-key (a chave mudou com o workflow) |
| 4 | `7895fc9` (46661645462) | sucesso (só documentação) | 4 min 12 s | 225 / 158 / 244 s | não medida | restore-key |
Testes do Grupo 1 por parte (etapa de teste): 144 a 207 s; Grupo 2: 48 a 63 s por job. O job final `testes` leva 3 a 4 s.

## Causa raiz (provada nos logs)
1. O cache do navegador **funciona**: o log mostra `Cache hit … Cache Size: ~178 MB … restored` (é o Chromium 130 do Playwright; no miss o download levou 3 s). O download do navegador não era o problema.
2. `npx playwright install --with-deps chromium` roda `apt-get` em **cada runner**. No Ubuntu 26.04 todas as bibliotecas do Chromium já existem (`libnss3`, `libgbm1`, `libatk…`: "is already the newest version"); o `--with-deps` só instalava **9 pacotes de fontes** (`fonts-freefont-ttf`, `fonts-ipafont-gothic`, `fonts-tlwg-loma-otf`, `fonts-unifont`, `fonts-wqy-zenhei`, `xfonts-*`) e atualizava `libasound2`.
3. Esses pacotes vêm dos espelhos da Ubuntu, que oscilaram: na execução 1 o download foi a 36 kB/s (**7 min 28 s**, parte 3) e na execução 2 `security.ubuntu.com` recusou a conexão (`Failed to fetch … fonts-wqy-zenhei … Connection failed`), e a instalação falhou. Três runners = três chances de o espelho falhar por execução.
4. Repetir a instalação (a correção da execução 3, 3 tentativas de 240 s) só esconderia a oscilação, e foi **removida**.

## Execução controlada após a correção (a única, `1b854f4`, id 46663089483, sucesso)
| Item | Medido |
|---|---|
| Tempo total do workflow (parede) | **3 min 08 s** (14:03:39 → 14:06:47) |
| Espera por runner | 6 s em cada job (nas execuções anteriores 1 a 2 s) |
| Preparação do ambiente (set up job, checkout, setup-node, cache) | 4 a 7 s por job |
| Instalação (npm + `playwright install chromium`) | **2 a 3 s** por parte do Grupo 1 (antes 9 a 55 s; 470 s no pior caso) |
| Cache do navegador | **restore-key hit**, 178 MB restaurados nas 3 partes (a chave exata mudou porque o `testes.yml` mudou; o próximo commit sem mexer no workflow dá hit exato); nenhum download do Chromium |
| `apt` / `install-deps` | **não rodaram** (o `ldd` não achou biblioteca faltando; nenhuma linha de `apt`/`Get:` nos logs) |
| Grupo 1 (testes por parte) | 142 s, 149 s e 160 s (jobs de 153, 163 e 176 s); antes 414 s em série |
| Grupo 2 (banco PGlite) | 51 s de testes (job de 58 s); cache do npm restore-key hit, 10 MB |
| Job final `testes` | 2 s |
| Resultado | todos os testes passaram, nenhum ignorado |

**Comparação com a linha de base:** parede de 9 min 25 s (mediana; 8 min 33 s a 12 min 1 s) para 3 min 08 s, ≈ 67 % menos. O ganho vem do paralelismo (testes por máquina) e da instalação sem `apt` (de 55 s para 2 a 3 s e sem ponto de falha externo). Limitação: é **uma** execução controlada, depois de 4 execuções afetadas por oscilação de infraestrutura; a variação entre execuções saudáveis foi de 3 min 08 s a 4 min 12 s. O que ficou sem as 9 fontes (CJK, unifont, freefont) não derrubou nenhum teste.
