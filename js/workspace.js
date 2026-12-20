/* Dia a Dia RAC — Workspace (Lote 1 do novo RAC; docs/planejamento/14-arquitetura-do-workspace.md): a TELA e a persistência. Páginas e layouts moram no banco (workspace_paginas, 070) e valem por espaço
   (espacos, 070); todas as contas do motor (mover, redimensionar, configurar, ocultar, remover, desativar, desfazer, conflito) são funções puras do núcleo (NUCLEO.ws*), e os tipos de
   widget vêm do catálogo (js/widgets.js, js/widgets-base.js). Aqui só se desenha, se liga ao banco e se trata a interação.
   O banco é quem decide o que cada pessoa pode ler e gravar (RLS); a tela só esconde o que ele recusaria. O Workspace guarda LAYOUT: nunca apaga nem altera dado de negócio.
   Só o dono vê esta página no Lote 1 (a Fernanda continua com as telas de sempre; os espaços dela chegam no Lote 8). */
  var WK={seq:0,raiz:null,espacos:null,espaco:null,paginas:[],prefs:[],pagina:null,layout:null,salvo:null,edicao:false,sujo:false,futuro:false,undo:[],redo:[],ops:[],opsRedo:[],
    foco:null,anuncio:null,recolhidas:{},mostrarOcultos:false,arrastando:null,menu:null,salvando:false,larg:0};
  var WK_CHAVE_ESPACO="rac-ws-espaco:",WK_CHAVE_RASCUNHO="rac-ws-rascunho:";
  function wkNorm(t){return String(t==null?"":t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}   /* a busca do catálogo ignora acento e maiúscula: "saude" acha "Saúde" */
  function wkLS(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
  function wkMsg(e){var m=String(e&&e.message||e||"");
    if(/row-level security|42501|permission denied/i.test(m))return "Você não tem permissão para isso neste espaço.";
    if(/23505|duplicate key|unique/i.test(m))return "Já existe uma página com este nome neste espaço.";
    if(/limite_de_paginas/.test(m))return "Este espaço já tem o máximo de 30 páginas ativas.";
    if(/23514|workspace_layout_valido/.test(m))return "O banco recusou este layout (fora do formato ou grande demais).";
    if(/mfa/i.test(m))return "Falta a segunda etapa do login (código do app autenticador).";
    return m||"Falha desconhecida."}
  /* ---------- contexto: papel, permissões, ctx dos widgets ---------- */
  function wkPapel(){return WK.espaco?WK.espaco.papel:null}
  function wkPode(nivel){return !!WK.espaco&&NUCLEO.wsPodeNoEspaco(WK.espaco.papel,nivel,WK.espaco.arquivado)}
  function wkAcessivel(id){return isOwner()||DA_CASA.indexOf(id)>=0}
  function wkCtxTipo(){return {tipoEspaco:WK.espaco&&WK.espaco.tipo,papel:wkPapel(),modulos:tabs.filter(wkAcessivel),dono:isOwner()}}
  function wkLer(nome,c){return fonteOuErro(nome,c||{})}
  /* editar/editavel: edição direta pela vista (sem Personalizar), só para widgets que a pedem (nota fixa). Não vale com rascunho pendente, página de versão futura ou papel sem permissão de editar. */
  function wkEditarDireto(){return !WK.edicao&&!WK.rascunho&&!WK.futuro&&wkPode("editar")}
  function wkCtxWidget(it){return {config:NUCLEO.wsConfigNormalizar(WIDGETS[it.tipo],it.config).config,tamanho:{col:it.col,lin:it.lin},edicao:WK.edicao,usuario:{id:EU&&EU.id},espaco:WK.espaco,ler:wkLer,acessivel:wkAcessivel,abrir:function(a){location.hash=a},
    editavel:wkEditarDireto(),bloqueioEdicao:!WK.edicao&&WK.rascunho&&!WK.futuro&&wkPode("editar")?"Há alterações não salvas nesta página: continue ou descarte o rascunho acima para editar.":"",
    editar:function(){var a=NUCLEO.wsAcharItem(WK.layout,it.id);if(!a||!wkEditarDireto())return;wkConfigurar({item:WK.layout.secoes[a.si].itens[a.ii],def:WIDGETS[it.tipo]},true)}}}
  function wkAnunciar(t){if(WK.anuncio)WK.anuncio.textContent=t}
  function wkOcultosPessoais(){var p=WK.pagina,r=null;WK.prefs.forEach(function(x){if(p&&x.pagina_id===p.id)r=x});return r?r.ocultos||[]:[]}
  /* páginas no menu lateral (Lote 3 da auditoria, 20/12/2026): preferência do dono em pessoal.menuPaginas; o menu é desenhado por js/rotas.js (rotasPaginasMenu) */
  function wkMenuLista(){return rotasPaginasLista()}
  function wkNoMenu(id){return wkMenuLista().some(function(x){return x.id===id})}
  function wkMenuPaginas(l){pessoalGravar("menuPaginas",rotasPaginasLista(l));rotasPersonalizar()}
  /* renomear ou arquivar acerta o atalho do menu */
  function wkMenuSincronizar(p,saiu){if(!wkNoMenu(p.id))return;wkMenuPaginas(saiu?wkMenuLista().filter(function(x){return x.id!==p.id}):wkMenuLista().map(function(x){return x.id===p.id?{id:x.id,titulo:p.titulo}:x}))}
  function wkFavorita(id){var f=false;WK.prefs.forEach(function(x){if(x.pagina_id===id&&x.favorita)f=true});return f}
  /* ---------- carregar ---------- */
  function renderWorkspace(a){
    var root=$("#workspace-view"),seq=++WK.seq;WK.raiz=root;root.innerHTML="";
    if(!isOwner()){root.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"O Workspace ainda não está liberado para esta conta."})));return}
    if(WK.edicao&&WK.sujo&&WK.pagina&&(!a||a===WK.pagina.id)){wkDesenhar();return}   /* voltou para a página com alterações não salvas: continua de onde estava */
    WK.edicao=false;WK.sujo=false;
    root.appendChild(h("div",{class:"panel"},rkEstado("carregando","Abrindo o Workspace…")));
    wkCarregar(a).then(function(){if(seq!==WK.seq)return;wkDesenhar()},function(e){if(seq!==WK.seq)return;root.innerHTML="";root.appendChild(h("div",{class:"panel"},failed(function(){renderWorkspace(a)},e)))})}
  /* o botão ↻ (js/app.js, atuModulo): relê os espaços; se há alteração não salva a atualização espera (ocupado) e nada é descartado. Depois da troca a página é desenhada de novo (renderWorkspace relê as páginas). */
  atuModulo("workspace",{ocupado:function(){return WK.edicao&&WK.sujo?"Você está personalizando esta página: salve ou cancele antes de atualizar.":""},
    buscar:function(){if(typeof wmEsquecer==="function")wmEsquecer();return atuLer(function(){return SB.rpc("rac_iniciar_espacos").then(sbOk)}).then(function(r){return {espacos:r}})},
    antes:function(){return WK.espacos?{espacos:{ok:true}}:{}},
    trocar:function(n){WK.espacos=n.espacos.v}});
  function wkCarregar(paginaId){
    return Promise.resolve().then(function(){return SB.rpc("rac_iniciar_espacos")}).then(sbOk).then(function(lista){
      WK.espacos=lista||[];
      /* o endereço #workspace/<página> (atalho do menu) abre a página no espaço dela, mesmo que o último espaço aberto seja outro */
      if(!paginaId)return null;return SB.from("workspace_paginas").select("espaco_id").eq("id",paginaId).maybeSingle().then(function(r){var d=r&&r.data;if(Array.isArray(d))d=d[0];return d&&d.espaco_id||null},function(){return null})}).then(function(espPag){
      var id=espPag||wkLS(WK_CHAVE_ESPACO+EU.id),achou=null,pess=null;
      WK.espacos.forEach(function(e){if(e.id===id)achou=e;if(e.tipo==="pessoal")pess=e});
      WK.espaco=achou||pess||WK.espacos[0]||null;
      if(!WK.espaco)throw new Error("nenhum espaço disponível para esta conta");
      return Promise.all([SB.from("workspace_paginas").select("*").eq("espaco_id",WK.espaco.id).is("arquivada_em",null).order("ordem",{ascending:true}).then(sbOk),
        SB.from("workspace_pessoal").select("pagina_id,ocultos,favorita").then(sbOk)])}).then(function(r){
      WK.paginas=r[0]||[];WK.prefs=r[1]||[];var p=null;
      if(paginaId)WK.paginas.forEach(function(x){if(x.id===paginaId)p=x});
      WK.pagina=p||NUCLEO.wsPaginaInicial(WK.paginas,WK.prefs);
      wkAbrirPagina(WK.pagina)})}
  function wkAbrirPagina(p){
    try{WK.recolhidas=JSON.parse(wkLS("rac-ws-recolhidas:"+EU.id)||"{}")||{}}catch(e){WK.recolhidas={}}
    WK.pagina=p;WK.undo=[];WK.redo=[];WK.ops=[];WK.opsRedo=[];WK.sujo=false;WK.futuro=false;WK.rascunho=null;
    if(!p){WK.layout=null;WK.salvo=null;return}
    var m=NUCLEO.wsMigrar(p.layout);WK.futuro=m.futuro;
    var c=m.futuro?{layout:m.doc,avisos:[]}:NUCLEO.wsMigrarConfigs(m.doc,WIDGETS);
    WK.layout=c.layout;WK.salvo=NUCLEO.wsClonar(c.layout);
    var raw=wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+p.id);if(raw){try{var d=JSON.parse(raw);if(d&&d.versao===p.versao&&d.layout)WK.rascunho=d;else wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+p.id,null)}catch(e){}}}
  /* ---------- ações sobre páginas e espaços (persistência) ---------- */
  function wkAtualizarPagina(p,campos){
    return SB.from("workspace_paginas").update(campos).eq("id",p.id).eq("versao",p.versao).select("*").then(sbOk).then(function(rows){
      if(!rows||!rows.length){var e=new Error("a página mudou em outro aparelho");e.conflito=true;throw e}
      return rows[0]})}
  function wkSubstituirPagina(row){var i;for(i=0;i<WK.paginas.length;i++)if(WK.paginas[i].id===row.id)WK.paginas[i]=row;if(WK.pagina&&WK.pagina.id===row.id)WK.pagina=row}
  function wkCriarPagina(titulo,modelo){
    var t=NUCLEO.wsTituloOk(titulo,WK.paginas);if(!t.ok)return Promise.reject(new Error(t.motivo==="repetido"?"Já existe uma página com este nome.":t.motivo==="vazio"?"Dê um nome à página.":"Nome grande demais (máximo 60)."));
    if(WK.paginas.length>=NUCLEO.WS_MAX_PAGINAS)return Promise.reject(new Error("Este espaço já tem o máximo de 30 páginas ativas."));
    var lay=NUCLEO.wsModeloLayout(modelo,WIDGETS,{permite:function(def){return NUCLEO.wsPodeUsarTipo(def,wkCtxTipo())}});
    return SB.from("workspace_paginas").insert({id:novoId(),espaco_id:WK.espaco.id,titulo:t.titulo,ordem:WK.paginas.length,layout:lay}).select("*").then(sbOk).then(function(rows){
      WK.paginas.push(rows[0]);wkAbrirPagina(rows[0]);return rows[0]})}
  function wkPodeTipo(def){return !!def&&NUCLEO.wsPodeUsarTipo(def,wkCtxTipo()).ok}
  function wkRenomear(p,titulo){var t=NUCLEO.wsTituloOk(titulo,WK.paginas,p.id);if(!t.ok)return Promise.reject(new Error(t.motivo==="repetido"?"Já existe uma página com este nome.":"Nome inválido."));
    return wkAtualizarPagina(p,{titulo:t.titulo}).then(function(r){wkSubstituirPagina(r);wkMenuSincronizar(r)})}
  function wkArquivar(p){return wkAtualizarPagina(p,{arquivada_em:new Date().toISOString()}).then(function(){wkMenuSincronizar(p,true);WK.paginas=WK.paginas.filter(function(x){return x.id!==p.id});wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+p.id,null);wkAbrirPagina(NUCLEO.wsPaginaInicial(WK.paginas,WK.prefs))})}
  function wkMoverPagina(p,delta){var ups=NUCLEO.wsMoverPagina(WK.paginas,p.id,delta);if(!ups.length)return Promise.resolve();
    return Promise.all(ups.map(function(u){return SB.from("workspace_paginas").update({ordem:u.ordem}).eq("id",u.id).select("*").then(sbOk).then(function(r){if(r&&r[0])wkSubstituirPagina(r[0])})}))}
  function wkPrefGravar(paginaId,campos){
    var antes=WK.prefs.filter(function(x){return x.pagina_id===paginaId})[0],novo=Object.assign({pagina_id:paginaId,ocultos:antes?antes.ocultos:[],favorita:antes?!!antes.favorita:false},campos);
    function sub(){var ok=false;WK.prefs=WK.prefs.map(function(x){if(x.pagina_id===paginaId){ok=true;return novo}return x});if(!ok)WK.prefs.push(novo)}
    return Promise.resolve().then(function(){if(!campos.favorita)return;return SB.from("workspace_pessoal").update({favorita:false}).eq("user_id",EU.id).eq("favorita",true).select("pagina_id").then(sbOk).then(function(){WK.prefs.forEach(function(x){x.favorita=false})})})
      .then(function(){return SB.from("workspace_pessoal").upsert({user_id:EU.id,pagina_id:paginaId,ocultos:novo.ocultos,favorita:novo.favorita,atualizado_em:new Date().toISOString()},{onConflict:"user_id,pagina_id"}).select("pagina_id").then(sbOk)}).then(sub)}
  /* ---------- operações de edição (tudo vira operação: desfazer, refazer e repetir sobre uma versão mais nova) ---------- */
  function wkOp(op,anuncio){
    var r=NUCLEO.wsAplicarOp(WK.layout,op,WIDGETS);
    if(!r.ok){wkAviso(wkMotivo(r.motivo),"aviso");return r}
    WK.undo.push(WK.layout);if(WK.undo.length>50)WK.undo.shift();WK.redo=[];WK.opsRedo=[];WK.ops.push(op);WK.layout=r.layout;WK.sujo=true;
    wkGuardarRascunho();if(anuncio)wkAnunciar(anuncio);wkDesenharGrade();wkBarra();return r}
  function wkMotivo(m){return {limite_de_componentes:"A página já tem o máximo de 60 componentes.",limite_de_secoes:"A página já tem o máximo de 12 seções.",ja_no_inicio:"Já está no início.",ja_no_fim:"Já está no fim.",ultima_secao:"A página precisa ter ao menos uma seção.",tipo_desconhecido:"Este componente não está mais disponível."}[m]||"Não foi possível: "+m}
  function wkDesfazer(){if(!WK.undo.length)return;WK.redo.push(WK.layout);WK.opsRedo.push(WK.ops.pop());WK.layout=WK.undo.pop();WK.sujo=WK.undo.length>0||WK.ops.length>0;wkGuardarRascunho();wkDesenharGrade();wkBarra();wkAnunciar("Desfeito.")}
  function wkRefazer(){if(!WK.redo.length)return;WK.undo.push(WK.layout);WK.ops.push(WK.opsRedo.pop());WK.layout=WK.redo.pop();WK.sujo=true;wkGuardarRascunho();wkDesenharGrade();wkBarra();wkAnunciar("Refeito.")}
  function wkGuardarRascunho(){if(!WK.pagina)return;wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+WK.pagina.id,WK.sujo?JSON.stringify({versao:WK.pagina.versao,layout:WK.layout,ops:WK.ops,t:Date.now()}):null)}
  function wkEntrarEdicao(){if(!WK.pagina||!wkPode("editar")||WK.futuro)return;WK.edicao=true;WK.mostrarOcultos=true;wkDesenhar()}
  function wkSair(descartar){WK.edicao=false;WK.mostrarOcultos=false;if(descartar){WK.layout=NUCLEO.wsClonar(WK.salvo);WK.undo=[];WK.redo=[];WK.ops=[];WK.opsRedo=[];WK.sujo=false;wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+WK.pagina.id,null)}wkDesenhar()}
  /* salvar: a versão esperada é a que esta tela leu; se outro aparelho gravou antes, ou só mexeu na ordem/título (layout igual), ou há conflito de verdade e a pessoa escolhe */
  function wkSalvar(){
    var p=WK.pagina,v=NUCLEO.wsValidar(WK.layout);if(!v.ok){wkAviso("Não dá para salvar: "+v.erros[0],"erro");return Promise.resolve(false)}
    if(WK.salvando)return Promise.resolve(false);WK.salvando=true;wkBarra();
    var fim=atuTarefa("salvando a página");
    return wkAtualizarPagina(p,{layout:WK.layout,schema_versao:NUCLEO.WS_SCHEMA}).then(function(row){wkSubstituirPagina(row);return wkSalvou(row)},function(e){
      if(!e.conflito)throw e;return wkConflito()}).then(function(ok){WK.salvando=false;fim();wkBarra();return ok},function(e){WK.salvando=false;fim();logErro("workspace",e);wkAviso("Não salvou: "+wkMsg(e)+" Suas alterações continuam aqui (e neste aparelho).","erro");wkBarra();return false})}
  function wkSalvou(row){WK.salvo=NUCLEO.wsClonar(WK.layout);WK.undo=[];WK.redo=[];WK.ops=[];WK.opsRedo=[];WK.sujo=false;WK.edicao=false;WK.mostrarOcultos=false;wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+row.id,null);wkDesenhar();wkAviso("Salvo.","ok");return true}
  function wkConflito(){
    var p=WK.pagina;
    return SB.from("workspace_paginas").select("*").eq("id",p.id).then(sbOk).then(function(rows){var s=rows&&rows[0];
      if(!s)throw new Error("esta página não existe mais");
      var sl=NUCLEO.wsMigrar(s.layout).doc;
      /* o servidor só mudou título, ordem ou arquivamento (o layout é o mesmo que esta tela leu): tenta de novo com a versão nova, sem incomodar */
      if(JSON.stringify(sl)===JSON.stringify(WK.salvo)){return wkAtualizarPagina(s,{layout:WK.layout,schema_versao:NUCLEO.WS_SCHEMA}).then(function(row){wkSubstituirPagina(row);return wkSalvou(row)})}
      return wkDecidirConflito(s,sl)})}
  function wkDecidirConflito(s,sl){
    return new Promise(function(ok){
      var d=NUCLEO.wsDiff(WK.salvo,sl),corpo=h("div",{class:"stack"}),mine=h("button",{type:"button",text:"Aplicar minhas alterações sobre a versão nova"}),srv=h("button",{type:"button",class:"ghostbtn",text:"Usar a versão do outro aparelho (descartar as minhas)"});
      corpo.appendChild(h("p",null,"Esta página foi alterada em outro aparelho depois que você começou ("+d.adicionados.length+" componente(s) novo(s), "+d.removidos.length+" removido(s), "+d.alterados.length+" alterado(s))."));
      corpo.appendChild(h("div",{class:"vfil"},mine,srv));
      var f=wkFolha("Alteração em outro aparelho",corpo,function(){ok(false)});
      mine.onclick=function(){var r=NUCLEO.wsAplicarOps(sl,WK.ops,WIDGETS);WK.pagina=s;WK.layout=r.layout;WK.salvo=NUCLEO.wsClonar(sl);WK.sujo=true;f.fechar(true);
        if(r.ignoradas.length)wkAviso(r.ignoradas.length+" alteração(ões) sua(s) não coube(ram) (o componente já tinha sido removido). Confira e salve de novo.","aviso");else wkAviso("Suas alterações foram aplicadas sobre a versão nova. Confira e salve.","aviso");wkDesenhar();ok(false)};
      srv.onclick=function(){WK.pagina=s;WK.layout=NUCLEO.wsClonar(sl);WK.salvo=NUCLEO.wsClonar(sl);WK.undo=[];WK.redo=[];WK.ops=[];WK.opsRedo=[];WK.sujo=false;WK.edicao=false;wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+s.id,null);f.fechar(true);wkSubstituirPagina(s);wkDesenhar();ok(false)}})}
  /* ---------- folhas (janelas), menus e avisos ---------- */
  function wkFolha(titulo,corpo,aoFechar){
    var fundo=h("div",{class:"capfundo wk-fundo",role:"presentation"}),folha=h("div",{class:"capfolha panel wk-folha",role:"dialog","aria-modal":"true","aria-label":titulo}),fx=h("button",{type:"button",class:"ghostbtn",text:"Fechar"}),
      foco=document.activeElement,feito=false;
    folha.appendChild(h("div",{class:"caph"},h("b",{text:titulo}),fx));folha.appendChild(corpo);fundo.appendChild(folha);document.body.appendChild(fundo);
    function fechar(mudo){if(feito)return;feito=true;document.removeEventListener("keydown",tecla,true);if(fundo.parentNode)fundo.parentNode.removeChild(fundo);if(!mudo&&aoFechar)aoFechar();try{if(foco&&foco.focus&&document.body.contains(foco))foco.focus()}catch(e){}}
    function tecla(e){if(e.key==="Escape"){e.stopPropagation();fechar()}else if(e.key==="Tab"){var els=[].slice.call(folha.querySelectorAll("button,input,select,textarea,a[href]")).filter(function(x){return !x.disabled&&x.offsetParent!==null});if(!els.length)return;
      var i=els.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();els[els.length-1].focus()}else if(!e.shiftKey&&i===els.length-1){e.preventDefault();els[0].focus()}}}
    fx.onclick=function(){fechar()};fundo.onclick=function(e){if(e.target===fundo)fechar()};document.addEventListener("keydown",tecla,true);
    setTimeout(function(){var el=folha.querySelector("input,select,textarea,button:not(.ghostbtn)");if(el)el.focus()},30);
    return {fechar:fechar,folha:folha}}
  function wkFecharMenu(){if(WK.menu){var m=WK.menu;WK.menu=null;if(m.el.parentNode)m.el.parentNode.removeChild(m.el);document.removeEventListener("pointerdown",m.fora,true);document.removeEventListener("keydown",m.tecla,true);try{if(m.botao&&document.body.contains(m.botao))m.botao.focus()}catch(e){}}}
  /* menu de ações ancorado num botão; itens: [{rotulo, acao, perigo?, desligado?, titulo?}] ou "-" para separar */
  function wkMenu(botao,itens){
    wkFecharMenu();var el=h("div",{class:"wk-menu",role:"menu"}),btns=[];
    itens.forEach(function(it){if(it==="-"){el.appendChild(h("hr",{class:"wk-menu-sep"}));return}
      var b=h("button",{type:"button",role:"menuitem",class:"wk-menu-it"+(it.perigo?" perigo":""),text:it.rotulo,title:it.titulo||null,disabled:it.desligado?"":null});
      b.onclick=function(){wkFecharMenu();it.acao()};el.appendChild(b);btns.push(b)});
    document.body.appendChild(el);
    var r=botao.getBoundingClientRect(),w=el.offsetWidth,x=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w)),y=r.bottom+4;if(y+el.offsetHeight>window.innerHeight-8)y=Math.max(8,r.top-el.offsetHeight-4);
    el.style.left=(x+window.scrollX)+"px";el.style.top=(y+window.scrollY)+"px";
    function fora(e){if(!el.contains(e.target)&&e.target!==botao)wkFecharMenu()}
    function tecla(e){if(e.key==="Escape"){e.preventDefault();wkFecharMenu()}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();var ativos=btns.filter(function(b){return !b.disabled}),i=ativos.indexOf(document.activeElement);i=e.key==="ArrowDown"?(i+1)%ativos.length:(i<=0?ativos.length-1:i-1);ativos[i].focus()}}
    WK.menu={el:el,botao:botao,fora:fora,tecla:tecla};document.addEventListener("pointerdown",fora,true);document.addEventListener("keydown",tecla,true);
    var p=btns.filter(function(b){return !b.disabled})[0];if(p)p.focus()}
  /* avisos como toast fixo (não empurram a página): sucesso some sozinho; erro e aviso ficam até serem fechados ou trocados. O texto também vai para a região ao vivo (leitores de tela). */
  var WK_TOAST=null,WK_TOAST_T=null;
  function wkAviso(txt,tipo){
    if(WK_TOAST&&WK_TOAST.parentNode)WK_TOAST.parentNode.removeChild(WK_TOAST);clearTimeout(WK_TOAST_T);WK_TOAST=null;if(!txt)return;
    var x=h("button",{type:"button",class:"wk-toast-x","aria-label":"Fechar aviso",text:"×"});
    WK_TOAST=h("div",{class:"wk-toast wk-aviso wk-toast--"+(tipo==="erro"?"erro":tipo==="ok"?"ok":"aviso"),role:tipo==="erro"?"alert":"status"},h("span",{class:"wk-toast-ico","aria-hidden":"true",text:tipo==="erro"?"✗":tipo==="ok"?"✓":"!"}),h("span",{class:"wk-toast-txt",text:txt}),x);
    x.onclick=function(){wkAviso("")};document.body.appendChild(WK_TOAST);wkAnunciar(txt);
    if(tipo==="ok")WK_TOAST_T=setTimeout(function(){wkAviso("")},4000)}
  /* ---------- desenho da página ---------- */
  /* A tela tem dois modos bem distintos (docs/planejamento/20-auditoria-visual-e-ux.md): VER (faixa azul do Design System com o nome da página e "Personalizar", abas das páginas) e PERSONALIZAR
     (barra fixa no topo com o que se faz agora: desfazer, refazer, adicionar, cancelar e concluir; o resto fica no menu ⋯). O conteúdo continua inteiro e legível nos dois. */
  function wkDesenhar(){
    var root=WK.raiz;if(!root)return;wkFecharMenu();root.innerHTML="";
    WK.larg=window.innerWidth;WK.anuncio=h("div",{class:"sr-only wk-anuncio","aria-live":"polite",role:"status"});
    var topo=h("div",{class:"wk-topo"}),aviso=h("div",{class:"wk-rascunho"}),pagina=h("div",{class:"wk-pagina"});
    root.appendChild(h("div",{class:"wk"+(WK.edicao?" wk-edicao":"")},topo,aviso,WK.anuncio,pagina));
    wkTopo(topo);
    if(!WK.pagina){pagina.appendChild(wkVazio());return}
    if(WK.rascunho&&!WK.edicao){var c=rkBtn("pri","Continuar o rascunho"),d=rkBtn("sec","Descartar");
      c.onclick=function(){WK.layout=NUCLEO.wsClonar(WK.rascunho.layout);WK.ops=WK.rascunho.ops||[];WK.sujo=true;WK.rascunho=null;WK.edicao=true;wkDesenhar()};
      d.onclick=function(){wkLS(WK_CHAVE_RASCUNHO+EU.id+":"+WK.pagina.id,null);WK.rascunho=null;wkDesenhar()};
      aviso.appendChild(rkEstado("aviso","Há alterações não salvas desta página neste aparelho.",h("span",{class:"wk-linha-btn"},c,d)))}
    if(WK.futuro)aviso.appendChild(rkEstado("aviso","Esta página foi salva por uma versão mais nova do app. Atualize o app para editar; por enquanto ela só pode ser vista."));
    wkDesenharGrade();wkBarra()}
  /* primeira vez (o espaço ainda não tem página): boas-vindas e três jeitos de começar. Nada é criado até a pessoa escolher; "Em branco" é um jeito de primeira classe, não um canto escondido. */
  function wkVazio(){
    var pode=wkPode("editar"),box=h("div",{class:"wk-bemvindo"});
    box.appendChild(h("div",{class:"rac-card wk-bv-cab"},h("h2",{class:"rac-t-secao",text:"Bem-vindo à sua casa"}),
      h("p",{class:"rac-t-sec",text:pode?"Este é o seu espaço: você escolhe o que aparece aqui, em que ordem e com que tamanho. Comece por um modelo e ajuste depois, ou monte do zero. Nada do que você guarda nos módulos é apagado por mudar esta página.":"Este espaço ainda não tem páginas e você só pode ver."})));
    if(!pode)return box;
    var grade=h("div",{class:"wk-modelos",role:"list"});
    NUCLEO.WS_MODELOS.forEach(function(m){
      var lay=NUCLEO.wsModeloLayout(m.id,WIDGETS,{permite:function(def){return NUCLEO.wsPodeUsarTipo(def,wkCtxTipo())}}),nomes=[];
      lay.secoes.forEach(function(sx){sx.itens.forEach(function(x){if(WIDGETS[x.tipo])nomes.push(WIDGETS[x.tipo].titulo)})});
      var b=rkBtn(m.id==="completa"?"pri":"sec",m.id==="vazia"?"Começar em branco":"Começar com este");b.onclick=function(){wkNovaPagina(m.id)};
      grade.appendChild(h("article",{class:"rac-card wk-modelo",role:"listitem"},h("h3",{class:"rac-t-cartao",text:m.nome}),h("p",{class:"rac-t-sec",text:m.descricao}),
        nomes.length?h("p",{class:"rac-t-legenda wk-modelo-itens",text:"Traz: "+nomes.slice(0,6).join(" · ")+(nomes.length>6?" …":"")}):null,h("div",{class:"wk-linha-btn"},b)))});
    box.appendChild(grade);
    var outros=(WK.espacos||[]).filter(function(e){return WK.espaco&&e.id!==WK.espaco.id});   /* sem página aqui, o único caminho para outro espaço seria o menu ⋯, que ainda não existe: botões discretos */
    if(outros.length){var linha=h("div",{class:"rac-card wk-outros"},h("span",{class:"rac-t-sec",text:"Ou abra outro espaço seu:"}));
      outros.forEach(function(e){var bt=rkBtn("ter",(e.tipo==="pessoal"?"🔒 ":"👥 ")+e.nome);bt.onclick=function(){wkTrocarEspaco(e.id)};linha.appendChild(bt)});box.appendChild(linha)}
    return box}
  function wkNovaPagina(modelo){
    var primeira=!WK.paginas.length;
    /* a primeira página nasce já com o nome "Minha Casa", sem perguntar nada: o nome pode ser trocado depois no menu ⋯ */
    if(primeira){wkCriarPagina("Minha Casa",modelo).then(function(){wkDesenhar();if(modelo==="vazia"){wkEntrarEdicao();wkCatalogo(WK.layout.secoes[0].id)}else wkAviso("Sua casa está pronta. Toque em Personalizar para mudar o que quiser.","ok")},function(e){wkAviso(wkMsg(e),"erro")});return}
    var corpo=h("div",{class:"stack"}),inp=h("input",{type:"text",maxlength:"60",placeholder:"Ex.: Trabalho, Fim de semana","aria-label":"Nome da página",class:"rac-campo-entrada"}),st=h("p",{class:"rac-t-sec",role:"status"}),ok=rkBtn("pri","Criar página"),sel=h("select",{"aria-label":"Começar com",class:"rac-campo-entrada"});
    NUCLEO.WS_MODELOS.forEach(function(m){sel.appendChild(h("option",{value:m.id,text:m.id==="vazia"?"Página em branco":"Modelo: "+m.nome,selected:m.id===modelo?"":null}))});
    corpo.appendChild(h("label",null,"Nome da página",inp));corpo.appendChild(h("label",null,"Começar com",sel));corpo.appendChild(h("div",{class:"wk-linha-btn"},ok));corpo.appendChild(st);
    var f=wkFolha("Nova página",corpo);
    function criar(){ok.disabled=true;st.textContent="Criando…";wkCriarPagina(inp.value,sel.value).then(function(){f.fechar(true);wkDesenhar();if(sel.value==="vazia")wkEntrarEdicao()},function(e){ok.disabled=false;st.textContent=wkMsg(e)})}
    ok.onclick=criar;inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();criar()}})}
  function wkTrocarEspaco(id){wkLS(WK_CHAVE_ESPACO+EU.id,id);WK.edicao=false;WK.sujo=false;WK.raiz.innerHTML="";WK.raiz.appendChild(h("div",{class:"panel"},rkEstado("carregando","Trocando de espaço…")));var s2=++WK.seq;
    wkCarregar().then(function(){if(s2===WK.seq)wkDesenhar()},function(e){WK.raiz.innerHTML="";WK.raiz.appendChild(h("div",{class:"panel"},failed(function(){renderWorkspace()},e)))})}
  /* o topo: no modo ver, a faixa azul + abas; no modo personalizar, a barra fixa */
  function wkTopo(cab){
    var p=WK.pagina,esp=WK.espaco,dataTxt=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});
    if(WK.edicao){cab.appendChild(h("div",{class:"wk-editbar",role:"region","aria-label":"Personalizando a página"},
      h("div",{class:"wk-edit-info"},rkSelo("aviso","Personalizando"),h("strong",{class:"wk-edit-nome",text:p?p.titulo:""}),h("span",{class:"wk-cont rac-t-legenda"})),
      h("div",{class:"wk-barra"})));return}
    var hora=new Date().getHours(),saud=hora<5?"Boa madrugada":hora<12?"Bom dia":hora<18?"Boa tarde":"Boa noite",
      hero=h("div",{class:"rh-hero wk-hero"},h("div",null,
      h("h2",{text:p?p.titulo:"Minha Casa"}),
      h("p",{class:"rh-hero-data",text:saud+" · "+dataTxt+(esp&&WK.espacos&&WK.espacos.length>1?" · "+(esp.tipo==="pessoal"?"🔒 ":"👥 ")+esp.nome:"")})),
      h("div",{class:"wk-barra"}));
    cab.appendChild(hero);
    var nav=h("div",{class:"wk-nav"});
    /* o seletor de espaço só aparece quando faz falta (dentro de um espaço compartilhado); no espaço pessoal a troca fica no menu ⋯ */
    if(WK.espacos&&WK.espacos.length>1&&esp.tipo!=="pessoal"){var sel=h("select",{"aria-label":"Espaço",class:"wk-sel-espaco rac-campo-entrada"});
      WK.espacos.forEach(function(e){sel.appendChild(h("option",{value:e.id,text:(e.tipo==="pessoal"?"🔒 ":"👥 ")+e.nome+(e.papel!=="proprietario"?" ("+e.papel+")":""),selected:e.id===WK.espaco.id?"":null}))});
      sel.onchange=function(){wkTrocarEspaco(sel.value)};nav.appendChild(sel)}
    var abas=h("div",{class:"wk-abas",role:"tablist","aria-label":"Páginas"});
    var paginasN=NUCLEO.wsOrdenarPaginas(WK.paginas).length;
    NUCLEO.wsOrdenarPaginas(WK.paginas).forEach(function(q){var b=h("button",{type:"button",role:"tab",class:"wk-aba","aria-selected":p&&p.id===q.id?"true":"false",text:(wkFavorita(q.id)?"★ ":"")+q.titulo});
      b.onclick=function(){if(p&&p.id===q.id)return;WK.edicao=false;wkAbrirPagina(q);wkDesenhar()};abas.appendChild(b)});
    if(paginasN>1&&wkPode("editar")){var n=h("button",{type:"button",class:"wk-aba wk-aba-nova",text:"+ Nova página","aria-label":"Criar nova página"});n.onclick=function(){wkNovaPagina("vazia")};abas.appendChild(n)}
    if(paginasN>1)nav.appendChild(abas);   /* com uma página só, as abas não aparecem: nada de controle que não serve a nada (nova página fica no menu ⋯) */
    if(nav.childNodes.length)cab.appendChild(nav)}
  /* os botões do modo atual (o contêiner .wk-barra já está na tela) */
  function wkIcone(txt,rot){return [h("span",{class:"wk-ic","aria-hidden":"true",text:txt}),h("span",{class:"sr-only",text:rot})]}
  function wkBarra(){
    var barra=WK.raiz&&WK.raiz.querySelector(".wk-barra");if(!barra)return;barra.innerHTML="";var p=WK.pagina;if(!p)return;
    var cont=WK.raiz.querySelector(".wk-cont");if(cont)cont.textContent=WK.ops.length?WK.ops.length+(WK.ops.length===1?" alteração":" alterações")+" não salva"+(WK.ops.length===1?"":"s"):"nenhuma alteração ainda";
    function bt(tipo,conteudo,rot,fn,extra){var b=rkBtn(tipo,"",Object.assign({"aria-label":rot,title:rot},extra||{}));b.textContent="";[].concat(conteudo).forEach(function(c){b.appendChild(c)});b.onclick=fn;barra.appendChild(b);return b}
    if(WK.edicao){
      bt("icone",wkIcone("↶","Desfazer"),"Desfazer",wkDesfazer,{disabled:WK.undo.length?null:""});bt("icone",wkIcone("↷","Refazer"),"Refazer",wkRefazer,{disabled:WK.redo.length?null:""});
      bt("sec",[h("span",{class:"wk-ic","aria-hidden":"true",text:"＋"}),h("span",{class:"wk-rot-m",text:"Adicionar"})],"Adicionar componente",function(){wkCatalogo(WK.layout.secoes[WK.layout.secoes.length-1].id)});
      var mais=rkBtn("icone","",{"aria-label":"Mais ações da personalização",title:"Mais ações da personalização","aria-haspopup":"menu"});mais.textContent="";mais.appendChild(h("span",{class:"wk-ic","aria-hidden":"true",text:"⋯"}));
      mais.onclick=function(){wkMenu(mais,[{rotulo:"+ Seção",acao:function(){var r=wkOp({op:"secao-adicionar",titulo:""},"Seção adicionada. Dê um nome a ela.");if(r&&r.ok){var u=WK.layout.secoes[WK.layout.secoes.length-1];WK.foco="secao:"+u.id;wkDesenharGrade()}}},{rotulo:"Histórico de versões…",acao:wkHistorico}])};
      mais.classList.add("wk-mais");var info=WK.raiz.querySelector(".wk-edit-info");if(info)info.appendChild(mais);
      bt("sec",[h("span",{text:"Cancelar"})],"Cancelar",function(){if(WK.sujo&&!confirm("Descartar as alterações não salvas desta página?"))return;wkSair(true)});
      bt("pri",[h("span",{text:WK.salvando?"Salvando…":"Concluir"})],"Concluir",function(){wkSalvar()},{disabled:WK.salvando?"":null,"aria-busy":WK.salvando?"true":null}).classList.add("wk-concluir")
    }else{
      if(wkPode("editar")&&!WK.futuro)bt("fantasma",[h("span",{class:"wk-ic","aria-hidden":"true",text:"✎"}),h("span",{text:"Personalizar"})],"Personalizar esta página",wkEntrarEdicao);
      var m=bt("fantasma",[h("span",{text:"⋯"})],"Mais ações da página",function(){wkMenuPagina(m)},{"aria-haspopup":"menu"});m.classList.add("wk-mini");
      var ocultos=wkOcultosPessoais().length;
      if(ocultos){var mo=bt("fantasma",[h("span",{text:(WK.mostrarOcultos?"Esconder":"Mostrar")+" "+ocultos+" oculto"+(ocultos>1?"s":"")+" por mim"})],"Alternar os componentes que você ocultou",function(){WK.mostrarOcultos=!WK.mostrarOcultos;wkDesenhar()})}}
  }
  function wkMenuPagina(botao){
    var p=WK.pagina,pode=wkPode("editar");
    var abre=wkFavorita(p.id)&&PESSOAL.abertura==="workspace",noMenu=wkNoMenu(p.id);
    wkMenu(botao,[{rotulo:wkFavorita(p.id)?"✓ É a página inicial da Minha Casa":"Definir como página inicial da Minha Casa",acao:function(){wkPrefGravar(p.id,{favorita:true}).then(wkDesenhar,function(e){wkAviso(wkMsg(e),"erro")})},desligado:wkFavorita(p.id)},
      {rotulo:abre?"✓ O RAC abre nesta página":"Abrir o RAC nesta página",titulo:"Ao entrar no RAC, esta página aparece primeiro (muda também em Ajustes → Hoje e Início).",desligado:abre,
        acao:function(){wkPrefGravar(p.id,{favorita:true}).then(function(){pessoalGravar("abertura","workspace");wkAviso("Pronto: o RAC passa a abrir em “"+p.titulo+"”.","ok");wkDesenhar()},function(e){wkAviso(wkMsg(e),"erro")})}},
      {rotulo:noMenu?"Tirar do menu lateral":"Mostrar no menu lateral",titulo:"A página ganha um atalho próprio no menu, logo abaixo da Minha Casa.",
        acao:function(){wkMenuPaginas(noMenu?wkMenuLista().filter(function(x){return x.id!==p.id}):wkMenuLista().concat([{id:p.id,titulo:p.titulo}]));wkAviso(noMenu?"A página saiu do menu.":"A página está no menu lateral.","ok")},desligado:!noMenu&&wkMenuLista().length>=8},
      {rotulo:"Nova página…",acao:function(){wkNovaPagina("vazia")},desligado:!pode},"-",{rotulo:"Renomear página…",acao:function(){var t=prompt("Novo nome da página:",p.titulo);if(t===null)return;wkRenomear(p,t).then(wkDesenhar,function(e){wkAviso(e.conflito?"A página mudou em outro aparelho. Atualize e tente de novo.":wkMsg(e),"erro")})},desligado:!pode},
      {rotulo:"Mover página para a esquerda",acao:function(){wkMoverPagina(p,-1).then(wkDesenhar,function(e){wkAviso(wkMsg(e),"erro")})},desligado:!pode},
      {rotulo:"Mover página para a direita",acao:function(){wkMoverPagina(p,1).then(wkDesenhar,function(e){wkAviso(wkMsg(e),"erro")})},desligado:!pode},
      {rotulo:"Histórico de versões",acao:wkHistorico,desligado:!pode},"-"].concat(
      (WK.espacos||[]).filter(function(e){return e.id!==WK.espaco.id}).map(function(e){return {rotulo:"Ir para o espaço: "+(e.tipo==="pessoal"?"🔒 ":"👥 ")+e.nome,acao:function(){wkTrocarEspaco(e.id)}}}),
      (WK.espacos||[]).length>1?["-"]:[],[
      {rotulo:"Arquivar página…",perigo:true,titulo:"A página sai da lista; os dados dos módulos não são tocados.",desligado:!wkPode("administrar")&&!(WK.espaco&&WK.espaco.tipo==="pessoal"),
        acao:function(){if(!confirm("Arquivar a página “"+p.titulo+"”? Ela deixa de aparecer, mas nenhum dado dos módulos é apagado."))return;wkArquivar(p).then(wkDesenhar,function(e){wkAviso(wkMsg(e),"erro")})}}]))}
  /* histórico: as últimas versões salvas; escolher uma abre a edição já com aquele layout (a pessoa confere e conclui) */
  function wkHistorico(){
    var p=WK.pagina,corpo=h("div",{class:"stack"},loading()),f=wkFolha("Histórico de versões",corpo);
    SB.from("workspace_versoes").select("versao,layout,titulo,quando,motivo").eq("pagina_id",p.id).order("versao",{ascending:false}).limit(30).then(sbOk).then(function(v){corpo.innerHTML="";
      if(!v.length){corpo.appendChild(h("p",{class:"empty",text:"Ainda não há versões anteriores."}));return}
      var ul=h("ul",{class:"wl"});v.forEach(function(x){var b=h("button",{type:"button",class:"ghostbtn",text:"Restaurar"});
        b.onclick=function(){var m=NUCLEO.wsMigrar(x.layout);f.fechar(true);if(!WK.edicao)WK.edicao=true;WK.undo.push(WK.layout);WK.redo=[];WK.opsRedo=[];WK.ops=[];WK.layout=m.doc;WK.sujo=true;wkGuardarRascunho();wkDesenhar();wkAviso("Versão "+x.versao+" carregada. Confira e toque em Concluir para salvar.","aviso")};
        ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:"Versão "+x.versao+" · "+x.motivo}),h("span",{class:"sub",text:new Date(x.quando).toLocaleString("pt-BR")+" · "+x.titulo})),b))});
      corpo.appendChild(ul)},function(e){corpo.innerHTML="";corpo.appendChild(h("p",{class:"empty",text:wkMsg(e)}))})}
  /* ---------- a grade ---------- */
  function wkDesenharGrade(){
    var alvo=WK.raiz&&WK.raiz.querySelector(".wk-pagina");if(!alvo||!WK.pagina)return;
    var y=window.scrollY;alvo.innerHTML="";
    var vis=NUCLEO.wsVisao(WK.layout,{edicao:WK.edicao,ocultosPessoais:wkOcultosPessoais(),mostrarPessoais:WK.mostrarOcultos,catalogo:WIDGETS,mobile:window.innerWidth<=860,permite:function(def){return NUCLEO.wsPodeUsarTipo(def,wkCtxTipo())}});
    var total=0;
    vis.forEach(function(s,si){total+=s.itens.length;if(!WK.edicao&&!s.itens.length)return;alvo.appendChild(wkSecao(s,si,vis.length))});   /* na vista, seção sem componente visível não ocupa espaço */
    if(!total&&!WK.edicao){var box=h("div",{class:"rac-card wk-vazio"},h("div",{class:"wk-vazio-ico","aria-hidden":"true",text:"🧩"}),h("h2",{class:"rac-t-secao",text:"Esta página ainda não tem componentes"}),
        h("p",{class:"rac-t-sec",text:wkPode("editar")?"Escolha o que você quer ver aqui: resumo do dia, agenda, saúde, compras… Você muda quando quiser.":"Ainda não há nada aqui."}));
      if(wkPode("editar")&&!WK.futuro){var ad=rkBtn("pri","Adicionar componentes");ad.onclick=function(){wkEntrarEdicao();wkCatalogo(WK.layout.secoes[0].id)};box.appendChild(h("div",{class:"wk-linha-btn"},ad))}
      alvo.appendChild(box)}
    window.scrollTo(0,y);
    if(WK.foco){var el=alvo.querySelector('[data-foco="'+WK.foco+'"]');if(el)el.focus();WK.foco=null}}
  function wkSecao(s,si,n){
    var box=h("section",{class:"wk-secao","data-secao":s.id,"aria-label":s.titulo||"Seção "+(si+1)});
    if(s.titulo||WK.edicao){var cab=h("div",{class:"wk-secao-cab"});
      if(WK.edicao){var t=h("input",{type:"text",class:"wk-secao-titulo rac-campo-entrada",value:s.titulo,maxlength:"60","aria-label":"Nome da seção "+(si+1),placeholder:"Nome da seção","data-foco":"secao:"+s.id});
        t.onchange=function(){wkOp({op:"secao-renomear",id:s.id,titulo:t.value})};cab.appendChild(t);
        var mn=h("button",{type:"button",class:"rac-btn rac-btn--icone wk-mini","aria-haspopup":"menu","aria-label":"Ações da seção "+(si+1),text:"⋯"});
        mn.onclick=function(){wkMenu(mn,[{rotulo:"+ Adicionar componente",acao:function(){wkCatalogo(s.id)}},"-",{rotulo:s.recolhida?"Expandir seção":"Recolher seção",acao:function(){wkOp({op:"secao-recolher",id:s.id,recolhida:!s.recolhida})}},
          {rotulo:"Subir seção",acao:function(){wkOp({op:"secao-mover",id:s.id,delta:-1})},desligado:si===0},{rotulo:"Descer seção",acao:function(){wkOp({op:"secao-mover",id:s.id,delta:1})},desligado:si===n-1},"-",
          {rotulo:"Remover seção",perigo:true,titulo:"Os componentes dela vão para a seção vizinha; nada é apagado.",desligado:n<=1,acao:function(){wkOp({op:"secao-remover",id:s.id},"Seção removida; os componentes foram para a vizinha.")}}])};cab.appendChild(mn)}
      else{var rec=wkRecolhida(s),rb=h("button",{type:"button",class:"wk-secao-nome","aria-expanded":rec?"false":"true",text:(rec?"▸ ":"▾ ")+s.titulo});
        rb.onclick=function(){wkRecolherLocal(s.id,!wkRecolhida(s));wkDesenharGrade()};cab.appendChild(rb)}
      box.appendChild(cab)}
    if(!wkRecolhida(s)||WK.edicao){var g=h("div",{class:"wk-grade","data-secao":s.id});
      s.itens.forEach(function(x){g.appendChild(wkItem(x,s.id))});
      if(!s.itens.length&&WK.edicao){var a=h("button",{type:"button",class:"wk-add-vazio",text:"+ Adicionar componente"});a.onclick=function(){wkCatalogo(s.id)};g.appendChild(a)}
      box.appendChild(g);
      if(WK.edicao&&s.itens.length){var b=h("button",{type:"button",class:"ghostbtn wk-add",text:"+ Adicionar componente"});b.onclick=function(){wkCatalogo(s.id)};box.appendChild(b)}}
    return box}
  /* recolher uma seção na vista (sem personalizar) é só da pessoa: vale neste aparelho, não altera o layout compartilhado */
  function wkRecolhidaChave(secaoId){return WK.pagina.id+":"+secaoId}
  function wkRecolhida(s){var v=WK.recolhidas[wkRecolhidaChave(s.id)];return v===undefined?!!s.recolhida:v}
  function wkRecolherLocal(secaoId,rec){WK.recolhidas[wkRecolhidaChave(secaoId)]=rec;try{wkLS("rac-ws-recolhidas:"+EU.id,JSON.stringify(WK.recolhidas))}catch(e){}}
  function wkRotuloAltura(lin){return lin===0?"altura automática":lin<=2?"altura baixa":lin<=4?"altura média":"altura alta"}
  function wkItem(x,secaoId){
    var it=x.item,def=x.def,sit=x.situacao,cols=NUCLEO.wsColunasPara(window.innerWidth),
      el=h("article",{class:"rac-card wk-item wk-sit-"+sit+(it.estado!=="ativo"||x.pessoalOculto?" wk-apagado":""),"data-id":it.id,"data-secao":secaoId,"data-cat":(def?NUCLEO.catDe({categoria:def.categoria,dominio:def.dominio}):"neutro"),
        style:"--c12:"+it.col+";--c8:"+NUCLEO.wsEscala(it.col,8)+";--lin:"+it.lin}),
      tit=def?def.titulo:"Componente indisponível",cab=h("div",{class:"wk-item-cab"});
    if(WK.edicao){var al=h("button",{type:"button",class:"wk-alca","data-foco":"alca:"+it.id,"aria-label":"Mover "+tit+". Setas movem; Shift com as setas muda o tamanho.",title:"Arraste para mover (ou use as setas)",text:"⠿"});
      wkLigarArrasto(al,it.id);al.addEventListener("keydown",function(e){wkTeclaAlca(e,x)});cab.appendChild(al)}
    cab.appendChild(h("h3",{class:"rac-t-cartao wk-item-tit",text:tit}));
    if(it.estado==="oculto"||x.pessoalOculto)cab.appendChild(rkSelo("neutro",x.pessoalOculto&&it.estado!=="oculto"?"oculto por mim":"oculto"));
    else if(it.estado==="desativado")cab.appendChild(rkSelo("aviso","desativado"));
    if(WK.edicao)cab.appendChild(h("span",{class:"wk-tam rac-t-legenda",title:"Tamanho: "+it.col+" de 12 colunas, "+wkRotuloAltura(it.lin),text:it.col+"/12"}));
    if(WK.edicao){var mn=h("button",{type:"button",class:"rac-btn rac-btn--icone wk-mini","data-foco":"menu:"+it.id,"aria-haspopup":"menu","aria-label":"Ações de "+tit,text:"⋯"});mn.onclick=function(){wkMenuItem(mn,x)};cab.appendChild(mn)}
    else if(WK.espaco&&WK.espaco.tipo==="compartilhado"){var oc=h("button",{type:"button",class:"rac-btn rac-btn--ter wk-mini wk-oculta","aria-label":"Ocultar "+tit+" só para mim",title:"Ocultar só para mim",text:x.pessoalOculto?"Mostrar":"Ocultar"});
      oc.onclick=function(){var l=wkOcultosPessoais().slice(),i=l.indexOf(it.id);if(i>=0)l.splice(i,1);else l.push(it.id);wkPrefGravar(WK.pagina.id,{ocultos:NUCLEO.wsOcultosValidos(WK.layout,l)}).then(wkDesenhar,function(e){wkAviso(wkMsg(e),"erro")})};cab.appendChild(oc)}
    el.appendChild(cab);
    var corpo=h("div",{class:"wk-corpo"});
    if(sit==="indisponivel"){var r=h("button",{type:"button",class:"ghostbtn",text:"Remover da página"});r.onclick=function(){wkOp({op:"remover",id:it.id},"Componente removido da página.")};
      corpo.appendChild(rkEstado("aviso","Este componente ("+it.tipo+") não existe mais nesta versão do app. A configuração dele foi guardada.",WK.edicao?r:null))}
    else if(sit==="versao_futura")corpo.appendChild(rkEstado("aviso","Salvo por uma versão mais nova do app. Atualize o app para usar este componente."));
    else if(sit==="sem_permissao"){var pm=NUCLEO.wsPodeUsarTipo(def,wkCtxTipo()),txt=pm.motivo==="tipo_privado"?"Este componente é privado e não aparece em espaços compartilhados. Nenhum dado foi lido.":pm.motivo==="so_do_dono"?"Este componente é só do dono da conta.":pm.motivo==="modulo_indisponivel"?"Você não tem acesso ao módulo deste componente.":"Você não tem acesso a este conteúdo.",pessoal=WK.espacos&&WK.espacos.filter(function(e){return e.tipo==="pessoal"})[0],ir=null;
      if(pm.motivo==="tipo_privado"&&pessoal&&WK.espaco&&pessoal.id!==WK.espaco.id){ir=rkBtn("sec","Abrir no meu espaço pessoal");ir.onclick=function(){wkLS(WK_CHAVE_ESPACO+EU.id,pessoal.id);renderWorkspace()}}
      corpo.appendChild(rkEstado("aviso",txt,ir))}
    else if(sit==="desativado")corpo.appendChild(rkEstado("aviso","Componente desativado: não consulta dados nem gera avisos. Reative no menu ⋯."));
    else if(sit==="oculto"&&WK.edicao)corpo.appendChild(rkEstado("aviso","Oculto: não aparece na vista. Mostre pelo menu ⋯."));
    else corpo.appendChild(widgetCorpo(def,it,wkCtxWidget(it)));
    el.appendChild(corpo);
    if(WK.edicao&&cols>1){var rz=h("button",{type:"button",class:"wk-redim","aria-label":"Redimensionar "+tit,title:"Arraste para redimensionar",text:"◢"});wkLigarRedim(rz,x,el);el.appendChild(rz)}
    return el}
  /* ---------- menu de um componente, configuração e catálogo ---------- */
  function wkMenuItem(botao,x){
    var it=x.item,def=x.def,cols=NUCLEO.wsColunasPara(window.innerWidth),compart=WK.espaco&&WK.espaco.tipo==="compartilhado",tam=[["Pequeno",3],["Médio",6],["Grande",9],["Largura total",12]].map(function(t){return {rotulo:"Tamanho: "+t[0],desligado:!def||cols===1,acao:function(){wkOp({op:"redimensionar",id:it.id,tipo:it.tipo,col:t[1]},"Tamanho: "+t[0]+".")}}});
    var itens=[{rotulo:"Configurar…",desligado:!def||!def.config.length,acao:function(){wkConfigurar(x)}},"-"].concat(tam,
      [{rotulo:"Altura: automática",desligado:!def,acao:function(){wkOp({op:"redimensionar",id:it.id,tipo:it.tipo,lin:0},"Altura automática.")}},{rotulo:"Altura: média",desligado:!def,acao:function(){wkOp({op:"redimensionar",id:it.id,tipo:it.tipo,lin:3},"Altura média.")}},
       {rotulo:"Altura: alta",desligado:!def,acao:function(){wkOp({op:"redimensionar",id:it.id,tipo:it.tipo,lin:5},"Altura alta.")}},"-",
       {rotulo:"Mover para cima",acao:function(){WK.foco="menu:"+it.id;wkMoverPasso(it.id,-1)}},{rotulo:"Mover para baixo",acao:function(){WK.foco="menu:"+it.id;wkMoverPasso(it.id,1)}},"-",
       {rotulo:it.estado==="oculto"?"Mostrar":"Ocultar",titulo:"Só esconde da vista; a configuração e a posição ficam."+(compart?" Para esconder só de você, use “Ocultar” fora do modo de edição.":""),acao:function(){wkOp({op:"estado",id:it.id,estado:it.estado==="oculto"?"ativo":"oculto"},it.estado==="oculto"?"Componente visível.":"Componente oculto.")}},
       {rotulo:it.estado==="desativado"?"Reativar":"Desativar",titulo:"Pausa o componente: ele não consulta dados nem gera avisos, mas continua na página.",acao:function(){wkOp({op:"estado",id:it.id,estado:it.estado==="desativado"?"ativo":"desativado"},it.estado==="desativado"?"Componente reativado.":"Componente desativado.")}},
       {rotulo:"Duplicar",desligado:!def,acao:function(){wkOp({op:"adicionar",tipo:it.tipo,secao:wkSecaoDe(it.id),indice:wkIndiceDe(it.id)+1,config:NUCLEO.wsClonar(it.config)},"Componente duplicado.")}},
       {rotulo:(it.mobile===false?"Mostrar":"Esconder")+" no celular",acao:function(){wkOp({op:"mobile",id:it.id,mostrar:it.mobile===false},"Ajustado para o celular.")}},"-",
       {rotulo:"Remover da página",perigo:true,titulo:"Tira o componente desta página. Nenhum dado do módulo é apagado.",acao:function(){wkOp({op:"remover",id:it.id},"Componente removido da página (nenhum dado foi apagado).")}}]);
    if(def&&def.acoes&&def.acoes.length)itens.splice(1,0,{rotulo:def.acoes[0].rotulo,acao:function(){location.hash=def.acoes[0].rota}});
    wkMenu(botao,itens)}
  function wkSecaoDe(id){var a=NUCLEO.wsAcharItem(WK.layout,id);return a?WK.layout.secoes[a.si].id:null}
  function wkIndiceDe(id){var a=NUCLEO.wsAcharItem(WK.layout,id);return a?a.ii:0}
  function wkMoverPasso(id,delta){var r=NUCLEO.wsMoverPasso(WK.layout,id,delta);if(!r.ok){wkAviso(wkMotivo(r.motivo),"aviso");return}
    var a=NUCLEO.wsAcharItem(r.layout,id);wkOp({op:"mover",id:id,secao:r.layout.secoes[a.si].id,indice:a.ii},"Movido para a posição "+(a.ii+1)+" da seção "+(a.si+1)+".")}
  /* rapido=true: edição direta pela vista. A MESMA operação "configurar" é aplicada e a página é gravada na hora (wkSalvar); se não gravar, a tela volta ao que estava e o texto digitado continua na folha. */
  function wkSalvarConfig(it,cfg,ok,st,f){
    var pag=WK.pagina,snap={layout:WK.layout,undo:WK.undo.slice(),redo:WK.redo.slice(),ops:WK.ops.slice(),sujo:WK.sujo};
    if(WK.salvando){st.textContent="Aguarde: ainda salvando.";return}
    ok.disabled=true;st.textContent="Salvando…";
    var r=wkOp({op:"configurar",id:it.id,tipo:it.tipo,config:cfg});
    if(!r.ok){ok.disabled=false;st.textContent=wkMotivo(r.motivo);return}
    wkSalvar().then(function(salvou){
      if(salvou){f.fechar(true);wkAviso("Salvo. O conteúdo já está no cartão.","ok");return}
      if(WK.pagina===pag){WK.layout=snap.layout;WK.undo=snap.undo;WK.redo=snap.redo;WK.ops=snap.ops;WK.opsRedo=[];WK.sujo=snap.sujo;wkGuardarRascunho();wkDesenharGrade();wkBarra();
        ok.disabled=false;st.textContent="Não salvou. O que você escreveu continua aqui: toque em Salvar para tentar de novo."}
      else f.fechar(true)})}
  function wkConfigurar(x,rapido){
    var it=x.item,def=x.def,corpo=h("div",{class:"stack"+(rapido?" wk-cfg-rapida":"")}),campos={},st=h("p",{class:"sub",role:"status"});
    def.config.forEach(function(c){var v=it.config[c.chave],el,rot=h("label",null,c.rotulo);
      if(c.tipo==="periodo"){el=h("select");[["hoje","Hoje"],["7d","7 dias"],["30d","30 dias"],["mes","Este mês"],["12m","12 meses"]].forEach(function(o){el.appendChild(h("option",{value:o[0],text:o[1],selected:o[0]===v?"":null}))})}
      else if(c.tipo==="selecao"&&c.multiplo){el=h("div",{class:"wk-checks",role:"group","aria-label":c.rotulo});(c.opcoes||[]).forEach(function(o){var val=o.valor!==undefined?o.valor:o,ck=h("input",{type:"checkbox",value:val,checked:(v||[]).indexOf(val)>=0?"":null});el.appendChild(h("label",{class:"wk-check"},ck,o.rotulo||val))})}
      else if(c.tipo==="selecao"){el=h("select");(c.opcoes||[]).forEach(function(o){var val=o.valor!==undefined?o.valor:o;el.appendChild(h("option",{value:val,text:o.rotulo||val,selected:val===v?"":null}))})}
      else if(c.tipo==="numero"){el=h("input",{type:"number",min:c.min,max:c.max,value:v})}
      else if(c.tipo==="booleano"){el=h("input",{type:"checkbox",checked:v?"":null})}
      else if(c.longo){el=h("textarea",{rows:"4",maxlength:String(c.max||500)});el.value=v||""}
      else{el=h("input",{type:"text",maxlength:String(c.max||120),value:v||""})}
      campos[c.chave]={el:el,c:c};rot.appendChild(el);corpo.appendChild(rot);if(c.ajuda)corpo.appendChild(h("p",{class:"sub",text:c.ajuda}))});
    var ok=rapido?rkBtn("pri","Salvar"):h("button",{type:"button",text:"Aplicar"});corpo.appendChild(h("div",{class:"vfil"},ok));corpo.appendChild(st);
    var f=wkFolha((rapido?"Editar: ":"Configurar: ")+def.titulo,corpo);
    if(rapido)setTimeout(function(){var t=corpo.querySelector("textarea");if(t&&t.parentNode)t.focus()},60);   /* escrever é o que se quer: o foco vai para o texto (a folha põe o foco no primeiro campo, o título, aos 30 ms) */
    ok.onclick=function(){var cfg=NUCLEO.wsClonar(it.config);
      Object.keys(campos).forEach(function(k){var c=campos[k].c,el=campos[k].el;
        if(c.tipo==="numero")cfg[k]=el.value===""?undefined:Number(el.value);else if(c.tipo==="booleano")cfg[k]=el.checked;
        else if(c.tipo==="selecao"&&c.multiplo)cfg[k]=[].slice.call(el.querySelectorAll("input:checked")).map(function(i){return i.value});
        else if(c.tipo==="selecao"){var o=(c.opcoes||[]).filter(function(o){return String(o.valor!==undefined?o.valor:o)===el.value})[0];cfg[k]=o?(o.valor!==undefined?o.valor:o):el.value}
        else cfg[k]=el.value});
      if(rapido){wkSalvarConfig(it,cfg,ok,st,f);return}
      var r=wkOp({op:"configurar",id:it.id,tipo:it.tipo,config:cfg},"Configuração aplicada.");if(r.ok){f.fechar(true)}else st.textContent=wkMotivo(r.motivo)}}
  /* o catálogo: busca, categorias em chips, um cartão por componente (ícone, nome, o que faz, tamanho e aviso quando não pode entrar: privado em espaço compartilhado, sem acesso ao módulo…) */
  function wkCatalogo(secaoId){
    var corpo=h("div",{class:"stack"}),busca=h("input",{type:"search",placeholder:"Buscar componente…","aria-label":"Buscar componente",class:"wk-busca rac-campo-entrada"}),chips=h("div",{class:"wk-chips",role:"group","aria-label":"Categorias"}),lista=h("div",{class:"wk-cat-grade wk-catalogo"}),cat="",
      secaoSel=null,cats=[];
    widgetLista().forEach(function(d){if(cats.indexOf(d.categoria)<0)cats.push(d.categoria)});
    if(WK.layout.secoes.length>1){secaoSel=h("select",{"aria-label":"Seção de destino",class:"rac-campo-entrada"});WK.layout.secoes.forEach(function(sx,k){secaoSel.appendChild(h("option",{value:sx.id,text:"Adicionar em: "+(sx.titulo||"Seção "+(k+1)),selected:sx.id===secaoId?"":null}))});corpo.appendChild(secaoSel)}
    corpo.appendChild(busca);corpo.appendChild(chips);corpo.appendChild(lista);var f=wkFolha("Adicionar componente",corpo);
    function pintarChips(){chips.innerHTML="";["Todos"].concat(cats).forEach(function(c){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":((c==="Todos"&&!cat)||c===cat)?"true":"false",text:c});b.onclick=function(){cat=c==="Todos"?"":c;pintarChips();pintar()};chips.appendChild(b)})}
    function pintar(){lista.innerHTML="";var q=wkNorm(busca.value).trim(),n=0;
      widgetLista().forEach(function(d){var txt=wkNorm(d.titulo+" "+d.descricao+" "+d.categoria);if(q&&txt.indexOf(q)<0)return;if(cat&&d.categoria!==cat)return;n++;
        var pode=NUCLEO.wsPodeUsarTipo(d,wkCtxTipo()),b=rkBtn(pode.ok?"sec":"sec","Adicionar",{disabled:pode.ok?null:"","aria-label":"Adicionar "+d.titulo}),
          why={tipo_privado:"Privado: não pode ficar em espaço compartilhado.",modulo_indisponivel:"Você não tem acesso a este módulo.",so_do_dono:"Só do dono.",papel_insuficiente:"Seu papel neste espaço não permite.",espaco_nao_suportado:"Não disponível neste tipo de espaço."}[pode.motivo];
        b.onclick=function(){var r=wkOp({op:"adicionar",tipo:d.tipo,secao:secaoSel?secaoSel.value:secaoId},d.titulo+" adicionado.");if(r.ok){WK.foco="alca:"+r.id;f.fechar(true);wkDesenharGrade();var el=WK.raiz.querySelector('[data-id="'+r.id+'"]');if(el&&el.scrollIntoView)el.scrollIntoView({block:"nearest"})}};
        lista.appendChild(h("div",{class:"wk-cat-it wk-cat-card"+(pode.ok?"":" wk-cat-off")},
          h("div",{class:"wk-cat-ico","aria-hidden":"true"},window.RACcat?window.RACcat.emoji(d.icone||"🧩"):(d.icone||"🧩")),
          h("div",{class:"wk-cat-txt"},h("b",{class:"rac-t-cartao",text:d.titulo}),h("span",{class:"rac-t-sec",text:d.descricao}),
            h("span",{class:"wk-cat-meta rac-t-legenda"},d.categoria+" · tamanho padrão "+d.tamanhos.padrao[0]+"/12"+(d.compartilhavel?"":" · privado")),why?h("span",{class:"wk-why rac-t-legenda",text:why}):null),b))});
      if(!n)lista.appendChild(rkEstado("vazio","Nenhum componente encontrado."))}
    busca.addEventListener("input",pintar);pintarChips();pintar()}
  /* ---------- arrastar, redimensionar e teclado ---------- */
  function wkTeclaAlca(e,x){var it=x.item;
    if(e.key.indexOf("Arrow")!==0)return;e.preventDefault();WK.foco="alca:"+it.id;
    if(e.shiftKey){var cols=NUCLEO.wsColunasPara(window.innerWidth),dc=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0,dl=e.key==="ArrowDown"?1:e.key==="ArrowUp"?-1:0;
      if(cols===1)dc=0;wkOp({op:"redimensionar",id:it.id,tipo:it.tipo,col:it.col+dc,lin:it.lin+dl},"Tamanho: "+(it.col+dc)+" colunas, altura "+(it.lin+dl)+".");return}
    wkMoverPasso(it.id,e.key==="ArrowUp"||e.key==="ArrowLeft"?-1:1)}
  /* arrastar pela alça: mouse e caneta começam ao mover; o dedo precisa de um toque longo (para não brigar com a rolagem). O destino vem da posição do ponteiro sobre os outros componentes. */
  function wkLigarArrasto(al,id){
    al.addEventListener("pointerdown",function(e){
      if(e.button>0)return;var ini={x:e.clientX,y:e.clientY},toque=e.pointerType==="touch",ativo=false,alvo=null,rolar=null,tmo=null,item=al.closest(".wk-item");
      var ghost=null,off={x:0,y:0};
      function pos(x,y){if(ghost)ghost.style.transform="translate("+Math.round(x-off.x)+"px,"+Math.round(y-off.y)+"px) rotate(1.2deg)"}
      function comecar(){ativo=true;WK.arrastando=id;item.classList.add("wk-arrastando");document.body.classList.add("wk-no-arrasto");try{al.setPointerCapture(e.pointerId)}catch(x){}
        /* um "fantasma" do componente acompanha o ponteiro: dá para ver o que está sendo movido e por onde */
        var r0=item.getBoundingClientRect();ghost=item.cloneNode(true);ghost.classList.add("wk-fantasma");ghost.classList.remove("wk-arrastando");ghost.style.width=r0.width+"px";
        [].slice.call(ghost.querySelectorAll("[data-id],[data-foco]")).concat([ghost]).forEach(function(n){n.removeAttribute("data-id");n.removeAttribute("data-foco")});
        off={x:e.clientX-r0.left,y:e.clientY-r0.top};document.body.appendChild(ghost);pos(e.clientX,e.clientY)}
      function limpar(){clearTimeout(tmo);clearInterval(rolar);if(ghost&&ghost.parentNode)ghost.parentNode.removeChild(ghost);ghost=null;item.classList.remove("wk-arrastando");document.body.classList.remove("wk-no-arrasto");[].slice.call(document.querySelectorAll(".wk-alvo-antes,.wk-alvo-depois,.wk-alvo-fim")).forEach(function(n){n.classList.remove("wk-alvo-antes","wk-alvo-depois","wk-alvo-fim")});
        al.removeEventListener("pointermove",mover);al.removeEventListener("pointerup",soltar);al.removeEventListener("pointercancel",cancelar);WK.arrastando=null}
      function destino(x,y){[].slice.call(document.querySelectorAll(".wk-alvo-antes,.wk-alvo-depois,.wk-alvo-fim")).forEach(function(n){n.classList.remove("wk-alvo-antes","wk-alvo-depois","wk-alvo-fim")});
        var els=document.elementsFromPoint(x,y),it2=null,gr=null,i;for(i=0;i<els.length;i++){if(!it2&&els[i].classList&&els[i].classList.contains("wk-item")&&els[i]!==item)it2=els[i];if(!gr&&els[i].classList&&els[i].classList.contains("wk-grade"))gr=els[i]}
        if(it2){var r=it2.getBoundingClientRect(),estreito=r.width<r.height*1.3||r.width<(it2.parentNode.getBoundingClientRect().width/2),depois=estreito?x>r.left+r.width/2:y>r.top+r.height/2;it2.classList.add(depois?"wk-alvo-depois":"wk-alvo-antes");return {item:it2,depois:depois,secao:it2.getAttribute("data-secao")}}
        if(gr){gr.classList.add("wk-alvo-fim");return {grade:gr,secao:gr.getAttribute("data-secao")}}return null}
      function mover(ev){if(!ativo){var d=Math.abs(ev.clientX-ini.x)+Math.abs(ev.clientY-ini.y);if(!toque&&d>5)comecar();else return}
        ev.preventDefault();pos(ev.clientX,ev.clientY);alvo=destino(ev.clientX,ev.clientY);clearInterval(rolar);var vy=ev.clientY<70?-14:ev.clientY>window.innerHeight-70?14:0;if(vy)rolar=setInterval(function(){window.scrollBy(0,vy)},16)}
      function soltar(){var a=alvo,ia=ativo;limpar();if(!ia||!a)return;
        var base=WK.layout,idx;
        if(a.item){var aid=a.item.getAttribute("data-id"),pos=NUCLEO.wsAcharItem(base,aid);if(!pos)return;idx=pos.ii+(a.depois?1:0);
          var atual=NUCLEO.wsAcharItem(base,id);if(atual&&atual.si===pos.si&&atual.ii<idx)idx--;a.secaoId=base.secoes[pos.si].id}
        else{a.secaoId=a.secao;idx=null}
        WK.foco="alca:"+id;var r=NUCLEO.wsMover(base,id,a.secaoId,idx);if(r.ok&&JSON.stringify(r.layout)!==JSON.stringify(base))wkOp({op:"mover",id:id,secao:a.secaoId,indice:idx==null?undefined:idx},"Componente movido.");else wkDesenharGrade()}
      function cancelar(){limpar()}
      if(toque)tmo=setTimeout(function(){comecar();if(navigator.vibrate)try{navigator.vibrate(10)}catch(x){}},350);
      al.addEventListener("pointermove",mover);al.addEventListener("pointerup",soltar);al.addEventListener("pointercancel",cancelar);
      if(!toque)e.preventDefault()})}
  /* redimensionar pelo canto: converte a posição do ponteiro em colunas (da grade atual) e em unidades de altura */
  function wkLigarRedim(rz,x,el){
    rz.addEventListener("pointerdown",function(e){
      if(e.button>0)return;e.preventDefault();e.stopPropagation();var grade=el.parentNode,gr=grade.getBoundingClientRect(),cols=NUCLEO.wsColunasPara(window.innerWidth),colw=gr.width/cols,esq=el.getBoundingClientRect().left,ult=null;
      try{rz.setPointerCapture(e.pointerId)}catch(z){}document.body.classList.add("wk-no-arrasto");
      var dica=h("div",{class:"wk-dica-tam",role:"status"});document.body.appendChild(dica);
      function mover(ev){var c12=Math.max(1,Math.round((ev.clientX-esq)/colw)),col=cols===12?c12:Math.round(c12*12/cols),lin=Math.max(0,Math.round((ev.clientY-el.getBoundingClientRect().top)/96)),t=NUCLEO.wsLimitar(x.def,col,lin>1?lin:0);
        ult=t;dica.textContent=t[0]+" de 12 colunas · "+wkRotuloAltura(t[1]);dica.style.left=Math.min(window.innerWidth-190,ev.clientX+14)+"px";dica.style.top=(ev.clientY+14)+"px";el.style.setProperty("--c12",t[0]);el.style.setProperty("--c8",NUCLEO.wsEscala(t[0],8));el.style.setProperty("--lin",t[1])}
      function fim(){if(dica.parentNode)dica.parentNode.removeChild(dica);rz.removeEventListener("pointermove",mover);rz.removeEventListener("pointerup",fim);rz.removeEventListener("pointercancel",fim);document.body.classList.remove("wk-no-arrasto");
        if(ult&&(ult[0]!==x.item.col||ult[1]!==x.item.lin)){WK.foco="menu:"+x.item.id;wkOp({op:"redimensionar",id:x.item.id,tipo:x.item.tipo,col:ult[0],lin:ult[1]},"Tamanho: "+ult[0]+" colunas.")}else wkDesenharGrade()}
      rz.addEventListener("pointermove",mover);rz.addEventListener("pointerup",fim);rz.addEventListener("pointercancel",fim)})}
