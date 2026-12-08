---
titulo: RAC Mobile: PWA instalada + camada mobile no mesmo código (sem Capacitor por agora)
tipo: decisao
categoria: arquitetura
tags: mobile, iphone, pwa, capacitor
estado: ativo
origem: dono, 08/12/2026
data: 2026-12-08
---

Decisão do dono (D-MOB-1): experiência de app no iPhone pela PWA instalada (ícone na Tela de Início, uso real dos dois), com camada mobile no mesmo código ES5, sem build. Pinça liberada. Barras por papel: dono Hoje · Inbox · + · Compras · Mais; Fernanda Compras · Lista · Família · Memórias · Mais (fecha N-24). Lotes em docs/rac-mobile.md.

## Motivo

Os problemas (zoom, voltar, teclado, navegação) nascem na camada web e um app Capacitor usaria o mesmo WebKit. Capacitor exigiria: CORS das funções (ORIGENS), passkey nativa, push por APNs (sem Service Worker no WebView), JSON dos robôs por URL, um build por publicação com validade de 90 dias e US$ 99/ano. Reabrir só por gatilho: widget, compartilhar da Galeria, segundo plano, bloqueio por Face ID.
