/* Dia a Dia RAC — Ajustes (17/12/2026; docs/notificacoes.md): o lugar onde o dono controla o RAC sem pedir mudança de código.
   Etapa A · Central de Notificações: geral, categorias, canais e tipos (pessoal.notificacoes) + os interruptores que já existiam nos módulos
   (pessoal.resumos, newsletter.avisos, radar-config.push, mercado-alertas.cfg.push, inbox_contas.notificar), lidos e gravados aqui, nunca duplicados.
   Quem decide de verdade é o servidor: o carteiro notif_destinos (096) e cada origem consultam a mesma preferência antes de montar o aviso.
   Histórico (sino): notif_registro, só do dono. A casa (Fernanda) não tem esta página e não recebe notificações. Regras puras: NUCLEO.ntf*. */
  var AJ={aba:"notificacoes",reg:null,regErro:null,contas:null,contasErro:null,aparelhos:null,telegram:null,st:{}};
  var AJ_ABAS=[["notificacoes","Notificações"],["historico","Histórico"]];
  /* ícone (js/categorias.js) de cada categoria de aviso no Histórico */
  var AJ_ICO={resumos:"agenda",agenda:"agenda",casa:"familia",compras:"compras",radar:"compras",saude:"saude",financas:"financas",ia:"sistema",sistema:"sistema",inbox:"documentos"};

  function renderAjustes(aba){var root=$("#ajustes-view");if(!root)return;root.innerHTML="";
    if(!isOwner()){root.appendChild(rkEstado("aviso","Os ajustes são só do dono da conta."));return}
    AJ.aba=AJ_ABAS.some(function(a){return a[0]===aba})?aba:"notificacoes";$("#ptitle").textContent="Ajustes";
    var abas=h("div",{class:"aj-abas",role:"tablist","aria-label":"Ajustes"},AJ_ABAS.map(function(a){
      return h("a",{class:"rac-chip",role:"tab",href:"#ajustes/"+a[0],"aria-selected":AJ.aba===a[0]?"true":"false",text:a[1]})}));
    root.appendChild(h("div",{class:"cx aj"},h("div",{class:"rh-hero"},h("div",null,h("p",{class:"rh-hero-data",text:"Sistema"}),h("h2",{text:"Ajustes"}),
      h("p",{class:"rac-t-sec aj-sub",text:"O que o RAC te avisa, por onde e quando. Tudo vale na hora e direto no servidor: desligado aqui, o aviso nem é montado."}))),
      abas,h("div",{class:"cx-corpo stack aj-corpo"})));
    if(AJ.aba==="historico")ajHistorico();else ajNotificacoes()}
  function ajCorpo(){return $("#ajustes-view .aj-corpo")}

  /* ---------- interruptor acessível (checkbox nativo com cara de chave; o rótulo é o nome do que liga) ---------- */
  function ajChave(rotulo,ligado,aoMudar,opc){opc=opc||{};var id="aj-ch-"+(opc.id||rotulo).replace(/[^a-z0-9]+/gi,"-").toLowerCase();
    var inp=h("input",{type:"checkbox",class:"aj-chave-in",id:id,role:"switch","aria-checked":ligado?"true":"false"});inp.checked=!!ligado;if(opc.desligado)inp.disabled=true;
    inp.onchange=function(){inp.setAttribute("aria-checked",inp.checked?"true":"false");aoMudar(inp.checked,inp)};
    return h("label",{class:"aj-chave"+(opc.forte?" aj-chave--forte":""),"for":id},h("span",{class:"aj-chave-rot"},h("b",{class:"rac-t-cartao",text:rotulo}),opc.sub?h("span",{class:"rac-t-sec",text:opc.sub}):null),
      inp,h("span",{class:"aj-chave-trilho","aria-hidden":"true"},h("span",{class:"aj-chave-bola"})))}
  function ajStatus(msg){var s=$("#ajustes-view .aj-status");if(s)s.textContent=msg}
  function ajGravar(chave,valor){ajStatus("Salvando…");pessoalGravar(chave,valor,function(m){ajStatus(m||"✓ Salvo. Vale a partir do próximo aviso.")})}
  function ajPrefs(){return NUCLEO.ntfPrefs(PESSOAL.notificacoes)}
  function ajMudar(caminho,valor){var nv=NUCLEO.ntfAlterar(PESSOAL.notificacoes,caminho,valor);ajGravar("notificacoes",nv);ajNotificacoes()}

  /* ---------- os interruptores que já existiam nos módulos (fonte): ler e gravar no mesmo lugar ---------- */
  function ajFonteLigada(fonte,tipo){
    if(fonte==="resumos")return NUCLEO.rsmConfig(PESSOAL.resumos)[tipo].ativo;
    if(fonte==="newsletter")return !(PESSOAL.newsletter&&PESSOAL.newsletter.avisos===false);
    if(fonte==="radar-config")return !(PESSOAL["radar-config"]&&PESSOAL["radar-config"].push&&PESSOAL["radar-config"].push.on===false);
    if(fonte==="mercado-alertas"){var m=PESSOAL["mercado-alertas"];return !(m&&m.cfg&&m.cfg.push&&m.cfg.push.on===false)}
    return true}
  function ajFonteGravar(fonte,tipo,v){
    if(fonte==="resumos"){var c=NUCLEO.rsmConfig(PESSOAL.resumos);c[tipo].ativo=v;ajGravar("resumos",c);return}
    if(fonte==="newsletter"){ajGravar("newsletter",Object.assign({},PESSOAL.newsletter||{},{avisos:v}));return}
    if(fonte==="radar-config"){var r=Object.assign({},PESSOAL["radar-config"]||{});r.push=Object.assign({},r.push||{},{on:v});ajGravar("radar-config",r);return}
    if(fonte==="mercado-alertas"){var m=Object.assign({v:1},PESSOAL["mercado-alertas"]||{});m.cfg=Object.assign({},m.cfg||{});m.cfg.push=Object.assign({},m.cfg.push||{},{on:v});ajGravar("mercado-alertas",m)}}

  /* ---------- aba Notificações ---------- */
  function ajNotificacoes(){var corpo=ajCorpo();if(!corpo)return;corpo.innerHTML="";var p=ajPrefs();
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    /* 1. geral */
    var geral=ajChave("Notificações do RAC",p.ativo,function(v){ajMudar("ativo",v)},{id:"geral",forte:true,sub:p.ativo?"Ligadas. Cada categoria abaixo pode ser ajustada.":"Tudo desligado: nenhum aviso é montado nem enviado (nem push, nem no RAC)."});
    corpo.appendChild(rkCard(null,h("div",{class:"stack"},geral,
      h("div",{class:"aj-linha-info"},rkSelo(p.ativo?"ok":"neutro",p.ativo?"Ativas":"Desligadas"),h("span",{class:"rac-t-legenda",text:"A Fernanda não recebe notificações do RAC (decisão sua, 17/12/2026)."}))),{classe:"aj-geral"}));
    /* 2. este aparelho e os canais */
    corpo.appendChild(ajCanais());
    /* 3. categorias */
    var cats=h("div",{class:"aj-cats"});
    NUCLEO.NTF_CATALOGO.filter(function(c){return !c.externo}).forEach(function(c){cats.appendChild(ajCategoria(c,p))});
    corpo.appendChild(rkSecao("Categorias","O que você recebe",cats));
    /* 4. contas externas: e-mail novo nas caixas conectadas, separado do que o RAC manda */
    corpo.appendChild(rkSecao("Contas conectadas","Alertas de contas externas",ajExternas(p)));
    ajUltimos();ajCarregarContas();ajCarregarAparelhos()}

  function ajCanais(){var box=h("div",{class:"stack"});
    var lista=h("ul",{class:"rac-lista rac-lista--leve aj-canais","data-cat":"none"});
    function linha(nome,sub,selo){return h("li",null,h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:nome}),h("span",{class:"rac-t-sec",text:sub})),h("span",{class:"rac-linha-meta"},selo)))}
    var n=AJ.aparelhos;
    lista.appendChild(linha("Notificação no aparelho (push)",n==null?"Conferindo os aparelhos inscritos…":n===0?"Nenhum aparelho inscrito: ative abaixo, neste aparelho.":n+(n===1?" aparelho inscrito.":" aparelhos inscritos."),
      rkSelo(n==null?"neutro":n?"ok":"aviso",n==null?"…":n?"Conectado":"Sem aparelho")));
    lista.appendChild(linha("Aviso no RAC (sino)","Fica no Histórico por 90 dias, mesmo quando o push está desligado.",rkSelo("ok","Ativo")));
    lista.appendChild(linha("E-mail do RAC","O RAC não manda e-mail próprio hoje. Nada é enviado por e-mail.",rkSelo("neutro","Não disponível")));
    var tg=AJ.telegram;
    lista.appendChild(linha("Telegram",tg==null?"Conferindo…":/sem Telegram/i.test(tg)?"Sem bot configurado no servidor: nada vai para o Telegram.":"Última mensagem da rotina das 6h: "+tg+".",
      rkSelo(tg==null?"neutro":/sem Telegram/i.test(tg)?"neutro":/enviado/.test(tg)?"ok":"aviso",tg==null?"…":/sem Telegram/i.test(tg)?"Não configurado":/enviado/.test(tg)?"Conectado":"Com falha")));
    box.appendChild(lista);box.appendChild(ajAparelho());
    return rkSecao("Canais","Por onde chega",box)}

  /* este aparelho: inscrição de push (a mesma de antes, que ficava em Sistema) */
  function ajAparelho(){
    var st=h("p",{class:"rac-t-sec",role:"status",text:"Conferindo este aparelho…"}),at=rkBtn("pri","Ativar neste aparelho",{hidden:""}),te=rkBtn("sec","Mandar um teste",{hidden:""}),de=rkBtn("ter","Desativar neste aparelho",{hidden:""});
    var pode="serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
    function reg(){return Promise.race([navigator.serviceWorker.ready,new Promise(function(_,n){setTimeout(function(){n(new Error("o app ainda está se instalando; recarregue a página"))},5000)})])}
    function chamar(corpo){return SB.functions.invoke("garmin",{body:corpo}).then(function(r){
      if(r.error){var c=r.error.context;return (c&&c.json?c.json().catch(function(){return {}}):Promise.resolve({})).then(function(j){throw new Error(j.erro||r.error.message)})}
      if(r.data&&r.data.erro)throw new Error(r.data.erro);return r.data})}
    function bytes(b64){var s=atob(b64.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((b64.length+3)%4)),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
    function estado(){
      if(!pode){st.textContent="Este navegador não recebe notificações do site."+(/iPhone|iPad/.test(navigator.userAgent)?" No iPhone, instale o site na tela de início (Compartilhar → Adicionar à Tela de Início) e abra por lá.":"");return}
      reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){at.hidden=!!s;te.hidden=de.hidden=!s;at.disabled=false;
        st.textContent=s?"✓ Este aparelho recebe as notificações.":Notification.permission==="denied"?"As notificações do site estão bloqueadas nas configurações do navegador. Libere lá e volte aqui.":"Este aparelho não recebe notificações."})
        .catch(function(e){st.textContent="Não consegui conferir ("+e.message+")."})}
    at.onclick=function(){at.disabled=true;st.textContent="Pedindo permissão…";
      /* o pedido de permissão precisa sair direto do toque (exigência do iPhone) */
      Notification.requestPermission().then(function(perm){if(perm!=="granted")throw new Error("a permissão não foi dada");return Promise.all([reg(),chamar({tipo:"push_chave"})])})
        .then(function(r){return r[0].pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(r[1].publica)})})
        .then(function(s){var j=s.toJSON();return SB.from("push_inscricoes").upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,aparelho:navigator.userAgent.slice(0,160)},{onConflict:"endpoint"}).then(sbOk)})
        .then(function(){estado();AJ.aparelhos=null;ajCarregarAparelhos()},function(e){at.disabled=false;logErro("notificações",e);st.textContent="Não consegui ativar: "+e.message})};
    te.onclick=function(){te.disabled=true;st.textContent="Mandando…";chamar({tipo:"push_teste"}).then(function(d){st.textContent="Teste: "+d.resultado+". Deve chegar em alguns segundos."},function(e){st.textContent="Não consegui mandar: "+e.message}).then(function(){te.disabled=false})};
    de.onclick=function(){reg().then(function(r){return r.pushManager.getSubscription()}).then(function(s){if(!s)return;return SB.from("push_inscricoes").delete().eq("endpoint",s.endpoint).then(function(){return s.unsubscribe()})})
      .then(function(){estado();AJ.aparelhos=null;ajCarregarAparelhos()},function(e){st.textContent="Não consegui desativar: "+e.message})};
    estado();return rkCard("Este aparelho",h("div",{class:"stack"},st,h("div",{class:"aj-botoes"},at,te,de)),{variante:"plano"})}
  function ajCarregarAparelhos(){if(AJ.aparelhos!=null&&AJ.telegram!=null)return;
    Promise.all([Promise.resolve(SB.from("push_inscricoes").select("id",{count:"exact",head:true})).then(function(r){return r.error?null:r.count},function(){return null}),
      Promise.resolve(SB.from("rotina_log").select("resumo").order("quando",{ascending:false}).limit(1)).then(sbOk).then(function(l){var a=((l[0]||{}).resumo||{}).alertas||{};return a.telegram||"sem Telegram configurado"},function(){return "sem Telegram configurado"})])
      .then(function(r){AJ.aparelhos=r[0]==null?0:r[0];AJ.telegram=r[1];if(AJ.aba==="notificacoes"&&ajCorpo()){var v=ajCorpo().querySelector(".aj-canais");if(v){var s=ajCanais();v.closest(".rac-secao").replaceWith(s)}}})}

  /* uma categoria: estado, último aviso, chave geral dela, canais e cada tipo */
  function ajCategoria(c,p){var cp=p.cats[c.k],est=NUCLEO.ntfEstadoCat(PESSOAL.notificacoes,c.k);
    var seloTxt={ativa:["ok","Ativa"],parcial:["info","Em parte"],desligada:["neutro","Desligada"],sem_aviso:["neutro","Sem avisos"]}[est]||["neutro",est];
    var card=h("div",{class:"rac-card aj-cat","data-cat":c.k});
    var cab=h("div",{class:"aj-cat-cab"},h("div",{class:"aj-cat-tit"},h("h3",{class:"rac-t-cartao",text:c.nome}),rkSelo(seloTxt[0],seloTxt[1])),
      c.tipos.length?ajChave("Ligar "+c.nome,cp.ativo&&p.ativo,function(v){ajMudar(c.k+".ativo",v)},{id:"cat-"+c.k,desligado:!p.ativo}):null);
    card.appendChild(cab);
    card.appendChild(h("p",{class:"rac-t-sec aj-cat-desc",text:c.semAviso||c.desc}));
    if(c.tipos.length)card.appendChild(h("p",{class:"rac-t-legenda aj-cat-ult","data-ult":c.k,text:c.tipos.some(function(t){return t.canal==="push"})?"Último aviso: conferindo…":"Chega pelos resumos da manhã e da noite."}));
    if(!c.tipos.length||!p.ativo||!cp.ativo)return card;
    var temPush=c.tipos.some(function(t){return t.canal==="push"});
    if(temPush)card.appendChild(h("div",{class:"aj-canais-cat"},h("span",{class:"rac-t-rotulo",text:"Canais"}),
      ajChave("Push no aparelho",cp.push,function(v){ajMudar(c.k+".push",v)},{id:"push-"+c.k}),
      ajChave("No RAC (sino)",cp.interno,function(v){ajMudar(c.k+".interno",v)},{id:"int-"+c.k})));
    var tipos=h("div",{class:"aj-tipos"});
    c.tipos.forEach(function(t){tipos.appendChild(ajTipo(c,t,cp))});
    card.appendChild(tipos);return card}
  function ajTipo(c,t,cp){var via=t.canal==="push"?"Notificação própria":"Linha do resumo";
    if(t.fonte&&t.fonte!=="inbox"){var lig=ajFonteLigada(t.fonte,t.k);
      var ch=ajChave(t.nome,lig,function(v){ajFonteGravar(t.fonte,t.k,v);setTimeout(ajNotificacoes,0)},{id:c.k+"-"+t.k,sub:via+(t.fonte==="resumos"?"":" · o mesmo ajuste da tela do módulo")});
      if(t.fonte!=="resumos")return ch;
      var cfg=NUCLEO.rsmConfig(PESSOAL.resumos),sel=h("select",{class:"aj-hora","aria-label":"Hora do "+t.nome.toLowerCase()},NUCLEO.rsmHoras(t.k).map(function(hr){var o=h("option",{value:String(hr),text:hr+"h"});if(hr===cfg[t.k].hora)o.selected=true;return o}));
      sel.disabled=!lig;sel.onchange=function(){var c2=NUCLEO.rsmConfig(PESSOAL.resumos);c2[t.k].hora=+sel.value;ajGravar("resumos",c2)};
      var env=PESSOAL.resumosEnviados||{};
      return h("div",{class:"aj-tipo-hora"},ch,h("div",{class:"aj-hora-linha"},h("span",{class:"rac-t-legenda",text:"Hora (Brasília)"}),sel,h("span",{class:"rac-t-legenda",text:"Último: "+NUCLEO.rsmUltimo(env,t.k,hojeISO())})))}
    return ajChave(t.nome,cp.tipos[t.k],function(v){ajMudar(c.k+".tipos."+t.k,v)},{id:c.k+"-"+t.k,sub:via})}

  /* contas externas: e-mail novo (inbox_contas.notificar, por conta) e o que não é suportado, dito com clareza */
  function ajExternas(p){var box=h("div",{class:"stack"}),c=NUCLEO.ntfCatDef("inbox"),cp=p.cats.inbox;
    box.appendChild(h("p",{class:"rac-t-sec",text:"Aqui são avisos sobre o que acontece fora do RAC (uma caixa de e-mail conectada), diferentes das notificações que o próprio RAC manda."}));
    var card=h("div",{class:"rac-card aj-cat","data-cat":"inbox"});
    card.appendChild(h("div",{class:"aj-cat-cab"},h("div",{class:"aj-cat-tit"},h("h3",{class:"rac-t-cartao",text:c.nome})),
      ajChave("Ligar "+c.nome,cp.ativo&&p.ativo,function(v){ajMudar("inbox.ativo",v)},{id:"cat-inbox",desligado:!p.ativo})));
    card.appendChild(h("p",{class:"rac-t-sec aj-cat-desc",text:c.desc+" O aviso mostra remetente e assunto só no aparelho: o Histórico guarda apenas “E-mail novo”."}));
    card.appendChild(h("p",{class:"rac-t-legenda aj-cat-ult","data-ult":"inbox",text:"Último aviso: conferindo…"}));
    if(p.ativo&&cp.ativo){
      card.appendChild(h("div",{class:"aj-canais-cat"},h("span",{class:"rac-t-rotulo",text:"Canais"}),
        ajChave("Push no aparelho",cp.push,function(v){ajMudar("inbox.push",v)},{id:"push-inbox"}),ajChave("No RAC (sino)",cp.interno,function(v){ajMudar("inbox.interno",v)},{id:"int-inbox"})));
      var contas=h("div",{class:"aj-tipos aj-contas"});card.appendChild(contas);ajDesenharContas(contas)}
    box.appendChild(card);
    var ns=h("ul",{class:"rac-lista rac-lista--leve","data-cat":"none"},[["Bancos, cartões e instituições financeiras","O RAC não recebe avisos de bancos. Minhas Finanças funciona por importação, sem conexão que avise."],
      ["Outras contas (redes sociais, lojas, apps)","Sem integração que mande avisos para o RAC."]].map(function(x){
        return h("li",null,h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:x[0]}),h("span",{class:"rac-t-sec",text:x[1]})),h("span",{class:"rac-linha-meta"},rkSelo("neutro","Não suportado"))))}));
    box.appendChild(ns);return box}
  function ajCarregarContas(){if(AJ.contas!=null)return;
    Promise.resolve(SB.from("inbox_contas").select("id,provedor,apelido,endereco,estado,notificar").order("criado_em")).then(sbOk).then(function(l){AJ.contas=l||[];AJ.contasErro=null},function(e){AJ.contas=[];AJ.contasErro=String(e&&e.message||e)})
      .then(function(){var v=document.querySelector("#ajustes-view .aj-contas");if(v)ajDesenharContas(v)})}
  function ajDesenharContas(box){box.innerHTML="";
    if(AJ.contas==null){box.appendChild(rkEstado("carregando","Lendo as contas de e-mail…"));return}
    if(AJ.contasErro){box.appendChild(rkEstado("erro","Não consegui ler as contas ("+AJ.contasErro.slice(0,60)+")."));return}
    if(!AJ.contas.length){box.appendChild(rkEstado("vazio","Nenhuma conta de e-mail conectada. Conecte no RAC Inbox.",rkLink("sec","Abrir o Inbox","#inbox")));return}
    var NOME={gmail:"Gmail",outlook:"Outlook",icloud:"iCloud"};
    AJ.contas.forEach(function(c){var ativa=c.estado==="ativa"||c.estado==null,rot=(NOME[c.provedor]||c.provedor)+(c.apelido?" · "+c.apelido:"");
      box.appendChild(ajChave(rot,c.notificar!==false&&ativa,function(v,inp){inp.disabled=true;ajStatus("Salvando…");
        Promise.resolve(SB.from("inbox_contas").update({notificar:v}).eq("id",c.id)).then(sbOk).then(function(){c.notificar=v;ajStatus("✓ Salvo. Vale a partir do próximo e-mail.")},function(e){inp.checked=!v;ajStatus("Não consegui salvar: "+NUCLEO.erroHumano(e))}).then(function(){inp.disabled=false})},
        {id:"conta-"+c.id,desligado:!ativa,sub:ativa?"E-mail novo nesta conta":"Conta "+(c.estado||"desconectada")+": reconecte no Inbox"}))})}

  /* o último aviso de cada categoria (do histórico) */
  function ajUltimos(){Promise.resolve(SB.from("notif_registro").select("cat,quando,status").order("quando",{ascending:false}).limit(200)).then(sbOk).then(function(l){var u={};(l||[]).forEach(function(r){if(!u[r.cat])u[r.cat]=r});
      Array.prototype.forEach.call(document.querySelectorAll("#ajustes-view [data-ult]"),function(el){var k=el.getAttribute("data-ult"),r=u[k];if(/resumos da manhã/.test(el.textContent)&&!r)return;
        el.textContent=r?"Último aviso: "+ajQuando(r.quando)+" · "+NUCLEO.ntfStatus(r).texto:"Último aviso: nenhum ainda"})},
    function(){Array.prototype.forEach.call(document.querySelectorAll("#ajustes-view [data-ult]"),function(el){if(/conferindo/.test(el.textContent))el.textContent="Último aviso: não consegui ler o histórico."})})}
  function ajQuando(iso){var d=new Date(iso),m=Math.round((Date.now()-d.getTime())/6e4);
    return m<1?"agora":m<60?"há "+m+" min":m<1440?"há "+Math.round(m/60)+" h":d.toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}

  /* ---------- aba Histórico (o sino) ---------- */
  function ajHistorico(){var corpo=ajCorpo();if(!corpo)return;corpo.innerHTML="";
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    var lista=h("div",{class:"aj-hist"},rkEstado("carregando","Lendo o histórico…"));
    var lidas=rkBtn("sec","Marcar tudo como lido"),limpar=rkBtn("ter","Limpar o histórico"),sinais=rkLink("ter","Ver os Sinais","#sinais");
    corpo.appendChild(h("div",{class:"aj-botoes"},lidas,limpar,sinais));corpo.appendChild(lista);
    lidas.onclick=function(){lidas.disabled=true;Promise.resolve(SB.from("notif_registro").update({lido:true}).eq("lido",false)).then(sbOk).then(function(){ajStatus("✓ Tudo marcado como lido.");ntfSinoContar();ajHistorico()},function(e){lidas.disabled=false;ajStatus("Não consegui: "+NUCLEO.erroHumano(e))})};
    limpar.onclick=function(){if(!confirm("Apagar todo o histórico de notificações? As preferências não mudam."))return;limpar.disabled=true;
      Promise.resolve(SB.from("notif_registro").delete().gte("id",0)).then(sbOk).then(function(){ajStatus("✓ Histórico apagado.");ntfSinoContar();ajHistorico()},function(e){limpar.disabled=false;ajStatus("Não consegui: "+NUCLEO.erroHumano(e))})};
    Promise.resolve(SB.from("notif_registro").select("id,quando,cat,tipo,titulo,corpo,url,status,motivo,interno,aparelhos,entregues,lido").order("quando",{ascending:false}).limit(150)).then(sbOk).then(function(l){lista.innerHTML="";
      if(!l.length){lista.appendChild(rkEstado("vazio","Nenhuma notificação ainda. Os avisos do RAC aparecem aqui assim que saírem."));return}
      var dias={};l.forEach(function(r){var d=new Date(r.quando).toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"2-digit"});(dias[d]=dias[d]||[]).push(r)});
      Object.keys(dias).forEach(function(d){lista.appendChild(h("h3",{class:"rac-t-rotulo aj-hist-dia",text:d}));
        lista.appendChild(h("ul",{class:"rac-lista"},dias[d].map(function(r){var cd=NUCLEO.ntfCatDef(r.cat),st=NUCLEO.ntfStatus(r),hora=new Date(r.quando).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
          var corpo=[r.lido?null:h("span",{class:"rac-marca rac-marca--info","aria-label":"não lido"}),h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:r.titulo}),
            r.corpo?h("span",{class:"rac-t-sec aj-hist-corpo",text:r.corpo}):null,h("span",{class:"rac-t-legenda",text:(cd?cd.nome:r.cat)+" · "+hora})),h("span",{class:"rac-linha-meta"},rkSelo(st.tipo,st.texto))];
          return h("li",{class:r.lido?null:"aj-nao-lido","data-cat":AJ_ICO[r.cat]||"sistema"},r.url?h("a",{class:"rac-linha-item",href:r.url.replace(/^\.\//,"")},corpo):h("div",{class:"rac-linha-item"},corpo))})))});
      /* abrir o histórico marca como lido o que estava aqui (o sino zera) */
      if(l.some(function(r){return !r.lido}))Promise.resolve(SB.from("notif_registro").update({lido:true}).eq("lido",false)).then(function(){ntfSinoContar()},function(){})},
    function(e){lista.innerHTML="";var t=rkBtn("sec","Tentar de novo");t.onclick=ajHistorico;
      lista.appendChild(rkEstado("erro",/notif_registro|relation|schema cache/i.test(e&&e.message||"")?"O histórico ainda não existe no banco (migration 096).":"Não consegui ler o histórico ("+NUCLEO.erroHumano(e)+").",t))})}
