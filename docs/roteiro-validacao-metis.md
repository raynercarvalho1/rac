# Roteiro curto de validação (Metis 3.6.0 · versão 2026-11-29.5)

**Aparelho de referência: iPhone 16 Pro Max (440 × 956 pontos, 3x).** A automação valida nessa tela; a conferência no aparelho real continua sendo sua.

Quatro verificações que a automação não consegue fazer: o aparelho real e os serviços reais. Nenhuma exige apagar nem duplicar dados. Marque o que passou e anote (com captura de tela) o que não passou.

**Regra de segurança para todas:** na dúvida, pare antes do botão que grava. Cada passo abaixo diz onde fica esse botão.

## 1. iPhone real (≈ 15 min)
Abra o site instalado na tela de início (PWA), com o Face ID já feito.
1. **Tema:** botão ☾/☀ no cabeçalho alterna claro e escuro sem recarregar; o escolhido continua ao fechar e abrir o app.
2. **Barra inferior e margens seguras:** os 6 atalhos não ficam sob a barra do iPhone (indicador de início); nada cortado nas bordas em retrato e em paisagem.
3. **Menu ☰:** abre a gaveta, rola até o fim (Sistema), fecha tocando fora ou deslizando; a página de trás não rola enquanto a gaveta está aberta.
4. **Botão "+" (captura):** abre a janela, o teclado não cobre o campo nem o botão Guardar; fecha com "Fechar". **Não toque em Guardar** (só olhe).
5. **RAC Hoje, Minha Casa e Central de Compras:** rolar sem rolagem lateral; tocar numa aba, num cartão e num "ver tudo" sem acertar o vizinho (alvos de toque).
6. **Offline:** modo avião, feche e abra o app: a casca abre e as telas mostram o que já estava guardado, sem tela em branco.
7. **A Fernanda** (no aparelho dela): abrir a Central de Compras e confirmar que está **igual ao de sempre** (foto de fundo, verde, menu com Rede, Central de Compras, Central Fiscal, Lista, Olivia, Eddie…). Qualquer diferença: me enviar a captura.

## 2. Radar com consulta real (1 consulta)
- **Onde:** Central de Compras → um produto com compras → "Ofertas na internet" (ou Mercado → Radar). Só o dono vê.
- **Custo:** a descoberta usa o SerpApi (plano gratuito: 250 buscas/mês, 50/hora; só busca bem-sucedida conta; repetir a mesma busca em 1 h vem do cache). Uma consulta consome 1 das 250.
- **Passos:** escolher 1 produto → buscar. Esperado: lista de ofertas com selo (individual, kit, combo…) e a linha "indicativo, preço visto no Google"; nada vira compra.
- **Não fazer:** "Acompanhar"/vincular, a menos que queira de fato (isso grava o vínculo em `radar-vinculos`, sem apagar nada).
- **Falha aceitável:** mensagem de limite ou de provedor fora do ar. Anote o texto.

## 3. Importação de planilha (sem duplicar)
- **Onde:** Central de Compras → Adicionar (nota) → "Importar planilha" → escolher o `controle_mercado.xlsx` (só a aba "Compras" é lida).
- **Por que é segura:** notas que já estão na conta são **puladas**; a tela mostra a prévia e só grava no botão **"Importar N notas"**.
- **Passos:** escolher o arquivo e **ler a prévia antes de qualquer toque**: o N é o número de notas novas.
  - Se N = 0 ou for o número que você espera: pode seguir ou parar. Se importar, repita o arquivo: o segundo N tem de ser 0.
  - Se N for maior que o esperado: **não toque**; me mande a captura.

## 4. Importação de XML (nota fiscal)
- **Onde:** Central Fiscal → "Notas (XML, PDF ou foto)" → escolher o XML → "Ler as notas escolhidas".
- **O que acontece:** o XML é lido **no aparelho** (sem IA, sem custo). O cartão mostra emitente, data, total, itens e a validação (conta fecha, duplicidade).
- **Ponto de parada:** o único botão que grava é **"Estou de acordo"**, e ele **só aparece** se a nota pode ser gravada (não é duplicada, conta fecha). Sem o clique nada é enviado nem lançado no Mercado.
- **Teste sem gravar:** use um XML de uma nota que **já está na conta**: esperado, aviso de duplicidade e **sem** o botão "Estou de acordo". Para um XML novo, pare na conferência e feche sem clicar.

## Como registrar o resultado
Para cada item: ✅ passou, ⚠️ passou com ressalva (descrever) ou ❌ falhou (captura + o que fez). Com isso eu atualizo o RAC Knowledge e abro o lote de correção, se houver.
