/* Dia a Dia RAC — Paleta de comandos (Lote 6 da auditoria, 20/12/2026). ⌘K ou Ctrl+K e "/" no computador, e a lupa do topo no celular, abrem a mesma caixa:
   as páginas do menu que a pessoa vê (inclusive as da Minha Casa postas no menu), ações rápidas e, só para o dono, a busca em tudo pelos provedores
   (js/busca.js, carregado sob demanda). Filtro sem acento por NUCLEO.cmdFiltrar. Só navega e abre telas; a única escrita é "Pôr na Lista de compras",
   pela fila de sempre (bancoOuFila), com o texto que a pessoa digitou e confirmou. Teclado: setas, Enter e Esc; no celular, o gesto de voltar fecha (camada). */
  var CMD={aberto:false,raiz:null,inp:null,lista:null,status:null,itens:[],sel:0,vez:0,busca:[],buscando:false,camada:0,antes:null,t:null};
  function cmdPaginas(){var out=[],vistos={};
    [].forEach.call(document.querySelectorAll("#side a.it[href^='#']"),function(a){
      if(a.hidden||a.closest("[hidden]")||getComputedStyle(a).display==="none")return;
      var t=a.querySelector(".t"),tit=String(t?t.textContent:a.textContent).trim(),href=a.getAttribute("href");if(!tit||vistos[href])return;vistos[href]=1;
      out.push({tipo:"pagina",titulo:tit,href:href,ico:a.querySelector(".ico")})});
    return out}
  function cmdAcoes(txt){var l=[],t=String(txt||"").trim();
    if(isOwner())l.push({tipo:"acao",titulo:"Capturar ou adicionar",palavras:"capturar anotar nota fiscal lembrete link gasto peso abastecimento lançamento adicionar",fazer:function(){abrirCaptura()}});
    l.push({tipo:"acao",titulo:temaEscuro()?"Usar o tema claro":"Usar o tema escuro",palavras:"tema escuro claro modo noturno aparencia",fazer:function(){setTheme(temaEscuro()?"light":"dark")}});
    l.push({tipo:"acao",titulo:"Atualizar o RAC",palavras:"recarregar versao nova",fazer:function(){atuAtualizar()}});
    var fixos=[];
    if(t)fixos.push({tipo:"acao",titulo:"Pôr na Lista de compras: “"+t.slice(0,80)+"”",fazer:function(){return cmdLista(t)},fica:true});
    if(isOwner())l.push({tipo:"acao",titulo:"Pergunte ao RAC",palavras:"perguntar pergunta ia inteligencia resposta",fazer:function(){location.hash="#pergunte"}});
    /* Pergunte ao RAC (Lote 8): o texto digitado vira a pergunta (uma chamada paga, feita pela página depois do toque aqui); termina em "?" = aparece primeiro */
    var perg=isOwner()&&t.length>=8?{tipo:"acao",titulo:"Perguntar ao RAC: “"+t.slice(0,80)+"”",fazer:function(){cmdPerguntar(t)}}:null;
    if(perg&&/\?\s*$/.test(t))fixos.unshift(perg);
    if(isOwner()&&t.length>=2)fixos.push({tipo:"acao",titulo:"Buscar “"+t.slice(0,80)+"” em tudo",fazer:function(){location.hash="#busca/"+encodeURIComponent(t)}});
    if(perg&&!/\?\s*$/.test(t))fixos.push(perg);
    return {filtraveis:l,fixos:fixos}}
  function cmdPerguntar(t){try{sessionStorage.setItem("rac-perguntar",String(t).slice(0,500))}catch(e){}if(location.hash==="#pergunte")route();else location.hash="#pergunte"}
  /* "Pôr na Lista": a mesma fila da Lista (sem internet, guarda no aparelho e sobe depois) */
  function cmdLista(t){var item=String(t).replace(/\s+/g," ").trim().slice(0,200);if(!item)return;CMD.status.textContent="Pondo na Lista…";
    return bancoOuFila({t:"lista",acao:"insert",dados:[{id:novoId(),tipo:"compra",item:item}]}).then(function(r){
      CMD.status.textContent=(r&&r.enfileirado?"Sem internet: guardado neste aparelho, sobe sozinho. ":"✓ Na Lista de compras: ")+item+".";CMD.inp.value="";cmdMontar();setTimeout(cmdFechar,1100)},
      function(e){logErro("comandos",e);CMD.status.textContent="Não consegui pôr na Lista agora. Tente de novo."})}
  function cmdMontar(){var txt=CMD.inp?CMD.inp.value:"",a=cmdAcoes(txt);
    var pags=NUCLEO.cmdFiltrar(cmdPaginas(),txt,txt?8:6),acs=NUCLEO.cmdFiltrar(a.filtraveis,txt);
    CMD.itens=[];function grupo(nome,l){l.forEach(function(x,i){x.grupo=i===0?nome:null;CMD.itens.push(x)})}
    grupo("Páginas",pags);grupo("Ações",acs.concat(a.fixos));
    var vistas={};pags.forEach(function(p){vistas[NUCLEO.norm(p.titulo)]=1});   /* a busca também acha páginas: o que já está em "Páginas" não se repete */
    grupo("No conteúdo",(CMD.busca||[]).filter(function(x){return !vistas[NUCLEO.norm(x.titulo)]}).map(function(x){return {tipo:"busca",titulo:x.titulo,sub:[x.origem,x.resumo].filter(Boolean).join(" · "),x:x}}));
    if(CMD.sel>=CMD.itens.length)CMD.sel=0;cmdDesenhar()}
  function cmdDesenhar(){var ul=CMD.lista;if(!ul)return;ul.innerHTML="";
    if(!CMD.itens.length){ul.appendChild(h("li",{class:"cmd-vazio",role:"presentation",text:"Nada com esse nome."}));CMD.inp.removeAttribute("aria-activedescendant");return}
    CMD.itens.forEach(function(x,i){
      if(x.grupo)ul.appendChild(h("li",{class:"cmd-grupo rac-t-legenda",role:"presentation",text:x.grupo}));
      var ico=x.ico?x.ico.cloneNode(true):h("span",{class:"cmd-ico-txt","aria-hidden":"true",text:x.tipo==="busca"?"⌕":"›"});
      var li=h("li",{id:"cmd-op-"+i,class:"cmd-op"+(i===CMD.sel?" is-sel":""),role:"option","aria-selected":i===CMD.sel?"true":"false"},
        h("span",{class:"cmd-ico"},ico),h("span",{class:"cmd-corpo"},h("b",{class:"cmd-titulo",text:x.titulo}),x.sub?h("span",{class:"cmd-sub rac-t-sec",text:x.sub}):null));
      li.addEventListener("mousemove",function(){if(CMD.sel!==i){CMD.sel=i;cmdMarcar()}});
      li.addEventListener("click",function(){CMD.sel=i;cmdExecutar()});ul.appendChild(li)});
    if(CMD.buscando)ul.appendChild(h("li",{class:"cmd-vazio",role:"presentation",text:"Procurando no conteúdo…"}));
    cmdMarcar()}
  function cmdMarcar(){[].forEach.call(CMD.lista.querySelectorAll(".cmd-op"),function(li){var s=li.id==="cmd-op-"+CMD.sel;li.classList.toggle("is-sel",s);li.setAttribute("aria-selected",s?"true":"false")});
    var el=document.getElementById("cmd-op-"+CMD.sel);if(el){CMD.inp.setAttribute("aria-activedescendant",el.id);if(el.scrollIntoView)el.scrollIntoView({block:"nearest"})}}
  function cmdExecutar(){var x=CMD.itens[CMD.sel];if(!x)return;
    if(x.fica){x.fazer();return}   /* "Pôr na Lista" mostra o resultado na própria caixa e fecha sozinho */
    cmdFechar();
    if(x.tipo==="pagina"){if(x.href===location.hash)route();else location.hash=x.href;return}
    if(x.tipo==="busca"){busgAbrir(x.x);return}
    x.fazer()}
  /* busca no conteúdo: só o dono, a partir de 2 letras, depois de uma pausa; resposta velha é ignorada */
  function cmdBuscar(){var t=CMD.inp.value.trim(),vez=++CMD.vez;clearTimeout(CMD.t);CMD.busca=[];CMD.buscando=false;
    if(!isOwner()||t.length<2){cmdMontar();return}
    CMD.buscando=true;cmdMontar();
    CMD.t=setTimeout(function(){precisa(["busca"]).then(function(){return buscaRapida(t)}).then(function(r){if(vez!==CMD.vez||!CMD.aberto)return;CMD.busca=(r&&r.itens||[]).slice(0,6);CMD.buscando=false;cmdMontar()},
      function(e){if(vez!==CMD.vez)return;CMD.buscando=false;cmdMontar();logErro("comandos (busca)",e)})},250)}
  function cmdAbrir(){if(CMD.aberto){CMD.inp.focus();return}CMD.aberto=true;CMD.sel=0;CMD.busca=[];CMD.buscando=false;CMD.antes=document.activeElement;
    var inp=h("input",{type:"search",class:"cmd-campo",placeholder:isOwner()?"Ir para, fazer ou buscar…":"Ir para ou fazer…","aria-label":"Paleta de comandos: digite para filtrar",
      autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"go",role:"combobox","aria-expanded":"true","aria-controls":"cmd-lista","aria-autocomplete":"list"});
    var ul=h("ul",{id:"cmd-lista",class:"cmd-lista",role:"listbox","aria-label":"Resultados"}),st=h("p",{class:"cmd-status rac-t-sec",role:"status"}),
      fechar=h("button",{type:"button",class:"cmd-fechar","aria-label":"Fechar a paleta",text:"Esc"});
    var caixa=h("div",{class:"cmd-caixa",role:"dialog","aria-modal":"true","aria-label":"Paleta de comandos"},h("div",{class:"cmd-topo"},inp,fechar),ul,st,
      h("p",{class:"cmd-dica rac-t-legenda",text:"↑ ↓ para escolher · Enter abre · Esc fecha"}));
    var veu=h("div",{class:"cmd-veu"},caixa);
    veu.addEventListener("mousedown",function(e){if(e.target===veu)cmdFechar()});fechar.onclick=function(){cmdFechar()};
    inp.addEventListener("input",function(){CMD.sel=0;CMD.status.textContent="";cmdBuscar()});
    inp.addEventListener("keydown",function(e){var n=CMD.itens.length;
      if(e.key==="ArrowDown"){e.preventDefault();if(n){CMD.sel=(CMD.sel+1)%n;cmdMarcar()}}
      else if(e.key==="ArrowUp"){e.preventDefault();if(n){CMD.sel=(CMD.sel-1+n)%n;cmdMarcar()}}
      else if(e.key==="Enter"){e.preventDefault();cmdExecutar()}
      else if(e.key==="Escape"){e.preventDefault();cmdFechar()}});
    CMD.raiz=veu;CMD.inp=inp;CMD.lista=ul;CMD.status=st;document.body.appendChild(veu);document.documentElement.classList.add("cmd-aberta");
    CMD.camada=typeof camadaAbrir==="function"?camadaAbrir(function(){cmdFechar(true);return true}):0;
    cmdMontar();setTimeout(function(){inp.focus()},0)}
  /* pelaCamada: o gesto de voltar do celular já tirou a entrada do histórico */
  function cmdFechar(pelaCamada){if(!CMD.aberto)return;CMD.aberto=false;CMD.vez++;clearTimeout(CMD.t);
    if(CMD.raiz&&CMD.raiz.parentNode)CMD.raiz.parentNode.removeChild(CMD.raiz);document.documentElement.classList.remove("cmd-aberta");
    if(!pelaCamada&&CMD.camada&&typeof camadaFechar==="function")camadaFechar(CMD.camada);CMD.camada=0;
    CMD.raiz=CMD.inp=CMD.lista=CMD.status=null;var a=CMD.antes;CMD.antes=null;if(a&&a.focus&&document.contains(a))try{a.focus({preventScroll:true})}catch(e){}}
