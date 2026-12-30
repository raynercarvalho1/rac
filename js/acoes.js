/* Dia a Dia RAC — Central de Ações do botão + (Captura contextual, 21/12/2026; docs/captura-acoes.md). Base: carrega em toda página, depois de js/rotas.js e antes de js/app.js
   (os módulos carregam sob demanda, então o que cada um sabe fazer precisa estar declarado antes de a tela abrir).
   Este arquivo é só o CATÁLOGO: cada módulo declara as próprias ações num bloco acaoDeclarar(). A escolha do que mostrar é pura (NUCLEO.acEscolher, testada);
   a folha do + (js/app.js, abrirCaptura) só desenha e executa. Nenhuma ação tem lógica própria: todas abrem um fluxo que o módulo já tem.
   Campos de cada ação:
     id       único no catálogo                         rot      o rótulo curto (verbo ou objeto)          desc   uma linha de apoio (opcional)
     ico      categoria do ícone (js/categorias.js)       rota     a página (js/rotas.js) que faz a operação; pausar a página tira a ação; a Fernanda só vê ação de página da casa
     telas    as páginas onde a ação aparece no +          dest     onde ela fica em destaque; "*" = destaque da captura global (Hoje e telas sem ação)
     casa     true = a Fernanda (papel casa) também usa    ordem    a posição (menor primeiro)
     ctx      o tipo de registro aberto que a ação aproveita (o módulo avisa com capContexto(tipo,id,nome)); rotCtx = rótulo com {nome}; soCtx = só aparece com esse registro aberto
     ir       como abre (sempre um fluxo que já existe):
                "form:<tipo>"              formulário rápido da folha (js/app.js: compra, tarefa, lembrete, link, peso, gasto, km)
                "#<endereço>"              página do site que já abre o formulário (ex.: #alimentacao/novo); {alvo} = id do registro aberto
                "pedir:#<endereço>:<ação>" vai à página e pede a ela, uma vez, para abrir o próprio formulário (o módulo lê com capTomar(rota))
                "camera:#<endereço>"       abre a câmera e entrega as fotos à página (capTomar(rota,true) → acao "arquivos")
                "foco:#<endereço>:<css>"   vai à página e põe o foco no formulário que já fica nela (details abre)
                "clique:<css>"             toca no botão do próprio módulo na tela aberta (só ações de registro aberto: o botão já existe ali)
   Ação nova: uma linha no bloco do módulo (e, se for "pedir", o módulo lê o pedido com capTomar). Não precisa mexer na folha nem no núcleo. */
  var RAC_ACOES=[],RAC_ACOES_MODS=[];
  function acaoDeclarar(mod,titulo,lista){RAC_ACOES_MODS.push({mod:mod,titulo:titulo});lista.forEach(function(a){a.mod=mod;RAC_ACOES.push(a)})}

  acaoDeclarar("compras","Compras",[
    {id:"nota-fiscal",rot:"Fotografar nota",desc:"Abre a câmera",ico:"compras",rota:"fiscal",ir:"camera:#fiscal",telas:["mercado","compras"],dest:["mercado","*"],casa:true,ordem:10},
    {id:"nota-arquivo",rot:"Nota em PDF, XML ou foto salva",ico:"compras",rota:"fiscal",ir:"#fiscal",telas:["mercado","compras"],casa:true,ordem:15},
    {id:"pedido-importar",rot:"Importar pedidos online",desc:"PDF, e-mail, CSV ou print",ico:"compras",rota:"compras",ir:"#compras/importar",telas:["mercado","compras","fiscal"],dest:["mercado","compras","fiscal"],casa:true,ordem:20},
    {id:"pedido-manual",rot:"Cadastrar pedido online",desc:"Preencher à mão",ico:"compras",rota:"compras",ir:"#compras/nova",telas:["mercado","compras"],dest:["compras"],casa:true,ordem:30},
    {id:"pedido-anexar",rot:"Anexar documento ao pedido",rotCtx:"Anexar documento · {nome}",desc:"PDF, nota, e-mail ou foto",ico:"documentos",rota:"compras",ctx:"pedido-online",soCtx:true,
      ir:"clique:#compras .ccadd input[type=file]",telas:["compras"],dest:["compras"],casa:true,ordem:5},
    {id:"delivery-novo",rot:"Pedido de delivery",desc:"Restaurante ou app",ico:"compras",rota:"alimentacao",ir:"#alimentacao/novo",telas:["mercado","fiscal","alimentacao"],dest:["alimentacao","fiscal"],casa:true,ordem:40},
    {id:"delivery-editar",rot:"Editar este pedido",rotCtx:"Editar o pedido · {nome}",ico:"compras",rota:"alimentacao",ctx:"delivery",soCtx:true,ir:"#alimentacao/editar/{alvo}",telas:["alimentacao"],dest:["alimentacao"],casa:true,ordem:5},
    {id:"radar-produto",rot:"Produto no Radar",desc:"Acompanhar o preço",ico:"compras",rota:"radar",ir:"#radar/novo",telas:["mercado","radar"],dest:["radar"],casa:true,ordem:50}]);

  acaoDeclarar("lista","Lista e tarefas",[
    {id:"lista-item",rot:"Item na lista",desc:"Lista de compras",ico:"compras",rota:"lista",ir:"form:compra",telas:["lista","mercado","workspace"],dest:["lista","workspace","*"],casa:true,ordem:10},
    {id:"lista-tarefa",rot:"Tarefa da casa",ico:"familia",rota:"lista",ir:"form:tarefa",telas:["lista","workspace"],dest:["lista","workspace"],casa:true,ordem:20}]);

  acaoDeclarar("agenda","Agenda",[
    {id:"lembrete",rot:"Compromisso",desc:"Com hora e alerta",ico:"agenda",rota:"agenda",ir:"form:lembrete",telas:["agenda","workspace","mba","carreira","estudos","vagas"],dest:["agenda","*"],ordem:10},
    {id:"aniversario",rot:"Aniversário",ico:"agenda",rota:"aniversarios",ir:"foco:#aniversarios:#f-nome",telas:["aniversarios"],dest:["aniversarios"],ordem:20}]);

  acaoDeclarar("veiculos","Veículos",[
    {id:"veic-abastecer",rot:"Abastecimento",rotCtx:"Abastecimento · {nome}",desc:"Com foto da bomba ou do cupom",ico:"veiculos",rota:"veiculos",ctx:"veiculo",ir:"pedir:#veiculos/{alvo}:abastecer",telas:["veiculos"],dest:["veiculos","*"],casa:true,ordem:10},
    {id:"veic-km",rot:"Atualizar km",rotCtx:"Atualizar km · {nome}",ico:"veiculos",rota:"veiculos",ctx:"veiculo",ir:"pedir:#veiculos/{alvo}:km",telas:["veiculos"],dest:["veiculos"],casa:true,ordem:20},
    {id:"veic-manutencao",rot:"Manutenção ou revisão",rotCtx:"Manutenção · {nome}",ico:"veiculos",rota:"veiculos",ctx:"veiculo",ir:"pedir:#veiculos/{alvo}:tipo=manutencao",telas:["veiculos"],dest:["veiculos"],casa:true,ordem:30},
    {id:"veic-documento",rot:"Documento ou seguro",rotCtx:"Documento · {nome}",ico:"documentos",rota:"veiculos",ctx:"veiculo",ir:"pedir:#veiculos/{alvo}:tipo=documento",telas:["veiculos"],casa:true,ordem:40},
    {id:"veic-gasto",rot:"Gasto",rotCtx:"Gasto · {nome}",desc:"Peça, lavagem, estacionamento…",ico:"financas",rota:"veiculos",ctx:"veiculo",ir:"form:gasto",telas:["veiculos"],casa:true,ordem:50}]);

  acaoDeclarar("familia","Olivia e Eddie",[
    {id:"fam-peso",rot:"Peso",rotCtx:"Peso · {nome}",ico:"saude",rota:"olivia",ctx:"pessoa",ir:"form:peso",telas:["olivia","eddie"],dest:["olivia","eddie"],casa:true,ordem:10},
    {id:"fam-consulta",rot:"Consulta",rotCtx:"Consulta · {nome}",ico:"saude",rota:"olivia",ctx:"pessoa",soCtx:true,ir:"pedir:#{alvo}:tipo=consulta",telas:["olivia","eddie"],dest:["olivia","eddie"],casa:true,ordem:20},
    {id:"fam-vacina",rot:"Vacina",rotCtx:"Vacina · {nome}",ico:"saude",rota:"olivia",ctx:"pessoa",soCtx:true,ir:"pedir:#{alvo}:tipo=vacina",telas:["olivia","eddie"],casa:true,ordem:30},
    {id:"fam-medicacao",rot:"Medicação",rotCtx:"Medicação · {nome}",desc:"Cada dose dada",ico:"saude",rota:"olivia",ctx:"pessoa",soCtx:true,ir:"pedir:#{alvo}:tipo=medicacao",telas:["olivia"],casa:true,ordem:40},
    {id:"fam-exame",rot:"Exame",rotCtx:"Exame · {nome}",ico:"saude",rota:"olivia",ctx:"pessoa",soCtx:true,ir:"pedir:#{alvo}:tipo=exame",telas:["olivia","eddie"],casa:true,ordem:50},
    {id:"fam-fotos",rot:"Fotos em Memórias",ico:"familia",rota:"memorias",ir:"#memorias/adicionar",telas:["olivia"],casa:true,ordem:60},
    {id:"fam-gasto",rot:"Gasto",rotCtx:"Gasto · {nome}",desc:"Fralda, ração, consulta…",ico:"financas",rota:"olivia",ctx:"pessoa",ir:"form:gasto",telas:["olivia","eddie"],casa:true,ordem:70}]);

  acaoDeclarar("documentos","Documentos e remédios",[
    {id:"doc-novo",rot:"Documento",desc:"Com foto ou PDF e validade",ico:"documentos",rota:"documentos",ir:"pedir:#documentos:novo",telas:["documentos"],dest:["documentos"],casa:true,ordem:10},
    {id:"doc-garantia",rot:"Garantia",ico:"documentos",rota:"documentos",ir:"pedir:#documentos:tipo=garantia",telas:["documentos"],dest:["documentos"],casa:true,ordem:20},
    {id:"doc-contrato",rot:"Contrato",ico:"documentos",rota:"documentos",ir:"pedir:#documentos:tipo=contrato",telas:["documentos"],casa:true,ordem:30},
    {id:"remedio-novo",rot:"Novo remédio",desc:"O que tem em casa e a validade",ico:"saude",rota:"remedios",ir:"pedir:#remedios:novo",telas:["remedios"],dest:["remedios"],casa:true,ordem:40}]);

  acaoDeclarar("memorias","Memórias",[
    {id:"mem-fotos-aqui",rot:"Fotos neste momento",rotCtx:"Fotos em · {nome}",ico:"familia",rota:"memorias",ctx:"momento",soCtx:true,ir:"clique:#memorias [data-acao=fotos-aqui]",telas:["memorias"],dest:["memorias"],casa:true,ordem:5},
    {id:"mem-fotos",rot:"Adicionar fotos e vídeos",ico:"familia",rota:"memorias",ir:"#memorias/adicionar",telas:["memorias"],dest:["memorias"],casa:true,ordem:10},
    {id:"mem-momento",rot:"Novo momento",desc:"Um passeio, uma festa, uma viagem",ico:"familia",rota:"memorias",ir:"#memorias/momento/novo",telas:["memorias"],dest:["memorias"],casa:true,ordem:20}]);

  /* finanças: só o dono (sem casa:true) e só nas páginas de finanças e na captura global dele */
  acaoDeclarar("financas","Finanças",[
    {id:"mfi-lancamento",rot:"Lançamento",desc:"Despesa ou receita",ico:"financas",rota:"minhas-financas",ir:"pedir:#minhas-financas:lancamento",telas:["minhas-financas","financas"],dest:["minhas-financas","*"],ordem:10},
    {id:"mfi-importar",rot:"Importar extrato",desc:"OFX ou CSV, em conta ou cartão manual",ico:"financas",rota:"minhas-financas",ir:"pedir:#minhas-financas:importar",telas:["minhas-financas"],dest:["minhas-financas"],ordem:20},
    {id:"fnc-conta",rot:"Conta a pagar",desc:"Luz, água, escola…",ico:"financas",rota:"financas",ir:"pedir:#financas:conta",telas:["financas"],dest:["financas"],ordem:30},
    {id:"mas-nova",rot:"Assinatura",desc:"Streaming, app, clube…",ico:"assinaturas",rota:"assinaturas",ir:"pedir:#assinaturas:nova",telas:["assinaturas"],dest:["assinaturas"],ordem:40}]);

  acaoDeclarar("inbox","Inbox",[
    {id:"inb-responder",rot:"Responder",rotCtx:"Responder · {nome}",ico:"documentos",rota:"inbox",ctx:"mensagem",soCtx:true,ir:'clique:#inbox .inb-acoes button[aria-label="Responder"]',telas:["inbox"],dest:["inbox"],ordem:5},
    {id:"inb-caixa",rot:"Guardar em Capturas",rotCtx:"Guardar em Capturas · {nome}",desc:"Para decidir o destino depois",ico:"documentos",rota:"inbox",ctx:"mensagem",soCtx:true,ir:'clique:#inbox [data-acao="guardar_caixa"]',telas:["inbox"],dest:["inbox"],ordem:6},
    {id:"inb-nova",rot:"Nova mensagem",ico:"documentos",rota:"inbox",ir:"pedir:#inbox:nova",telas:["inbox"],dest:["inbox","*"],ordem:10}]);

  acaoDeclarar("saude","Saúde",[
    {id:"saude-diario",rot:"Diário do dia",desc:"Humor e uma anotação",ico:"saude",rota:"saude",ir:"foco:#saude:.sh-diario",telas:["saude"],dest:["saude"],ordem:10}]);

  acaoDeclarar("biblioteca","Biblioteca",[
    {id:"bbl-link",rot:"Link",desc:"Guardar na Biblioteca",ico:"documentos",rota:"biblioteca",ir:"pedir:#biblioteca:link",telas:["biblioteca"],dest:["biblioteca"],ordem:10},
    {id:"bbl-nota",rot:"Nota",ico:"documentos",rota:"biblioteca",ir:"pedir:#biblioteca:nota",telas:["biblioteca"],dest:["biblioteca"],ordem:20},
    {id:"bbl-arquivo",rot:"Arquivo",desc:"Até 50 MB",ico:"documentos",rota:"biblioteca",ir:"pedir:#biblioteca:arquivo",telas:["biblioteca"],ordem:30}]);

  acaoDeclarar("carreira","Carreira e estudos",[
    {id:"projeto-novo",rot:"Novo projeto",ico:"carreira",rota:"conexoes",ir:"#conexoes/projeto/novo",telas:["conexoes"],dest:["conexoes"],ordem:10},
    {id:"link-guardar",rot:"Guardar um link",ico:"documentos",rota:"conexoes",ir:"form:link",telas:["conexoes","carreira","mba","estudos","vagas"],dest:["conexoes"],ordem:20},
    {id:"vaga-fora",rot:"Vaga de fora do portal",ico:"carreira",rota:"carreira",ir:"#carreira/editar/novo",telas:["carreira","vagas"],dest:["carreira","vagas"],ordem:30},
    {id:"mba-avaliacao",rot:"Avaliação ou atividade",desc:"Do MBA",ico:"educacao",rota:"mba",ir:"foco:#mba:details.famvals",telas:["mba"],dest:["mba"],ordem:40}]);

  acaoDeclarar("lugares","Mapa e Rede",[
    {id:"mapa-lugar",rot:"Novo lugar",ico:"neutro",rota:"mapa",ir:"pedir:#mapa:lugar",telas:["mapa"],dest:["mapa"],ordem:10},
    {id:"rede-contato",rot:"Adicionar contato",desc:"Contato de RH",ico:"carreira",rota:"rede",ir:"foco:#rede:#rede-view .wform input",telas:["rede"],dest:["rede"],casa:true,ordem:20}]);

  acaoDeclarar("conhecimento","RAC Knowledge",[
    {id:"kc-novo",rot:"Novo registro",ico:"sistema",rota:"conhecimento",ir:"#conhecimento/novo",telas:["conhecimento"],dest:["conhecimento"],ordem:10},
    {id:"kc-erro",rot:"Erro rápido",ico:"sistema",rota:"conhecimento",ir:"#conhecimento/erro-rapido",telas:["conhecimento"],dest:["conhecimento"],ordem:20}]);
