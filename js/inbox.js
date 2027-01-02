/* Dia a Dia RAC — módulo carregado quando a seção abre. RAC Inbox (#inbox), SÓ DO DONO (a Fernanda não vê; Documento 10, seção 6, item 7).
   Desktop: uma superfície com três áreas (lateral com caixas, pastas e categorias; lista agrupada por data com remetente, assunto, prévia e horário; leitura com cabeçalho, corpo e anexos).
   iPhone: a lista ocupa a tela com título grande; a leitura e as caixas abrem em tela própria (voltar no topo, barra de ações embaixo com alvo de toque de 44 px, áreas seguras respeitadas).
   I2: com a conta conectada, a lista é a REAL: o cache de cabeçalhos (inbox_mensagens_ref, migration 053; remetente, assunto, data, flags: sem corpo nem prévia), preenchido pela função "rac-inbox" quando se toca em
   Sincronizar. O TEXTO da mensagem e os ANEXOS são pedidos ao serviço na hora de abrir (ler_mensagem, baixar_anexo), chegam só em memória e não ficam guardados em lugar nenhum; o HTML nunca chega (vem convertido em texto).
   Este módulo só LÊ (inbox_contas, inbox_pastas, inbox_sincronizacao, inbox_mensagens_ref e o estado da credencial) e grava só o cadastro da conta; o cache é escrito pelo servidor. O "exemplo da interface" (js/inbox-demo.js)
   continua à parte: dados FICTÍCIOS, rotulados e nunca misturados com mensagens reais. I3.2: Arquivar, Excluir (Lixeira, com confirmação) e \"Mais\" (lida/não lida, spam, mover para pasta) agem sobre UMA mensagem real por vez, pelo serviço, e a tela só muda depois que o
   servidor confirma (inboxOrganizar). Abrir uma mensagem continua NÃO a marcando como lida no provedor.
   CREDENCIAL: o formulário de conexão pede o login do ID Apple e a senha ESPECÍFICA DE APP, envia UMA vez pelo serviço (js/inbox-servico.js, que a guarda no Vault) e limpa o campo na hora; a senha
   nunca entra no estado da tela (INBX), nunca é guardada no aparelho e nunca volta do servidor. A senha principal da conta Apple não é pedida nem aceita. O formulário só aparece com o serviço publicado (INBS.publicado).
   Regras no núcleo (NUCLEO.inb*), componentes do kit (js/kit.js). */
  var INBX={contato:null,buscaProv:null,pdf:null,verTexto:{},contas:[],pastas:[],cred:{},erro:null,carregando:false,conta:"todas",pasta:null,filtro:"todas",painel:"lista",msg:null,demo:false,form:false,erros:{},valores:{provedor:"icloud",apelido:"",endereco:""},aviso:null,
    credForm:null,credErros:{},credOcupado:false,msgs:[],sincs:{},sinc:null,leit:null,baixando:null,testando:null,opcoes:null,salvandoPref:false,compor:null,testandoSmtp:null,acao:null,menuMais:null,menuPasta:false,semMover:{},semSinal:{},gerenciar:false,
    sel:{},selModo:false,lote:null,moverLote:false,busca:"",autoEm:0,autoRodando:false,atualizadoEm:null,uni:"entrada",desfazer:null,vista:null,ctBusca:"",ctFiltro:"todos",ctAberto:null,mdForm:null,mdBusca:"",ia:{},iaVer:null,iaRev:null,iaTom:"cordial",iaInstrucao:"",iaGuardou:{},regras:null,rgForm:null,rgRodando:null,rgSalvando:false,rgAviso:null,pn:null};   /* Lote 1 (substituir o Spark): seleção múltipla, ações em lote, busca e atualização automática */
  var INBX_FUTURO="Disponível nas próximas etapas";
  /* ícones (traço de 1.8, herdam a cor do texto) */
  var INBX_ICO={somar:'<path d="M12 5v14M5 12h14"/>',regra:'<path d="M3 5h18l-7 8.5V20l-4-2v-4.5z"/>',subir:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',descer:'<path d="M12 5v14"/><path d="M18 13l-6 6-6-6"/>',pausa:'<path d="M9 5v14M15 5v14"/>',seguir:'<path d="M8 5l11 7-11 7z"/>',importante:'<path d="M4 6h11l5 6-5 6H4l5-6z"/>',baixar:'<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>',pdf:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 14h8M8 17h5"/>',pessoa:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',etiqueta:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',fechar:'<path d="M6 6l12 12M18 6L6 18"/>',estrela:'<path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',caixa:'<path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13"/><path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5a3 3 0 0 1-6 0z"/>',
    entrada:'<path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13"/><path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5a3 3 0 0 1-6 0z"/>',
    rascunhos:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',enviados:'<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    arquivo:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',spam:'<path d="M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>',
    lixo:'<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',outra:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    marcado:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',tag:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.3"/>',clip:'<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.2 17.2a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/>',
    responder:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/>',todos:'<path d="M7 14L2 9l5-5"/><path d="M12 14L7 9l5-5"/><path d="M7 9h8a6 6 0 0 1 6 6v3"/>',encaminhar:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0-6 6v3"/>',
    mais:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',voltar:'<path d="M15 5l-7 7 7 7"/>',buscar:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    nova:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',cadeado:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',atualizar:'<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
    lida:'<path d="M3 9l9 6 9-6"/><path d="M3 9l9-6 9 6v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',naolida:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',mover:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5L12 11l2.5 2.5"/>',
    elo:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',pulso:'<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',nuvem:'<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.6 4.7 4.7 0 0 1 17.5 18z"/>',
    engrenagem:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'};
  function inboxIco(nome,cls){var s=h("span",{class:"inb-ico"+(cls?" "+cls:""),"aria-hidden":"true"});s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(INBX_ICO[nome]||INBX_ICO.outra)+'</svg>';return s}
  function inboxLer(){
    INBX.carregando=true;INBX.erro=null;
    var cred=Promise.resolve(SB.from("inbox_credenciais").select("conta_id,estado")).then(sbOk).then(function(l){var m={};(l||[]).forEach(function(x){m[x.conta_id]=x.estado});return m},function(){return {}});   /* sem a 052 aplicada: sem credencial, sem erro */
    /* o cache de cabeçalhos (053) e o estado da sincronização: sem a 053 aplicada a lista fica vazia, sem erro */
    var msgs=Promise.resolve(SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,uid,uidvalidity,recebida_em,assunto,remetente_nome,remetente_endereco,destinatarios,lida,sinalizada,respondida,tamanho,anexo_provavel,message_id,marcadores,importante").order("recebida_em",{ascending:false}).limit(1000)).then(sbOk).then(function(l){return l||[]},function(){return []});
    var sincs=Promise.resolve(SB.from("inbox_sincronizacao").select("*")).then(sbOk).then(function(l){var m={};(l||[]).forEach(function(x){m[x.pasta_id]=x});return m},function(){return {}});
    return Promise.all([SB.from("inbox_contas").select("*").order("criado_em"),SB.from("inbox_pastas").select("*").order("nome_externo"),cred,msgs,sincs,inboxRegrasLer()]).then(function(r){
      INBX.contas=sbOk(r[0])||[];INBX.pastas=sbOk(r[1])||[];INBX.cred=r[2]||{};INBX.msgs=r[3]||[];INBX.sincs=r[4]||{};INBX.carregando=false;inboxMarca();if(typeof inboxBarraMostrar==="function")inboxBarraMostrar(NUCLEO.inbContadorBarra(INBX.pastas))}).then(null,function(e){INBX.carregando=false;INBX.erro=e;INBX.contas=[];INBX.pastas=[];INBX.cred={};INBX.msgs=[];INBX.sincs={}})}
  function inboxSelo(estado){var e=NUCLEO.inbEstado(estado);return h("span",{class:"inb-estado inb-estado--"+e.tipo,title:e.rotulo},h("i",{"aria-hidden":"true"}),e.rotulo)}
  /* a pasta mostrada: a escolhida na lateral ou, numa conta, a caixa de entrada */
  function inboxPastaAtual(){
    var cont=inboxContaAtual();if(!cont)return null;
    var ps=INBX.pastas.filter(function(p){return p.conta_id===cont.id}),sel=INBX.pasta?ps.filter(function(p){return p.id===INBX.pasta})[0]:null;
    return sel||ps.filter(function(p){return p.uso==="entrada"})[0]||null}
  /* a lista: o exemplo (rotulado) ou as mensagens REAIS do cache; os dois nunca se misturam */
  function inboxMensagens(){
    if(INBX.demo)return window.INBOX_DEMO?NUCLEO.inbBuscar(NUCLEO.inbFiltrar(window.INBOX_DEMO,INBX.filtro),INBX.busca):[];
    var ids={},cont=inboxContaAtual(),alvo=cont?inboxPastaAtual():null,linhas=[];
    /* Evolução Lote 2: a busca olha TODAS as pastas da conta (na caixa unificada, de todas as contas) e o histórico de um contato, todas as contas; Lixeira e Spam ficam de fora */
    if(INBX.contato||INBX.busca)ids=NUCLEO.inbPastasDaBusca(INBX.pastas,INBX.contato?null:(cont?cont.id:null));
    else if(cont){if(!alvo)return [];ids[alvo.id]=1}else INBX.pastas.forEach(function(p){if(p.uso===(INBX.uni||"entrada"))ids[p.id]=1});
    INBX.msgs.forEach(function(r){if(r.pasta_id&&ids[r.pasta_id]){var l=NUCLEO.inbLinhaMensagem(r);if(l)linhas.push(l)}});
    linhas=inboxMarcadorFiltrar(NUCLEO.inbCatFiltrar(NUCLEO.inbFiltrar(linhas,INBX.filtro),inboxCats(),INBX.categoria));   /* Evolução Lote 4: marcador do provedor */
    if(INBX.contato){ return NUCLEO.inbHistoricoContato(linhas,INBX.contato.endereco); }
    var B=INBX.buscaProv,I=inboxBuscaInterp(),r=NUCLEO.inbBuscarComProvedor(linhas,I?I.termo:INBX.busca,B&&B.termo===inboxBuscaTermoProv()&&B.escopo===inboxBuscaEscopo()?B.ids:[]);
    return I&&Object.keys(I.filtros).length?NUCLEO.inbBuscaAplicar(r,I.filtros,inboxPrioCtx()):r}   /* Evolução Lote 5: filtros da busca em linguagem natural */
  /* ---- Lote 11: categorias, guardadas na conta do dono (PESSOAL.inboxCategorias); as do Gmail e do Outlook não são lidas nem alteradas ---- */
  function inboxCats(){return typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL.inboxCategorias:undefined}
  function inboxCatsGravar(n){if(typeof pessoalGravar==="function")pessoalGravar("inboxCategorias",n);else if(typeof PESSOAL!=="undefined"&&PESSOAL)PESSOAL.inboxCategorias=n}
  function inboxCatChip(d){return h("span",{class:"inb-cat inb-cat--"+d.cor,text:d.nome})}
  function inboxCatMarcar(ms,catId,ligar){var n=NUCLEO.inbCatMarcar(inboxCats(),ms.map(NUCLEO.inbCatChave),catId,ligar);inboxCatsGravar(n);inboxDesenhar()}
  function inboxIrCategoria(id){INBX.categoria=INBX.categoria===id?null:id;INBX.gerenciar=false;INBX.painel="lista";inboxDesenhar()}
  /* a lista de categorias com marcação (leitura e seleção): cada toque liga ou desliga; na seleção, liga em todas se alguma não tem, senão tira de todas */
  function inboxCatOpcoes(ms,rotulo){
    var box=h("div",{class:"inb-menu-pastas inb-cat-opcoes",role:"group","aria-label":rotulo}),cats=inboxCats();
    NUCLEO.inbCatDefs(cats).forEach(function(d){var todas=ms.length&&ms.every(function(m){return NUCLEO.inbCatDaMensagem(cats,m).some(function(x){return x.id===d.id})});
      var b=h("button",{type:"button",class:"inb-menu-item inb-cat-item",role:"menuitemcheckbox","aria-checked":todas?"true":"false"},h("span",{class:"inb-cat-marca","aria-hidden":"true",text:todas?"✓":""}),inboxCatChip(d));
      b.onclick=function(){inboxCatMarcar(ms,d.id,!todas)};box.appendChild(b)});
    return box}
  function inboxLinhaPorId(id){var r=INBX.msgs.filter(function(x){return x.id===id})[0];return r?NUCLEO.inbLinhaMensagem(r):null}
  /* abrir uma mensagem real: o texto vem do serviço na hora (sob demanda); se a pessoa abrir outra enquanto esta carrega, a resposta antiga é ignorada */
  function inboxAbrirMsg(id){
    if(INBX.compor&&!inboxDescartarCompor()){INBX.painel="leitura";inboxDesenhar();return}   /* envio em curso ou rascunho que a pessoa quis manter */
    INBX.form=false;INBX.msg=id;INBX.painel="leitura";INBX.leit=null;INBX.menuMais=null;INBX.menuPasta=false;
    var m=INBX.demo?null:inboxLinhaPorId(id);
    if(m)INBX.leit={id:id,estado:"carregando"};
    inboxDesenhar();if(m)inboxLerMensagem(m)}
  function inboxLerMensagem(m){
    return inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){
      if(!INBX.leit||INBX.leit.id!==m.id)return;
      INBX.leit=r.ok?{id:m.id,estado:"ok",dados:r}:{id:m.id,estado:"erro",erro:r.erro};inboxDesenhar()})}
  function inboxIr(conta,pasta,uni){if(INBX.lote)return;INBX.vista=null;INBX.marcador=null;INBX.uni=uni||"entrada";inboxSelLimpar();INBX.busca="";INBX.contato=null;INBX.buscaProv=null;INB_BR_T++;INBX.gerenciar=false;INBX.menuMais=null;INBX.menuPasta=false;INBX.form=false;INBX.conta=conta||"todas";INBX.pasta=pasta||null;INBX.msg=null;INBX.leit=null;INBX.opcoes=null;INBX.painel="lista";INBX.credForm=null;INBX.credErros={};inboxDesenhar()}
  function inboxContaAtual(){return INBX.contas.filter(function(c){return c.id===INBX.conta})[0]||null}
  /* sincronizar: as contas conectadas (a atual, ou todas na caixa unificada); cada uma lista as pastas se ainda não tem e sincroniza a pasta mostrada (ou a de entrada) */
  function inboxContasSincronizaveis(todas){var cont=todas?null:inboxContaAtual(),l=cont?[cont]:INBX.contas;return l.filter(function(c){var pv=NUCLEO.inbProvedor(c.provedor);return INBX.cred[c.id]==="ativa"&&!!(pv&&pv.leitura)})}
  /* selo do ícone do app com o total de não lidas da caixa de entrada (onde o navegador suporta; o servidor também o atualiza a cada aviso) */
  function inboxMarca(){try{var n=0;INBX.pastas.forEach(function(p){if(p.uso==="entrada"&&p.nao_lidas>0)n+=p.nao_lidas});var f=n>0?navigator.setAppBadge:navigator.clearAppBadge;if(f)Promise.resolve(f.call(navigator,n)).catch(function(){})}catch(e){}}
  /* preferências por conta (migration 054): sincronizar sozinho a cada 10 min e avisar por notificação; o dono edita só as dele (RLS) */
  function inboxPreferencia(c,campo,valor){
    if(INBX.salvandoPref)return;INBX.salvandoPref=true;var corpo={};corpo[campo]=valor;
    Promise.resolve(SB.from("inbox_contas").update(corpo).eq("id",c.id)).then(sbOk).then(function(){return inboxLer()}).then(function(){INBX.salvandoPref=false;inboxDesenhar()},function(){INBX.salvandoPref=false;INBX.aviso={tipo:"erro",t:"Não consegui salvar a preferência. Confira se a migration 054 foi aplicada."};inboxDesenhar()})}
  function inboxOpcao(c,campo,rotulo){var id="inb-pref-"+campo+"-"+c.id,inp=h("input",{type:"checkbox",id:id});inp.checked=c[campo]!==false;inp.onchange=function(){inboxPreferencia(c,campo,inp.checked)};return h("label",{class:"inb-opcao","for":id},inp,h("span",{text:rotulo}))}
  function inboxSincronizarConta(c){
    var tinha=INBX.pastas.some(function(p){return p.conta_id===c.id}),prep=tinha?Promise.resolve({ok:true}):inboxChamar("listar_pastas",{conta_id:c.id});
    return prep.then(function(r){
      if(!r.ok)return r;
      return (tinha?Promise.resolve():inboxLer()).then(function(){
        var ps=INBX.pastas.filter(function(p){return p.conta_id===c.id}),sel=(INBX.conta===c.id&&INBX.pasta?ps.filter(function(p){return p.id===INBX.pasta})[0]:null)||(INBX.conta==="todas"&&INBX.uni&&INBX.uni!=="entrada"?ps.filter(function(p){return p.uso===INBX.uni})[0]:null)||ps.filter(function(p){return p.uso==="entrada"})[0]||ps[0];
        if(!sel)return {ok:false,erro:"pasta_inexistente"};
        return inboxChamar("sincronizar_pasta",{conta_id:c.id,pasta_id:sel.id}).then(function(s){return s.ok?{ok:true,frase:NUCLEO.inbFraseSincronizacao(s)}:s})})})}
  function inboxSincronizar(){inboxSincronizarAlvo(null)}
  function inboxSincronizarTudo(){inboxSincronizarAlvo(null,true)}   /* Gerenciar contas → Sincronizar tudo: todas as contas que leem, sem depender da conta aberta */   /* o botão do cabeçalho: a conta aberta ou todas as conectadas (comportamento de sempre) */
  function inboxSincronizarAlvo(uma,todas){
    if(INBX.sinc||!INBS.publicado||INBX.demo)return;
    var alvo=uma?inboxContasSincronizaveis(true).filter(function(c){return c.id===uma.id}):inboxContasSincronizaveis(!!todas),erro=null,frases=[];
    if(!alvo.length){INBX.aviso={tipo:"erro",t:"Conecte a conta com a senha específica de app para poder sincronizar."};inboxDesenhar();return}
    INBX.sinc=true;INBX.aviso=null;inboxDesenhar();
    alvo.reduce(function(p,c){return p.then(function(){
      if(erro)return null;
      var pre=alvo.length>1?c.apelido+": ":"";
      return inboxSincronizarConta(c).then(function(r){if(r.ok)frases.push(pre+r.frase);else erro=pre+NUCLEO.inbErroTexto(r.erro)})})},Promise.resolve())
    .then(function(){return inboxLer()}).then(function(){INBX.sinc=null;INBX.aviso=erro?{tipo:"erro",t:erro}:{tipo:"ok",t:frases.join(" ")};inboxDesenhar()})}
  /* baixar UM anexo: chega em memória, vira arquivo no aparelho e não fica guardado no RAC; tipo perigoso vira binário genérico e o nome é saneado (NUCLEO.inbRespostaAnexo) */
  function inboxBaixarAnexo(m,a){
    if(INBX.baixando)return;
    INBX.baixando=m.id+"|"+a.parte;INBX.aviso=null;inboxDesenhar();
    inboxChamar("baixar_anexo",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid,parte:a.parte}).then(function(r){
      INBX.baixando=null;
      if(!r.ok){INBX.aviso={tipo:"erro",t:NUCLEO.inbErroTexto(r.erro)};inboxDesenhar();return}
      try{
        var bin=atob(r.base64),bytes=new Uint8Array(bin.length),i;for(i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
        var url=URL.createObjectURL(new Blob([bytes],{type:r.tipo})),link=document.createElement("a");
        link.href=url;link.download=r.nome;link.rel="noopener";document.body.appendChild(link);link.click();document.body.removeChild(link);
        setTimeout(function(){URL.revokeObjectURL(url)},60000);
        INBX.aviso={tipo:"ok",t:"Anexo pronto: "+r.nome+". Ele não fica guardado no RAC."}}
      catch(e){INBX.aviso={tipo:"erro",t:"Não consegui preparar o anexo."}}
      inboxDesenhar()})}
  /* testar a conexão em duas provas, sem ler nem alterar nada: (1) o canal seguro com o servidor (sem credencial, sem Apple); (2) o login no iCloud. O aviso diz qual prova falhou e mostra as versões no ar. */
  function inboxTestarConexao(c){
    if(INBX.testando||!INBS.publicado)return;
    INBX.testando=c.id;INBX.aviso=null;inboxDesenhar();
    if(NUCLEO.inbProvedor(c.provedor).oauth){   /* Gmail: não há Worker no caminho; testa só o acesso à conta (renova o token e consulta o perfil; nada é lido nem alterado) */
      inboxChamar("testar_conta",{conta_id:c.id}).then(function(b){INBX.testando=null;
        INBX.aviso=b.ok?{tipo:"ok",t:"Conexão ok. O acesso ao Google está funcionando. Nada foi lido nem alterado."}:{tipo:"erro",t:"O acesso ao Google falhou: "+NUCLEO.inbErroTexto(b.erro)};return inboxLer().then(inboxDesenhar)}).then(null,function(){INBX.testando=null;INBX.aviso={tipo:"erro",t:NUCLEO.inbErroTexto("rede")};inboxDesenhar()});return}
    inboxChamar("testar_canal",{}).then(function(a){
      if(!a.ok){INBX.testando=null;INBX.aviso={tipo:"erro",t:"1 de 2 · O canal seguro com o servidor falhou: "+NUCLEO.inbErroTexto(a.erro)};inboxDesenhar();return null}
      var v="função "+a.funcao+", Worker "+a.worker;
      return inboxChamar("testar_conta",{conta_id:c.id}).then(function(b){
        INBX.testando=null;
        INBX.aviso=b.ok?{tipo:"ok",t:"Conexão ok. 1 de 2 · canal seguro com o servidor ("+v+"). 2 de 2 · login no iCloud. Nada foi lido nem alterado."}:{tipo:"erro",t:"1 de 2 · canal seguro ok ("+v+"). 2 de 2 · o login no iCloud falhou: "+NUCLEO.inbErroTexto(b.erro)};
        return inboxLer().then(inboxDesenhar)})}).then(null,function(){INBX.testando=null;INBX.aviso={tipo:"erro",t:NUCLEO.inbErroTexto("rede")};inboxDesenhar()})}
  function inboxTamanho(n){return n>=1048576?(n/1048576).toFixed(1).replace(".",",")+" MB":n>=1024?Math.round(n/1024)+" KB":n+" B"}
  function inboxExt(a){var m=/\.([A-Za-z0-9]{1,4})$/.exec(a.nome||"");return m?m[1].toUpperCase():"ARQ"}
  function inboxBtnIco(nome,rotulo,classe){return h("button",{type:"button",class:"inb-btn-ico"+(classe?" "+classe:""),"aria-disabled":"true","aria-label":rotulo,title:rotulo+" · "+INBX_FUTURO},inboxIco(nome),h("span",{class:"inb-btn-rot",text:rotulo}))}
  /* ação já implementada (I3): ativa com `fn`; sem `fn` (mensagem ainda carregando, exemplo, conta sem credencial) fica desligada e diz por quê */
  function inboxBtnAcao(nome,rotulo,fn){var b=h("button",{type:"button",class:"inb-btn-ico","aria-label":rotulo,title:fn?rotulo:rotulo+" · disponível com a mensagem carregada, numa conta conectada"},inboxIco(nome),h("span",{class:"inb-btn-rot",text:rotulo}));
    if(fn)b.onclick=fn;else b.setAttribute("aria-disabled","true");return b}
  /* ---- I3.2: gerenciar UMA mensagem real (lida/não lida, arquivar, excluir=Lixeira, spam, mover). A tela só muda DEPOIS da confirmação do servidor: a lista e as contagens vêm do cache que a função atualizou
     (relido do banco); se falhar, nada na tela muda e a frase diz o que aconteceu. Um toque por vez (INBX.acao); excluir pede confirmação; o exemplo e contas sem conexão nunca executam. ---- */
  function inboxOrganizar(m,acao,destino,opc){opc=opc||{};
    if(INBX.acao||INBX.lote||INBX.demo||!INBS.publicado||!m||INBX.cred[m.conta_id]!=="ativa")return;
    if(!NUCLEO.inbProvedorEscreve((INBX.contas.filter(function(c){return c.id===m.conta_id})[0]||{}).provedor))return;
    if(acao==="excluir"&&!opc.semConfirmar&&!window.confirm("Mover esta mensagem para a Lixeira? Ela sai desta pasta. O RAC não faz exclusão definitiva."))return;
    var ped={conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid,acao:acao};if(acao==="mover"){if(!destino)return;ped.destino_pasta_id=destino.id}
    INBX.acao={id:m.id,acao:acao};INBX.aviso=null;INBX.menuMais=null;INBX.menuPasta=false;inboxDesenhar();
    return inboxChamar("organizar_mensagem",ped).then(function(r){
      INBX.acao=null;
      if(!r.ok){   /* falha ou resultado incerto: o estado anterior fica como estava; o iCloud sem MOVE é lembrado nesta sessão para não oferecer o que não funciona */
        var sinal=acao==="sinalizar"||acao==="remover_sinal",cod=sinal&&r.erro==="acao_indisponivel"?"sinal_indisponivel":r.erro;   /* iCloud com o serviço anterior à estrela: só a estrela fica indisponível, mover segue */
        if(r.erro==="acao_indisponivel"){if(sinal)INBX.semSinal[m.conta_id]=true;else INBX.semMover[m.conta_id]=true}
        INBX.aviso={tipo:r.erro==="acao_incerta"||r.erro==="confirmacao_ausente"?"aviso":"erro",t:NUCLEO.inbErroTexto(cod)};inboxDesenhar();return}
      if(opc.desfazer&&!opc.eDesfazer&&NUCLEO.inbDesfazerPlano(acao)){INBX.aviso=null;inboxDesfazerOferecer(m,acao,r)}   /* Lote 1: 5 s para desfazer */
      else INBX.aviso={tipo:"ok",t:opc.eDesfazer?"Desfeito.":NUCLEO.inbFraseOrganizacao(r,destino?(destino.nome_exibicao||destino.nome_externo):null)};
      return inboxLer().then(function(){
        if(!inboxAcaoFica(acao)&&INBX.msg===m.id){INBX.msg=null;INBX.leit=null;INBX.painel="lista"}   /* a mensagem saiu desta pasta */
        inboxDesenhar()})})}
  /* lida, não lida e estrela mudam só um estado: a mensagem continua na pasta (e aberta) */
  function inboxAcaoFica(acao){return acao==="marcar_lida"||acao==="marcar_nao_lida"||acao==="sinalizar"||acao==="remover_sinal"}
  /* botão de ação do gerenciamento: `est` = {ok,motivo} (NUCLEO.inbAcoesDisponiveis) ou nulo (exemplo, conta sem conexão); desligado explica por quê (também no toque, onde "title" não aparece) */
  function inboxBtnOrg(nome,rotulo,est,fn){
    var ocupado=!!INBX.acao,exec=INBX.acao&&INBX.acao.acao,b=h("button",{type:"button",class:"inb-btn-ico","aria-label":rotulo,title:est&&est.ok?rotulo:rotulo+" · "+(est&&est.motivo?est.motivo:"disponível com a mensagem carregada, numa conta conectada")},inboxIco(nome),h("span",{class:"inb-btn-rot",text:rotulo}));
    if(!est){b.setAttribute("aria-disabled","true");return b}
    if(!est.ok){b.setAttribute("aria-disabled","true");b.onclick=function(){INBX.aviso={tipo:"aviso",t:rotulo+": "+est.motivo};inboxDesenhar()};return b}
    if(ocupado){b.setAttribute("aria-disabled","true");b.setAttribute("disabled","disabled");if(exec&&exec===b.getAttribute("data-acao"))b.setAttribute("aria-busy","true");return b}
    b.onclick=fn;return b}
  /* "Mais": lida/não lida, spam / não é spam e mover para pasta (só pastas selecionáveis desta conta); no celular vira uma folha acima da barra de ações */
  function inboxMenuMais(m,org){
    var ocupado=!!INBX.acao,box=h("div",{class:"inb-menu",role:"menu","aria-label":"Mais ações da mensagem"}),pastaAtual=INBX.pastas.filter(function(p){return p.id===m.pasta_id})[0],noSpam=pastaAtual&&pastaAtual.uso==="spam";
    var item=function(acao,rotulo,ico,fn){var e=org[acao],b=h("button",{type:"button",class:"inb-menu-item",role:"menuitem"},inboxIco(ico),h("span",{class:"inb-menu-txt"},h("b",{text:rotulo}),e.ok?null:h("span",{text:e.motivo})));
      if(!e.ok||ocupado){b.setAttribute("aria-disabled","true");if(ocupado)b.setAttribute("disabled","disabled");if(!e.ok)b.onclick=function(){INBX.aviso={tipo:"aviso",t:rotulo+": "+e.motivo};INBX.menuMais=null;inboxDesenhar()}}else b.onclick=fn;
      return b};
    box.appendChild(m.lida?item("marcar_nao_lida","Marcar como não lida","naolida",function(){inboxOrganizar(m,"marcar_nao_lida")}):item("marcar_lida","Marcar como lida","lida",function(){inboxOrganizar(m,"marcar_lida")}));
    box.appendChild(noSpam?item("nao_spam","Não é spam","entrada",function(){inboxOrganizar(m,"nao_spam")}):item("spam","Mover para spam","spam",function(){inboxOrganizar(m,"spam")}));
    var pasta=item("mover","Mover para pasta…","mover",function(){INBX.menuPasta=!INBX.menuPasta;inboxDesenhar()});pasta.setAttribute("aria-expanded",INBX.menuPasta?"true":"false");box.appendChild(pasta);
    if(INBX.menuPasta&&org.mover.ok){var lista=h("div",{class:"inb-menu-pastas",role:"group","aria-label":"Pastas desta conta"});
      NUCLEO.inbDestinosMover(INBX.pastas,m.conta_id,m.pasta_id).forEach(function(p){var b=h("button",{type:"button",class:"inb-menu-item inb-menu-pasta",role:"menuitem"},inboxIco(p.uso),h("span",{class:"inb-menu-txt"},h("b",{text:p.nome_exibicao||p.nome_externo})));
        if(ocupado){b.setAttribute("aria-disabled","true");b.setAttribute("disabled","disabled")}else b.onclick=function(){inboxOrganizar(m,"mover",p)};lista.appendChild(b)});
      if(!ocupado)lista.appendChild(inboxPastaNova(m.conta_id,"menu",function(p){inboxOrganizar(m,"mover",p)}));box.appendChild(lista)}
    if(!INBX.demo){var rg=h("button",{type:"button",class:"inb-menu-item",role:"menuitem","data-acao":"regra"},inboxIco("regra"),h("span",{class:"inb-menu-txt"},h("b",{text:"Criar regra"}),h("span",{text:"Para os próximos e-mails de "+m.remetente})));rg.onclick=function(){inboxRegraDeMensagens([m])};box.appendChild(rg)}   /* 123 */
    if(!INBX.demo){var ct=h("button",{type:"button",class:"inb-menu-item",role:"menuitem","aria-expanded":INBX.menuCat?"true":"false"},inboxIco("etiqueta"),h("span",{class:"inb-menu-txt"},h("b",{text:"Categorias…"}),h("span",{text:"Só no RAC"})));
      ct.onclick=function(){INBX.menuCat=!INBX.menuCat;INBX.menuPasta=false;inboxDesenhar()};box.appendChild(ct);
      if(INBX.menuCat)box.appendChild(inboxCatOpcoes([m],"Categorias desta mensagem"))}
    if(!INBX.demo){   /* Evolução Lote 2: PDF da mensagem e da conversa */
      var pm=h("button",{type:"button",class:"inb-menu-item",role:"menuitem","data-acao":"pdf"},inboxIco("pdf"),h("span",{class:"inb-menu-txt"},h("b",{text:"Salvar PDF"}),h("span",{text:"Esta mensagem"})));pm.onclick=function(){INBX.menuMais=null;inboxPdfIniciar([m],m.assunto)};box.appendChild(pm);
      var conv=NUCLEO.inbConversa(inboxLinhasTodas(),m);
      var pc=h("button",{type:"button",class:"inb-menu-item",role:"menuitem","data-acao":"pdf_conversa"},inboxIco("pdf"),h("span",{class:"inb-menu-txt"},h("b",{text:"PDF da conversa"}),h("span",{text:NUCLEO.inbPlural(conv.length,"mensagem","mensagens")+" com este assunto"})));pc.onclick=function(){INBX.menuMais=null;inboxPdfIniciar(conv,"Conversa: "+m.assunto)};box.appendChild(pc);
      var capE=NUCLEO.inbCapacidades(inboxProvedor(m.conta_id)),pe=h("button",{type:"button",class:"inb-menu-item",role:"menuitem","data-acao":"eml"},inboxIco("baixar"),h("span",{class:"inb-menu-txt"},h("b",{text:"Baixar original (.eml)"}),h("span",{text:capE.eml?"A mensagem completa, como chegou":"Ainda não disponível nesta conta"})));   /* Evolução Lote 4 */
      if(!capE.eml){pe.setAttribute("aria-disabled","true");pe.onclick=function(){INBX.menuMais=null;INBX.aviso={tipo:"aviso",t:"O original (.eml) ainda não está disponível para contas do iCloud: depende de uma atualização do serviço de conexão. Gmail e Outlook já entregam."};inboxDesenhar()}}
      else pe.onclick=function(){inboxBaixarEml(m)};box.appendChild(pe)}
    if(ocupado)box.appendChild(h("p",{class:"inb-nota",role:"status",text:"Aguardando a confirmação do iCloud…"}));
    return box}
  /* ---- lateral: nova mensagem (desligada), caixas com contas e pastas, categorias ---- */
  /* ---- menu lateral (protótipo aprovado): Caixa unificada; "Contas" com todas as contas compactas (avatar, nome, endereço, não lidas, estado); "Pastas (conta)" SÓ da conta selecionada, logo uma conta por vez
     (a árvore de pastas de duas contas nunca coexiste: não há estado por conta, só INBX.conta); no rodapé, Gerenciar contas separado da lista ---- */
  function inboxAbrirGerenciar(){INBX.vista=null;INBX.gerenciar=true;INBX.menuMais=null;INBX.menuPasta=false;INBX.form=false;INBX.painel="lista";INBX.msg=null;INBX.leit=null;inboxDesenhar()}
  function inboxBadge(n){return n>0?h("span",{class:"inb-badge",title:"Não lidas",text:String(n)}):null}
  function inboxLateral(){
    var u=NUCLEO.inbUnificada(INBX.contas,INBX.pastas),arv=NUCLEO.inbArvore(INBX.contas,INBX.pastas),box=h("aside",{class:"inb-lateral","aria-label":"Caixas de e-mail"});
    var fechar=h("button",{type:"button",class:"inb-voltar",text:"Mensagens"});fechar.onclick=function(){INBX.painel="lista";inboxDesenhar()};box.appendChild(fechar);
    var nova=h("button",{type:"button",class:"inb-novo",title:inboxPodeEnviar()?"Escrever uma nova mensagem":"Conecte uma conta para escrever"},inboxIco("nova"),"Nova mensagem");nova.onclick=function(){inboxCompor("novo")};if(!inboxPodeEnviar())nova.setAttribute("aria-disabled","true");box.appendChild(nova);
    NUCLEO.INB_UNIFICADAS.forEach(function(x){var at=INBX.conta==="todas"&&!INBX.gerenciar&&(INBX.uni||"entrada")===x[0],un=h("button",{type:"button",class:"inb-item "+(x[0]==="entrada"?"inb-unificada":"inb-unificada-"+x[0])+(at?" inb-item--ativo":""),"aria-current":at?"true":null},inboxIco(x[0]==="arquivo"?"arquivo":"caixa"),h("span",{class:"inb-item-nome",text:x[1]}),x[0]==="entrada"?inboxBadge(u.naoLidas||0):null);
      un.onclick=function(){inboxIrUnificada(x[0])};box.appendChild(un)});   /* Lote 1 (19/12/2026): Arquivadas de todas as contas */
    if(u.parcial)box.appendChild(h("p",{class:"inb-nota",text:"Contagem parcial: há conta sem conexão."}));
    box.appendChild(h("p",{class:"inb-subtit",text:"Contas"}));
    var lista=h("div",{class:"inb-contas",role:"list","aria-label":"Contas"});
    arv.forEach(function(g){
      var c=g.conta,sel=INBX.conta===c.id&&!INBX.gerenciar,ent=g.pastas.filter(function(p){return p.uso==="entrada"})[0],
        t=h("button",{type:"button",role:"listitem",class:"inb-conta"+(sel?" inb-item--ativo inb-conta--sel":""),"aria-current":sel?"true":null,"data-conta":c.id},h("span",{class:"inb-avatar inb-avatar--p inb-avatar--c"+inboxCorDe(c.id),"aria-hidden":"true",text:NUCLEO.inbIniciais(c.apelido)}),
          h("span",{class:"inb-conta-txt"},h("b",{text:c.apelido}),h("span",{text:c.endereco})),inboxBadge(ent&&ent.nao_lidas>0?ent.nao_lidas:0),
          h("span",{class:"inb-ponto inb-ponto--"+g.estado.tipo,title:g.estado.rotulo,"aria-label":g.estado.rotulo}));
      t.onclick=function(){inboxIr(c.id)};lista.appendChild(t)});
    box.appendChild(lista);
    var add=h("button",{type:"button",class:"inb-link inb-add","aria-expanded":INBX.form?"true":"false",text:"Adicionar conta"});add.onclick=inboxAlternarForm;box.appendChild(add);
    var cs=INBX.gerenciar||INBX.vista?null:inboxContaAtual();
    if(cs){var g=arv.filter(function(x){return x.conta.id===cs.id})[0];
      box.appendChild(h("p",{class:"inb-subtit inb-subtit--pastas",text:"Pastas ("+cs.apelido+")"}));
      g.pastas.forEach(function(p){var b=h("button",{type:"button",class:"inb-pasta"+(INBX.pasta===p.id?" inb-item--ativo":"")},inboxIco(p.uso),h("span",{class:"inb-item-nome",text:p.nome_exibicao||p.nome_externo}),h("span",{class:"inb-item-n",text:p.nao_lidas==null?"":String(p.nao_lidas)}));
        b.onclick=function(){inboxIr(cs.id,p.id)};box.appendChild(b)});
      if(!g.pastas.length)box.appendChild(h("p",{class:"inb-nota",text:INBX.cred[cs.id]==="ativa"?"As pastas aparecem na primeira sincronização.":"Conecte a conta em Gerenciar contas para ver as pastas."}))}
    if(!INBX.demo){var ferr=h("div",{class:"inb-ferramentas"});[["contatos","pessoa","Contatos"],["modelos","nova","Modelos de resposta"],["anexos","clip","Central de anexos"],["regras","regra","Regras"]].forEach(function(x){var at=INBX.vista===x[0],b=h("button",{type:"button",class:"inb-ferr"+(at?" inb-item--ativo":""),"aria-current":at?"page":null,"data-vista":x[0]},inboxIco(x[1]),h("span",{class:"inb-item-nome",text:x[2]}));
      b.onclick=function(){inboxAbrirVista(x[0])};ferr.appendChild(b)});box.appendChild(h("p",{class:"inb-ferr-tit",text:"Ferramentas"}));box.appendChild(ferr)}   /* Evolução Lote 3 */
    var ex=h("button",{type:"button",class:"inb-link inb-exemplo",text:INBX.demo?"Sair do exemplo":"Ver exemplo da interface"});ex.onclick=inboxAlternarDemo;box.appendChild(ex);
    var rod=h("div",{class:"inb-lateral-rod"}),ger=h("button",{type:"button",class:"inb-ger"+(INBX.gerenciar?" inb-item--ativo":""),"aria-current":INBX.gerenciar?"page":null},inboxIco("engrenagem"),h("span",{text:"Gerenciar contas"}));ger.onclick=inboxAbrirGerenciar;rod.appendChild(ger);box.appendChild(rod);
    return box}
  /* ---- Gerenciar contas: cada conta individualmente (nome, endereço, provedor, estado, última sincronização) e só as ações que o provedor implementa (NUCLEO.inbAcoesConta); reutiliza a conexão que já existia ---- */
  var INBX_LOGO={gmail:'<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>',
    outlook:'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="#F25022" d="M2 2h9.5v9.5H2z"/><path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z"/><path fill="#00A4EF" d="M2 12.5h9.5V22H2z"/><path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z"/></svg>'};
  function inboxLogo(prov){var l=h("span",{class:"inb-logo","aria-hidden":"true"});if(INBX_LOGO[prov])l.innerHTML=INBX_LOGO[prov];else l.appendChild(inboxIco("nuvem"));return l}
  /* botão de ícone do cartão: o rótulo fica no leitor de tela e no title, o mesmo em toda a interface */
  function inboxBtnConta(icone,rotulo,fn,opc){opc=opc||{};var b=h("button",{type:"button",class:"inb-gc-btn"+(opc.perigo?" inb-gc-btn--perigo":""),title:rotulo,"aria-label":rotulo},inboxIco(icone),h("span",{class:"inb-sr",text:rotulo}));
    if(opc.ocupado)b.setAttribute("aria-busy","true");if(opc.off)b.setAttribute("disabled","disabled");if(opc.aberto!==undefined)b.setAttribute("aria-expanded",opc.aberto?"true":"false");b.onclick=fn;return b}
  /* Gerenciar contas (protótipo aprovado): uma linha por conta (provedor, nome, endereço, estado, última sincronização) e só os botões que o provedor implementa (NUCLEO.inbAcoesConta). Reutiliza as funções de sempre. */
  function inboxContaGerenciar(c){
    var pv=NUCLEO.inbProvedor(c.provedor),est=INBX.cred[c.id]||"ausente",ac=NUCLEO.inbAcoesConta(c,est),ec=NUCLEO.inbEstadoConta(c,est),us=NUCLEO.inbUltimaSync(c,INBX.pastas,INBX.sincs),oauth=!!(pv&&pv.oauth),marca=c.provedor==="outlook"?"Microsoft":"Google",
      frase=!pv||!pv.leitura?"Leitura de e-mails em breve":est==="ativa"?"Última sincronização: "+us.frase.replace(/^Sincronizada /,"").replace(/\.$/,"").replace(/^Ainda não sincronizada$/,"ainda não houve")+(us.erro?" · última tentativa falhou: "+us.erro:""):est==="invalida"?"A autorização precisa ser refeita.":"Conecte a conta para sincronizar.",
      el=h("section",{class:"inb-gc","data-conta":c.id,"aria-label":"Conta "+c.apelido}),lin=h("div",{class:"inb-gc-linha"}),acoes=h("div",{class:"inb-gc-acoes",role:"group","aria-label":"Ações de "+c.apelido});
    lin.appendChild(inboxLogo(c.provedor));
    lin.appendChild(h("div",{class:"inb-gc-id"},h("span",{class:"inb-gc-nome"},h("b",{text:c.apelido}),h("span",{class:"inb-chip",text:pv?pv.nome.split(" ")[0]:c.provedor})),h("span",{text:c.endereco})));
    lin.appendChild(h("div",{class:"inb-gc-est"},h("span",{class:"inb-estado inb-estado--"+ec.tipo},h("i",{"aria-hidden":"true"}),ec.rotulo),h("span",{class:"inb-gc-sinc",text:frase})));
    if(INBS.publicado&&!INBX.demo){
      if(ac.sincronizar)acoes.appendChild(inboxBtnConta("atualizar",INBX.sinc?"Sincronizando…":"Sincronizar",function(){inboxSincronizarAlvo(c)},{ocupado:!!INBX.sinc,off:!!INBX.sinc}));
      if(ac.testar)acoes.appendChild(inboxBtnConta("pulso",INBX.testando===c.id?"Testando…":"Testar conexão",function(){inboxTestarConexao(c)},{ocupado:INBX.testando===c.id,off:!!INBX.testando}));
      if(ac.conectar||ac.reconectar){var rot=oauth?(ac.conectar?"Conectar com ":"Reconectar com ")+marca:(ac.conectar?"Conectar":"Substituir senha");
        acoes.appendChild(inboxBtnConta("elo",rot,function(){if(oauth)inboxOAuthIniciar(c);else{INBX.credForm=c.id;INBX.credErros={};inboxDesenhar()}},{off:oauth&&!!INBX.credOcupado}))}
      if(ac.desconectar)acoes.appendChild(inboxBtnConta("lixo",oauth?"Desconectar":"Desconectar e remover a credencial",function(){inboxRemoverCredencial(c)},{perigo:true}));
      if(!oauth&&est==="ativa"){var aberto=INBX.opcoes===c.id,mais=inboxBtnConta("mais","Opções da conexão",function(){INBX.opcoes=aberto?null:c.id;inboxDesenhar()},{aberto:aberto});mais.className+=" inb-conexao-mais";acoes.appendChild(mais)}
    }
    lin.appendChild(acoes);el.appendChild(lin);
    if(INBS.publicado&&!INBX.demo&&est==="ativa"&&"notificar" in c)el.appendChild(h("div",{class:"inb-gc-notif"},inboxOpcao(c,"notificar","Avisar por notificação quando chegar e-mail novo")));   /* só a 054 aplicada tem a coluna; vale para as três contas (a rotina avisa as três) */
    if(!INBS.publicado)el.appendChild(h("p",{class:"inb-nota",text:"A conexão será liberada quando o serviço de e-mail for publicado. Nada foi pedido nem guardado."}));
    else if(est==="ausente"&&oauth)el.appendChild(h("p",{class:"inb-nota",text:"O RAC nunca vê a sua senha: guarda só uma autorização que você pode revogar, cifrada no cofre do servidor."}));
    if(!oauth&&INBX.opcoes===c.id&&est==="ativa")el.appendChild(inboxOpcoesIcloud(c));
    if(!oauth&&INBX.credForm===c.id&&INBS.publicado)el.appendChild(inboxFormCredencial(c));
    return el}
  function inboxGerenciar(){
    var col=h("section",{class:"inb-mensagens inb-gerenciar","aria-label":"Gerenciar contas"}),cab=h("div",{class:"inb-cabeca"}),topo=h("div",{class:"inb-lista-topo"}),barra=h("div",{class:"inb-barra"}),menu=h("button",{type:"button",class:"inb-topo-btn inb-so-movel","aria-label":"Caixas"},inboxIco("menu"));
    menu.onclick=function(){INBX.painel="caixas";inboxDesenhar()};topo.appendChild(barra);barra.appendChild(menu);
    var voltar=h("button",{type:"button",class:"inb-topo-btn inb-gc-voltar","aria-label":"Voltar às mensagens",title:"Voltar às mensagens"},inboxIco("voltar"));voltar.onclick=function(){INBX.gerenciar=false;inboxDesenhar()};barra.appendChild(voltar);
    topo.appendChild(h("div",{class:"inb-lista-tit"},h("h2",{class:"inb-titulo",text:"Gerenciar contas"}),h("span",{class:"inb-sub",text:INBX.contas.length+(INBX.contas.length===1?" conta":" contas")})));
    var tudo=INBS.publicado&&!INBX.demo&&inboxContasSincronizaveis(true).length?h("button",{type:"button",class:"inb-topo-sinc inb-topo-sinc--tudo","aria-label":INBX.sinc?"Sincronizando":"Sincronizar tudo",title:"Sincronizar todas as contas que leem e-mail"},inboxIco("atualizar"),h("span",{class:"inb-topo-sinc-txt",text:INBX.sinc?"Sincronizando…":"Sincronizar tudo"})):null;
    if(tudo){if(INBX.sinc){tudo.setAttribute("disabled","disabled");tudo.setAttribute("aria-busy","true")}tudo.onclick=inboxSincronizarTudo;barra.appendChild(tudo)}
    cab.appendChild(topo);col.appendChild(cab);
    var corpo=h("div",{class:"inb-gc-lista"});
    if(!INBX.contas.length)corpo.appendChild(inboxVazio("caixa","Nenhuma conta cadastrada","Use Adicionar conta no menu para cadastrar o iCloud, o Gmail ou o Outlook."));
    NUCLEO.inbArvore(INBX.contas,INBX.pastas).forEach(function(g){corpo.appendChild(inboxContaGerenciar(g.conta))});
    if(!INBX.demo&&INBX.contas.length){var idc=h("div",{class:"rac-pilha"});INBX.contas.forEach(function(c){idc.appendChild(inboxIdentidadeConta(c,INBX.cred[c.id]||"ausente"))});
      corpo.appendChild(h("div",{class:"inb-gc-conta inb-gc-identidades"},rkCard("Nomes, cores e conta de envio",idc)))}   /* Lote 1: nome, cor, conta padrão e sugestão no De */
    if(!INBX.demo&&INBX.contas.length)corpo.appendChild(inboxRegrasCartao());   /* 123 */
    if(!INBX.demo&&INBX.contas.length)corpo.appendChild(inboxCapacidadesCartao());   /* Evolução Lote 4 */
    if(!INBX.demo){corpo.appendChild(inboxAssinaturaCartao());corpo.appendChild(inboxAssinHtmlCartao());corpo.appendChild(inboxCategoriasCartao());corpo.appendChild(inboxPrioCartao());corpo.appendChild(inboxIaCartao())}
    col.appendChild(corpo);return col}
  /* Lote 11: as categorias (nomes e cores); remover tira a categoria de todas as mensagens */
  function inboxCategoriasCartao(){
    var cats=inboxCats(),lista=h("div",{class:"inb-cat-ger",role:"list"}),st=h("span",{class:"rac-campo-ajuda",id:"inb-cat-nova-aj",role:"status",text:"Só no RAC: as categorias não aparecem no Gmail, no Outlook nem no iCloud."});
    NUCLEO.inbCatDefs(cats).forEach(function(d){var rm=h("button",{type:"button",class:"inb-cat-rm","aria-label":"Remover a categoria "+d.nome,title:"Remover"},inboxIco("lixo"));
      rm.onclick=function(){if(!window.confirm("Remover a categoria \u201c"+d.nome+"\u201d? Ela sai de todas as mensagens."))return;inboxCatsGravar(NUCLEO.inbCatRemover(inboxCats(),d.id));if(INBX.categoria===d.id)INBX.categoria=null;inboxDesenhar()};
      lista.appendChild(h("div",{class:"inb-cat-ger-linha",role:"listitem"},inboxCatChip(d),rm))});
    var ent=h("input",{class:"rac-campo-entrada",id:"inb-cat-nova",type:"text",maxlength:NUCLEO.INB_CAT_NOME_MAX,autocomplete:"off","aria-describedby":"inb-cat-nova-aj",enterkeyhint:"done"}),add=rkBtn("sec","Adicionar categoria");
    add.onclick=function(){var r=NUCLEO.inbCatNova(inboxCats(),ent.value);if(!r.ok){st.textContent="✗ "+r.erro;return}inboxCatsGravar(r.salvo);inboxDesenhar()};
    ent.onkeydown=function(ev){if(ev&&ev.key==="Enter")add.onclick()};
    return h("div",{class:"inb-gc-conta inb-gc-categorias"},rkCard("Categorias",h("div",{class:"rac-pilha"},lista,h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-cat-nova",text:"Nova categoria"}),ent,st),h("div",{class:"inb-compor-acoes"},add))))}
  /* Lote 11: a assinatura (uma para todas as contas), guardada na conta do dono (PESSOAL.inboxAssinatura); vazia = sem assinatura */
  function inboxAssinaturaCartao(){
    var atual=NUCLEO.inbAssinatura(typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL.inboxAssinatura:undefined),ta=h("textarea",{class:"rac-campo-entrada",id:"inb-assinatura",rows:4,maxlength:NUCLEO.INB_ASSINATURA_MAX,"aria-describedby":"inb-assinatura-aj"});ta.value=atual;
    var st=h("span",{class:"rac-campo-ajuda",id:"inb-assinatura-aj",role:"status",text:"Entra no fim das mensagens novas e antes do texto citado em responder e encaminhar. Deixe em branco para não usar."}),sal=rkBtn("sec","Salvar assinatura");
    sal.onclick=function(){var v=NUCLEO.inbAssinatura(ta.value);ta.value=v;pessoalGravar("inboxAssinatura",v,function(m){st.textContent=m});st.textContent=v?"Assinatura salva.":"Assinatura removida: as mensagens saem sem assinatura."};
    return h("div",{class:"inb-gc-conta inb-gc-assinatura"},rkCard("Assinatura",h("div",{class:"rac-pilha"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-assinatura",text:"Assinatura padrão"}),ta,st),h("div",{class:"inb-compor-acoes"},sal),INBX.contas.length?inboxAssinaturaContas():null)))}
  function inboxAlternarDemo(){
    INBX.form=false;
    if(INBX.demo){INBX.demo=false;INBX.msg=null;INBX.painel="lista";inboxDesenhar();return}
    precisa(["inbox-demo"]).then(function(){INBX.demo=true;INBX.msg=null;INBX.painel="lista";inboxDesenhar()},function(){INBX.aviso={tipo:"erro",t:"Não consegui abrir o exemplo agora."};inboxDesenhar()})}
  /* ---- lista agrupada por data: remetente, assunto, prévia e horário ---- */
  /* busca nas mensagens já sincronizadas desta caixa (remetente, endereço, assunto, destinatários); a lista filtra enquanto se digita, sem ir ao servidor */
  var INB_BUSCA_T=null;
  function inboxBusca(){
    var inp=h("input",{type:"search",id:"inb-busca-campo",class:"inb-busca-campo",placeholder:"Buscar em todas as pastas","aria-label":"Buscar mensagens nas contas",autocomplete:"off",enterkeyhint:"search",value:INBX.busca||""});
    inp.oninput=function(){var v=inp.value;clearTimeout(INB_BUSCA_T);INB_BUSCA_T=setTimeout(function(){INBX.busca=String(v||"").slice(0,120);inboxBuscaRemotaAgendar();inboxDesenhar();var n=document.getElementById("inb-busca-campo");if(n&&n.focus){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}},180)};
    inp.onkeydown=function(ev){if(!ev||ev.key!=="Enter")return;if(ev.preventDefault)ev.preventDefault();clearTimeout(INB_BUSCA_T);var v=String(inp.value||"").slice(0,120);   /* Evolução Lote 5: Enter confirma a frase (a IA só entra se as regras não entenderam) */
      if(v!==INBX.busca){INBX.busca=v;inboxBuscaRemotaAgendar()}var I=inboxBuscaInterp();if(I&&NUCLEO.inbBuscaPedeIa(v,I.bn))inboxBuscaIa(v);else inboxBuscaRedesenhar()};
    var box=h("label",{class:"inb-busca"},inboxIco("buscar"),inp);
    if(INBX.busca){var x=h("button",{type:"button",class:"inb-busca-limpar","aria-label":"Limpar a busca",text:"×"});x.onclick=function(ev){if(ev&&ev.preventDefault)ev.preventDefault();INBX.busca="";INBX.buscaProv=null;INB_BR_T++;inboxDesenhar()};box.appendChild(x)}
    if(!INBX.demo){var c=h("button",{type:"button",class:"inb-busca-cat"+(INBX.categoria||INBX.marcador?" inb-busca-cat--ativa":""),"aria-label":"Filtrar por categoria","aria-expanded":INBX.escolherCat?"true":"false",title:"Filtrar por categoria ou marcador"},inboxIco("etiqueta"));   /* Lote 11 */
      c.onclick=function(ev){if(ev&&ev.preventDefault)ev.preventDefault();INBX.escolherCat=!INBX.escolherCat;inboxDesenhar()};box.appendChild(c)}
    return box}
  function inboxFiltros(){var f=h("div",{class:"inb-filtros",role:"group","aria-label":"Filtrar mensagens"});
    NUCLEO.INB_FILTROS.forEach(function(x){var b=h("button",{type:"button",class:"inb-pilula"+(INBX.filtro===x[0]?" inb-pilula--ativa":""),"aria-pressed":INBX.filtro===x[0]?"true":"false",text:x[1]});b.onclick=function(){INBX.filtro=x[0];inboxDesenhar()};f.appendChild(b)});
    return f}
  /* a escolha da categoria para filtrar a lista (abre pela pílula Categoria); o número é das mensagens desta caixa */
  function inboxEscolherCategoria(base){
    var cats=inboxCats(),cont=NUCLEO.inbCatContar(base,cats),box=h("div",{class:"inb-cat-escolha",role:"group","aria-label":"Filtrar por categoria"});
    NUCLEO.inbCatDefs(cats).forEach(function(d){var at=INBX.categoria===d.id,b=h("button",{type:"button",class:"inb-cat-opc"+(at?" inb-cat-opc--ativa":""),"aria-pressed":at?"true":"false"},h("span",{class:"inb-cat-ponto inb-cat--"+d.cor,"aria-hidden":"true"}),h("span",{text:d.nome}),cont[d.id]?h("span",{class:"inb-cat-n",text:String(cont[d.id])}):null);
      b.onclick=function(){INBX.escolherCat=false;INBX.marcador=null;inboxIrCategoria(d.id)};box.appendChild(b)});
    var mc=inboxMarcadoresContar(base);   /* Evolução Lote 4: marcadores do Gmail e categorias do Outlook (só filtram: mudam só no provedor) */
    if(mc.length){box.appendChild(h("p",{class:"inb-cat-sub",text:"Do Gmail e do Outlook"}));
      mc.forEach(function(x){var at=!!(INBX.marcador&&INBX.marcador.conta===x.conta&&INBX.marcador.id===x.id),b=h("button",{type:"button",class:"inb-cat-opc inb-cat-opc--prov"+(at?" inb-cat-opc--ativa":""),"aria-pressed":at?"true":"false"},inboxMarcChip({nome:x.rot,tipo:x.tipo}),h("span",{class:"inb-cat-n",text:String(x.n)}));
        b.onclick=function(){INBX.escolherCat=false;INBX.categoria=null;INBX.marcador=at?null:{conta:x.conta,id:x.id,nome:x.nome,tipo:x.tipo};INBX.gerenciar=false;INBX.painel="lista";inboxDesenhar()};box.appendChild(b)})}
    return box}
  function inboxCatsLinha(m){if(INBX.demo)return null;var l=NUCLEO.inbCatDaMensagem(inboxCats(),m);if(!l.length)return null;
    return h("span",{class:"inb-cats","aria-label":"Categorias: "+l.map(function(d){return d.nome}).join(", ")},l.slice(0,2).map(inboxCatChip),l.length>2?h("span",{class:"inb-cat inb-cat--mais",text:"+"+(l.length-2)}):null)}
  function inboxLinha(m){
    var pr=INBX.demo?null:inboxPrio(m),sel=!!INBX.sel[m.id],modo=INBX.selModo&&!INBX.demo,b=h("button",{type:"button",class:"inb-linha"+(INBX.msg===m.id&&!modo?" inb-linha--ativa":"")+(m.lida?"":" inb-linha--nova")+(sel?" inb-linha--sel":""),"aria-label":(m.lida?"":"Não lida. ")+(pr&&pr.nivel==="alta"?"Prioridade alta. ":"")+(m.importante?"Importante. ":"")+(m.sinalizada?"Com estrela. ":"")+m.remetente+". "+m.assunto,"aria-pressed":modo?(sel?"true":"false"):null});
    /* o avatar vira a caixa de seleção (como no Spark e no Gmail): tocar nele seleciona sem abrir; no modo de seleção, tocar em qualquer parte da linha marca ou desmarca */
    b.appendChild(sel?h("span",{class:"inb-avatar inb-avatar--sel","aria-hidden":"true",title:"Desmarcar"},inboxIco("marcado")):h("span",{class:"inb-avatar"+(modo?" inb-avatar--livre":""),"aria-hidden":"true",title:INBX.demo?null:"Selecionar",text:modo?"":NUCLEO.inbIniciais(m.remetente)}));
    var cm=!INBX.demo&&!inboxContaAtual()&&INBX.contas.length>1?inboxContaPorId(m.conta_id):null;   /* Lote 1: na caixa unificada, de qual conta veio */
    b.appendChild(h("span",{class:"inb-linha-corpo"},h("span",{class:"inb-linha-topo"},h("span",{class:"inb-remetente",text:m.remetente}),h("span",{class:"inb-meta"},cm?inboxMarcaConta(cm,"inb-conta-marca--linha"):null,inboxPrioSelo(m,pr),m.importante&&!INBX.demo?h("span",{class:"inb-imp",title:"Importante (do provedor)"},inboxIco("importante","inb-ico--importante")):null,m.sinalizada?inboxIco("estrela","inb-ico--estrela"):null,m.anexo?inboxIco("clip","inb-ico--anexo"):null,h("span",{class:"inb-hora",text:NUCLEO.inbHora(m.recebida)}))),
      h("span",{class:"inb-assunto",text:m.assunto}),inboxPrioMotivoLinha(m,pr),m.previa?h("span",{class:"inb-previa",text:m.previa}):null,inboxCatsLinha(m),inboxMarcadoresLinha(m),inboxDupLinha(m),inboxPastaLinha(m)));
    b.onclick=function(ev){if(b._gestoEm&&Date.now()-b._gestoEm<450)return;var t=ev&&ev.target,noAvatar=!!(t&&t.closest&&t.closest(".inb-avatar"));
      if(!INBX.demo&&(INBX.selModo||noAvatar)){inboxSelAlternar(m.id);return}
      inboxAbrirMsg(m.id)};
    return inboxGestos(b,m)}
  /* ---- seleção múltipla e ações em lote (Lote 1). Cada mensagem vai ao servidor pelo MESMO verbo da ação individual (organizar_mensagem), uma por vez e em ordem: o servidor trava a conta, confere o estado
     real e confirma cada uma; a lista só muda depois (relida do banco no fim). Recusa por "outra operação em andamento" (nada foi feito) espera e tenta de novo até 3 vezes; resultado incerto NUNCA se repete. ---- */
  function inboxSelLimpar(){INBX.sel={};INBX.selModo=false;INBX.moverLote=false;INBX.catLote=false}
  function inboxSelAlternar(id){if(INBX.lote)return;if(INBX.sel[id])delete INBX.sel[id];else INBX.sel[id]=true;INBX.selModo=true;INBX.moverLote=false;inboxDesenhar()}
  function inboxSelecionadas(ms){return (ms||inboxMensagens()).filter(function(m){return !!INBX.sel[m.id]})}
  function inboxSelAcao(nome,rotulo,est,fn){
    var b=h("button",{type:"button",class:"inb-sel-acao",title:est.ok?rotulo:rotulo+" · "+est.motivo},inboxIco(nome),h("span",{text:rotulo}));
    if(!est.ok||INBX.lote){b.setAttribute("aria-disabled","true");if(INBX.lote)b.setAttribute("disabled","disabled");else b.onclick=function(){INBX.aviso={tipo:"aviso",t:rotulo+": "+est.motivo};inboxDesenhar()};return b}
    b.onclick=fn;return b}
  function inboxSelBarra(ms){
    var sels=inboxSelecionadas(ms),n=sels.length,L=INBX.lote,bar=h("div",{class:"inb-selbar",role:"toolbar","aria-label":"Ações nas mensagens selecionadas"}),topo=h("div",{class:"inb-selbar-topo"});
    var cancelar=h("button",{type:"button",class:"inb-link",text:"Cancelar"});cancelar.onclick=function(){if(INBX.lote)return;inboxSelLimpar();inboxDesenhar()};if(L)cancelar.setAttribute("disabled","disabled");
    var todas=n<ms.length,tudo=h("button",{type:"button",class:"inb-link",text:todas?"Todas ("+ms.length+")":"Nenhuma","aria-label":todas?"Selecionar todas as "+ms.length+" mensagens à vista":"Desmarcar todas"});
    tudo.onclick=function(){if(INBX.lote)return;if(todas)ms.forEach(function(m){INBX.sel[m.id]=true});else INBX.sel={};INBX.moverLote=false;inboxDesenhar()};if(L)tudo.setAttribute("disabled","disabled");
    topo.appendChild(cancelar);topo.appendChild(h("b",{class:"inb-selbar-n",role:"status",text:n?NUCLEO.inbPlural(n,"selecionada","selecionadas"):"Toque nas mensagens para selecionar"}));topo.appendChild(tudo);bar.appendChild(topo);
    if(L){var parar=rkBtn("sec",L.parar?"Parando…":"Parar");parar.onclick=function(){L.parar=true;inboxDesenhar()};if(L.parar)parar.setAttribute("disabled","disabled");
      bar.appendChild(h("div",{class:"inb-selbar-prog",role:"status"},h("span",{text:L.rotulo+" "+Math.min(L.feitos+1,L.total)+" de "+L.total+"…"}),parar));return bar}
    var o=NUCLEO.inbLoteOpcoes(sels,INBX.pastas,INBX.semMover,INBX.semSinal),acoes=h("div",{class:"inb-selbar-acoes"}),vazio={ok:false,motivo:"Selecione ao menos uma mensagem."},e=function(a){return n?o[a]:vazio};
    acoes.appendChild(inboxSelAcao(o.lida==="marcar_lida"?"lida":"naolida",o.lida==="marcar_lida"?"Lida":"Não lida",e(o.lida),function(){inboxLote(o.lida)}));
    acoes.appendChild(inboxSelAcao("estrela",o.sinal==="sinalizar"?"Estrela":"Sem estrela",e(o.sinal),function(){inboxLote(o.sinal)}));
    acoes.appendChild(inboxSelAcao("arquivo","Arquivar",e("arquivar"),function(){inboxLote("arquivar")}));
    acoes.appendChild(inboxSelAcao("lixo","Excluir",e("excluir"),function(){inboxLote("excluir")}));
    acoes.appendChild(inboxSelAcao(o.spamAcao==="nao_spam"?"entrada":"spam",o.spamAcao==="nao_spam"?"Não é spam":"Spam",e(o.spamAcao),function(){inboxLote(o.spamAcao)}));
    var mv=inboxSelAcao("mover","Mover",e("mover"),function(){INBX.moverLote=!INBX.moverLote;INBX.catLote=false;inboxDesenhar()});if(o.mover.ok)mv.setAttribute("aria-expanded",INBX.moverLote?"true":"false");acoes.appendChild(mv);
    acoes.appendChild(inboxSelAcao("pdf","PDF",!n?vazio:n>NUCLEO.INB_PDF_MAX?{ok:false,motivo:"Até "+NUCLEO.INB_PDF_MAX+" mensagens por PDF."}:{ok:true},function(){inboxPdfIniciar(NUCLEO.inbOrdenar(sels).reverse(),NUCLEO.inbPlural(n,"mensagem selecionada","mensagens selecionadas"))}));
    var ctl=inboxSelAcao("etiqueta","Categoria",n?{ok:true}:vazio,function(){INBX.catLote=!INBX.catLote;INBX.moverLote=false;inboxDesenhar()});if(n)ctl.setAttribute("aria-expanded",INBX.catLote?"true":"false");acoes.appendChild(ctl);
    acoes.appendChild(inboxSelAcao("regra","Criar regra",n?{ok:true}:vazio,function(){inboxRegraDeMensagens(sels)}));   /* 123: regras de e-mail */
    bar.appendChild(acoes);
    if(INBX.catLote&&n)bar.appendChild(inboxCatOpcoes(sels,"Categoria das mensagens selecionadas"));
    if(INBX.moverLote&&n&&o.mover.ok){var lista=h("div",{class:"inb-menu-pastas inb-selbar-pastas",role:"group","aria-label":"Mover para a pasta"});
      NUCLEO.inbDestinosMover(INBX.pastas,o.mover.conta_id,null).forEach(function(p){var b=h("button",{type:"button",class:"inb-menu-item inb-menu-pasta"},inboxIco(p.uso),h("span",{class:"inb-menu-txt"},h("b",{text:p.nome_exibicao||p.nome_externo})));
        b.onclick=function(){inboxLote("mover",p)};lista.appendChild(b)});lista.appendChild(inboxPastaNova(o.mover.conta_id,"lote",function(p){inboxLote("mover",p)}));bar.appendChild(lista)}
    return bar}
  var INB_LOTE_ESPERA=2500;   /* a espera antes de repetir um pedido recusado por "outra operação em andamento" */
  function inboxEsperar(ms){return new Promise(function(ok){setTimeout(ok,ms)})}
  function inboxLote(acao,destino){
    if(INBX.lote||INBX.acao||INBX.demo||!INBS.publicado)return;
    var sels=inboxSelecionadas().filter(function(m){return INBX.cred[m.conta_id]==="ativa"&&NUCLEO.inbProvedorEscreve((INBX.contas.filter(function(c){return c.id===m.conta_id})[0]||{}).provedor)});
    var plano=NUCLEO.inbLotePlano(sels,acao,INBX.pastas,INBX.semMover,destino,INBX.semSinal),pul=inboxSelecionadas().length-plano.aplicar.length;
    if(!plano.aplicar.length){INBX.aviso={tipo:"aviso",t:plano.motivo||"Nenhuma mensagem selecionada aceita esta ação."};inboxDesenhar();return}
    if(acao==="excluir"&&!window.confirm(NUCLEO.inbPlural(plano.aplicar.length,"mensagem vai","mensagens vão")+" para a Lixeira e saem desta pasta. O RAC não faz exclusão definitiva. Continuar?"))return;
    var rot={marcar_lida:"Marcando como lida",marcar_nao_lida:"Marcando como não lida",sinalizar:"Marcando com estrela",remover_sinal:"Tirando a estrela",arquivar:"Arquivando",excluir:"Movendo para a Lixeira",spam:"Movendo para o Spam",nao_spam:"Devolvendo à Caixa de Entrada",mover:"Movendo"}[acao];
    var L=INBX.lote={acao:acao,rotulo:rot,total:plano.aplicar.length,feitos:0,ok:0,incertos:0,falhas:0,erros:{},parar:false,pulados:pul,semConta:{}};
    INBX.aviso=null;INBX.moverLote=false;inboxDesenhar();
    function uma(m,tent){
      var ped={conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid,acao:acao};if(acao==="mover")ped.destino_pasta_id=destino.id;
      return inboxChamar("organizar_mensagem",ped).then(function(r){
        if(!r.ok&&NUCLEO.inbLoteRepetir(r.erro)&&tent<3)return inboxEsperar(INB_LOTE_ESPERA).then(function(){return uma(m,tent+1)});
        return r})}
    function falhou(cod){L.falhas++;L.erros[cod]=(L.erros[cod]||0)+1}
    var fila=plano.aplicar.slice();
    function proxima(){
      if(!fila.length||L.parar)return Promise.resolve();
      var m=fila.shift();
      var sinal=acao==="sinalizar"||acao==="remover_sinal";
      if(L.semConta[m.conta_id]){falhou(sinal?"sinal_indisponivel":"acao_indisponivel");L.feitos++;return proxima()}   /* o iCloud desta conta já disse que não move: não insiste nas outras */
      return uma(m,0).then(function(r){
        if(r.ok){L.ok++;delete INBX.sel[m.id];if(INBX.msg===m.id&&!inboxAcaoFica(acao)){INBX.msg=null;INBX.leit=null;INBX.painel="lista"}}
        else if(r.erro==="acao_incerta"||r.erro==="confirmacao_ausente")L.incertos++;
        else{if(r.erro==="acao_indisponivel"){if(sinal)INBX.semSinal[m.conta_id]=true;else INBX.semMover[m.conta_id]=true;L.semConta[m.conta_id]=true}falhou(sinal&&r.erro==="acao_indisponivel"?"sinal_indisponivel":r.erro||"desconhecido")}
        L.feitos++;inboxDesenhar();return proxima()},function(){falhou("rede");L.feitos++;return proxima()})}
    return proxima().then(function(){return inboxLer()}).then(function(){
      var parado=L.parar&&L.feitos<L.total;INBX.lote=null;
      INBX.aviso=NUCLEO.inbFraseLote(acao,{ok:L.ok,incertos:L.incertos,falhas:L.falhas,erros:L.erros,pulados:L.pulados+(parado?0:0),parado:parado,destino:destino?(destino.nome_exibicao||destino.nome_externo):null});
      if(!Object.keys(INBX.sel).length)INBX.selModo=false;
      inboxDesenhar()})}
  /* ---- atualização automática ENQUANTO o Inbox está aberto e à vista (Lote 1): ao abrir, ao voltar ao app e a cada 2 minutos, as contas que leem sincronizam a caixa mostrada em silêncio, pelo MESMO
     serviço do botão Sincronizar. Sem tela de "carregando"; conta ocupada (rotina do servidor ou ação em curso) é pulada; não redesenha enquanto a pessoa digita. A rotina do servidor (a cada 10 min) continua
     cuidando dos avisos com o app fechado. ---- */
  var INB_AUTO_MS=120000,INB_AUTO_TIMER=null;
  function inboxNaTela(){try{var de=document.documentElement;return !!document.getElementById("inbox-view")&&!!(de&&de.getAttribute&&de.getAttribute("data-sec")==="inbox")&&!document.hidden}catch(e){return false}}   /* só com a seção do Inbox à vista no app (data-sec, app.js) */
  function inboxDigitando(){try{var a=document.activeElement;return !!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.id!=="inb-busca-campo")}catch(e){return false}}
  function inboxAutoAtualizar(forcar){
    if(INBX.autoRodando||INBX.sinc||INBX.lote||INBX.acao||INBX.demo||!INBS.publicado||!isOwner()||!inboxNaTela())return Promise.resolve(false);
    var agora=Date.now();if(!forcar&&agora-INBX.autoEm<60000)return Promise.resolve(false);
    var alvo=inboxContasSincronizaveis(true);if(!alvo.length)return Promise.resolve(false);
    INBX.autoRodando=true;INBX.autoEm=agora;
    return alvo.reduce(function(p,c){return p.then(function(){return inboxSincronizarConta(c).then(null,function(){})})},Promise.resolve())
      .then(function(){return inboxLer()}).then(function(){INBX.autoRodando=false;INBX.atualizadoEm=Date.now();if(!INBX.sinc&&!INBX.lote&&!INBX.compor&&!inboxDigitando())inboxDesenhar();return true},function(){INBX.autoRodando=false;return false})}
  function inboxAutoLigar(){
    if(INB_AUTO_TIMER||typeof setInterval!=="function")return;
    INB_AUTO_TIMER=setInterval(function(){if(!document.getElementById("inbox-view")){clearInterval(INB_AUTO_TIMER);INB_AUTO_TIMER=null;return}inboxAutoAtualizar(true)},INB_AUTO_MS)}
  /* ---- Evolução do Inbox · Lote 1 (19/12/2026): clareza das contas (nome, cor, De inteligente, pílulas), Arquivadas unificada, gestos de deslizar e desfazer. Regras em NUCLEO.inbContasPref/inbSugerirConta/inbGestoAcao. ---- */
  function inboxPrefContas(){return typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL.inboxContas:undefined}
  function inboxContasGravar(p){if(typeof pessoalGravar==="function")pessoalGravar("inboxContas",p,function(){});inboxDesenhar()}
  function inboxContaPorId(id){return INBX.contas.filter(function(c){return c.id===id})[0]||null}
  function inboxCorDe(id){return NUCLEO.inbCorConta(INBX.contas,inboxPrefContas(),id)}
  function inboxMarcaConta(c,classe){return h("span",{class:"inb-conta-marca"+(classe?" "+classe:""),title:c.endereco},h("i",{class:"inb-cat-ponto inb-cat--"+inboxCorDe(c.id),"aria-hidden":"true"}),h("span",{class:"inb-conta-marca-txt",text:NUCLEO.inbRotuloConta(c)}))}
  function inboxAchaId(no,id){if(!no)return null;if(no.querySelector)return no.querySelector("#"+id);if(no.attrs&&no.attrs.id===id)return no;var f=no.filhos||[],i,r;for(i=0;i<f.length;i++){r=inboxAchaId(f[i],id);if(r)return r}return null}
  /* nova mensagem: a conta aberta (se não estiver fora da sugestão) ou a padrão; nunca uma conta fora da sugestão sozinha */
  function inboxContaInicial(){var a=inboxContaAtual(),p=NUCLEO.inbContasPref(inboxPrefContas());
    if(a&&INBX.cred[a.id]==="ativa"&&NUCLEO.inbProvedorEscreve(a.provedor)&&p.semSugestao.indexOf(a.id)<0)return a;
    return NUCLEO.inbContaPadraoEnvio(INBX.contas,INBX.cred,inboxPrefContas())}
  /* "De" sempre visível: mensagem nova escolhe entre as contas que escrevem (um toque); resposta, encaminhamento e rascunho ficam na conta de origem */
  function inboxDeCompor(C){
    var conta=inboxContaPorId(C.conta_id),box=h("div",{class:"inb-de-escolha",id:"inb-c-de"}),fixo=C.modo!=="novo"||!!C.rascunho;
    box.appendChild(h("span",{class:"inb-de-rot",id:"inb-c-de-rot",text:"De"}));
    if(fixo){box.appendChild(h("div",{class:"inb-de-fixo"},conta?inboxMarcaConta(conta):null,h("span",{class:"inb-de-end2",text:C.de})));
      box.appendChild(h("span",{class:"rac-campo-ajuda",text:C.rascunho?"O rascunho fica nesta conta.":"Sai pela conta que recebeu a mensagem."}));return box}
    var lista=h("div",{class:"inb-de-opcoes",role:"radiogroup","aria-labelledby":"inb-c-de-rot"});
    NUCLEO.inbContasEnvio(INBX.contas,INBX.cred).forEach(function(c){var at=c.id===C.conta_id,b=h("button",{type:"button",class:"inb-de-opc"+(at?" inb-de-opc--ativa":""),role:"radio","aria-checked":at?"true":"false","data-conta":c.id},inboxMarcaConta(c),h("span",{class:"inb-de-end2",text:c.endereco}));
      b.onclick=function(){inboxTrocarDe(c,true)};lista.appendChild(b)});
    box.appendChild(lista);
    box.appendChild(h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:inboxDeFrase(C)}));
    return box}
  function inboxDeFrase(C){var c=inboxContaPorId(C.conta_id),n=c?NUCLEO.inbRotuloConta(c):"";
    return C.deMotivo==="ultima"?"Sugerida: sua última conversa com "+(C.deAlvo||"esse destinatário")+" foi pela conta "+n+".":C.deMotivo==="manual"?"Escolhida por você.":C.deMotivo==="aberta"?"A conta aberta. Toque em outra para trocar.":"Conta padrão para mensagens novas. Toque em outra para trocar."}
  function inboxTrocarDe(c,manual,motivo,alvo){var C=INBX.compor;if(!C||C.modo!=="novo"||C.rascunho||!c||C.etapa!=="editar")return;
    var el=document.getElementById("inb-c-texto"),nova=NUCLEO.inbAssinaturaPara(inboxPref("inboxAssinatura"),inboxPref("inboxAssinaturas"),c.id,"novo");if(el&&typeof el.value==="string")C.texto=el.value;
    if(nova!==C.assin){var era=C.texto===C.inicial;C.texto=NUCLEO.inbTrocarAssinatura(C.texto,C.assin,nova);if(era)C.inicial=C.texto;C.assin=nova;if(el)el.value=C.texto}   /* Evolução Lote 3: a assinatura acompanha a conta do De */
    C.conta_id=c.id;C.de=c.endereco;C.lim=NUCLEO.inbLimiteAnexos(c.provedor);if(manual){C.deManual=true;C.deMotivo="manual"}else{C.deMotivo=motivo;C.deAlvo=alvo||null}
    inboxDeRedesenhar()}
  /* troca só o bloco do De (o campo Para não perde o foco enquanto se digita) */
  function inboxDeRedesenhar(){var el=document.getElementById("inb-c-de");if(el&&el.parentNode&&el.parentNode.replaceChild&&INBX.compor){el.parentNode.replaceChild(inboxDeCompor(INBX.compor),el);return}inboxDesenhar()}
  var INB_DE_T=0;   /* contador: só a última digitação sugere (dispensa clearTimeout) */
  function inboxDeSugerir(){var C=INBX.compor;if(!C||C.modo!=="novo"||C.rascunho||C.deManual||C.etapa!=="editar")return;
    var s=NUCLEO.inbSugerirConta(INBX.msgs,INBX.contas,INBX.cred,inboxPrefContas(),C.para);if(!s)return;
    var aberta=inboxContaAtual()&&inboxContaInicial()&&inboxContaAtual().id===inboxContaInicial().id?inboxContaAtual():null,
      conta=s.motivo==="ultima"?s.conta:(aberta||s.conta),motivo=s.motivo==="ultima"?"ultima":(aberta?"aberta":"padrao");
    if(conta.id===C.conta_id&&motivo===C.deMotivo)return;
    inboxTrocarDe(conta,false,motivo,NUCLEO.inbEnderecoLimpo(String(C.para).split(/[,;]/)[0]))}
  /* caixas unificadas por uso (Caixa unificada e Arquivadas); a de Arquivo nunca sincronizada sincroniza ao abrir */
  function inboxIrUnificada(uso){inboxIr("todas",null,uso);
    if(uso!=="entrada"&&INBS.publicado&&!INBX.demo&&!INBX.pastas.some(function(p){return p.uso===uso&&INBX.sincs[p.id]&&INBX.sincs[p.id].ultima_ok_em}))inboxSincronizar()}
  /* pílulas no topo da lista (iPhone): Todas · cada conta (com a cor e as não lidas da entrada) · Arquivadas */
  function inboxChipsContas(){var u=NUCLEO.inbUnificada(INBX.contas,INBX.pastas),box=h("div",{class:"inb-chips",role:"group","aria-label":"Escolher a caixa"});
    var chip=function(rot,ativo,n,fn,cor){var b=h("button",{type:"button",class:"inb-chip-conta"+(ativo?" inb-chip-conta--ativa":""),"aria-pressed":ativo?"true":"false","aria-label":rot+(n>0?", "+n+" não lidas":"")},cor!=null?h("i",{class:"inb-cat-ponto inb-cat--"+cor,"aria-hidden":"true"}):null,h("span",{text:rot}),n>0?h("span",{class:"inb-chip-n","aria-hidden":"true",text:String(n)}):null);b.onclick=fn;box.appendChild(b)};
    chip("Todas",INBX.conta==="todas"&&INBX.uni!=="arquivo",u.naoLidas||0,function(){inboxIrUnificada("entrada")});
    INBX.contas.forEach(function(c){var ent=INBX.pastas.filter(function(p){return p.conta_id===c.id&&p.uso==="entrada"})[0];chip(NUCLEO.inbRotuloConta(c),INBX.conta===c.id,ent&&ent.nao_lidas>0?ent.nao_lidas:0,function(){inboxIr(c.id)},inboxCorDe(c.id))});
    chip("Arquivadas",INBX.conta==="todas"&&INBX.uni==="arquivo",0,function(){inboxIrUnificada("arquivo")});
    return box}
  /* gestos na linha (só toque): ← curto Arquivar, ← longo Excluir, → curto Lida/Não lida, → longo Estrela. A linha anda com o dedo e o fundo mostra a ação que vale ao soltar. */
  function inboxGestos(b,m){
    if(INBX.demo||!INBS.publicado||!b.addEventListener||INBX.cred[m.conta_id]!=="ativa")return b;
    var casca=h("div",{class:"inb-gesto"}),txt=h("span",{class:"inb-gesto-txt"}),fundo=h("span",{class:"inb-gesto-fundo","aria-hidden":"true"},txt);casca.appendChild(fundo);casca.appendChild(b);
    var x0=null,y0=0,dx=0,ativo=false,pid=null,larg=0,g=null;
    var limpar=function(){b.style.transform="";casca.removeAttribute("data-gesto");casca.className="inb-gesto";txt.textContent=""};
    b.addEventListener("pointerdown",function(e){if(e.pointerType==="mouse"||INBX.selModo||INBX.acao||INBX.lote)return;x0=e.clientX;y0=e.clientY;dx=0;ativo=false;g=null;pid=e.pointerId;larg=b.offsetWidth||440});
    b.addEventListener("pointermove",function(e){if(x0===null||e.pointerId!==pid)return;var mx=e.clientX-x0,my=e.clientY-y0;
      if(!ativo){if(Math.abs(my)>12&&Math.abs(my)>=Math.abs(mx)){x0=null;return}if(Math.abs(mx)<12)return;ativo=true;casca.className="inb-gesto inb-gesto--ativo";try{b.setPointerCapture(pid)}catch(x){}}
      dx=mx;b.style.transform="translateX("+dx+"px)";g=NUCLEO.inbGestoAcao(dx,larg,m);
      casca.setAttribute("data-gesto",g?g.lado+"-"+g.nivel:(dx<0?"esq":"dir"));txt.textContent=g?g.rotulo:""});
    b.addEventListener("pointerup",function(){if(x0===null)return;x0=null;if(!ativo)return;var fim=g;limpar();b._gestoEm=Date.now();if(fim)inboxGestoExecutar(m,fim.acao)});
    b.addEventListener("pointercancel",function(){x0=null;if(ativo){limpar();b._gestoEm=Date.now()}});
    return casca}
  function inboxGestoExecutar(m,acao){
    var c=inboxContaPorId(m.conta_id),org=c&&NUCLEO.inbProvedorEscreve(c.provedor)?NUCLEO.inbAcoesDisponiveis(m,INBX.pastas,!!INBX.semMover[m.conta_id],!!INBX.semSinal[m.conta_id]):null,e=org&&org[acao];
    if(!e||!e.ok){INBX.aviso={tipo:"aviso",t:"Não foi possível: "+(e&&e.motivo?e.motivo:"ação indisponível nesta conta.")};inboxDesenhar();return}
    return inboxOrganizar(m,acao,null,{semConfirmar:true,desfazer:true})}
  /* desfazer por 5 s: estado volta pela ação inversa; o que mudou de pasta é achado no destino pelo Message-ID (sincronizando o destino se preciso) e movido de volta */
  function inboxDesfazerOferecer(m,acao,r){
    var D={m:m,acao:acao,destino:r&&r.destino_pasta_id||null,frase:NUCLEO.INB_FRASE_GESTO[acao]||"Feito"};
    setTimeout(function(){if(INBX.desfazer===D){INBX.desfazer=null;inboxDesenhar()}},5000);INBX.desfazer=D}
  function inboxDesfazerBarra(){var D=INBX.desfazer,b=rkBtn("sec","Desfazer");b.onclick=inboxDesfazer;b.setAttribute("data-acao","desfazer");
    return h("div",{class:"inb-desfazer",role:"status","aria-live":"polite"},h("span",{class:"inb-desfazer-txt",text:D.frase+"."}),b)}
  function inboxDesfazer(){
    var D=INBX.desfazer;if(!D)return;INBX.desfazer=null;   /* o temporizador antigo confere INBX.desfazer===D e não faz nada */
    var pl=NUCLEO.inbDesfazerPlano(D.acao);if(!pl){inboxDesenhar();return}
    if(pl.tipo==="inverso")return inboxOrganizar(inboxLinhaPorId(D.m.id)||D.m,pl.acao,null,{eDesfazer:true});
    var origem=INBX.pastas.filter(function(p){return p.id===D.m.pasta_id})[0];
    if(!D.destino||!origem||!D.m.mid){INBX.aviso={tipo:"aviso",t:"Não dá para desfazer daqui: a mensagem não tem identificador para ser achada na pasta de destino. Abra a pasta e mova de volta."};inboxDesenhar();return}
    var achar=function(){var r=NUCLEO.inbAcharMovida(INBX.msgs,D.m.conta_id,D.destino,D.m.mid);return r?NUCLEO.inbLinhaMensagem(r):null},l=achar();
    INBX.aviso={tipo:"info",t:"Desfazendo…"};inboxDesenhar();
    return (l?Promise.resolve(l):inboxChamar("sincronizar_pasta",{conta_id:D.m.conta_id,pasta_id:D.destino}).then(function(){return inboxLer()}).then(achar)).then(function(x){
      if(!x){INBX.aviso={tipo:"aviso",t:"Não encontrei a mensagem na pasta de destino para desfazer. Ela continua lá; mova de volta pela pasta."};inboxDesenhar();return}
      return inboxOrganizar(x,"mover",origem,{eDesfazer:true})})}
  /* Gerenciar contas: nome curto, cor, conta padrão e "sugerir no De" (PESSOAL.inboxContas; o nome fica em inbox_contas.apelido) */
  function inboxIdentidadeConta(c,est){
    var pref=NUCLEO.inbContasPref(inboxPrefContas()),pad=NUCLEO.inbContaPadraoEnvio(INBX.contas,INBX.cred,inboxPrefContas()),escreve=est==="ativa"&&NUCLEO.inbProvedorEscreve(c.provedor),idn="inb-nome-"+c.id,
      box=h("div",{class:"inb-gc-ident"}),ent=h("input",{class:"rac-campo-entrada",id:idn,type:"text",maxlength:"40",autocomplete:"off",enterkeyhint:"done","aria-describedby":idn+"-aj"}),
      st=h("span",{class:"rac-campo-ajuda",id:idn+"-aj",role:"status",text:"Nome curto que aparece na lista, nas pílulas e no De."}),sal=rkBtn("sec","Salvar nome");
    ent.value=c.apelido||"";box.appendChild(h("div",{class:"inb-gc-ident-tit"},inboxMarcaConta(c),h("span",{class:"inb-de-end2",text:c.endereco})));
    sal.onclick=function(){var v=String(ent.value||"").replace(/[\u0000-\u001f\u007f]+/g," ").trim().slice(0,40);if(!v){st.textContent="✗ Dê um nome à conta.";return}if(v===c.apelido){st.textContent="Sem mudança.";return}inboxPreferencia(c,"apelido",v)};
    ent.onkeydown=function(ev){if(ev&&ev.key==="Enter")sal.onclick()};
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":idn,text:"Nome da conta"}),h("div",{class:"inb-gc-nome-linha"},ent,sal),st));
    var cores=h("div",{class:"inb-gc-cores",role:"radiogroup","aria-label":"Cor da conta "+NUCLEO.inbRotuloConta(c)}),atual=inboxCorDe(c.id);
    NUCLEO.INB_CONTA_PALETA.forEach(function(n,k){var b=h("button",{type:"button",class:"inb-gc-cor"+(n===atual?" inb-gc-cor--ativa":""),role:"radio","aria-checked":n===atual?"true":"false","aria-label":"Cor "+(k+1)},h("i",{class:"inb-cat-ponto inb-cat--"+n,"aria-hidden":"true"}));
      b.onclick=function(){var p=NUCLEO.inbContasPref(inboxPrefContas());p.cor[c.id]=n;inboxContasGravar(p)};cores.appendChild(b)});
    box.appendChild(h("div",{class:"inb-gc-cores-linha"},h("span",{class:"rac-campo-rotulo",text:"Cor"}),cores));
    if(escreve){var sw=function(rot,ligado,fn){var b=h("button",{type:"button",class:"inb-sw"+(ligado?" inb-sw--on":""),role:"switch","aria-checked":ligado?"true":"false"},h("span",{class:"inb-sw-trilho","aria-hidden":"true"},h("span",{class:"inb-sw-bola"})),h("span",{class:"inb-sw-txt",text:rot}));b.onclick=fn;return b};
      var ehPad=!!(pad&&pad.id===c.id),sug=pref.semSugestao.indexOf(c.id)<0;
      box.appendChild(sw("Conta padrão para mensagens novas",ehPad,function(){var p=NUCLEO.inbContasPref(inboxPrefContas());p.padrao=ehPad?null:c.id;if(!ehPad)p.semSugestao=p.semSugestao.filter(function(x){return x!==c.id});inboxContasGravar(p)}));
      box.appendChild(sw("Sugerir esta conta no De (pela última conversa com o destinatário)",sug,function(){var p=NUCLEO.inbContasPref(inboxPrefContas());p.semSugestao=p.semSugestao.filter(function(x){return x!==c.id});if(sug){p.semSugestao.push(c.id);if(p.padrao===c.id)p.padrao=null}inboxContasGravar(p)}))}
    return box}
  /* ---- Evolução Lote 2 (19/12/2026): busca nas contas, histórico por contato, duplicadas e PDF ---- */
  /* a busca no provedor: Gmail e Outlook pela função (o servidor traz os achados para o cache, em silêncio); o iCloud fica no que já está sincronizado (o Worker ainda não busca) */
  var INB_BR_T=0;
  function inboxBuscaEscopo(){return INBX.contato?"todas":INBX.conta}
  function inboxBuscando(){var B=INBX.buscaProv;return !!(B&&B.estado==="buscando")}
  function inboxBuscaRemotaAgendar(){
    var t=INBX.contato?INBX.contato.endereco:inboxBuscaTermoProv(),n=++INB_BR_T;
    if(!t||INBX.demo||!INBS.publicado){INBX.buscaProv=null;return}
    var B=INBX.buscaProv;if(B&&B.termo===t&&B.escopo===inboxBuscaEscopo())return;
    INBX.buscaProv={termo:t,escopo:inboxBuscaEscopo(),ids:[],contas:{},estado:"buscando"};   /* "buscando" já na pausa: a tela não diz "nada encontrado" antes da hora */
    setTimeout(function(){if(n===INB_BR_T)inboxBuscaRemota(t)},INBX.contato?0:700)}
  function inboxBuscaRemota(termo){
    var cont=INBX.contato?null:inboxContaAtual(),contas=(cont?[cont]:INBX.contas).filter(function(c){return INBX.cred[c.id]==="ativa"}),B={termo:termo,escopo:inboxBuscaEscopo(),ids:[],contas:{},estado:"buscando"};
    INBX.buscaProv=B;
    contas.forEach(function(c){B.contas[c.id]=c.provedor==="gmail"||c.provedor==="outlook"?"buscando":"cache"});
    var pedir=function(c,tent){return inboxChamar("buscar_mensagens",{conta_id:c.id,termo:termo}).then(function(r){
      if(!r.ok&&r.erro==="sincronizacao_em_andamento"&&tent<1)return inboxEsperar(INB_LOTE_ESPERA).then(function(){return pedir(c,tent+1)});   /* a conta estava sincronizando: uma nova tentativa */
      return r})};
    return Promise.all(contas.filter(function(c){return B.contas[c.id]==="buscando"}).map(function(c){return pedir(c,0).then(function(r){
      if(r.ok){B.contas[c.id]="ok";r.ids.forEach(function(id){if(B.ids.indexOf(id)<0)B.ids.push(id)})}else B.contas[c.id]=r.erro==="provedor_sem_operacao"?"cache":"erro"})})).then(function(){
      if(INBX.buscaProv!==B)return;
      var tem={};INBX.msgs.forEach(function(x){tem[x.id]=1});var faltam=B.ids.filter(function(id){return !tem[id]});
      var traz=faltam.length?Promise.resolve(SB.from("inbox_mensagens_ref").select(INB_CAMPOS_MSG).in("id",faltam)).then(sbOk).then(function(l){(l||[]).forEach(function(x){if(x&&!tem[x.id]){INBX.msgs.push(x);tem[x.id]=1}})},function(){}):Promise.resolve();
      return traz.then(function(){if(INBX.buscaProv!==B)return;B.estado="ok";inboxBuscaRedesenhar()})})}
  /* redesenha sem perder o que está sendo digitado na busca */
  function inboxBuscaRedesenhar(){var a=document.activeElement,foco=!!(a&&a.id==="inb-busca-campo");if(foco)INBX.busca=String(a.value||"").slice(0,120);inboxDesenhar();
    if(foco){var n=document.getElementById("inb-busca-campo");if(n&&n.focus){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}}}
  function inboxJuntar(l){return l.length<2?l.join(""):l.slice(0,-1).join(", ")+" e "+l[l.length-1]}
  function inboxBuscaEstado(){
    var B=INBX.buscaProv,t=INBX.contato?INBX.contato.endereco:inboxBuscaTermoProv(),txt,I=inboxBuscaInterp();
    if(!t)txt=I&&Object.keys(I.filtros).length?"Filtrando as mensagens já sincronizadas.":"Digite 3 letras ou mais para buscar também dentro das contas.";
    else if(!B||B.termo!==t)txt=INBS.publicado?"Buscando nas contas…":"Busca só nas mensagens sincronizadas.";
    else{var nome=function(id){return NUCLEO.inbRotuloConta(inboxContaPorId(id))},por=function(e){return Object.keys(B.contas).filter(function(k){return B.contas[k]===e}).map(nome)},partes=[];
      var vao=por("buscando").concat(por("ok"));if(B.estado==="buscando")partes.push(vao.length?"Buscando em "+inboxJuntar(vao)+"…":"Buscando nas contas…");else if(por("ok").length)partes.push("Busca completa em "+inboxJuntar(por("ok"))+".");
      if(por("cache").length)partes.push(inboxJuntar(por("cache"))+": só nas mensagens já sincronizadas.");
      if(por("erro").length)partes.push("Não foi possível buscar em "+inboxJuntar(por("erro"))+" agora.");
      txt=partes.join(" ")||"Busca nas mensagens sincronizadas."}
    return h("p",{class:"inb-busca-estado"+(inboxBuscando()?" inb-busca-estado--ativa":""),role:"status","aria-live":"polite",text:txt})}
  /* histórico com um contato: tocar no remetente da mensagem */
  function inboxBtnContato(m){var b=h("button",{type:"button",class:"inb-de-nome",title:"Ver as conversas com "+m.remetente,"aria-label":m.remetente+". Ver as conversas com este contato"},h("b",{text:m.remetente}),inboxIco("pessoa","inb-de-nome-ico"));
    b.onclick=function(){inboxIrContato(m.endereco,m.remetente)};return b}
  function inboxIrContato(endereco,nome){var e=String(endereco||"").toLowerCase().trim();if(!e||INBX.lote)return;
    inboxSelLimpar();INBX.vista=null;INBX.contato={endereco:e,nome:nome&&nome!==endereco?String(nome).slice(0,120):""};INBX.busca="";INBX.buscaProv=null;INBX.categoria=null;INBX.filtro="todas";INBX.gerenciar=false;INBX.painel="lista";INBX.msg=null;INBX.leit=null;INBX.menuMais=null;
    inboxBuscaRemotaAgendar();inboxDesenhar()}
  function inboxContatoCartao(ms){
    var C=INBX.contato,r=NUCLEO.inbResumoContato(ms,C.endereco),nome=C.nome||C.endereco,box=h("div",{class:"inb-contato",role:"region","aria-label":"Conversas com "+nome});
    var fechar=h("button",{type:"button",class:"inb-contato-fechar","aria-label":"Fechar o histórico",title:"Fechar"},inboxIco("fechar"));fechar.onclick=function(){INBX.contato=null;INBX.buscaProv=null;INB_BR_T++;inboxDesenhar()};
    box.appendChild(h("div",{class:"inb-contato-topo"},h("span",{class:"inb-avatar inb-avatar--g","aria-hidden":"true",text:NUCLEO.inbIniciais(nome)}),h("span",{class:"inb-contato-txt"},h("b",{text:nome}),h("span",{class:"inb-contato-end",text:C.endereco})),fechar));
    if(r.total)box.appendChild(h("p",{class:"inb-contato-resumo"},h("span",{text:NUCLEO.inbPlural(r.recebidas,"recebida","recebidas")+" · "+NUCLEO.inbPlural(r.enviadas,"enviada","enviadas")+(r.primeira?" · desde "+NUCLEO.inbMesAno(r.primeira):"")}),
      h("span",{class:"inb-contato-contas"},r.contas.map(function(id){var c=inboxContaPorId(id);return c?inboxMarcaConta(c):null}))));
    var acoes=h("div",{class:"inb-contato-acoes"}),esc=rkBtn("sec","Escrever");esc.onclick=function(){inboxCompor("novo");var X=INBX.compor;if(X&&X.modo==="novo"){X.para=C.endereco;inboxDeSugerir();inboxDesenhar()}};
    if(!inboxPodeEnviar())esc.setAttribute("aria-disabled","true");acoes.appendChild(esc);
    if(ms.length){var pdf=rkBtn("sec","PDF do histórico");pdf.onclick=function(){inboxPdfIniciar(NUCLEO.inbOrdenar(ms).slice(0,NUCLEO.INB_PDF_MAX).reverse(),"Conversas com "+nome)};acoes.appendChild(pdf)}
    box.appendChild(acoes);return box}
  /* marcas da linha: a mesma mensagem em outra conta (só marca) e, na busca, a pasta onde ela está */
  function inboxDupLinha(m){var o=INBX._dup&&INBX._dup[m.id];if(!o||!o.length)return null;
    var cs=o.map(inboxContaPorId).filter(Boolean);if(!cs.length)return null;
    return h("span",{class:"inb-dup",title:"A mesma mensagem também está em "+inboxJuntar(cs.map(NUCLEO.inbRotuloConta))},h("span",{text:"Também em"}),cs.map(function(c){return inboxMarcaConta(c,"inb-conta-marca--linha")}))}
  function inboxPastaLinha(m){if(!INBX.busca&&!INBX.contato)return null;var p=INBX.pastas.filter(function(x){return x.id===m.pasta_id})[0];if(!p||p.uso==="entrada")return null;
    return h("span",{class:"inb-pasta-marca"},inboxIco(p.uso),h("span",{text:p.nome_exibicao||p.nome_externo}))}
  /* todas as mensagens do cache (fora da Lixeira e do Spam), já como linhas: base da conversa */
  function inboxLinhasTodas(){var ids=NUCLEO.inbPastasDaBusca(INBX.pastas,null),l=[];INBX.msgs.forEach(function(r){if(r.pasta_id&&ids[r.pasta_id]){var x=NUCLEO.inbLinhaMensagem(r);if(x)l.push(x)}});return l}
  /* PDF: o texto de cada mensagem é lido na hora (uma por vez, como ao abrir), montado numa folha de impressão e salvo pelo "Imprimir" do aparelho (no iPhone, Salvar em Arquivos). Nada é guardado no RAC. */
  function inboxPdfIniciar(lista,titulo){
    lista=NUCLEO.inbSemCopias(lista).slice(0,NUCLEO.INB_PDF_MAX);if(!lista.length||INBX.pdf||INBX.demo)return;
    var P={titulo:String(titulo||"Mensagens").slice(0,200),total:lista.length,feitos:0,itens:[],parar:false};INBX.pdf=P;inboxDesenhar();
    var passo=function(i){if(INBX.pdf!==P)return;
      if(P.parar){INBX.pdf=null;inboxDesenhar();return}
      if(i>=lista.length){INBX.pdf=null;inboxDesenhar();inboxPdfMostrar(P);return}
      var m=lista[i],L=INBX.leit,ja=L&&L.id===m.id&&L.estado==="ok"?Promise.resolve(L.dados):inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid});
      ja.then(function(r){P.itens.push({m:m,d:r&&r.ok?r:null});P.feitos=i+1;if(INBX.pdf===P)inboxDesenhar();passo(i+1)},function(){P.itens.push({m:m,d:null});P.feitos=i+1;passo(i+1)})};
    passo(0)}
  function inboxPdfBarra(){var P=INBX.pdf,c=rkBtn("sec",P.parar?"Cancelando…":"Cancelar");c.onclick=function(){P.parar=true;inboxDesenhar()};if(P.parar)c.setAttribute("disabled","disabled");
    return h("div",{class:"inb-desfazer inb-pdf-prog",role:"status","aria-live":"polite"},h("span",{class:"inb-desfazer-txt",text:"Preparando o PDF: "+Math.min(P.feitos+1,P.total)+" de "+P.total+"…"}),c)}
  function inboxPdfMostrar(P){
    var ant=document.getElementById("impressao");if(ant&&ant.parentNode)ant.parentNode.removeChild(ant);
    var rot=function(l){return (l||[]).map(NUCLEO.inbRotuloEnd).join(", ")},campo=function(r,v){return v?h("div",{class:"inb-pdf-campo"},h("dt",{text:r}),h("dd",{text:v})):null};
    var doc=h("div",{class:"inb-pdf-doc"},h("header",{class:"inb-pdf-cab"},h("p",{class:"inb-pdf-marca",text:"RAC Inbox"}),h("h1",{text:P.titulo}),h("p",{class:"inb-pdf-sub",text:NUCLEO.inbPlural(P.itens.length,"mensagem","mensagens")+" · gerado em "+NUCLEO.inbDataCompleta(new Date().toISOString())})));
    P.itens.forEach(function(x){var m=x.m,d=x.d,c=inboxContaPorId(m.conta_id),pa=INBX.pastas.filter(function(p){return p.id===m.pasta_id})[0],anx=d?d.anexos.filter(function(a){return !a.inline}).map(function(a){return a.nome||"(sem nome)"}):[];
      doc.appendChild(h("article",{class:"inb-pdf-msg"},h("h2",{text:m.assunto}),
        h("dl",{class:"inb-pdf-campos"},campo("De",d&&d.de?NUCLEO.inbRotuloEnd(d.de):m.remetente+(m.endereco?" <"+m.endereco+">":"")),campo("Para",d?rot(d.para):(m.para||[]).join(", ")),campo("Cc",d?rot(d.cc):""),campo("Data",NUCLEO.inbDataCompleta(m.recebida)),
          campo("Conta",c?NUCLEO.inbRotuloConta(c)+" · "+c.endereco:""),campo("Pasta",pa?(pa.nome_exibicao||pa.nome_externo):""),campo("Anexos",anx.join(", "))),
        d?h("div",{class:"inb-pdf-texto",text:NUCLEO.inbPdfCorpo(d.texto)||"(sem texto)"}):h("p",{class:"inb-pdf-erro",text:"Não foi possível ler o texto desta mensagem agora."}),
        d&&d.truncado?h("p",{class:"inb-pdf-erro",text:"O texto foi cortado por ser muito longo."}):null))});
    var tituloAnt=document.title,id=0,fechar=rkBtn("sec","Fechar"),imp=rkBtn("pri","Salvar PDF"),dica=h("span",{class:"inb-pdf-dica",role:"status",text:"Salvar PDF gera o arquivo; no iPhone, escolha Salvar em Arquivos."});
    var w=h("div",{id:"impressao",class:"inb-pdf"},h("div",{class:"impbar inb-pdf-barra"},dica,h("span",{class:"inb-pdf-botoes"},imp,fechar)),doc);
    var sair=function(){if(w.parentNode)w.parentNode.removeChild(w);document.documentElement.classList.remove("imprimindo");document.title=tituloAnt;if(id&&typeof camadaFechar==="function")camadaFechar(id);id=0};
    fechar.onclick=sair;imp.onclick=function(){inboxPdfSalvar(P,dica)};
    document.body.appendChild(w);document.documentElement.classList.add("imprimindo");document.title=NUCLEO.inbNomePdf("mensagens",P.titulo);try{window.scrollTo(0,0)}catch(e){}
    if(typeof camadaAbrir==="function")id=camadaAbrir(function(){id=0;sair()})}
  /* Correção do Lote 2: o arquivo PDF é gerado no aparelho (NUCLEO.inbPdfGerar) e vai para o Compartilhar do sistema (no iPhone: Salvar em Arquivos);
     sem Compartilhar com arquivo, baixa. A impressão do navegador não funciona no app da tela de início do iPhone. Gera na hora do toque (o Compartilhar exige o gesto). */
  function inboxPdfDados(P){
    var rot=function(l){return (l||[]).map(NUCLEO.inbRotuloEnd).join(", ")};
    return {titulo:P.titulo,sub:NUCLEO.inbPlural(P.itens.length,"mensagem","mensagens")+" · gerado em "+NUCLEO.inbDataCompleta(new Date().toISOString()),
      itens:P.itens.map(function(x){var m=x.m,d=x.d,c=inboxContaPorId(m.conta_id),pa=INBX.pastas.filter(function(p){return p.id===m.pasta_id})[0],anx=d?d.anexos.filter(function(a){return !a.inline}).map(function(a){return a.nome||"(sem nome)"}):[];
        return {assunto:m.assunto,campos:[["De",d&&d.de?NUCLEO.inbRotuloEnd(d.de):m.remetente+(m.endereco?" <"+m.endereco+">":"")],["Para",d?rot(d.para):(m.para||[]).join(", ")],["Cc",d?rot(d.cc):""],["Data",NUCLEO.inbDataCompleta(m.recebida)],
            ["Conta",c?NUCLEO.inbRotuloConta(c)+" · "+c.endereco:""],["Pasta",pa?(pa.nome_exibicao||pa.nome_externo):""],["Anexos",anx.join(", ")]],
          texto:d?(d.texto||"(sem texto)"):"",avisos:d?(d.truncado?["O texto foi cortado por ser muito longo."]:[]):["Não foi possível ler o texto desta mensagem agora."]}})}}
  function inboxPdfSalvar(P,dica){
    var nome=NUCLEO.inbNomePdf("mensagens",P.titulo)+".pdf",bytes,arq=null;
    try{bytes=NUCLEO.inbPdfBytes(NUCLEO.inbPdfGerar(NUCLEO.inbPdfBlocos(inboxPdfDados(P))))}catch(e){logErro("inbox",e);dica.textContent="Não consegui gerar o PDF. Tente de novo.";return}
    var baixar=function(){try{var url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"})),a=document.createElement("a");a.href=url;a.download=nome;a.rel="noopener";document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(url)},60000);dica.textContent="PDF gerado: "+nome}catch(e){logErro("inbox",e);dica.textContent="Não consegui salvar o PDF neste aparelho."}};
    try{if(typeof File==="function")arq=new File([bytes],nome,{type:"application/pdf"})}catch(e){arq=null}
    if(arq&&navigator.share&&navigator.canShare&&navigator.canShare({files:[arq]})){
      navigator.share({files:[arq],title:P.titulo}).then(function(){dica.textContent="PDF pronto: "+nome},function(e){if(e&&e.name==="AbortError")return;baixar()});return}
    baixar()}
  function inboxVazio(icone,titulo,texto,acoes){return h("div",{class:"inb-vazio"},inboxIco(icone,"inb-vazio-ico"),h("b",{text:titulo}),h("p",{text:texto}),acoes||null)}
  function inboxLista(){
    var col=h("section",{class:"inb-mensagens","aria-label":"Mensagens"}),cont=inboxContaAtual(),tit=INBX.contato?"Conversas":INBX.conta==="todas"?(INBX.uni==="arquivo"?"Arquivadas":"Caixa de entrada"):(cont?cont.apelido:"Conta"),ms=inboxMensagens();
    INBX._dup=!INBX.demo&&INBX.contas.length>1?NUCLEO.inbDuplicadas(INBX.msgs.map(NUCLEO.inbLinhaMensagem).filter(Boolean)):{};   /* Evolução Lote 2: a mesma mensagem em mais de uma conta */
    var cab=h("div",{class:"inb-cabeca"}),topo=h("div",{class:"inb-lista-topo"}),barra=h("div",{class:"inb-barra"}),menu=h("button",{type:"button",class:"inb-topo-btn inb-so-movel","aria-label":"Caixas"},inboxIco("menu"));menu.onclick=function(){INBX.painel="caixas";inboxDesenhar()};
    topo.appendChild(barra);barra.appendChild(menu);
    topo.appendChild(h("div",{class:"inb-lista-tit"},h("h2",{class:"inb-titulo",text:tit}),h("div",{class:"inb-sub-linha"},h("span",{class:"inb-sub",text:(INBX.demo||ms.length?ms.length+(ms.length===1?" mensagem":" mensagens")+" · "+NUCLEO.inbNaoLidas(ms)+" não lidas":(cont?cont.endereco:"Todas as contas"))+(INBX.autoRodando?" · atualizando…":INBX.atualizadoEm&&!INBX.demo?" · atualizado às "+NUCLEO.inbHora(INBX.atualizadoEm):"")}),cont&&!INBX.demo?inboxProvTag(cont):null)));
    /* Sincronizar fica SEMPRE no cabeçalho (com o serviço publicado e alguma conta cadastrada): na Caixa unificada sincroniza todas as contas que leem; numa conta, a conta aberta. Sem conta que leia (Outlook, sem conexão), o botão
       continua à vista, inativo, e o toque explica por quê. */
    if(!INBX.demo&&INBS.publicado&&INBX.contas.length){
      var alvoS=inboxContasSincronizaveis(),sinc=h("button",{type:"button",class:"inb-topo-btn inb-topo-sinc","aria-label":INBX.sinc?"Sincronizando":"Sincronizar",title:alvoS.length?"Sincronizar agora":"Nada para sincronizar nesta caixa"},inboxIco("atualizar"),h("span",{class:"inb-topo-sinc-txt",text:INBX.sinc?"Sincronizando…":"Sincronizar"}));
      if(INBX.sinc){sinc.setAttribute("disabled","disabled");sinc.setAttribute("aria-busy","true")}
      if(alvoS.length)sinc.onclick=inboxSincronizar;
      else{sinc.setAttribute("aria-disabled","true");sinc.onclick=function(){var pv=cont&&NUCLEO.inbProvedor(cont.provedor);INBX.aviso={tipo:"info",t:pv&&!pv.leitura?"A leitura de e-mails do "+pv.nome+" ainda não foi liberada no Inbox.":"Conecte a conta em Gerenciar contas para sincronizar."};inboxDesenhar()}}
      barra.appendChild(sinc)}
    var novaTopo=h("button",{type:"button",class:"inb-topo-btn inb-so-movel inb-topo-nova","aria-label":"Nova mensagem",title:inboxPodeEnviar()?"Nova mensagem":"Conecte uma conta para escrever"},inboxIco("nova"));novaTopo.onclick=function(){inboxCompor("novo")};if(!inboxPodeEnviar())novaTopo.setAttribute("aria-disabled","true");barra.appendChild(novaTopo);cab.appendChild(topo);
    if(!INBX.demo&&INBS.publicado){var semAut=NUCLEO.inbContasSemAutorizacao(INBX.contas,INBX.cred);if(semAut.length)cab.appendChild(inboxAlertaAutorizacao(semAut))}
    if(INBX.contato)cab.appendChild(inboxContatoCartao(ms));   /* Evolução Lote 2: histórico com um contato */
    else{if(!INBX.demo&&INBX.contas.length>1)cab.appendChild(inboxChipsContas());   /* Lote 1: troca de caixa em um toque (iPhone) */
      if(INBX.demo||INBX.contas.length)cab.appendChild(inboxBusca())}   /* sem conta não há o que buscar */
    if(!INBX.demo&&INBX.busca&&!INBX.contato){var bnc=inboxBuscaChips();if(bnc)cab.appendChild(bnc)}   /* Evolução Lote 5 */
    if(!INBX.demo&&(INBX.busca||INBX.contato))cab.appendChild(inboxBuscaEstado());
    var filt=inboxFiltros();
    if(!INBX.demo&&ms.length&&!INBX.selModo){var se=h("button",{type:"button",class:"inb-pilula inb-pilula--sel",text:"Selecionar"});se.onclick=function(){INBX.selModo=true;inboxDesenhar()};filt.appendChild(se)}
    cab.appendChild(filt);
    var catAt=INBX.categoria&&!INBX.demo?NUCLEO.inbCatDefs(inboxCats()).filter(function(d){return d.id===INBX.categoria})[0]:null;
    if(INBX.categoria&&!catAt)INBX.categoria=null;
    if(INBX.escolherCat&&!INBX.demo){var fc=INBX.categoria,fm=INBX.marcador;INBX.categoria=null;INBX.marcador=null;var base=inboxMensagens();INBX.categoria=fc;INBX.marcador=fm;cab.appendChild(inboxEscolherCategoria(base))}
    if(catAt){var limpa=h("button",{type:"button",class:"inb-link",text:"Mostrar todas","aria-label":"Tirar o filtro da categoria "+catAt.nome});limpa.onclick=function(){INBX.categoria=null;inboxDesenhar()};
      cab.appendChild(h("div",{class:"inb-cat-filtro",role:"status"},h("span",{text:"Categoria:"}),inboxCatChip(catAt),limpa))}
    if(INBX.marcador&&!INBX.demo){var mk=INBX.marcador,lm=h("button",{type:"button",class:"inb-link",text:"Mostrar todas","aria-label":"Tirar o filtro "+mk.nome});lm.onclick=function(){INBX.marcador=null;inboxDesenhar()};
      cab.appendChild(h("div",{class:"inb-cat-filtro",role:"status"},h("span",{text:mk.tipo==="categoria"?"Categoria do Outlook:":mk.tipo==="aba"?"Aba do Gmail:":"Marcador do Gmail:"}),inboxMarcChip(mk),lm))}
    if(INBX.selModo&&!INBX.demo)cab.appendChild(inboxSelBarra(ms));
    col.appendChild(cab);
    if(ms.length){var l=h("div",{class:"inb-linhas",role:"list"});
      NUCLEO.inbAgrupar(ms).forEach(function(g){l.appendChild(h("h3",{class:"inb-data",text:g.rotulo}));g.itens.forEach(function(m){l.appendChild(inboxLinha(m))})});col.appendChild(l)}
    else if(INBX.contato)col.appendChild(inboxVazio("pessoa",inboxBuscando()?"Procurando conversas…":"Nenhuma conversa encontrada",inboxBuscando()?"Buscando as mensagens com "+(INBX.contato.nome||INBX.contato.endereco)+" nas contas.":"Nenhuma mensagem com "+INBX.contato.endereco+" nas contas (fora da Lixeira e do Spam)."));
    else if(INBX.busca)col.appendChild(inboxVazio("buscar",inboxBuscando()?"Buscando…":"Nada encontrado",inboxBuscando()?"Procurando “"+INBX.busca.slice(0,60)+"” nas contas.":inboxBuscaVazioTxt()));
    else if(INBX.demo)col.appendChild(inboxVazio("caixa","Nada neste filtro","Nenhuma mensagem de exemplo corresponde a este filtro."));
    else if(!INBX.contas.length)col.appendChild(inboxVazio("caixa","Nenhuma conta cadastrada","Adicione a sua conta do iCloud para começar, ou veja o exemplo da interface."));
    else if(cont&&INBX.cred[cont.id]!=="ativa"){var gc=rkBtn("pri","Gerenciar contas");gc.onclick=inboxAbrirGerenciar;col.appendChild(inboxVazio("cadeado","Esta caixa ainda não foi lida","Conecte a conta em Gerenciar contas para o RAC poder ler esta caixa. Sem conexão, o RAC não sabe quantas mensagens existem: ela não está vazia, está sem leitura.",gc))}
    else if(!cont&&INBX.uni==="arquivo"){var sa=INBS.publicado&&inboxContasSincronizaveis().length?rkBtn("pri",INBX.sinc?"Sincronizando…":"Sincronizar Arquivadas"):null;if(sa){sa.onclick=inboxSincronizar;if(INBX.sinc){sa.setAttribute("disabled","disabled");sa.setAttribute("aria-busy","true")}}
      col.appendChild(inboxVazio("arquivo","Nenhuma mensagem arquivada sincronizada",INBX.sinc?"Trazendo as mensagens arquivadas de cada conta…":"Toque em Sincronizar para trazer as mensagens mais recentes do Arquivo de cada conta.",sa))}
    else if(INBX.msgs.length&&NUCLEO.inbFiltrar(inboxMensagensSemFiltro(),"todas").length)col.appendChild(inboxVazio("caixa","Nada neste filtro","Nenhuma mensagem sincronizada corresponde a este filtro."));
    else{var sy=INBS.publicado&&inboxContasSincronizaveis().length?rkBtn("pri",INBX.sinc?"Sincronizando…":"Sincronizar agora"):null;
      if(sy){sy.onclick=inboxSincronizar;if(INBX.sinc){sy.setAttribute("disabled","disabled");sy.setAttribute("aria-busy","true")}}
      col.appendChild(inboxVazio("caixa","Nenhuma mensagem sincronizada ainda",cont?"Toque em Sincronizar para trazer as mensagens mais recentes. O RAC guarda só o cabeçalho; o texto e os anexos são lidos na hora de abrir.":"Escolha uma conta conectada e sincronize. Nada aqui é exemplo nem simulação.",sy))}
    return col}
  /* aviso no topo da lista: conta que perdeu a autorização sai da rotina; um botão por conta reconecta (OAuth abre o Google/Microsoft; iCloud abre o formulário da senha de app) */
  function inboxAlertaAutorizacao(l){var ac=h("div",{class:"inb-aut-acoes"});
    l.forEach(function(c){var pv=NUCLEO.inbProvedor(c.provedor),oauth=!!(pv&&pv.oauth),b=rkBtn("pri",(l.length>1?"Reconectar "+(c.apelido||"conta"):"Reconectar"),{"aria-label":"Reconectar "+(c.apelido||c.endereco)});
      if(oauth&&INBX.credOcupado)b.setAttribute("disabled","disabled");
      b.onclick=function(){if(oauth)inboxOAuthIniciar(c);else{inboxAbrirGerenciar();INBX.credForm=c.id;INBX.credErros={};inboxDesenhar()}};ac.appendChild(b)});
    var e=rkEstado("erro",NUCLEO.inbFraseSemAutorizacao(l),ac);e.className+=" inb-aut";return e}
  /* "● Gmail": o provedor e o estado da conta aberta, à direita do subtítulo */
  function inboxProvTag(c){var pv=NUCLEO.inbProvedor(c.provedor),ec=NUCLEO.inbEstadoConta(c,INBX.cred[c.id]||"ausente");return h("span",{class:"inb-prov-tag",title:ec.rotulo},h("i",{class:"inb-ponto inb-ponto--"+ec.tipo,"aria-hidden":"true"}),pv?pv.nome.split(" ")[0]:c.provedor)}
  function inboxMensagensSemFiltro(){var f=INBX.filtro,b=INBX.busca;INBX.filtro="todas";INBX.busca="";var l=inboxMensagens();INBX.filtro=f;INBX.busca=b;return l}
  /* ---- conexão da conta: a credencial no cofre (estado, conectar, substituir, desconectar) ---- */
  /* Gmail e Outlook (I4): conexão por OAuth 2.0. O navegador só recebe a URL do provedor; o código volta ao site (OAUTH_RETORNO, app.js) e vai à função, que troca pelo token e guarda só o refresh token no cofre. Nada de senha, token ou segredo aqui. */
  function inboxOAuthIniciar(c){
    if(INBX.credOcupado)return;INBX.credOcupado=true;INBX.aviso=null;inboxDesenhar();
    inboxChamar("oauth_iniciar",{conta_id:c.id}).then(function(r){
      if(r.ok){window.location.assign(r.url);return}   /* sai do RAC para o Google/Microsoft; ao voltar, inboxOAuthConcluir */
      INBX.credOcupado=false;INBX.aviso={tipo:"erro",t:NUCLEO.inbErroTexto(r.erro)};inboxDesenhar()})}
  function inboxOAuthConcluir(){
    var ret=typeof OAUTH_RETORNO!=="undefined"?OAUTH_RETORNO:null;if(!ret||ret.drive)return Promise.resolve();   /* o do Google Drive é da Segurança */
    OAUTH_RETORNO=null;   /* uso único: o código não fica na memória */
    if(ret.erro||!ret.code){INBX.aviso={tipo:"erro",t:"A autorização foi cancelada ou recusada no provedor. Nada foi conectado."};inboxDesenhar();return Promise.resolve()}
    INBX.aviso={tipo:"info",t:"Concluindo a conexão…"};inboxDesenhar();
    return inboxChamar("oauth_concluir",{state:ret.state,code:ret.code}).then(function(r){
      INBX.aviso=r.ok?{tipo:"ok",t:"Conta conectada. A autorização ficou guardada no cofre do servidor."}:{tipo:"erro",t:NUCLEO.inbErroTexto(r.erro)};return r.ok?inboxLer():null}).then(inboxDesenhar)}
  /* Opções da conexão do iCloud (provas do envio e preferências da rotina), abertas pelo ⋯ do cartão em Gerenciar contas. Substituir a senha e desconectar são os botões do próprio cartão (sem duplicar). */
  function inboxOpcoesIcloud(c){
    var ent=INBX.pastas.filter(function(p){return p.conta_id===c.id&&p.uso==="entrada"})[0],sy=ent&&INBX.sincs[ent.id],box=h("div",{class:"inb-conexao inb-conexao--compacta"}),
      op=h("div",{class:"inb-conexao-opcoes",role:"group","aria-label":"Opções da conexão"}),
      bProva=h("button",{type:"button",class:"inb-link",text:INBX.testandoSmtp===c.id?"Testando envio…":"Testar envio (SMTP)"}),bProvaMail=h("button",{type:"button",class:"inb-link",text:"Testar envio com e-mail de teste"});
    bProva.onclick=function(){inboxProvaSmtp(c,false)};bProvaMail.onclick=function(){inboxProvaSmtp(c,true)};if(INBX.testandoSmtp){bProva.setAttribute("disabled","disabled");bProvaMail.setAttribute("disabled","disabled")}
    op.appendChild(bProva);op.appendChild(bProvaMail);box.appendChild(op);
    if("sync_auto" in c){   /* só com a 054 aplicada */
      box.appendChild(inboxOpcao(c,"sync_auto","Sincronizar automaticamente a cada 10 minutos (no servidor, com o RAC aberto ou fechado)"));
      box.appendChild(h("p",{class:"inb-nota",text:(sy&&sy.origem==="agenda"?"A última sincronização foi feita pela rotina do servidor. ":"A rotina do servidor ainda não sincronizou esta conta. ")+"O aviso mostra o assunto e o remetente (nunca o texto do e-mail) e abre a mensagem; chega neste aparelho se as notificações estiverem ativadas em Sistema."}))}
    box.appendChild(h("p",{class:"inb-nota",text:"A senha fica cifrada no cofre do servidor e não volta ao navegador."}));return box}
  function inboxFormCredencial(c){
    var E=INBX.credErros,usu=h("input",{class:"rac-campo-entrada",id:"inb-cred-usuario",type:"email",autocomplete:"off",autocapitalize:"off",spellcheck:"false","aria-label":"E-mail do ID Apple","aria-invalid":E.usuario?"true":null}),
      sen=h("input",{class:"rac-campo-entrada",id:"inb-cred-senha",type:"password",autocomplete:"off",autocapitalize:"off",spellcheck:"false",placeholder:"abcd-efgh-ijkl-mnop","aria-label":"Senha específica de app","aria-invalid":E.senha_app?"true":null});
    usu.value=c.endereco;
    var enviar=rkBtn("pri","Guardar no cofre"),cancelar=rkBtn("ter","Cancelar");cancelar.onclick=function(){INBX.credForm=null;INBX.credErros={};inboxDesenhar()};
    enviar.onclick=function(){
      var login=document.getElementById("inb-cred-usuario").value,campo=document.getElementById("inb-cred-senha"),senha=campo.value;
      campo.value="";   /* o campo é limpo na hora: a senha só existe nesta variável local, até o envio */
      var v=NUCLEO.inbCredencialValida({usuario:login,senha:senha});senha=null;
      if(!v.ok){INBX.credErros=v.erros;inboxDesenhar();return}
      INBX.credOcupado=true;enviar.setAttribute("disabled","disabled");enviar.setAttribute("aria-busy","true");
      var entrada={conta_id:c.id,usuario:v.usuario,senha_app:v.senha};
      inboxChamar("credencial_guardar",entrada).then(function(r){entrada=null;INBX.credOcupado=false;
        if(r.ok){INBX.credForm=null;INBX.credErros={};INBX.aviso={tipo:"ok",t:"Credencial guardada no cofre. Ela não volta ao navegador. Toque em Sincronizar para ler a caixa."};return inboxLer()}
        INBX.credErros={geral:NUCLEO.inbErroTexto(r.erro)}}).then(inboxDesenhar)};
    return h("div",{class:"inb-form"},
      h("div",{class:"rac-campo"+(E.usuario?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":"inb-cred-usuario",text:"E-mail do ID Apple"}),usu,E.usuario?h("span",{class:"rac-campo-ajuda",text:"✗ "+E.usuario}):null),
      h("div",{class:"rac-campo"+(E.senha_app?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":"inb-cred-senha",text:"Senha específica de app"}),sen,
        h("span",{class:"rac-campo-ajuda",text:E.senha_app?"✗ "+E.senha_app:"No site da sua conta Apple, em Segurança, gere uma \"senha específica de app\". Nunca use a senha principal da conta Apple."})),
      E.geral?h("p",{class:"inb-erro",role:"alert",text:"✗ "+E.geral}):null,
      h("p",{class:"rac-t-legenda",text:"Enviada uma vez, por conexão segura, e guardada cifrada no cofre do servidor. Não fica neste aparelho nem volta para cá."}),
      h("div",{class:"inb-conexao-acoes"},enviar,cancelar))}
  function inboxRemoverCredencial(c){
    if(!window.confirm("Remover a credencial guardada desta conta? A caixa de e-mail em si não é tocada, mas o RAC deixa de conseguir lê-la até você conectar de novo."))return;
    inboxChamar("credencial_remover",{conta_id:c.id}).then(function(r){
      INBX.aviso=r.ok?{tipo:"ok",t:"Credencial removida do cofre. A conta ficou desconectada."}:{tipo:"erro",t:NUCLEO.inbErroTexto(r.erro)};return r.ok?inboxLer():null}).then(inboxDesenhar)}
  /* ---- leitura: cabeçalho, corpo e anexos; no iPhone é uma tela própria com barra de ações embaixo ---- */
  function inboxLeitura(){
    if(INBX.compor)return inboxComposicao();
    var art=h("article",{class:"inb-leitura","aria-label":"Leitura"}),m=INBX.demo?(window.INBOX_DEMO?window.INBOX_DEMO.filter(function(x){return x.id===INBX.msg})[0]:null):(INBX.msg?inboxLinhaPorId(INBX.msg):null);
    var topo=h("div",{class:"inb-leitura-topo"}),v=h("button",{type:"button",class:"inb-voltar"},"Mensagens");v.onclick=function(){INBX.painel="lista";INBX.msg=null;inboxDesenhar()};topo.appendChild(v);
    var acoes=h("div",{class:"inb-acoes",role:"toolbar","aria-label":"Ações da mensagem"});
    var pronta=!INBX.demo&&m&&INBX.leit&&INBX.leit.id===m.id&&INBX.leit.estado==="ok"&&INBX.cred[m.conta_id]==="ativa"&&INBS.publicado;
    var ehRascunho=!!(m&&INBX.pastas.some(function(p){return p.id===m.pasta_id&&p.uso==="rascunhos"}));
    if(typeof capContexto==="function")capContexto(m&&!ehRascunho&&!INBX.demo?"mensagem":null,m&&m.id,m&&(m.assunto||"(sem assunto)"),"inbox");   /* Central de Ações do +: Responder e Guardar na Caixa desta mensagem */   /* Lote 7: na pasta Rascunhos a ação é continuar o rascunho */
    if(ehRascunho){var bEd=inboxBtnAcao("nova","Editar rascunho",pronta?function(){inboxEditarRascunho(m)}:null);bEd.setAttribute("data-acao","editar_rascunho");acoes.appendChild(bEd)}
    else [["responder","Responder","responder"],["todos","Responder a todos","responder_todos"],["encaminhar","Encaminhar","encaminhar"]].forEach(function(a){acoes.appendChild(inboxBtnAcao(a[0],a[1],pronta?function(){inboxCompor(a[2],m)}:null))});
    var org=!INBX.demo&&m&&INBX.cred[m.conta_id]==="ativa"&&INBS.publicado&&NUCLEO.inbProvedorEscreve((INBX.contas.filter(function(c){return c.id===m.conta_id})[0]||{}).provedor)?NUCLEO.inbAcoesDisponiveis(m,INBX.pastas,!!INBX.semMover[m.conta_id],!!INBX.semSinal[m.conta_id]):null;   /* I3.2: só mensagem real de conta conectada */
    var bArq=inboxBtnOrg("arquivo","Arquivar",org&&org.arquivar,function(){inboxOrganizar(m,"arquivar")}),bLix=inboxBtnOrg("lixo","Excluir",org&&org.excluir,function(){inboxOrganizar(m,"excluir")}),
      bMais=inboxBtnOrg("mais","Mais",org?{ok:true}:null,function(){INBX.menuMais=INBX.menuMais===m.id?null:m.id;INBX.menuPasta=false;inboxDesenhar()});
    var aSin=m&&m.sinalizada?"remover_sinal":"sinalizar",bSin=inboxBtnOrg("estrela",m&&m.sinalizada?"Remover estrela":"Marcar com estrela",org&&org[aSin],function(){inboxOrganizar(m,aSin)});
    bSin.setAttribute("data-acao",aSin);bSin.setAttribute("aria-pressed",m&&m.sinalizada?"true":"false");if(m&&m.sinalizada)bSin.className+=" inb-btn-ico--estrela";
    bArq.setAttribute("data-acao","arquivar");bLix.setAttribute("data-acao","excluir");
    if(INBX.acao&&INBX.acao.id===(m&&m.id)){var bb=INBX.acao.acao==="arquivar"?bArq:INBX.acao.acao==="excluir"?bLix:INBX.acao.acao===aSin?bSin:bMais;bb.setAttribute("aria-busy","true")}
    if(org){bMais.setAttribute("aria-haspopup","menu");bMais.setAttribute("aria-expanded",INBX.menuMais===m.id?"true":"false")}
    acoes.appendChild(bSin);acoes.appendChild(bArq);acoes.appendChild(bLix);acoes.appendChild(bMais);topo.appendChild(acoes);art.appendChild(topo);
    if(org&&INBX.menuMais===m.id)art.appendChild(inboxMenuMais(m,org));
    if(INBX.acao&&m&&INBX.acao.id===m.id)art.appendChild(h("p",{class:"inb-nota inb-andamento",role:"status","aria-live":"polite",text:"Aguardando a confirmação do iCloud… A lista só muda depois dela."}));
    if(!m){art.appendChild(inboxVazio("caixa","Nenhuma mensagem selecionada","Escolha uma mensagem na lista para ler."));return art}
    var corpo=h("div",{class:"inb-leitura-corpo"});
    corpo.appendChild(h("h2",{class:"inb-leitura-assunto",text:m.assunto}));
    corpo.appendChild(h("div",{class:"inb-de"},h("span",{class:"inb-avatar inb-avatar--g","aria-hidden":"true",text:NUCLEO.inbIniciais(m.remetente)}),h("span",{class:"inb-de-txt"},!INBX.demo&&m.endereco?inboxBtnContato(m):h("b",{text:m.remetente}),h("span",{class:"inb-de-end",text:m.endereco}),
      h("span",{class:"inb-de-para",text:"Para: "+(m.para||["você"]).join(", ")}),!INBX.demo&&inboxContaPorId(m.conta_id)?h("span",{class:"inb-de-conta"},h("span",{text:"Na conta "}),inboxMarcaConta(inboxContaPorId(m.conta_id))):null),h("span",{class:"inb-de-data",text:NUCLEO.inbDataCompleta(m.recebida)})));
    var lmc=inboxMarcadoresNaLeitura(m);if(lmc)corpo.appendChild(lmc);   /* Evolução Lote 4 */
    if(!ehRascunho){var plt=inboxPrioLeitura(m);if(plt)corpo.appendChild(plt)}   /* Evolução Lote 5 */
    if(!ehRascunho){var ctx=inboxContextoCartao(m);if(ctx)corpo.appendChild(ctx)}   /* Evolução Lote 6 */
    if(!INBX.demo&&isOwner())corpo.appendChild(inboxGuardarCaixa(m));
    if(!INBX.demo&&isOwner()&&!ehRascunho&&INBX.leit&&INBX.leit.id===m.id&&INBX.leit.estado==="ok"){var iab=inboxIaBarra(m);if(iab)corpo.appendChild(iab)}   /* Evolução Lote 3: IA só no clique */
    if(!INBX.demo)corpo.appendChild(inboxCorpoReal(m));
    else corpo.appendChild(h("div",{class:"inb-texto"},m.corpo.map(function(p){return h("p",{text:p})})));
    if(INBX.demo&&m.anexos&&m.anexos.length)corpo.appendChild(h("div",{class:"inb-anexos"},h("span",{class:"inb-grupo",text:m.anexos.length+(m.anexos.length===1?" anexo":" anexos")}),
      m.anexos.map(function(n){return h("span",{class:"inb-arquivo"},h("span",{class:"inb-arquivo-tipo",text:n.tipo}),h("span",{class:"inb-arquivo-txt"},h("b",{text:n.nome}),h("span",{text:n.tam})))})));
    art.appendChild(corpo);return art}
  /* Entrega 5 do assistente: guarda a mensagem na Caixa de entrada da Captura como referência (assunto, remetente e o caminho
     de volta para a pasta). O corpo do e-mail NÃO é copiado: a fonte continua sendo a caixa de e-mail. */
  function inboxGuardarCaixa(m){
    var st=(INBX.guardar||{})[m.id],b=h("button",{type:"button",class:"inb-link","data-acao":"guardar_caixa",text:st==="ok"?"✓ Guardado em Capturas":st==="indo"?"Guardando…":"Guardar em Capturas"});
    if(st==="ok"||st==="indo")b.disabled=true;
    b.onclick=function(){INBX.guardar=INBX.guardar||{};INBX.guardar[m.id]="indo";inboxDesenhar();
      Promise.resolve().then(function(){return capCriar({texto:NUCLEO.inbTextoCaptura(m),tipo:"referencia",origem:"app"})}).then(function(){INBX.guardar[m.id]="ok";inboxDesenhar()},
        function(e){logErro("inbox",e);INBX.guardar[m.id]="erro";inboxDesenhar()})};
    return h("div",{class:"inb-html-barra inb-guardar"},b,st==="erro"?h("span",{class:"inb-nota",role:"alert",text:"Não consegui guardar. Tente de novo."}):null)}
  /* Lote 12: o e-mail formatado numa moldura sandbox SEM scripts (NUCLEO.inbHtmlDocumento: política de conteúdo + limpeza). A altura acompanha o conteúdo.
     Decisão do dono (17/12/2026): as imagens da internet carregam sempre, sem o passo "Mostrar imagens" (scripts continuam bloqueados). */
  function inboxCorpoHtml(m,d){
    var barra=h("div",{class:"inb-html-barra"});
    var vt=h("button",{type:"button",class:"inb-link",text:"Ver como texto"});vt.onclick=function(){INBX.verTexto[m.id]=true;inboxDesenhar()};barra.appendChild(vt);
    var fr=h("iframe",{class:"inb-html",title:"Conteúdo da mensagem",sandbox:"allow-same-origin allow-popups allow-popups-to-escape-sandbox",referrerpolicy:"no-referrer"});
    fr.srcdoc=NUCLEO.inbHtmlDocumento(d.html,true);
    inboxMolduraAltura(fr);
    return h("div",{class:"rac-pilha inb-html-caixa"},barra,fr)}
  /* a moldura acompanha a altura do e-mail. Não espera o "load" (que só chega quando TODAS as imagens terminam: um pixel
     lento deixava a moldura presa em 240 px): mede logo que o texto existe, a cada imagem que chega, quando o corpo muda
     de tamanho e numa série de tempos até 12 s (fora da tela, a medida não faz nada). */
  function inboxMolduraAltura(fr){
    if(!("contentDocument" in fr))return;
    var ligado=null,tempos=[0,60,150,300,600,1000,1600,2500,4000,6000,9000,12000];
    function medir(){
      try{var doc=fr.contentDocument;if(!doc||!doc.body||!/srcdoc/.test(String(doc.URL||"")))return;
        var cx=doc.getElementById("rac-caixa"),co=doc.getElementById("rac-corpo");
        if(cx&&co){var k=NUCLEO.inbHtmlEscala(cx.clientWidth,co.scrollWidth);   /* correção do Lote 2: e-mail largo cabe na largura, sem rolagem lateral */
          if(k<1){co.style.width=co.scrollWidth+"px";co.style.transform="scale("+k+")";cx.style.height=Math.ceil(co.offsetHeight*k)+"px"}
          else if(co.style.transform){co.style.width="";co.style.transform="";cx.style.height=""}}
        var b=doc.body,a=NUCLEO.inbHtmlAltura(b.scrollHeight,b.offsetHeight,b.getBoundingClientRect().height);
        if(a&&Math.abs((parseFloat(fr.style.height)||0)-a)>2)fr.style.height=a+"px";
        if(ligado!==doc){ligado=doc;doc.addEventListener("load",medir,true);doc.addEventListener("error",medir,true);
          if(typeof ResizeObserver==="function")try{new ResizeObserver(medir).observe(b)}catch(e){}}}catch(e){}}
    fr.addEventListener("load",medir);
    tempos.forEach(function(t){setTimeout(medir,t)})}
  /* o corpo de uma mensagem REAL: carregando, erro com "tentar de novo" ou o texto (o HTML nunca chega: vem convertido) e os anexos, que só baixam se a pessoa pedir */
  function inboxCorpoReal(m){
    var L=INBX.leit;
    if(!L||L.id!==m.id||L.estado==="carregando")return rkEstado("carregando","Lendo a mensagem…");
    if(L.estado==="erro"){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){INBX.leit={id:m.id,estado:"carregando"};inboxDesenhar();inboxLerMensagem(m)};return rkEstado("erro",NUCLEO.inbErroTexto(L.erro),t)}
    var d=L.dados,saida=h("div",{class:"rac-pilha"}),texto=h("div",{class:"inb-texto"});
    if(d.html&&!INBX.verTexto[m.id])saida.appendChild(inboxCorpoHtml(m,d));   /* Lote 12: formatado, isolado e limpo */
    else{
      if(d.html){var vf=h("button",{type:"button",class:"inb-link",text:"Ver formatado"});vf.onclick=function(){delete INBX.verTexto[m.id];inboxDesenhar()};saida.appendChild(h("div",{class:"inb-html-barra"},h("span",{class:"inb-nota",text:"Mostrando como texto simples."}),vf))}
      else if(d.formato==="html_convertido")saida.appendChild(h("p",{class:"inb-nota",text:"Mensagem em HTML mostrada como texto simples (sem imagens nem formatação)."}));
      if(d.formato==="sem_corpo"||!d.texto.trim())texto.appendChild(h("p",{class:"inb-nota",text:"Esta mensagem não tem texto para mostrar."}));
      else NUCLEO.inbParagrafos(d.texto).forEach(function(p){texto.appendChild(h("p",{text:p}))});
      saida.appendChild(texto)}
    if(d.truncado)saida.appendChild(h("p",{class:"inb-nota",text:"Mensagem longa: mostrando só o começo."}));
    if(d.anexos.length){var box=h("div",{class:"inb-anexos"},h("span",{class:"inb-grupo",text:d.anexos.length+(d.anexos.length===1?" anexo":" anexos")}));
      d.anexos.forEach(function(a){var chave=m.id+"|"+a.parte,b=rkBtn("sec",INBX.baixando===chave?"Baixando…":"Baixar");
        if(INBX.baixando)b.setAttribute("disabled","disabled");if(INBX.baixando===chave)b.setAttribute("aria-busy","true");
        b.onclick=function(){inboxBaixarAnexo(m,a)};
        box.appendChild(h("span",{class:"inb-arquivo"},h("span",{class:"inb-arquivo-tipo",text:inboxExt(a)}),h("span",{class:"inb-arquivo-txt"},h("b",{text:a.nome||"(sem nome)"}),h("span",{text:inboxTamanho(a.tamanho)+" · "+a.tipo})),b))});
      saida.appendChild(box)}
    return saida}
  /* ---- I3: escrever, responder, responder a todos e encaminhar (docs/inbox.md, "Envio"). O rascunho vive SÓ na memória desta tela: nada é guardado no navegador nem no servidor até o envio.
     O e-mail só sai com um toque explícito em "Enviar", na revisão (destinatários e assunto à vista). O resultado tem três faces, nunca misturadas: enviado e confirmado, falha confirmada e incerto. ---- */
  function inboxNovoId(){
    var c=window.crypto;if(c&&typeof c.randomUUID==="function")return c.randomUUID();
    var b=[],i;for(i=0;i<16;i++)b.push(c&&c.getRandomValues?c.getRandomValues(new Uint8Array(1))[0]:Math.floor(Math.random()*256));
    b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;var s=b.map(function(x){return (x+256).toString(16).slice(1)});
    return s.slice(0,4).join("")+"-"+s.slice(4,6).join("")+"-"+s.slice(6,8).join("")+"-"+s.slice(8,10).join("")+"-"+s.slice(10).join("")}
  function inboxContaDeEnvio(){var a=inboxContaAtual();if(a)return INBX.cred[a.id]==="ativa"&&NUCLEO.inbProvedorEscreve(a.provedor)?a:null;return INBX.contas.filter(function(c){return INBX.cred[c.id]==="ativa"&&NUCLEO.inbProvedorEscreve(c.provedor)})[0]||null}   /* só contas que escrevem (iCloud); numa conta Gmail aberta não se envia por engano de outra conta */
  function inboxPodeEnviar(){return !INBX.demo&&INBS.publicado&&!!inboxContaDeEnvio()}
  /* quem escreve: "novo" (conta atual) ou uma resposta/encaminhamento da mensagem aberta (já lida, para citar o texto) */
  function inboxCompor(modo,m){
    var C=INBX.compor;if(C&&(C.etapa==="enviando"||C.etapa==="resultado")){INBX.painel="leitura";inboxDesenhar();return}
    if(INBX.demo){INBX.aviso={tipo:"aviso",t:"No exemplo não há envio. Conecte uma conta real para escrever."};inboxDesenhar();return}
    var conta=modo==="novo"?inboxContaInicial():INBX.contas.filter(function(c){return m&&c.id===m.conta_id&&INBX.cred[c.id]==="ativa"})[0];
    if(!conta){INBX.aviso={tipo:"aviso",t:"Conecte uma conta (senha específica de app) para escrever e enviar e-mails."};inboxDesenhar();return}
    var r={modo:"novo",para:[],cc:[],cco:[],assunto:"",texto:"",avisos:[]},origem=null;
    if(modo!=="novo"){
      var L=INBX.leit;if(!m||!L||L.id!==m.id||L.estado!=="ok")return;
      var d=L.dados,orig={de:d.de||(m.endereco?{nome:m.remetente,endereco:m.endereco}:null),para:d.para,cc:d.cc,assunto:m.assunto,recebida:d.recebida||m.recebida,texto:d.texto,truncado:d.truncado,anexos:d.anexos};
      r=NUCLEO.inbMontarRascunho(modo,orig,conta.endereco);origem={pasta_id:m.pasta_id,uid:m.uid}}
    var assin=NUCLEO.inbAssinaturaPara(inboxPref("inboxAssinatura"),inboxPref("inboxAssinaturas"),conta.id,modo);r.texto=assin?"\n\n"+assin+r.texto:r.texto;   /* Lote 11 + Evolução Lote 3: a assinatura da conta (ou a padrão) */
    INBX.compor={modo:modo,conta_id:conta.id,origem:origem,de:conta.endereco,para:r.para.join(", "),cc:r.cc.join(", "),cco:"",assunto:r.assunto,texto:r.texto,avisos:r.avisos,inicial:r.texto,mostrarCc:r.cc.length>0,
      etapa:"editar",envioId:inboxNovoId(),erros:{},entrada:null,resultado:null,classe:null,anexos:[],lendo:0,rascunho:null,preservar:false,salvo:null,salvando:false,nota:null,lim:NUCLEO.inbLimiteAnexos(conta.provedor),
      deMotivo:modo!=="novo"?"recebeu":inboxContaAtual()&&inboxContaAtual().id===conta.id?"aberta":"padrao",deManual:false,assin:assin,modelos:false};
    if(modo==="encaminhar"&&r.anexosOriginais)inboxAnexosOriginais(INBX.compor,m,r.anexosOriginais);
    INBX.painel="leitura";INBX.aviso=null;inboxDesenhar();
    setTimeout(function(){var el=document.getElementById(modo==="novo"||modo==="encaminhar"?"inb-c-para":"inb-c-texto");if(el&&typeof el.focus==="function"){el.focus();if(el.setSelectionRange&&el.id==="inb-c-texto")el.setSelectionRange(0,0)}},30)}
  function inboxDescartarCompor(){
    var C=INBX.compor;if(!C)return true;
    if(C.etapa==="enviando"||C.etapa==="aguardando"||C.salvando)return false;
    var mudou=C.salvo!==null?inboxComporFoto(C)!==C.salvo||(C.anexos&&C.anexos.length):(C.para.trim()||C.assunto.trim()||C.texto!==C.inicial||(C.anexos&&C.anexos.length));
    if(C.etapa!=="resultado"&&mudou&&!window.confirm(C.salvo!==null?"Sair sem salvar as últimas alterações? O rascunho salvo continua em Rascunhos.":"Descartar esta mensagem? O que foi escrito será perdido."))return false;
    INBX.compor=null;return true}
  /* ---- Lote 7: rascunhos na PRÓPRIA conta (pasta Rascunhos; aparecem também no Spark, no Mail e no site do provedor). Só no clique em "Salvar rascunho"; o RAC não guarda o texto. ---- */
  function inboxComporFoto(C){return JSON.stringify([C.para,C.cc,C.cco,C.assunto,C.texto])}
  function inboxSalvarRascunho(){
    var C=INBX.compor;if(!C||C.salvando||C.etapa!=="editar")return;
    var v=NUCLEO.inbValidarRascunhoSalvar({para:C.para,cc:C.cc,cco:C.cco,assunto:C.assunto,texto:C.texto});
    if(!v.ok){C.erros=v.erros;C.nota=null;inboxDesenhar();return}
    var ped={conta_id:C.conta_id,rascunho_id:inboxNovoId()},k,foto=inboxComporFoto(C);for(k in v.entrada)if(Object.prototype.hasOwnProperty.call(v.entrada,k))ped[k]=v.entrada[k];
    if(C.rascunho&&C.rascunho.uid&&!C.preservar){ped.substituir_pasta_id=C.rascunho.pasta_id;ped.substituir_uid=C.rascunho.uid}
    C.erros={};C.nota=null;C.salvando=true;inboxDesenhar();
    inboxChamar("salvar_rascunho",ped).then(function(r){
      C.salvando=false;
      if(r.ok){C.rascunho={pasta_id:r.pasta_id,uid:r.uid};C.preservar=false;C.salvo=foto;C.nota={tipo:"ok",t:NUCLEO.inbFraseRascunho(r,new Date(),!!(C.anexos&&C.anexos.length))}}
      else C.nota={tipo:r.erro==="rascunho_incerto"?"aviso":"erro",t:r.erro==="destino_ausente"?"O provedor não identificou a pasta Rascunhos desta conta. Toque em Sincronizar para atualizar as pastas. Nada foi salvo; seu texto continua aqui.":NUCLEO.inbErroTexto(r.erro)};
      if(INBX.compor===C)inboxDesenhar();
      if(r.ok)inboxLer().then(function(){if(INBX.compor===C||!INBX.compor)inboxDesenhar()})})}
  /* abrir um rascunho da pasta Rascunhos para continuar: vira uma mensagem nova com os campos do rascunho; salvar de novo substitui este rascunho */
  function inboxEditarRascunho(m){
    var L=INBX.leit,conta=INBX.contas.filter(function(c){return m&&c.id===m.conta_id&&INBX.cred[c.id]==="ativa"&&NUCLEO.inbProvedorEscreve(c.provedor)})[0];
    if(!m||!L||L.id!==m.id||L.estado!=="ok")return;
    if(!conta){INBX.aviso={tipo:"aviso",t:"Conecte esta conta para editar o rascunho."};inboxDesenhar();return}
    var r=NUCLEO.inbRascunhoDaLeitura(L.dados,m.assunto);
    INBX.compor={modo:"novo",conta_id:conta.id,origem:null,de:conta.endereco,para:r.para.join(", "),cc:r.cc.join(", "),cco:"",assunto:r.assunto,texto:r.texto,avisos:r.avisos,inicial:r.texto,mostrarCc:r.cc.length>0,
      etapa:"editar",envioId:inboxNovoId(),erros:{},entrada:null,resultado:null,classe:null,anexos:[],lendo:0,rascunho:{pasta_id:m.pasta_id,uid:m.uid},preservar:r.preservar,salvo:null,salvando:false,nota:null,lim:NUCLEO.inbLimiteAnexos(conta.provedor)};
    INBX.compor.salvo=inboxComporFoto(INBX.compor);
    INBX.painel="leitura";INBX.aviso=null;inboxDesenhar()}
  function inboxRevisar(){
    var C=INBX.compor;if(!C)return;
    if(C.lendo){C.erros={anexos:"Aguarde: ainda estou lendo um anexo."};inboxDesenhar();return}
    var v=NUCLEO.inbValidarRascunho({modo:C.modo,para:C.para,cc:C.cc,cco:C.cco,assunto:C.assunto,texto:C.texto,origem:C.origem,anexos:C.anexos,limite:C.lim});
    if(!v.ok){C.erros=v.erros;C.etapa="editar";inboxDesenhar();return}
    C.erros={};C.entrada=v.entrada;C.etapa="revisar";inboxDesenhar()}
  /* Lote 11 · desfazer envio: depois do toque em Enviar, NUCLEO.INB_DESFAZER_SEG segundos para desfazer; nada vai ao servidor antes disso (desfazer = volta a editar, nada saiu) */
  function inboxEnviar(){
    var C=INBX.compor,seg=NUCLEO.INB_DESFAZER_SEG;if(!C||C.etapa!=="revisar"&&C.etapa!=="resultado"||!C.entrada)return;
    if(!(seg>0)){inboxEnviarAgora();return}
    C.etapa="aguardando";C.falta=seg;inboxDesenhar();
    var passo=function(){if(C.etapa!=="aguardando")return;C.falta--;if(C.falta<=0){C.timer=null;inboxEnviarAgora(C);return}if(INBX.compor===C)inboxDesenhar();C.timer=setTimeout(passo,1000)};
    C.timer=setTimeout(passo,1000)}
  function inboxDesfazerEnvio(){var C=INBX.compor;if(!C||C.etapa!=="aguardando")return;if(C.timer)clearTimeout(C.timer);C.timer=null;C.etapa="editar";C.nota={tipo:"ok",t:"Envio desfeito. Nada foi enviado; a mensagem continua aqui."};inboxDesenhar()}
  function inboxEnviarAgora(alvo){
    var C=alvo||INBX.compor;if(!C||!C.entrada||C.etapa!=="revisar"&&C.etapa!=="resultado"&&C.etapa!=="aguardando")return;
    var ped={conta_id:C.conta_id,envio_id:C.envioId},k;for(k in C.entrada)if(Object.prototype.hasOwnProperty.call(C.entrada,k))ped[k]=C.entrada[k];
    var hEnv=inboxHtmlDoEnvio(C.conta_id,ped.texto);if(hEnv)ped.html=hEnv;else delete ped.html;   /* Evolução Lote 4: assinatura formatada (Gmail e Outlook) */
    C.etapa="enviando";C.resultado=null;C.classe=null;inboxDesenhar();
    inboxChamar("enviar_mensagem",ped).then(function(r){
      C.resultado=r;C.classe=NUCLEO.inbClasseEnvio(r);C.etapa="resultado";
      if(r.ok&&C.rascunho&&C.rascunho.uid&&!C.preservar){C.rascunhoFim="apagando";   /* enviado: o rascunho vai para a Lixeira (o mesmo Excluir da mensagem); falhar aqui não muda o envio */
        inboxChamar("organizar_mensagem",{conta_id:C.conta_id,pasta_id:C.rascunho.pasta_id,uid:C.rascunho.uid,acao:"excluir"}).then(function(x){C.rascunhoFim=x.ok?"lixeira":"ficou";if(INBX.compor===C)inboxDesenhar();return inboxLer()}).then(function(){if(INBX.compor===C||!INBX.compor)inboxDesenhar()})}
      else if(r.ok&&C.rascunho)C.rascunhoFim="ficou";
      if(INBX.compor===C)inboxDesenhar();
      if(r.ok)inboxLer().then(function(){if(INBX.compor===C||!INBX.compor)inboxDesenhar()})});
    if(INBX.compor!==C)inboxDesenhar()}   /* o servidor já atualizou o cache da pasta Enviados; recarrega para a lista refletir (depois de mostrar o resultado) */
  /* "incerto": o dono confere Enviados; só um NOVO envio_id (decisão explícita) permite enviar de novo */
  function inboxEnviarDeNovo(){var C=INBX.compor;if(!C)return;C.envioId=inboxNovoId();C.etapa="revisar";C.resultado=null;C.classe=null;inboxDesenhar()}
  function inboxConferirEnviados(){
    var C=INBX.compor,conta=C&&INBX.contas.filter(function(c){return c.id===C.conta_id})[0];if(!conta)return;
    INBX.sinc=conta.id;inboxDesenhar();
    var env=INBX.pastas.filter(function(p){return p.conta_id===conta.id&&p.uso==="enviados"})[0];
    (env?inboxChamar("sincronizar_pasta",{conta_id:conta.id,pasta_id:env.id}):Promise.resolve({ok:false,erro:"pasta_inexistente"})).then(function(r){
      INBX.sinc=null;INBX.aviso=r.ok?{tipo:"ok",t:"Pasta Enviados atualizada. Abra Enviados e confira se a mensagem está lá antes de decidir enviar de novo."}:{tipo:"aviso",t:"Não consegui atualizar Enviados agora ("+NUCLEO.inbErroTexto(r.erro)+")."};
      return inboxLer()}).then(function(){INBX.compor=null;INBX.painel="lista";inboxDesenhar()})}
  function inboxCampoCompor(rotulo,id,campo,opc){
    opc=opc||{};var C=INBX.compor,erro=C.erros[campo],ajId=id+"-aj",el=opc.area?h("textarea",{class:"rac-campo-entrada inb-c-area",id:id,rows:opc.linhas||12,"aria-describedby":erro?ajId:null,"aria-invalid":erro?"true":null,enterkeyhint:"enter"}):
      h("input",{class:"rac-campo-entrada",id:id,type:"text",inputmode:opc.email?"email":"text",autocapitalize:opc.email?"none":"sentences",autocomplete:"off",autocorrect:opc.email?"off":"on",spellcheck:opc.email?"false":"true",enterkeyhint:"next","aria-describedby":erro?ajId:null,"aria-invalid":erro?"true":null});
    el.value=C[campo];el.oninput=function(){C[campo]=el.value};
    return h("div",{class:"rac-campo"+(erro?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":id,text:rotulo}),el,erro||opc.ajuda?h("span",{class:"rac-campo-ajuda",id:ajId,text:(erro?"✗ ":"")+(erro||opc.ajuda)}):null)}
  var INBC_TITULO={novo:"Nova mensagem",responder:"Responder",responder_todos:"Responder a todos",encaminhar:"Encaminhar"};
  function inboxComposicao(){
    var C=INBX.compor,art=h("article",{class:"inb-leitura inb-compor","aria-label":INBC_TITULO[C.modo]}),topo=h("div",{class:"inb-leitura-topo"}),v=h("button",{type:"button",class:"inb-voltar",text:C.etapa==="resultado"?"Mensagens":"Cancelar"});
    v.onclick=function(){if(C.etapa==="resultado"&&C.classe!=="falha"&&C.classe!=="confirmar"){INBX.compor=null;INBX.painel="lista";inboxDesenhar();return}if(inboxDescartarCompor()){INBX.painel="lista";inboxDesenhar()}};
    if(C.etapa==="enviando"||C.etapa==="aguardando")v.setAttribute("disabled","disabled");
    topo.appendChild(v);topo.appendChild(h("b",{class:"inb-compor-tit",text:INBC_TITULO[C.modo]}));art.appendChild(topo);
    var corpo=h("div",{class:"inb-leitura-corpo inb-compor-corpo"});art.appendChild(corpo);
    if(C.etapa==="aguardando"){var dz=rkBtn("pri","Desfazer ("+C.falta+" s)");dz.onclick=inboxDesfazerEnvio;
      corpo.appendChild(rkCard("Enviando em "+C.falta+" s",h("div",{class:"rac-pilha"},h("p",{class:"inb-nota",role:"status","aria-live":"polite",text:"A mensagem sai em "+C.falta+" segundo"+(C.falta===1?"":"s")+". Toque em Desfazer para voltar a editar; nada foi enviado ainda."}),h("div",{class:"inb-compor-acoes"},dz))));return art}
    if(C.etapa==="enviando"){corpo.appendChild(rkEstado("carregando","Enviando… Não feche esta tela. O RAC só dirá “enviado” depois que o servidor do iCloud confirmar."));return art}
    if(C.etapa==="resultado"){inboxResultadoEnvio(C,corpo);return art}
    if(C.etapa==="revisar"){
      var e=C.entrada,linhas=h("dl",{class:"inb-rev"});
      [["De",C.de],["Para",e.para.join(", ")],e.cc.length?["Cc",e.cc.join(", ")]:null,e.cco.length?["Cco",e.cco.join(", ")+" (oculto para os demais)"]:null,["Assunto",e.assunto||"(sem assunto)"],e.anexos&&e.anexos.length?["Anexos",e.anexos.map(function(a){return a.nome+" ("+inboxTamanho(NUCLEO.inbBytesBase64(a.base64))+")"}).join(", ")]:null].forEach(function(p){if(p){linhas.appendChild(h("dt",{text:p[0]}));linhas.appendChild(h("dd",{text:p[1]}))}});
      corpo.appendChild(rkCard("Confira antes de enviar",h("div",{class:"rac-pilha"},linhas,h("pre",{class:"inb-rev-texto",text:e.texto.length>800?e.texto.slice(0,800)+"\n[… "+(e.texto.length-800)+" caracteres a mais]":e.texto||"(sem texto)"}),
        h("p",{class:"inb-nota",text:"Esta mensagem sai para "+(NUCLEO.inbValidarRascunho({modo:C.modo,para:e.para.join(","),cc:e.cc.join(","),cco:e.cco.join(","),assunto:e.assunto||"x",texto:e.texto||"x",origem:C.origem}).total||0)+" destinatário(s). Só sai quando você tocar em Enviar e, depois disso, você ainda tem "+NUCLEO.INB_DESFAZER_SEG+" segundos para desfazer."}))));
      var env=rkBtn("pri","Enviar"),volta=rkBtn("sec","Voltar e editar");env.onclick=inboxEnviar;volta.onclick=function(){C.etapa="editar";inboxDesenhar()};
      corpo.appendChild(h("div",{class:"inb-compor-acoes"},volta,env));return art}
    /* editar */
    C.avisos.forEach(function(a){corpo.appendChild(rkAlerta("aviso","Atenção",a))});
    if(C.erros.geral)corpo.appendChild(rkAlerta("erro","Confira a mensagem",C.erros.geral));
    corpo.appendChild(inboxDeCompor(C));
    var cPara=inboxCampoCompor("Para","inb-c-para","para",{email:true,ajuda:"Separe vários endereços por vírgula."});corpo.appendChild(cPara);
    if(C.modo==="novo"&&!C.rascunho){var ePara=inboxAchaId(cPara,"inb-c-para");if(ePara){var antes=ePara.oninput;ePara.oninput=function(ev){if(antes)antes(ev);var n=++INB_DE_T;setTimeout(function(){if(n===INB_DE_T)inboxDeSugerir()},350)}}}
    if(C.mostrarCc||C.erros.cc||C.erros.cco){corpo.appendChild(inboxCampoCompor("Cc","inb-c-cc","cc",{email:true}));corpo.appendChild(inboxCampoCompor("Cco (cópia oculta)","inb-c-cco","cco",{email:true,ajuda:"Os endereços em Cco não aparecem para os outros destinatários."}))}
    else{var cc=h("button",{type:"button",class:"inb-link",text:"Adicionar Cc/Cco"});cc.onclick=function(){C.mostrarCc=true;inboxDesenhar()};corpo.appendChild(cc)}
    corpo.appendChild(inboxCampoCompor("Assunto","inb-c-assunto","assunto"));
    /* Evolução Lote 3: os modelos ficam logo acima do texto (no celular, à vista com o teclado); inserir só preenche */
    if(C.modelos)corpo.appendChild(inboxModelosCompor(C));
    else{var bm=h("button",{type:"button",class:"inb-link inb-md-abrir","data-acao":"modelos"},inboxIco("nova"),h("span",{text:"Inserir modelo de resposta"}));bm.onclick=function(){var el=document.getElementById("inb-c-texto");if(el)C.texto=el.value;C.modelos=true;inboxDesenhar()};corpo.appendChild(bm)}
    var cTx=inboxCampoCompor("Mensagem","inb-c-texto","texto",{area:true,linhas:12,ajuda:"Texto simples (sem formatação)."}),eTx=inboxAchaId(cTx,"inb-c-texto");corpo.appendChild(cTx);
    if(eTx)eTx.onblur=function(){C.cursor=typeof eTx.selectionStart==="number"?eTx.selectionStart:null};   /* onde o modelo entra: o último ponto do cursor (sem ele, no começo, antes da assinatura e da citação) */
    corpo.appendChild(inboxAnexosCompor(C));
    var rev=rkBtn("pri","Revisar e enviar"),des=rkBtn("ter",C.salvo!==null?"Fechar":"Descartar"),sal=rkBtn("sec",C.salvando?"Salvando…":"Salvar rascunho");
    rev.onclick=inboxRevisar;des.onclick=function(){if(inboxDescartarCompor()){INBX.painel="lista";inboxDesenhar()}};sal.onclick=inboxSalvarRascunho;sal.setAttribute("data-acao","salvar_rascunho");
    if(C.salvando){sal.setAttribute("aria-busy","true");sal.setAttribute("disabled","disabled");rev.setAttribute("disabled","disabled")}
    /* o resultado do salvar fica DENTRO da barra fixa de botões: no celular, onde se toca em Salvar, ele está sempre à vista */
    var nota=C.nota?h("p",{class:"inb-compor-nota inb-compor-nota--"+C.nota.tipo,role:"status","aria-live":"polite"},h("b",{text:C.nota.tipo==="ok"?"✓ ":"! "}),h("span",{text:C.nota.t})):null;
    corpo.appendChild(h("div",{class:"inb-compor-acoes inb-compor-acoes--3"},nota,des,sal,rev));return art}
  /* anexos do envio (Lote 5): o arquivo é lido NO aparelho (FileReader) e vai em base64 só no clique em Enviar; nada é guardado no RAC. O limite é o da conta (Lote 9: Gmail e Outlook 10 MB e 10 arquivos; iCloud 2,5 MB e 5). */
  function inboxAnexosCompor(C){
    var box=h("div",{class:"inb-anexos-compor",role:"group","aria-label":"Anexos"}),total=0;
    C.anexos.forEach(function(a){total+=NUCLEO.inbBytesBase64(a.base64)});
    if(C.anexos.length){var l=h("ul",{class:"inb-anexos-lista"});
      C.anexos.forEach(function(a,i){var rm=h("button",{type:"button",class:"inb-anexo-rm","aria-label":"Remover "+a.nome,title:"Remover"},inboxIco("fechar"));
        rm.onclick=function(){C.anexos.splice(i,1);C.erros.anexos=null;inboxDesenhar()};
        l.appendChild(h("li",{class:"inb-anexo-item"},inboxIco("clip"),h("span",{class:"inb-anexo-nome",text:a.nome}),h("span",{class:"inb-anexo-tam",text:inboxTamanho(NUCLEO.inbBytesBase64(a.base64))}),rm))});
      box.appendChild(l)}
    var inp=h("input",{type:"file",multiple:"multiple",class:"inb-sr",id:"inb-c-anexo","aria-hidden":"true",tabindex:"-1"});
    inp.onchange=function(){inboxAnexar(C,inp.files);inp.value=""};
    var bt=h("button",{type:"button",class:"inb-link inb-anexar","aria-describedby":"inb-c-anexo-aj"},inboxIco("clip"),h("span",{text:C.lendo?"Lendo anexo…":"Anexar arquivos"}));
    if(C.lendo||C.anexos.length>=C.lim.anexos){bt.setAttribute("aria-disabled","true")}
    bt.onclick=function(){if(C.lendo)return;if(C.anexos.length>=C.lim.anexos){C.erros.anexos="No máximo "+C.lim.anexos+" arquivos por mensagem nesta conta.";inboxDesenhar();return}if(inp.click)inp.click()};
    box.appendChild(inp);box.appendChild(bt);
    box.appendChild(h("span",{class:"rac-campo-ajuda",id:"inb-c-anexo-aj",text:C.erros.anexos?"✗ "+C.erros.anexos:"Até "+C.lim.anexos+" arquivos e "+C.lim.rotulo+" no total nesta conta"+(C.anexos.length?" · usado: "+inboxTamanho(total):"")+"."}));
    if(C.erros.anexos)box.className+=" inb-anexos-compor--erro";
    return box}
  function inboxAnexar(C,arquivos){
    var l=[],i,total=0;for(i=0;arquivos&&i<arquivos.length;i++)l.push(arquivos[i]);if(!l.length)return;
    C.anexos.forEach(function(a){total+=NUCLEO.inbBytesBase64(a.base64)});
    var lim=C.lim;C.erros.anexos=null;
    for(i=0;i<l.length;i++){
      if(C.anexos.length+C.lendo>=lim.anexos){C.erros.anexos="No máximo "+lim.anexos+" arquivos por mensagem: "+l.slice(i).map(function(f){return f.name}).join(", ")+" ficou de fora.";break}
      if(!l[i].size){C.erros.anexos="“"+l[i].name+"” está vazio.";continue}
      if(total+l[i].size>lim.bytes){C.erros.anexos="“"+l[i].name+"” passa do limite de "+lim.rotulo+" no total desta conta. Envie arquivos menores ou em outra mensagem.";continue}
      total+=l[i].size;C.lendo++;inboxLerArquivo(C,l[i])}
    inboxDesenhar()}
  /* Lote 9: encaminhar leva os anexos da original. Cada um é baixado do servidor (o mesmo Baixar da leitura) e entra na lista, removível; o que não couber no limite da conta
     ou passar de 3 MB (o máximo que o servidor baixa por anexo) fica de fora, com aviso. Nada é guardado no RAC. */
  function inboxAnexosOriginais(C,m,lista){
    var fora=[],total=0,n=0,ANEXO_MAX=3*1048576;
    lista.filter(function(a){return a&&!a.inline}).forEach(function(a){
      var nome=a.nome||"(sem nome)",tam=typeof a.tamanho==="number"?a.tamanho:0;
      if(tam>ANEXO_MAX||n>=C.lim.anexos||total+tam>C.lim.bytes){fora.push(nome);return}
      n++;total+=tam;C.lendo++;
      inboxChamar("baixar_anexo",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid,parte:a.parte}).then(function(r){
        C.lendo--;
        if(r.ok&&r.base64)C.anexos.push({nome:String(r.nome||nome).replace(/[\u0000-\u001f\u007f\\/]/g,"_").slice(0,200),tipo:NUCLEO.inbTipoAnexo(r.tipo),base64:r.base64});
        else C.avisos.push("Não consegui trazer o anexo “"+nome+"” da mensagem original. Se precisar, baixe-o na mensagem e use Anexar arquivos.");
        if(INBX.compor===C)inboxDesenhar()})});
    if(fora.length)C.avisos.push((fora.length===1?"1 anexo da mensagem original não coube":fora.length+" anexos da mensagem original não couberam")+" no limite desta conta ("+C.lim.rotulo+", até 3 MB por arquivo encaminhado) e não vão junto: "+fora.slice(0,5).join(", ")+(fora.length>5?"…":"")+". Se precisar, baixe e envie em outra mensagem.")}
  function inboxLerArquivo(C,f){
    var r=new FileReader();
    r.onload=function(){var u=String(r.result||""),b=u.slice(u.indexOf(",")+1);C.lendo--;
      if(b&&NUCLEO.inbBytesBase64(b)===f.size)C.anexos.push({nome:String(f.name||"arquivo").replace(/[\u0000-\u001f\u007f\\/]/g,"_").slice(0,200),tipo:NUCLEO.inbTipoAnexo(f.type),base64:b});
      else C.erros.anexos="Não consegui ler “"+f.name+"”.";
      if(INBX.compor===C)inboxDesenhar()};
    r.onerror=function(){C.lendo--;C.erros.anexos="Não consegui ler “"+f.name+"”.";if(INBX.compor===C)inboxDesenhar()};
    r.readAsDataURL(f)}
  function inboxResultadoEnvio(C,corpo){
    var r=C.resultado||{},c=C.classe,bt=function(t,tipo,fn){var b=rkBtn(tipo,t);b.onclick=fn;return b};
    if(c==="enviado"){
      corpo.appendChild(rkAlerta("ok",r.repetido?"Este envio já tinha sido concluído":"Enviado e confirmado pelo servidor",
        (r.repetido?"O servidor reconheceu este envio e não enviou de novo. ":"O servidor de envio do iCloud aceitou a mensagem. ")+(r.enviados==="atualizada"?"A pasta Enviados foi atualizada.":"A pasta Enviados ainda não foi atualizada; use Sincronizar. ")+" A entrega na caixa de quem recebe depende do provedor dele."+
        (C.rascunhoFim==="apagando"?" Levando o rascunho para a Lixeira…":C.rascunhoFim==="lixeira"?" O rascunho foi para a Lixeira.":C.rascunhoFim==="ficou"?" O rascunho continua em Rascunhos; apague-o por lá se quiser.":"")));
      corpo.appendChild(h("div",{class:"inb-compor-acoes"},bt("Concluir","pri",function(){INBX.compor=null;INBX.painel="lista";inboxDesenhar()})));return}
    if(c==="incerto"){
      corpo.appendChild(rkAlerta("aviso","Resultado incerto",NUCLEO.inbErroTexto("envio_incerto")));
      corpo.appendChild(h("div",{class:"inb-compor-acoes inb-compor-acoes--col"},bt("Atualizar Enviados e conferir","pri",inboxConferirEnviados),bt("Não chegou: enviar de novo","sec",inboxEnviarDeNovo),bt("Concluir sem enviar de novo","ter",function(){INBX.compor=null;INBX.painel="lista";inboxDesenhar()})));return}
    if(c==="confirmar"){
      corpo.appendChild(rkAlerta("aviso","Não consegui confirmar o resultado","A resposta do servidor não chegou ("+NUCLEO.inbErroTexto(r.erro)+") e o e-mail pode ou não ter sido enviado. Toque em Confirmar: o RAC pergunta ao servidor o que aconteceu com ESTE envio e nunca envia duas vezes."));
      corpo.appendChild(h("div",{class:"inb-compor-acoes inb-compor-acoes--col"},bt("Confirmar resultado","pri",inboxEnviar),bt("Voltar e editar","sec",function(){C.etapa="editar";C.resultado=null;C.classe=null;inboxDesenhar()})));return}
    corpo.appendChild(rkAlerta("erro","Não foi enviado",NUCLEO.inbErroTexto(r.erro)+" Seu texto foi mantido."));
    corpo.appendChild(h("div",{class:"inb-compor-acoes"},bt("Descartar","ter",function(){INBX.compor=null;INBX.painel="lista";inboxDesenhar()}),bt("Voltar e editar","pri",function(){C.etapa="editar";C.resultado=null;C.classe=null;inboxDesenhar()})))}
  /* prova de viabilidade do SMTP (opções da conexão): relata etapa por etapa. "Com e-mail de teste" manda UMA mensagem curta ao próprio endereço, só depois de confirmar. */
  function inboxProvaSmtp(c,comEmail){
    if(INBX.testandoSmtp||!INBS.publicado)return;
    if(comEmail&&!window.confirm("Enviar UM e-mail de teste de "+c.endereco+" para ele mesmo? É o único jeito de provar o envio de ponta a ponta."))return;
    INBX.testandoSmtp=c.id;INBX.aviso=null;inboxDesenhar();
    inboxChamar("smtp_prova",comEmail?{conta_id:c.id,enviar_teste:true}:{conta_id:c.id}).then(function(r){
      INBX.testandoSmtp=null;
      if(!r.ok)INBX.aviso={tipo:"erro",t:"A prova de envio não rodou: "+NUCLEO.inbErroTexto(r.erro)};
      else{var seq=r.etapas.map(function(e){return e.rotulo+(e.codigo?" ("+e.codigo+")":"")+" "+(e.ok?"✓":"✗")+" "+e.ms+" ms"}).join(" · ");
        INBX.aviso=r.aprovada?{tipo:"ok",t:"Prova de envio aprovada em "+r.total_ms+" ms. "+seq+(r.teste==="enviado"?" · E-mail de teste aceito pelo servidor: confira se ele chegou à caixa.":" · Nenhum e-mail foi enviado.")}:
          {tipo:"erro",t:"Prova de envio reprovada na etapa “"+(NUCLEO.INB_ETAPAS_PROVA[r.etapa_falha]||r.etapa_falha)+"” ("+r.erro+")"+(r.teste==="incerto"?"; o e-mail de teste ficou incerto, confira a caixa. ":". ")+seq}}
      inboxDesenhar()})}
  /* Abrir/fechar o formulário "Adicionar conta". O botão mora na lateral, que no celular é uma camada FIXA em tela cheia (painel "caixas"); o formulário é desenhado na página, por baixo dela.
     Por isso abrir o formulário FECHA a camada (painel "lista"): sem isso o formulário existia no DOM mas ficava coberto (causa do "botão não abre" no iPhone). Depois rola até ele. */
  function inboxAlternarForm(){
    var abrir=!INBX.form;INBX.form=abrir;INBX.aviso=null;INBX.painel="lista";inboxDesenhar();
    if(abrir)setTimeout(inboxRolarAoForm,30)}
  function inboxRolarAoForm(){var el=document.getElementById("inb-form-conta");if(el&&el.scrollIntoView)el.scrollIntoView({block:"start",behavior:"auto"})}
  function inboxFecharForm(){INBX.form=false;INBX.erros={};INBX.aviso=null;inboxDesenhar()}
  /* campo do formulário que guarda o que foi digitado em INBX.valores a cada tecla: uma nova renderização (sincronização, aviso, troca de painel) nunca apaga o que a pessoa escreveu */
  function inboxCampoConta(rotulo,id,campo,opc){
    var V=INBX.valores,erro=INBX.erros[campo],ajId=id+"-aj",inp=h("input",{class:"rac-campo-entrada",id:id,type:"text",inputmode:opc.email?"email":"text",autocapitalize:opc.email?"none":"words",autocomplete:"off",autocorrect:"off",spellcheck:"false","aria-describedby":opc.ajuda||erro?ajId:null,"aria-invalid":erro?"true":null});
    inp.value=V[campo]||"";inp.oninput=function(){INBX.valores[campo]=inp.value};
    return h("div",{class:"rac-campo"+(erro?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":id,text:rotulo}),inp,erro||opc.ajuda?h("span",{class:"rac-campo-ajuda",id:ajId,text:(erro?"✗ ":"")+(erro||opc.ajuda)}):null)}
  /* ---- adicionar conta: só provedor, apelido e endereço (a credencial é um passo à parte, na conta) ---- */
  function inboxForm(){
    var V=INBX.valores,E=INBX.erros,sel=h("select",{class:"rac-campo-entrada",id:"inb-prov","aria-label":"Provedor"});
    NUCLEO.INB_PROVEDORES.forEach(function(p){var o=h("option",{value:p.id,text:p.nome+(p.ativo?"":" (fase futura)")});if(!p.ativo)o.setAttribute("disabled","disabled");if(V.provedor===p.id)o.setAttribute("selected","selected");sel.appendChild(o)});
    sel.onchange=function(){INBX.valores.provedor=sel.value};
    var ap=inboxCampoConta("Nome da conta","inb-apelido","apelido",{ajuda:"Como você quer ver esta caixa (ex.: Pessoal)."}),en=inboxCampoConta("Endereço de e-mail","inb-endereco","endereco",{email:true});
    var salvar=rkBtn("pri","Cadastrar conta"),cancelar=rkBtn("ter","Cancelar");cancelar.onclick=inboxFecharForm;
    salvar.onclick=function(){
      INBX.valores={provedor:sel.value,apelido:document.getElementById("inb-apelido").value,endereco:document.getElementById("inb-endereco").value};   /* (relê dos campos: cobre o preenchimento automático do navegador, que não dispara tecla) */
      var v=NUCLEO.inbContaValida(INBX.valores);INBX.erros=v.ok?{}:v.erros;
      if(!v.ok){inboxDesenhar();return}
      salvar.setAttribute("disabled","disabled");salvar.setAttribute("aria-busy","true");
      Promise.resolve(SB.from("inbox_contas").insert(v.linha).select("*")).then(sbOk).then(function(){INBX.form=false;INBX.valores={provedor:"icloud",apelido:"",endereco:""};INBX.aviso={tipo:"ok",t:"Conta cadastrada. Conecte-a com a senha específica de app para poder sincronizar."};return inboxLer()},
        function(e){INBX.erros={endereco:e&&e.code==="23505"?"Esta conta já está cadastrada.":NUCLEO.segTabelaAusente(e&&(e.message||e.code))?"A estrutura do Inbox ainda não existe no banco (migration 051 pendente).":"Não consegui cadastrar agora."}}).then(inboxDesenhar)};
    /* "Cancelar" só existe quando há contas (sem nenhuma, o formulário é o próprio estado vazio e não se fecha) */
    return h("div",{id:"inb-form-conta"},rkCard("Adicionar conta",h("div",{class:"rac-pilha"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-prov",text:"Provedor"}),sel,E.provedor?h("span",{class:"rac-campo-ajuda",text:"✗ "+E.provedor}):null),ap,en,
      rkInfo("i","Sem senha neste formulário","Aqui só se cadastra a conta. A credencial (senha específica de app) é um passo à parte, dentro da conta, e vai direto para o cofre do servidor."),h("div",{class:"inb-form-acoes"},INBX.contas.length?cancelar:null,salvar))))}
  /* ---- paridade honesta: o que cada provedor faz de verdade, com o nível de evidência ---- */
  function inboxMatriz(){
    var tab=h("table",{class:"rac-tabela inb-matriz"}),cab=h("tr",null,h("th",{text:"Recurso"}));
    NUCLEO.INB_PROVEDORES.forEach(function(p){cab.appendChild(h("th",{text:p.nome}))});tab.appendChild(h("thead",null,cab));
    var tb=h("tbody");NUCLEO.INB_RECURSOS.forEach(function(r){var tr=h("tr",null,h("th",{scope:"row",text:r[1]}));
      NUCLEO.INB_PROVEDORES.forEach(function(p){var v=p.rec[r[0]],tipo=v==="comprovado"?"ok":v==="indisponivel"?"erro":v==="nao_comprovado"?"aviso":"neutro";tr.appendChild(h("td",null,rkSelo(tipo,NUCLEO.INB_RECURSO_ROTULOS[v])))});tb.appendChild(tr)});tab.appendChild(tb);
    return rkRecolher("Paridade entre provedores","Evidência de cada recurso",h("div",{class:"rac-pilha"},h("div",{class:"rac-tabela-rolo"},tab),h("p",{class:"rac-t-legenda",text:NUCLEO.inbProvedor("icloud").nota})))}
  /* ===== Evolução do Inbox · Lote 3 (19/12/2026): Contatos, modelos de resposta, assinatura por conta e IA. Só do dono; as preferências ficam na conta do dono (PESSOAL), nada vai ao provedor ===== */
  function inboxChave(rot,ligado,fn){var b=h("button",{type:"button",class:"inb-sw"+(ligado?" inb-sw--on":""),role:"switch","aria-checked":ligado?"true":"false"},h("span",{class:"inb-sw-trilho","aria-hidden":"true"},h("span",{class:"inb-sw-bola"})),h("span",{class:"inb-sw-txt"},rot));
    b.onclick=function(){var on=b.getAttribute("aria-checked")!=="true";b.setAttribute("aria-checked",on?"true":"false");b.className="inb-sw"+(on?" inb-sw--on":"");fn(on)};return b}
  function inboxPref(k){return typeof PESSOAL!=="undefined"&&PESSOAL?PESSOAL[k]:undefined}
  function inboxPrefGravar(k,v,st){pessoalGravar(k,v,function(m){if(st)st.textContent=m})}
  /* ---- Evolução Lote 4: marcadores e "Importante" do provedor, .eml original, central de anexos, capacidade de cada conta e assinatura em HTML ---- */
  function inboxProvedor(contaId){var c=inboxContaPorId(contaId);return c?c.provedor:""}
  function inboxMarcChip(d){return h("span",{class:"inb-marc inb-marc--"+(d.tipo||"marcador"),text:d.nome})}
  function inboxMarcadoresLinha(m){if(INBX.demo)return null;var l=NUCLEO.inbMarcadores(m,inboxProvedor(m.conta_id),INBX.pastas);if(!l.length)return null;
    return h("span",{class:"inb-marcs","aria-label":"Do provedor: "+l.map(function(d){return d.nome}).join(", ")},l.slice(0,2).map(inboxMarcChip),l.length>2?h("span",{class:"inb-marc inb-marc--mais",text:"+"+(l.length-2)}):null)}
  /* os marcadores presentes nesta caixa, com a contagem (para o filtro) */
  function inboxMarcadoresContar(base){var cont={},lista=[],varias=INBX.contas.length>1&&!inboxContaAtual();
    (base||[]).forEach(function(m){NUCLEO.inbMarcadores(m,inboxProvedor(m.conta_id),INBX.pastas).forEach(function(d){var k=m.conta_id+"|"+d.id;
      if(!cont[k]){var c=inboxContaPorId(m.conta_id);cont[k]={conta:m.conta_id,id:d.id,nome:d.nome,tipo:d.tipo,rot:varias&&c?d.nome+" · "+c.apelido:d.nome,n:0};lista.push(cont[k])}cont[k].n++})});
    return lista.sort(function(a,b){return b.n-a.n||a.nome.localeCompare(b.nome)}).slice(0,30)}
  function inboxMarcadorFiltrar(linhas){var mk=INBX.marcador;if(!mk||INBX.demo)return linhas;return linhas.filter(function(m){return m.conta_id===mk.conta&&(m.marcadores||[]).indexOf(mk.id)>=0})}
  function inboxMarcadoresNaLeitura(m){if(INBX.demo)return null;var l=NUCLEO.inbMarcadores(m,inboxProvedor(m.conta_id),INBX.pastas);if(!l.length&&!m.importante)return null;
    return h("div",{class:"inb-leit-marcs","aria-label":"Do provedor"},m.importante?h("span",{class:"inb-marc inb-marc--importante"},inboxIco("importante"),h("span",{text:"Importante"})):null,l.map(inboxMarcChip))}
  /* entrega um arquivo gerado no aparelho: Compartilhar (no iPhone, Salvar em Arquivos) e, sem ele, o download comum */
  function inboxEntregar(bytes,nome,tipo,pronto){
    var baixar=function(){try{var url=URL.createObjectURL(new Blob([bytes],{type:tipo})),a=document.createElement("a");a.href=url;a.download=nome;a.rel="noopener";document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url)},60000);pronto(true)}catch(e){logErro("inbox",e);pronto(false)}},arq=null;
    try{if(typeof File==="function")arq=new File([bytes],nome,{type:tipo})}catch(e){arq=null}
    if(arq&&navigator.share&&navigator.canShare&&navigator.canShare({files:[arq]})){navigator.share({files:[arq],title:nome}).then(function(){pronto(true)},function(e){if(e&&e.name==="AbortError"){pronto(null);return}baixar()});return}
    baixar()}
  function inboxB64Bytes(b){var bin=atob(b),u=new Uint8Array(bin.length),i;for(i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
  /* o original (.eml) do Gmail e do Outlook: pedido na hora, vira arquivo no aparelho e não fica guardado no RAC */
  function inboxBaixarEml(m){
    if(INBX.baixando)return;var nome=NUCLEO.inbNomeEml(m.assunto);
    INBX.baixando=m.id+"|eml";INBX.menuMais=null;INBX.aviso={tipo:"ok",t:"Preparando o original da mensagem…"};inboxDesenhar();
    inboxChamar("baixar_eml",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){
      INBX.baixando=null;
      if(!r.ok){INBX.aviso={tipo:"erro",t:NUCLEO.inbErroTexto(r.erro)};inboxDesenhar();return}
      var bytes;try{bytes=inboxB64Bytes(r.base64)}catch(e){INBX.aviso={tipo:"erro",t:"Não consegui preparar o original."};inboxDesenhar();return}
      inboxEntregar(bytes,nome,"message/rfc822",function(ok){INBX.aviso=ok===null?null:ok?{tipo:"ok",t:"Original pronto: "+nome+" ("+inboxTamanho(r.tamanho)+"). Ele não fica guardado no RAC."}:{tipo:"erro",t:"Não consegui salvar o original neste aparelho."};inboxDesenhar()})})}
  /* ---- Central de anexos: as mensagens com anexo (do cache), com os arquivos de cada uma lidos na hora ao abrir ---- */
  var INB_AX_TELA=100,INB_AX_PERIODOS=[["30","30 dias"],["90","90 dias"],["0","Tudo"]];
  function inboxAnexosFora(){return INBX.pastas.filter(function(p){return p.uso==="lixo"||p.uso==="spam"}).map(function(p){return p.id})}
  function inboxAnexosTela(){
    var per=INBX.axPeriodo==null?"90":INBX.axPeriodo,conta=INBX.axConta||"todas",todas=INBX.msgs.map(NUCLEO.inbLinhaMensagem).filter(Boolean);
    var lista=NUCLEO.inbAnexosCentral(todas,{conta:conta,dias:Number(per),busca:INBX.axBusca,fora:inboxAnexosFora()}),T=inboxTelaVista("Central de anexos",NUCLEO.inbPlural(lista.length,"mensagem com anexo","mensagens com anexo")),corpo=T.corpo;
    corpo.appendChild(inboxBuscaVista("inb-ax-busca","axBusca","Buscar por remetente ou assunto"));
    var chips=h("div",{class:"inb-fchips inb-ax-filtros",role:"group","aria-label":"Filtrar por conta"}),chip=function(at,rot,fn,extra){var b=h("button",{type:"button",class:"inb-chip-filtro"+(at?" inb-chip-filtro--ativo":""),"aria-pressed":at?"true":"false"},extra||null,rot?h("span",{text:rot}):null);b.onclick=fn;return b};
    chips.appendChild(chip(conta==="todas","Todas as contas",function(){INBX.axConta="todas";INBX.axAberto=null;inboxDesenhar()}));
    if(INBX.contas.length>1)INBX.contas.forEach(function(c){chips.appendChild(chip(conta===c.id,"",function(){INBX.axConta=c.id;INBX.axAberto=null;inboxDesenhar()},inboxMarcaConta(c)))});
    corpo.appendChild(chips);
    var pchips=h("div",{class:"inb-fchips inb-ax-periodo",role:"group","aria-label":"Período"});
    INB_AX_PERIODOS.forEach(function(x){pchips.appendChild(chip(per===x[0],x[1],function(){INBX.axPeriodo=x[0];INBX.axAberto=null;inboxDesenhar()}))});
    corpo.appendChild(pchips);
    if(!todas.some(function(m){return m.anexo})){corpo.appendChild(inboxVazio("clip","Nenhum anexo ainda","As mensagens com anexo aparecem aqui a partir das caixas sincronizadas."));return T.col}
    if(!lista.length){corpo.appendChild(inboxVazio("buscar","Nenhuma mensagem com anexo neste filtro","Tente outra conta, outro período ou outra busca."));return T.col}
    var ul=h("div",{class:"inb-ax-lista",role:"list"});
    lista.slice(0,INB_AX_TELA).forEach(function(m){ul.appendChild(inboxAnexoLinha(m))});
    corpo.appendChild(ul);
    if(lista.length>INB_AX_TELA)corpo.appendChild(h("p",{class:"inb-nota",text:"Mostrando "+INB_AX_TELA+" de "+lista.length+". Use a busca ou o período para achar as outras."}));
    corpo.appendChild(h("p",{class:"inb-nota",text:"Os arquivos são lidos na hora no provedor e não ficam guardados no RAC. A lista mostra as mensagens já sincronizadas."}));
    return T.col}
  function inboxAnexoLinha(m){
    var aberto=INBX.axAberto===m.id,el=h("div",{class:"inb-ax"+(aberto?" inb-ax--aberto":""),role:"listitem"}),c=inboxContaPorId(m.conta_id),
      b=h("button",{type:"button",class:"inb-ax-linha","aria-expanded":aberto?"true":"false","data-msg":m.id},h("span",{class:"inb-ax-ico","aria-hidden":"true"},inboxIco("clip")),
        h("span",{class:"inb-ax-txt"},h("span",{class:"inb-ax-topo"},h("b",{class:"inb-ax-de",text:m.remetente}),h("span",{class:"inb-hora",text:NUCLEO.inbHora(m.recebida)})),h("span",{class:"inb-ax-assunto",text:m.assunto}),
          INBX.contas.length>1&&c?h("span",{class:"inb-ax-conta"},inboxMarcaConta(c,"inb-conta-marca--linha")):null));
    b.onclick=function(){INBX.axAberto=aberto?null:m.id;if(!aberto)inboxAnexosCarregar(m);inboxDesenhar()};el.appendChild(b);
    if(aberto)el.appendChild(inboxAnexosDetalhe(m));
    return el}
  function inboxAnexosCarregar(m){INBX.axDet=INBX.axDet||{};var d=INBX.axDet[m.id];if(d&&(d.estado==="ok"||d.estado==="carregando"))return;
    INBX.axDet[m.id]={estado:"carregando"};
    inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){INBX.axDet[m.id]=r.ok?{estado:"ok",anexos:(r.anexos||[]).filter(function(a){return !a.inline})}:{estado:"erro",erro:r.erro};inboxDesenhar()})}
  function inboxAnexosDetalhe(m){
    var d=(INBX.axDet||{})[m.id]||{estado:"carregando"},box=h("div",{class:"inb-ax-det rac-pilha"});
    if(d.estado==="carregando")box.appendChild(h("p",{class:"inb-nota",role:"status",text:"Lendo os anexos no provedor…"}));
    else if(d.estado==="erro"){var re=rkBtn("sec","Tentar de novo");re.onclick=function(){delete INBX.axDet[m.id];inboxAnexosCarregar(m);inboxDesenhar()};box.appendChild(h("div",{class:"rac-pilha"},h("p",{class:"inb-nota",role:"alert",text:NUCLEO.inbErroTexto(d.erro)}),re))}
    else if(!d.anexos.length)box.appendChild(h("p",{class:"inb-nota",text:"Esta mensagem não tem arquivos para baixar (só imagens dentro do texto)."}));
    else{var l=h("div",{class:"inb-anexos inb-ax-arquivos"});
      d.anexos.forEach(function(a){var chave=m.id+"|"+a.parte,bx=rkBtn("sec",INBX.baixando===chave?"Baixando…":"Baixar"),tipo=NUCLEO.inbTipoArquivo(a.nome,a.tipo);
        if(INBX.baixando)bx.setAttribute("disabled","disabled");bx.setAttribute("aria-label","Baixar "+(a.nome||"anexo"));bx.onclick=function(){inboxBaixarAnexo(m,a)};
        l.appendChild(h("span",{class:"inb-arquivo inb-arquivo--"+tipo},h("span",{class:"inb-arquivo-tipo",text:inboxExt(a)}),h("span",{class:"inb-arquivo-txt"},h("b",{text:a.nome||"(sem nome)"}),h("span",{text:inboxTamanho(a.tamanho)})),bx))});
      box.appendChild(l)}
    var abrir=rkBtn("ter","Abrir a mensagem");abrir.onclick=function(){INBX.vista=null;INBX.conta=m.conta_id;INBX.pasta=m.pasta_id;INBX.uni="entrada";inboxAbrirMsg(m.id)};
    box.appendChild(h("div",{class:"inb-compor-acoes"},abrir));
    return box}
  /* ---- o que cada conta faz no RAC (capacidade à vista) ---- */
  function inboxCapacidadesCartao(){
    var box=h("div",{class:"rac-pilha inb-cap"});
    INBX.contas.forEach(function(c){var k=NUCLEO.inbCapacidades(c.provedor),item=function(ok,txt){return h("li",{class:ok?"inb-cap-sim":"inb-cap-nao"},h("span",{class:"inb-cap-marca","aria-hidden":"true",text:ok?"✓":"–"}),h("span",{text:txt}))};
      box.appendChild(h("div",{class:"inb-cap-conta","data-conta":c.id},h("p",{class:"inb-cap-tit"},inboxMarcaConta(c),h("span",{class:"inb-cap-end",text:c.endereco})),
        h("ul",{class:"inb-cap-lista"},item(!!k.marcadores,k.marcadores||"Sem marcadores no provedor (o iCloud não tem)"),item(k.importante,k.importante?"“Importante” do provedor":"Sem “Importante” no provedor"),
          item(k.eml,k.eml?"Baixar o original (.eml)":"Original (.eml) ainda não disponível"),item(k.html,k.html?"Assinatura formatada (HTML)":"Assinatura sai só em texto"),
          item(k.busca,k.busca?"Busca no provedor":"Busca só no que já foi sincronizado"),item(true,"Anexos até "+k.anexos+" por mensagem"))))});
    box.appendChild(h("p",{class:"inb-nota",text:"Os marcadores e o Importante vêm do Gmail e do Outlook e mudam só por lá. As categorias do RAC (abaixo) continuam guardadas só no RAC."}));
    return h("div",{class:"inb-gc-conta inb-gc-cap"},rkCard("O que cada conta faz",box))}
  /* ---- assinatura formatada (HTML): um editor visual simples para a padrão ou para uma conta; salvar grava também a versão em texto da mesma assinatura ---- */
  function inboxAssinHtmlSalvas(){return NUCLEO.inbAssinaturasHtml(inboxPref("inboxAssinaturaHtml"))}
  function inboxAssinHtmlCartao(){
    var salvas=inboxAssinHtmlSalvas(),alvo=INBX.asHtmlAlvo||"padrao";if(alvo!=="padrao"&&!inboxContaPorId(alvo))alvo="padrao";
    var st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:""}),box=h("div",{class:"rac-pilha inb-assin-html"});
    box.appendChild(h("p",{class:"inb-nota",text:"Com negrito, itálico, link e logotipo. Vai formatada pelo Gmail e pelo Outlook; o iCloud envia a versão em texto da mesma assinatura."}));
    var sel=h("select",{class:"rac-campo-entrada",id:"inb-ash-alvo"});[["padrao","Assinatura padrão"]].concat(INBX.contas.map(function(c){return [c.id,"Conta "+c.apelido]})).forEach(function(x){var o=h("option",{value:x[0],text:x[1]+(salvas[x[0]]?" (formatada)":"")});if(x[0]===alvo)o.selected=true;sel.appendChild(o)});
    sel.onchange=function(){INBX.asHtmlAlvo=sel.value;inboxDesenhar()};
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-ash-alvo",text:"Editar a assinatura de"}),sel));
    var ed=h("div",{class:"inb-ash-editor rac-campo-entrada",id:"inb-ash-editor",contenteditable:"true",role:"textbox","aria-multiline":"true","aria-label":"Assinatura formatada",spellcheck:"true"});
    var inicial=salvas[alvo];if(!inicial){var txt=alvo==="padrao"?NUCLEO.inbAssinatura(inboxPref("inboxAssinatura")):(NUCLEO.inbAssinaturas(inboxPref("inboxAssinaturas"))[alvo]||{}).nova||NUCLEO.inbAssinatura(inboxPref("inboxAssinatura"));inicial=NUCLEO.inbEscHtml(txt).replace(/\n/g,"<br>")}
    ed.innerHTML=NUCLEO.inbAssinaturaHtmlLimpa(inicial)||"";
    var cmd=function(c,v){try{ed.focus();document.execCommand(c,false,v||null)}catch(e){}},barra=h("div",{class:"inb-ash-barra",role:"toolbar","aria-label":"Formatação"});
    [["bold","Negrito","N"],["italic","Itálico","I"],["underline","Sublinhado","S"]].forEach(function(x){var b=h("button",{type:"button",class:"inb-ash-btn inb-ash-btn--"+x[0],"aria-label":x[1],title:x[1],text:x[2]});b.onmousedown=function(e){e.preventDefault()};b.onclick=function(){cmd(x[0])};barra.appendChild(b)});
    var url=h("input",{class:"rac-campo-entrada",id:"inb-ash-url",type:"url",inputmode:"url",autocomplete:"off",placeholder:"https://…"});
    var lk=rkBtn("ter","Pôr link no texto marcado"),logo=rkBtn("ter","Inserir logotipo");lk.onmousedown=function(e){e.preventDefault()};logo.onmousedown=function(e){e.preventDefault()};
    lk.onclick=function(){var u=String(url.value||"").trim();if(!/^(https?:\/\/|mailto:)\S{3,}$/i.test(u)){st.textContent="Escreva o endereço completo do link (https://… ou mailto:…) no campo abaixo.";return}cmd("createLink",u);st.textContent=""};
    logo.onclick=function(){var u=String(url.value||"").trim();if(!/^https:\/\/\S{6,}$/i.test(u)){st.textContent="Para o logotipo, use o endereço https:// de uma imagem já publicada (o Gmail e o Outlook a buscam na hora).";return}cmd("insertHTML",'<img src="'+NUCLEO.inbEscHtml(u)+'" alt="logotipo" width="140">');st.textContent=""};
    box.appendChild(barra);box.appendChild(ed);
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-ash-url",text:"Endereço (link ou imagem do logotipo)"}),url,h("div",{class:"inb-compor-acoes inb-ash-acoes-url"},lk,logo)));
    var sal=rkBtn("sec","Salvar assinatura formatada"),rm=rkBtn("ter","Voltar a só texto");
    sal.onclick=function(){var limpo=NUCLEO.inbAssinaturaHtmlLimpa(ed.innerHTML),texto=limpo?NUCLEO.inbTextoDeHtml(limpo):"";
      if(!limpo||!texto){st.textContent="A assinatura formatada precisa ter algum texto (além do logotipo).";return}
      var o=inboxAssinHtmlSalvas();o[alvo]=limpo;inboxPrefGravar("inboxAssinaturaHtml",o,st);
      if(alvo==="padrao")inboxPrefGravar("inboxAssinatura",texto,st);
      else{var as=NUCLEO.inbAssinaturas(inboxPref("inboxAssinaturas")),at=as[alvo]||{nova:"",resposta:""};as[alvo]={nova:texto,resposta:at.resposta&&at.resposta!==at.nova?at.resposta:""};inboxPrefGravar("inboxAssinaturas",NUCLEO.inbAssinaturas(as),st)}
      st.textContent="Assinatura formatada salva. A versão em texto foi atualizada junto.";ed.innerHTML=limpo};
    rm.onclick=function(){var o=inboxAssinHtmlSalvas();if(!o[alvo]){st.textContent="Esta assinatura já é só texto.";return}delete o[alvo];inboxPrefGravar("inboxAssinaturaHtml",o,st);st.textContent="Pronto: esta assinatura volta a sair só em texto.";INBX.asHtmlAlvo=alvo;inboxDesenhar()};
    box.appendChild(h("div",{class:"inb-compor-acoes"},rm,sal));box.appendChild(st);
    return h("div",{class:"inb-gc-conta inb-gc-assin-html"},rkCard("Assinatura formatada",box))}
  /* no envio: a versão em HTML, quando a conta a envia (Gmail e Outlook) e a assinatura em texto está intacta no corpo */
  function inboxHtmlDoEnvio(contaId,texto){if(!NUCLEO.inbCapacidades(inboxProvedor(contaId)).html)return null;var s=inboxAssinHtmlSalvas(),cands=[s[contaId],s.padrao].filter(Boolean);return cands.length?NUCLEO.inbHtmlEnvio(texto,cands):null}
  /* ---- Evolução Lote 5: prioridade sugerida (regras na hora; a IA só no clique) e busca em linguagem natural (regras na hora; a IA só no Enter). Tudo fica só no RAC ---- */
  var INB_PRIO_CTX=null,INB_PRIO_ROT={alta:"Alta",normal:"Normal",baixa:"Baixa"};
  function inboxPrioCtx(){var a=Date.now();if(INB_PRIO_CTX&&a-INB_PRIO_CTX.t<300)return INB_PRIO_CTX.c;
    var c={pref:NUCLEO.inbPrioridadePref(inboxPref("inboxPrioridade")),favoritos:NUCLEO.inbPrioFavoritos(inboxPref("inboxContatos"))};INB_PRIO_CTX={t:a,c:c};return c}
  function inboxPrio(m){return NUCLEO.inbPrioridade(m,inboxPrioCtx())}
  function inboxPrioGravar(p,st){INB_PRIO_CTX=null;inboxPrefGravar("inboxPrioridade",p,st)}
  /* o selo "Alta" na linha; tocar nele mostra o motivo logo abaixo (sem abrir a mensagem) */
  function inboxPrioSelo(m,p){if(INBX.demo||!p||p.nivel!=="alta")return null;
    var s=h("span",{class:"inb-prio inb-prio--alta","aria-hidden":"true",title:p.motivos[0],text:"Alta"});
    s.onclick=function(ev){if(ev){if(ev.stopPropagation)ev.stopPropagation();if(ev.preventDefault)ev.preventDefault()}INBX.prioVer=INBX.prioVer===m.id?null:m.id;inboxDesenhar()};return s}
  function inboxPrioMotivoLinha(m,p){if(INBX.demo||INBX.prioVer!==m.id||!p||p.nivel!=="alta")return null;return h("span",{class:"inb-prio-motivo",text:"Por quê: "+p.motivos.join(" ")})}
  /* na leitura: a prioridade com o motivo; Mudar corrige (esta mensagem ou sempre para o remetente) e oferece a análise da IA */
  function inboxPrioLeitura(m){if(INBX.demo)return null;
    var p=inboxPrio(m),aberto=INBX.prioEditar===m.id,box=h("div",{class:"inb-prio-leit"+(p.nivel==="alta"?" inb-prio-leit--alta":"")});
    var mudar=h("button",{type:"button",class:"inb-prio-mudar","aria-expanded":aberto?"true":"false",text:aberto?"Fechar":"Mudar"});mudar.onclick=function(){INBX.prioEditar=aberto?null:m.id;inboxDesenhar()};
    box.appendChild(h("div",{class:"inb-prio-leit-topo"},h("span",{class:"inb-prio inb-prio--"+p.nivel,text:"Prioridade "+INB_PRIO_ROT[p.nivel].toLowerCase()}),h("span",{class:"inb-prio-leit-mot",text:p.motivos.join(" ")}),mudar));
    if(!aberto)return box;
    var sempre=h("input",{type:"checkbox",id:"inb-prio-sempre"});if(p.fonte==="remetente")sempre.checked=true;
    var niveis=h("div",{class:"inb-prio-niveis",role:"group","aria-label":"Prioridade desta mensagem"});
    NUCLEO.INB_PRIO_NIVEIS.forEach(function(x){var at=p.nivel===x[0]&&p.fonte!=="regra",b=h("button",{type:"button",class:"inb-chip-filtro"+(at?" inb-chip-filtro--ativo":""),"aria-pressed":at?"true":"false",text:x[1]});
      b.onclick=function(){var s=!!sempre.checked;inboxPrioGravar(NUCLEO.inbPrioridadeCorrigir(inboxPref("inboxPrioridade"),m,x[0],s));
        INBX.aviso={tipo:"ok",t:s?"Prioridade "+x[1].toLowerCase()+" para tudo de "+m.endereco+".":"Prioridade "+x[1].toLowerCase()+" nesta mensagem."};inboxDesenhar()};niveis.appendChild(b)});
    box.appendChild(niveis);
    if(NUCLEO.inbEndNorm(m.endereco))box.appendChild(h("label",{class:"inb-prio-sempre","for":"inb-prio-sempre"},sempre,h("span",{text:"Sempre assim para "+m.endereco})));
    if(p.fonte!=="regra"){var volta=rkBtn("ter","Voltar à sugestão automática");
      volta.onclick=function(){var q=NUCLEO.inbPrioridadePref(inboxPref("inboxPrioridade"));delete q.msgs[m.id];if(p.fonte==="remetente")q=NUCLEO.inbPrioridadeSemRegra(q,m.endereco);inboxPrioGravar(q);inboxDesenhar()};box.appendChild(volta)}
    box.appendChild(inboxPrioIa(m));
    box.appendChild(h("p",{class:"inb-nota",text:"A prioridade fica só no RAC: nada muda no Gmail, no Outlook nem no iCloud."}));
    return box}
  function inboxPrioIa(m){var P=NUCLEO.inbIaPrefs(inboxPref("inboxIa")),box=h("div",{class:"inb-prio-ia"});if(!P.prioridade||!isOwner())return box;
    var S=(INBX.prioIa||{})[m.id];
    if(!S){var b=rkBtn("sec","Analisar com IA");b.onclick=function(){inboxPrioIaPedir(m)};box.appendChild(b);box.appendChild(h("p",{class:"inb-nota",text:"Uma análise curta do texto, só agora. A sugestão só vale se você tocar em Usar."}));return box}
    if(S.estado==="carregando"){box.appendChild(h("p",{class:"inb-nota",role:"status",text:"Analisando a mensagem…"}));return box}
    if(S.estado==="erro"){box.appendChild(h("p",{class:"inb-nota",role:"alert",text:S.msg}));var r=rkBtn("ter","Tentar de novo");r.onclick=function(){delete INBX.prioIa[m.id];inboxPrioIaPedir(m)};box.appendChild(r);return box}
    var rot=INB_PRIO_ROT[S.dados.prioridade].toLowerCase(),u=rkBtn("sec","Usar esta prioridade");
    u.onclick=function(){inboxPrioGravar(NUCLEO.inbPrioridadeCorrigir(inboxPref("inboxPrioridade"),m,S.dados.prioridade,false));INBX.aviso={tipo:"ok",t:"Prioridade "+rot+" nesta mensagem."};inboxDesenhar()};
    box.appendChild(h("div",{class:"inb-prio-ia-res",role:"status"},h("b",{text:"A IA sugere prioridade "+rot}),h("span",{text:S.dados.motivo}),S.guardado?h("span",{class:"inb-prio-ia-guard",text:"Análise guardada (sem custo novo)."}):null));
    box.appendChild(u);return box}
  function inboxPrioIaPedir(m){INBX.prioIa=INBX.prioIa||{};var S={estado:"carregando"};INBX.prioIa[m.id]=S;inboxDesenhar();var red=function(){if(INBX.prioIa[m.id]===S)inboxDesenhar()};
    Promise.resolve().then(function(){return SB.from("inbox_ia").select("resultado,criado").eq("tipo","prioridade").eq("ref",m.id).limit(1)}).then(sbOk).then(function(l){return l&&l[0]||null},function(){return null}).then(function(row){
      var g=row&&NUCLEO.inbIaPrioridadeOk(row.resultado);if(g){S.estado="ok";S.dados=g;S.guardado=true;red();return}
      return inboxIaTextos([m]).then(function(itens){
        if(!itens.length){S.estado="erro";S.msg="Não consegui ler o texto da mensagem. Nada foi enviado à IA.";red();return}
        var chave=iaNovaChave();
        return Promise.resolve(racIA("inbox","inbox.prioridade",{texto:NUCLEO.inbIaTexto(itens).slice(0,6000),imagens:[]},{data:inboxIaDias(new Date())},chave)).then(function(x){
          var res=x&&x.resultado,ok=x&&x.ok&&x.modo==="REAL"&&res&&!res._demo&&x.id,d=ok?NUCLEO.inbIaPrioridadeOk(res):null;
          if(!d){S.estado="erro";S.msg=ok?"A IA respondeu num formato inesperado. O custo aparece em Custos de IA.":inboxIaErro(x);red();return}
          S.estado="ok";S.dados=d;red();
          return Promise.resolve().then(function(){return SB.from("inbox_ia").insert({tipo:"prioridade",ref:m.id,resultado:d,modelo:(x.consumo&&x.consumo.modelo)||"claude-haiku-5-5",ia_uso_id:x.id,chave:chave})}).then(sbOk)
            .then(null,function(e){logErro("Inbox (guardar prioridade)",e)})},
          function(e){S.estado="erro";S.msg="Não consegui falar com a IA ("+(e&&e.message||e)+"). Se a chamada saiu, ela aparece em Custos de IA e não se repete sozinha.";red()})})},
      function(e){S.estado="erro";S.msg="Falhou antes de enviar; nada foi cobrado.";logErro("Inbox (prioridade)",e);red()})}
  /* Gerenciar contas: como a prioridade é sugerida e as regras por remetente (remover) */
  function inboxPrioCartao(){var p=NUCLEO.inbPrioridadePref(inboxPref("inboxPrioridade")),ks=Object.keys(p.remetentes).sort(),st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:""}),box=h("div",{class:"rac-pilha"});
    box.appendChild(h("p",{class:"inb-nota",text:"O RAC sugere a prioridade na hora, sem IA: Importante do provedor, contatos favoritos e assunto de cobrança ou prazo sobem; abas de promoções, envios automáticos e propaganda descem. Só a prioridade alta ganha selo na lista. Para mudar, abra a mensagem e toque em Mudar."}));
    if(!ks.length)box.appendChild(h("p",{class:"inb-nota",text:"Nenhuma regra por remetente ainda."}));
    else{var ul=h("ul",{class:"inb-prio-regras"});
      ks.forEach(function(e){var rm=rkBtn("ter","Remover");rm.setAttribute("aria-label","Remover a regra de "+e);rm.onclick=function(){inboxPrioGravar(NUCLEO.inbPrioridadeSemRegra(inboxPref("inboxPrioridade"),e),st);inboxDesenhar()};
        ul.appendChild(h("li",{class:"inb-prio-regra"},h("span",{class:"inb-prio inb-prio--"+p.remetentes[e],text:INB_PRIO_ROT[p.remetentes[e]]}),h("span",{class:"inb-prio-regra-end",text:e}),rm))});
      box.appendChild(ul)}
    box.appendChild(st);return h("div",{class:"inb-gc-conta inb-gc-prio"},rkCard("Prioridade",box))}
  /* ---- busca em linguagem natural: a frase vira chips (tirar um chip devolve as palavras à busca por texto) ---- */
  var INB_BN_CT=null;
  function inboxBuscaContatos(){var a=Date.now(),n=INBX.msgs.length;if(INB_BN_CT&&INB_BN_CT.n===n&&a-INB_BN_CT.t<5000)return INB_BN_CT.l;
    var l=[];try{l=inboxContatosLista().map(function(c){return {nome:c.nome,ends:c.ends}})}catch(e){l=[]}INB_BN_CT={t:a,n:n,l:l};return l}
  function inboxBuscaInterp(){var f=INBX.busca||"";if(INBX.demo||INBX.contato||!f)return null;
    var ia=(INBX.buscaIAs||{})[f],bn=ia&&ia.estado==="ok"?ia.r:NUCLEO.inbBuscaNatural(f,{contas:INBX.contas,contatos:inboxBuscaContatos(),agora:Date.now()});
    var ef=NUCLEO.inbBuscaEfetiva(bn,INBX.buscaTirar&&INBX.buscaTirar.f===f?INBX.buscaTirar.ks:[]);ef.bn=bn;ef.ia=!!(ia&&ia.estado==="ok");return ef}
  /* o que vai ao Gmail e ao Outlook: o texto que sobrou; sem texto, o remetente entendido */
  function inboxBuscaTermoProv(){var I=inboxBuscaInterp(),t=I?I.termo:INBX.busca;if(!NUCLEO.inbTermoProvedor(t)&&I&&I.filtros.de)t=I.filtros.de;return NUCLEO.inbTermoProvedor(t)}
  /* "Nada encontrado": com filtros entendidos, diz o que fazer em vez de repetir a frase inteira */
  function inboxBuscaVazioTxt(){var I=inboxBuscaInterp();
    if(I&&I.chips.length)return "Nenhuma mensagem atende a todos os filtros acima"+(I.termo?" com o texto “"+I.termo.slice(0,60)+"”":"")+". Toque num filtro para tirá-lo.";
    return "Nenhuma mensagem tem “"+INBX.busca.slice(0,60)+"”. A busca olha todas as pastas (fora da Lixeira e do Spam) e, no Gmail e no Outlook, também o texto das mensagens."}
  function inboxBuscaChips(){if(INBX.demo||INBX.contato||!INBX.busca)return null;
    var f=INBX.busca,I=inboxBuscaInterp(),ia=(INBX.buscaIAs||{})[f],box=h("div",{class:"inb-bn",role:"group","aria-label":"Filtros entendidos na busca"});
    if(I&&I.chips.length){
      I.chips.forEach(function(c){var b=h("button",{type:"button",class:"inb-chip-filtro inb-chip-filtro--ativo inb-bn-chip","aria-label":"Tirar o filtro "+c.rot},h("span",{text:c.rot}),h("span",{class:"inb-bn-x","aria-hidden":"true",text:"×"}));
        b.onclick=function(){var t=INBX.buscaTirar&&INBX.buscaTirar.f===f?INBX.buscaTirar:{f:f,ks:[]};t.ks.push(c.k);INBX.buscaTirar=t;inboxBuscaRemotaAgendar();inboxDesenhar()};box.appendChild(b)});
      if(I.termo)box.appendChild(h("span",{class:"inb-bn-termo",text:"e o texto “"+I.termo+"”"}));
      if(I.ia)box.appendChild(h("span",{class:"inb-bn-ia",text:"Entendido pela IA"}));
      return box}
    if(ia&&ia.estado==="carregando"){box.appendChild(h("p",{class:"inb-nota",role:"status",text:"A IA está entendendo a frase…"}));return box}
    if(ia&&ia.estado==="erro"){box.appendChild(h("p",{class:"inb-nota",role:"status",text:ia.msg}));return box}
    var P=NUCLEO.inbIaPrefs(inboxPref("inboxIa"));
    if(P.busca&&isOwner()&&NUCLEO.inbBuscaPedeIa(f,I&&I.bn)){var b=h("button",{type:"button",class:"inb-bn-btn"},inboxIco("buscar"),h("span",{text:"Entender a frase com IA"}));b.onclick=function(){inboxBuscaIa(f)};
      box.appendChild(b);box.appendChild(h("span",{class:"inb-bn-dica",text:"ou toque em Buscar no teclado"}));return box}
    return null}
  function inboxBuscaIa(f){var P=NUCLEO.inbIaPrefs(inboxPref("inboxIa"));if(!P.busca||!isOwner()||!f||INBX.demo)return;
    INBX.buscaIAs=INBX.buscaIAs||{};var cur=INBX.buscaIAs[f];if(cur&&(cur.estado==="carregando"||cur.estado==="ok"))return;
    var S={estado:"carregando"};INBX.buscaIAs[f]=S;inboxBuscaRedesenhar();
    var chave=iaNovaChave(),contas=INBX.contas.map(function(c){return c.apelido}).join(", ").slice(0,60);
    Promise.resolve(racIA("inbox","inbox.busca",{texto:f.slice(0,300),imagens:[]},{data:inboxIaDias(new Date()),contas:contas},chave)).then(function(x){
      var res=x&&x.resultado,ok=x&&x.ok&&x.modo==="REAL"&&res&&!res._demo,r=ok?NUCLEO.inbIaBuscaOk(res,INBX.contas):null;
      if(!r){S.estado="erro";S.msg=ok?"A IA respondeu num formato inesperado; a busca segue pelo texto.":inboxIaErro(x)}
      else if(!r.entendeu){S.estado="erro";S.msg="A IA não achou filtros nesta frase; a busca segue pelo texto."}
      else{S.estado="ok";S.r=r}
      if(INBX.busca===f)inboxBuscaRemotaAgendar();inboxBuscaRedesenhar()},
      function(){S.estado="erro";S.msg="Não consegui falar com a IA; a busca segue pelo texto.";inboxBuscaRedesenhar()})}
  /* ---- Evolução Lote 6: contexto de outros módulos ("No RAC") na leitura. Regras, sem IA (NUCLEO.inbContextoConsultas): até 3 consultas à busca global dos provedores (js/prov.js, com a
     sessão do dono, só leitura). O cartão só aparece quando há algo; cada item leva à tela dele. Nada é gravado, nada vai ao provedor de e-mail. Uma vez por mensagem na sessão. ---- */
  var INB_CTX={},INB_CTX_ESP=null;
  var INB_CTX_MODS=["prov-agenda","prov-lembretes","prov-fiscal","prov-compras","prov-captura","prov-memorias","prov-registros","prov-biblioteca"];
  function inboxContextoEspacos(){if(!INB_CTX_ESP)INB_CTX_ESP=Promise.resolve().then(function(){return SB.rpc("rac_iniciar_espacos")}).then(sbOk).then(function(l){return l||[]},function(){INB_CTX_ESP=null;return []});return INB_CTX_ESP}
  function inboxContextoBuscar(m){   /* o orquestrador (prov) vem com o Inbox (MOD_DEPS); os provedores dos módulos, só na primeira leitura */
  var id=m.id,qs=NUCLEO.inbContextoConsultas({assunto:m.assunto,remetente:m.remetente,endereco:m.endereco});
    if(!qs.length){INB_CTX[id]={estado:"ok",itens:[]};return}
    INB_CTX[id]={estado:"carregando",itens:[]};
    Promise.resolve().then(function(){return precisa(INB_CTX_MODS)}).then(inboxContextoEspacos).then(function(esp){
      return Promise.all(qs.map(function(q){return provBuscar({texto:q.texto,limite:5,espacos:esp,tempo:5000,filtros:{dominios:NUCLEO.INB_CTX_DOMINIOS}}).then(function(r){return {consulta:q,itens:r.itens,parcial:r.parcial}},function(){return {consulta:q,itens:[],parcial:true}})}))})
    .then(function(rs){INB_CTX[id]={estado:"ok",itens:NUCLEO.inbContextoJuntar(rs),parcial:rs.some(function(r){return r.parcial})}},function(e){INB_CTX[id]={estado:"erro",itens:[]};try{logErro("inbox contexto",e)}catch(x){}})
    .then(function(){if(INBX.msg===id&&INB_CTX[id].itens.length)inboxDesenhar()})}
  function inboxContextoAbrir(x){if(x.externo){window.open(x.link,"_blank","noopener");return}if(location.hash===x.link)route();else location.hash=x.link}
  function inboxContextoCartao(m){if(INBX.demo||!isOwner()||!m||!m.id)return null;
    if(!INB_CTX[m.id])inboxContextoBuscar(m);
    var c=INB_CTX[m.id];if(!c||c.estado!=="ok"||!c.itens.length)return null;   /* só quando há algo (decisão do dono) */
    var lista=h("ul",{class:"inb-ctx-lista"});
    c.itens.forEach(function(x){var a=h("a",{class:"inb-ctx-item",href:x.link,target:x.externo?"_blank":null,rel:x.externo?"noopener":null});
      try{a.appendChild(RACcat.deMeta({categoria:x.categoria,tipo:x.tipo,dominio:x.dominio}))}catch(e){}
      var meta=[x.origem];if(x.quando)meta.push(dataBR(NUCLEO.tlDia(x.quando)));
      a.appendChild(h("span",{class:"inb-ctx-txt"},h("b",{text:x.titulo}),x.resumo?h("span",{class:"inb-ctx-res",text:x.resumo}):null,h("span",{class:"inb-ctx-meta",text:meta.join(" · ")}),h("span",{class:"inb-ctx-mot",text:NUCLEO.inbContextoMotivo(x.motivos)})));
      a.onclick=function(e){if(e&&(e.metaKey||e.ctrlKey||e.shiftKey))return;if(e&&e.preventDefault)e.preventDefault();inboxContextoAbrir(x)};
      lista.appendChild(h("li",null,a))});
    var box=h("section",{class:"inb-ctx","aria-label":"No RAC: o que está ligado a este e-mail"},h("div",{class:"inb-ctx-topo"},h("b",{text:"No RAC"}),h("span",{class:"inb-ctx-n",text:c.itens.length===1?"1 item ligado a este e-mail":c.itens.length+" itens ligados a este e-mail"})),lista);
    if(c.parcial)box.appendChild(h("p",{class:"inb-nota",text:"Alguma parte do RAC não respondeu; pode haver mais."}));
    return box}
  function inboxAbrirVista(v){if(INBX.lote)return;inboxSelLimpar();INBX.vista=v;INBX.gerenciar=false;INBX.contato=null;INBX.busca="";INBX.buscaProv=null;INB_BR_T++;INBX.painel="lista";INBX.msg=null;INBX.leit=null;INBX.menuMais=null;INBX.form=false;INBX.ctAberto=null;INBX.mdForm=null;INBX.rgForm=null;INBX.rgAviso=null;INBX.pn=null;inboxDesenhar()}
  function inboxFecharVista(){INBX.vista=null;INBX.ctAberto=null;INBX.mdForm=null;INBX.rgForm=null;INBX.rgAviso=null;INBX.pn=null;inboxDesenhar()}
  /* cabeçalho das telas próprias (Contatos e Modelos), no mesmo desenho de Gerenciar contas */
  function inboxTelaVista(titulo,sub){
    var col=h("section",{class:"inb-mensagens inb-gerenciar inb-vista","aria-label":titulo}),cab=h("div",{class:"inb-cabeca"}),topo=h("div",{class:"inb-lista-topo"}),barra=h("div",{class:"inb-barra"}),menu=h("button",{type:"button",class:"inb-topo-btn inb-so-movel","aria-label":"Caixas"},inboxIco("menu"));
    menu.onclick=function(){INBX.painel="caixas";inboxDesenhar()};topo.appendChild(barra);barra.appendChild(menu);
    var voltar=h("button",{type:"button",class:"inb-topo-btn inb-gc-voltar","aria-label":"Voltar às mensagens",title:"Voltar às mensagens"},inboxIco("voltar"));voltar.onclick=inboxFecharVista;barra.appendChild(voltar);
    topo.appendChild(h("div",{class:"inb-lista-tit"},h("h2",{class:"inb-titulo",text:titulo}),h("span",{class:"inb-sub",text:sub})));
    cab.appendChild(topo);col.appendChild(cab);var corpo=h("div",{class:"inb-gc-lista inb-vista-corpo"});col.appendChild(corpo);return {col:col,corpo:corpo}}
  /* campo de busca das telas próprias: filtra enquanto se digita, sem perder o foco */
  var INB_VB_T=null;
  function inboxBuscaVista(id,campo,rotulo){
    var inp=h("input",{type:"search",id:id,class:"inb-busca-campo",placeholder:rotulo,"aria-label":rotulo,autocomplete:"off",enterkeyhint:"search",value:INBX[campo]||""});inp.value=INBX[campo]||"";
    inp.oninput=function(){var v=inp.value;clearTimeout(INB_VB_T);INB_VB_T=setTimeout(function(){INBX[campo]=String(v||"").slice(0,120);inboxDesenhar();var n=document.getElementById(id);if(n&&n.focus){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}},180)};
    return h("label",{class:"inb-busca inb-busca--vista"},inboxIco("buscar"),inp)}
  /* ---- Contatos: as pessoas das mensagens guardadas, com o que o dono editou (nome, favorito, grupo, observação). Possíveis duplicados só são marcados: unir pede confirmação ---- */
  var INB_CT_TELA=200;
  function inboxContatosLista(){return NUCLEO.inbContatos(inboxLinhasTodas(),INBX.contas,INBX.pastas,inboxPref("inboxContatos"))}
  function inboxContatoPorEnd(e){e=NUCLEO.inbEndNorm(e);if(!e)return null;return inboxContatosLista().filter(function(c){return c.ends.indexOf(e)>=0})[0]||null}
  function inboxContatosTela(){
    var todos=inboxContatosLista(),pref=inboxPref("inboxContatos"),T=inboxTelaVista("Contatos",NUCLEO.inbPlural(todos.length,"contato","contatos")),corpo=T.corpo;
    corpo.appendChild(inboxBuscaVista("inb-ct-busca","ctBusca","Buscar por nome, e-mail, grupo ou observação"));
    var f=INBX.ctFiltro||"todos",grupos=NUCLEO.inbContatosGrupos(todos),chips=h("div",{class:"inb-fchips inb-ct-filtros",role:"group","aria-label":"Filtrar contatos"});
    [["todos","Todos"],["fav","Favoritos"]].concat(grupos.map(function(g){return ["g:"+g,g]})).forEach(function(x){var at=f===x[0],b=h("button",{type:"button",class:"inb-chip-filtro"+(at?" inb-chip-filtro--ativo":""),"aria-pressed":at?"true":"false",text:x[1]});
      b.onclick=function(){INBX.ctFiltro=x[0];INBX.ctAberto=null;inboxDesenhar()};chips.appendChild(b)});
    corpo.appendChild(chips);
    var dups=NUCLEO.inbContatosDuplicados(todos,pref);
    if(dups.length&&f==="todos"&&!INBX.ctBusca)corpo.appendChild(inboxContatosDuplicados(dups));
    var lista=NUCLEO.inbContatosFiltrar(todos,INBX.ctBusca,f);
    if(!todos.length){corpo.appendChild(inboxVazio("pessoa","Nenhum contato ainda","Os contatos aparecem a partir das mensagens sincronizadas: quem escreveu para você e para quem você escreveu."));return T.col}
    if(!lista.length){corpo.appendChild(inboxVazio("buscar","Nenhum contato encontrado","Tente outro nome, e-mail ou filtro."));return T.col}
    var ul=h("div",{class:"inb-ct-lista",role:"list"});
    lista.slice(0,INB_CT_TELA).forEach(function(c){ul.appendChild(inboxContatoLinha(c,grupos))});
    corpo.appendChild(ul);
    if(lista.length>INB_CT_TELA)corpo.appendChild(h("p",{class:"inb-nota",text:"Mostrando "+INB_CT_TELA+" de "+lista.length+". Use a busca para achar os outros."}));
    corpo.appendChild(h("p",{class:"inb-nota",text:"Os contatos ficam só no RAC: editar ou remover aqui não muda nada no Gmail, no Outlook nem no iCloud."}));
    return T.col}
  function inboxContatosDuplicados(dups){
    var box=h("div",{class:"rac-pilha"});
    dups.slice(0,10).forEach(function(p){var a=p[0],b=p[1],unir=rkBtn("sec","Unir"),sep=rkBtn("ter","São pessoas diferentes");
      unir.onclick=function(){if(!window.confirm("Unir \u201c"+a.nome+"\u201d ("+a.ends[0]+") e ("+b.ends[0]+") num contato só? Os dois endereços passam a ser da mesma pessoa. Dá para desfazer removendo e editando de novo."))return;
        inboxPrefGravar("inboxContatos",NUCLEO.inbContatoUnir(inboxPref("inboxContatos"),a,b));inboxDesenhar()};
      sep.onclick=function(){inboxPrefGravar("inboxContatos",NUCLEO.inbContatoSeparar(inboxPref("inboxContatos"),a,b));inboxDesenhar()};
      box.appendChild(h("div",{class:"inb-ct-dup"},h("p",{class:"inb-ct-dup-txt"},h("b",{text:a.nome}),h("span",{text:a.ends[0]+" e "+b.ends[0]})),h("div",{class:"inb-compor-acoes"},sep,unir)))});
    return h("div",{class:"inb-gc-conta inb-ct-dups"},rkCard("Podem ser a mesma pessoa ("+dups.length+")",h("div",{class:"rac-pilha"},h("p",{class:"inb-nota",text:"Mesmo nome com endereços diferentes. O RAC só marca: nada é unido sem você confirmar."}),box)))}
  function inboxContatoLinha(c,grupos){
    var aberto=INBX.ctAberto===c.id,el=h("div",{class:"inb-ct"+(aberto?" inb-ct--aberto":""),role:"listitem"}),
      cont=[c.recebidas?NUCLEO.inbPlural(c.recebidas,"recebida","recebidas"):"",c.enviadas?NUCLEO.inbPlural(c.enviadas,"enviada","enviadas"):""].filter(Boolean).join(" · "),
      b=h("button",{type:"button",class:"inb-ct-linha","aria-expanded":aberto?"true":"false","data-contato":c.id},h("span",{class:"inb-avatar inb-avatar--g","aria-hidden":"true",text:NUCLEO.inbIniciais(c.nome)}),
        h("span",{class:"inb-ct-txt"},h("span",{class:"inb-ct-nome"},h("b",{text:c.nome}),c.fav?h("span",{class:"inb-ct-fav","aria-label":"Favorito",title:"Favorito",text:"★"}):null,c.grupo?h("span",{class:"inb-chip",text:c.grupo}):null),
          h("span",{class:"inb-ct-end",text:c.ends[0]+(c.ends.length>1?" +"+(c.ends.length-1):"")}),cont?h("span",{class:"inb-ct-meta",text:cont}):null));
    b.onclick=function(){INBX.ctAberto=aberto?null:c.id;inboxDesenhar()};el.appendChild(b);
    if(aberto)el.appendChild(inboxContatoEditor(c,grupos));
    return el}
  function inboxContatoEditor(c,grupos){
    var p="inb-ct-"+NUCLEO.inbIaHash(c.id),st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:""}),
      nome=h("input",{class:"rac-campo-entrada",id:p+"-nome",type:"text",maxlength:NUCLEO.INB_NOME_MAX||120,autocomplete:"off",value:c.nome}),
      grupo=h("input",{class:"rac-campo-entrada",id:p+"-grupo",type:"text",maxlength:40,autocomplete:"off",list:p+"-grupos",value:c.grupo||"",placeholder:"Família, Trabalho…"}),
      dl=h("datalist",{id:p+"-grupos"},grupos.map(function(g){return h("option",{value:g})})),
      nota=h("textarea",{class:"rac-campo-entrada",id:p+"-nota",rows:3,maxlength:NUCLEO.INB_NOTA_MAX}),
      fav=h("input",{type:"checkbox",id:p+"-fav"});nome.value=c.nome;grupo.value=c.grupo||"";nota.value=c.nota||"";fav.checked=!!c.fav;
    var box=h("div",{class:"inb-ct-editor rac-pilha"});
    box.appendChild(h("div",{class:"inb-ct-ends"},h("span",{class:"rac-campo-rotulo",text:c.ends.length>1?"Endereços":"Endereço"}),h("ul",null,c.ends.map(function(e){return h("li",{text:e})}))));
    if(c.contas&&c.contas.length)box.appendChild(h("p",{class:"inb-contato-contas"},h("span",{text:"Conversas pelas contas "}),c.contas.map(function(id){var x=inboxContaPorId(id);return x?inboxMarcaConta(x):null})));
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":p+"-nome",text:"Nome"}),nome));
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":p+"-grupo",text:"Grupo"}),grupo,dl));
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":p+"-nota",text:"Observações (só você vê)"}),nota));
    box.appendChild(h("label",{class:"inb-opcao","for":p+"-fav"},fav,h("span",{text:"Favorito (aparece primeiro)"})));
    var sal=rkBtn("pri","Salvar"),ver=rkBtn("sec","Ver conversas"),esc=rkBtn("sec","Escrever"),rm=rkBtn("ter","Remover da lista");
    sal.onclick=function(){inboxPrefGravar("inboxContatos",NUCLEO.inbContatoSalvar(inboxPref("inboxContatos"),c,{nome:nome.value,grupo:grupo.value,nota:nota.value,fav:fav.checked}),st);st.textContent="Contato salvo.";INBX.ctAberto=null;inboxDesenhar()};
    ver.onclick=function(){INBX.vista=null;inboxIrContato(c.ends[0],c.nome)};
    esc.onclick=function(){INBX.vista=null;inboxCompor("novo");var X=INBX.compor;if(X&&X.modo==="novo"){X.para=c.ends[0];inboxDeSugerir();inboxDesenhar()}};
    if(!inboxPodeEnviar())esc.setAttribute("aria-disabled","true");
    rm.onclick=function(){if(!window.confirm("Remover \u201c"+c.nome+"\u201d da lista de contatos? As mensagens continuam nas caixas; só o contato some desta lista."))return;inboxPrefGravar("inboxContatos",NUCLEO.inbContatoSalvar(inboxPref("inboxContatos"),c,{oculto:true}));INBX.ctAberto=null;inboxDesenhar()};
    box.appendChild(h("div",{class:"inb-compor-acoes inb-ct-acoes"},rm,ver,esc,sal));box.appendChild(st);
    return box}
  /* ---- Modelos de resposta: título, categoria e texto com variáveis ({nome}, {data}…). Inserir um modelo só preenche o texto: nada é enviado sozinho ---- */
  function inboxModelosLista(){return NUCLEO.inbModelos(inboxPref("inboxModelos"))}
  function inboxModeloNovoId(){return "m"+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)}
  /* ---- Regras de e-mail (123; docs/inbox.md, "Regras"). A regra mora no RAC (inbox_regras) e quem age é o servidor (rotina a cada 2 min ou "aplicar_regras"), na conta de verdade. A tela só cadastra, mostra a
     prévia (NUCLEO.inbRegraCasa, a mesma conta do banco) e traz para as categorias do RAC o que a regra marcou. INBX.regras===null = a 123 ainda não foi aplicada ou não respondeu: nada quebra. ---- */
  function inboxRegrasLer(){
    return Promise.resolve().then(function(){return SB.from("inbox_regras").select("*").order("ordem")}).then(sbOk).then(function(l){
      INBX.regras=(l||[]).slice().sort(function(a,b){return a.ordem-b.ordem||String(a.criado_em).localeCompare(String(b.criado_em))||String(a.id).localeCompare(String(b.id))});
      if(INBX.regras.length)inboxRegrasCategorias()},function(){INBX.regras=null})}
  /* as categorias vivem nas preferências do dono (só no RAC): o servidor anota o que marcar e a tela marca; a anotação só é baixada depois que a conta confirmou a gravação */
  var INB_RG_CAT=false;
  function inboxRegrasCategorias(){
    if(INB_RG_CAT||typeof pessoalGravar!=="function")return;INB_RG_CAT=true;
    Promise.resolve().then(function(){return SB.from("inbox_regras_feitas").select("regra_id,chave,categoria").not("categoria","is",null).limit(200)}).then(sbOk).then(function(l){
      if(!l||!l.length){INB_RG_CAT=false;return}
      var n=inboxCats(),chaves=[];l.forEach(function(x){n=NUCLEO.inbCatMarcar(n,[x.chave],x.categoria,true);if(chaves.indexOf(x.chave)<0)chaves.push(x.chave)});
      pessoalGravar("inboxCategorias",n,function(erro){INB_RG_CAT=false;if(erro)return;
        (function baixar(){var b=chaves.splice(0,25);if(b.length)Promise.resolve(SB.from("inbox_regras_feitas").update({categoria:null}).in("chave",b)).then(sbOk).then(baixar).then(null,function(){})})()})}).then(null,function(){INB_RG_CAT=false})}
  function inboxRegraDeMensagens(ms){
    var r=NUCLEO.inbRegraDe(ms);if(!r.ok){INBX.menuMais=null;INBX.aviso={tipo:"aviso",t:r.erro};inboxDesenhar();return}
    if(INBX.regras===null){INBX.menuMais=null;INBX.aviso={tipo:"erro",t:"Não consegui ler as regras agora. Tente de novo em instantes."};inboxDesenhar();return}
    INBX.aviso=null;inboxAbrirVista("regras");INBX.rgForm=r.form;inboxDesenhar()}
  function inboxRegrasCartao(){
    var l=INBX.regras||[],at=l.filter(function(r){return r.ativa}).length,ab=rkBtn("sec",l.length?"Ver regras":"Criar regras");ab.onclick=function(){inboxAbrirVista("regras")};
    return h("div",{class:"inb-gc-conta inb-gc-regras"},rkCard("Regras",h("div",{class:"rac-pilha"},h("p",{class:"rac-campo-ajuda",text:INBX.regras===null?"Não consegui ler as regras agora.":l.length?NUCLEO.inbPlural(at,"regra ligada","regras ligadas")+(l.length>at?" e "+NUCLEO.inbPlural(l.length-at,"pausada","pausadas"):"")+".":"Mova, marque como lida ou arquive sozinho os e-mails que você escolher."}),h("div",{class:"inb-compor-acoes"},ab))))}
  /* grava e relê; o texto do erro nunca é o do servidor */
  function inboxRegraGravar(pedido,depois){
    if(INBX.rgSalvando){return Promise.resolve(false)}INBX.rgSalvando=true;INBX.rgAviso=null;inboxDesenhar();
    return Promise.resolve().then(pedido).then(sbOk).then(function(){return inboxRegrasLer()}).then(function(){INBX.rgSalvando=false;if(depois)depois();inboxDesenhar();return true},
      function(){INBX.rgSalvando=false;INBX.rgAviso={tipo:"erro",t:"Não consegui salvar. Confira a conexão e tente de novo."};inboxDesenhar();return false})}
  function inboxRegraAlterar(r,campos){return inboxRegraGravar(function(){return SB.from("inbox_regras").update(campos).eq("id",r.id)})}
  function inboxRegraSubir(i,d){
    var l=INBX.regras.slice(),x=l.splice(i,1)[0];l.splice(i+d,0,x);
    inboxRegraGravar(function(){var p=Promise.resolve();l.forEach(function(r,k){if(r.ordem!==k+1)p=p.then(function(){return SB.from("inbox_regras").update({ordem:k+1}).eq("id",r.id)}).then(sbOk)});return p.then(function(){return {data:null,error:null}})})}
  /* aplica agora nas contas da regra; cada pedido trata um punhado e diz quantos faltam. O que sobrar (ou falhar) a rotina continua sozinha. */
  function inboxRegrasAplicar(contaId){
    var contas=inboxContasSincronizaveis(true).filter(function(c){return !contaId||c.id===contaId}).map(function(c){return c.id}),R={feitas:0,falhas:0,restam:0,erro:null};
    if(!contas.length||!INBS.publicado||INBX.rgRodando)return Promise.resolve();
    INBX.rgRodando=R;INBX.rgAviso=null;inboxRegrasRedesenhar();
    function uma(c,tent){return inboxChamar("aplicar_regras",{conta_id:c}).then(function(r){
      if(!r.ok){if(r.erro==="acao_em_andamento"&&tent<3)return inboxEsperar(INB_LOTE_ESPERA).then(function(){return uma(c,tent+1)});R.erro=r.erro;return}
      R.feitas+=r.tratadas;R.falhas+=r.falhas;inboxRegrasRedesenhar();
      if(r.restam>0&&r.tratadas>0)return uma(c,0);R.restam+=r.restam})}
    return contas.reduce(function(p,c){return p.then(function(){return uma(c,0)})},Promise.resolve()).then(function(){return inboxLer()}).then(function(){
      INBX.rgRodando=null;INBX.rgAviso=R.erro||R.restam?{tipo:"aviso",t:(R.feitas?NUCLEO.inbPlural(R.feitas,"e-mail tratado","e-mails tratados")+". ":"")+"O restante segue sozinho, nas próximas rodadas."+(R.erro?" ("+NUCLEO.inbErroTexto(R.erro)+")":"")}:{tipo:"ok",t:R.feitas?NUCLEO.inbPlural(R.feitas,"e-mail tratado","e-mails tratados")+" agora.":"Nenhum e-mail da entrada precisou mudar."};inboxRegrasRedesenhar()},function(){INBX.rgRodando=null;inboxRegrasRedesenhar()})}
  function inboxRegrasRedesenhar(){if(!INBX.compor&&!inboxDigitando()&&INBX.vista==="regras")inboxDesenhar()}
  function inboxRegrasTela(){
    var l=INBX.regras||[],T=inboxTelaVista("Regras",NUCLEO.inbPlural(l.length,"regra","regras")),corpo=T.corpo,F=INBX.rgForm,ocup=INBX.rgSalvando;
    if(INBX.rgAviso)corpo.appendChild(rkAlerta(INBX.rgAviso.tipo,INBX.rgAviso.t));
    if(F){corpo.appendChild(inboxRegraForm(F));return T.col}
    if(INBX.rgRodando)corpo.appendChild(h("p",{class:"inb-nota",role:"status",text:"Aplicando nos e-mails que já estão na entrada… "+(INBX.rgRodando.feitas?NUCLEO.inbPlural(INBX.rgRodando.feitas,"tratado","tratados")+". ":"")+"Pode sair desta tela: o RAC continua."}));
    if(INBX.regras===null){var re=rkBtn("sec","Tentar de novo");re.onclick=function(){inboxRegrasLer().then(inboxDesenhar)};corpo.appendChild(rkEstado("erro","Não consegui ler as regras agora.",re));return T.col}
    var novo=rkBtn("pri","Nova regra");novo.onclick=function(){if(l.length>=NUCLEO.INB_REGRAS_MAX){INBX.rgAviso={tipo:"aviso",t:"Você chegou ao limite de "+NUCLEO.INB_REGRAS_MAX+" regras. Exclua uma para criar outra."};inboxDesenhar();return}INBX.rgAviso=null;INBX.rgForm=NUCLEO.inbRegraVazia(null);inboxDesenhar()};
    corpo.appendChild(h("div",{class:"inb-vista-acoes"},novo));
    if(!l.length){corpo.appendChild(inboxVazio("regra","Nenhuma regra ainda","Crie uma regra para mover, arquivar ou marcar como lida sozinho. O jeito mais rápido: abra um e-mail, toque em Mais e em Criar regra."));return T.col}
    if(l.length>1)corpo.appendChild(h("p",{class:"inb-nota",text:"Se duas regras pegam o mesmo e-mail, a de cima decide para onde ele vai."}));
    var box=h("div",{class:"inb-md-grupo",role:"list","aria-label":"Regras"}),cats=NUCLEO.inbCatDefs(inboxCats());
    l.forEach(function(r,i){
      var t=NUCLEO.inbRegraTexto(r,INBX.pastas,cats,INBX.contas),bt=function(ico,rot,fn,o){o=o||{};if(ocup)o.off=true;return inboxBtnConta(ico,rot+": "+t.quem,fn,o)};
      var ac=h("div",{class:"inb-gc-acoes inb-rg-acoes"});
      if(l.length>1){ac.appendChild(bt("subir","Subir",function(){inboxRegraSubir(i,-1)},{off:i===0}));ac.appendChild(bt("descer","Descer",function(){inboxRegraSubir(i,1)},{off:i===l.length-1}))}
      ac.appendChild(r.ativa?bt("pausa","Pausar",function(){inboxRegraAlterar(r,{ativa:false})}):bt("seguir","Ligar",function(){inboxRegraAlterar(r,{ativa:true,reaplicar_em:null})}));
      ac.appendChild(bt("nova","Editar",function(){INBX.rgAviso=null;INBX.rgForm={id:r.id,tipo:r.tipo,remetente:r.remetente||"",assunto:r.assunto||"",conta_id:r.conta_id,lida:r.lida,estrela:r.estrela,categoria:r.categoria,destino:r.destino,pasta_id:r.pasta_id,avisar:r.avisar,antigos:false,erros:{}};inboxDesenhar()}));
      ac.appendChild(bt("lixo","Excluir",function(){if(!window.confirm("Excluir a regra de \u201c"+t.quem+"\u201d? Os e-mails que ela já tratou ficam onde estão."))return;inboxRegraGravar(function(){return SB.from("inbox_regras").delete().eq("id",r.id)})},{perigo:true}));
      box.appendChild(h("div",{class:"inb-md inb-rg"+(r.ativa?"":" inb-rg--pausada"),role:"listitem"},h("div",{class:"inb-md-txt"},h("b",{text:t.quem}),h("span",{text:t.faz}),h("span",{class:"inb-md-previa",text:(r.ativa?"":"Pausada · ")+t.onde+" · "+t.uso}),t.erro?h("span",{class:"inb-rg-erro",text:t.erro}):null),ac))});
    corpo.appendChild(box);return T.col}
  function inboxRegraForm(F){
    var E=F.erros||{},pilha=h("div",{class:"rac-pilha inb-rg-form"}),desenha=function(){inboxDesenhar()},
      campo=function(id,rot,el,erro,ajuda){return h("div",{class:"rac-campo"+(erro?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,erro||ajuda?h("span",{class:"rac-campo-ajuda",id:id+"-aj",text:(erro?"✗ ":"")+(erro||ajuda)}):null)},
      chips=function(rot,ops,atual,fn){var g=h("div",{class:"inb-fchips",role:"group","aria-label":rot});ops.forEach(function(x){var at=atual===x[0],b=h("button",{type:"button",class:"inb-chip-filtro"+(at?" inb-chip-filtro--ativo":""),"aria-pressed":at?"true":"false",text:x[1]});b.onclick=function(){fn(x[0]);desenha()};g.appendChild(b)});return g},
      sel=function(id,ops,atual,fn){var s=h("select",{class:"rac-campo-entrada",id:id});ops.forEach(function(x){var o=h("option",{value:x[0],text:x[1]});if(x[0]===(atual||""))o.selected=true;s.appendChild(o)});s.value=atual||"";s.onchange=function(){fn(s.value||null);desenha()};return s};
    /* quem */
    var quem=h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Quando chegar um e-mail de"}),chips("De quem",[["endereco","Um remetente"],["dominio","Um domínio"],["qualquer","Qualquer um"]],F.tipo,function(v){
      if(v==="dominio"&&F.tipo==="endereco")F.remetente=NUCLEO.inbDominioNorm(F.remetente)||F.remetente;F.tipo=v;F.erros={}}));
    pilha.appendChild(quem);
    var previa=h("p",{class:"inb-nota inb-rg-previa",role:"status"}),antigas=h("div",{class:"inb-rg-antigas"});
    if(F.tipo!=="qualquer"){
      var rem=h("input",{class:"rac-campo-entrada",id:"inb-rg-rem",type:F.tipo==="endereco"?"email":"text",inputmode:F.tipo==="endereco"?"email":"url",autocapitalize:"none",autocomplete:"off",spellcheck:"false",maxlength:254,value:F.remetente,placeholder:F.tipo==="endereco"?"nome@empresa.com.br":"empresa.com.br","aria-invalid":E.remetente?"true":null});rem.value=F.remetente;
      rem.oninput=function(){F.remetente=rem.value;mostrar()};
      var dom=F.tipo==="dominio"?NUCLEO.inbDominioNorm(F.remetente):"",pub=dom&&NUCLEO.INB_DOMINIOS_PUBLICOS.indexOf(dom)>=0;
      pilha.appendChild(campo("inb-rg-rem",F.tipo==="endereco"?"Endereço":"Domínio",rem,E.remetente,pub?"Atenção: muita gente usa "+dom+". Para uma pessoa só, escolha Um remetente.":F.tipo==="dominio"?"Vale para todos os endereços do domínio e dos subdomínios dele.":null))}
    var ass=h("input",{class:"rac-campo-entrada",id:"inb-rg-ass",type:"text",autocomplete:"off",maxlength:100,value:F.assunto,"aria-invalid":E.assunto?"true":null});ass.value=F.assunto;ass.oninput=function(){F.assunto=ass.value;mostrar()};
    pilha.appendChild(campo("inb-rg-ass",F.tipo==="qualquer"?"Com esta palavra no assunto":"Com esta palavra no assunto (opcional)",ass,E.assunto,"Maiúsculas e acentos não fazem diferença."));
    var ligadas=INBX.contas.filter(function(c){var pv=NUCLEO.inbProvedor(c.provedor);return c.id===F.conta_id||!!(pv&&pv.leitura&&INBX.cred[c.id]==="ativa")});
    pilha.appendChild(campo("inb-rg-conta","Na conta",sel("inb-rg-conta",[["","Todas as contas"]].concat(ligadas.map(function(c){return [c.id,NUCLEO.inbRotuloConta(c)+" ("+c.endereco+")"]})),F.conta_id,function(v){F.conta_id=v;F.pasta_id=null;F.erros={}}),E.conta,null));
    /* o que fazer */
    var liga=function(rot,k){return inboxChave(rot,F[k],function(on){F[k]=on;F.erros={};desenha()})};
    pilha.appendChild(h("div",{class:"rac-campo"+(E.fazer?" rac-campo--erro":"")},h("span",{class:"rac-campo-rotulo",text:"Fazer"}),liga("Marcar como lida","lida"),liga("Pôr estrela","estrela"),E.fazer?h("span",{class:"rac-campo-ajuda",text:"✗ "+E.fazer}):null));
    pilha.appendChild(h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Deixar em"}),chips("Deixar em",[["","Entrada"],["mover","Pasta"],["arquivar","Arquivo"],["excluir","Lixeira"]],F.destino||"",function(v){F.destino=v||null;F.erros={};
      if(v==="mover"&&!F.conta_id&&ligadas.length===1)F.conta_id=ligadas[0].id})));
    if(F.destino==="mover"){
      if(!F.conta_id)pilha.appendChild(h("p",{class:"inb-nota",text:"Escolha uma conta acima para ver as pastas dela."}));
      else{var ps=NUCLEO.inbDestinosMover(INBX.pastas,F.conta_id,null).filter(function(p){return p.uso!=="entrada"});if(F.pasta_id&&!ps.some(function(p){return p.id===F.pasta_id}))F.pasta_id=null;
        pilha.appendChild(campo("inb-rg-pasta","Pasta",sel("inb-rg-pasta",[["",ps.length?"Escolha a pasta":"Sincronize a conta para ver as pastas"]].concat(ps.map(function(p){return [p.id,p.nome_exibicao||p.nome_externo]})),F.pasta_id,function(v){F.pasta_id=v;F.erros={}}),E.pasta,null));
        pilha.appendChild(inboxPastaNova(F.conta_id,"regra",function(p){F.pasta_id=p.id;F.erros={};desenha()}))}}
    var defs=NUCLEO.inbCatDefs(inboxCats());
    if(defs.length||F.categoria)pilha.appendChild(campo("inb-rg-cat","Categoria (só no RAC)",sel("inb-rg-cat",[["","Nenhuma"]].concat(defs.map(function(d){return [d.id,d.nome]})),defs.some(function(d){return d.id===F.categoria})?F.categoria:null,function(v){F.categoria=v;F.erros={}}),null,null));
    if(F.lida||F.destino)pilha.appendChild(h("div",{class:"rac-campo"},liga("Avisar mesmo assim","avisar"),h("span",{class:"rac-campo-ajuda",text:"Sem isto, o e-mail tratado por esta regra não manda notificação."})));
    pilha.appendChild(previa);pilha.appendChild(antigas);
    /* a prévia muda enquanto se digita, sem redesenhar o formulário */
    function mostrar(){
      var tipo=F.tipo,rem2=tipo==="endereco"?NUCLEO.inbEndNorm(F.remetente):tipo==="dominio"?NUCLEO.inbDominioNorm(F.remetente):"",as=String(F.assunto||"").trim(),pronto=tipo==="qualquer"?as.length>=3:!!rem2;
      var n=pronto?NUCLEO.inbRegraAntigas({tipo:tipo,remetente:rem2||null,assunto:as||null,conta_id:F.conta_id},F.entrada||INBX.msgs,INBX.pastas).length:0;
      previa.textContent=!pronto?"Preencha quem envia ou o assunto para ver quantos e-mails a regra pega.":n?"Esta regra pega "+NUCLEO.inbPlural(n,"e-mail que já está","e-mails que já estão")+" na entrada.":"Nenhum e-mail que está na entrada agora. Vale para os próximos.";
      antigas.innerHTML="";if(!n){F.antigos=false;return}
      antigas.appendChild(inboxChave(n===1?"Aplicar também nesse e-mail":"Aplicar também nesses "+n,F.antigos,function(on){F.antigos=on}))}
    mostrar();inboxRegraEntrada(F,function(){if(document.body.contains(previa))mostrar();else inboxRegrasRedesenhar()});
    var sal=rkBtn("pri",INBX.rgSalvando?"Salvando…":"Salvar regra"),can=rkBtn("ter","Cancelar");if(INBX.rgSalvando){sal.setAttribute("disabled","disabled");can.setAttribute("disabled","disabled")}
    can.onclick=function(){INBX.rgForm=null;INBX.pn=null;INBX.rgAviso=null;inboxDesenhar()};sal.onclick=function(){inboxRegraSalvar(F)};
    pilha.appendChild(h("div",{class:"inb-compor-acoes"},can,sal));
    return h("div",{class:"inb-gc-conta"},rkCard(F.id?"Editar regra":"Nova regra",pilha))}
  function inboxRegraSalvar(F){
    var defs=NUCLEO.inbCatDefs(inboxCats());if(F.categoria&&!defs.some(function(d){return d.id===F.categoria}))F.categoria=null;
    var v=NUCLEO.inbRegraValidar(F,INBX.pastas);F.erros=v.erros;if(!v.ok){inboxDesenhar();return Promise.resolve(false)}
    var L=v.linha,ant=(INBX.regras||[]).filter(function(r){return r.id===F.id})[0],antigos=!!F.antigos,mudou=!ant||["conta_id","tipo","remetente","assunto"].some(function(k){return (ant[k]||null)!==(L[k]||null)});
    if(L.destino==="excluir"&&antigos&&!window.confirm("Os e-mails que já estão na entrada e que esta regra pega vão para a Lixeira. Continuar?"))return Promise.resolve(false);
    if(antigos)L.reaplicar_em=new Date().toISOString();else if(mudou)L.reaplicar_em=null;   /* o instante que vale é o do banco (gatilho da 123); mudar só as ações não interrompe o que ainda está sendo aplicado */
    if(!ant)L.ordem=(INBX.regras||[]).reduce(function(m,r){return Math.max(m,r.ordem)},0)+1;
    return inboxRegraGravar(function(){return ant?SB.from("inbox_regras").update(L).eq("id",ant.id):SB.from("inbox_regras").insert(L)},function(){INBX.rgForm=null;INBX.pn=null;INBX.rgAviso={tipo:"ok",t:antigos?"Regra salva.":"Regra salva. Vale para os próximos e-mails que chegarem."}})
      .then(function(ok){if(ok&&antigos)return inboxRegrasAplicar(L.conta_id).then(function(){return true});return ok})}
  /* a prévia conta a ENTRADA inteira: a lista do Inbox traz só as 1.000 mensagens mais novas de todas as pastas. Abaixo disso ela já é completa e nada mais é lido. */
  function inboxRegraEntrada(F,pronto){
    if(INBX.msgs.length<1000||F.leu)return;F.leu=true;var ent=INBX.pastas.filter(function(p){return p.uso==="entrada"&&p.ativa!==false}).map(function(p){return p.id}),l=[];
    function pagina(i){return Promise.resolve(SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,remetente_endereco,assunto").in("pasta_id",ent).order("id").range(i*1000,i*1000+999)).then(sbOk).then(function(x){l=l.concat(x||[]);if(x&&x.length===1000&&i<19)return pagina(i+1)})}
    Promise.resolve().then(function(){return pagina(0)}).then(function(){F.entrada=l;if(INBX.rgForm===F)pronto()},function(){})}
  /* "Nova pasta": cria de verdade na conta (Gmail = marcador) e devolve a linha já relida do banco. `onde` separa os lugares em que o campo aparece. */
  function inboxPastaNova(contaId,onde,depois){
    var P=INBX.pn&&INBX.pn.conta===contaId&&INBX.pn.onde===onde?INBX.pn:null;
    if(!P){var ab=h("button",{type:"button",class:"inb-menu-item inb-menu-pasta inb-pn-abrir"},inboxIco("somar"),h("span",{class:"inb-menu-txt"},h("b",{text:"Nova pasta"})));ab.onclick=function(){INBX.pn={conta:contaId,onde:onde,nome:"",erro:null,ocupado:false};inboxDesenhar();var c=document.getElementById("inb-pn-nome");if(c&&c.focus)c.focus()};return ab}
    var inp=h("input",{class:"rac-campo-entrada",id:"inb-pn-nome",type:"text",maxlength:60,autocomplete:"off",enterkeyhint:"done",value:P.nome,"aria-invalid":P.erro?"true":null,"aria-describedby":P.erro?"inb-pn-aj":null});inp.value=P.nome;inp.oninput=function(){P.nome=inp.value};
    var cr=rkBtn("sec",P.ocupado?"Criando…":"Criar"),ca=rkBtn("ter","Cancelar");if(P.ocupado){[inp,cr,ca].forEach(function(x){x.setAttribute("disabled","disabled")})}
    ca.onclick=function(){INBX.pn=null;inboxDesenhar()};
    cr.onclick=function(){
      if(P.ocupado)return;var nome=String(inp.value||"").trim();P.nome=nome;if(!NUCLEO.inbNomePastaOk(nome)){P.erro=NUCLEO.inbErroTexto("nome_pasta_invalido");inboxDesenhar();return}
      P.ocupado=true;P.erro=null;inboxDesenhar();
      return inboxChamar("criar_pasta",{conta_id:contaId,nome:nome}).then(function(r){
        if(!r.ok){P.ocupado=false;P.erro=NUCLEO.inbErroTexto(r.erro);inboxDesenhar();return}
        return inboxLer().then(function(){var p=INBX.pastas.filter(function(x){return x.id===r.pasta.id})[0];var aqui=INBX.pn===P;if(aqui)INBX.pn=null;if(p&&aqui)depois(p);else inboxDesenhar()})})};
    inp.onkeydown=function(ev){if(ev&&ev.key==="Enter"){if(ev.preventDefault)ev.preventDefault();cr.onclick()}};
    return h("div",{class:"inb-pn rac-campo"+(P.erro?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":"inb-pn-nome",text:"Nome da pasta nova"}),inp,P.erro?h("span",{class:"rac-campo-ajuda",id:"inb-pn-aj",text:"✗ "+P.erro}):null,h("div",{class:"inb-compor-acoes"},ca,cr))}
  function inboxModelosTela(){
    var todos=inboxModelosLista(),T=inboxTelaVista("Modelos de resposta",NUCLEO.inbPlural(todos.length,"modelo","modelos")),corpo=T.corpo,F=INBX.mdForm;
    if(F){corpo.appendChild(inboxModeloForm(F,todos));return T.col}
    var novo=rkBtn("pri","Novo modelo");novo.onclick=function(){if(todos.length>=NUCLEO.INB_MODELOS_MAX){window.alert("Você chegou ao limite de "+NUCLEO.INB_MODELOS_MAX+" modelos. Exclua um para criar outro.");return}INBX.mdForm={id:null,titulo:"",categoria:"",texto:"",erros:{}};inboxDesenhar()};
    corpo.appendChild(h("div",{class:"inb-vista-acoes"},inboxBuscaVista("inb-md-busca","mdBusca","Buscar modelos"),novo));
    if(!todos.length){corpo.appendChild(inboxVazio("nova","Nenhum modelo ainda","Crie respostas que você usa sempre (agradecimento, confirmação, pedido de documento) e insira com um toque ao escrever."));return T.col}
    var gs=NUCLEO.inbModelosAgrupados(todos,INBX.mdBusca);
    if(!gs.length){corpo.appendChild(inboxVazio("buscar","Nenhum modelo encontrado","Tente outra palavra."));return T.col}
    gs.forEach(function(g){var sec=h("div",{class:"inb-md-grupo",role:"list","aria-label":g.categoria});sec.appendChild(h("p",{class:"inb-subtit",text:g.categoria}));
      g.modelos.forEach(function(m){var ed=inboxBtnConta("nova","Editar "+m.titulo,function(){INBX.mdForm={id:m.id,titulo:m.titulo,categoria:m.categoria,texto:m.texto,erros:{}};inboxDesenhar()}),
        rm=inboxBtnConta("lixo","Excluir "+m.titulo,function(){if(!window.confirm("Excluir o modelo \u201c"+m.titulo+"\u201d?"))return;inboxPrefGravar("inboxModelos",inboxModelosLista().filter(function(x){return x.id!==m.id}));inboxDesenhar()},{perigo:true});
        sec.appendChild(h("div",{class:"inb-md",role:"listitem"},h("div",{class:"inb-md-txt"},h("b",{text:m.titulo}),h("span",{class:"inb-md-previa",text:m.texto.replace(/\s+/g," ").slice(0,140)})),h("div",{class:"inb-gc-acoes"},ed,rm)))});
      corpo.appendChild(sec)});
    return T.col}
  /* insere texto no cursor de um campo (ou no fim) e devolve o valor novo */
  function inboxInserirNoCursor(el,txt){var v=el.value||"",i=typeof el.selectionStart==="number"?el.selectionStart:v.length,f=typeof el.selectionEnd==="number"?el.selectionEnd:i;
    el.value=v.slice(0,i)+txt+v.slice(f);try{el.focus();el.setSelectionRange(i+txt.length,i+txt.length)}catch(e){}return el.value}
  function inboxModeloForm(F,todos){
    var cats=[];todos.forEach(function(m){if(m.categoria&&cats.indexOf(m.categoria)<0)cats.push(m.categoria)});
    var tit=h("input",{class:"rac-campo-entrada",id:"inb-md-titulo",type:"text",maxlength:80,autocomplete:"off",value:F.titulo,"aria-invalid":F.erros.titulo?"true":null}),
      cat=h("input",{class:"rac-campo-entrada",id:"inb-md-cat",type:"text",maxlength:40,autocomplete:"off",list:"inb-md-cats",value:F.categoria,placeholder:"Trabalho, Pessoal…"}),
      ta=h("textarea",{class:"rac-campo-entrada",id:"inb-md-texto",rows:9,maxlength:NUCLEO.INB_MODELO_MAX,"aria-invalid":F.erros.texto?"true":null});ta.value=F.texto;tit.value=F.titulo;cat.value=F.categoria;
    tit.oninput=function(){F.titulo=tit.value};cat.oninput=function(){F.categoria=cat.value};ta.oninput=function(){F.texto=ta.value};
    var vars=h("div",{class:"inb-fchips inb-md-vars",role:"group","aria-label":"Inserir variável"});
    NUCLEO.INB_MODELO_VARS.forEach(function(v){var b=h("button",{type:"button",class:"inb-chip-filtro",title:v[1],text:"{"+v[0]+"}"});b.onclick=function(){F.texto=inboxInserirNoCursor(ta,"{"+v[0]+"}")};vars.appendChild(b)});
    var sal=rkBtn("pri","Salvar modelo"),can=rkBtn("ter","Cancelar");
    can.onclick=function(){INBX.mdForm=null;inboxDesenhar()};
    sal.onclick=function(){F.titulo=tit.value;F.categoria=cat.value;F.texto=ta.value;F.erros=NUCLEO.inbModeloValidar(F);if(F.erros.titulo||F.erros.texto){inboxDesenhar();return}
      var l=inboxModelosLista(),item={id:F.id||inboxModeloNovoId(),titulo:F.titulo,categoria:F.categoria,texto:F.texto},i=-1;l.forEach(function(x,k){if(x.id===item.id)i=k});
      if(i>=0)l[i]=item;else l.push(item);inboxPrefGravar("inboxModelos",NUCLEO.inbModelos(l));INBX.mdForm=null;inboxDesenhar()};
    var campo=function(id,rot,el,erro,ajuda){return h("div",{class:"rac-campo"+(erro?" rac-campo--erro":"")},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,erro||ajuda?h("span",{class:"rac-campo-ajuda",text:(erro?"✗ ":"")+(erro||ajuda)}):null)};
    return h("div",{class:"inb-gc-conta"},rkCard(F.id?"Editar modelo":"Novo modelo",h("div",{class:"rac-pilha"},campo("inb-md-titulo","Título",tit,F.erros.titulo),campo("inb-md-cat","Categoria (opcional)",cat,null),h("datalist",{id:"inb-md-cats"},cats.map(function(c){return h("option",{value:c})})),
      campo("inb-md-texto","Texto",ta,F.erros.texto,"As variáveis são trocadas ao inserir: {nome} vira o nome do destinatário. O que o RAC não souber fica entre colchetes para você completar."),vars,h("div",{class:"inb-compor-acoes"},can,sal))))}
  /* no escrever: lista de modelos; inserir troca as variáveis (destinatário, data, assunto, conta) e põe o texto onde está o cursor */
  function inboxModelosCompor(C){
    var todos=inboxModelosLista(),box=h("div",{class:"inb-md-escolha",role:"region","aria-label":"Modelos de resposta"});
    var fechar=h("button",{type:"button",class:"inb-link",text:"Fechar modelos"});fechar.onclick=function(){C.modelos=false;inboxDesenhar()};
    if(!todos.length){var ir=h("button",{type:"button",class:"inb-link",text:"Criar modelos"});ir.onclick=function(){if(inboxDescartarCompor()){INBX.compor=null;inboxAbrirVista("modelos")}};
      box.appendChild(h("p",{class:"inb-nota"},h("span",{text:"Você ainda não tem modelos. "}),ir));box.appendChild(fechar);return box}
    NUCLEO.inbModelosAgrupados(todos,"").forEach(function(g){box.appendChild(h("p",{class:"inb-subtit",text:g.categoria}));
      g.modelos.forEach(function(m){var b=h("button",{type:"button",class:"inb-md-opc"},h("b",{text:m.titulo}),h("span",{text:m.texto.replace(/\s+/g," ").slice(0,90)}));b.onclick=function(){inboxModeloInserir(C,m)};box.appendChild(b)})});
    box.appendChild(fechar);return box}
  function inboxModeloInserir(C,m){
    var end=(String(C.para||"").match(/[^\s,;<>"]+@[^\s,;<>"]+\.[a-z]{2,}/i)||[""])[0],ct=end?inboxContatoPorEnd(end):null,
      r=NUCLEO.inbModeloAplicar(m.texto,{nome:ct?ct.nome:"",email:end,assunto:C.assunto,conta:C.de});
    var t=String(C.texto||""),pos=typeof C.cursor==="number"&&C.cursor>=0&&C.cursor<=t.length?C.cursor:0;C.texto=t.slice(0,pos)+r.texto+t.slice(pos);C.cursor=pos+r.texto.length;
    C.modelos=false;C.nota=r.faltam.length?{tipo:"aviso",t:"Modelo inserido. Complete o que ficou entre colchetes: "+r.faltam.map(function(k){return "["+k+"]"}).join(", ")+"."}:{tipo:"ok",t:"Modelo \u201c"+m.titulo+"\u201d inserido. Confira antes de enviar."};
    inboxDesenhar()}
  /* ---- assinatura por conta (Gerenciar contas): a padrão vale para quem não tiver a sua; a de respostas e encaminhamentos é opcional ---- */
  function inboxAssinaturaContas(){
    var salvas=NUCLEO.inbAssinaturas(inboxPref("inboxAssinaturas")),box=h("div",{class:"rac-pilha inb-assin-contas"}),campos=[];
    INBX.contas.forEach(function(c){var a=salvas[c.id],p="inb-as-"+c.id.slice(0,8),ch={checked:!!a},
      nova=h("textarea",{class:"rac-campo-entrada",id:p+"-nova",rows:3,maxlength:NUCLEO.INB_ASSINATURA_MAX}),resp=h("textarea",{class:"rac-campo-entrada",id:p+"-resp",rows:3,maxlength:NUCLEO.INB_ASSINATURA_MAX});
      nova.value=a?a.nova:"";resp.value=a?a.resposta:"";
      var det=h("div",{class:"rac-pilha inb-assin-propria"},h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":p+"-nova",text:"Mensagens novas"}),nova),
        h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":p+"-resp",text:"Respostas e encaminhamentos (opcional)"}),resp,h("span",{class:"rac-campo-ajuda",text:"Em branco: usa a mesma das mensagens novas."})));
      if(!a)det.setAttribute("hidden","hidden");
      campos.push({c:c,ch:ch,nova:nova,resp:resp});
      box.appendChild(h("div",{class:"inb-assin-conta","data-conta":c.id},inboxChave(h("span",null,h("span",{text:"Assinatura própria para "}),inboxMarcaConta(c)),!!a,function(on){ch.checked=on;if(on)det.removeAttribute("hidden");else det.setAttribute("hidden","hidden")}),det))});
    var st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:"Sem assinatura própria, a conta usa a assinatura padrão acima."}),sal=rkBtn("sec","Salvar assinaturas das contas");
    sal.onclick=function(){var o={};campos.forEach(function(x){if(x.ch.checked)o[x.c.id]={nova:x.nova.value,resposta:x.resp.value}});o=NUCLEO.inbAssinaturas(o);inboxPrefGravar("inboxAssinaturas",o,st);st.textContent="Assinaturas das contas salvas."};
    box.appendChild(st);box.appendChild(h("div",{class:"inb-compor-acoes"},sal));return box}
  /* ---- IA do Inbox: liga e desliga cada recurso; o custo tem teto próprio no banco ---- */
  function inboxIaCartao(){
    var P=NUCLEO.inbIaPrefs(inboxPref("inboxIa")),st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:""}),box=h("div",{class:"rac-pilha"});
    box.appendChild(h("p",{class:"inb-nota",text:"A IA só roda quando você toca no botão, usa o modelo mais econômico e guarda cada análise para não pagar duas vezes pela mesma. O Inbox tem teto de US$ 5 por mês (os gastos aparecem em Custos de IA). Nada é guardado nem enviado sem a sua revisão."}));
    [["resumo","Resumir mensagens e conversas"],["extrair","Extrair datas, valores, prazos e protocolos"],["resposta","Sugerir respostas"],["prioridade","Analisar a prioridade de uma mensagem"],["busca","Entender buscas escritas como frase"]].forEach(function(x){
      box.appendChild(inboxChave(x[1],P[x[0]],function(on){var n=NUCLEO.inbIaPrefs(inboxPref("inboxIa"));n[x[0]]=on;inboxPrefGravar("inboxIa",n,st);st.textContent=on?"Ligado.":"Desligado: o botão some da leitura."}))});
    box.appendChild(st);
    return h("div",{class:"inb-gc-conta inb-gc-ia"},rkCard("Inteligência artificial",box))}
  /* ---- IA na leitura: resumo (mensagem ou conversa), extração e resposta sugerida. Só REAL, só no clique; o resultado guardado (inbox_ia) é reaproveitado sem custo ---- */
  var INB_IA_CONV=8;
  function inboxIaErro(x){var c=x&&x.erro&&x.erro.codigo;
    if(c==="orcamento_esgotado")return "O limite do mês da IA foi atingido (o Inbox tem até US$ 5 por mês). Volte a usar quando o mês virar.";
    if(c==="sem_real"||c==="acao_em_demo"||c==="modo_demo"||c==="papel_em_demo"||(x&&x.modo==="DEMO"&&!c))return "A IA do Inbox ainda não está ligada no servidor. Nada foi cobrado.";
    if(c==="rede")return "Não consegui falar com a IA agora. Se a chamada saiu, ela aparece em Custos de IA e não se repete sozinha.";
    return (x&&x.erro&&x.erro.mensagem)||(x&&x.mensagem)||"A IA não respondeu."}
  function inboxIaDias(d){var z=function(n){return (n<10?"0":"")+n};return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())}
  /* lê o texto de cada mensagem (uma por vez, como no PDF); a aberta reaproveita a leitura */
  function inboxIaTextos(lista){
    return lista.reduce(function(p,x){return p.then(function(acc){var L=INBX.leit,ja=L&&L.id===x.id&&L.estado==="ok"?Promise.resolve(L.dados):inboxChamar("ler_mensagem",{conta_id:x.conta_id,pasta_id:x.pasta_id,uid:x.uid});
      return ja.then(function(r){if(r&&r.ok)acc.push({de:(x.remetente||"")+(x.endereco?" <"+x.endereco+">":""),data:NUCLEO.inbDataCompleta(x.recebida),assunto:x.assunto,texto:r.texto||""});return acc},function(){return acc})})},Promise.resolve([]))}
  function inboxIaVer(m,tipo){var V=INBX.iaVer;INBX.iaVer=V&&V.msg===m.id&&V.tipo===tipo?null:{msg:m.id,tipo:tipo};INBX.iaRev=null;inboxDesenhar()}
  /* tipo de tela: resumo | resumo_conv | extrair | resposta */
  function inboxIaPedir(m,tipo,novo){
    var conv=tipo==="resumo_conv"||tipo==="resposta",acao=tipo==="resumo_conv"?"resumo":tipo,lista=conv?NUCLEO.inbConversa(inboxLinhasTodas(),m).slice(-INB_IA_CONV):[m];
    if(!lista.length)lista=[m];
    var tom=INBX.iaTom||"cordial",instr=acao==="resposta"?String(INBX.iaInstrucao||"").replace(/\s+/g," ").trim().slice(0,60):"",
      ids=lista.map(function(x){return x.id});if(instr)ids.push("i"+NUCLEO.inbIaHash(instr));
    var ref=NUCLEO.inbIaRef(ids,acao==="resposta"?tom:null),k=acao+"|"+ref,S={estado:"carregando",ref:ref,acao:acao,msg:null};
    INBX.ia=INBX.ia||{};INBX.ia[k]=S;INBX.iaVer={msg:m.id,tipo:tipo,k:k};INBX.iaRev=null;inboxDesenhar();
    var redesenhar=function(){if(INBX.ia[k]===S)inboxDesenhar()};
    var guardada=novo?Promise.resolve(SB.from("inbox_ia").delete().eq("tipo",acao).eq("ref",ref)).then(function(){return null},function(){return null}):
      Promise.resolve().then(function(){return SB.from("inbox_ia").select("resultado,criado").eq("tipo",acao).eq("ref",ref).limit(1)}).then(sbOk).then(function(l){return l&&l[0]||null},function(){return null});
    guardada.then(function(row){
      if(row){S.estado="ok";S.dados=row.resultado;S.guardado=row.criado;redesenhar();return}
      return inboxIaTextos(lista).then(function(itens){
        if(!itens.length){S.estado="erro";S.msg="Não consegui ler o texto da mensagem. Nada foi enviado à IA.";redesenhar();return}
        var texto=NUCLEO.inbIaTexto(itens),chave=iaNovaChave(),ctx=acao==="resumo"?{alcance:conv?"conversa":"mensagem"}:acao==="extrair"?{data:inboxIaDias(new Date())}:{tom:tom,instrucao:instr,nome:""};
        return Promise.resolve(racIA("inbox","inbox."+acao,{texto:texto,imagens:[]},ctx,chave)).then(function(x){var res=x&&x.resultado,ok=x&&x.ok&&x.modo==="REAL"&&res&&!res._demo&&x.id,
            dados=!ok?null:acao==="resumo"?NUCLEO.inbIaResumoOk(res):acao==="extrair"?(function(l){return l?{itens:l}:null})(NUCLEO.inbIaExtracaoOk(res)):NUCLEO.inbIaRespostaOk(res);
          if(!dados){S.estado="erro";S.msg=ok?"A IA respondeu num formato inesperado. O custo aparece em Custos de IA.":inboxIaErro(x);redesenhar();return}
          S.estado="ok";S.dados=dados;S.custo=x.consumo&&x.consumo.estimado_rac_usd;S.avisos=(x.avisos||[]).slice(0,3);redesenhar();
          return Promise.resolve().then(function(){return SB.from("inbox_ia").insert({tipo:acao,ref:ref,resultado:dados,modelo:(x.consumo&&x.consumo.modelo)||"claude-haiku-5-5",ia_uso_id:x.id,chave:chave})}).then(sbOk)
            .then(null,function(e){logErro("Inbox (guardar análise)",e)})},
          function(e){S.estado="erro";S.msg="Não consegui falar com a IA ("+(e&&e.message||e)+"). Se a chamada saiu, ela aparece em Custos de IA e não se repete sozinha.";redesenhar()})})},
      function(e){S.estado="erro";S.msg="Falhou antes de enviar; nada foi cobrado.";logErro("Inbox (IA)",e);redesenhar()})}
  function inboxIaBarra(m){
    var P=NUCLEO.inbIaPrefs(inboxPref("inboxIa"));if(!P.resumo&&!P.extrair&&!P.resposta)return null;
    var conv=NUCLEO.inbConversa(inboxLinhasTodas(),m),V=INBX.iaVer&&INBX.iaVer.msg===m.id?INBX.iaVer:null,box=h("div",{class:"inb-ia",role:"region","aria-label":"Inteligência artificial"}),
      barra=h("div",{class:"inb-ia-barra",role:"group","aria-label":"Ações com IA"});
    var bt=function(tipo,rot){var at=!!(V&&V.tipo===tipo),b=h("button",{type:"button",class:"inb-ia-btn"+(at?" inb-ia-btn--ativo":""),"aria-pressed":at?"true":"false","data-ia":tipo,text:rot});
      b.onclick=function(){if(tipo==="resposta"){inboxIaVer(m,tipo);return}if(at){INBX.iaVer=null;inboxDesenhar();return}inboxIaPedir(m,tipo,false)};barra.appendChild(b)};
    barra.appendChild(h("span",{class:"inb-ia-selo","aria-hidden":"true",text:"IA"}));
    if(P.resumo){bt("resumo","Resumir");if(conv.length>1)bt("resumo_conv","Resumir conversa ("+Math.min(conv.length,INB_IA_CONV)+")")}
    if(P.extrair)bt("extrair","Extrair informações");
    if(P.resposta)bt("resposta","Sugerir resposta");
    box.appendChild(barra);
    if(V)box.appendChild(inboxIaPainel(m,V));
    return box}
  function inboxIaRodape(S,m,tipo){var g=h("button",{type:"button",class:"inb-link",text:"Gerar de novo"});g.onclick=function(){if(window.confirm("Gerar de novo? É uma nova chamada à IA, com custo."))inboxIaPedir(m,tipo,true)};
    var t=S.guardado?"Análise guardada em "+NUCLEO.inbDataCompleta(S.guardado)+" (sem custo novo).":S.custo!=null?"Custo estimado: US$ "+Number(S.custo).toFixed(4)+".":"";
    return h("div",{class:"inb-ia-rod"},h("span",{class:"inb-nota",text:"Gerado por IA a partir do e-mail: confira no texto original. "+t}),g)}
  function inboxIaPainel(m,V){
    if(V.tipo==="resposta"&&!V.k)return inboxIaRespostaForm(m,null);
    var S=V.k&&INBX.ia&&INBX.ia[V.k];
    if(V.tipo==="resposta"&&(!S||S.estado!=="carregando"))return inboxIaRespostaForm(m,S);
    if(!S)return null;
    if(S.estado==="carregando")return h("div",{class:"inb-ia-painel"},rkEstado("carregando",V.tipo==="resumo_conv"?"Lendo a conversa e resumindo…":"Analisando a mensagem…"));
    if(S.estado==="erro"){var re=rkBtn("sec","Tentar de novo");re.onclick=function(){inboxIaPedir(m,V.tipo,false)};return h("div",{class:"inb-ia-painel"},rkAlerta("erro","A IA não concluiu",S.msg),h("div",{class:"inb-compor-acoes"},re))}
    var d=S.dados,box=h("div",{class:"inb-ia-painel rac-pilha"});
    if(S.acao==="resumo"){box.appendChild(h("p",{class:"inb-ia-resumo",text:d.resumo}));
      [["pontos","Pontos importantes"],["decisoes","Decisões"],["pendencias","Pendências"],["perguntas","Perguntas em aberto"]].forEach(function(x){if(d[x[0]]&&d[x[0]].length)box.appendChild(h("div",{class:"inb-ia-sec"},h("b",{text:x[1]}),h("ul",null,d[x[0]].map(function(t){return h("li",{text:t})}))))})}
    else if(S.acao==="extrair")box.appendChild(inboxIaItens(m,V.k,d.itens||[]));
    (S.avisos||[]).forEach(function(a){box.appendChild(h("p",{class:"inb-nota",text:"! "+a}))});
    box.appendChild(inboxIaRodape(S,m,V.tipo));
    return box}
  function inboxIaItens(m,k,itens){
    var box=h("div",{class:"rac-pilha"});if(!itens.length){box.appendChild(h("p",{class:"inb-nota",text:"A IA não achou datas, valores, prazos nem códigos nesta mensagem."}));return box}
    box.appendChild(h("p",{class:"inb-nota",text:"Confira cada item. Nada é criado sozinho: Revisar e guardar leva o item, com a origem, para Capturas do RAC."}));
    itens.forEach(function(it,i){var tp=NUCLEO.INB_IA_TIPOS.filter(function(t){return t[0]===it.tipo})[0],det=[it.data?it.data.split("-").reverse().join("/")+(it.hora?" às "+it.hora:""):it.hora||"",it.valor!=null?"R$ "+it.valor.toFixed(2).replace(".",","):"",it.codigo||""].filter(Boolean).join(" · "),
        gk=k+"#"+i,feito=INBX.iaGuardou&&INBX.iaGuardou[gk],el=h("div",{class:"inb-ia-item"});
      el.appendChild(h("div",{class:"inb-ia-item-cab"},h("span",{class:"inb-chip",text:tp?tp[1]:"Informação"}),h("b",{text:it.titulo})));
      if(det)el.appendChild(h("p",{class:"inb-ia-item-det",text:det}));
      if(it.trecho)el.appendChild(h("p",{class:"inb-ia-trecho"},h("span",{text:"No e-mail: \u201c"+it.trecho+"\u201d"})));
      if(!it.conferido)el.appendChild(h("p",{class:"inb-ia-alerta",text:"! Não achei este trecho igual no e-mail: confira antes de guardar."}));
      if(INBX.iaRev&&INBX.iaRev.k===gk)el.appendChild(inboxIaRevisar(m,it,gk));
      else{var b=h("button",{type:"button",class:"inb-link","data-acao":"revisar_item",text:feito==="ok"?"✓ Guardado em Capturas":"Revisar e guardar"});if(feito==="ok")b.disabled=true;
        b.onclick=function(){INBX.iaRev={k:gk};inboxDesenhar()};el.appendChild(b)}
      box.appendChild(el)});
    return box}
  /* a conferência: o dono ajusta título, data, hora, valor e código; só o clique em Guardar cria o item na Caixa de entrada (capCriar) */
  function inboxIaRevisar(m,it,gk){
    var p="inb-rv-"+NUCLEO.inbIaHash(gk),tit=h("input",{class:"rac-campo-entrada",id:p+"-t",type:"text",maxlength:160,value:it.titulo}),dt=h("input",{class:"rac-campo-entrada",id:p+"-d",type:"date",value:it.data||""}),
      hr=h("input",{class:"rac-campo-entrada",id:p+"-h",type:"time",value:it.hora||""}),vl=h("input",{class:"rac-campo-entrada",id:p+"-v",type:"text",inputmode:"decimal",value:it.valor!=null?it.valor.toFixed(2).replace(".",","):""}),
      cd=h("input",{class:"rac-campo-entrada",id:p+"-c",type:"text",maxlength:80,value:it.codigo||""}),st=h("span",{class:"rac-campo-ajuda",role:"status","aria-live":"polite",text:""});
    tit.value=it.titulo;dt.value=it.data||"";hr.value=it.hora||"";vl.value=it.valor!=null?it.valor.toFixed(2).replace(".",","):"";cd.value=it.codigo||"";
    var campo=function(id,rot,el){return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el)};
    var gua=rkBtn("pri","Guardar em Capturas"),can=rkBtn("ter","Cancelar");can.onclick=function(){INBX.iaRev=null;inboxDesenhar()};
    gua.onclick=function(){var t=String(tit.value||"").trim();if(!t){st.textContent="✗ Dê um título.";return}
      var v=String(vl.value||"").replace(/\s|R\$/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."),num=v?Number(v):null;if(v&&!(isFinite(num)&&num>=0)){st.textContent="✗ Valor inválido.";return}
      var item={tipo:it.tipo,titulo:t.slice(0,160),data:/^\d{4}-\d{2}-\d{2}$/.test(dt.value)?dt.value:null,hora:/^\d{2}:\d{2}$/.test(hr.value)?hr.value:null,valor:v?num:null,codigo:String(cd.value||"").trim().slice(0,80)||null,trecho:it.trecho};
      INBX.iaGuardou=INBX.iaGuardou||{};INBX.iaGuardou[gk]="indo";gua.setAttribute("disabled","disabled");st.textContent="Guardando…";
      Promise.resolve().then(function(){return capCriar({texto:NUCLEO.inbIaTextoCaptura(item,m),tipo:item.tipo==="tarefa"?"tarefa":"referencia",origem:"app"})}).then(function(){INBX.iaGuardou[gk]="ok";INBX.iaRev=null;inboxDesenhar()},
        function(e){logErro("inbox",e);INBX.iaGuardou[gk]=null;gua.removeAttribute("disabled");st.textContent="✗ Não consegui guardar. Tente de novo."})};
    return h("div",{class:"inb-ia-rev rac-pilha"},campo(p+"-t","Título",tit),h("div",{class:"inb-ia-rev-linha"},campo(p+"-d","Data",dt),campo(p+"-h","Hora",hr)),h("div",{class:"inb-ia-rev-linha"},campo(p+"-v","Valor (R$)",vl),campo(p+"-c","Código ou protocolo",cd)),st,h("div",{class:"inb-compor-acoes"},can,gua))}
  /* resposta sugerida: tom e orientação curta; o rascunho só entra no Responder (com a assinatura e a citação de sempre) e só sai quando você enviar */
  function inboxIaRespostaForm(m,S){
    var box=h("div",{class:"inb-ia-painel rac-pilha"}),tom=INBX.iaTom||"cordial",tons=h("div",{class:"inb-fchips",role:"radiogroup","aria-label":"Tom da resposta"});
    NUCLEO.INB_IA_TONS.forEach(function(t){var at=t[0]===tom,b=h("button",{type:"button",class:"inb-chip-filtro"+(at?" inb-chip-filtro--ativo":""),role:"radio","aria-checked":at?"true":"false",text:t[1]});b.onclick=function(){INBX.iaTom=t[0];inboxDesenhar()};tons.appendChild(b)});
    var ins=h("input",{class:"rac-campo-entrada",id:"inb-ia-instr",type:"text",maxlength:60,autocomplete:"off",placeholder:"Ex.: aceitar e pedir o boleto",value:INBX.iaInstrucao||""});ins.value=INBX.iaInstrucao||"";ins.oninput=function(){INBX.iaInstrucao=ins.value};
    box.appendChild(h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Tom"}),tons));
    box.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"inb-ia-instr",text:"O que responder (opcional, até 60 letras)"}),ins,h("span",{class:"rac-campo-ajuda",text:"A IA não aceita, recusa nem promete nada que você não disser aqui; o que faltar fica entre colchetes."})));
    var ger=rkBtn(S&&S.estado==="ok"?"sec":"pri",S&&S.estado==="ok"?"Gerar outra":"Gerar rascunho");ger.onclick=function(){inboxIaPedir(m,"resposta",false)};
    box.appendChild(h("div",{class:"inb-compor-acoes"},ger));
    if(S&&S.estado==="erro")box.appendChild(rkAlerta("erro","A IA não concluiu",S.msg));
    if(S&&S.estado==="ok"&&S.dados){var d=S.dados;
      box.appendChild(h("pre",{class:"inb-ia-rascunho",text:d.resposta}));
      if(d.conferir&&d.conferir.length)box.appendChild(h("div",{class:"inb-ia-sec"},h("b",{text:"Confira antes de enviar"}),h("ul",null,d.conferir.map(function(t){return h("li",{text:t})}))));
      var L=INBX.leit,pode=L&&L.id===m.id&&L.estado==="ok"&&INBX.cred[m.conta_id]==="ativa"&&INBS.publicado,usar=rkBtn("pri","Usar na resposta");
      if(!pode)usar.setAttribute("disabled","disabled");
      usar.onclick=function(){inboxCompor("responder",m);var C=INBX.compor;if(!C||C.modo!=="responder")return;C.texto=d.resposta+C.texto;C.nota={tipo:"aviso",t:"Rascunho sugerido pela IA: revise e complete antes de enviar."};INBX.iaVer=null;inboxDesenhar()};
      box.appendChild(h("div",{class:"inb-compor-acoes"},usar));
      box.appendChild(inboxIaRodape(S,m,"resposta"))}
    return box}
  function inboxDesenhar(){
    var root=document.getElementById("inbox-view");if(!root)return;root.innerHTML="";if(!INBX.msg||INBX.compor)if(typeof capContexto==="function")capContexto(null,null,null,"inbox");if(typeof racPassoLocal==="function")setTimeout(racPassoLocal,0);   /* RAC Mobile · Lote 2: passo interno no histórico (o gesto de voltar desfaz o passo) */
    if(!isOwner()){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"O Inbox é só da conta do dono."})));return}
    $("#ptitle").textContent="Inbox";
    var st=NUCLEO.inbTelaEstado({carregando:INBX.carregando,erro:INBX.erro,contas:INBX.contas}),pg=h("div",{class:"inb"});root.appendChild(pg);
    if(st.tipo==="carregando"){pg.appendChild(rkEstado("carregando","Carregando as caixas…"));return}
    if(INBX.demo){var sair=h("button",{type:"button",class:"inb-link",text:"Sair do exemplo"});sair.onclick=inboxAlternarDemo;pg.appendChild(h("div",{class:"inb-demo",role:"note"},h("b",{text:"DEMONSTRAÇÃO"}),h("span",{text:"Mensagens fictícias; nenhuma caixa real."}),sair))}
    if(INBX.aviso)pg.appendChild(rkAlerta(INBX.aviso.tipo,INBX.aviso.t));
    if(st.tipo==="estrutura_pendente")pg.appendChild(rkEstado("aviso","A estrutura do Inbox ainda não foi criada no banco (migration 051 pendente). Quando o dono aplicar, as contas aparecem aqui."));
    else if(st.tipo==="erro"){var re=rkBtn("sec","Tentar de novo");re.onclick=function(){inboxCarregar()};pg.appendChild(rkEstado("erro","Não consegui carregar o Inbox agora.",re))}
    if(INBX.form||(st.tipo==="vazio"&&!INBX.demo))pg.appendChild(inboxForm());
    var janela=null;
    if(st.tipo!=="erro")janela=(INBX.gerenciar||INBX.vista)&&!INBX.demo?h("div",{class:"inb-janela inb-janela--gerenciar","data-painel":INBX.painel==="caixas"?"caixas":"lista"},inboxLateral(),INBX.vista==="contatos"?inboxContatosTela():INBX.vista==="modelos"?inboxModelosTela():INBX.vista==="anexos"?inboxAnexosTela():INBX.vista==="regras"?inboxRegrasTela():inboxGerenciar()):h("div",{class:"inb-janela","data-painel":INBX.painel},inboxLateral(),inboxLista(),inboxLeitura());
    if(janela&&INBX.painel==="caixas"){var fundo=h("div",{class:"inb-fundo",role:"presentation","aria-hidden":"true"});fundo.onclick=function(){INBX.painel="lista";inboxDesenhar()};janela.appendChild(fundo)}   /* tocar fora do painel o fecha */
    if(janela){inboxDivisor(janela);pg.appendChild(janela)}
    if(INBX.desfazer&&!INBX.demo)pg.appendChild(inboxDesfazerBarra());
    if(INBX.pdf&&!INBX.demo)pg.appendChild(inboxPdfBarra());   /* Evolução Lote 2 */
    if(INBX.gerenciar&&!INBX.vista&&!INBX.demo)pg.appendChild(inboxMatriz())}   /* assunto técnico: só em Gerenciar contas (30/12/2026) */
  /* largura da coluna de contas e pastas (só no computador, acima de 1180 px): o divisor arrasta, as setas ajustam, o duplo clique volta ao padrão; fica guardada só neste aparelho */
  var INB_LAT={chave:"rac-inbox-lateral",min:180,max:460,padrao:220};
  function inboxLatLer(){var n=parseInt(racPrefLocal(INB_LAT.chave),10);return n>=INB_LAT.min&&n<=INB_LAT.max?n:INB_LAT.padrao}
  function inboxDivisor(janela){if(!janela.style||!janela.style.setProperty)return;var larg=inboxLatLer();janela.style.setProperty("--inb-lat",larg+"px");
    var d=h("div",{class:"inb-divisor",role:"separator","aria-orientation":"vertical",tabindex:"0","aria-label":"Ajustar a largura das contas e pastas (arraste ou use as setas; duplo clique restaura)",title:"Arraste para ajustar a largura"});
    var por=function(v,gravar){larg=Math.max(INB_LAT.min,Math.min(INB_LAT.max,Math.round(v)));janela.style.setProperty("--inb-lat",larg+"px");if(gravar)racPrefLocal(INB_LAT.chave,larg===INB_LAT.padrao?null:String(larg))};
    d.addEventListener("pointerdown",function(e){e.preventDefault();var x0=e.clientX,l0=larg;try{d.setPointerCapture(e.pointerId)}catch(x){}d.classList.add("inb-divisor--arrasta");
      var mv=function(ev){por(l0+ev.clientX-x0,false)},fim=function(){d.classList.remove("inb-divisor--arrasta");d.removeEventListener("pointermove",mv);d.removeEventListener("pointerup",fim);d.removeEventListener("pointercancel",fim);por(larg,true)};
      d.addEventListener("pointermove",mv);d.addEventListener("pointerup",fim);d.addEventListener("pointercancel",fim)});
    d.addEventListener("keydown",function(e){if(e.key==="ArrowLeft"){e.preventDefault();por(larg-16,true)}else if(e.key==="ArrowRight"){e.preventDefault();por(larg+16,true)}});
    d.addEventListener("dblclick",function(){por(INB_LAT.padrao,true)});
    janela.appendChild(d)}
  function inboxCarregar(){if(!isOwner()){INBX.carregando=false;inboxDesenhar();return Promise.resolve()}   /* a casa (Fernanda) não vê o Inbox: nem consulta as tabelas */
    INBX.carregando=true;inboxDesenhar();return inboxLer().then(inboxDesenhar)}
  /* #inbox/<conta>/<pasta>/<mensagem>: o aviso de e-mail novo (Web Push) abre direto a leitura da mensagem. O id é o da linha de inbox_mensagens_ref (estável); assunto e remetente nunca identificam.
     Depois de abrir, o endereço volta a #inbox/<conta>/<pasta> (sem disparar a rota), para uma nova rota ou um recarregamento não reabrirem a mensagem. */
  var INB_RE_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  var INB_CAMPOS_MSG="id,conta_id,pasta_id,uid,uidvalidity,recebida_em,assunto,remetente_nome,remetente_endereco,destinatarios,lida,sinalizada,respondida,tamanho,anexo_provavel,message_id,marcadores,importante";   /* marcadores e importante: Evolução Lote 4 (101) */
  function inboxAvisoResultado(ok,motivo){try{if(typeof notifAbriu==="function")notifAbriu(ok,motivo)}catch(e){}}
  function inboxAbrirDoAviso(id){
    var r=INBX.msgs.filter(function(x){return x.id===id})[0],busca=r?Promise.resolve(r):Promise.resolve(SB.from("inbox_mensagens_ref").select(INB_CAMPOS_MSG).eq("id",id).limit(1)).then(sbOk).then(function(l){return l&&l[0]||null},function(){return null});
    return busca.then(function(m){
      if(!m||!m.pasta_id){INBX.aviso={tipo:"erro",t:"Essa mensagem do aviso não está mais no cache. Toque em Sincronizar para atualizar a lista."};inboxDesenhar();inboxAvisoResultado(false,"mensagem_ausente");return false}
      if(!r)INBX.msgs.push(m);
      INBX.conta=m.conta_id;INBX.pasta=m.pasta_id;try{history.replaceState(history.state,"","#inbox/"+m.conta_id+"/"+m.pasta_id)}catch(e){}
      inboxAbrirMsg(m.id);inboxAvisoResultado(INBX.msg===m.id,INBX.msg===m.id?null:"rascunho_aberto");return true})}
  /* refresh = a atualização automática (ao voltar ao site) redesenha a MESMA rota: só relê os dados; nunca fecha a leitura aberta nem o rascunho. Sem isso, a atualização da página que estava aberta
     (o Início) rodava a rota do aviso por cima e a leitura recém-aberta voltava para a lista. */
  /* O ← do app (barra de título e flutuante do celular) chama isto ANTES de sair do Inbox: desfaz o passo interno e devolve true; na lista ele leva ao menu do Inbox (caixas) e só do menu (ou no desktop largo) devolve false e o app volta de página.
     As telas internas (lista, leitura, caixas, escrever, formulário) não criam histórico do navegador; sem este gancho o ← saltava direto para fora do Inbox. */
  function inboxVoltar(){
    var C=INBX.compor;
    if(C){
      if(C.etapa==="enviando")return true;                                   /* envio em curso: nada a desfazer, e não se perde o resultado */
      if(C.etapa==="revisar"){C.etapa="editar";inboxDesenhar();return true}
      if(C.etapa==="editar"){if(inboxDescartarCompor()){INBX.painel="lista";inboxDesenhar()}return true}   /* pede confirmação se há texto */
      INBX.compor=null;INBX.painel="lista";inboxDesenhar();return true}     /* resultado do envio */
    if(INBX.form){inboxFecharForm();return true}
    if(INBX.vista){if(INBX.mdForm)INBX.mdForm=null;else if(INBX.rgForm)INBX.rgForm=null;else if(INBX.ctAberto)INBX.ctAberto=null;else INBX.vista=null;inboxDesenhar();return true}   /* Evolução Lote 3: Contatos e Modelos */
    if(INBX.gerenciar&&!INBX.credForm&&!INBX.opcoes){INBX.gerenciar=false;inboxDesenhar();return true}   /* Gerenciar contas → lista */
    if(INBX.credForm){INBX.credForm=null;INBX.credErros={};inboxDesenhar();return true}
    if(INBX.opcoes){INBX.opcoes=null;inboxDesenhar();return true}
    if(INBX.painel==="caixas")return false;                                   /* o menu do Inbox (caixas) é o topo: daqui o app volta de página */
    if(INBX.painel!=="lista"){INBX.painel="lista";INBX.msg=null;inboxDesenhar();return true}   /* leitura → lista */
    if(inboxMenuEhTela()){INBX.painel="caixas";inboxDesenhar();return true}   /* lista → menu do Inbox (caixas), como no Mail do iPhone */
    return false}
  /* no celular e no tablet o menu (caixas) é uma tela/gaveta própria; no desktop largo ele já está sempre à vista (não há para onde "voltar" dentro do Inbox) */
  /* há passo interno para desfazer? (as mesmas regras de inboxVoltar, sem executar) */
  function inboxTemPasso(){if(INBX.compor||INBX.form||INBX.vista||INBX.gerenciar||INBX.credForm||INBX.opcoes)return true;if(INBX.painel==="caixas")return false;if(INBX.painel!=="lista")return true;return inboxMenuEhTela()}
  function inboxMenuEhTela(){return !!(window.matchMedia&&window.matchMedia("(max-width:1180px)").matches)}
  function renderInbox(conta,pasta,msg,refresh){
    VOLTAR_LOCAL=inboxVoltar;VOLTAR_LOCAL_TEM=inboxTemPasso;
    var abrir=INB_RE_ID.test(msg||"")?msg:null;
    inboxAutoLigar();
    if(refresh){if(conta&&!INBX.msg){INBX.conta=conta;INBX.pasta=pasta||null}return inboxCarregar().then(function(){if(abrir&&INBX.msg!==abrir&&isOwner()&&!INBX.demo)return inboxAbrirDoAviso(abrir)}).then(function(){inboxAutoAtualizar(false)})}
    INBX.gerenciar=false;INBX.form=false;INBX.painel="lista";INBX.msg=null;INBX.leit=null;INBX.credForm=null;INBX.credErros={};   /* entrar no Inbox de novo começa sem formulário aberto */
    if(conta){INBX.conta=conta;INBX.pasta=pasta||null}
    inboxSelLimpar();INBX.busca="";
    var ped=(typeof capTomar==="function"?capTomar("inbox"):null);   /* Central de Ações do +: "Nova mensagem" abre a composição quando as contas já foram lidas */
    return inboxCarregar().then(function(){if(isOwner()&&!INBX.demo)return inboxOAuthConcluir()}).then(function(){if(abrir&&isOwner()&&!INBX.demo)return inboxAbrirDoAviso(abrir)}).then(function(){if(ped==="nova")inboxCompor("novo");inboxAutoAtualizar(false)})}
  /* ===== Cartão "E-mail" da tela Início (docs/inbox.md, "Início"). O Início só abre este cartão (app.js, wEmail); TUDO o que ele mostra e faz é do Inbox: lê as mesmas tabelas (inbox_contas, inbox_pastas,
     inbox_sincronizacao, credencial, cache de cabeçalhos), sincroniza pela MESMA função (inboxSincronizarConta → serviço rac-inbox) e abre o Inbox na conta. Não há autenticação, armazenamento nem regra de e-mail própria.
     "gmail" = as identidades antigas do Início (PESSOAL.emails): enquanto o Gmail não tem conexão no Inbox, aparecem como "Fora do Inbox", sem número inventado e com um link para o Gmail. ===== */
  function inboxCartaoLer(){
    function ler(t,sel,ajuste,vazio){var q=SB.from(t).select(sel);if(ajuste)q=ajuste(q);return Promise.resolve(q).then(sbOk).then(function(l){return l||vazio},function(){return vazio})}
    var cred=ler("inbox_credenciais","conta_id,estado",null,[]).then(function(l){var m={};l.forEach(function(x){m[x.conta_id]=x.estado});return m}),
      sincs=ler("inbox_sincronizacao","*",null,[]).then(function(l){var m={};l.forEach(function(x){m[x.pasta_id]=x});return m}),
      msgs=ler("inbox_mensagens_ref","id,conta_id,pasta_id,recebida_em,assunto,remetente_nome,remetente_endereco,lida",function(q){return q.order("recebida_em",{ascending:false}).limit(60)},[]);
    return Promise.all([SB.from("inbox_contas").select("*").order("criado_em"),SB.from("inbox_pastas").select("*").order("nome_externo"),cred,sincs,msgs]).then(function(r){
      var d={contas:sbOk(r[0])||[],pastas:sbOk(r[1])||[],cred:r[2]||{},sincs:r[3]||{},msgs:r[4]||[]};
      INBX.contas=d.contas;INBX.pastas=d.pastas;INBX.cred=d.cred;INBX.sincs=d.sincs;   /* o MESMO estado do Inbox: a sincronização do cartão usa exatamente a do Inbox */
      return d})}
  function inboxCartao(alvo,gmail){
    var corpo=h("div",{class:"inbc"}),dados=null,ocupado={},avisos={};alvo.appendChild(corpo);
    function linha(l){
      var ocup=!!ocupado[l.chave],nl=l.naoLidas,
        cab=h("div",{class:"inbc-cab"},h("span",{class:"inb-avatar inb-avatar--p","aria-hidden":"true",text:NUCLEO.inbIniciais(l.nome)}),
          h("span",{class:"grow"},h("b",{text:l.nome}),h("span",{class:"sub",text:l.endereco||"endereço não informado"})),
          nl===null?h("span",{class:"inbc-nl sub",text:"—"}):h("span",{class:"inbc-nl"+(nl>0?" inbc-nl--tem":""),title:"Não lidas na caixa de entrada (mensagens sincronizadas)",text:nl+(nl===1?" não lida":" não lidas")})),
        est=h("div",{class:"inbc-est"},h("span",{class:"inb-estado inb-estado--"+(ocup?"info":l.tom)},h("i",{"aria-hidden":"true"}),ocup?"Sincronizando":l.estadoRotulo),
          l.origem==="inbox"&&l.frase&&!l.problema?h("span",{class:"sub",text:l.frase}):null),
        el=h("div",{class:"inbc-conta","data-conta":l.chave,"data-origem":l.origem},cab,est);
      var av=avisos[l.chave];
      if(av)el.appendChild(h("p",{class:"inbc-problema",role:"alert",text:av}));
      else if(l.problema)el.appendChild(h("p",{class:"inbc-problema",role:"status",text:l.problema}));
      if(l.recentes.length){var ul=h("ul",{class:"wl inbc-msgs"});l.recentes.forEach(function(m){
        ul.appendChild(h("li",{class:m.lida?null:"inbc-nova"},h("span",{class:"grow"},h("a",{href:m.hash,text:m.assunto}),h("span",{class:"sub",text:m.de})),h("span",{class:"end sub",text:m.quando})))});el.appendChild(ul)}
      var ac=h("div",{class:"inbc-acoes"});
      if(l.podeAtualizar&&INBS.publicado){var at=h("button",{type:"button",class:"ghostbtn",text:ocup?"Sincronizando…":"Atualizar","aria-label":"Atualizar "+l.nome});if(ocup)at.disabled=true;at.onclick=function(){atualizar(l)};ac.appendChild(at)}
      if(l.hash)ac.appendChild(h("a",{class:"ghostbtn pri",href:l.hash,"aria-label":"Abrir "+l.nome+" no Inbox",text:"Abrir"}));
      else if(l.url)ac.appendChild(h("a",{class:"ghostbtn",href:l.url,target:"_blank",rel:"noopener","aria-label":"Abrir "+l.nome+" no Gmail",text:"Abrir no Gmail"}));
      el.appendChild(ac);return el}
    function desenhar(){
      corpo.innerHTML="";
      var v=NUCLEO.inbCartao({contas:dados.contas,pastas:dados.pastas,cred:dados.cred,sincs:dados.sincs,msgs:dados.msgs,gmail:gmail||[]});
      if(!v.linhas.length){corpo.appendChild(h("p",{class:"sub",text:"Nenhuma conta de e-mail ainda."}));corpo.appendChild(h("a",{class:"ghostbtn pri",href:"#inbox",text:"Abrir o Inbox para adicionar uma conta"}));return}
      v.linhas.forEach(function(l){corpo.appendChild(linha(l))})}
    /* atualizar UMA conta: só ela é sincronizada e só o estado dela muda; as outras continuam como estavam */
    function atualizar(l){
      var c=dados.contas.filter(function(x){return x.id===l.chave})[0];if(!c||ocupado[l.chave])return;
      ocupado[l.chave]=true;delete avisos[l.chave];desenhar();
      function fim(){ocupado[l.chave]=false;return inboxCartaoLer().then(function(d){dados=d},function(){}).then(desenhar)}
      inboxSincronizarConta(c).then(function(r){if(!r.ok)avisos[l.chave]=NUCLEO.inbErroTexto(r.erro);return fim()},function(){avisos[l.chave]=NUCLEO.inbErroTexto("rede");return fim()})}
    corpo.appendChild(h("p",{class:"sub",text:"Carregando as contas…"}));
    inboxCartaoLer().then(function(d){dados=d;desenhar()},function(){corpo.innerHTML="";corpo.appendChild(h("p",{class:"sub",text:"Não consegui ler as contas do Inbox agora."}));corpo.appendChild(h("a",{class:"ghostbtn",href:"#inbox",text:"Abrir o Inbox"}))})}
