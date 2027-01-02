/* Dia a Dia RAC — núcleo: login, menu e rotas, utilidades, tela inicial, aniversários, perfis do X, estudos, sincronização e falhas.
   As seções grandes ficam em js/<seção>.js e carregam só quando abertas (veja modulo() e o registro de rotas, js/rotas.js). */
  var NUCLEO=window.RACnucleo,urlAbs=NUCLEO.urlAbs,lerAbast=NUCLEO.lerAbast,TEMAS=NUCLEO.TEMAS,temasDe=NUCLEO.temasDe,juntarDados=NUCLEO.juntarDados;
  var MESES=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  var $=function(s){return document.querySelector(s)};
  var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var now=new Date();
  $("#hoje").textContent=now.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});

  /* Rotas por hash: #esportes/beisebol/liga, #esportes/beisebol/time-119, #esportes/beisebol/jogo-849805,
     #esportes/basquete/jogo-401909092, #x/jornalistas, #vagas ... As páginas, o menu, quem vê cada uma (dono ou casa) e os módulos que cada uma
     carrega vêm do registro de rotas (js/rotas.js, Fase 2 · A3): RAC_ROTAS e as listas tiradas dele (tabs, DA_CASA, ROTA_MODS, ROTAS). */
  function mark(sel,attr,val){document.querySelectorAll(sel).forEach(function(a){
    if(a.dataset[attr]===val)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")})}
  /* Marca o item da barra lateral e copia o ícone e o nome dele para o título da página */
  function sideMark(key,top){
    var links=document.querySelectorAll(".side a.it[data-k]"),hit=null;
    links.forEach(function(a){if(a.dataset.k===key)hit=a});
    if(!hit)links.forEach(function(a){if(!hit&&a.dataset.k===top)hit=a});
    links.forEach(function(a){if(a===hit)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
    /* a barra inferior do celular (js/rotas.js, rotasBarraHtml): o atalho da página aberta fica marcado, pelo mesmo registro */
    document.querySelectorAll("#barra a[data-k]").forEach(function(b){if(b.dataset.k===key||b.dataset.k===top)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
    var ic=hit&&hit.querySelector(".ico"),n=ic?ic.cloneNode(true):h("span");
    n.id="pico";$("#pico").replaceWith(n);
    $("#ptitle").textContent=hit?hit.querySelector(".t").textContent:(ROTAS[top]||{}).titulo||"Dia a Dia RAC"}
  /* ===== Módulos: cada seção grande fica em js/<seção>.js e só carrega quando é aberta ===== */
  /* retorno do OAuth (Gmail/Outlook): o provedor volta para cá com ?state=…&code=…. O código fica SÓ na memória (OAUTH_RETORNO), o endereço é limpo na hora e o Inbox o entrega à função autenticada (uso único). Nada vai a localStorage. */
  var OAUTH_RETORNO=(function(){try{var q=new URLSearchParams(location.search),st=q.get("state"),cd=q.get("code"),er=q.get("error");
    if(!st||!/^[A-Za-z0-9_-]{43}$/.test(st)||(!cd&&!er))return null;
    var dr=st.indexOf("drive_")===0;   /* a cópia no Google Drive (Segurança, js/copia.js) usa o mesmo retorno, com o começo do state fixo */
    history.replaceState(null,"",location.pathname+(dr?"#seguranca":"#inbox"));return {drive:dr,state:st,code:cd&&/^[\x21-\x7e]{10,4096}$/.test(cd)?cd:"",erro:er?"recusado":""}}catch(e){return null}})();
  var MOD_VERSAO="2027-01-02.5",MODULOS={},MOD_OK={};
  /* dependências entre módulos: o que cada arquivo usa de outro (carregado antes). Os gráficos moram em js/graficos.js (Fase 2 · A2): Compras, Alimentação e
     Custos de IA não carregam mais o Resumo (nem, por tabela, Saúde, MBA e Família). A Alimentação declara a Família porque envia as fotos por ela (enviarArquivos);
     o Painel declara o que usa de verdade (Saúde, MBA, Família e a Agenda do Sistema), que antes vinha escondido pelo Resumo.
     As fontes (Fase 2 · A4, js/fontes.js e js/fonte-*.js) são módulos leves, sem tela: o RAC Hoje lê Agenda, Newsletter, MBA e Família por elas, sem carregar
     o Sistema nem o MBA; a tela da Família, a do Sistema (Agenda) e a da Newsletter usam a mesma fonte do seu domínio. A página Agenda é o módulo próprio "agenda" (DS-4.1): ele declara o Sistema
     (régua da Próxima melhor ação e ações rápidas), o kit e os gráficos. */
  var MOD_DEPS={"esportes-central":["esportes"],conexoes:["mba"],sistema:["familia","mba","saude","fonte-agenda"],saude:["fonte-saude"],"saude-hub":["saude","kit","graficos"],"fonte-saude":["fontes"],agenda:["sistema","kit","graficos"],inbox:["kit","inbox-servico","captura","prov"],carreira:["sistema"],bebe:["familia","oms"],resumo:["graficos","saude","mba","familia"],seguranca:["kit","sistema"],painel:["kit","graficos","sistema","saude","mba","familia"],alimentacao:["kit","graficos","familia"],lista:["kit"],compras:["kit","graficos"],hoje:["fonte-agenda","fonte-newsletter","fonte-mba","fonte-familia","fonte-saude","kit","graficos","prov"],iacustos:["graficos"],financas:["kit"],remedios:["kit","familia"],ajustes:["kit"],"minhas-financas":["kit","graficos"],viagens:["kit","viagens-mais","viagens-feriados"],"viagens-mais":["kit"],"viagens-feriados":["kit"],"radar-precos":["kit","graficos","radar"],componentes:["kit","graficos"],
    workspace:["kit","fontes","widgets","widgets-base","widgets-modulos","widgets-sinais"],"widgets-base":["widgets","kit"],"widgets-sinais":["widgets","kit","sinais"],sinais:["kit","fontes","fonte-agenda","captura"],"widgets-modulos":["widgets","kit","graficos","fontes","fonte-agenda","fonte-saude","timeline","mapa"],prov:["fontes"],"prov-registros":["prov","fonte-familia"],"prov-saude":["prov","fonte-saude"],"prov-fiscal":["prov"],"prov-compras":["prov"],"prov-inbox":["prov"],"prov-newsletter":["prov"],"prov-lembretes":["prov"],"prov-agenda":["prov","fonte-agenda"],"prov-conteudo":["prov","sistema"],"prov-biblioteca":["prov"],"prov-captura":["prov"],"prov-paginas":["prov"],"prov-memorias":["prov"],"prov-lugares":["prov","fonte-saude","saude"],mapa:["kit","saude","prov-lugares"],arquivos:["kit"],pessoas:["kit"],memorias:["kit","fonte-familia","mapa","arquivos","rascunho","pessoas"],captura:["kit","rascunho"],caixa:["captura","pessoas"],rascunho:["kit"],fiscal:["kit","rascunho"],"fiscal-email":["fiscal","inbox-servico","garantias"],comandos:["kit"],assinaturas:["kit","inbox-servico"],garantias:["kit"],"minhas-assinaturas":["kit","graficos","assinaturas"],pendencia:["kit","fonte-familia"],preparado:["kit","assinaturas","garantias","fonte-preparado"],"fonte-preparado":["fontes"],"fonte-captura":["fontes"],calendario:["kit"],compromisso:[],copia:["kit","seguranca","sistema"],consulta:["kit"],livro:["kit","bebe"],pergunte:["kit","fonte-saude","prov-registros","prov-saude","prov-fiscal","prov-compras","prov-inbox","prov-lembretes","prov-agenda","prov-memorias","prov-captura"],biblioteca:["kit","captura"],timeline:["kit","prov-registros","prov-saude","prov-fiscal","prov-compras","prov-inbox","prov-newsletter","prov-lembretes","prov-agenda"],busca:["timeline","prov-conteudo","prov-biblioteca","prov-captura","prov-paginas","prov-lugares","familia"],widgets:["kit"],familia:["fonte-familia","rascunho","kit","graficos"],newsletter:["fonte-newsletter"],"fonte-familia":["fontes"],"fonte-mba":["fontes"],"fonte-newsletter":["fontes"],"fonte-agenda":["fontes","fonte-familia","fonte-mba"]};
  /* Um <script> que não chega NÃO é sempre "sem internet": a hospedagem pode responder erro, a rede pode estar acordando (app aberto por uma notificação com o aparelho parado). Por isso:
     tenta de novo até 2 vezes (com "&t=", que o service worker ignora ao procurar a cópia guardada) e o erro sai identificável: codigo, modulo, tentativas e se o aparelho se diz online. */
  var MOD_TENTATIVAS=3;
  function moduloScript(n,tent,ok,erro){
    var s=document.createElement("script");s.src="js/"+n+".js?v="+MOD_VERSAO+(tent?"&t="+tent:"");
    s.onload=function(){MOD_OK[n]=1;ok()};
    s.onerror=function(){if(s.parentNode)s.parentNode.removeChild(s);
      if(tent+1<MOD_TENTATIVAS){setTimeout(function(){moduloScript(n,tent+1,ok,erro)},400*(tent+1));return}
      delete MODULOS[n];var on=!(typeof navigator!=="undefined"&&navigator.onLine===false),e=new Error("não consegui carregar a seção "+n+(on?" (o arquivo não chegou, mesmo com a conexão ativa; tentativas: "+MOD_TENTATIVAS+")":" (sem internet)"));
      e.codigo="modulo_indisponivel";e.modulo=n;e.online=on;e.tentativas=MOD_TENTATIVAS;erro(e)};
    document.head.appendChild(s)}
  /* Versão nova publicada com a página aberta (faxina 11/12/2026): antes de baixar uma seção nova (no máximo a cada 10 min) e ao voltar ao site,
     lê a VERSAO do sw.js; se mudou e nada se perde (NUCLEO.atuVersaoNova), recarrega a página no mesmo endereço. Sem rede ou lento (2,5 s): segue como está. */
  var VER={ult:Date.now(),indo:false};
  function versaoChecar(forcar){
    if(VER.indo||(!forcar&&Date.now()-VER.ult<600000)||(typeof navigator!=="undefined"&&navigator.onLine===false)||Object.keys(ATU.tarefas).length)return Promise.resolve(false);   /* recarregar cortaria um envio em andamento */
    VER.ult=Date.now();
    var prazo=new Promise(function(ok){setTimeout(function(){ok(null)},2500)});
    return Promise.race([fetch("sw.js?ver="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():null}).catch(function(){return null}),prazo]).then(function(txt){
      var sec=document.documentElement.getAttribute("data-sec")||"inicio";
      var d=NUCLEO.atuVersaoNova({atual:MOD_VERSAO,servidor:NUCLEO.atuVersaoSw(txt),foco:voltaFoco(),aberto:!!$("#capfundo"),
        sujo:NUCLEO.atuFormSujo(atuCampos(document.getElementById(sec)).concat(atuCampos($("#capfundo"))))});
      if(!d.recarregar||Object.keys(ATU.tarefas).length)return false;
      VER.indo=true;location.reload();return true}).catch(function(){return false})}
  function modulo(n){
    if(MODULOS[n])return MODULOS[n];
    MODULOS[n]=versaoChecar(false).then(function(rec){
      if(rec)return new Promise(function(){});   /* a página vai recarregar: não mistura o módulo novo com o núcleo antigo */
      return Promise.all((MOD_DEPS[n]||[]).map(modulo))}).then(function(){return new Promise(function(ok,erro){moduloScript(n,0,ok,erro)})});
    return MODULOS[n]}
  function precisa(l){return Promise.all(l.map(modulo))}
  /* cartão da tela inicial que depende de um módulo: aparece "carregando" e é trocado quando o módulo chega */
  /* ===== PADRÃO DOS GRÁFICOS DO SITE (vale para todo gráfico novo) =====
     Toda barra, ponto ou trecho de gráfico é clicável e mostra um cartão destacado: a data/rótulo em negrito e, embaixo, o valor
     e o contexto (o mesmo visual do gráfico de preços do Mercado). No computador, passar o mouse também mostra.
       racDica.ligar(elemento, function(){return ["25/08/2026","R$ 39,89/kg · Confiança"]})  → barras, pontos, linhas de tabela-gráfico
       racDica.em(x, y, titulo, linha)  → gráficos contínuos (posição na tela, ex.: a linha de um treino)
       vbRotulo(cima, baixo)  → legenda de barra em duas linhas curtas, para caber em todas as barras */
  var racDica=(function(){
    var el=null,dono=null,fixo=false,hover=!!(window.matchMedia&&matchMedia("(hover:hover) and (pointer:fine)").matches);
    function caixa(){if(!el){el=h("div",{class:"racdica",role:"tooltip",hidden:""});document.body.appendChild(el)}return el}
    function em(x,y,t,l,embaixo){var c=caixa();c.innerHTML="";c.appendChild(h("b",{text:t}));if(l)c.appendChild(h("span",{text:l}));c.hidden=false;
      /* mede no canto (sem a posição anterior encolher a caixa) e depois posiciona */
      c.style.left="0px";c.style.top="0px";
      var w=c.offsetWidth,hh=c.offsetHeight,top=y-hh-12;if(top<8)top=(embaixo!=null?embaixo:y)+12;
      c.style.left=Math.max(8,Math.min(x-w/2,innerWidth-w-8))+"px";c.style.top=top+"px"}
    function noEl(alvo,t,l){var r=alvo.getBoundingClientRect();em(r.left+r.width/2,r.top,t,l,r.bottom)}
    function fechar(){if(el)el.hidden=true;if(dono)dono.classList.remove("dicaon");dono=null;fixo=false}
    function ligar(alvo,conteudo){
      function abrir(fix){var c=conteudo();if(!c)return;if(dono&&dono!==alvo)dono.classList.remove("dicaon");dono=alvo;alvo.classList.add("dicaon");fixo=fix;noEl(alvo,c[0],c[1])}
      alvo.addEventListener("click",function(){if(fixo&&dono===alvo){fechar();return}abrir(true);
        /* se o clique redesenhou o gráfico, o cartão não fica solto na tela */
        setTimeout(function(){if(dono===alvo&&!alvo.isConnected)fechar()},60)});
      if(hover){alvo.addEventListener("mouseenter",function(){if(!fixo)abrir(false)});alvo.addEventListener("mouseleave",function(){if(!fixo&&dono===alvo)fechar()})}
      alvo.addEventListener("focus",function(){if(!fixo)abrir(false)});alvo.addEventListener("blur",function(){if(!fixo&&dono===alvo)fechar()});
      if(alvo.removeAttribute)alvo.removeAttribute("title");
      return alvo}
    document.addEventListener("click",function(e){if(dono&&!dono.contains(e.target))fechar()},true);
    addEventListener("scroll",function(){if(!dono||!el||el.hidden)return;if(!dono.isConnected){fechar();return}var r=dono.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight)fechar();else{var s=el.querySelector("span");noEl(dono,el.firstChild.textContent,s?s.textContent:"")}},true);
    addEventListener("hashchange",fechar);addEventListener("resize",fechar);document.addEventListener("keydown",function(e){if(e.key==="Escape")fechar()});
    return {ligar:ligar,em:em,fechar:fechar}})();
  window.racDica=racDica;
  /* no celular as colunas rolam para o lado: começa mostrando as mais recentes */
  function vbFim(vb){setTimeout(function(){vb.scrollLeft=vb.scrollWidth},0)}
  function vbRotulo(cima,baixo){return h("span",{class:"vbl"},h("b",{text:cima||""}),h("small",{text:baixo||""}))}
  var SEM1="DSTQQSS",MES3=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  function wLazy(mods,nome){
    var ph=h("div",{class:"panel"},h("p",{class:"sub",text:"Carregando…"}));
    precisa(mods).then(function(){var el=window[nome]();if(ph.parentNode)ph.replaceWith(el)})
      .catch(function(e){ph.innerHTML="";ph.appendChild(h("p",{class:"sub",text:"Não consegui carregar agora ("+NUCLEO.erroHumano(e)+")."}));logErro("módulo",e)});
    return ph}
  /* a seção não abriu: mostra o motivo e um botão que tenta de novo (o módulo que falhou é pedido outra vez) */
  function rotaFalhou(top,e){
    var v=document.querySelector("#"+top+" .stack, #"+top);tabs.forEach(function(t){var el=document.getElementById(t);if(el)el.hidden=(t!==top)});if(!v)return;
    var bt=h("button",{type:"button",class:"ghostbtn",text:"Tentar de novo"}),p=h("div",{class:"panel"},h("p",{class:"empty",text:"Não consegui abrir esta seção agora ("+e.message+"). Tente de novo."}),bt);
    bt.onclick=function(){if(p.parentNode)p.parentNode.removeChild(p);route()};v.insertBefore(p,v.firstChild)}
  var ROTA_REFRESH=false;   /* true só enquanto a atualização automática (atuPadrao) redesenha a página: a página não deve ser REINICIADA (fechar a leitura aberta, perder o rascunho) */
  /* Medidor de uso das telas (Lote 3 da excelência, 22/12/2026; docs/ajustes.md): conta quantas vezes o dono abriu cada página, só o id dela e só dele (a casa não é medida).
     Vive neste aparelho e sobe uma vez por dia numa chave só dele (pessoal["uso-"+aparelho]), depois que a conta foi lida. Regras puras: NUCLEO.uso*. */
  var USO_CHAVE="rac-uso",USO_ULT=null;
  function usoLer(){try{var u=JSON.parse(localStorage.getItem(USO_CHAVE)||"null");if(u&&u.id&&EU&&u.conta===EU.id)return u}catch(e){}return EU&&EU.id?{id:novoId().slice(0,8),conta:EU.id,m:{},subiu:""}:null}
  function usoTela(top){if(!isOwner()||top===USO_ULT)return;USO_ULT=top;
    try{var u=usoLer(),hj=hojeISO();if(!u)return;u.m=NUCLEO.usoContar(u.m,hj.slice(0,7),top);
      if(u.subiu!==hj&&SIS.ultimaSinc&&!SIS.falhaSinc){u.subiu=hj;pessoalGravar("uso-"+u.id,u.m)}
      localStorage.setItem(USO_CHAVE,JSON.stringify(u))}catch(e){}}
  function route(){
    if(!PAPEL)return;   /* roteador ainda sem sessão/papel: não navega; o destino (#hash) fica no endereço e iniciar() chama route() quando o papel existe */
    var parts=(location.hash||"").replace("#","").split("/");
    if(parts[0]==="captura"){history.replaceState(history.state,"","#"+(isOwner()?rotaInicial():"lista"));setTimeout(function(){abrirCaptura()},300);parts=[isOwner()?rotaInicial():"lista"]}
    var top=tabs.indexOf(parts[0])<0?rotaInicial():parts[0];
    /* a esposa vê o Mercado, o Eddie, a Olivia e os Veículos; o resto leva ao Mercado */
    if(PAPEL==="casa"&&DA_CASA.indexOf(top)<0){top="mercado";parts=["mercado"]}
    var faltam=(ROTA_MODS[top]||[]).filter(function(n){return !MOD_OK[n]});
    if(faltam.length){precisa(faltam).then(route,function(e){logErro("módulo",e);rotaFalhou(top,e)});return}
    /* a seção pode faltar quando o index.html guardado é mais velho que o app.js (atualização no meio, erro de 19/12/2026): não quebra; recarrega uma vez para pegar o HTML novo */
    if(!document.getElementById(top)){logErro("página",new Error("seção #"+top+" ausente no HTML (versão misturada)"));try{if(!sessionStorage.getItem("rac-recarga-secao")){sessionStorage.setItem("rac-recarga-secao","1");location.reload();return}}catch(e){}}
    tabs.forEach(function(t){var el=document.getElementById(t);if(el)el.hidden=(t!==top)});
    rotaEntrar(top);usoTela(top);
    document.documentElement.setAttribute("data-sec",top);atuBotao();if(!ATU.rodando)atuAviso("");
    if(top!=="eddie"&&top!=="olivia"&&top!=="veiculos")fundoPagina(null);
    /* voltar à página inicial (o Hoje, para o dono) em todas as páginas (a esposa não tem página inicial) */
    $("#homebtn").hidden=top===rotaInicial()||PAPEL==="casa";
    $("#buscabtn").hidden=!isOwner()||top==="busca";   /* o ícone de busca do celular (Lote 3): só o dono tem a Busca global; no computador a busca fica na barra lateral */
    /* Voltar no topo: volta pelo histórico quando ele é deste site; senão, sobe um nível (ex.: da candidatura para a Carreira) */
    marcarProfundidade();VOLTAR_PAI=parts.length>1&&parts[1]?"#"+parts[0]:(top===rotaInicial()?"":PAPEL==="casa"?"":"#"+rotaInicial());
    $("#voltarbtn").hidden=!(PROF>0||VOLTAR_PAI);
    voltarFlutuante();   /* o ← flutuante segue a MESMA regra do voltar da barra de título, e só aparece quando aquele saiu da tela */
    CAMADAS=[];CAMADA_LOCAL=null;GUARDA=null;GUARDA_CAMPOS=[];   /* camadas da página anterior ficam para trás no histórico (entradas mortas, puladas pelo popstate) */
    setSide(false);
    if(VOLTA_Y!=null)rolarPara(VOLTA_Y);else window.scrollTo(0,0);VOLTA_Y=null;ROTA_HASH=location.hash;
    /* a página: o registro (js/rotas.js) diz como desenhar; sem marcaPropria, o item do menu é o da própria página */
    VOLTAR_LOCAL=null;VOLTAR_LOCAL_TEM=null;   /* cada página registra o seu ao abrir (o Inbox em renderInbox); sem isso, um redesenho do Inbox por trás (atualização automática) criaria camada em outra página */
    if(!ROTA_REFRESH)CAP_CTX=null;   /* o registro aberto (Central de Ações do +) é da página anterior; a página nova avisa o dela */
    var R=ROTAS[top];if(!R.marcaPropria)sideMark(top,top);parts.refresh=ROTA_REFRESH;if(R.abrir)R.abrir(parts)
  }
  /* a entrada da página (Lote 6): um esmaecer curto só quando a página MUDA; o redesenho automático e quem pede menos movimento não animam (o CSS também respeita) */
  var ROTA_ANTES="";
  function rotaEntrar(top){var el=document.getElementById(top);if(!el||!el.classList)return;var mudou=top!==ROTA_ANTES;ROTA_ANTES=top;if(!mudou||ROTA_REFRESH)return;
    el.classList.remove("rota-entra");void el.offsetWidth;el.classList.add("rota-entra");setTimeout(function(){el.classList.remove("rota-entra")},400)}
  window.addEventListener("hashchange",route);
  /* tocar no nome da tela (item do menu, da barra do celular ou o título da página) volta à tela principal dela, mesmo estando já nela (ex.: lendo um e-mail no Inbox: o endereço não muda, então o roteador é chamado de novo) */
  /* preferência só deste aparelho (ex.: largura da coluna do Inbox): sem valor lê; com texto grava; com null apaga; nunca lança erro */
  function racPrefLocal(chave,valor){try{if(valor===undefined)return localStorage.getItem(chave);if(valor===null)localStorage.removeItem(chave);else localStorage.setItem(chave,valor)}catch(e){}return null}
  /* sobe ao topo e insiste enquanto a tela se redesenha (módulos que carregam dados depois e repõem a rolagem); desiste se a pessoa rolar */
  function rolarAoTopo(){var parar=false,ev=["wheel","touchstart","keydown","mousedown"],p=function(){parar=true;ev.forEach(function(e){removeEventListener(e,p,true)})},f=function(){if(!parar)window.scrollTo({top:0,left:0,behavior:"instant"})};
    ev.forEach(function(e){addEventListener(e,p,true)});f();requestAnimationFrame(f);[120,400,900,1600,2600,3600].forEach(function(t){setTimeout(f,t)});setTimeout(p,3800)}
  function irRaizDaTela(alvo){if(!alvo)return;if(alvo===(location.hash||"#"+rotaInicial()))route();else location.hash=alvo;rolarAoTopo()}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("#side a.it, #barra a[data-k]");if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    var alvo=a.getAttribute("href");if(alvo&&alvo===(location.hash||"#"+rotaInicial())){e.preventDefault();route()}rolarAoTopo()});
  (function(){var t=$("#ptitle");if(!t)return;t.style.cursor="pointer";t.setAttribute("role","link");t.setAttribute("tabindex","0");t.title="Voltar à tela principal";
    var ir=function(){var top=document.documentElement.getAttribute("data-sec");if(top)irRaizDaTela("#"+top)};t.addEventListener("click",ir);t.addEventListener("keydown",function(e){if(e.key==="Enter")ir()})})();
  /* profundidade da navegação dentro do site, guardada no próprio histórico: o Voltar só usa o histórico se for daqui */
  var PROF=-1,VOLTAR_PAI="";
  /* gancho de "voltar" da PÁGINA: uma página com telas internas (o Inbox: lista, leitura, caixas, escrever) registra aqui uma função que desfaz o passo interno e devolve true quando consumiu o toque; só quando devolve false o voltar sai da página */
  var VOLTAR_LOCAL=null;
  function marcarProfundidade(){var st=history.state;if(st&&typeof st.racD==="number"){PROF=st.racD;if(st.racS){HIST_POS=st.racS;return}}else PROF=PROF+1;
    var s=histMarca();try{history.replaceState({racD:PROF,racS:s},"")}catch(e){}HIST_POS=s}
  $("#atubtn").addEventListener("click",function(){atuAtualizar()});
  /* ← flutuante: aparece quando há para onde voltar e o voltar do topo já saiu da tela (no topo ele repetia o do cabeçalho e cobria texto; 30/12/2026). Tela sem barra de título: sempre */
  function voltarFlutuante(){var vf=$(".voltarbtn"),cab=$("#voltarbtn");if(!vf)return;
    var tem=!!(PROF>0||VOLTAR_PAI),aVista=!!cab&&cab.offsetParent!==null&&cab.getBoundingClientRect().bottom>60;vf.hidden=!tem||aVista}
  function voltarPagina(){if(CAMADAS.length){history.back();return}if(typeof VOLTAR_LOCAL==="function"&&VOLTAR_LOCAL())return;if(PROF>0)history.back();else if(VOLTAR_PAI)location.hash=VOLTAR_PAI}
  /* RAC Mobile · Lote 2 (docs/rac-mobile.md): CAMADAS NO HISTÓRICO. No iPhone (app da Tela de Início) o gesto da borda da tela é history.back(); sem entrada própria, ele saía da página com a folha
     aberta e perdia o que foi digitado. Agora folha (Captura), menu lateral, passo interno de página (Inbox) e formulário com texto ganham uma entrada no histórico: o gesto e o ← desfazem a etapa.
     camadaAbrir(fechar) devolve o id (0 fora do celular/tela de toque); camadaFechar(id) quando a camada fecha sozinha (botão, salvar); fechar() devolvendo false mantém a camada (ex.: "Sair sem salvar?" → Não).
     Entrada "morta" (camada que fechou com navegação junto) é pulada no mesmo sentido. A rolagem de cada entrada fica em HIST_Y e volta ao voltar de página. */
  var CAMADAS=[],CAMADA_SEQ=0,CAMADA_IGN=0,HIST_POS=0,HIST_N=0,HIST_Y={},VOLTA_Y=null,ROTA_HASH=null,CAMADA_LOCAL=null,VOLTAR_LOCAL_TEM=null;
  function racToque(){return !!(window.matchMedia&&window.matchMedia("(max-width:860px),(pointer:coarse)").matches)}
  function histMarca(){HIST_N=(HIST_N+1)%1000;return Date.now()+HIST_N/1000}
  function histEmpilhar(extra){var st={racD:PROF,racS:histMarca()};for(var k in extra)st[k]=extra[k];HIST_Y[st.racS]=HIST_Y[HIST_POS]!=null?HIST_Y[HIST_POS]:(window.scrollY||0);try{history.pushState(st,"")}catch(e){return}HIST_POS=st.racS}
  function camadaAbrir(fechar){if(!racToque())return 0;var id=++CAMADA_SEQ;CAMADAS.push({id:id,fechar:fechar});histEmpilhar({racC:id});return id}
  function camadaAberta(id){for(var i=0;i<CAMADAS.length;i++)if(CAMADAS[i].id===id)return true;return false}
  function camadaFechar(id){var i=-1;CAMADAS.forEach(function(c,k){if(c.id===id)i=k});if(i<0)return;CAMADAS.splice(i,1);
    var h0=location.hash;setTimeout(function(){var st=history.state;if(location.hash===h0&&st&&st.racC===id){CAMADA_IGN++;history.back()}},0)}
  addEventListener("popstate",function(){var st=history.state||{},s=st.racS||0;if(!s)return;   /* entrada nova (hash trocado, link): o navegador também dispara popstate, mas não é voltar; quem solta as camadas é o route() */
    var volta=s<HIST_POS;HIST_POS=s;
    if(CAMADA_IGN){CAMADA_IGN--;return}
    VOLTA_Y=location.hash!==ROTA_HASH&&HIST_Y[s]!=null?HIST_Y[s]:null;
    var alvo=st.racC||0;
    while(CAMADAS.length&&CAMADAS[CAMADAS.length-1].id>alvo){var c=CAMADAS.pop(),ok=true;try{ok=c.fechar()!==false}catch(e){logErro("camada",e)}
      if(!ok){CAMADAS.push(c);histEmpilhar({racC:c.id});return}}
    if(alvo&&!camadaAberta(alvo)){if(volta)history.back();else history.forward()}});
  addEventListener("scroll",function(){if(HIST_POS&&!document.documentElement.classList.contains("travado"))HIST_Y[HIST_POS]=window.scrollY||0},{passive:true});   /* menu aberto trava a página (rolagem 0): não conta */
  /* volta a rolagem salva da página e insiste enquanto ela se redesenha (dados que chegam depois); desiste se a pessoa rolar */
  function rolarPara(y){var parar=false,ev=["wheel","touchstart","keydown","mousedown"],p=function(){parar=true;ev.forEach(function(e){removeEventListener(e,p,true)})},f=function(){if(!parar&&Math.abs((window.scrollY||0)-y)>2)window.scrollTo(0,y)};
    ev.forEach(function(e){addEventListener(e,p,true)});f();requestAnimationFrame(f);[120,400,900,1600].forEach(function(t){setTimeout(f,t)});setTimeout(p,1800)}
  /* passo interno da página (o Inbox: leitura, escrever, caixas): a página chama racPassoLocal() depois de desenhar; havendo passo (VOLTAR_LOCAL_TEM), fica uma camada cujo fechar é o VOLTAR_LOCAL */
  function racPassoLocal(){var tem=typeof VOLTAR_LOCAL==="function"&&typeof VOLTAR_LOCAL_TEM==="function"&&!!VOLTAR_LOCAL_TEM();
    if(tem&&!camadaAberta(CAMADA_LOCAL))CAMADA_LOCAL=camadaAbrir(function(){CAMADA_LOCAL=null;if(typeof VOLTAR_LOCAL==="function")VOLTAR_LOCAL();setTimeout(racPassoLocal,0)});
    else if(!tem&&CAMADA_LOCAL){var id=CAMADA_LOCAL;CAMADA_LOCAL=null;camadaFechar(id)}}
  /* formulário com texto digitado: a primeira digitação num campo que tem botão de salvar por perto abre uma camada-guarda; voltar com o campo ainda preenchido pergunta antes de descartar */
  var GUARDA=null,GUARDA_CAMPOS=[];
  function guardaSujo(){return GUARDA_CAMPOS.some(function(e){return e.isConnected&&e.value!==e.defaultValue})}
  function guardaSalvavel(el){for(var p=el.parentElement,n=0;p&&n<6;p=p.parentElement,n++){var bs=p.querySelectorAll("button");for(var i=0;i<bs.length;i++)if(/^\s*(salvar|registrar|gravar|enviar)/i.test(bs[i].textContent||""))return true}return false}
  function guardaFechar(){if(guardaSujo()&&!confirm("Sair sem salvar? O que você digitou nesta tela será perdido."))return false;
    GUARDA=null;GUARDA_CAMPOS=[];setTimeout(function(){history.back()},0);return true}   /* sem nada a perder, a guarda é transparente: o voltar segue */
  document.addEventListener("input",function(e){var el=e.target;
    if(!el||!(el.tagName==="TEXTAREA"||(el.tagName==="INPUT"&&/^(text|email|url|tel|number)?$/i.test(el.getAttribute("type")||""))))return;
    if(!el.closest||!el.closest("main")||el.closest("#inbox-view,.hd-busca,#capfundo"))return;
    if(GUARDA_CAMPOS.indexOf(el)<0)GUARDA_CAMPOS.push(el);
    if(!camadaAberta(GUARDA)&&guardaSalvavel(el))GUARDA=camadaAbrir(guardaFechar)},true);
  $("#voltarbtn").addEventListener("click",voltarPagina);

  /* Barra lateral: no celular ela desliza por cima do conteúdo */
  var app=$("#app");
  var travaY=null;
  function setSide(open){
    /* no celular, trava a página de fundo enquanto o menu está aberto (no iPhone, só overflow:hidden não basta) */
    if(open&&innerWidth<=860&&travaY==null){travaY=scrollY;document.body.style.top=-travaY+"px";document.documentElement.classList.add("travado")}
    if(!open&&travaY!=null){document.documentElement.classList.remove("travado");document.body.style.top="";scrollTo(0,travaY);travaY=null}
    app.classList.toggle("open",open);$("#openside").setAttribute("aria-expanded",open?"true":"false");
    if(open&&innerWidth<=860&&!camadaAberta(SIDE_CAMADA))SIDE_CAMADA=camadaAbrir(function(){setSide(false)});else if(!open&&SIDE_CAMADA){var id=SIDE_CAMADA;SIDE_CAMADA=null;camadaFechar(id)}}
  var SIDE_CAMADA=null;
  addEventListener("resize",function(){if(travaY!=null&&innerWidth>860)setSide(false)});
  $("#openside").addEventListener("click",function(){if(innerWidth>860)ladoMini(!document.documentElement.classList.contains("lado-mini"));else setSide(true)});
  var barraMenu=$("#barramenu");if(barraMenu)barraMenu.addEventListener("click",function(){setSide(true)});
  var barraCap=$("#barracap");if(barraCap)barraCap.addEventListener("click",function(){capClicar()});   /* RAC Mobile · Lote 3: o + da barra do dono (no celular o + flutuante sai) */
  $("#closeside").addEventListener("click",function(){setSide(false)});
  $("#scrimbg").addEventListener("click",function(){setSide(false)});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&app.classList.contains("open"))setSide(false)});
  /* no celular: arrastar o dedo para a direita abre o menu e para a esquerda fecha; o menu acompanha o dedo.
     Não vale em cima do que já rola para o lado (tabelas, mapas, gráficos, botões em faixa) nem em campos de texto. */
  (function(){
    var side=$("#side"),x0=0,y0=0,t0=0,arr=false,eixo=null,aberto=false,larg=0;
    function celular(){return innerWidth<=860}
    function rolaParaLado(el){for(;el&&el!==document.body;el=el.parentElement){
      if(el.matches&&el.matches("input,textarea,select,.tmapa,.leaflet-container,.gm-style,.tgraf,.vbars,[data-noswipe]"))return true;
      var cs=getComputedStyle(el);if(/(auto|scroll)/.test(cs.overflowX)&&el.scrollWidth>el.clientWidth+2)return true}return false}
    document.addEventListener("touchstart",function(e){
      if(!celular()||e.touches.length!==1)return;aberto=app.classList.contains("open");
      if(!aberto&&rolaParaLado(e.target))return;
      var t=e.touches[0];x0=t.clientX;y0=t.clientY;t0=Date.now();arr=true;eixo=null;larg=side.getBoundingClientRect().width||300},{passive:true});
    document.addEventListener("touchmove",function(e){
      if(!arr)return;var t=e.touches[0],dx=t.clientX-x0,dy=t.clientY-y0;
      if(!eixo){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;eixo=Math.abs(dx)>Math.abs(dy)*1.3?"x":"y";if(eixo==="y"){arr=false;return}
        if((!aberto&&dx<0)||(aberto&&dx>0)){arr=false;return}side.style.transition="none"}
      var desl=aberto?Math.min(0,dx):Math.min(0,dx-larg-16);side.style.transform="translateX("+desl+"px)"},{passive:true});
    document.addEventListener("touchend",function(e){
      if(!arr)return;arr=false;if(eixo!=="x")return;
      var dx=(e.changedTouches[0].clientX-x0),rapido=Math.abs(dx)/(Date.now()-t0)>0.4;
      side.style.transition="";side.style.transform="";
      if(!aberto)setSide(dx>larg*0.35||(rapido&&dx>40));else setSide(!(-dx>larg*0.3||(rapido&&dx<-40)))});
    /* depois de rolar a página, um botão de menu fica sempre à mão no canto */
    var flut=h("button",{type:"button",class:"menuflut","aria-label":"Abrir menu",hidden:""});flut.innerHTML=$("#openside").innerHTML;
    flut.onclick=function(){setSide(true)};document.body.appendChild(flut);
    addEventListener("scroll",function(){flut.hidden=!(celular()&&scrollY>220)},{passive:true});
  })();

  /* Foto de fundo (Wikimedia Commons, licença livre); a escolha fica salva neste navegador */
  var BGS=[
    {k:"dodger",n:"Dodger Stadium",u:"https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Dodger_Stadium_and_DTLA.jpg/1920px-Dodger_Stadium_and_DTLA.jpg",by:"Cody Williams",lic:"CC BY-SA 4.0",src:"https://commons.wikimedia.org/wiki/File:Dodger_Stadium_and_DTLA.jpg"},
    {k:"yosemite",n:"Yosemite",u:"https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Tunnel_View%2C_Yosemite_Valley%2C_Yosemite_NP_-_Diliff.jpg/1920px-Tunnel_View%2C_Yosemite_Valley%2C_Yosemite_NP_-_Diliff.jpg",by:"Diliff",lic:"CC BY-SA 3.0",src:"https://commons.wikimedia.org/wiki/File:Tunnel_View,_Yosemite_Valley,_Yosemite_NP_-_Diliff.jpg"}];
  function setBg(k){
    var b=BGS.filter(function(x){return x.k===k})[0]||BGS[0];
    fundoDaPagina=null;var bgi=$("#bgimg");bgi.style.removeProperty("--bgpos");bgi.classList.remove("mosaico");bgi.innerHTML="";
    $("#bgimg").style.setProperty("--bgurl",'url("'+b.u+'")');
    document.querySelectorAll("#bgpick button").forEach(function(x){x.setAttribute("aria-pressed",x.dataset.k===b.k?"true":"false")});
    var cr=$("#credit");cr.innerHTML="";
    cr.appendChild(document.createTextNode("Foto: "+b.n+", de "+b.by+" ("));
    cr.appendChild(h("a",{href:b.src,target:"_blank",rel:"noopener",text:b.lic}));
    cr.appendChild(document.createTextNode(")"));
    try{localStorage.setItem("rac-fundo",b.k)}catch(e){}}
  BGS.forEach(function(b){
    var bt=h("button",{type:"button",title:b.n,"aria-label":"Fundo: "+b.n,style:'background-image:url("'+b.u+'")'});bt.dataset.k=b.k;
    bt.onclick=function(){setBg(b.k)};$("#bgpick").appendChild(bt)});
  function fundoSalvo(){try{return localStorage.getItem("rac-fundo")}catch(e){return null}}
  setBg(fundoSalvo());
  /* Páginas com foto própria (Eddie, Olivia) usam a foto dela de fundo; ao sair, volta o fundo escolhido */
  var fundoDaPagina=null;
  /* largo: foto deitada (carro, moto), em quadros mais largos que altos */
  function fundoPagina(url,nome,largo){
    if(!url){if(fundoDaPagina)setBg(fundoSalvo());return}
    if(fundoDaPagina===url)return;
    /* a foto em vários quadros (mosaico), alternando o lado, em vez de uma foto só esticada */
    fundoDaPagina=url;var bg=$("#bgimg");bg.style.setProperty("--bgurl","none");bg.classList.add("mosaico");bg.innerHTML="";
    var n=Math.ceil(Math.max(screen.width,innerWidth,1600)/180)*Math.ceil(Math.max(screen.height,innerHeight,1000)/250),g=h("div",{class:"mos"+(largo?" largo":"")});
    for(var i=0;i<n;i++)g.appendChild(h("img",{src:url,alt:"",class:i%2?"esp":null,decoding:"async"}));
    bg.appendChild(g);
    var cr=$("#credit");cr.innerHTML="";cr.appendChild(document.createTextNode("Foto: "+nome))}
  /* Seletor de tema: Claro (padrão), Escuro ou Auto (segue o sistema) */
  function setTheme(t){
    if(t==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t);
    document.querySelectorAll("#themepick button").forEach(function(b){b.setAttribute("aria-pressed",b.dataset.t===t?"true":"false")});
    try{localStorage.setItem("rac-tema",t)}catch(e){}hdTemaAtualiza()}
  document.querySelectorAll("#themepick button").forEach(function(b){b.onclick=function(){setTheme(b.dataset.t)}});
  setTheme((function(){try{return localStorage.getItem("rac-tema")||"light"}catch(e){return "light"}})());
  /* Metis 3.6.0 · cabeçalho do dono: a busca e o botão ☰ da barra lateral vão para o cabeçalho (os mesmos nós, com os mesmos eventos) e voltam se quem entra for a casa;
     o botão de tema só alterna claro/escuro pelo MESMO setTheme (a escolha Auto continua no seletor da barra); o ☰ recolhe a barra no computador (lembra a escolha). */
  var SVG_SOL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
      SVG_LUA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';
  function temaEscuro(){var t=document.documentElement.getAttribute("data-theme");return t==="dark"||(t!=="light"&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)}
  function hdTemaAtualiza(){var b=$("#hdtema");if(b&&SVG_SOL)b.innerHTML=temaEscuro()?SVG_SOL:SVG_LUA}
  function ladoMini(sim){document.documentElement.classList.toggle("lado-mini",!!sim);var b=$("#openside");if(b)b.setAttribute("aria-expanded",sim?"false":"true");try{localStorage.setItem("rac-lado-mini",sim?"1":"0")}catch(e){}}
  function shellMetis(dono){
    var sd=$("#side"),lugar=$("#busca-lugar"),busca=sd&&sd.querySelector(".search"),res=$("#results"),hb=$("#hdbusca"),hm=$("#hd-menu"),ob=$("#openside"),pt=$(".ptitle");
    if(!sd||!lugar||!busca||!res||!hb||!hm||!ob||!pt)return;
    if(dono){hb.appendChild(busca);hb.appendChild(res);hm.appendChild(ob);var lp=$("#buscabtn");if(lp)hb.appendChild(lp)}   /* no celular a lupa do topo é a que abre a paleta (e por ela o Pergunte ao RAC); no computador, o campo */
    else{lugar.parentNode.insertBefore(busca,lugar.nextSibling);busca.parentNode.insertBefore(res,busca.nextSibling);pt.insertBefore(ob,pt.firstChild)}
    var mini=false;try{mini=localStorage.getItem("rac-lado-mini")==="1"}catch(e){}
    document.documentElement.classList.toggle("lado-mini",!!dono&&mini);hdTemaAtualiza()}
  var hdt=$("#hdtema");if(hdt)hdt.addEventListener("click",function(){setTheme(temaEscuro()?"light":"dark")});

  /* ===== Perfis no X, por categoria =====
     Ler posts pela API do X é pago, então o site leva direto ao X: a busca "Mais recentes" com since_time
     mostra só as últimas 36h, do mais novo para o mais antigo, já logado na conta do Rayner. */
  var XCATS=[
    /* Amigos: só aparece depois da senha da área restrita, e os perfis ficam só no navegador do dono (nunca no código) */
    {k:"amigos",n:"Amigos",c:"#E2700F",h:[],priv:true},
    {k:"jornalistas",n:"Jornalistas",c:"#1D6FE0",h:["SamPancher","reporterenato","GugaNoblat","demori","reinaldoazevedo","demetriovec","RenanPeixoto_"]},
    {k:"dodgers",n:"Dodgers",c:"#005A9C",h:["dodgernate","LADodgersMuse","SleeperDodgers","ShotimeLAD","DoyersDave","ChadMoriyama","DodgersNation","Dodgers"]},
    {k:"oficiais",n:"Oficiais",c:"#0E7C86",h:["TSEjusbr"]},
    {k:"beisebol",n:"Esporte",c:"#0B9A4B",h:["KutterIsKing","DMAC_LA"]},
    {k:"politicos",n:"Políticos",c:"#7A3FE0",h:["AndreJanonesMG","jonesmanoel_PE","ErikakHilton"]},
    /* começa vazia: os perfis entram pelo "Editar pessoas" da categoria */
    {k:"bons",n:"Bons Perfis",c:"#C2410C",h:[]}];
  /* As listas acima são o ponto de partida; o que você editar fica na sua conta (PESSOAL["x-perfis"]) e vale no lugar delas.
     Os links das Listas do X de cada categoria ficam em PESSOAL["x-listas"] {categoria: "https://x.com/i/lists/…"} */
  XCATS.forEach(function(c){c.padrao=c.h.slice()});
  var XLISTS={};
  var AMIGOSLS="rac-x-amigos";
  function lerAmigos(){return PESSOAL["x-amigos"]||[]}
  /* Categorias que quem está vendo pode ver */
  function xCats(){var own=isOwner(),ed=PESSOAL["x-perfis"]||{};XLISTS=PESSOAL["x-listas"]||{};
    return XCATS.filter(function(c){if(c.priv){c.h=own?lerAmigos():[];return own}c.h=Array.isArray(ed[c.k])?ed[c.k]:c.padrao;return true})}
  /* "@fulano, https://x.com/ciclano" → ["fulano","ciclano"] */
  function xHandles(t){return String(t||"").split(/[\s,;]+/).map(function(x){return x.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i,"").replace(/[/?#].*$/,"").replace(/^@/,"").replace(/[^A-Za-z0-9_]/g,"")}).filter(function(x){return x&&x.length<=15})}
  function x36(handles){
    var since=Math.floor(Date.now()/1000)-36*3600;
    return "https://x.com/search?q="+encodeURIComponent("("+handles.map(function(x){return "from:"+x}).join(" OR ")+") since_time:"+since)+"&src=typed_query&f=live"}
  /* Link que recalcula as 36h na hora do clique, mesmo com a página aberta há horas */
  function x36link(handles,text,cls){
    var a=h("a",{class:cls,href:x36(handles),target:"_blank",rel:"noopener",text:text});
    function upd(){a.href=x36(handles)}
    a.addEventListener("mousedown",upd);a.addEventListener("click",upd);
    return a}
  function avatar(handle,cls){
    var i=h("img",{class:cls,src:"https://unavatar.io/x/"+handle,alt:"",loading:"lazy"});
    i.onerror=function(){i.replaceWith(h("span",{class:cls+" avfb",text:handle.charAt(0).toUpperCase()}))};
    return i}
  function catIco(c){return h("span",{class:"ico",style:"--ic:"+c.c},h("b",{text:c.n.charAt(0)}))}
  function xCatHead(c,compact){
    var p=h("div",{class:"panel xhead"});
    p.appendChild(h("div",{class:"avs"},c.h.slice(0,7).map(function(x){return avatar(x,"av")})));
    p.appendChild(h("div",{class:"xht"},h("h2",{text:compact?c.n+" no X":c.n}),
      h("p",{class:"sub",text:c.h.length+(c.h.length===1?" perfil":" perfis")+" · "+c.h.map(function(x){return "@"+x}).join(", ")})));
    var acts=h("div",{class:"xacts"});
    /* sem perfis cadastrados a busca do X viria com posts de qualquer pessoa: leva para o cadastro */
    if(!c.h.length){
      p.querySelector(".sub").textContent="Nenhum perfil cadastrado ainda.";
      if(compact)acts.appendChild(h("a",{class:"pri",href:"#x/"+c.k,text:"Cadastrar os perfis"}));
      p.appendChild(acts);return p}
    acts.appendChild(x36link(c.h,"Posts das últimas 36h","pri"));
    if(XLISTS[c.k])acts.appendChild(ext(XLISTS[c.k],"Abrir a lista no X",""));
    else if(!compact)acts.appendChild(ext("https://x.com/i/lists/create","Criar a lista no X",""));
    if(compact)acts.appendChild(h("a",{href:"#x/"+c.k,text:"Ver os perfis"}));
    p.appendChild(acts);
    return p}
  function renderX(cat){
    var root=$("#x-view");root.innerHTML="";
    if(!cat){
      xCats().forEach(function(c){root.appendChild(xCatHead(c,true))});
      return}
    var c=xCats().filter(function(x){return x.k===cat})[0];
    root.appendChild(xCatHead(c,false));
    if(isOwner())root.appendChild(editarPerfis(c));
    root.appendChild(h("div",{class:"xgrid"},c.h.map(function(x){
      return h("div",{class:"panel xp"},avatar(x,"av big"),h("b",{text:"@"+x}),
        h("div",{class:"xacts"},x36link([x],"Últimas 36h","pri"),ext("https://x.com/"+x,"Perfil",""),ext("https://x.com/intent/post?text="+encodeURIComponent("@"+x+" "),"Mencionar","")))})));
  }
  /* Editor de qualquer categoria: tirar (×), adicionar um ou vários perfis, o link da Lista do X e voltar ao padrão.
     Fica na sua conta (Amigos em "x-amigos", as outras em "x-perfis"), nunca no código do site. */
  function editarPerfis(c){
    var p=panel("Editar "+c.n,c.priv?"Só você vê esta categoria. Os perfis ficam na sua conta, nunca no código do site.":"Tire quem não quer mais acompanhar e adicione novos perfis. Fica salvo na sua conta.");
    var msg=h("p",{class:"sub amsg",role:"status"});
    function gravar(l,txt){l=l.filter(function(x,i){return l.map(function(y){return y.toLowerCase()}).indexOf(x.toLowerCase())===i});
      var fim=function(erro){montarSideX();renderX(c.k);var m=$("#x-view .amsg");if(m){m.textContent=erro||txt;m.classList.toggle("erro",!!erro)}};
      if(c.priv)pessoalGravar("x-amigos",l,fim);else{var o=Object.assign({},PESSOAL["x-perfis"]||{});o[c.k]=l;pessoalGravar("x-perfis",o,fim)}}
    var chips=h("div",{class:"xchips"});
    c.h.forEach(function(x){var rm=h("button",{type:"button","aria-label":"Tirar @"+x,title:"Tirar @"+x,text:"×"});
      rm.onclick=function(){gravar(c.h.filter(function(y){return y!==x}),"@"+x+" saiu de "+c.n+".")};chips.appendChild(h("span",{class:"xchip"},"@"+x,rm))});
    if(!c.h.length)chips.appendChild(h("span",{class:"sub",text:"Nenhum perfil nesta categoria."}));
    p.appendChild(chips);
    var inp=h("input",{type:"text",placeholder:"@perfil ou link do perfil (pode colar vários)",autocomplete:"off","aria-label":"Perfis para adicionar"}),add=h("button",{type:"button",text:"Adicionar"});
    function adicionar(){var n=xHandles(inp.value).filter(function(x){return c.h.map(function(y){return y.toLowerCase()}).indexOf(x.toLowerCase())<0});
      if(!n.length){msg.textContent=inp.value.trim()?"Esses perfis já estão na lista (ou o nome não é válido).":"Digite um @perfil.";inp.focus();return}
      gravar(c.h.concat(n),n.map(function(x){return "@"+x}).join(", ")+(n.length===1?" entrou em ":" entraram em ")+c.n+".")}
    add.onclick=adicionar;inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();adicionar()}});
    p.appendChild(h("div",{class:"listaadd"},inp,add));
    /* link da Lista do X desta categoria */
    var lk=h("input",{type:"url",value:XLISTS[c.k]||"",placeholder:"https://x.com/i/lists/… (opcional)","aria-label":"Link da lista no X"}),slk=h("button",{type:"button",class:"ghostbtn",text:"Salvar link da lista"});
    slk.onclick=function(){var v=lk.value.trim();if(v&&!/^https:\/\/(x|twitter)\.com\/i\/lists\/\d+/.test(v)){msg.textContent="O link precisa ser de uma lista do X (https://x.com/i/lists/…).";return}
      var o=Object.assign({},PESSOAL["x-listas"]||{});if(v)o[c.k]=v;else delete o[c.k];pessoalGravar("x-listas",o,function(erro){renderX(c.k);var m=$("#x-view .amsg");if(m)m.textContent=erro||(v?"Link da lista salvo.":"Link da lista removido.")})};
    p.appendChild(h("details",{class:"famvals"},h("summary",{text:"Lista do X desta categoria"}),h("div",{class:"listaadd"},lk,slk),h("p",{class:"sub",text:"Com o link, aparece o botão \"Abrir a lista no X\". Sem ele, \"Posts das últimas 36h\" já mostra tudo de quem está aqui."})));
    if(!c.priv&&(PESSOAL["x-perfis"]||{})[c.k]){var pad=h("button",{type:"button",class:"ghostbtn",text:"Voltar à lista padrão"});
      pad.onclick=function(){if(!confirm("Voltar "+c.n+" para a lista padrão do site?"))return;var o=Object.assign({},PESSOAL["x-perfis"]||{});delete o[c.k];pessoalGravar("x-perfis",o,function(){montarSideX();renderX(c.k)})};
      p.appendChild(h("div",{class:"vfil"},pad))}
    p.appendChild(msg);
    return p}
  /* Categorias do X na barra lateral; refeito quando a senha é digitada ou o acesso é travado */
  function montarSideX(){
    var g=$("#grp-x"),total=0;
    g.querySelectorAll('a.it[data-k^="x/"]').forEach(function(a){a.remove()});
    xCats().forEach(function(c){total+=c.h.length;
      g.appendChild(h("a",{class:"it",href:"#x/"+c.k,"data-k":"x/"+c.k},catIco(c),h("span",{class:"t",text:c.n}),h("span",{class:"cnt",text:String(c.h.length)})))});
    $("#cnt-x").textContent=total}
  var cntVagasInicio=$("#cnt-vagas");if(cntVagasInicio)cntVagasInicio.textContent="";
  $("#cnt-breve").textContent=document.querySelectorAll("#em-breve .panel").length;

  /* Busca na barra lateral: seções, times, categorias e perfis do X */
  function norm(t){return t.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()}
  var DEST=[];
  document.querySelectorAll(".side a.it[data-k]").forEach(function(a){DEST.push({t:a.querySelector(".t").textContent,href:a.getAttribute("href"),ico:a.querySelector(".ico"),el:a})});
  XCATS.forEach(function(c){if(!c.priv)c.h.forEach(function(x){DEST.push({t:"@"+x+" · "+c.n,href:"https://x.com/"+x,ext:true,av:x})})});
  var teamsAdded=false;
  /* os times da MLB vêm de js/esportes.js, carregado sob demanda: carrega antes de usar (P-19). A casa não tem Esportes: para ela nada muda */
  $("#buscalateral").addEventListener("focus",function(){
    if(teamsAdded||!isOwner())return;teamsAdded=true;
    precisa(["esportes"]).then(function(){return getTeams()}).then(function(ts){ts.forEach(function(t){DEST.push({t:t.name,href:"#esportes/beisebol/time-"+t.id,logo:logoUrl(t.id)})})}).catch(function(){teamsAdded=false})});
  var buscaVez=0;
  function searchDraw(){
    var bruto=$("#buscalateral").value.trim(),q=norm(bruto),box=$("#results");box.innerHTML="";var vez=++buscaVez;
    if(!q)return;
    /* além das seções, procura no conteúdo (registros, treinos, MBA, vagas, notícias, produtos, datas) */
    if(q.length>=2&&SB&&isOwner())setTimeout(function(){if(vez!==buscaVez)return;
      /* Lote 3: o dono busca pelos provedores dos módulos (js/busca.js); no máximo 3 resultados por origem aqui, o resto na página #busca */
      precisa(["busca"]).then(function(){return buscaRapida(bruto)}).then(function(r){if(vez!==buscaVez)return;var l=r.itens,fecha=function(){$("#buscalateral").value="";box.innerHTML="";if(typeof setSide==="function")setSide(false)};
        if(l.length){var nada=box.querySelector(".semres");if(nada)nada.remove();box.appendChild(h("p",{class:"sub",style:"padding:6px 8px 2px;margin:0",text:"No conteúdo"}));
          box.appendChild(h("div",{class:"buscares bg-rapida"},l.slice(0,6).map(function(x){return busgLinha(x,fecha,{aoAbrir:fecha})})))}
        var todos=h("a",{class:"it",href:"#busca/"+encodeURIComponent(bruto)},h("span",{class:"t",text:l.length?"Ver todos os resultados":"Buscar “"+bruto+"” em tudo"}));
        todos.addEventListener("click",function(){$("#buscalateral").value="";box.innerHTML="";if(typeof setSide==="function")setSide(false)});box.appendChild(todos)})},250);
    else if(q.length>=2&&SB)setTimeout(function(){if(vez!==buscaVez)return;precisa(["sistema"]).then(function(){return buscar(bruto)}).then(function(l){if(vez!==buscaVez)return;
      var fecha=function(){$("#buscalateral").value="";box.innerHTML="";if(typeof setSide==="function")setSide(false)};
      if(l.length){var nada=box.querySelector(".semres");if(nada)nada.remove();box.appendChild(h("p",{class:"sub",style:"padding:6px 8px 2px;margin:0",text:"No conteúdo"}));
        var ul=h("ul",{class:"wl buscares"},l.slice(0,6).map(function(x){return linhaResultado(x,fecha)}));box.appendChild(ul)}
      var todos=h("a",{class:"it",href:"#busca/"+encodeURIComponent(bruto)},h("span",{class:"t",text:l.length?"Ver todos os "+l.length+" resultados":"Buscar “"+bruto+"” em tudo"}));
      todos.addEventListener("click",function(){$("#buscalateral").value="";box.innerHTML="";if(typeof setSide==="function")setSide(false)});box.appendChild(todos)})},250);
    var hits=DEST.filter(function(d){return !(d.el&&d.el.hidden)&&norm(d.t).indexOf(q)>=0}).slice(0,8);
    if(!hits.length){box.appendChild(h("p",{class:"sub semres",style:"padding:4px 8px;margin:0",text:"Nenhuma seção com esse nome."}));return}
    hits.forEach(function(d){
      var icon=d.ico?d.ico.cloneNode(true):d.logo?img(d.logo,"ico"):d.av?avatar(d.av,"ico"):null;
      var a=h("a",{class:"it",href:d.href,role:"listitem",target:d.ext?"_blank":null,rel:d.ext?"noopener":null},icon,h("span",{class:"t",text:d.t}));
      a.addEventListener("click",function(){$("#buscalateral").value="";box.innerHTML=""});
      box.appendChild(a)})}
  $("#buscalateral").addEventListener("input",searchDraw);
  /* Paleta de comandos (Lote 6 da auditoria, js/comandos.js, sob demanda): ⌘K ou Ctrl+K, e "/" fora de campo de texto; no celular, a lupa do topo abre a paleta em vez de ir à #busca */
  function cmdChamar(e){if(!PAPEL)return;if(e&&e.preventDefault)e.preventDefault();precisa(["comandos"]).then(function(){cmdAbrir()},function(err){logErro("comandos",err);if(isOwner())location.hash="#busca"})}
  document.addEventListener("keydown",function(e){if(!PAPEL||e.defaultPrevented||e.altKey)return;var k=String(e.key||"").toLowerCase(),a=e.target,
      campo=a&&(/^(input|textarea|select)$/i.test(a.tagName||"")||a.isContentEditable);
    if((e.metaKey||e.ctrlKey)&&k==="k"){cmdChamar(e);return}
    if(k==="/"&&!campo&&!e.metaKey&&!e.ctrlKey&&!document.documentElement.classList.contains("cmd-aberta"))cmdChamar(e)});
  $("#buscabtn").addEventListener("click",function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;cmdChamar(e)});
  $("#buscalateral").addEventListener("keydown",function(e){if(e.key==="Enter"){var f=$("#results a");if(f)f.click()}});

  /* Tempo em Sorocaba (Open-Meteo, sem chave) */
  var WX={sun:'<svg viewBox="0 0 24 24" fill="none" stroke="#F2A900" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="#FFC83D"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    part:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="4" fill="#FFC83D"/><path d="M8 19h9a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.5A3.3 3.3 0 0 0 8 19z" fill="#AEB9C4"/></svg>',
    cloud:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 19h10a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 2A3.5 3.5 0 0 0 7 19z" fill="#AEB9C4"/></svg>',
    rain:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15h10a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 2A3.5 3.5 0 0 0 7 15z" fill="#AEB9C4"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3" stroke="#3A8DFF" stroke-width="2" stroke-linecap="round"/></svg>',
    storm:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14h10a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 2A3.5 3.5 0 0 0 7 14z" fill="#97A3AF"/><path d="M12 14l-2 4h3l-2 4" stroke="#F2A900" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
  function wxKind(c){return c===0?"sun":c<=2?"part":c<=48?"cloud":c>=95?"storm":"rain"}
  var WXTXT={sun:"céu limpo",part:"parcialmente nublado",cloud:"nublado",rain:"chuva",storm:"tempestade"};
  getJson("https://api.open-meteo.com/v1/forecast?latitude=-23.50&longitude=-47.46&daily=weather_code,temperature_2m_max,temperature_2m_min&current=temperature_2m&timezone=America%2FSao_Paulo&forecast_days=1").then(function(d){
    var k=wxKind(d.daily.weather_code[0]),box=$("#tempo");box.innerHTML="";
    var ic=h("span");ic.innerHTML=WX[k];box.appendChild(ic.firstChild);
    box.appendChild(h("span",null,h("b",{text:Math.round(d.daily.temperature_2m_max[0])+"°"})," / "+Math.round(d.daily.temperature_2m_min[0])+"° · "+WXTXT[k]+" em Sorocaba · agora "+Math.round(d.current.temperature_2m)+"°"))
  }).catch(function(){var box=$("#tempo");box.innerHTML="";box.appendChild(h("span",{text:"Não consegui carregar o tempo em Sorocaba agora."}))});

  /* ===== Utilidades comuns ===== */
  var TZ="America/Sao_Paulo";
  var memo={};
  function once(k,fn){if(!memo[k])memo[k]=fn().catch(function(e){delete memo[k];throw e});return memo[k]}
  function getJson(u){if(typeof ATU!=="undefined"&&ATU.fresco)u=NUCLEO.atuUrlFresca(u);return fetch(u).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json()})}
  function pad(n){return n<10?"0"+n:""+n}
  function ymd(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
  function addDays(d,n){var x=new Date(d.getTime());x.setDate(x.getDate()+n);return x}
  function dash(x){return (x===undefined||x===null||x==="")?"–":x}
  function cap(t){return t.charAt(0).toUpperCase()+t.slice(1)}
  function hm(d){return d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",timeZone:TZ}).replace(":","h")}
  function dayTitle(d){return cap(d.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",timeZone:TZ}))}
  function dayShort(d){return cap(d.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",timeZone:TZ}).replace(".",""))}
  function dateEn(d){return d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric",timeZone:"America/New_York"})}
  function fmtDur(x){
    if(typeof x==="number"){return Math.floor(x/60)+":"+pad(x%60)}
    if(typeof x==="string")return x.replace(/^00:/,"").replace(/^0(\d:)/,"$1");
    return ""}

  function h(tag,attrs){
    var e=document.createElement(tag);
    if(attrs)Object.keys(attrs).forEach(function(k){
      var v=attrs[k];
      if(v===undefined||v===null||v===false)return;
      if(k==="class")e.className=v;else if(k==="text")e.textContent=v;else e.setAttribute(k,v)});
    function add(c){
      if(c===null||c===undefined||c===false)return;
      if(Array.isArray(c)){c.forEach(add);return}
      e.appendChild((typeof c==="string"||typeof c==="number")?document.createTextNode(String(c)):c)}
    for(var i=2;i<arguments.length;i++)add(arguments[i]);
    return e}
  function svg(markup){var s=h("span");s.innerHTML=markup;return s.firstChild}
  function ext(href,text,cls){return h("a",{class:cls||"link",href:urlAbs(href),target:"_blank",rel:"noopener",text:text})}
  function img(src,cls){
    var i=h("img",{class:cls,src:src,alt:"",loading:"lazy"});
    i.onerror=function(){i.style.visibility="hidden"};return i}
  /* o cartão do Design System pelo título (a função é chamada no toque: o cartão pode ser desenhado depois do quadro) */
  function rkCardTit(t){var l=document.querySelectorAll(".rac-card .rac-card-cab .rac-t-cartao");
    for(var i=0;i<l.length;i++)if(l[i].textContent===t)return l[i].closest(".rac-card");return null}
  /* leva ao resultado na mesma tela: alvo = elemento, seletor CSS, função que devolve o elemento, ou lista deles (vale o primeiro que existir).
     Rola suave até ele e o destaca por um instante; devolve false se nada foi achado */
  function rkIrPara(alvo){var l=Object.prototype.toString.call(alvo)==="[object Array]"?alvo:[alvo],el=null;
    for(var i=0;i<l.length&&!el;i++){var a=l[i];el=typeof a==="function"?a():typeof a==="string"?document.querySelector(a):a;if(el&&!el.isConnected)el=null}
    if(!el)return false;
    var d=el.closest&&el.closest("details");if(d&&!d.open)d.open=true;
    var red=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.classList.remove("rac-alvo-brilho");void el.offsetWidth;el.classList.add("rac-alvo-brilho");   /* antes de rolar: a classe traz a margem do cabeçalho fixo */
    el.scrollIntoView({behavior:red?"auto":"smooth",block:"start"});
    setTimeout(function(){el.classList.remove("rac-alvo-brilho")},2200);return true}
  /* um quadro de qualquer tela pelo título: cartão do Design System, painel antigo, seção do Resumo ou subtítulo (exato; senão, o que começa assim) */
  function racQuadroTit(t){var l=document.querySelectorAll(".rac-card-cab .rac-t-cartao,.panel>h2,.rssec>h3,h3.mbag,h3.dayh,.rtbloco>h3"),c=null,i;
    l=[].filter.call(l,function(x){return x.offsetParent!==null});   /* só o que está na tela (as seções escondidas têm títulos iguais) */
    for(i=0;i<l.length&&!c;i++)if(l[i].textContent===t)c=l[i];
    for(i=0;i<l.length&&!c;i++)if(l[i].textContent.indexOf(t)===0)c=l[i];
    if(!c)return null;return /\b(mbag|dayh)\b/.test(c.className)?c:c.closest(".rac-card,.panel,.rssec,.rtbloco")||c}   /* subtítulo: ele mesmo; título: o quadro todo */
  /* número das telas antigas (.kgasto) que leva ao resultado (pedido do dono, 22/12/2026). ir = rota (#…), seletor (. ou [), título de quadro,
     elemento, função ou lista (vale o primeiro que existir). Devolve o próprio elemento, para usar na montagem */
  /* o gráfico dos números: o primeiro depois da linha de números (um painel pode ter vários); senão, o do quadro, ou o quadro */
  var K_GRAF=".rac-grafico,.vbars,.hbars,.rac-medidor,svg,table";
  function kGrafico(el){var x=el.parentNode&&el.parentNode.nextElementSibling;
    for(;x;x=x.nextElementSibling){if(x.matches(K_GRAF))return x;var y=x.querySelector(K_GRAF);if(y)return y}
    var q=el.closest(".rac-card,.panel,.rssec,.rtbloco");return q&&q.querySelector(K_GRAF)||q}
  /* o mesmo destino para todos os números de uma lista do rsKpis que ainda não têm um */
  function kTodos(L,ir){return (L||[]).map(function(x){return x&&x.length<3?x.concat([ir]):x})}
  function kAlvo(ir){if(Object.prototype.toString.call(ir)==="[object Array]")return ir.map(kAlvo);
    return typeof ir==="string"&&!/^[.\[]/.test(ir)?function(){return racQuadroTit(ir)}:ir}
  function kLigar(el,ir){if(!el||!ir)return el;var rota=typeof ir==="string"&&ir.charAt(0)==="#",kl=el.querySelector(".kl"),kv=el.querySelector(".kv");
    if(ir==="grafico")ir=function(){return kGrafico(el)};
    var vai=rota?function(){location.hash=ir}:function(){rkIrPara(kAlvo(ir))};
    el.classList.add("klink");el.setAttribute("role",rota?"link":"button");el.setAttribute("tabindex","0");
    el.setAttribute("aria-label",(kl?kl.textContent:"")+(kv?": "+kv.textContent:"")+". Ver o detalhe");
    el.addEventListener("click",function(e){var x=e.target&&e.target.closest&&e.target.closest("a,button,input,select,textarea");if(x&&x!==el)return;vai()});
    el.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();vai()}});return el}
  /* explicação longa de uma tela: uma frase fica à vista e o resto abre em "Como funciona" (validação de design, 30/12/2026) */
  function comoFunciona(t){return h("details",{class:"rac-como"},h("summary",{text:"Como funciona"}),h("p",{class:"rac-t-sec",text:t}))}
  function panel(title,sub,como){
    var p=h("div",{class:"panel"});
    if(title)p.appendChild(h("h2",{text:title}));
    if(sub)p.appendChild(h("p",{class:"sub",style:"margin:-6px 0 10px",text:sub}));
    if(como)p.appendChild(comoFunciona(como));
    return p}
  /* estados das telas antigas no desenho do Design System (Lote 10, 21/12/2026): as mesmas classes do rkEstado, sem depender do kit (o app.js carrega antes) */
  function loading(){return h("div",{class:"rac-estado empty",role:"status","aria-busy":"true"},h("div",{class:"rac-esqueleto","aria-hidden":"true"},h("i"),h("i"),h("i")),h("span",{class:"rac-t-sec",text:"Carregando…"}))}
  function failed(retry,err){
    var b=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Tentar de novo"});b.onclick=retry;
    return h("div",{class:"rac-estado rac-estado--erro empty",role:"alert"},h("span",{class:"rac-t-texto",text:"✗ Não consegui carregar agora."}),b,err?h("div",{class:"diag rac-t-legenda",text:NUCLEO.erroHumano(err)}):null)}
  /* Bloco com título de editoria (verde, caixa alta) que carrega sozinho */
  function section(title,sub,fn){
    var s=h("div",{class:"blk"},h("h2",{class:"sec"},title,sub?h("small",{text:sub}):null)),body=h("div",null,loading());s.appendChild(body);
    function load(){body.innerHTML="";body.appendChild(loading());
      Promise.resolve().then(function(){return fn(body)}).catch(function(e){body.innerHTML="";body.appendChild(failed(load,e))})}
    load();return s}
  function lazyPanel(title,sub,fn){
    var p=panel(title,sub),body=h("div",null,loading());p.appendChild(body);
    function load(){body.innerHTML="";body.appendChild(loading());
      Promise.resolve().then(function(){return fn(body)}).catch(function(e){body.innerHTML="";body.appendChild(failed(load,e))})}
    load();return p}
  function table(cols,rows,nf,cls){nf=nf===undefined?2:nf;
    var thead=h("tr",null,cols.map(function(c,i){return h("th",{class:i>=nf?"num":"",text:c})}));
    var tbody=rows.map(function(r){return h("tr",null,r.map(function(c,i){return h("td",{class:i>=nf?"num":""},c)}))});
    return h("div",{class:"tblwrap"},h("table",{class:"tbl"+(cls?" "+cls:"")},h("thead",null,thead),h("tbody",null,tbody)))}

  var US={AL:"Alabama",AK:"Alasca",AZ:"Arizona",AR:"Arkansas",CA:"Califórnia",CO:"Colorado",CT:"Connecticut",DE:"Delaware",DC:"Distrito de Colúmbia",FL:"Flórida",GA:"Geórgia",HI:"Havaí",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"Nova Jersey",NM:"Novo México",NY:"Nova York",NC:"Carolina do Norte",ND:"Dakota do Norte",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pensilvânia",RI:"Rhode Island",SC:"Carolina do Sul",SD:"Dakota do Sul",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virgínia",WA:"Washington",WV:"Virgínia Ocidental",WI:"Wisconsin",WY:"Wyoming",ON:"Ontário",QC:"Quebec",BC:"Colúmbia Britânica"};
  var USFULL={California:"Califórnia",Florida:"Flórida",Georgia:"Geórgia",Pennsylvania:"Pensilvânia","New York":"Nova York","New Jersey":"Nova Jersey","North Carolina":"Carolina do Norte","District of Columbia":"Distrito de Colúmbia",Ontario:"Ontário"};
  function stateName(s){return US[s]||USFULL[s]||s||""}
  function venueText(v){if(!v||!v.name)return "";
    var place=[v.city,stateName(v.state)||v.country].filter(Boolean).join(", ");
    return v.name+(place?" · "+place:"")}

  /* ===== Datas, números e banco: usados por todas as seções ===== */
  function hojeISO(){var d=new Date();return d.getFullYear()+"-"+dd(d.getMonth()+1)+"-"+dd(d.getDate())}
  function dataBR(iso){var p=String(iso).split("-");return p[2]+"/"+p[1]+"/"+p[0]}
  /* sbOk (resposta do banco → dados ou erro) e o cliente único do Supabase moram na camada de dados: js/dados.js (Fase 2 · A1) */
  /* Foto grande do celular vira JPEG de até 2000 px (exame continua legível e ocupa bem menos) */
  function encolher(f){
    if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(f.type)||f.size<700e3)return Promise.resolve(f);
    return createImageBitmap(f).then(function(b){
      var k=Math.min(1,2000/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);
      c.getContext("2d").drawImage(b,0,0,c.width,c.height);
      return new Promise(function(res){c.toBlob(function(bl){res(bl&&bl.size<f.size?new File([bl],f.name.replace(/\.\w+$/,"")+".jpg",{type:"image/jpeg"}):f)},"image/jpeg",.85)})
    }).catch(function(){return f})}
  /* ----- leitura dos dados de saúde guardados em registros.dados (005_registros_dados.sql) ----- */
  function fmtN(v){return typeof v==="number"?v.toLocaleString("pt-BR",{maximumFractionDigits:2}):String(v)}
  function maisDias(iso,n){var d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return d.getFullYear()+"-"+dd(d.getMonth()+1)+"-"+dd(d.getDate())}
  function brl(v){return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}
  /* ===== Login do site =====
     O site é pessoal: sem login só aparece a tela de entrar. Usa as mesmas contas do Mercado (Supabase), pelo cliente único de js/dados.js.
     Quem está na tabela "membros" (a esposa) é "casa" e vê só o Mercado; o dono vê tudo. */
  var PAPEL=null,SB=null,EU=null,DONO=null,PESSOAL={},SEM_TABELA=false;
  function isOwner(){return PAPEL==="dono"}
  /* Finanças e compras é igual para o dono e para a casa (Fernanda), desde 16/11/2026 (pedido do dono; docs/seguranca.md, "Casa e Finanças e compras") */
  function isDonoOuCasa(){return PAPEL==="dono"||PAPEL==="casa"}
  /* as únicas chaves de "pessoal" que a casa lê e grava, SEMPRE na linha do dono (política "casa compartilha" da 057): Mercado e Radar */
  var PESSOAL_CASA=["radar-config","radar-pagos","radar-vinculos","mercado-equivalencias","mercado-alertas","mercado-canais","mercado-areas"];
  function pessoalDaCasa(chave){return PESSOAL_CASA.indexOf(chave)>=0}
  function podePessoal(chave){return isOwner()||(PAPEL==="casa"&&pessoalDaCasa(chave))}
  function pessoalDono(){return isOwner()?EU.id:DONO}
  /* o RAC Hoje guarda neste aparelho (js/hoje.js), numa chave por conta ("rac-hoje-ia…:" + id do usuário), as análises, as tentativas, a trava entre abas e as
     chamadas sem resultado. Ao sair da conta, se quem entrou não é o dono, ou quando o RAC Hoje abre com outra conta (manter = id dessa conta): o conteúdo vai embora
     (análises, tentativas e trava) e os registros de chamada sem resultado FICAM, sem o conteúdo do pedido (uma cobrança incerta não pode sumir; sem o conteúdo,
     o reenvio seguro deixa de existir). Chaves de outras contas nunca são lidas pela conta atual. */
  var HOJE_LOCAL_PREFIXO="rac-hoje-ia",HOJE_LOCAL_PEND="rac-hoje-ia-pend",HOJE_LOCAL_TENT="rac-hoje-ia-tent:";
  function hojeLimparLocal(manter){var ks=[];try{ks=Object.keys(localStorage)}catch(e){}
    ks.forEach(function(k){if(k.indexOf(HOJE_LOCAL_PREFIXO)!==0||(manter&&k.slice(-(String(manter).length+1))===":"+manter))return;
      /* ficam só os metadados que impedem cobrança duplicada: o contador de tentativas (hash, sem texto) e, de cada chamada sem resultado, chave, estado, hora,
         código, id e custo do servidor, intenção (hash) e dia. Saem pergunta, rótulo, pedido enviado e retrato dos fatos, e todo o resto (análises, trava). */
      if(k.indexOf(HOJE_LOCAL_TENT)===0)return;
      try{if(k.indexOf(HOJE_LOCAL_PEND)===0){var p=JSON.parse(localStorage.getItem(k)||"{}");
        Object.keys(p).forEach(function(c){var e=p[c];if(!e)return;e.entrada=null;e.snap=null;e.pergunta="";e.rotulo="Chamada anterior (conteúdo removido)";e.semConteudo=true});localStorage.setItem(k,JSON.stringify(p))}else localStorage.removeItem(k)}catch(e){}})}
  /* a conta mudou (entrada na página): trata o aparelho e a memória do RAC Hoje na hora, sem esperar a tela abrir */
  function hojeAoEntrar(uid){hojeLimparLocal(uid);try{if(window.RAChoje)(window.RAChoje.confirmar||window.RAChoje.escopo)()}catch(e){}}
  /* Dados pessoais: um JSON por chave na tabela "pessoal", que só a conta do dono lê e grava */
  /* Cópia de segurança neste aparelho: se a conta falhar ou vier sem o dado, nada se perde.
     Cada chave guarda {v:valor, t:quando mudou, ok:já chegou na conta} */
  function copiaLer(chave){try{return JSON.parse(localStorage.getItem("rac-p-"+chave)||"null")}catch(e){return null}}
  function copiaGravar(chave,valor,ok,base){try{localStorage.setItem("rac-p-"+chave,JSON.stringify({v:valor,t:Date.now(),ok:!!ok,b:base||(typeof SIS!=="undefined"&&SIS.versao[chave])||null}))}catch(e){}}
  function vazio(v){return v==null||(Array.isArray(v)&&!v.length)}
  /* lê a conta e compara com as cópias deste aparelho:
     - alteração daqui que ainda não subiu e a conta não mudou desde então: sobe;
     - a conta mudou depois da base da alteração daqui e os valores são diferentes: vira conflito, e você escolhe na página Sistema. */
  function pessoalCarregar(){
    var q=SB.from("pessoal").select("chave,valor,atualizado");
    if(!isOwner())q=q.eq("user_id",DONO).in("chave",PESSOAL_CASA);   /* a casa lê só as chaves da casa na linha do dono (as 7 da 064; a resumos-casa da 088 saiu na 096: a casa não recebe notificações); o banco também só devolve essas */
    return q.then(function(r){
      if(r.error)throw new Error(r.error.message);
      var locais={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf("rac-p-")===0&&podePessoal(k.slice(6)))locais[k.slice(6)]=copiaLer(k.slice(6))}
      var naConta={};(r.data||[]).forEach(function(x){naConta[x.chave]=x;PESSOAL[x.chave]=x.valor;SIS.versao[x.chave]=x.atualizado});
      Object.keys(naConta).forEach(function(ch){var cp=locais[ch],cc=naConta[ch];
        if(cp&&!cp.ok&&!vazio(cp.v)&&JSON.stringify(cp.v)!==JSON.stringify(cc.valor)){
          var contaMudou=cp.b?Date.parse(cc.atualizado)>Date.parse(cp.b):Date.parse(cc.atualizado)>cp.t;
          if(!contaMudou){PESSOAL[ch]=cp.v;pessoalGravar(ch,cp.v);return}
          SIS.conflitos[ch]={local:cp.v,conta:cc.valor,tLocal:cp.t,tConta:cc.atualizado};return}
        copiaGravar(ch,cc.valor,true,cc.atualizado)});
      /* o que só existe neste aparelho (a conta perdeu ou nunca recebeu) sobe */
      Object.keys(locais).forEach(function(ch){var cp=locais[ch];if(naConta[ch]||!cp||vazio(cp.v))return;PESSOAL[ch]=cp.v;pessoalGravar(ch,cp.v)});
      SIS.ultimaSinc=Date.now();SIS.falhaSinc=null;syncSelo()})}
  /* sem a conta (falha de rede ou tabela), usa o que este aparelho guardou */
  function pessoalDaCopia(){for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf("rac-p-")===0&&podePessoal(k.slice(6))){var cp=copiaLer(k.slice(6));if(cp)PESSOAL[k.slice(6)]=cp.v}}}
  /* GRAV: por chave, a vez da última gravação pedida (n), a que está no ar (voo), a data da última enviada (env) e quem espera o resultado (avisos). Uma gravação só começa quando a
     anterior da mesma chave terminou, e a já substituída desiste: sem isso, "Feito" seguido de Desfazer em rede ruim regravava o "Feito" por cima, ou virava conflito consigo mesmo.
     Todos os que esperam recebem o desfecho da última; rede pendurada é cancelada em 20 s (senão a chave ficaria presa) */
  var gravando={},GRAV={},GRAV_PRAZO=20000;
  function gravPrazo(fazer){var ctl=typeof AbortController!=="undefined"?new AbortController():null,t,
      prazo=new Promise(function(_,nao){t=setTimeout(function(){if(ctl)ctl.abort();nao(new Error("sem resposta em 20 s"))},GRAV_PRAZO)});
    function sinal(q){return ctl&&q.abortSignal?q.abortSignal(ctl.signal):q}
    return Promise.race([fazer(sinal),prazo]).then(function(r){clearTimeout(t);return r},function(e){clearTimeout(t);throw e})}
  /* grava na conta sem sobrescrever às cegas: se a conta mudou desde a versão que este aparelho conhece, vira conflito */
  function pessoalGravar(chave,valor,pronto){
    PESSOAL[chave]=valor;copiaGravar(chave,valor,false);syncSelo();
    if(!SB||!podePessoal(chave)||SEM_TABELA){if(pronto)pronto("Guardado só neste aparelho (a conta não respondeu).");return}
    clearTimeout(gravando[chave]);
    var g=GRAV[chave]||(GRAV[chave]={n:0,voo:null,env:0,avisos:[]}),vez=++g.n;if(pronto)g.avisos.push(pronto);
    function velha(){return g.n!==vez}
    function avisar(m){var l=g.avisos;g.avisos=[];l.forEach(function(f){try{f(m)}catch(e){logErro("sincronização",e,{chave:chave})}})}
    gravando[chave]=setTimeout(function tentar(n){
      if(velha())return;
      if(g.voo){g.voo.then(function(){tentar(n)});return}
      function livre(){g.voo=null}
      g.voo=gravPrazo(function(sinal){return sinal(SB.from("pessoal").select("valor,atualizado").eq("user_id",pessoalDono()).eq("chave",chave)).then(function(r){
        if(r.error)throw new Error(r.error.message);
        if(velha())return;   /* a mais nova lê e decide */
        var cc=(r.data||[])[0],base=SIS.versao[chave];
        if(cc&&Date.parse(cc.atualizado)===g.env)base=SIS.versao[chave]=cc.atualizado;   /* foi este aparelho que gravou (a resposta se perdeu) */
        if(cc&&base&&Date.parse(cc.atualizado)>Date.parse(base)&&JSON.stringify(cc.valor)!==JSON.stringify(valor)){
          /* a casa não tem a página Sistema para escolher: vale a versão que está na conta (outra pessoa da casa mudou há pouco) */
          if(!isOwner()){PESSOAL[chave]=cc.valor;SIS.versao[chave]=cc.atualizado;copiaGravar(chave,cc.valor,true,cc.atualizado);syncSelo();
            avisar("Esse dado foi alterado por outra pessoa da casa agora há pouco. Veja a versão atual e refaça a alteração.");return}
          SIS.conflitos[chave]={local:valor,conta:cc.valor,tLocal:Date.now(),tConta:cc.atualizado};syncSelo();
          avisar("Esse dado mudou em outro aparelho. Escolha qual versão vale em Sistema.");return}
        var agora=new Date().toISOString();g.env=Date.parse(agora);
        return sinal(SB.from("pessoal").upsert({user_id:pessoalDono(),chave:chave,valor:valor,atualizado:agora})).then(function(r2){
          if(r2.error)throw new Error(r2.error.message);
          SIS.versao[chave]=agora;SIS.ultimaSinc=Date.now();SIS.falhaSinc=null;
          if(velha()){copiaGravar(chave,PESSOAL[chave],false,agora);syncSelo();return}   /* a mais nova ainda vai subir; a cópia já sabe a versão da conta */
          copiaGravar(chave,valor,true,agora);syncSelo();avisar("")})
      })}).catch(function(e){
        if(velha())return;
        if((n||0)<2){setTimeout(function(){tentar((n||0)+1)},3000);return}
        SIS.falhaSinc="A conta não respondeu ("+e.message+"). O que mudou ficou neste aparelho e sobe sozinho.";logErro("sincronização",e,{chave:chave});
        avisar("Não salvou na conta ("+e.message+"). Ficou guardado neste aparelho e sobe sozinho na próxima vez.")}).then(livre,livre)},400)}
  /* O que estava guardado só no navegador (aniversários, amigos do X) sobe uma vez para a conta */
  function migrarDoNavegador(){
    if(SEM_TABELA)return;
    try{var velha=JSON.parse(localStorage.getItem(AMIGOSLS)||"[]");if(vazio(PESSOAL["x-amigos"])&&velha.length)pessoalGravar("x-amigos",velha)}catch(e){}
    /* junta a lista antiga deste navegador (ex.: o CSV do Facebook) com a da conta, sem repetir ninguém */
    var ant=lsRead();if(!ant.length)return;
    var conta=PESSOAL.aniversarios||[],tem={};conta.forEach(function(x){tem[bkey(x)]=1});
    var novos=ant.filter(function(x){return !tem[bkey(x)]});
    if(novos.length)pessoalGravar("aniversarios",conta.concat(novos));
  }
  /* "Esqueci a senha": o Supabase manda um link por e-mail; ele volta para o site com #...type=recovery e aí pedimos a senha nova */
  var RECUPERAR=/type=recovery/.test(location.hash+location.search);
  function novaSenha(){
    document.documentElement.classList.remove("logado");$("#gate").hidden=false;$("#gate-form").hidden=true;
    var p1=h("input",{type:"password",placeholder:"Senha nova (8 ou mais caracteres)",autocomplete:"new-password","aria-label":"Senha nova"}),p2=h("input",{type:"password",placeholder:"Repita a senha nova",autocomplete:"new-password","aria-label":"Repita a senha nova"});
    var b=h("button",{type:"submit",text:"Salvar a senha nova"}),m=h("p",{class:"sub",role:"status"});
    var f=h("form",{class:"panel lockbox"},h("h2",{text:"Criar uma senha nova"}),h("p",{class:"sub",text:"Você entrou pelo link do e-mail. Escolha a senha nova; depois é só usar ela para entrar."}),p1,p2,b,m);
    f.onsubmit=function(e){e.preventDefault();
      if(p1.value.length<8){m.textContent="Use pelo menos 8 caracteres.";return}if(p1.value!==p2.value){m.textContent="As duas senhas estão diferentes.";return}
      b.disabled=true;m.textContent="Salvando…";
      SB.auth.updateUser({password:p1.value}).then(function(r){if(r.error)throw r.error;m.textContent="✓ Senha nova salva. Entrando…";RECUPERAR=false;history.replaceState(history.state,"",location.pathname+"#inicio");
        setTimeout(function(){f.remove();$("#gate-form").hidden=false;entrar()},900)}).catch(function(e){b.disabled=false;m.textContent="Não consegui salvar: "+(e.message||e)})};
    $("#gate").appendChild(f);setTimeout(function(){p1.focus()},50)}
  $("#gate-esqueci").addEventListener("click",function(){
    var em=$("#gate-email").value.trim(),m=$("#gate-msg");if(!/.+@.+\..+/.test(em)){m.textContent="Digite o seu e-mail no campo acima e toque de novo em Esqueci a senha.";$("#gate-email").focus();return}
    m.textContent="Enviando…";
    window.RACdados.cliente().then(function(sb){return sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname})}).then(function(r){
      if(r&&r.error)throw r.error;m.textContent="Se esse e-mail tiver conta, chega um link em instantes (olhe também o spam). Abra o link neste aparelho para criar a senha nova."})
      .catch(function(e){m.textContent=/rate|seconds/i.test(e.message||"")?"Já enviei um link há pouco; espere um minuto e tente de novo.":"Não consegui enviar: "+(e.message||e)})});
  function mostrarGate(texto){
    document.documentElement.classList.remove("logado");
    $("#gate").hidden=false;$("#gate-msg").textContent=texto||"";
    setTimeout(function(){$("#gate-email").focus()},50)}
  function entrar(){
    window.RACdados.cliente().then(function(sb){SB=sb;return sb.auth.getSession()}).then(function(r){
      var ses=r.data&&r.data.session;
      if(!ses){hojeLimparLocal();mostrarGate(RECUPERAR?"O link expirou ou já foi usado. Peça outro em Esqueci a senha.":"");return}
      EU=ses.user;hojeAoEntrar(EU.id);
      if(RECUPERAR){novaSenha();return}
      /* 2ª etapa: quem cadastrou um app autenticador digita o código antes de qualquer leitura (o banco, com o 022, exige isso) */
      return mfaPrecisa().then(function(falta){if(falta){mfaPedir();return}
      return papelLer(EU.id).then(function(pp){
        PAPEL=pp.papel;DONO=pp.dono;
        if(PAPEL!=="dono"){hojeLimparLocal();return pessoalCarregar().catch(function(e){SEM_TABELA=true;SIS.falhaSinc="Não consegui ler a conta ("+e.message+").";logErro("sincronização",e);pessoalDaCopia()})}
        return pessoalCarregar().catch(function(e){SEM_TABELA=true;SIS.falhaSinc="Não consegui ler a conta ("+e.message+").";logErro("sincronização",e);pessoalDaCopia()}).then(migrarDoNavegador)
      }).then(iniciar)})
    }).catch(function(e){mostrarGate("Não consegui conectar agora ("+(e.message||e)+").");gateTentar()})}
  /* quem é a pessoa (dono ou casa). A leitura que FALHA nunca vira "dono" (Lote 1 da excelência): vale o último papel confirmado neste aparelho para esta conta; sem ele, a entrada espera e oferece tentar de novo */
  function papelLer(id){var ch="rac-papel:"+id;
    return Promise.resolve(SB.from("membros").select("dono").eq("membro",id)).then(function(m){return m||{}},function(e){return {error:e}}).then(function(m){
      var pp=NUCLEO.papelDe(m,id,lerLS(ch));if(!pp)throw new Error("não deu para confirmar quem está entrando");
      if(pp.confirmado)gravarLS(ch,JSON.stringify({papel:pp.papel,dono:pp.dono}));
      return pp})}
  function lerLS(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function gravarLS(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}}
  /* o login já existe e só faltou a conexão: um botão para tentar de novo, sem digitar a senha */
  function gateTentar(){var m=$("#gate-msg"),b=h("button",{type:"button",class:"linkbtn",id:"gate-tentar",text:"Tentar de novo"});b.onclick=function(){m.textContent="Conectando…";entrar()};m.appendChild(document.createTextNode(" "));m.appendChild(b)}
  /* a sessão tem fator confirmado e ainda não passou pelo código? (sem MFA cadastrado, responde não e nada muda) */
  function mfaPrecisa(){return Promise.resolve().then(function(){return SB.auth.mfa.getAuthenticatorAssuranceLevel()}).then(function(r){
    var d=r&&r.data;return !!(d&&d.nextLevel==="aal2"&&d.currentLevel!=="aal2")},function(){return false})}
  function mfaPedir(){
    document.documentElement.classList.remove("logado");$("#gate").hidden=false;$("#gate-form").hidden=true;
    var velho=$("#gate .mfabox");if(velho)velho.remove();
    var cod=h("input",{type:"text",inputmode:"numeric",autocomplete:"one-time-code",pattern:"[0-9]{6}",maxlength:"6",placeholder:"000000","aria-label":"Código de 6 dígitos"}),
      sel=h("select",{"aria-label":"App autenticador",hidden:""}),b=h("button",{type:"submit",text:"Confirmar"}),m=h("p",{class:"sub",role:"status"}),
      sair=h("button",{type:"button",class:"ghostbtn",text:"Sair e entrar com outra conta"});
    var f=h("form",{class:"panel lockbox mfabox"},h("h2",{text:"Código de verificação"}),h("p",{class:"sub",text:"Abra o app autenticador e digite o código de 6 dígitos do Dia a Dia RAC."}),sel,cod,b,m,
      h("p",{class:"sub",text:"Perdeu o celular? Use o app reserva, se cadastrou um. Sem nenhum, o dono do site remove o app da sua conta no painel do Supabase e você entra só com a senha."}),sair);
    SB.auth.mfa.listFactors().then(function(r){var l=((r.data&&r.data.totp)||[]).filter(function(x){return x.status==="verified"});
      l.forEach(function(x){sel.appendChild(h("option",{value:x.id,text:x.friendly_name||"App autenticador"}))});sel.hidden=l.length<2;
      if(!l.length)m.textContent="Não achei o app autenticador desta conta.";});
    f.onsubmit=function(e){e.preventDefault();var c=cod.value.replace(/\D/g,"");if(c.length!==6){m.textContent="O código tem 6 dígitos.";return}
      if(!sel.value){m.textContent="Não achei o app autenticador desta conta.";return}
      b.disabled=true;m.textContent="Conferindo…";
      SB.auth.mfa.challengeAndVerify({factorId:sel.value,code:c}).then(function(r){if(r.error)throw r.error;f.remove();$("#gate-form").hidden=false;entrar()})
        .catch(function(e){b.disabled=false;cod.value="";cod.focus();m.textContent=/invalid|expired/i.test(e.message||"")?"Código errado ou vencido. Espere o próximo e tente de novo.":"Não consegui conferir: "+(e.message||e)})};
    sair.onclick=function(){hojeLimparLocal();SB.auth.signOut().then(function(){location.reload()})};
    $("#gate").appendChild(f);setTimeout(function(){cod.focus()},50)}
  /*BARRA-INBOX*/
  /* o selo de não lidas do Inbox na barra de baixo (só o dono; a barra nem existe para a casa). Lê só inbox_pastas de ENTRADA (o RLS isola por dono); erro ou zero = selo escondido, nunca um 0 inventado. */
  function inboxBarraMostrar(n){var el=$("#cntbarrainbox");if(!el)return;var ok=typeof n==="number"&&n>0,a=el.parentNode;el.hidden=!ok;el.textContent=ok?(n>99?"99+":String(n)):"";if(!a)return;if(ok)a.setAttribute("aria-label","Inbox, "+n+(n===1?" não lida":" não lidas"));else a.removeAttribute("aria-label")}
  function inboxBarraAtualizar(){
    if(!isOwner()||!$("#cntbarrainbox"))return Promise.resolve();   /* papel ainda desconhecido (login/MFA) ou a casa: nem consulta */
    try{return Promise.resolve(SB.from("inbox_pastas").select("uso,nao_lidas").eq("uso","entrada").eq("ativa",true)).then(sbOk).then(function(l){var n=NUCLEO.inbContadorBarra(l);inboxBarraMostrar(n);appSelo(n)},function(){inboxBarraMostrar(0)})}catch(e){inboxBarraMostrar(0);return Promise.resolve()}}
  /* o número no ícone do app (Lote 6): o mesmo total de não lidas da Entrada, posto no login e a cada volta ao app, não só quando o Inbox abre; erro na leitura não mexe no número (nunca um 0 inventado) */
  function appSelo(n){try{if(typeof navigator==="undefined")return;var f=n>0?navigator.setAppBadge:navigator.clearAppBadge;if(f)Promise.resolve(f.call(navigator,n)).catch(function(){})}catch(e){}}
  /*FIM-BARRA-INBOX*/
  /* Central de Notificações (096): o sino do topo abre o Histórico (Ajustes) e mostra os avisos não lidos que ficaram no RAC; só o dono (a casa não recebe notificações) */
  function ntfSinoMostrar(n){var a=$(".hd-sinais");if(!a)return;var b=a.querySelector(".hd-cnt");if(!b){b=h("span",{class:"hd-cnt",hidden:""});a.appendChild(b)}
    var ok=typeof n==="number"&&n>0;b.hidden=!ok;b.textContent=ok?(n>99?"99+":String(n)):"";a.setAttribute("aria-label",ok?"Notificações, "+n+(n===1?" não lida":" não lidas"):"Notificações")}
  /* a inscrição deste aparelho nas notificações (Ajustes do dono e o aviso de domingo da Fernanda em Compras): um lugar só.
     estado() → "sem_suporte" | "ligado" | "bloqueado" | "desligado"; ativar() precisa sair direto do toque (exigência do iPhone) */
  var pushAp={
    pode:function(){return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window},
    reg:function(){return Promise.race([navigator.serviceWorker.ready,new Promise(function(_,n){setTimeout(function(){n(new Error("o app ainda está se instalando; recarregue a página"))},5000)})])},
    chamar:function(corpo){return SB.functions.invoke("garmin",{body:corpo}).then(function(r){
      if(r.error){var c=r.error.context;return (c&&c.json?c.json().catch(function(){return {}}):Promise.resolve({})).then(function(j){throw new Error(j.erro||r.error.message)})}
      if(r.data&&r.data.erro)throw new Error(r.data.erro);return r.data})},
    bytes:function(b64){var s=atob(b64.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((b64.length+3)%4)),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u},
    estado:function(){if(!pushAp.pode())return Promise.resolve("sem_suporte");
      return pushAp.minha().then(function(m){return m.minha?"ligado":Notification.permission==="denied"?"bloqueado":"desligado"})},
    /* a inscrição do aparelho e se ela é desta conta (o celular pode ter sido ligado por outra pessoa, que continuaria recebendo os avisos dela aqui) */
    minha:function(){return pushAp.reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(!s)return {s:null,minha:false};
      return Promise.resolve(SB.from("push_inscricoes").select("id").eq("endpoint",s.endpoint).limit(1)).then(sbOk).then(function(l){return {s:s,minha:!!l.length}})})},
    ativar:function(){return Notification.requestPermission().then(function(perm){if(perm!=="granted")throw new Error("a permissão não foi dada");return pushAp.minha()}).then(function(m){if(m.s&&!m.minha)return m.s.unsubscribe()}).then(function(){return Promise.all([pushAp.reg(),pushAp.chamar({tipo:"push_chave"})])})
      .then(function(r){return r[0].pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushAp.bytes(r[1].publica)})})
      .then(function(s){var j=s.toJSON();return SB.from("push_inscricoes").upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,aparelho:navigator.userAgent.slice(0,160)},{onConflict:"endpoint"}).then(sbOk)})},
    desativar:function(){return pushAp.reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(!s)return;return SB.from("push_inscricoes").delete().eq("endpoint",s.endpoint).then(sbOk).then(function(){return s.unsubscribe()})})}};
  /* a casa entrou num aparelho com a inscrição de outra conta: ela é desfeita em silêncio, para os avisos do dono não chegarem aqui */
  function pushCasaLimpar(){if(PAPEL!=="casa"||!pushAp.pode())return;pushAp.minha().then(function(m){if(m.s&&!m.minha)return m.s.unsubscribe()}).catch(function(){})}
  var PUSH_IPHONE=" No iPhone, instale o site na tela de início (Compartilhar → Adicionar à Tela de Início) e abra por lá.";
  /* Compras → Resumo, só na conta da casa: ligar o aviso de domingo (106); os de Viagens (116) usam a mesma inscrição */
  function avisoSemanaCasa(){var lugar=h("div");precisa(["kit"]).then(function(){lugar.appendChild(avisoSemanaCartao())}).catch(function(e){logErro("aviso da semana",e)});return lugar}   /* o kit não vem carregado em Compras */
  function avisoSemanaCartao(){return rkCard("Gasto da semana, aos domingos",pushAparelho("Um aviso por semana. Os de Viagens usam a mesma ativação."),{variante:"plano"})}
  /* a linha "este aparelho recebe avisos?", com o botão de ligar e desligar (usa o kit): aviso da semana e Viagens */
  function pushAparelho(desligado){
    var st=h("p",{class:"rac-t-sec",role:"status",text:"Conferindo este aparelho…"}),b=rkBtn("sec","Ativar neste aparelho",{hidden:""}),ligado=false;
    function ver(){return pushAp.estado().then(function(e){ligado=e==="ligado";b.hidden=e==="sem_suporte"||e==="bloqueado";b.disabled=false;b.textContent=ligado?"Desativar neste aparelho":"Ativar neste aparelho";
      st.textContent=ligado?"✓ Este aparelho recebe o aviso.":e==="bloqueado"?"As notificações estão bloqueadas nas configurações do aparelho. Libere lá e volte aqui.":e==="sem_suporte"?"Este navegador não recebe avisos."+(/iPhone|iPad/.test(navigator.userAgent)?PUSH_IPHONE:""):desligado})
      .catch(function(e){st.textContent="Não consegui conferir ("+e.message+")."})}
    b.onclick=function(){b.disabled=true;var p=ligado?pushAp.desativar():pushAp.ativar();st.textContent=ligado?"Desativando…":"Pedindo permissão…";
      p.then(ver,function(e){b.disabled=false;logErro("aviso no aparelho",e);st.textContent="Não consegui: "+e.message})};
    ver();return h("div",{class:"stack"},st,h("div",{class:"aj-botoes"},b))}
  function ntfSinoContar(){if(!isOwner())return Promise.resolve();var a=$(".hd-sinais");if(a){a.setAttribute("href","#ajustes/historico");a.title="Notificações"}
    try{return Promise.resolve(SB.from("notif_registro").select("id",{count:"exact",head:true}).eq("lido",false).eq("interno",true)).then(function(r){ntfSinoMostrar(r.error?0:r.count)},function(){ntfSinoMostrar(0)})}catch(e){ntfSinoMostrar(0);return Promise.resolve()}}
  
  function iniciar(){
    var html=document.documentElement;
    /* a classe "rt" (identidade RAC Tech, os dois papéis desde 05/12/2026) já vem no <html> do index.html; "casa" segue só para o que a Fernanda pode ver e fazer */
    html.classList.add("logado");html.classList.toggle("casa",PAPEL==="casa");
    var avt=$(".hd-perfil .rt-avatar");if(avt)avt.textContent=PAPEL==="casa"?"F":"R";
    shellMetis(true);
    $("#gate").hidden=true;$("#quem").textContent=EU.email;syncSelo();filaAviso();pushCasaLimpar();if(PAPEL!=="casa")inboxBarraAtualizar();if(PAPEL!=="casa")ntfSinoContar();
    /* Ajustes (Etapa B): o menu, os módulos pausados e a barra do celular do dono, como ele deixou (a casa nunca muda) */
    if(PAPEL!=="casa"&&typeof rotasAjustesAplicar==="function")rotasAjustesAplicar();
    if(!$(".capbtn")){var cb=h("button",{type:"button",class:"capbtn","aria-label":"Anotar rápido",title:"Anotar rápido (lista, tarefa, lembrete, ideia, link, peso, gasto, km)",text:"+"});cb.onclick=function(){capClicar()};document.body.appendChild(cb);
      if(!CAP_OBS&&window.MutationObserver){CAP_OBS=true;new MutationObserver(capAtualizar).observe(document.documentElement,{attributes:true,attributeFilter:["data-sec"]})}}
    capAtualizar();
    /* voltar à página anterior: ← flutuante em cima do menu ☰ (celular), em todas as páginas; a regra de quando aparece e para onde vai é a do voltar da barra de título */
    if(!$(".voltarbtn")){var vb=h("button",{type:"button",class:"voltarbtn","aria-label":"Voltar",title:"Voltar",hidden:"",text:"←"});vb.onclick=voltarPagina;document.body.appendChild(vb);voltarFlutuante();
      addEventListener("scroll",voltarFlutuante,{passive:true});addEventListener("hashchange",function(){setTimeout(voltarFlutuante,50)})}
    /* voltar ao topo: aparece em cima do "+" depois de rolar um pouco a página */
    if(!$(".topobtn")){var tb=h("button",{type:"button",class:"topobtn","aria-label":"Voltar ao topo da página",title:"Voltar ao topo",hidden:""},"↑");
      tb.onclick=function(){scrollTo({top:0,behavior:"smooth"})};document.body.appendChild(tb);
      var olhar=function(){tb.hidden=(window.scrollY||document.documentElement.scrollTop)<500};addEventListener("scroll",olhar,{passive:true});addEventListener("hashchange",function(){setTimeout(olhar,50)})}
    /* iPhone: depois do teclado, de um seletor (select, data, hora), do Face ID ou de um redesenho com campo em foco, o Safari às vezes deixa a janela "encolhida": a barra inferior e os botões flutuantes
       ficam no meio da tela até rolar. Só rolagem REAL refaz a posição deles: o antigo vai-e-volta de 1px no mesmo instante se anulava sem desenhar nada, e o ajuste desistia sempre que um select
       (que mantém o foco depois de escolher) ou um campo de data/hora estava em foco. Agora: dois quadros (rAF), sentido seguro no fim da página, e só adia se há TECLADO de verdade (campo de texto em foco). */
    var iosAjusteT=null,iosTexto=/^(text|search|email|url|tel|password|number)?$/i;
    function iosTeclado(){var ae=document.activeElement;return !!ae&&(ae.tagName==="TEXTAREA"||(ae.tagName==="INPUT"&&iosTexto.test(ae.getAttribute("type")||"")))}
    function iosAjuste(){iosModoTeclado();clearTimeout(iosAjusteT);iosAjusteT=setTimeout(function(){if(iosTeclado())return;
      var y=window.scrollY||document.documentElement.scrollTop||0,fim=y+innerHeight>=document.documentElement.scrollHeight-1,d=fim?-1:1;
      window.scrollTo(0,y+d);requestAnimationFrame(function(){window.scrollTo(0,y)})},350)}
    /* RAC Mobile (Lote 1): "modo teclado". Com campo de texto em foco, html.teclado esconde a barra e os botões flutuantes no celular (css/rac.css); ao sair do campo, voltam */
    function iosModoTeclado(){var ae=document.activeElement,t=iosTeclado()||!!(ae&&ae.isContentEditable);document.documentElement.classList.toggle("teclado",t)}
    document.addEventListener("focusin",iosModoTeclado);addEventListener("hashchange",iosModoTeclado);   /* campo que sai da tela em foco (redesenho) não dispara focusout: o teclado fecha no resize do visualViewport (iosAjuste) e na troca de página */
    document.addEventListener("focusout",function(){setTimeout(iosModoTeclado,0)});
    document.addEventListener("focusout",iosAjuste);document.addEventListener("change",iosAjuste,true);addEventListener("pageshow",iosAjuste);
    if(window.visualViewport)window.visualViewport.addEventListener("resize",iosAjuste);
    processarFila();setTimeout(capturaCompartilhada,400);capReabrir();if(isOwner())setTimeout(function(){precisa(["captura"]).then(function(){capAquecer()},function(){})},3000);
    if(isOwner()){items=SEM_TABELA?lsRead():(PESSOAL.aniversarios||[]);render();montarSideX()}
    else $("#bdalert").hidden=true;
    route();notifPendente(true);notifDiag()}
  $("#gate-form").addEventListener("submit",function(e){
    e.preventDefault();
    var b=$("#gate-enter"),m=$("#gate-msg");b.disabled=true;m.textContent="Entrando…";
    window.RACdados.cliente().then(function(sb){return sb.auth.signInWithPassword({email:$("#gate-email").value.trim(),password:$("#gate-pw").value})}).then(function(res){
      b.disabled=false;
      if(res.error){m.textContent=/invalid/i.test(res.error.message)?"E-mail ou senha incorretos.":"Não consegui entrar: "+res.error.message;return}
      $("#gate-pw").value="";m.textContent="";entrar()
    }).catch(function(err){b.disabled=false;m.textContent="Não consegui entrar agora ("+(err.message||err)+")."})});
  /* ===== Entrar com Face ID (passkey do Supabase Auth, docs/seguranca.md) =====
     A passkey fica no aparelho (Chaves do iCloud) e é de uma conta só: o iPhone mostra as contas que têm passkey ali.
     A sessão que ela abre é aal1, como a da senha: quem também ativou o código (TOTP) digita o código uma vez por sessão. */
  function passkeyOk(){return !!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.get)}
  function passkeyMsg(e){var c=(e&&(e.code||e.name))||"",t=(e&&e.message)||String(e||"");
    if(c==="NotAllowedError"||/NotAllowed|cancel|abort|timed out/i.test(t))return "Cancelado. Tente de novo ou entre com a senha.";
    if(c==="passkey_disabled"||/passkey.*(disabled|not enabled)/i.test(t))return "O Face ID ainda não foi ligado no Supabase (Authentication → Passkeys). Entre com a senha.";
    if(c==="webauthn_credential_not_found")return "Esse Face ID não está ligado a nenhuma conta. Entre com a senha e cadastre o Face ID em Segurança.";
    if(c==="webauthn_credential_exists")return "Este aparelho já tem um Face ID cadastrado nesta conta.";
    if(c==="insufficient_aal")return "Como esta conta usa o código do app autenticador, saia e entre de novo digitando o código para mexer no Face ID.";
    if(c==="too_many_passkeys")return "A conta já tem o máximo de passkeys (10). Remova uma antiga em Segurança.";
    if(c==="webauthn_challenge_expired"||c==="webauthn_challenge_not_found")return "Demorou demais. Tente de novo.";
    return "Não consegui usar o Face ID ("+t+"). Entre com a senha."}
  if(passkeyOk()){$("#gate-passkey").hidden=false;$("#gate-ou").hidden=false}
  $("#gate-passkey").addEventListener("click",function(){
    var b=$("#gate-passkey"),m=$("#gate-msg");b.disabled=true;m.textContent="Esperando o Face ID…";
    window.RACdados.cliente().then(function(sb){return sb.auth.signInWithPasskey()}).then(function(res){
      b.disabled=false;if(res.error)throw res.error;
      m.textContent="";entrar()
    }).catch(function(err){b.disabled=false;m.textContent=passkeyMsg(err)})});
  /* ao sair, os rascunhos de formulário deste aparelho (RAC Mobile · Lote 4, js/rascunho.js) também vão embora: texto e fotos */
  function rascLimparTudo(){try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("rac-rasc")===0)localStorage.removeItem(k)})}catch(e){}try{indexedDB.deleteDatabase("rac-rascunho")}catch(e){}}
  /* ao sair, apaga deste aparelho as cópias que já estão salvas na conta */
  $("#sair").addEventListener("click",function(){
    Object.keys(localStorage).forEach(function(k){if(k.indexOf("rac-p-")===0){var cp=copiaLer(k.slice(6));if(cp&&cp.ok)localStorage.removeItem(k)}});
    rascLimparTudo();hojeLimparLocal();
    SB.auth.signOut().then(function(){location.reload()})});

  /* Vagas de Análise de Dados e BI (vagas.json, coletado do portal Mentora Dados).
     Remoto de qualquer lugar; presencial ou híbrido só em São Paulo ou Sorocaba. */
  var VG={all:[],mod:"",nivel:"",q:"",verOcultas:false};
  /* Vagas marcadas como encerradas: guardadas neste navegador pelo código da vaga no portal,
     então continuam escondidas quando o robô atualiza a lista. */
  var VGHID="rac-vagas-encerradas",vgHidden=(function(){try{return JSON.parse(localStorage.getItem(VGHID)||"{}")}catch(e){return {}}})();
  function vgSaveHidden(){try{localStorage.setItem(VGHID,JSON.stringify(vgHidden))}catch(e){}}
  function vgToggleHidden(id){if(vgHidden[id])delete vgHidden[id];else vgHidden[id]=Date.now();vgSaveHidden();vgDraw()}
  var NIVEIS=["Estágio","Júnior","Pleno","Sênior","Especialista","Líder"];
  function vgLink(v){
    var ap=v.ap||"";
    if(/^mailto:/.test(ap))return [ap,"Enviar e-mail"];
    if(/^https?:\/\/\(/.test(ap)||/mentoradados\.com\/portal-de-vagas-v2\/#?$/.test(ap)||!ap)return ["https://mentoradados.com/portal-de-vagas-v2/","Ver no portal"];
    return [ap,"Candidatar-se"]}
  function vgCard(v){
    var cls=v.m==="Remoto"?"rem":v.m==="Híbrido"?"hib":"pre",lk=vgLink(v);
    var sal=v.s&&!/^A combinar$/i.test(v.s)?h("div",{class:"vsal",text:v.s}):null;
    return h("article",{class:"panel vcard"},
      h("div",{class:"vpills"},v.d<=3?h("span",{class:"vp new",text:"Nova"}):null,h("span",{class:"vp "+cls,text:v.m}),v.nv?h("span",{class:"vp",text:v.nv}):null,h("span",{class:"when vage",text:v.a})),
      h("div",{class:"rac-reg-cab"},window.RACcat?RACcat.deMeta({categoria:"carreira"}):null,h("div",{class:"rac-reg-corpo"},h("h3",{text:v.t}),
        h("div",{class:"emp"},v.e||"Empresa não informada",v.cidade?h("span",{text:" · "+v.cidade.replace(/\s*\((Presencial|Híbrido)\)\s*$/,"")}):null))),
      sal,
      vgCompat(v),
      h("div",{class:"vfoot"},ext(lk[0],lk[1],"ghostbtn pri"),v.or?ext(v.or,"Post original","ghostbtn"):null,vgFunilBtn(v),vgHideBtn(v)))}
  /* carreira: nota pelo título (o portal não traz a descrição) e botão para levar a vaga ao funil */
  function vgCompat(v){if(!isOwner())return null;var cp=NUCLEO.compatVaga(v.t+" "+(v.nv||""),((PESSOAL.perfilCarreira||{}).skills)||["sql","powerbi","excel","negocio","estat"]);
    return cp.nota==null?null:h("div",{class:"vcompat "+(cp.nota>=70?"bom":cp.nota<40?"ruim":""),title:"Calculado pelo título. Para a nota exata, salve no funil e cole a descrição.",text:cp.nota+"% compatível"+(cp.falta.length?" · falta "+cp.falta.length:"")})}
  function carSalvarVaga(v){var l=(PESSOAL.candidaturas||[]).slice();if(l.some(function(c){return c.vagaId===v.id}))return false;
    l.unshift({id:"v"+v.id,vagaId:v.id,t:v.t,e:v.e||"",link:vgLink(v)[0],local:v.cidade||undefined,modalidade:v.m||undefined,salario:v.s||undefined,nivel:v.nv||undefined,
      publicada:isFinite(+v.d)?maisDias(hojeISO(),-(+v.d)):undefined,fonte:"Portal de vagas",coluna:"salva",datas:{salva:hojeISO()}});pessoalGravar("candidaturas",l);return true}
  function vgFunilBtn(v){if(!isOwner())return null;var ja=(PESSOAL.candidaturas||[]).some(function(c){return c.vagaId===v.id});
    var b=h("button",{type:"button",class:"ghostbtn",text:ja?"✓ No funil":"Salvar no funil"});b.disabled=ja;b.onclick=function(){carSalvarVaga(v);b.textContent="✓ No funil";b.disabled=true};return b}
  function vgHideBtn(v){
    var off=!!vgHidden[v.id];
    var b=h("button",{type:"button",class:"vhide",title:off?"Mostrar esta vaga de novo":"Esconder esta vaga (já encerrada)","aria-label":(off?"Mostrar de novo: ":"Marcar como encerrada: ")+v.t,text:off?"↺":"✕"});
    b.onclick=function(){vgToggleHidden(v.id)};return b}
  /* contador do menu: durante a pausa de emprego o item Vagas não existe no menu, então não há onde escrever */
  function vgCont(n){var e=$("#cnt-vagas");if(e)e.textContent=n}
  function vgDraw(){
    var q=norm(VG.q),box=$("#vg-list");box.innerHTML="";
    var nHid=VG.all.filter(function(v){return vgHidden[v.id]}).length;
    $("#vg-hidwrap").hidden=!nHid;$("#vg-hidtxt").textContent="ver encerradas ("+nHid+")";
    if(!nHid)VG.verOcultas=false;$("#vg-hid").checked=VG.verOcultas;
    vgCont(VG.all.length-nHid);
    var base=VG.all.filter(function(v){return (VG.verOcultas?!!vgHidden[v.id]:!vgHidden[v.id])&&(!VG.nivel||v.nv===VG.nivel)&&(!q||norm(v.t+" "+v.e+" "+(v.cidade||"")).indexOf(q)>=0)});
    var seg=$("#vg-mod");seg.innerHTML="";
    [["","Todas"],["Remoto","Remoto"],["Híbrido","Híbrido"],["Presencial","Presencial"]].forEach(function(o){
      var n=base.filter(function(v){return !o[0]||v.m===o[0]}).length;
      var b=h("button",{type:"button","aria-pressed":VG.mod===o[0]?"true":"false",text:o[1]+" ("+n+")"});
      b.onclick=function(){VG.mod=o[0];vgDraw()};seg.appendChild(b)});
    var list=base.filter(function(v){return !VG.mod||v.m===VG.mod});
    if(!list.length){box.appendChild(h("div",{class:"panel"},h("p",{class:"empty",text:"Nenhuma vaga com esse filtro."})));return}
    list.forEach(function(v){box.appendChild(vgCard(v))})}
  var vgPronto;
  function vgLoad(){
    vgPronto=getJson("vagas.json?v="+Date.now()).then(function(d){
      VG.all=(d.vagas||[]).slice().sort(function(a,b){return a.d-b.d});VG.coletado=d.coletado||null;
      var nv=NIVEIS.filter(function(n){return VG.all.some(function(v){return v.nv===n})});
      nv.forEach(function(n){var o=document.createElement("option");o.value=n;o.textContent=n;$("#vg-nivel").appendChild(o)});
      var dt=new Date(d.coletado);
      $("#vg-info").textContent=VG.all.length+" vagas publicadas há menos de 2 meses · remotas de qualquer lugar e presenciais ou híbridas em São Paulo e Sorocaba · atualizado em "+dt.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+".";
      vgCont(VG.all.length);
      vgDraw()
    });vgPronto.catch(function(){$("#vg-info").textContent="Não consegui carregar as vagas agora."})}
  $("#vg-nivel").addEventListener("change",function(e){VG.nivel=e.target.value;vgDraw()});
  $("#vg-q").addEventListener("input",function(e){VG.q=e.target.value;vgDraw()});
  $("#vg-hid").addEventListener("change",function(e){VG.verOcultas=e.target.checked;vgDraw()});
  vgLoad();
  /* alertas de vaga que chegam por e-mail (LinkedIn e Indeed): lidos do Gmail, com compatibilidade e "Salvar no funil" */
  function vgAlertas(){
    var box=$("#vg-alertas");if(!box||!isOwner())return;box.innerHTML="";
    var p=h("div",{class:"panel"},h("h2",{text:"Alertas por e-mail"}),h("p",{class:"sub",text:"As vagas que o LinkedIn e o Indeed mandam para o seu e-mail nos últimos 14 dias. Para receber mais de dados em Sorocaba, crie o alerta numa busca do LinkedIn (botão \"Criar alerta\" no topo da busca)."}));
    var st=h("p",{class:"sub",role:"status"}),bt=h("button",{type:"button",class:"ghostbtn pri",text:"Ler os alertas"}),cx=h("div",{class:"vfil"}),ul=h("ul",{class:"wl"});
    p.appendChild(h("div",{class:"vfil"},bt,h("a",{class:"ghostbtn",href:"#rede",text:"Rede em Sorocaba (LinkedIn)"})));p.appendChild(cx);p.appendChild(st);p.appendChild(ul);box.appendChild(p);
    function ler(){bt.disabled=true;st.textContent="Lendo os e-mails…";cx.innerHTML="";ul.innerHTML="";
      gmBuscar("newer_than:14d (from:jobalerts-noreply@linkedin.com OR from:match.indeed.com OR from:jobs-listings@linkedin.com)",50).then(function(res){bt.disabled=false;
        gmBotoesConectar(res,ler).forEach(function(b){cx.appendChild(b)});
        var vs=[];res.forEach(function(r){r.msgs.forEach(function(m){var x=NUCLEO.lerEmailVaga(m);if(x&&x.tipo==="alerta")vs.push(Object.assign(x,{data:m.data,link:gmLinkMsg(m),id:m.id}))})});
        vs.sort(function(a,b){return b.data.localeCompare(a.data)});
        st.textContent=vs.length?vs.length+(vs.length===1?" vaga":" vagas")+" nos alertas.":res.some(function(r){return r.semAcesso})?"Conecte a conta do Gmail para ler os alertas.":"Nenhum alerta nos últimos 14 dias.";
        vs.forEach(function(v){var cp=vgCompat({t:v.vaga}),sv=h("button",{type:"button",class:"ghostbtn",text:"Salvar no funil"}),ja=(PESSOAL.candidaturas||[]).some(function(c){return c.emailId===v.id});
          if(ja){sv.textContent="✓ No funil";sv.disabled=true}
          sv.onclick=function(){var l=(PESSOAL.candidaturas||[]).slice();l.unshift({id:"a"+v.id,emailId:v.id,t:v.vaga||"(vaga do alerta)",e:v.empresa,link:v.link,fonte:v.plataforma,coluna:"salva",datas:{salva:hojeISO()}});pessoalGravar("candidaturas",l);sv.textContent="✓ No funil";sv.disabled=true};
          ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:v.vaga||"(várias vagas)"}),h("span",{class:"sub",text:[v.empresa,v.plataforma,dataBR(v.data)].filter(Boolean).join(" · ")}),cp),h("span",{class:"vfil"},ext(v.link,"Abrir","ghostbtn"),sv)))})
      }).catch(function(e){bt.disabled=false;st.textContent="Não consegui ler: "+e.message})}
    bt.onclick=ler}

  /* Aniversários */
  var sel=$("#f-mes");
  MESES.forEach(function(m,i){var o=document.createElement("option");o.value=i+1;o.textContent=m;sel.appendChild(o)});
  sel.value=now.getMonth()+1;

  /* Aniversários: guardados só no navegador (localStorage). O CSV exportado do Facebook é lido aqui mesmo,
     sem sair do computador; nada disso vai para o GitHub. */
  var items=[],LS="painel-aniversarios";
  function nextDate(d,m){
    var t=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    var n=new Date(now.getFullYear(),m-1,d);
    if(n<t)n=new Date(now.getFullYear()+1,m-1,d);
    return {days:Math.round((n-t)/86400000),year:n.getFullYear()}}
  function dd(n){return String(n).padStart(2,"0")}
  function countTxt(x){return x.dias===0?"hoje":x.dias===1?"amanhã":"em "+x.dias+" dias"}
  function idade(x){return x.ano?(x.prox-x.ano):null}
  function fbLink(x,cls){
    return x.link?h("a",{class:cls,href:x.link,target:"_blank",rel:"noopener",text:x.nome}):h("span",{class:cls,text:x.nome})}
  function sumCard(title,list,emptyTxt,cls){
    var c=h("div",{class:"panel bdcard "+cls},h("h3",null,title,h("span",{class:"cnt",text:String(list.length)})));
    if(!list.length){c.appendChild(h("p",{class:"sub",text:emptyTxt}));return c}
    var ul=h("ul",{class:"bdmini"});
    list.forEach(function(x){var a=idade(x);
      ul.appendChild(h("li",null,fbLink(x,"who"),h("span",{class:"sub",text:dd(x.dia)+"/"+dd(x.mes)+(a?" · faz "+a:"")})))});
    c.appendChild(ul);
    return c}
  function withDates(){return items.map(function(x){var n=nextDate(x.dia,x.mes);return Object.assign({},x,{dias:n.days,prox:n.year})})}
  /* Aviso no topo do site: marcados que fazem aniversário hoje ou amanhã */
  function bdAlert(list){
    var bar=$("#bdalert"),favs=isOwner()?list.filter(function(x){return x.fav&&x.dias<=1}):[];
    if(!favs.length){bar.hidden=true;return}
    function names(arr){return arr.map(function(x){var a=idade(x);return x.nome+(a?" ("+a+")":"")}).join(", ")}
    var hoje=favs.filter(function(x){return x.dias===0}),amanha=favs.filter(function(x){return x.dias===1});
    bar.innerHTML="";bar.appendChild(h("span",{class:"cake",text:"🎂"}));
    var t=h("span");
    if(hoje.length)t.appendChild(h("span",null,h("b",{text:"Hoje: "}),names(hoje)));
    if(hoje.length&&amanha.length)t.appendChild(document.createTextNode(" · "));
    if(amanha.length)t.appendChild(h("span",null,h("b",{text:"Amanhã: "}),names(amanha)));
    bar.appendChild(t);bar.hidden=false}
  function render(){
    var box=$("#bdays"),sum=$("#bd-summary");box.innerHTML="";sum.innerHTML="";
    $("#cnt-aniv").textContent=items.length;
    var list=withDates().sort(function(a,b){return a.dias-b.dias||(b.fav?1:0)-(a.fav?1:0)||a.nome.localeCompare(b.nome)});
    bdAlert(list);
    var nfav=items.filter(function(x){return x.fav}).length;
    $("#bd-favcnt").textContent=nfav?"⭐ "+nfav+(nfav===1?" marcado":" marcados"):"Ninguém marcado ainda";
    $("#bd-ics").disabled=$("#bd-csv").disabled=!nfav;
    function pref(arr){return arr.slice().sort(function(a,b){return (b.fav?1:0)-(a.fav?1:0)||a.dias-b.dias})}
    sum.appendChild(sumCard("Hoje",pref(list.filter(function(x){return x.dias===0})),"Ninguém faz aniversário hoje.","hoje"));
    sum.appendChild(sumCard("Próximos 7 dias",pref(list.filter(function(x){return x.dias>0&&x.dias<=7})),"Nenhum nos próximos 7 dias.","semana"));
    sum.appendChild(sumCard("Próximos 30 dias",pref(list.filter(function(x){return x.dias>7&&x.dias<=30})),"Nenhum entre 8 e 30 dias.","mes"));
    $("#bd-clear").hidden=!items.length;
    $$("#bd-modo button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.m===bdModo))});
    if(!items.length){
      box.appendChild(h("div",{class:"empty",text:"Nenhum aniversário ainda. Importe o CSV do Facebook ou adicione um por um aqui em cima."}));
      $("#bnote").textContent="";return}
    var q=norm($("#bd-busca").value.trim()),mes=+$("#bd-mes").value,soFav=$("#bd-fav").checked;
    var shown=list.filter(function(x){return (!q||norm(x.nome).indexOf(q)>=0)&&(!mes||x.mes===mes)&&(!soFav||x.fav)});
    /* "Por mês": janeiro a dezembro, separado por dia; "Próximos": a partir de hoje */
    if(bdModo==="mes")shown.sort(function(a,b){return a.mes-b.mes||a.dia-b.dia||(b.fav?1:0)-(a.fav?1:0)||a.nome.localeCompare(b.nome)});
    /* atalhos dos meses com a quantidade de cada um */
    var chips=$("#bd-meses");chips.innerHTML="";
    var base=list.filter(function(x){return (!q||norm(x.nome).indexOf(q)>=0)&&(!soFav||x.fav)});
    [0].concat(MESES.map(function(m,i){return i+1})).forEach(function(n){
      var qt=n?base.filter(function(x){return x.mes===n}).length:base.length;
      var b=h("button",{type:"button",class:n===now.getMonth()+1?"agora":null,"aria-pressed":String(n===mes)},n?MESES[n-1].slice(0,3):"Todos",h("span",{text:String(qt)}));
      b.onclick=function(){$("#bd-mes").value=String(n);render()};
      chips.appendChild(b)});
    visiveis=shown;
    if(!shown.length){box.appendChild(h("p",{class:"empty",text:soFav&&!nfav?"Você ainda não marcou ninguém. Clique na ⭐ ao lado do nome.":"Ninguém com esse filtro."}))}
    var lastMes=null,lastDia=null;
    shown.forEach(function(x){
      var grupo=bdModo==="mes"?x.mes:x.mes+"-"+x.prox;
      if(grupo!==lastMes){lastMes=grupo;lastDia=null;
        var noMes=shown.filter(function(y){return y.mes===x.mes}).length;
        box.appendChild(h("h3",{class:"dayh"+(x.mes===now.getMonth()+1?" agora":"")},MESES[x.mes-1]+(bdModo!=="mes"&&x.prox!==now.getFullYear()?" "+x.prox:""),h("span",{class:"cnt",text:String(noMes)})))}
      var mesmoDia=lastDia===x.dia;lastDia=x.dia;
      var sem=new Date(x.prox,x.mes-1,x.dia).toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","");
      var a=idade(x),b=h("button",{type:"button",class:"ghost","aria-label":"Remover "+x.nome,text:"remover"});
      b.onclick=function(){remove(x.id)};
      var st=h("button",{type:"button",class:"star","aria-pressed":x.fav?"true":"false","aria-label":(x.fav?"Desmarcar ":"Marcar ")+x.nome,title:x.fav?"Desmarcar":"Marcar como importante",text:"★"});
      st.onclick=function(){toggleFav(x.id)};
      box.appendChild(h("div",{class:"bdrow"+(x.fav?" fav":"")+(mesmoDia?" mesmo":"")+(x.dias===0?" hojerow":"")},st,
        bdModo==="mes"?h("span",{class:"when dia"},mesmoDia?null:h("b",{text:dd(x.dia)}),mesmoDia?null:h("small",{text:sem})):h("span",{class:"when",text:dd(x.dia)+"/"+dd(x.mes)}),
        h("span",{class:"bdn"},fbLink(x,"who"),a?h("span",{class:"sub",text:" faz "+a}):null),
        h("span",{class:"count"+(x.dias===0?" hoje":x.dias<=7?" soon":""),text:countTxt(x)}),b))});
    var doMes=list.filter(function(x){return x.mes===now.getMonth()+1}).length;
    $("#bnote").textContent=items.length+" aniversários guardados · "+doMes+" em "+MESES[now.getMonth()].toLowerCase()+"."}
  var visiveis=[],bdModo="mes";
  try{bdModo=localStorage.getItem("rac-bd-modo")||"mes"}catch(e){}
  $$("#bd-modo button").forEach(function(b){b.onclick=function(){bdModo=b.dataset.m;try{localStorage.setItem("rac-bd-modo",bdModo)}catch(e){}render()}});
  function toggleFav(id){items.forEach(function(x){if(x.id===id)x.fav=!x.fav});lsWrite();render()}
  MESES.forEach(function(m,i){var o=document.createElement("option");o.value=i+1;o.textContent=m;$("#bd-mes").appendChild(o)});
  $("#bd-mes").addEventListener("change",render);
  $("#bd-fav").addEventListener("change",render);
  $("#bd-markall").addEventListener("click",function(){
    var ids={};visiveis.forEach(function(x){ids[x.id]=1});
    items.forEach(function(x){if(ids[x.id])x.fav=true});lsWrite();render()});

  /* Arquivos gerados no navegador: calendário .ics com alertas e lista .csv dos marcados */
  function baixar(nome,tipo,conteudo){
    var a=h("a",{href:URL.createObjectURL(new Blob([conteudo],{type:tipo})),download:nome});
    document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000)}
  function marcados(){return withDates().filter(function(x){return x.fav}).sort(function(a,b){return a.mes-b.mes||a.dia-b.dia})}
  function icsTxt(t){return String(t).replace(/([,;\\])/g,"\\$1").replace(/\n/g,"\\n")}
  $("#bd-ics").addEventListener("click",function(){
    var stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
    var L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Dia a Dia RAC//Aniversarios//PT-BR","CALSCALE:GREGORIAN","X-WR-CALNAME:Aniversários (Dia a Dia RAC)"];
    marcados().forEach(function(x){
      var nome=icsTxt(x.nome),uid="rac-"+norm(x.nome).replace(/[^a-z0-9]+/g,"-")+"-"+dd(x.mes)+dd(x.dia);
      L.push("BEGIN:VEVENT","UID:"+uid+"@diaadia-rac","DTSTAMP:"+stamp,
        "DTSTART;VALUE=DATE:"+x.prox+dd(x.mes)+dd(x.dia),"RRULE:FREQ=YEARLY","SUMMARY:🎂 Aniversário de "+nome,
        "DESCRIPTION:"+icsTxt((x.ano?"Nasceu em "+x.ano+"\n":"")+(x.link||"")),"TRANSP:TRANSPARENT",
        "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Amanhã é aniversário de "+nome,"TRIGGER:-PT15H","END:VALARM",
        "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Hoje é aniversário de "+nome,"TRIGGER:PT9H","END:VALARM",
        "END:VEVENT")});
    L.push("END:VCALENDAR");
    baixar("aniversarios-marcados.ics","text/calendar;charset=utf-8",L.join("\r\n")+"\r\n")});
  $("#bd-csv").addEventListener("click",function(){
    function q(v){return '"'+String(v).replace(/"/g,'""')+'"'}
    var out=["Nome,Ano,Mes,Dia,Perfil"].concat(marcados().map(function(x){return [q(x.nome),x.ano||"",x.mes,x.dia,q(x.link||"")].join(",")}));
    baixar("aniversarios-marcados.csv","text/csv;charset=utf-8","﻿"+out.join("\r\n"))});
  function lsRead(){try{return JSON.parse(localStorage.getItem(LS)||"[]")}catch(e){return[]}}
  function lsWrite(){if(SEM_TABELA){try{localStorage.setItem(LS,JSON.stringify(items))}catch(e){}}else pessoalGravar("aniversarios",items)}
  function bkey(x){return norm(x.nome)+"|"+x.dia+"|"+x.mes}
  function add(it){items.push(it);lsWrite();render()}
  function remove(id){items=items.filter(function(x){return x.id!==id});lsWrite();render()}
  $("#form").addEventListener("submit",function(e){
    e.preventDefault();
    var nome=$("#f-nome").value.trim(),dia=parseInt($("#f-dia").value,10),mes=parseInt(sel.value,10);
    if(!nome||!(dia>=1&&dia<=31))return;
    add({id:"b"+Date.now().toString(36),nome:nome,dia:dia,mes:mes});
    $("#f-nome").value="";$("#f-dia").value="";
  });
  $("#bd-busca").addEventListener("input",render);

  /* Importa o CSV do Facebook: "Name","Year","Month","Day","Link to Profile" */
  function parseCsv(text){
    var rows=[],row=[],f="",q=false;
    for(var i=0;i<text.length;i++){var c=text[i];
      if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
      else if(c==='"')q=true;
      else if(c===","){row.push(f);f=""}
      else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
      else f+=c}
    if(f||row.length){row.push(f);rows.push(row)}
    return rows.filter(function(r){return r.some(function(x){return x.trim()})})}
  function importCsv(text){
    var rows=parseCsv(text.replace(/^﻿/,""));
    if(!rows.length)throw new Error("arquivo vazio");
    var head=rows[0].map(function(x){return x.trim().toLowerCase()});
    function col(n){return head.indexOf(n)}
    var cN=col("name"),cY=col("year"),cM=col("month"),cD=col("day"),cL=col("link to profile");
    if(cN<0||cM<0||cD<0)throw new Error("não achei as colunas Name, Month e Day");
    var seen={},added=0,dup=0,bad=0;
    items.forEach(function(x){seen[bkey(x)]=1});
    rows.slice(1).forEach(function(r,i){
      var nome=(r[cN]||"").replace(/^['"\-\s]+|['"\s]+$/g,"").trim(),mes=parseInt(r[cM],10),dia=parseInt(r[cD],10),ano=parseInt(r[cY],10);
      if(!nome||!(mes>=1&&mes<=12)||!(dia>=1&&dia<=31)){bad++;return}
      var it={id:"fb"+Date.now().toString(36)+i,nome:nome,dia:dia,mes:mes};
      if(ano>1900&&ano<=now.getFullYear())it.ano=ano;
      var link=(r[cL]||"").trim();if(/^https:\/\/(www\.)?facebook\.com\//.test(link))it.link=link;
      var k=bkey(it);if(seen[k]){dup++;return}
      seen[k]=1;items.push(it);added++});
    lsWrite();render();
    return {added:added,dup:dup,bad:bad}}
  $("#bd-file").addEventListener("change",function(e){
    var f=e.target.files&&e.target.files[0],msg=$("#bd-imp");if(!f)return;
    var rd=new FileReader();
    rd.onload=function(){
      try{var r=importCsv(String(rd.result));
        msg.textContent="Importei "+r.added+(r.added===1?" aniversário":" aniversários")+(r.dup?" e pulei "+r.dup+(r.dup===1?" repetido":" repetidos"):"")+(r.bad?" ("+r.bad+(r.bad===1?" linha sem data)":" linhas sem data)"):"")+". Ficam guardados na sua conta."}
      catch(err){msg.textContent="Não consegui ler esse arquivo ("+err.message+"). Use o CSV de datas de nascimento exportado do Facebook."}
      e.target.value=""};
    rd.onerror=function(){msg.textContent="Não consegui abrir o arquivo."};
    rd.readAsText(f,"utf-8")});
  /* Apagar tudo pede uma segunda confirmação na própria página */
  var clearArmed=false;
  $("#bd-clear").addEventListener("click",function(){
    var b=$("#bd-clear");
    if(!clearArmed){clearArmed=true;b.textContent="Clique de novo para apagar os "+items.length;b.classList.add("danger");
      setTimeout(function(){clearArmed=false;b.textContent="Apagar todos";b.classList.remove("danger")},5000);return}
    clearArmed=false;b.textContent="Apagar todos";b.classList.remove("danger");
    items=[];lsWrite();render();$("#bd-imp").textContent="Lista apagada."});

  /* ===== Tela inicial: a visão do dia num lugar só ===== */
  var ICOS={
    alvo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
    link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 7 8.5-7"/></svg>',
    mba:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l9-4 9 4-9 4z"/><path d="M7 10.5V15c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.5M21 8v6"/></svg>',
    bola:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8.5"/><path d="M7.2 5.6c2 3.6 2 9.2 0 12.8M16.8 5.6c-2 3.6-2 9.2 0 12.8"/></svg>',
    carro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.2" fill="currentColor"/><circle cx="17" cy="20" r="1.2" fill="currentColor"/></svg>',
    jornal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5M8 16h3"/></svg>',
    bolo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21h16v-8H4zM4 16.5c2.6 1.6 5.4 1.6 8 0 2.6 1.6 5.4 1.6 8 0M12 13V9.5"/></svg>',
    mala:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4.5h6V7M3 13h18"/></svg>',
    livro:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h5"/></svg>',
    x:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'};
  /* cartões do Início: cada um tem o botão de recolher, e quem está recolhido fica guardado neste aparelho (rac-recolhidos) */
  var RECOLHIDOS="rac-recolhidos";
  function recolhidos(){try{return JSON.parse(localStorage.getItem(RECOLHIDOS)||"{}")||{}}catch(e){return {}}}
  function wCard(title,ico,cor,more,cls){
    var ic=h("span",{class:"ico",style:"--ic:"+cor});ic.innerHTML=ICOS[ico];
    var wh=h("div",{class:"wh"},ic,h("h2",{text:title}),more?h("a",{class:"more",href:more[0],text:more[1]}):null);
    var p=h("div",{class:"panel "+(cls||"")},wh);
    if(/^#?(inicio|rachoje)?$/.test(location.hash.split("/")[0])){
      var b=h("button",{type:"button",class:"recolher"});
      function marcar(r){p.classList.toggle("recolhido",r);b.setAttribute("aria-expanded",String(!r));b.setAttribute("aria-label",(r?"Mostrar ":"Recolher ")+title);b.title=r?"Mostrar":"Recolher";b.textContent=r?"▸":"▾"}
      b.onclick=function(){var m=recolhidos(),r=!p.classList.contains("recolhido");if(r)m[title]=1;else delete m[title];try{localStorage.setItem(RECOLHIDOS,JSON.stringify(m))}catch(e){}marcar(r);document.dispatchEvent(new Event("rac-recolher"))};
      wh.appendChild(b);marcar(!!recolhidos()[title])}
    return p}
  function quando(d){return new Date(d).toLocaleString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).replace(",","")}
  function saudacao(){var hr=new Date().getHours();return hr<5?"Boa noite":hr<12?"Bom dia":hr<18?"Boa tarde":"Boa noite"}
  var relogio=null,TEMPO_HOJE=null;
  /* ===== RAC Intelligence: a única porta do site para a IA (função rac-ia; docs/rac-intelligence.md) =====
     IA_LIGADA mostra os botões "Ler com IA" e o painel do Sistema (a função e as tabelas já existem).
     O modo DEMO ou REAL é decidido só no servidor, por casa, por ação e por papel (o site nunca manda o modo nem o troca):
     os textos seguem o modo que veio na resposta. Resposta DEMO aparece só numa prévia de leitura e nunca chega ao que salva. */
  var IA_LIGADA=true;
  function iaLigada(){return IA_LIGADA}
  function iaNovaChave(){try{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}return "k"+Date.now().toString(36)+Math.random().toString(36).slice(2,14)}
  /* uma chamada = uma chave de idempotência nova; quem chama nunca repete sozinho. A Newsletter manda a chave da edição
     (data + notícias): o servidor recusa a mesma chave de novo, então a mesma edição nunca é paga duas vezes */
  function racIA(modulo,acao,entrada,contexto,chave){
    var corpo={versao:1,modulo:modulo,acao:acao,idempotencia:chave||iaNovaChave(),entrada:entrada,contexto:contexto||{}};
    var fim=atuTarefa("leitura com IA");
    return SB.functions.invoke("rac-ia",{body:corpo}).then(function(r){fim();return r},function(e){fim();throw e}).then(function(r){
      if(!r.error)return r.data;
      var c=r.error.context;
      return (c&&c.json?c.json().catch(function(){return null}):Promise.resolve(null)).then(function(j){
        if(j&&j.versao===1)return j;
        return {ok:false,versao:1,modo:"DEMO",mensagem:"Não consegui falar com o RAC Intelligence.",avisos:[],erro:{codigo:"rede",mensagem:String(r.error.message||"")}}})})}
  /* foto reduzida no aparelho (até 1568 px no lado maior, JPEG): menos tokens e menos dados */
  function iaFoto(arq){return new Promise(function(ok,nao){
    var url=URL.createObjectURL(arq),im=new Image();
    im.onload=function(){var e=Math.min(1,1568/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*e)),a=Math.max(1,Math.round(im.naturalHeight*e));
      var cv=document.createElement("canvas");cv.width=w;cv.height=a;cv.getContext("2d").drawImage(im,0,0,w,a);URL.revokeObjectURL(url);
      var d=cv.toDataURL("image/jpeg",0.85);ok({tipo:"image/jpeg",base64:d.slice(d.indexOf(",")+1)})};
    im.onerror=function(){URL.revokeObjectURL(url);nao(new Error("não consegui abrir a foto "+arq.name))};im.src=url})}
  /* prévia só de leitura de uma resposta DEMO: sem botão de salvar e sem passar por nenhuma tela que salva */
  function iaPrevia(r){
    var res=r.resultado||{},ul=h("ul",{class:"wl"});
    function val(v){if(v==null)return "—";if(Array.isArray(v))return v.map(function(x){return x&&typeof x==="object"?Object.keys(x).map(function(k){return x[k]==null?"—":x[k]}).join(" · "):String(x)}).join(" | ")||"—";return String(v)}
    Object.keys(res).filter(function(k){return k!=="_demo"}).forEach(function(k){ul.appendChild(h("li",null,h("span",{class:"grow"},h("b",{text:k}),h("span",{class:"sub",text:val(res[k])}))))});
    return h("div",{class:"iaprevia",role:"note"},h("p",{class:"iademo",text:"DEMONSTRAÇÃO · resposta simulada, não veio do Claude e não pode ser salva."}),
      r.mensagem?h("p",{class:"sub",text:String(r.mensagem).replace(/^DEMONSTRAÇÃO:[^.]*\.[^.]*\.\s*/,"")}):null,ul,
      (r.avisos||[]).length?h("p",{class:"sub",text:r.avisos.join(" ")}):null)}
  /* botão "Ler com IA" de um módulo: fotos e texto opcionais; real(resultado) só recebe resposta REAL sem _demo */
  /* o.arquivos (opcional): a tela já tem os seus campos de foto (ex.: painel e bomba do abastecimento) e o botão usa esses;
     o.demo (opcional): texto que substitui a prévia simulada quando a resposta é DEMONSTRAÇÃO */
  function iaBotao(o){
    var fotos=o.arquivos?null:h("input",{type:"file",accept:"image/*",multiple:"","aria-label":"Fotos para a IA ler"}),texto=o.texto?h("input",{type:"text",placeholder:o.texto,"aria-label":"Texto para a IA ler"}):null;
    var b=h("button",{type:"button",class:"ghostbtn pri",text:"✨ Ler com IA"}),st=h("p",{class:"sub",role:"status"}),previa=h("div");
    b.onclick=function(){
      if(b.disabled)return;
      var arqs=(o.arquivos?o.arquivos():[].slice.call(fotos.files||[])).slice(0,4),t=texto?texto.value.trim():"";
      if(!arqs.length&&!t){st.textContent="Escolha uma foto"+(texto?" ou escreva o texto":"")+".";return}
      b.disabled=true;st.textContent="Lendo com a IA…";previa.innerHTML="";
      Promise.all(arqs.map(iaFoto)).then(function(imgs){return racIA(o.modulo,o.acao,{texto:t,imagens:imgs},o.contexto?o.contexto():{})}).then(function(r){
        b.disabled=false;
        /* o.demo (opcional): a tela não mostra os valores simulados (ex.: km 0, litros 1), só o aviso de que nada foi lido */
        if(r&&r.ok&&r.modo==="DEMO"&&o.demo){st.textContent="";previa.appendChild(h("p",{class:"iademo",role:"note",text:o.demo}));return}
        if(r&&r.ok&&r.modo==="DEMO"){st.textContent="DEMONSTRAÇÃO: resposta simulada, nada foi cobrado nem salvo. Para lançar de verdade, use o jeito manual abaixo.";previa.appendChild(iaPrevia(r));return}
        if(r&&r.ok&&r.modo==="REAL"&&r.resultado&&!r.resultado._demo){
          var c=r.consumo&&r.consumo.mes;
          st.textContent="REAL · lido pelo Claude, usou o orçamento de IA da casa. Confira abaixo antes de salvar: nada foi gravado ainda."+((r.avisos||[]).length?" "+r.avisos.join(" "):"")+(c&&c.alerta?" ⚠ A IA já usou "+c.percentual+"% do limite do mês.":"");
          o.real(r.resultado,r);return}
        st.textContent=(r&&r.mensagem||"A IA não respondeu.")+(r&&r.estado==="incerto"&&r.id?" Id da chamada: "+r.id+".":"")+" O jeito manual continua aqui embaixo.";
      }).catch(function(e){b.disabled=false;st.textContent="Não consegui ler: "+e.message;logErro("rac-ia",e)})};
    return h("div",{class:"iabox"},h("p",{class:"sub",text:"Ler com IA: tire ou escolha as fotos"+(texto?" (ou escreva)":"")+" e toque no botão. A resposta diz o modo: DEMONSTRAÇÃO é simulada, não consome orçamento e não pode ser salva; REAL é lida pelo Claude, usa o orçamento da casa e você confere tudo antes de salvar."}),
      h("div",{class:"vfil"},fotos,texto,b),st,previa)}

  /* ===== Briefing falado: o resumo do dia lido em voz alta (Web Speech API, funciona no iPhone depois de um toque) ===== */
  function briefingBtn(){
    if(!("speechSynthesis" in window))return null;
    var b=h("button",{type:"button",class:"ghostbtn falar",text:"🔊 Ouvir o resumo do dia"});
    b.onclick=function(){
      if(speechSynthesis.speaking){speechSynthesis.cancel();b.textContent="🔊 Ouvir o resumo do dia";return}
      b.textContent="Preparando…";
      briefingTexto().then(function(t){
        var u=new SpeechSynthesisUtterance(t),vs=speechSynthesis.getVoices().filter(function(v){return /^pt(-|_)BR/i.test(v.lang)});
        u.lang="pt-BR";if(vs.length)u.voice=vs.filter(function(v){return /Luciana|Francisca|Google|Felipe/i.test(v.name)})[0]||vs[0];u.rate=1.02;
        u.onend=u.onerror=function(){b.textContent="🔊 Ouvir o resumo do dia"};
        speechSynthesis.cancel();speechSynthesis.speak(u);b.textContent="■ Parar"})
        .catch(function(e){b.textContent="🔊 Ouvir o resumo do dia";logErro("briefing",e)})};
    return b}
  function briefingTexto(){
    var agora=new Date(),hoje=hojeISO(),partes=[saudacao()+", Rayner. Hoje é "+agora.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})+"."];
    var pTempo=TEMPO_HOJE?Promise.resolve(TEMPO_HOJE):getJson("https://api.open-meteo.com/v1/forecast?latitude=-23.50&longitude=-47.46&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,precipitation&timezone=America%2FSao_Paulo&forecast_days=2").catch(function(){return null});
    /* o que se fala é a mesma seleção do cartão Próxima melhor ação; só urgente e importante viram "para hoje" (informativo não é tarefa) */
    var pAcoes=precisa(["sistema"]).then(function(){return proximasSelecao()}).then(function(s){return s.mostrados.filter(function(x){return x.nivel!=="informativo"})}).catch(function(){return []});
    var pJogo=getJson("https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=119&date="+hoje+"&hydrate=team").catch(function(){return null});
    return Promise.all([pTempo,pAcoes,pJogo]).then(function(r){
      var d=r[0];if(d){partes.push("Em Sorocaba faz "+Math.round(d.current.temperature_2m)+" graus, "+WXTXT[wxKind(d.current.weather_code)]+", com máxima de "+Math.round(d.daily.temperature_2m_max[0])+" e mínima de "+Math.round(d.daily.temperature_2m_min[0])+".");
        var c=NUCLEO.chuvaAviso(d.hourly,d.current.time);if(c)partes.push(c.texto.replace(/\(até (\d+)%.*\)/,"(chance de até $1 por cento)").replace(/~/g,""))}
      var a=r[1].slice(0,4);if(a.length)partes.push("Para hoje: "+a.map(function(x){return (x.cid?"Follow-up: ":"")+x.titulo+", "+x.motivo.split(" · ")[0]}).join(". ")+".");
      else partes.push("Tudo em dia. Nenhuma ação urgente agora.");
      var niver=(typeof withDates==="function"&&isOwner()?withDates():[]).filter(function(x){return x.dias===0});if(niver.length)partes.push("Hoje é aniversário de "+niver.map(function(x){return x.nome}).join(", ")+".");
      var j=r[2]&&r[2].dates&&r[2].dates[0]&&r[2].dates[0].games[0];
      if(j){var casa=j.teams.home.team.id===119,adv=(casa?j.teams.away:j.teams.home).team.teamName||(casa?j.teams.away:j.teams.home).team.name;
        partes.push("Os Dodgers jogam hoje "+(casa?"em casa contra ":"fora contra ")+"os "+adv+", às "+new Date(j.gameDate).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}).replace(":00","").replace(":"," e ")+" de Brasília.")}
      partes.push(new Date().getHours()<12?"Tenha um ótimo dia!":"É isso por agora.");
      return partes.join(" ")})}
  /* os cartões do Início, na ordem e com o que o dono escolheu em Ajustes → Hoje e Início (NUCLEO.CRT_INICIO, pessoal.cartoes.inicio); padrão = a ordem de sempre.
     Só o dono abre o Início (a casa vai ao Mercado em route()); cartão oculto nem é montado, então não busca o dado dele. */
  var INI_CARTOES={proxima:function(){return wLazy(["sistema"],"wProxima")},email:function(){return wEmail()},agenda:function(){return wLazy(["sistema"],"wAgenda")},
    newsletter:function(){return wLazy(["newsletter"],"wNewsletter")},conexoes:function(){return wLazy(["conexoes"],"wConexoes")},esportes:function(){return wLazy(["esportes"],"wEsportes")},
    noticias:function(){return wNoticias()},x:function(){return wX()},mercado:function(){return wMercado()},mba:function(){return wLazy(["mba"],"wMba")},aniversarios:function(){return wAniv()},estudos:function(){return wEstudos()}};
  function iniCartoes(){var vis=NUCLEO.crtVisiveis(NUCLEO.crtLer(PESSOAL.cartoes).inicio),l=[];
    vis.forEach(function(k){try{var el=INI_CARTOES[k]&&INI_CARTOES[k]();if(el)l.push(el)}catch(e){logErro("início",e)}});
    if(!l.length)l.push(h("div",{class:"panel"},h("p",{class:"empty",text:"Todos os cartões do Início estão ocultos."}),h("a",{class:"ghostbtn",href:"#ajustes/inicio",text:"Escolher os cartões"})));   /* o Início não carrega o kit */
    return l}
  function renderInicio(){
    var root=$("#inicio-view");root.innerHTML="";
    var clock=h("div",{class:"clock"}),wx=h("p",{class:"sub",text:"Sorocaba"});
    function tick(){clock.textContent=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
    tick();clearInterval(relogio);relogio=setInterval(tick,15000);
    root.appendChild(h("div",{class:"home"},
      h("div",{class:"hi"},h("div",null,h("h2",{text:saudacao()+", Rayner"}),briefingBtn(),h("p",{class:"sub",text:new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})})),h("div",null,clock,wx)),
      h("div",{class:"hgrid"},iniCartoes())));
    /* dia de aula do MBA: aviso no topo, que vira "ao vivo agora" 15 minutos antes (confere a cada minuto enquanto o Início está aberto) */
    if(isOwner())precisa(["mba"]).then(function(){var g=root.querySelector(".hgrid"),atual=null;
      function olhar(){if(!g.isConnected){clearInterval(t);return}var n=mbaAvisoAula();if(atual)atual.remove();atual=n;if(n)g.parentNode.insertBefore(n,g)}
      var t=setInterval(olhar,60e3);olhar()}).catch(function(){});
    getJson("https://api.open-meteo.com/v1/forecast?latitude=-23.50&longitude=-47.46&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,precipitation&timezone=America%2FSao_Paulo&forecast_days=2").then(function(d){
      TEMPO_HOJE=d;
      wx.textContent=Math.round(d.current.temperature_2m)+"° agora em Sorocaba · "+WXTXT[wxKind(d.current.weather_code)]+" · máx. "+Math.round(d.daily.temperature_2m_max[0])+"°, mín. "+Math.round(d.daily.temperature_2m_min[0])+"°";
      /* aviso de chuva nas próximas 12 horas, em cima dos cartões */
      var c=NUCLEO.chuvaAviso(d.hourly,d.current.time);if(!c)return;
      var g=root.querySelector(".hgrid");if(g)g.parentNode.insertBefore(h("div",{class:"chuva",role:"status"},h("b",{text:"☔ "+c.texto}),h("span",{class:"sub",text:c.agora?"Se for sair, leve o guarda-chuva.":"Bom saber antes de sair."})),g)}).catch(function(){})}

  /* E-mail: o cartão é do RAC Inbox (js/inbox.js, inboxCartao): contas, não lidas, estado, Atualizar e Abrir vêm do Inbox. As duas contas do Gmail (identidades abaixo) continuam
     identificadas, como "Fora do Inbox", até o Gmail ter conexão no Inbox; a leitura direta do Gmail neste cartão foi removida (não há dois sistemas de e-mail em paralelo). */
  var EMAILS_PADRAO=[{n:"Rayner Carvalho",u:"https://mail.google.com/mail/u/0/#inbox"},{n:"Raynim Carvalho",u:"https://mail.google.com/mail/u/1/#inbox"}];
  function emailGmailIdentidades(){return (PESSOAL.emails||EMAILS_PADRAO).filter(function(c){return /mail\.google\.com/.test(c.u)}).map(function(c){var n={"Gmail 1":"Rayner Carvalho","Gmail 2":"Raynim Carvalho"}[c.n];return n?Object.assign({},c,{n:n}):c})}
  function wEmail(){
    var p=wCard("E-mail","mail","#D93F2F",["#inbox","abrir o Inbox"]),contas=emailGmailIdentidades(),ul=h("div");
    p.appendChild(ul);
    precisa(["inbox"]).then(function(){inboxCartao(ul,contas)})
      .catch(function(e){ul.innerHTML="";ul.appendChild(h("p",{class:"sub",text:"Não consegui carregar o Inbox agora ("+e.message+")."}));ul.appendChild(h("a",{class:"ghostbtn",href:"#inbox",text:"Abrir o Inbox"}));logErro("módulo",e)});
    if(contas.length){
      var ed=h("button",{type:"button",class:"ghostbtn",text:"Dar nomes às contas do Gmail"});
      ed.onclick=function(){
        var f=h("div",{class:"wform"});
        var ins=contas.map(function(c){var a=h("input",{type:"text",value:c.n,"aria-label":"Nome da conta"}),b=h("input",{type:"text",value:c.e||"",placeholder:"endereço (opcional)","aria-label":"Endereço"});f.appendChild(h("div",{class:"two"},a,b));return [a,b]});
        var ok=h("button",{type:"button",text:"Salvar"});
        ok.onclick=function(){pessoalGravar("emails",contas.map(function(c,i){return {n:ins[i][0].value.trim()||c.n,e:ins[i][1].value.trim(),u:c.u}}));renderInicio()};
        f.appendChild(ok);ul.replaceWith(f);ed.remove()};
      p.appendChild(ed)}
    return p}

  /* ===== Gmail: lê a caixa de entrada direto do navegador (Google Identity Services + Gmail API, só leitura).
     Nada passa por servidor nosso; o acesso dura 1 hora e fica só neste aparelho. ===== */
  var GOOGLE_CLIENT_ID="266486773468-3nndrpaqv0q25ea3s3llpjv5ibvav20l.apps.googleusercontent.com";
  var GSI_JS="https://accounts.google.com/gsi/client",GM_SCOPE="https://www.googleapis.com/auth/gmail.readonly";
  function carregarScript(src){return new Promise(function(res,rej){if(document.querySelector('script[src="'+src+'"]')){res();return}
    var sc=document.createElement("script"),h=NUCLEO.SRI_LIBS[src];if(h){sc.integrity=h;sc.crossOrigin="anonymous"}sc.src=src;sc.onload=res;sc.onerror=function(){rej(new Error("não carregou "+src))};document.head.appendChild(sc)})}
  if(GOOGLE_CLIENT_ID)carregarScript(GSI_JS).catch(function(){});
  function gmToken(slot){try{var t=JSON.parse(localStorage.getItem("rac-gm-"+slot)||"null");return t&&t.exp>Date.now()+60000?t.tk:null}catch(e){return null}}
  function gmApi(tk,path){return fetch("https://gmail.googleapis.com/gmail/v1/users/me/"+path,{headers:{Authorization:"Bearer "+tk}}).then(function(r){
    if(r.status===401)throw new Error("expirou");if(!r.ok)throw new Error("Gmail respondeu "+r.status);return r.json()})}
  /* Pede o acesso (precisa de um toque: o Google abre uma janelinha) */
  function gmConectar(slot,email){
    return carregarScript(GSI_JS).then(function(){return new Promise(function(res,rej){
      var cli=google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:GM_SCOPE,login_hint:email||undefined,
        callback:function(r){if(r.error){rej(new Error(r.error));return}
          try{localStorage.setItem("rac-gm-"+slot,JSON.stringify({tk:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}))}catch(e){}
          res(r.access_token)},
        error_callback:function(e){rej(new Error(e&&e.type==="popup_closed"?"janela fechada":"não abriu a janela do Google"))}});
      cli.requestAccessToken({prompt:email?"":"select_account"})})})}
  function cab(m,n){var x=(m.payload&&m.payload.headers||[]).filter(function(y){return y.name.toLowerCase()===n})[0];return x?x.value:""}
  /* as contas do Gmail do cartão de e-mail (slot g0, g1…) e uma busca nelas: {conta, slot, i, semAcesso|erro, msgs:[{id, thread, de, assunto, trecho, data, u}]} */
  function gmContas(){return (PESSOAL.emails||EMAILS_PADRAO).filter(function(c){return /mail\.google\.com/.test(c.u)})}
  function gmTexto(t){var d=document.createElement("textarea");d.innerHTML=t||"";return d.value}
  function gmBuscar(q,max){
    return Promise.all(gmContas().map(function(c,i){var slot="g"+i,tk=gmToken(slot),o={conta:c.n,email:c.e||"",slot:slot,i:i,msgs:[]};if(!tk){o.semAcesso=true;return o}
      return gmApi(tk,"messages?maxResults="+(max||60)+"&q="+encodeURIComponent(q)).then(function(l){
        return Promise.all((l.messages||[]).map(function(m){return gmApi(tk,"messages/"+m.id+"?format=metadata&metadataHeaders=From&metadataHeaders=Subject")}))})
        .then(function(ms){o.msgs=ms.map(function(m){return {id:m.id,thread:m.threadId,de:cab(m,"from"),assunto:cab(m,"subject"),trecho:gmTexto(m.snippet),data:new Date(+m.internalDate).toISOString().slice(0,10),u:i}});return o})
        .catch(function(e){if(/expirou/.test(e.message)){o.semAcesso=true;try{localStorage.removeItem("rac-gm-"+slot)}catch(x){}}else o.erro=e.message;return o})}))}
  function gmLinkMsg(m){return "https://mail.google.com/mail/u/"+m.u+"/#all/"+m.thread}
  /* botões "Conectar" para as contas sem acesso agora (o Google pede um toque) */
  function gmBotoesConectar(res,depois){return res.filter(function(r){return r.semAcesso}).map(function(r){
    var b=h("button",{type:"button",class:"ghostbtn",text:"Conectar "+r.conta});b.onclick=function(){b.disabled=true;gmConectar(r.slot,r.email).then(depois,function(e){b.disabled=false;b.textContent="Não conectou ("+e.message+")"})};return b})}

  /* Esportes: os times em temporada primeiro (último resultado, campanha e próximo jogo); a MLB mostra jogos só quando há jogo
     nos próximos 10 dias, e fora disso o mercado de inverno dos Dodgers; no fim, as últimas notícias de Lakers e Packers */
  function wEsportes(){
    var p=wCard("Esportes","bola","#005A9C",["#esportes","ver tudo"]);
    var ul=h("ul",{class:"wl wtimes"},h("li",null,h("span",{class:"sub",text:"Carregando os jogos…"})));
    p.appendChild(h("div",{class:"cat",text:"Meus times"}));p.appendChild(ul);
    var mlbCat=h("div",{class:"cat",text:"MLB",hidden:""}),mlb=h("ul",{class:"wl rumores",hidden:""});p.appendChild(mlbCat);p.appendChild(mlb);
    var notCat=h("div",{class:"cat",text:"Últimas notícias",hidden:""}),nots=h("ul",{class:"wl rumores",hidden:""});p.appendChild(notCat);p.appendChild(nots);
    var hoje=Date.now(),dia=function(n){return new Date(hoje+n*864e5).toISOString().slice(0,10)},ini=dia(-21),fim=dia(45);
    function curto(n){var w=n.split(" ");return /^(Sox|Jays)$/.test(w[w.length-1])?w.slice(-2).join(" "):w[w.length-1]}
    function placar(g){
      var a=g.away,b=g.home,fim=g.state==="post";
      function lado(t){return h("span",{class:"tn"+(fim&&t.winner?" win":"")},logoImg(t.id,"sm"),curto(t.name)+(g.state!=="pre"?" "+t.score:""))}
      return h("li",null,h("span",{class:"grow"},h("a",{href:g.detail},lado(a)," × ",lado(b)),
        h("span",{class:"sub",text:[g.label,g.state==="live"?"ao vivo":g.state==="pre"?quando(g.date):new Date(g.date).toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"})].filter(Boolean).join(" · ")})))}
    function dm(d){return new Date(d).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}
    function noticia(t,link,data,quem){return h("li",null,h("span",{class:"grow"},h("a",{class:"link",href:link,target:"_blank",rel:"noopener",text:t}),h("span",{class:"sub",text:quem+" · "+dm(data)})))}
    function mostrar(cat,l){cat.hidden=false;l.hidden=false}
    /* MLB: com jogo nos próximos 10 dias, os placares dos últimos 2 dias e o próximo; sem jogo, a temporada acabou e entra o mercado */
    mlbSched("startDate="+dia(-2)+"&endDate="+dia(10)).then(function(gs){
      var prox=gs.filter(function(g){return g.state!=="post"});
      if(prox.length){var fin=gs.filter(function(g){return g.state==="post"}).reverse().slice(0,2);fin.concat(prox.slice(0,1)).forEach(function(g){mlb.appendChild(placar(g))});mostrar(mlbCat,mlb);return}
      mlbCat.textContent="Dodgers no mercado de inverno";
      return getJson("rumores.json?v="+Math.floor(hoje/36e5)).then(function(d){
        /* primeiro as manchetes que são dos Dodgers mesmo (o feed do time traz também matérias de outros times que citam os Dodgers) */
        var l=(d.dodgers&&d.dodgers.length?d.dodgers:d.liga||[]).map(function(r,i){return [r,(/Dodgers/.test(r.t)&&!/Podcast/i.test(r.t)?0:(r.tags||[]).length<=4?1:2)*1e3+i]});
        l.sort(function(a,b){return a[1]-b[1]}).slice(0,3).map(function(x){return x[0]}).forEach(function(r){mlb.appendChild(noticia(r.t,r.link,r.data,"MLB Trade Rumors"))})},function(){})
        .then(function(){mlb.appendChild(h("li",null,h("a",{class:"link",href:"#esportes/beisebol",text:"Mercado da liga, prêmios e datas da próxima temporada ›"})));mostrar(mlbCat,mlb)})
    }).catch(function(){});
    function linha(nome,logo,href,gs,meu,soComJogo,t){
      var fin=gs.filter(function(g){return g.state==="post"}),nx=gs.filter(function(g){return g.state!=="post"})[0],u=fin[fin.length-1];
      if(soComJogo&&!nx)return null;
      var txt="Sem jogos recentes";
      if(u){var eu=meu(u.away)?u.away:u.home,ele=eu===u.away?u.home:u.away;
        txt=(eu.winner?"V ":"D ")+eu.score+"–"+ele.score+(eu===u.away?" em ":" vs ")+(ele.abbr||ele.name)}
      var camp=t?[t.recordSummary?t.recordSummary.replace("-","–"):"",standingPt(t.standingSummary)].filter(Boolean).join(", "):"";
      var li=h("li",null,img(logo,"lg"),h("span",{class:"grow"},h("a",{href:href,text:nome}),h("span",{class:"sub",text:txt+(camp?" · "+camp:"")})),
        h("span",{class:"end"},nx?h("a",{href:nx.detail,text:nx.state==="live"?"Ao vivo":quando(nx.date)}):h("span",{class:"sub",text:"sem próximo jogo"})));
      li.prox=nx?(nx.state==="live"?"0":nx.date):"9";if(u)li.ult={t:nome+": "+txt,date:u.date,href:href,logo:logo};return li}
    var times=[];
    Promise.all([
      mlbSched("teamId=119&startDate="+ini+"&endDate="+fim).then(function(gs){return linha("Dodgers",logoUrl(119),"#esportes/beisebol/dodgers",gs,function(t){return t.id===119},true)}).catch(function(){return null}),
      espnSchedule("nba").then(function(d){times.push(["nba","Lakers",d.team]);return linha("Lakers",espnLogo("nba",d.team),"#esportes/basquete",d.games,function(t){return t.abbr===d.team.abbreviation},false,d.team)}).catch(function(){return null}),
      espnSchedule("nfl").then(function(d){times.push(["nfl","Packers",d.team]);return linha("Packers",espnLogo("nfl",d.team),"#esportes/futebol-americano",d.games,function(t){return t.abbr===d.team.abbreviation},false,d.team)}).catch(function(){return null})
    ]).then(function(r){ul.innerHTML="";
      /* quem joga antes aparece primeiro */
      r.filter(Boolean).sort(function(a,b){return a.prox.localeCompare(b.prox)}).forEach(function(li){ul.appendChild(li)});
      /* o resultado de ontem de cada time vai para o "O que mudou desde ontem" do Hoje (só exibição; sem dado de ontem, nada) */
      if(typeof hjMudouAdd==="function"){var ontE=NUCLEO.somaDiasISO(hojeISO(),-1);hjMudouAdd("esportes",r.filter(function(li){return li&&li.ult&&new Date(li.ult.date).toLocaleDateString("sv-SE",{timeZone:"America/Sao_Paulo"})===ontE}).map(function(li){return {texto:li.ult.t+" (ontem)",href:li.ult.href,logo:li.ult.logo}}))}
      if(!ul.children.length)ul.appendChild(h("li",null,h("span",{class:"sub",text:"Não consegui carregar os jogos agora."})));
      return Promise.all(times.map(function(x){return espn(x[0],"/news?team="+x[2].id+"&limit=3").then(function(d){return (d.articles||[]).map(function(a){return {t:a.headline,link:a.links&&a.links.web&&a.links.web.href,data:a.published,quem:x[1]}})},function(){return []})}))
    }).then(function(ls){var l=[].concat.apply([],ls||[]).filter(function(a){return a.link&&a.data}).sort(function(a,b){return b.data.localeCompare(a.data)}).slice(0,4);
      if(!l.length)return;l.forEach(function(a){nots.appendChild(noticia(a.t,a.link,a.data,a.quem+" · ESPN"))});mostrar(notCat,nots)}).catch(function(){});
    return p}

  /* Mercado do mês */
  function wMercado(){
    var p=wCard("Mercado do mês","carro","#0E8A6A",["#mercado","abrir"]),b=h("div",null,h("p",{class:"sub",text:"Carregando…"}));p.appendChild(b);
    window.RACmercado.resumo().then(function(r){var M=window.RACmercado.money;b.innerHTML="";
      b.appendChild(h("p",{class:"wbig",text:M(r.total)}));
      b.appendChild(h("p",{class:"sub",text:r.compras+(r.compras===1?" compra":" compras")+" em "+r.mes}));
      if(r.ultima)b.appendChild(h("ul",{class:"wl"},h("li",null,h("span",{class:"grow"},h("b",{text:"Última compra: "+r.ultima.mercado}),h("span",{class:"sub",text:r.ultima.data+" · "+r.ultima.itens+" itens"})),h("span",{class:"end",text:M(r.ultima.total)}))))
    }).catch(function(){b.innerHTML="";b.appendChild(h("p",{class:"sub",text:"Não consegui carregar o mercado agora."}))});
    return p}

  /* MBA: aulas, progresso, links e parte financeira (preenchidos por você, guardados na sua conta) */
  function proxVenc(dia){if(!dia)return null;var t=new Date(),d=new Date(t.getFullYear(),t.getMonth(),dia);if(d<new Date(t.getFullYear(),t.getMonth(),t.getDate()))d=new Date(t.getFullYear(),t.getMonth()+1,dia);return d}
  function num2(v){var s=String(v||"").replace(/[R$\s]/g,"");if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,"").replace(",",".");return parseFloat(s)||0}
  /* moeda: BRL é o mesmo brl de cima (eram duas funções idênticas, Fase 2 · A2) */
  var BRL=brl;

  /* Notícias de Sorocaba (noticias.json, atualizado pelo robô do GitHub a cada 3 horas) */
  function wNoticias(){
    var p=wCard("Notícias de Sorocaba","jornal","#C2410C",null),ul=h("ul",{class:"wl"},h("li",null,h("span",{class:"sub",text:"Carregando…"})));p.appendChild(ul);
    getJson("noticias.json?v="+Date.now()).then(function(d){ul.innerHTML="";
      (d.noticias||[]).slice(0,7).forEach(function(n){ul.appendChild(h("li",null,h("span",{class:"grow"},h("a",{href:n.u,target:"_blank",rel:"noopener",text:n.t}),h("span",{class:"sub",text:n.f+" · "+new Date(n.d).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}))))});
      if(!ul.children.length)ul.appendChild(h("li",null,h("span",{class:"sub",text:"Nenhuma notícia nas últimas horas."})))
    }).catch(function(){ul.innerHTML="";ul.appendChild(h("li",null,h("span",{class:"sub",text:"As notícias ainda não foram coletadas."})))});
    return p}

  function wAniv(){
    var p=wCard("Aniversários","bolo","#D6283B",["#aniversarios","ver todos"],"w3");
    var l=withDates().sort(function(a,b){return a.dias-b.dias||(b.fav?1:0)-(a.fav?1:0)}).slice(0,5);
    if(!l.length){p.appendChild(h("p",{class:"sub",text:"Nenhum aniversário cadastrado ainda."}));return p}
    p.appendChild(h("ul",{class:"wl"},l.map(function(x){return h("li",null,h("span",{class:"grow"},h("b",{text:(x.fav?"⭐ ":"")+x.nome}),h("span",{class:"sub",text:dd(x.dia)+"/"+dd(x.mes)})),h("span",{class:"end",text:countTxt(x)}))})));
    return p}

  function wVagas(){
    var p=wCard("Vagas","mala","#2E8BD8",["#vagas","ver todas"]),b=h("div",null,h("p",{class:"sub",text:"Carregando…"}));p.appendChild(b);
    vgPronto.then(function(){b.innerHTML="";
      var l=VG.all.filter(function(v){return !vgHidden[v.id]}),novas=l.filter(function(v){return v.d<=3});
      b.appendChild(h("p",{class:"sub",text:l.length+" vagas abertas · "+novas.length+(novas.length===1?" nova":" novas")+" nos últimos 3 dias"}));
      b.appendChild(h("ul",{class:"wl"},l.slice(0,4).map(function(v){return h("li",null,h("span",{class:"grow"},h("a",{href:vgLink(v)[0],target:"_blank",rel:"noopener",text:v.t}),h("span",{class:"sub",text:(v.e||"Empresa não informada")+" · "+v.m})),v.d<=3?h("span",{class:"vp new",text:"Nova"}):null)})))
    }).catch(function(){b.innerHTML="";b.appendChild(h("p",{class:"sub",text:"Não consegui carregar as vagas agora."}))});
    return p}

  function wX(){
    var p=wCard("Perfis no X","x","#1F2328",["#x","abrir"],"w3");
    p.appendChild(h("ul",{class:"wl"},xCats().filter(function(c){return c.h.length}).map(function(c){return h("li",null,catIco(c),h("span",{class:"grow"},h("a",{href:"#x/"+c.k,text:c.n})),x36link(c.h,"36h","ghostbtn"))})));
    return p}

  /* ===== Sistema: registro de falhas, sincronização, backup, agenda e busca ===== */
  var SIS={erros:[],conflitos:{},falhaSinc:null,ultimaSinc:null,semTabelaErros:false,n:0,versao:{}};
  try{SIS.erros=JSON.parse(localStorage.getItem("rac-erros")||"[]")}catch(e){}
  /* toda falha fica guardada (neste aparelho e na conta) e aparece na página Sistema */
  function logErro(origem,e,detalhe){
    var msg=String((e&&e.message)||e||"").slice(0,500);if(!msg||/ResizeObserver|^Script error/.test(msg))return;
    SIS.erros.unshift({quando:new Date().toISOString(),origem:origem,mensagem:msg});SIS.erros=SIS.erros.slice(0,40);
    try{localStorage.setItem("rac-erros",JSON.stringify(SIS.erros))}catch(x){}
    /* o aparelho da Fernanda também avisa (105): só a origem e a mensagem técnica, sem o detalhe; cai na mesma página Sistema do dono */
    if(SB&&EU&&PAPEL==="casa"&&!SIS.semTabelaErros&&++SIS.n<=20)
      Promise.resolve(SB.rpc("erro_da_casa",{p_origem:origem,p_mensagem:msg,p_aparelho:navigator.userAgent.slice(0,140)})).then(function(r){if(r&&r.error)SIS.semTabelaErros=true},function(){});
    if(SB&&EU&&isOwner()&&!SIS.semTabelaErros&&++SIS.n<=20)
      SB.from("erros").insert({origem:origem,mensagem:msg,detalhe:detalhe||null,aparelho:navigator.userAgent.slice(0,140)}).then(function(r){if(r.error)SIS.semTabelaErros=true});
    syncSelo()}
  window.addEventListener("error",function(ev){if(ev.filename&&ev.filename.indexOf(location.origin)!==0)return;logErro("página",ev.error||ev.message,{arquivo:ev.filename,linha:ev.lineno})});
  window.addEventListener("unhandledrejection",function(ev){logErro("página",ev.reason)});

  /* selo de sincronização no rodapé do menu: pendências, conflitos e quando sincronizou */
  function pendentes(){var l=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf("rac-p-")===0){var cp=copiaLer(k.slice(6));if(cp&&!cp.ok&&!SIS.conflitos[k.slice(6)])l.push(k.slice(6))}}filaLer().forEach(function(op){l.push("fila: "+op.t)});return l}
  function syncSelo(){
    var el=$("#syncst");if(!el||!isOwner())return;var nc=Object.keys(SIS.conflitos).length,np=pendentes().length,txt,cls;
    if(nc){txt="⚠ "+nc+(nc===1?" conflito":" conflitos")+": resolver";cls="ruim"}
    else if(SIS.falhaSinc){txt="⚠ Sem conexão com a conta"+(np?" · "+np+" pendente"+(np>1?"s":""):"");cls="ruim"}
    else if(np){txt="⏳ "+np+(np===1?" alteração pendente":" alterações pendentes");cls="pend"}
    else{txt="✓ Sincronizado"+(SIS.ultimaSinc?" · "+new Date(SIS.ultimaSinc).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):"");cls="bom"}
    el.textContent=txt;el.className="syncst "+cls}
  /* o que ficou pendente sobe quando a internet volta e a cada 5 minutos */
  function reenviarPendentes(){processarFila();if(!SB||!isOwner()||SEM_TABELA)return;pendentes().forEach(function(ch){if(ch.indexOf("fila: ")===0)return;var cp=copiaLer(ch);if(cp)pessoalGravar(ch,cp.v)})}
  window.addEventListener("online",reenviarPendentes);setInterval(reenviarPendentes,5*60e3);
  var NOMES_CHAVE={capDepois:"Aviso de arquivos adiado (RAC Hoje)",assinaturas:"Assinaturas",notaEstoque:"Sugestões liberadas para a nota (Lista)",notificacoes:"Central de Notificações",menu:"Menu lateral (Ajustes)",modulos:"Módulos pausados (Ajustes)",barra:"Barra do celular (Ajustes)",cartoes:"Cartões do RAC Hoje e do Início (Ajustes)","nota-hoje":"Nota do RAC Hoje",abertura:"Tela de abertura (Ajustes)",hojeAdiados:"Itens adiados no RAC Hoje",backupChave:"Chave pública da cópia externa",ensaioCopia:"Último ensaio da cópia externa",calendario:"Endereço do calendário do iPhone (só a impressão digital)",assinaturasEmail:"Assinaturas e viagens do e-mail",preparados:"Itens preparados já resolvidos (Capturas)",menuPaginas:"Páginas da Minha Casa no menu",fiscalEmail:"Notas do e-mail já resolvidas (Central Fiscal)",estoqueAuto:"O que o RAC já pôs na Lista (estoque da casa)",mba:"MBA",mbaFeito:"MBA (o que já foi feito)",mbaLinks:"Links das aulas",aniversarios:"Aniversários","x-amigos":"Amigos do X","x-perfis":"Perfis no X","x-listas":"Listas do X",projetos:"Projetos",salvos:"Guardados",lembretes:"Lembretes",lembretesAvisados:"Lembretes já avisados no celular",napperUltimo:"Último arquivo do Napper",exercicios:"Estudos",emails:"E-mails",googleMaps:"Chave do Google Maps",ultimoBackup:"Último backup"};
  function resumoValor(v){if(Array.isArray(v))return v.length+(v.length===1?" item":" itens");if(v&&typeof v==="object")return Object.keys(v).length+" campos";return String(v).slice(0,40)}


  /* ===== Fila sem internet: gravações no banco que esperam a conexão voltar ===== */
  var FILA_LS="rac-fila";
  function novoId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,function(c){return (c^Math.random()*16>>c/4).toString(16)})}
  function filaLer(){try{return JSON.parse(localStorage.getItem(FILA_LS)||"[]")}catch(e){return []}}
  function filaGravar(l){var ok=gravarLS(FILA_LS,JSON.stringify(l));syncSelo();filaAviso();return ok}
  function semRede(e){return !navigator.onLine||/Failed to fetch|NetworkError|Load failed|network|fetch/i.test(String(e&&e.message||e))}
  /* acao "upsert" = gravar de novo é inofensivo (o id nasce no aparelho; se a linha já subiu, o banco ignora): é o que torna o reenvio da Captura idempotente */
  function executarOpBanco(op){var q=SB.from(op.t),p=op.acao==="insert"?q.insert(op.dados):op.acao==="upsert"?q.upsert(op.dados,{onConflict:"id",ignoreDuplicates:true}):op.acao==="update"?q.update(op.dados).eq("id",op.id):q.delete().eq("id",op.id);
    /* inserção reenviada cuja primeira resposta se perdeu: a linha já está lá (mesmo id, gerado no aparelho), então está salvo */
    return p.then(function(r){if(r.error){if(NUCLEO.filaJaSalvo(op,r.error))return r;throw new Error(r.error.message)}return r})}
  /* operação com arquivos guardados NESTE aparelho (foto e arquivo da Captura): sobe os arquivos (de novo é inofensivo) e só então grava a linha, na mesma fila */
  function executarOp(op){if(!op.arquivos||!op.arquivos.length)return executarOpBanco(op);
    return precisa(["captura"]).then(function(){return capSubirArquivos(op.arquivos)}).then(function(){return executarOpBanco(op)})}
  /* tenta gravar agora; se for falta de rede, guarda na fila deste aparelho e manda quando a internet voltar */
  function filaPor(op){if(filaGravar(filaLer().concat([Object.assign({quando:Date.now(),fid:novoId(),conta:EU?EU.id:null},op)])))return {enfileirado:true};
    throw new Error("este aparelho está sem espaço para guardar a alteração; ela não foi salva")}
  function bancoOuFila(op){
    if(!navigator.onLine)return Promise.resolve().then(function(){return filaPor(op)});
    /* já há algo desta linha esperando: entra atrás, senão passaria na frente e se perderia (ou seria desfeito depois) */
    var ks=NUCLEO.filaLinhas(op);if(filaLer().some(function(x){return NUCLEO.filaLinhas(x).some(function(k){return ks.indexOf(k)>=0})}))return Promise.resolve().then(function(){var r=filaPor(op);setTimeout(processarFila,0);return r});
    return executarOp(op).catch(function(e){if(semRede(e))return filaPor(op);throw e})}
  var filaRodando=false;
  /* nada some da fila sem a pessoa saber (Lote 1 da excelência): o que o banco recusa fica retido com o motivo, para tentar de novo ou descartar. A fila é relida a cada operação,
     para uma alteração feita durante o envio (ou o app fechado no meio) não ser perdida nem mandada duas vezes; a operação de outra conta espera por ela */
  function processarFila(){
    if(!SB||!EU||!navigator.onLine||filaRodando)return;
    var l=filaLer(),mudou=false;l.forEach(function(op){if(!op.fid){op.fid=novoId();mudou=true}});if(!l.length)return;if(mudou)filaGravar(l);
    l=l.filter(function(op){return !op.parada&&(!op.conta||op.conta===EU.id)});if(!l.length)return;
    /* o que mexe numa linha cuja operação anterior ainda não subiu espera por ela (senão alteraria uma linha que não existe e sumiria) */
    filaRodando=true;var fora=false,presas={};function prender(op){NUCLEO.filaLinhas(op).forEach(function(k){presas[k]=1})}filaLer().forEach(function(op){if(op.parada)prender(op)});
    l.reduce(function(p,op){return p.then(function(){
      if(fora||!filaLer().some(function(x){return x.fid===op.fid}))return;
      if(NUCLEO.filaLinhas(op).some(function(k){return presas[k]})){prender(op);return}
      return executarOp(op).then(function(){filaGravar(NUCLEO.filaSem(filaLer(),op.fid))},function(e){
        prender(op);if(semRede(e)){fora=!navigator.onLine;return}
        logErro("fila",e,{t:op.t,acao:op.acao});filaGravar(NUCLEO.filaErro(filaLer(),op.fid,e&&e.message))})})},Promise.resolve())
      .then(function(){filaRodando=false},function(e){filaRodando=false;logErro("fila",e)})}
  function filaRetomar(teste){filaGravar(filaLer().map(function(op){return teste(op)?Object.assign({},op,{parada:false,tent:0,erro:null}):op}));processarFila()}
  /* a caixa da Captura pede para tentar de novo (id do item) ou descarta da fila a operação que não vai subir; os arquivos guardados no aparelho saem junto */
  function filaTentarDe(id){filaRetomar(function(op){return op.dados&&op.dados.id===id})}
  function filaRemoverDe(id){var sai=filaLer().filter(function(op){return op.dados&&op.dados.id===id});filaGravar(filaLer().filter(function(op){return !(op.dados&&op.dados.id===id)}));return sai}
  /* o que ficou retido aparece numa faixa no rodapé, para o dono e para a casa, até alguém resolver */
  function filaRetidas(){return filaLer().filter(function(op){return op.parada&&(!op.conta||(EU&&op.conta===EU.id))})}
  function filaAviso(){var el=$("#filapres"),l=PAPEL?filaRetidas():[];
    if(!l.length){if(el)el.remove();return}
    if(el&&el.getAttribute("data-n")===String(l.length))return;if(el)el.remove();
    var de=h("details",{id:"filapres",class:"filapres","data-n":String(l.length)},h("summary",{text:l.length===1?"1 alteração não foi salva":l.length+" alterações não foram salvas"})),ul=h("ul");
    l.forEach(function(op){var d=NUCLEO.filaDescreve(op),t=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Tentar de novo"}),x=h("button",{type:"button",class:"rac-btn rac-btn--ter",text:"Descartar"});
      t.onclick=function(){filaRetomar(function(o){return o.fid===op.fid})};
      x.onclick=function(){if(x.getAttribute("data-certeza")!=="1"){x.setAttribute("data-certeza","1");x.textContent="Descartar mesmo?";return}
        filaGravar(NUCLEO.filaSem(filaLer(),op.fid));if((op.arquivos||[]).length)precisa(["captura"]).then(function(){op.arquivos.forEach(capArqDel)},function(){})};
      ul.appendChild(h("li",null,h("b",{text:d.titulo}),h("span",{class:"sub",text:d.motivo}),h("span",{class:"filapres-acoes"},t,x)))});
    de.appendChild(ul);document.body.appendChild(de)}
  window.addEventListener("online",processarFila);setInterval(processarFila,60e3);
  /* sem internet (Lote 6): um aviso discreto no rodapé enquanto o aparelho estiver fora do ar; o que for salvo nesse tempo vai para a fila e é enviado sozinho na volta */
  function redeAviso(){var fora=navigator.onLine===false,el=$("#semrede");
    if(!fora){if(el)el.hidden=true;return}
    if(!el){el=h("div",{id:"semrede",class:"semrede",role:"status"},h("span",{class:"semrede-ponto","aria-hidden":"true"}),h("span",null,"Sem internet. O que salvar fica guardado e vai na volta."));document.body.appendChild(el)}
    el.hidden=false}
  window.addEventListener("online",redeAviso);window.addEventListener("offline",redeAviso);redeAviso();

  /* ===== Botão de atualizar (↻ no topo): só os dados da página atual, sem recarregar o site. Etapa A: a base e o caminho padrão
     (o banco responde? então redesenha a página, guardando aba, busca e rolagem); a Etapa B dá a cada módulo o "busca antes, troca
     depois". Garmin, Gmail e IA nunca rodam por aqui (ATU.semExternos). As regras ficam no núcleo (NUCLEO.atu*). ===== */
  var ATU={rodando:false,fresco:false,semExternos:false,ultima:{},mods:{},tarefas:{},aviso:null};
  /* um módulo pode dizer como se atualiza e quando está ocupado: atuRegistrar("alimentacao",{atualizar:fn→Promise, ocupado:fn→texto}) */
  function atuRegistrar(sec,o){ATU.mods[sec]=o||{}}
  /* tarefa longa em andamento (IA, envio, importação): a atualização espera. Devolve a função que encerra a tarefa */
  function atuTarefa(nome){var k=novoId();ATU.tarefas[k]=nome;return function(){delete ATU.tarefas[k]}}
  /* a mesma tarefa em volta de uma promessa: termina com ela, dê certo ou não */
  function atuDurante(nome,f){var fim=atuTarefa(nome);return Promise.resolve().then(f).then(function(r){fim();return r},function(e){fim();throw e})}
  /* uma leitura que não derruba as outras: {ok:true, v} ou {ok:false, erro} */
  function atuLer(f){return Promise.resolve().then(f).then(function(v){return {ok:true,v:v}},function(e){return {ok:false,erro:e&&e.message||String(e)}})}
  /* Etapa B, o caminho de um módulo com dados em memória: buscar() lê tudo de novo sem tocar na tela nem na memória e devolve
     {fonte:{ok, v|erro}} (ou fontes(x) tira isso do que ela devolveu); antes() diz como estavam as fontes. Só se NUCLEO.atuConferir aprovar, trocar() põe os dados novos no lugar
     e a página é redesenhada com eles (a aba, o filtro e o registro aberto ficam no estado do módulo). Falhou? Nada muda. */
  function atuModulo(sec,o){atuRegistrar(sec,{ocupado:o.ocupado,atualizar:function(){
    return Promise.resolve().then(o.buscar).then(function(novo){var c=NUCLEO.atuConferir(o.fontes?o.fontes(novo):novo,o.antes?o.antes():{});if(!c.ok)throw new Error(c.texto);
      o.trocar(novo);return document.documentElement.getAttribute("data-sec")===sec?atuPadrao(document.getElementById(sec)):0})}})}
  /* o valor de cada campo antes do primeiro toque da pessoa: o que o site preencheu sozinho não conta como alteração */
  function atuAntes(ev){var el=ev.target;if(!ev.isTrusted||!el||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.__atu)return;
    el.__atu={v:el.value,m:el.checked,i:el.selectedIndex}}
  ["focusin","pointerdown","keydown"].forEach(function(t){document.addEventListener(t,atuAntes,true)});
  function atuCampos(raiz){if(!raiz)return [];return [].slice.call(raiz.querySelectorAll("input,textarea,select")).map(function(el){var a=el.__atu;
    var t=el.tagName==="SELECT"?"select":el.tagName==="TEXTAREA"?"textarea":String(el.type||"text").toLowerCase();
    if(t==="select")return {tipo:t,valor:el.selectedIndex,inicial:a?a.i:el.selectedIndex,desligado:el.disabled,filtro:el.hasAttribute("data-atu-filtro")};
    return {tipo:t,valor:el.value,inicial:a?a.v:el.value,marcado:el.checked,marcadoInicial:a?a.m:el.checked,arquivos:el.files?el.files.length:0,
      desligado:el.disabled||el.readOnly,filtro:el.hasAttribute("data-atu-filtro")}})}
  /* busca e filtros digitados (type=search ou data-atu-filtro), na ordem da página: voltam depois de redesenhar */
  function atuBuscas(raiz){return raiz?[].slice.call(raiz.querySelectorAll('input[type="search"],input[data-atu-filtro]')).map(function(el){return el.value}):[]}
  function atuReporBuscas(raiz,vals){if(!raiz)return;[].slice.call(raiz.querySelectorAll('input[type="search"],input[data-atu-filtro]')).forEach(function(el,i){
    if(vals[i]&&!el.value){el.value=vals[i];el.dispatchEvent(new Event("input",{bubbles:true}))}})}
  function atuAviso(txt,tipo){var el=$("#atust");if(!el)return;clearTimeout(ATU.aviso);el.textContent=txt;el.className="atust"+(tipo?" "+tipo:"");el.hidden=!txt;
    if(txt&&tipo)ATU.aviso=setTimeout(function(){el.hidden=true},tipo==="ok"?4000:9000)}
  function atuBotao(){var b=$("#atubtn");if(!b)return;var u=ATU.ultima[document.documentElement.getAttribute("data-sec")||""],hr=u?NUCLEO.atuHora(u):"";
    b.disabled=ATU.rodando;b.setAttribute("aria-busy",String(ATU.rodando));b.classList.toggle("girando",ATU.rodando);
    b.querySelector(".atuh").textContent=hr;b.setAttribute("aria-label","Atualizar esta página"+(hr?" (última atualização às "+hr+")":""));b.title=b.getAttribute("aria-label")}
  function atuPrazo(p,ms){return Promise.race([p,new Promise(function(_,n){setTimeout(function(){n(new Error("o banco não respondeu a tempo"))},ms)})])}
  /* caminho padrão: redesenha a página e espera ela terminar de carregar (até 15 s); devolve quantos blocos não carregaram */
  function atuPadrao(raiz){ROTA_REFRESH=true;try{route()}finally{ROTA_REFRESH=false}var ini=Date.now();
    return new Promise(function(ok){(function espera(){
      var carregando=raiz&&[].some.call(raiz.querySelectorAll("p.empty"),function(p){return p.textContent==="Carregando…"});
      if(carregando&&Date.now()-ini<15000){setTimeout(espera,150);return}
      ok(raiz?raiz.querySelectorAll(".diag").length:0)})()})}
  /* auto=true: a atualização ao voltar ao site (bloco "Voltar ao site"); quando não pode, fica quieta em vez de avisar */
  function atuAtualizar(auto){
    var sec=document.documentElement.getAttribute("data-sec")||"inicio",raiz=document.getElementById(sec),m=ATU.mods[sec]||{};
    var tarefa=Object.keys(ATU.tarefas).map(function(k){return ATU.tarefas[k]})[0]||(m.ocupado&&m.ocupado())||"";
    var pode=NUCLEO.atuPode({rodando:ATU.rodando,online:navigator.onLine,ocupado:tarefa,sujo:NUCLEO.atuFormSujo(atuCampos(raiz).concat(atuCampos($("#capfundo"))))});
    if(!pode.ok){if(pode.motivo!=="rodando"&&!auto)atuAviso(pode.texto,"aviso");return Promise.resolve(false)}
    if(auto&&Date.now()-NOTIF_ULT<15000)return Promise.resolve(false);   /* acabou de abrir outra página por uma notificação */
    ATU.rodando=true;atuBotao();atuAviso("Atualizando…","");
    var hash=location.hash,y=window.scrollY,buscas=atuBuscas(raiz),mudou=false;
    /* antes de tocar na tela: o banco responde? Se não, nada muda */
    return atuPrazo(Promise.resolve().then(function(){return SB.rpc("ping")}).then(sbOk),8000).then(function(){
      /* a página mudou enquanto o banco respondia (toque numa notificação, outro link): não redesenha a página que saiu */
      if(location.hash!==hash||(document.documentElement.getAttribute("data-sec")||"inicio")!==sec){mudou=true;return 0}
      ATU.fresco=true;ATU.semExternos=true;
      var reler=NUCLEO.atuRelerPessoal({dono:isOwner(),semTabela:SEM_TABELA,pendentes:pendentes().length,conflitos:Object.keys(SIS.conflitos).length});
      return (reler?pessoalCarregar():Promise.resolve()).then(function(){return m.atualizar?m.atualizar().then(function(f){return f||0}):atuPadrao(raiz)})})
    .then(function(falhas){
      if(mudou){atuAviso("");return false}
      if(location.hash===hash){atuReporBuscas(raiz,buscas);window.scrollTo(0,y)}
      ATU.ultima[sec]=Date.now();var hr=NUCLEO.atuHora(ATU.ultima[sec]);
      atuAviso(falhas?"Atualizado às "+hr+", mas "+(falhas===1?"um bloco não carregou":falhas+" blocos não carregaram")+" (veja na página).":"Atualizado às "+hr+".",falhas?"aviso":"ok");return true},
    function(e){logErro("atualizar",e,{secao:sec});atuAviso("Não consegui atualizar ("+NUCLEO.erroHumano(e)+"). Os dados de antes continuam na tela.","erro");return false})
    .then(function(r){ATU.rodando=false;ATU.fresco=false;ATU.semExternos=false;atuBotao();return r})}

  /* ===== Captura rápida: Central de Ações do botão + (Captura contextual, 21/12/2026; docs/captura-acoes.md) =====
     O + abre as ações da tela aberta, com o registro aberto (veículo, pedido, mensagem…) já como destino; sem ação na tela, a captura global (as mais usadas).
     O catálogo é js/acoes.js (cada módulo declara as suas); a escolha é NUCLEO.acEscolher; aqui só a folha e a execução. Dono e Fernanda usam o mesmo mecanismo:
     a Fernanda vê só ações da casa (nunca finanças, Inbox ou Caixa) e não tem o campo de Captura universal (a Caixa é só do dono). */
  /* [cap-ctx:ini] */
  var CAP_OBS=false,CAP_ROTULO="Capturar",CAP_TITULO="";   /* CAP_ROTULO: o nome do botão + sem o número (capBadge acrescenta os pendentes) */
  /* o registro aberto: o módulo avisa com capContexto(tipo,id,nome) quando há UM registro na tela (e capContexto(null) ao fechar); vale só na página em que foi dado */
  var CAP_CTX=null;
  function capSecao(){return document.documentElement.getAttribute("data-sec")||""}
  function capContexto(tipo,id,nome,rota){if(rota&&rota!==capSecao())return;CAP_CTX=tipo&&id!=null&&id!==""?{tipo:tipo,id:String(id),nome:String(nome||""),tela:capSecao()}:null}   /* rota: a página que avisa (um desenho atrasado de outra página não vale) */
  function capCtxAtual(){return CAP_CTX&&CAP_CTX.tela===capSecao()?CAP_CTX:null}
  function capUsoLer(){try{return JSON.parse(localStorage.getItem("rac-acoes-uso")||"{}")||{}}catch(e){return {}}}
  function capEscolha(sec){return NUCLEO.acEscolher(typeof RAC_ACOES!=="undefined"?RAC_ACOES:[],{tela:sec,ctx:capCtxAtual(),dono:isOwner(),rotasCasa:typeof DA_CASA!=="undefined"?DA_CASA:[],
    pausados:isOwner()&&typeof modPausados==="function"?modPausados():[],uso:capUsoLer(),mods:typeof RAC_ACOES_MODS!=="undefined"?RAC_ACOES_MODS:[]})}
  function capAtualizar(){var b=$(".capbtn");if(!b)return;var e=capEscolha(capSecao()),l=e.destaque.map(function(x){return x.rot.toLowerCase()}).join(", ");
    b.classList.toggle("capoculto",false);
    CAP_ROTULO=e.global?"Capturar":"Capturar ou adicionar nesta tela";b.setAttribute("aria-label",CAP_ROTULO);
    CAP_TITULO=b.title=(e.global?"Capturar":"Adicionar nesta tela")+(l?" ("+l+")":"");
    if(typeof capBadge==="function")capBadge()}
  function capClicar(){abrirCaptura()}
  /* [cap-ctx:fim] */
  /* o pedido de uso único a uma página ("pedir:#página:ação"): a folha guarda o pedido e vai à página; o módulo lê com capTomar(rota) ao desenhar e abre o PRÓPRIO formulário */
  var CAP_PEDIDO=null;
  function capPedir(hash,rota,acao,dados){CAP_PEDIDO={rota:rota,acao:acao,dados:dados||null,t:Date.now()};if(location.hash===hash)route();else location.hash=hash}
  /* tudo=true devolve {acao,dados} (ex.: os arquivos que a Caixa leva para a Central Fiscal); senão, só o nome da ação */
  function capTomar(rota,tudo){var p=CAP_PEDIDO;if(!p||p.rota!==rota)return null;CAP_PEDIDO=null;if(Date.now()-p.t>=30000)return null;return tudo?{acao:p.acao,dados:p.dados}:p.acao}
  /* "camera:#página": abre a câmera no mesmo toque (exigência do iPhone) e leva as fotos à página, que as recebe com capTomar(rota,true) */
  function capCamera(hash,rota){var i=h("input",{type:"file",accept:"image/*",capture:"environment",hidden:"","aria-hidden":"true",tabindex:"-1"}),fim=function(){if(i.parentNode)i.parentNode.removeChild(i)};
    i.onchange=function(){var fs=[].slice.call(i.files||[]);fim();if(!fs.length)return;
      /* a folha do + ainda pode estar saindo do histórico (history.back pendente): ir à página antes disso seria desfeito e a foto se perderia */
      var t0=Date.now();(function ir(){if(CAMADA_IGN&&Date.now()-t0<3000){setTimeout(ir,50);return}capPedir(hash,rota,"arquivos",{arquivos:fs,de:"camera"})})()};i.addEventListener("cancel",fim);document.body.appendChild(i);i.click()}
  /* "foco:#página:css": o formulário já fica na página; vai até ela e põe o foco nele (espera a página desenhar; <details> abre) */
  function capFocar(hash,rota,sel){var top=(location.hash||"").replace("#","").split("/")[0];if(top!==rota)location.hash=hash;var t0=Date.now();
    (function tenta(){var sec=document.getElementById(rota),el=sec&&!sec.hidden?sec.querySelector(sel):null;
      if(!el){if(Date.now()-t0<9000){setTimeout(tenta,150);return}atuAviso("Não achei o formulário nesta página. Ele aparece quando a página termina de carregar.","aviso");return}
      if(el.tagName==="DETAILS"){el.open=true;el=el.querySelector("input,select,textarea")||el}else if(!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName))el=el.querySelector("input,textarea,select,button")||el;
      if(el.scrollIntoView)el.scrollIntoView({block:"center"});if(el.focus)el.focus()})()}
  /* "clique:css": o botão do próprio módulo, no registro aberto; tocar agora (no mesmo toque, para o iPhone abrir a câmera ou o seletor) */
  function capClique(sel){var el=document.querySelector(sel);
    if(!el||el.disabled||el.getAttribute("aria-disabled")==="true"){atuAviso("Essa ação não está disponível agora (o registro ainda está carregando ou a conta não está conectada).","aviso");return}
    el.click()}
  /* Ícone da ação: o SVG da categoria (Design System, js/categorias.js); sem ele, um ponto neutro */
  function capIcone(cat){var s=h("span",{class:"capico capico-svg","aria-hidden":"true"});if(window.RACcat)s.appendChild(window.RACcat.svg(cat||"neutro"));return s}
  /* os veículos da casa (FAM, js/fonte-familia.js; carregado com o app) */
  function capVeics(){return typeof FAM==="undefined"?[["civic","Civic"],["moto","Moto"]]:Object.keys(FAM).filter(function(k){return FAM[k].veic}).map(function(k){return [k,FAM[k].n]})}
  /* RAC Mobile · Lote 4: o iPhone recarregou o app com a câmera ou o seletor da Captura abertos (marca de até 30 min, js/rascunho.js): a folha reabre com o texto guardado */
  function capReabrir(){var m=null;try{m=localStorage.getItem("rac-rasc-reabrir")}catch(e){}if(!m||!isOwner())return;
    precisa(["rascunho"]).then(function(){if(RACrascunho.reabrir(false)!=="captura")return;RACrascunho.reabrir(true);setTimeout(function(){if(!document.getElementById("capfundo"))abrirCaptura()},500)},function(){})}
  /* inicial: abre direto um formulário rápido (compartilhar de outro app, "+ Novo compromisso" da Agenda); pre: valores iniciais ({texto}, {link,titulo}, {quem}, {data} do compromisso ou {lembrete} para editar) */
  function abrirCaptura(inicial,pre){
    fecharCaptura();pre=pre||{};document.dispatchEvent(new Event("rac-captura"));   /* quem tem aviso na tela (Agenda) fecha: ele ficaria por cima da folha */
    var dono=isOwner(),sec=capSecao(),esc=capEscolha(sec),ctx=capCtxAtual(),R=ROTAS[sec];
    var fundo=h("div",{class:"capfundo",id:"capfundo"}),folha=h("div",{class:"capfolha panel",role:"dialog","aria-label":dono?"Capturar":"Adicionar"});
    fundo.onclick=function(e){if(e.target===fundo)fecharCaptura()};
    var sub=esc.global?(dono?"As ações mais usadas e o que você quiser guardar":"O que dá para adicionar"):((R&&R.titulo)||"")+(ctx&&ctx.nome&&ctx.nome!==(R&&R.titulo)?" · "+ctx.nome:"");
    var corpo=h("div");folha.appendChild(h("div",{class:"caph"},h("div",{class:"caph-t"},h("b",{text:esc.global?(dono?"Capturar":"Adicionar"):"Adicionar nesta tela"}),sub?h("span",{class:"caph-sub",text:sub}):null),h("button",{type:"button",class:"ghostbtn",text:"Fechar",onclick:null})));
    folha.querySelector(".caph button").onclick=fecharCaptura;folha.appendChild(corpo);fundo.appendChild(folha);document.body.appendChild(fundo);CAP_CAMADA=camadaAbrir(function(){fecharCaptura()});
    function botao(it,compacto){var b=h("button",{type:"button",class:"capop"+(compacto?" capop--comp":""),"data-acao":it.id},capIcone(it.ico),h("span",{class:"capop-t"},h("span",{class:"capop-rot",text:it.rot}),it.desc&&!compacto?h("span",{class:"capop-desc",text:it.desc}):null));
      b.onclick=function(){capRodar(it)};return b}
    function grade(l,compacto){return h("div",{class:"capgrid"+(compacto?" capgrid--comp":"")},l.map(function(it){return botao(it,compacto)}))}
    function menu(){corpo.innerHTML="";
      if(esc.destaque.length)corpo.appendChild(grade(esc.destaque));
      if(esc.mais.length){corpo.appendChild(h("p",{class:"cap-sep",text:"Mais nesta tela"}));corpo.appendChild(grade(esc.mais,true))}
      /* o dono: o campo de Captura universal (texto, foto, arquivo → Caixa de entrada) logo abaixo das ações; o rascunho e a câmera seguem como antes (js/captura.js) */
      if(dono){corpo.appendChild(h("p",{class:"cap-sep",text:"Anotar, fotografar ou anexar para Capturas"}));var uni=h("div",{class:"cap-uni"});corpo.appendChild(uni);
        precisa(["captura"]).then(function(){if(document.getElementById("capfundo")===fundo)capCompositor(uni,{fechar:fecharCaptura})},function(e){logErro("captura",e);uni.appendChild(h("p",{class:"sub",role:"alert",text:"Não consegui abrir a captura agora. As ações acima continuam funcionando."}))})}
      /* todas as ações que a pessoa pode usar, por módulo, recolhidas: a captura global não vira uma lista enorme */
      if(esc.grupos.length){var tg=h("button",{type:"button",class:"rac-btn rac-btn--ter cap-todas","aria-expanded":"false"},"Todas as ações"),box=h("div",{class:"cap-grupos",hidden:""});
        esc.grupos.forEach(function(g){box.appendChild(h("p",{class:"cap-sep",text:g.titulo}));box.appendChild(grade(g.acoes,true))});
        tg.onclick=function(){var ab=box.hidden;box.hidden=!ab;tg.setAttribute("aria-expanded",ab?"true":"false");if(ab&&box.scrollIntoView)box.scrollIntoView({block:"nearest"})};
        corpo.appendChild(h("div",{class:"cap-todas-w"},tg));corpo.appendChild(box)}}
    /* executa: formulário rápido nesta folha; endereço; pedido de uso único à página; foco no formulário da página; toque no botão do registro aberto */
    function capRodar(it){try{localStorage.setItem("rac-acoes-uso",JSON.stringify(NUCLEO.acUsar(capUsoLer(),it.id)))}catch(e){}
      var ir=NUCLEO.acIr(it.ir);
      if(ir.tipo==="form"){form(ir.form,it.quem?{quem:it.quem}:null);return}
      fecharCaptura();
      if(ir.tipo==="clique"){capClique(ir.sel);return}
      if(ir.tipo==="camera"){capCamera(ir.hash,ir.rota);return}
      if(ir.tipo==="pedir"){capPedir(ir.hash,ir.rota,ir.acao);return}
      if(ir.tipo==="foco"){capFocar(ir.hash,ir.rota,ir.sel);return}
      if(ir.tipo==="hash"){location.hash=ir.hash;return}
      logErro("captura",new Error("ação sem destino: "+it.id))}
    function campo(rot,el){return h("label",null,rot,el)}
    function pronto(msg){corpo.innerHTML="";corpo.appendChild(h("p",{class:"capok",role:"status",text:msg}));var mais=h("button",{type:"button",class:"ghostbtn",text:"Fazer outra coisa"});mais.onclick=menu;corpo.appendChild(h("div",{class:"vfil"},mais));setTimeout(function(){if(document.getElementById("capfundo")===fundo&&corpo.querySelector(".capok"))fecharCaptura()},2200)}
    function registro(quem,tipo,titulo,valor,dados,detalhes){
      return bancoOuFila({t:"registros",acao:"insert",dados:{id:novoId(),quem:quem,tipo:tipo,data:hojeISO(),titulo:titulo,valor:valor||null,detalhes:detalhes||null,dados:dados||null}})}
    function form(tipo,pf){pf=pf||{};
      corpo.innerHTML="";var f=h("div",{class:"wform"}),st=h("p",{class:"sub",role:"status"}),ok=h("button",{type:"button",text:"Salvar"}),volta=h("button",{type:"button",class:"ghostbtn",text:"Voltar"});volta.onclick=menu;
      var a=h("input",{type:"text"}),b=h("input",{type:"text",inputmode:"decimal"}),d=h("input",{type:"date",value:hojeISO()}),sel=h("select");
      /* o registro aberto já é o destino (o veículo da tela, a Olivia, o Eddie); a lista continua trocável */
      function opcoes(l){sel.innerHTML="";l.forEach(function(x){sel.appendChild(h("option",{value:x[0],text:x[1]}))});if(pf.quem&&l.some(function(x){return x[0]===pf.quem}))sel.value=pf.quem}
      var fim=function(r,msg){pronto((r&&r.enfileirado?"⏳ Sem internet: guardado neste aparelho, sobe sozinho. ":"✓ ")+msg)};
      if(tipo==="compra"||tipo==="tarefa"){a.placeholder=tipo==="compra"?"Ex.: 2 leite (vírgula separa vários)":"Ex.: trocar a lâmpada da cozinha";a.value=pre.texto||"";f.appendChild(campo(tipo==="compra"?"O que comprar":"O que fazer",a));
        ok.onclick=function(){var v=a.value.trim();if(!v)return a.focus();var itens=v.split(tipo==="compra"?/\s*[,;\n]\s*/:/\s*[;\n]\s*/).filter(Boolean).map(function(t){return {id:novoId(),tipo:tipo,item:t.slice(0,200)}});
          bancoOuFila({t:"lista",acao:"insert",dados:itens}).then(function(r){fim(r,itens.length+(itens.length===1?" item adicionado":" itens adicionados")+(tipo==="compra"?" à lista.":" às tarefas."))}).catch(function(e){st.textContent="Não consegui salvar: "+e.message})}}
      else if(tipo==="lembrete"){var lb=pre.lembrete,vago=function(r,t){return h("label",null,r,h(t||"input",t==="textarea"?{rows:"2"}:null))},   /* os mesmos campos, invisíveis, guardam o lugar: o Fechar não sai de onde está quando o formulário chega, em qualquer letra ou aparelho */
          cp=h("div",{class:"comp-campos comp-espera"},vago("Título"),vago("Dia"),h("label",{class:"comp-dia"},h("input",{type:"checkbox"}),h("span",{text:"Dia inteiro"})),!lb||lb.hora?h("div",{class:"cx-duplo comp-hora"},vago("Hora"),vago("Duração","select")):null,h("div",null,vago("Alerta no celular","select")),vago("Anotação","textarea"),lb?h("button",{type:"button",class:"ghostbtn",text:"Excluir compromisso"}):null,h("p",{class:"sub",role:"status",text:"Abrindo…"})),tf=folha.querySelector(".caph b");f.appendChild(cp);if(tf)tf.textContent=pre.lembrete?"Editar compromisso":"Novo compromisso";ok.disabled=true;
        var chegou=function(){cp.innerHTML="";cp.className="comp-campos"};precisa(["compromisso"]).then(function(){chegou();ok.disabled=false;compFormulario(cp,pre,ok,st,pronto)},function(e){logErro("compromisso",e);chegou();st.textContent="Não consegui abrir o formulário agora. Volte e tente de novo."})}
      else if(tipo==="link"){var u=h("input",{type:"url",placeholder:"https://…",value:pre.link||""});a.placeholder="Título (opcional)";a.value=pre.titulo||"";f.appendChild(campo("Link",u));f.appendChild(campo("Título",a));
        ok.onclick=function(){var url=urlAbs(u.value);if(!url)return u.focus();var l=(PESSOAL.salvos||[]).slice();if(!l.some(function(x){return x.u===url}))l.unshift({tipo:"link",t:a.value.trim()||url,u:url,f:"",quando:hojeISO()});pessoalGravar("salvos",l);pronto("✓ Link guardado em Conexões do dia → Guardados.")}}
      else if(tipo==="peso"){opcoes([["olivia","Olivia"],["eddie","Eddie"]]);b.placeholder="Ex.: 6,8";f.appendChild(campo("De quem",sel));f.appendChild(campo("Peso (kg)",b));
        ok.onclick=function(){var v=b.value.trim().replace(",",".");if(!(+v>0))return b.focus();registro(sel.value,"peso","Pesagem",String(v).replace(".",","),null).then(function(r){fim(r,"Peso de "+FAM_NOMES[sel.value]+" anotado.")}).catch(function(e){st.textContent="Não consegui salvar: "+e.message})}}
      else if(tipo==="gasto"){opcoes([["olivia","Olivia"],["eddie","Eddie"]].concat(capVeics()));a.placeholder="Ex.: pacote de fraldas";b.placeholder="Ex.: 59,90";f.appendChild(campo("Com quem",sel));f.appendChild(campo("O quê",a));f.appendChild(campo("Valor (R$)",b));
        f.appendChild(h("p",{class:"sub"},"Compra de mercado com nota? Use ",h("a",{href:"#fiscal",class:"link",text:"Central Fiscal → Adicionar nota"}),"."));
        ok.onclick=function(){var v=+b.value.trim().replace(/\./g,"").replace(",",".");if(!a.value.trim())return a.focus();if(!(v>0))return b.focus();
          var veic=capVeics().some(function(x){return x[0]===sel.value}),tp=veic?"manutencao":sel.value==="olivia"?"produto":"outro";
          registro(sel.value,tp,a.value.trim(),null,{custo:Math.round(v*100)/100,itensCusto:[[a.value.trim(),Math.round(v*100)/100]]}).then(function(r){fim(r,"Gasto de "+v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})+" anotado em "+FAM_NOMES[sel.value]+".")}).catch(function(e){st.textContent="Não consegui salvar: "+e.message})}}
      else if(tipo==="km"){opcoes(capVeics());b.placeholder="Ex.: 104308";b.setAttribute("inputmode","numeric");f.appendChild(campo("Veículo",sel));f.appendChild(campo("Quilometragem total do painel",b));
        ok.onclick=function(){var k=parseInt(b.value.replace(/\D/g,""),10);if(!(k>0))return b.focus();registro(sel.value,"outro","Quilometragem",null,{km:k}).then(function(r){fim(r,FAM_NOMES[sel.value]+": "+k.toLocaleString("pt-BR")+" km anotados.")}).catch(function(e){st.textContent="Não consegui salvar: "+e.message})}}
      else{menu();return}
      f.appendChild(h("div",{class:"vfil"},ok,volta));f.appendChild(st);corpo.appendChild(f);
      setTimeout(function(){var el=f.querySelector("input:not([type=date]),select");if(el)el.focus()},50);
      [a,b].forEach(function(el){el.addEventListener("keydown",function(e){if(e.key==="Enter"&&el.tagName==="INPUT"){e.preventDefault();ok.click()}})})}
    if(inicial)form(inicial,pre);else menu()}
  var FAM_NOMES={eddie:"Eddie",olivia:"Olivia",civic:"Civic",moto:"Moto"};
  var CAP_CAMADA=null;
  function fecharCaptura(){var f=document.getElementById("capfundo");if(f)f.remove();if(CAP_CAMADA){var id=CAP_CAMADA;CAP_CAMADA=null;camadaFechar(id)}}
  document.addEventListener("keydown",function(e){if(e.key==="Escape")fecharCaptura()});
  /* compartilhado de outro app para o RAC (PWA instalado): link vira "Guardar link"; texto vira itens da lista */
  function capturaCompartilhada(){
    var q=new URLSearchParams(location.search),link=q.get("link")||"",texto=q.get("texto")||"",titulo=q.get("titulo")||"";if(!link&&!texto&&!titulo)return;
    history.replaceState(history.state,"",location.pathname+location.hash);
    var m=/https?:\/\/\S+/.exec(texto);if(!link&&m){link=m[0];texto=texto.replace(link,"").trim()}
    /* Lote 4: o dono NÃO cai mais num formulário: o que veio de outro app vira um item PENDENTE da Captura (origem "compartilhar") e a caixa abre para ele conferir o destino sugerido.
       A Fernanda (casa) segue como antes: texto vira itens da lista. */
    if(isOwner()){var corpo=[titulo&&titulo!==texto?titulo:"",texto,link].filter(Boolean).join("\n");
      precisa(["captura"]).then(function(){return capCriar({texto:corpo,origem:"compartilhar"})}).then(function(r){atuAviso(r&&r.enfileirado?"⏳ Guardado neste aparelho; sobe quando a internet voltar.":"✓ Guardado na caixa da Captura.","ok");location.hash="#caixa"},
        function(e){logErro("captura",e);atuAviso("Não consegui guardar o que foi compartilhado ("+(e&&e.message||e)+").","erro");abrirCaptura()});return}
    if(link&&isOwner())abrirCaptura("link",{link:link,titulo:titulo||texto});else abrirCaptura("compra",{texto:[titulo,texto].filter(Boolean).join(", ")})}
  /* ===== Notificação tocada (sw.js): abre a página que o aviso informa. O destino vem do servidor (Agenda, Resumo, Lista…) e não muda
     aqui. Três caminhos: o aviso do service worker (app aberto), o endereço da janela (app fechado) e o destino guardado por alguns
     minutos (iPhone que abre o início, página que estava congelada). Só páginas deste site (NUCLEO.notifHash). ===== */
  var NOTIF_CHAVE="__rac-destino";
  /* NOTIF_ULT: quando o toque numa notificação levou a outra página. A atualização automática ao voltar ao site (atuAtualizar) não pode rodar por cima: ela era da página ANTERIOR e a redesenhava (era o "abre a última página") */
  var NOTIF_ULT=0;
  function notifIr(url){var hs=NUCLEO.notifHash(url,location.href);if(hs)NOTIF_ULT=Date.now();if(hs&&location.hash!==hs)location.hash=hs;return !!hs}
  /* o destino guardado vale uma vez só: sempre é apagado; com aplicar=true, ainda leva até ele se não venceu */
  function notifPendente(aplicar){if(!window.caches)return Promise.resolve(false);var k=new URL(NOTIF_CHAVE,location.href).href;
    return caches.open("rac-dados").then(function(c){return c.match(k).then(function(r){if(!r)return false;
      return r.json().catch(function(){return null}).then(function(d){c.delete(k).catch(function(){});return aplicar&&NUCLEO.notifFresco(d,Date.now())?notifIr(d.url):false})})})
    .catch(function(){return false})}
  if(navigator.serviceWorker&&navigator.serviceWorker.addEventListener)navigator.serviceWorker.addEventListener("message",function(ev){var d=ev.data||{};
    if(d.tipo!=="rac-abrir")return;notifIr(d.url);notifPendente(false);try{if(ev.source&&ev.source.postMessage)ev.source.postMessage({tipo:"rac-ack"})}catch(e){}});   /* confirma ao service worker: sem isso ele navega a janela por conta própria */
  /* O que o service worker fez no último toque (sw.js, __rac-diag): lido uma vez, apagado; só quando precisou de reserva ou houve erro vai para Sistema → erros (diagnóstico do iPhone). */
  /* O RESULTADO de abrir a mensagem (não só "a página recebeu o aviso"): o Inbox chama notifAbriu(ok, motivo) quando o roteador terminou de abrir a mensagem do aviso (ou não conseguiu).
     Fica em __rac-aberto e é lido junto com o diagnóstico do service worker (__rac-diag). */
  function notifAbriu(ok,motivo){if(!window.caches)return;var k=new URL("__rac-aberto",location.href).href;
    caches.open("rac-dados").then(function(c){return c.put(k,new Response(JSON.stringify({quando:Date.now(),ok:!!ok,motivo:motivo||null,hash:location.hash.slice(0,12)}),{headers:{"Content-Type":"application/json"}}))}).catch(function(){})}
  function notifDiag(){if(!window.caches)return;var k1=new URL("__rac-diag",location.href).href,k2=new URL("__rac-aberto",location.href).href;
    caches.open("rac-dados").then(function(c){return Promise.all([c.match(k1),c.match(k2)]).then(function(rs){
      return Promise.all(rs.map(function(r){return r?r.json().catch(function(){return null}):null})).then(function(v){var d=v[0],a=v[1];
        if(!d)return;   /* o service worker ainda não terminou: fica para a próxima olhada */
        var recente=Date.now()-(d.quando||0)<20000;if(!a&&recente)return;   /* a mensagem ainda pode estar abrindo */
        c.delete(k1).catch(function(){});c.delete(k2).catch(function(){});
        var falhou=(a&&a.ok===false)||(d.erros&&d.erros.length)||(d.ack===false&&!(a&&a.ok));
        if(falhou)logErro("notificação",new Error("toque que não chegou à mensagem: "+JSON.stringify({sw:d,pagina:a})))})})}).catch(function(){})}

  /* ===== Voltar ao site (P-16): depois de 5 min fora, a página atual se atualiza sozinha pelo mesmo ↻ (atuAtualizar em modo
     silencioso). A decisão é do NUCLEO.atuVoltar: só o dono, sem campo com foco, sem captura aberta e não logo depois de outra
     atualização; o atuAtualizar ainda espera formulário não salvo, tarefa longa e internet. Uma vez por volta (o visibilitychange e
     o pageshow da mesma volta contam uma vez só). ===== */
  var VOLTA={saiu:0};
  function voltaFoco(){var el=document.activeElement;if(!el||el===document.body||el===document.documentElement)return false;if(el.isContentEditable)return true;
    if(el.tagName==="TEXTAREA"||el.tagName==="SELECT")return true;
    return el.tagName==="INPUT"&&!/^(button|submit|reset|checkbox|radio|range|color|file|image|hidden)$/i.test(el.type||"")}
  function voltaOlhar(ev){
    if(document.visibilityState==="hidden"){if(!VOLTA.saiu)VOLTA.saiu=Date.now();return}
    if(ev&&ev.type==="pageshow"&&!ev.persisted)return;
    if(typeof inboxBarraAtualizar==="function")inboxBarraAtualizar();   /* o selo do Inbox na barra (só o dono) */
    if(typeof ntfSinoContar==="function")ntfSinoContar();   /* o sino da Central de Notificações (só o dono; a casa não conta) */
    var saiu=VOLTA.saiu;VOLTA.saiu=0;var pend=notifPendente(true);notifDiag();if(!saiu)return;
    if(Date.now()-saiu>=300000)versaoChecar(true);   /* 5 min fora: confere se saiu versão nova (recarrega só se nada se perde) */
    /* espera o destino guardado da notificação: se o toque levou a outra página, a atualização automática da página antiga não roda */
    pend.then(function(foi){if(foi||Date.now()-NOTIF_ULT<15000)return;
      var sec=document.documentElement.getAttribute("data-sec")||"inicio";
      if(NUCLEO.atuVoltar({logado:!!PAPEL,dono:isOwner(),saiu:saiu,agora:Date.now(),ultima:ATU.ultima[sec],foco:voltaFoco(),aberto:!!$("#capfundo")}).ok)atuAtualizar(true)})}
  document.addEventListener("visibilitychange",voltaOlhar);
  window.addEventListener("pageshow",voltaOlhar);
  window.addEventListener("pagehide",function(){if(!VOLTA.saiu)VOLTA.saiu=Date.now()});

  /* ===== Estudos: listas de exercícios para analista de dados (SQL, BI e Python) ===== */
  var TRILHAS=[
    {k:"sql",n:"SQL",c:"#2E8BD8",itens:[
      ["sqlbolt","SQLBolt: as 18 lições interativas","Do SELECT básico a JOINs e agregações, direto no navegador.","https://sqlbolt.com/"],
      ["murder","SQL Murder Mystery","Resolver um crime só com consultas. Ótimo para treinar JOIN e filtro.","https://mystery.knightlab.com/"],
      ["selectstar","Select Star SQL","Livro interativo com dados reais; vai até subconsultas.","https://selectstarsql.com/"],
      ["hackerrank-sql","HackerRank: trilha de SQL","Exercícios do básico ao avançado, com correção automática.","https://www.hackerrank.com/domains/sql"],
      ["mode","Mode: SQL Tutorial (window functions)","A parte avançada: funções de janela, CTEs e performance.","https://mode.com/sql-tutorial/"],
      ["leetcode-sql50","LeetCode: Top SQL 50","As 50 questões de SQL mais pedidas em entrevista.","https://leetcode.com/studyplan/top-sql-50/"],
      ["datalemur","DataLemur: perguntas de entrevista","Questões reais de empresas, com nível de dificuldade.","https://datalemur.com/questions"],
      ["pgexercises","PostgreSQL Exercises","Treino com um banco de clube esportivo, do fácil ao difícil.","https://pgexercises.com/"]]},
    {k:"bi",n:"BI",c:"#E8A317",itens:[
      ["pl300","Microsoft Learn: trilha de Analista de Dados (Power BI)","A trilha oficial da certificação PL-300, em português.","https://learn.microsoft.com/pt-br/training/career-paths/data-analyst"],
      ["daxguide","DAX Guide","Referência de todas as funções DAX, com exemplos.","https://dax.guide/"],
      ["maven","Maven Analytics: Data Playground","Bases prontas para montar dashboards de portfólio.","https://mavenanalytics.io/data-playground"],
      ["workout","Workout Wednesday","Um desafio de dashboard por semana para recriar.","https://workout-wednesday.com/"],
      ["swd","Storytelling with Data: desafios","Treino de visualização e de contar a história dos dados.","https://community.storytellingwithdata.com/challenges"],
      ["kaggle-ds","Kaggle Datasets: um dashboard completo","Escolha uma base e monte um painel do zero até publicar.","https://www.kaggle.com/datasets"]]},
    {k:"python",n:"Python",c:"#3776AB",itens:[
      ["kaggle-py","Kaggle Learn: Python","O básico da linguagem em exercícios curtos.","https://www.kaggle.com/learn/python"],
      ["kaggle-pandas","Kaggle Learn: Pandas","Ler, filtrar, agrupar e juntar tabelas.","https://www.kaggle.com/learn/pandas"],
      ["kaggle-viz","Kaggle Learn: Data Visualization","Gráficos com seaborn.","https://www.kaggle.com/learn/data-visualization"],
      ["pandas-ex","Pandas Exercises (guipsamora)","Exercícios práticos de pandas com bases reais.","https://github.com/guipsamora/pandas_exercises"],
      ["pandas100","100 Pandas Puzzles","Cem desafios curtos para fixar o pandas.","https://github.com/ajcr/100-pandas-puzzles"],
      ["hackerrank-py","HackerRank: trilha de Python","Lógica e estruturas de dados com correção automática.","https://www.hackerrank.com/domains/python"],
      ["exercism","Exercism: trilha de Python","Exercícios com mentoria gratuita.","https://exercism.org/tracks/python"],
      ["kaggle-ml","Kaggle Learn: Intro to Machine Learning","O primeiro passo depois da análise.","https://www.kaggle.com/learn/intro-to-machine-learning"]]}];
  function feitos(){return PESSOAL.exercicios||{}}
  function wEstudos(){
    var p=wCard("Estudos de dados","livro","#B5641B",["#estudos","lista completa"],"w5"),f=feitos();
    TRILHAS.forEach(function(t){
      var n=t.itens.filter(function(i){return f[i[0]]}).length,prox=t.itens.filter(function(i){return !f[i[0]]})[0];
      p.appendChild(h("div",{class:"trilha"},h("div",{class:"top"},h("span",{text:t.n}),h("span",{class:"sub",text:n+" de "+t.itens.length})),
        h("div",{class:"bar"},h("i",{style:"width:"+Math.round(n/t.itens.length*100)+"%;background:"+t.c})),
        prox?h("span",{class:"sub"},"Próximo: ",ext(prox[3],prox[1])):h("span",{class:"sub",text:"Trilha concluída 🎉"})))});
    return p}
  function renderEstudos(){
    var root=$("#estudos-view");root.innerHTML="";var f=feitos();
    $("#cnt-estudos").textContent=Object.keys(f).length;
    root.appendChild(h("p",{class:"sub",style:"color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.5);margin:0",text:"Marque o que já terminou. O progresso fica guardado na sua conta e aparece na tela inicial."}));
    TRILHAS.forEach(function(t){
      var n=t.itens.filter(function(i){return f[i[0]]}).length,p=panel(t.n,n+" de "+t.itens.length+" concluídos");
      var l=h("div",{class:"exl"});
      t.itens.forEach(function(i){var cb=h("input",{type:"checkbox"});cb.checked=!!f[i[0]];
        cb.onchange=function(){var o=Object.assign({},feitos());if(cb.checked)o[i[0]]=new Date().toISOString().slice(0,10);else delete o[i[0]];pessoalGravar("exercicios",o);renderEstudos()};
        l.appendChild(h("label",{class:cb.checked?"done":null},cb,h("span",{class:"grow"},h("b",{text:i[1]}),h("span",{class:"sub",style:"display:block",text:i[2]})),ext(i[3],"Abrir","ghostbtn")))});
      p.appendChild(l);root.appendChild(p)})}

  entrar();
  /* App instalável (ícone RAC na tela inicial). O service worker busca sempre a versão nova na rede. */
  if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){
    navigator.serviceWorker.register("sw.js").catch(function(){})}
