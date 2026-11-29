---
titulo: Medir o desempenho do RAC: caminhos A (Mac) e B (vídeo), ficha, cenários S1 a S8 e laboratório simulado
tipo: procedimento
categoria: consolidacao
tags: desempenho, medicao, scripts
estado: ativo
origem: Fase 1 · O1
data: 2026-11-29
---

Protocolo completo em docs/medicao-desempenho.md. Caminho A: Inspetor Web do Safari (Mac, gratuito) com HAR enviado no chat e resumido por scripts/medicao_har_resumo.mjs (só agregados). Caminho B: gravação de tela analisada quadro a quadro com ffmpeg. Cenários S1 a S8 (carga fria, quente, segundo plano, RAC Hoje e módulos, navegação, rolagem, estabilidade, Wi-Fi x móvel x restrita x offline). Laboratório SIMULADO: bash scripts/nuvem_testes.sh --node scripts/medicao_laboratorio.mjs <saida> <wifi|lte|3g|sem-limite> <cpu> <reps> e node scripts/medicao_relatorio.mjs <pasta>; inventário CALCULADO: node scripts/medicao_inventario.mjs. O servidor do laboratório imita o GitHub Pages (gzip, ETag/304) e usa localhost para ligar o service worker (ele só se registra em https ou localhost); o Playwright só relata as requisições do service worker com PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS=1.
