/* Dia a Dia RAC — Ajustes (17/12/2026; docs/notificacoes.md): o lugar onde o dono controla o RAC sem pedir mudança de código.
   Etapa A · Central de Notificações: geral, categorias, canais e tipos (pessoal.notificacoes) + os interruptores que já existiam nos módulos
   (pessoal.resumos, newsletter.avisos, radar-config.push, mercado-alertas.cfg.push, inbox_contas.notificar), lidos e gravados aqui, nunca duplicados.
   Quem decide de verdade é o servidor: o carteiro notif_destinos (096) e cada origem consultam a mesma preferência antes de montar o aviso.
   Histórico (sino): notif_registro, só do dono. A casa (Fernanda) não tem esta página e não recebe notificações. Regras puras: NUCLEO.ntf*. */
  var AJ={aba:"notificacoes",reg:null,regErro:null,contas:null,contasErro:null,aparelhos:null,telegram:null,st:{}};
  var AJ_ABAS=[["notificacoes","Notificações"],["historico","Histórico"],["menu","Menu"],["modulos","Módulos"],["barra","Barra do celular"],["inicio","Hoje e Início"],["pedidos","Pedidos"]];
  /* o texto do topo de cada aba */
  var AJ_SUB={notificacoes:"O que o RAC te avisa, por onde e quando. Tudo vale na hora e direto no servidor: desligado aqui, o aviso nem é montado.",historico:"O que o RAC te avisou nos últimos 90 dias.",
    menu:"Arraste para mudar a ordem e os grupos do menu lateral. A prévia aparece no menu na hora; só vale depois de Salvar. Ocultar tira do menu, mas a página continua abrindo pela Busca e por links.",
    modulos:"Pause o que não está usando agora: sai do menu e da barra do celular, sem apagar nada.",barra:"Os 4 atalhos da barra de baixo no celular. O “Mais” fica sempre no fim e abre o menu completo.",
    inicio:"Em que página o RAC abre e quais cartões aparecem no RAC Hoje e no Início, em que ordem. Cartão oculto nem é carregado.",
    pedidos:"Escreva aqui o que quer mudar no RAC. O pedido entra numa fila, o Claude Code atende e responde nesta página, com o link da mudança."};
  /* ícone (js/categorias.js) de cada categoria de aviso no Histórico */
  var AJ_ICO={resumos:"agenda",agenda:"agenda",casa:"familia",compras:"compras",radar:"compras",saude:"saude",financas:"financas",ia:"sistema",sistema:"sistema",inbox:"documentos"};

  function renderAjustes(aba,extra){var root=$("#ajustes-view");if(!root)return;root.innerHTML="";
    if(!isOwner()){root.appendChild(rkEstado("aviso","Os ajustes são só do dono da conta."));return}
    AJ.aba=AJ_ABAS.some(function(a){return a[0]===aba})?aba:"notificacoes";$("#ptitle").textContent="Ajustes";
    var abas=h("div",{class:"aj-abas",role:"tablist","aria-label":"Ajustes"},AJ_ABAS.map(function(a){
      return h("a",{class:"rac-chip",role:"tab",href:"#ajustes/"+a[0],"aria-selected":AJ.aba===a[0]?"true":"false",text:a[1]})}));
    root.appendChild(h("div",{class:"cx aj"},h("p",{class:"rac-t-sec aj-sub",text:AJ_SUB[AJ.aba]}),
      abas,h("div",{class:"cx-corpo stack aj-corpo"})));
    if(AJ.aba!=="menu")ajMenuDescartar();if(AJ.aba!=="barra")AJ.bar=null;if(AJ.aba!=="inicio")AJ.crt=null;
    if(AJ.aba==="historico")ajHistorico();else if(AJ.aba==="menu")ajMenu();else if(AJ.aba==="modulos")ajModulos();else if(AJ.aba==="barra")ajBarra();else if(AJ.aba==="inicio")ajInicio();else if(AJ.aba==="pedidos")ajPedidos(extra);else ajNotificacoes()}
  function ajCorpo(){return $("#ajustes-view .aj-corpo")}

  /* ---------- interruptor acessível (checkbox nativo com cara de chave; o rótulo é o nome do que liga) ---------- */
  function ajChave(rotulo,ligado,aoMudar,opc){opc=opc||{};var id="aj-ch-"+(opc.id||rotulo).replace(/[^a-z0-9]+/gi,"-").toLowerCase();
    var inp=h("input",{type:"checkbox",class:"aj-chave-in",id:id,role:"switch","aria-checked":ligado?"true":"false"});inp.checked=!!ligado;if(opc.desligado)inp.disabled=true;
    inp.onchange=function(){inp.setAttribute("aria-checked",inp.checked?"true":"false");aoMudar(inp.checked,inp)};
    return h("label",{class:"aj-chave"+(opc.forte?" aj-chave--forte":""),"for":id},h("span",{class:"aj-chave-rot"},h("b",{class:"rac-t-cartao",text:rotulo}),opc.sub?h("span",{class:"rac-t-sec",text:opc.sub}):null),
      inp,h("span",{class:"aj-chave-trilho","aria-hidden":"true"},h("span",{class:"aj-chave-bola"})))}
  function ajStatus(msg){var s=AJ.crtTela?AJ.crtRaiz.querySelector(".aj-status"):$("#ajustes-view .aj-status");if(s)s.textContent=msg}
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
      h("div",{class:"aj-linha-info"},rkSelo(p.ativo?"ok":"neutro",p.ativo?"Ativas":"Desligadas"),h("span",{class:"rac-t-legenda",text:"A Fernanda recebe só o aviso semanal de Compras."}))),{classe:"aj-geral"}));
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
    function estado(){pushAp.estado().then(function(e){
        if(e==="sem_suporte"){st.textContent="Este navegador não recebe notificações do site."+(/iPhone|iPad/.test(navigator.userAgent)?PUSH_IPHONE:"");return}
        var on=e==="ligado";at.hidden=on;te.hidden=de.hidden=!on;at.disabled=false;
        st.textContent=on?"✓ Este aparelho recebe as notificações.":e==="bloqueado"?"As notificações do site estão bloqueadas nas configurações do navegador. Libere lá e volte aqui.":"Este aparelho não recebe notificações."})
        .catch(function(e){st.textContent="Não consegui conferir ("+e.message+")."})}
    at.onclick=function(){at.disabled=true;st.textContent="Pedindo permissão…";
      pushAp.ativar().then(function(){estado();AJ.aparelhos=null;ajCarregarAparelhos()},function(e){at.disabled=false;logErro("notificações",e);st.textContent="Não consegui ativar: "+e.message})};
    te.onclick=function(){te.disabled=true;st.textContent="Mandando…";pushAp.chamar({tipo:"push_teste"}).then(function(d){st.textContent="Teste: "+d.resultado+". Deve chegar em alguns segundos."},function(e){st.textContent="Não consegui mandar: "+e.message}).then(function(){te.disabled=false})};
    de.onclick=function(){pushAp.desativar()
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
  function ajTipo(c,t,cp){var via=t.casa?"Notificação própria, só no aparelho da Fernanda; ela ativa em Compras → Resumo":t.canal==="push"?"Notificação própria":"Linha do resumo";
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
    /* bancos: a conexão do Open Finance existe e sincroniza, mas não manda aviso. Sem ler mf_* aqui: Minhas Finanças é isolada (só a tela dela lê; há teste) */
    var ns=h("ul",{class:"rac-lista rac-lista--leve","data-cat":"none"},[["Bancos e cartões conectados em Minhas Finanças","A conexão pelo Open Finance sincroniza os dados, mas os bancos não mandam avisos ao RAC. O estado de cada conexão fica em Minhas Finanças.","Sem avisos"],
      ["Outras contas (redes sociais, lojas, apps)","Sem integração que mande avisos para o RAC.","Não suportado"]].map(function(x){
        return h("li",null,h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:x[0]}),h("span",{class:"rac-t-sec",text:x[1]})),h("span",{class:"rac-linha-meta"},rkSelo("neutro",x[2]))))}));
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
      Object.keys(dias).forEach(function(d){lista.appendChild(h("h3",{class:"rac-t-rotulo aj-hist-dia",text:cap(d)}));
        lista.appendChild(h("ul",{class:"rac-lista"},dias[d].map(function(r){var cd=NUCLEO.ntfCatDef(r.cat),st=NUCLEO.ntfStatus(r),hora=new Date(r.quando).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
          var corpo=[r.lido?null:h("span",{class:"rac-marca rac-marca--info","aria-label":"não lido"}),h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:r.titulo}),
            r.corpo?h("span",{class:"rac-t-sec aj-hist-corpo",text:r.corpo}):null,h("span",{class:"rac-t-legenda",text:(cd?cd.nome:r.cat)+" · "+hora+(r.interno===false?" · fora do sino (desligado nesta categoria)":"")})),h("span",{class:"rac-linha-meta"},rkSelo(st.tipo,st.texto))];
          return h("li",{class:r.lido?null:"aj-nao-lido","data-cat":AJ_ICO[r.cat]||"sistema"},r.url?h("a",{class:"rac-linha-item",href:r.url.replace(/^\.\//,"")},corpo):h("div",{class:"rac-linha-item"},corpo))})))});
      /* abrir o histórico marca como lido o que estava aqui (o sino zera) */
      if(l.some(function(r){return !r.lido}))Promise.resolve(SB.from("notif_registro").update({lido:true}).eq("lido",false)).then(function(){ntfSinoContar()},function(){})},
    function(e){lista.innerHTML="";var t=rkBtn("sec","Tentar de novo");t.onclick=ajHistorico;
      lista.appendChild(rkEstado("erro",/notif_registro|relation|schema cache/i.test(e&&e.message||"")?"O histórico ainda não existe no banco (migration 096).":"Não consegui ler o histórico ("+NUCLEO.erroHumano(e)+").",t))})}


  /* ===== Etapa B · Menu, Módulos e Barra do celular (18/12/2026; docs/ajustes.md). Só o dono; a casa (Fernanda) não tem esta página e o menu dela não muda.
     Guardado em pessoal.menu, pessoal.modulos e pessoal.barra (vale em todos os aparelhos). Regras puras: NUCLEO.mnu*, modNormalizar, barNormalizar; quem aplica no menu e na barra é js/rotas.js. ===== */
  var AJ_SVG={arrastar:'<circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>',
    olho:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',olhoNao:'<path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    lapis:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',lixo:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',cima:'<path d="m6 15 6-6 6 6"/>',baixo:'<path d="m6 9 6 6 6-6"/>',
    mais:'<path d="M12 5v14M5 12h14"/>',grade:'<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'};
  function ajSvg(k){var s=h("span",{class:"aj-svg","aria-hidden":"true"});s.innerHTML='<svg viewBox="0 0 24 24" fill="'+(k==="arrastar"?"currentColor":"none")+'" stroke="'+(k==="arrastar"?"none":"currentColor")+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+AJ_SVG[k]+"</svg>";return s}
  function ajIcoBtn(ico,rot,fn,extra){var a={type:"button",class:"rac-btn rac-btn--icone aj-ib","aria-label":rot,title:rot};if(extra)Object.keys(extra).forEach(function(k){a[k]=extra[k]});var b=h("button",a);b.appendChild(ajSvg(ico));b.onclick=fn;return b}
  function ajCopia(x){return JSON.parse(JSON.stringify(x))}

  /* ---------- aba Menu: rascunho (AJ.mnu) × salvo (AJ.mnuBase); a prévia vai para o menu lateral de verdade ---------- */
  function ajMenuDescartar(){if(!AJ.mnu)return;var sujo=!NUCLEO.mnuIgual(AJ.mnu,AJ.mnuBase);AJ.mnu=AJ.mnuBase=null;if(sujo)rotasPersonalizar()}
  /* saiu dos Ajustes (ou da aba Menu) sem salvar: o menu volta ao salvo */
  window.addEventListener("hashchange",function(){if(!/^#ajustes\/menu/.test(location.hash))ajMenuDescartar();if(!/^#ajustes\/barra/.test(location.hash))AJ.bar=null;if(!/^#ajustes\/inicio/.test(location.hash)||AJ.crtTela)AJ.crt=null;AJ.crtTela=null});
  function ajMenuMudou(msg){rotasPersonalizar(AJ.mnu);ajMenu();if(msg)ajStatus(msg)}
  function ajMenu(){var corpo=ajCorpo();if(!corpo)return;var rolar=scrollY;corpo.innerHTML="";
    if(!AJ.mnu){AJ.mnuBase=rotasMenuLayout();AJ.mnu=ajCopia(AJ.mnuBase)}
    var sujo=!NUCLEO.mnuIgual(AJ.mnu,AJ.mnuBase),paus=modPausados();
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    var salvar=rkBtn("pri","Salvar o menu"),cancelar=rkBtn("sec","Cancelar"),restaurar=rkBtn("ter","Restaurar original"),ver=rkBtn("ter","Ver o menu",{class:"rac-btn rac-btn--ter aj-so-cel"});
    salvar.disabled=cancelar.disabled=!sujo;
    salvar.onclick=ajMenuSalvar;
    cancelar.onclick=function(){AJ.mnu=ajCopia(AJ.mnuBase);ajMenuMudou("Alterações descartadas: o menu voltou ao que estava salvo.")};
    restaurar.onclick=function(){AJ.mnu=NUCLEO.mnuPadrao(rotasMenuItens());ajMenuMudou("Menu original na prévia (grupos, ordem e tudo visível). Salve para valer.")};
    ver.onclick=function(){setSide(true)};
    corpo.appendChild(h("div",{class:"aj-mn-barra"+(sujo?" aj-mn-sujo":"")},h("span",{class:"aj-mn-estado"},rkSelo(sujo?"aviso":"ok",sujo?"Prévia, ainda não salva":"Menu salvo")),h("div",{class:"aj-botoes"},salvar,cancelar,restaurar,ver)));
    var grupos=h("div",{class:"aj-mn-grupos"});
    AJ.mnu.grupos.forEach(function(g,gi){grupos.appendChild(ajMenuGrupo(g,gi,paus))});
    corpo.appendChild(grupos);
    var inp=h("input",{type:"text",class:"aj-campo",maxlength:"40",placeholder:"Ex.: Trabalho","aria-label":"Nome do novo grupo"}),criar=rkBtn("sec","Criar grupo");
    function novo(){var r=NUCLEO.mnuGrupoNovo(AJ.mnu,inp.value,"g-"+Date.now().toString(36));if(r.erro){ajStatus(r.erro);inp.focus();return}AJ.mnu=r.layout;ajMenuMudou("Grupo “"+NUCLEO.mnuNome(inp.value)+"” criado no fim. Arraste módulos para ele ou use “Mover para”.")}
    criar.onclick=novo;inp.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();novo()}};
    corpo.appendChild(rkCard("Novo grupo",h("div",{class:"aj-mn-novo"},inp,criar),{variante:"plano",sub:"Até 20 grupos. Grupo vazio não aparece no menu."}));
    if(rolar)scrollTo(0,rolar)}
  function ajMenuGrupo(g,gi,paus){var n=AJ.mnu.grupos.length;
    var tit=h("h3",{class:"rac-t-cartao aj-mn-gnome",text:g.nome});
    var card=h("div",{class:"rac-card aj-mn-grupo","data-g":g.id});
    var ren=ajIcoBtn("lapis","Renomear o grupo "+g.nome,function(){ajMenuRenomear(card,g)});
    var sobe=ajIcoBtn("cima","Subir o grupo "+g.nome,function(){AJ.mnu=NUCLEO.mnuGrupoPasso(AJ.mnu,g.id,-1);ajMenuMudou()});sobe.disabled=gi===0;
    var desce=ajIcoBtn("baixo","Descer o grupo "+g.nome,function(){AJ.mnu=NUCLEO.mnuGrupoPasso(AJ.mnu,g.id,1);ajMenuMudou()});desce.disabled=gi===n-1;
    var exc=ajIcoBtn("lixo","Apagar o grupo "+g.nome,function(){var r=NUCLEO.mnuGrupoExcluir(AJ.mnu,g.id,rotasMenuItens());if(r.erro){ajStatus(r.erro);return}AJ.mnu=r.layout;ajMenuMudou("Grupo apagado: os módulos dele voltaram ao grupo de origem.")});exc.disabled=n<2;
    card.appendChild(h("div",{class:"aj-mn-gcab"},tit,h("div",{class:"aj-mn-gacoes"},ren,sobe,desce,exc)));
    card.appendChild(ajChave("Aberto ao entrar",g.aberto,function(v){AJ.mnu=NUCLEO.mnuAberto(AJ.mnu,g.id,v);ajMenuMudou()},{id:"mn-ab-"+g.id,sub:g.aberto?"O grupo já aparece aberto no menu.":"Fechado: abre com um toque no nome do grupo."}));
    var lista=h("ul",{class:"aj-mn-lista","data-g":g.id,"aria-label":"Módulos de "+g.nome});
    g.itens.forEach(function(k){if(ROTAS[k])lista.appendChild(ajMenuItem(k,g,paus))});
    if(!g.itens.length)lista.appendChild(h("li",{class:"aj-mn-vazio rac-t-legenda",text:"Grupo vazio: arraste módulos para cá ou use “Mover para”."}));
    card.appendChild(lista);return card}
  function ajMenuItem(k,g,paus){var r=ROTAS[k],oc=AJ.mnu.ocultos.indexOf(k)>=0,pa=paus.indexOf(k)>=0,li;
    var al=h("button",{type:"button",class:"aj-mn-alca","aria-label":"Mover "+r.titulo+": arraste, ou use as setas para cima e para baixo",title:"Arraste para mudar de lugar"});al.appendChild(ajSvg("arrastar"));
    var ico=h("span",{class:"aj-mn-ico","aria-hidden":"true",style:"--ic:var(--"+r.cor+")"});ico.innerHTML=r.ico;
    var nome=h("span",{class:"aj-mn-nome"},h("b",{class:"rac-t-cartao",text:r.titulo}),pa?rkSelo("neutro","Pausado"):oc?rkSelo("neutro","Oculto"):null);
    var sel=h("select",{class:"aj-hora aj-mn-mover","aria-label":"Mover "+r.titulo+" para o grupo"},AJ.mnu.grupos.map(function(x){var o=h("option",{value:x.id,text:x.nome});if(x.id===g.id)o.selected=true;return o}));
    sel.onchange=function(){var nm=sel.options[sel.selectedIndex].text;AJ.mnu=NUCLEO.mnuMover(AJ.mnu,k,sel.value);ajMenuMudou(r.titulo+" foi para o fim de “"+nm+"”.")};
    var olho=ajIcoBtn(oc?"olhoNao":"olho",(oc?"Mostrar ":"Ocultar ")+r.titulo+" no menu",function(){AJ.mnu=NUCLEO.mnuOcultar(AJ.mnu,k,!oc);ajMenuMudou(r.titulo+(oc?" volta a aparecer no menu.":" sai do menu (continua abrindo pela Busca)."))},{"aria-pressed":oc?"true":"false"});
    if(pa){olho.disabled=true;olho.title="Pausado em Ajustes → Módulos"}
    al.onkeydown=function(e){var d=e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0;if(!d)return;e.preventDefault();AJ.mnu=NUCLEO.mnuPasso(AJ.mnu,k,d);ajMenuMudou();
      var a=document.querySelector('#ajustes-view .aj-mn-item[data-id="'+k+'"] .aj-mn-alca');if(a)a.focus()};
    al.onpointerdown=function(e){ajArrastar(e,al,li,k)};
    li=h("li",{class:"aj-mn-item"+(oc||pa?" aj-mn-off":""),"data-id":k},al,ico,nome,sel,olho);return li}
  /* arrastar com o mouse ou o dedo (Pointer Events: o mesmo código para os dois); a linha anda pela lista na hora e, ao soltar, vira mnuMover */
  function ajArrastar(e,al,li,k){if(e.button>0)return;e.preventDefault();var pid=e.pointerId;
    li.classList.add("aj-mn-arrasta");document.documentElement.classList.add("aj-arrastando");var rol=0,timer=null;
    function mover(ev){if(ev.pointerId!==pid)return;ev.preventDefault();var y=ev.clientY,baixo=innerHeight-(innerWidth<=860?150:70);rol=y<90?-1:y>baixo?1:0;
      if(rol&&!timer)timer=setInterval(function(){if(rol)scrollBy(0,rol*10)},16);
      var el=document.elementFromPoint(ev.clientX,y);if(!el)return;var alvo=el.closest(".aj-mn-item");
      if(alvo&&alvo!==li&&alvo.parentNode){var r=alvo.getBoundingClientRect();alvo.parentNode.insertBefore(li,y<r.top+r.height/2?alvo:alvo.nextSibling);return}
      var gr=!alvo&&el.closest(".aj-mn-grupo");if(gr){var ul=gr.querySelector(".aj-mn-lista");if(ul&&li.parentNode!==ul)ul.appendChild(li)}}
    function soltar(ev){if(ev&&ev.pointerId!==pid)return;document.removeEventListener("pointermove",mover);document.removeEventListener("pointerup",soltar);document.removeEventListener("pointercancel",soltar);clearInterval(timer);timer=null;
      li.classList.remove("aj-mn-arrasta");document.documentElement.classList.remove("aj-arrastando");
      var ul=li.parentNode,gid=ul&&ul.getAttribute("data-g");if(!gid){ajMenu();return}
      var pos=Array.prototype.filter.call(ul.children,function(x){return x.classList.contains("aj-mn-item")}).indexOf(li),antes=JSON.stringify(AJ.mnu);
      AJ.mnu=NUCLEO.mnuMover(AJ.mnu,k,gid,pos);if(JSON.stringify(AJ.mnu)!==antes)ajMenuMudou();else ajMenu()}
    /* no documento, não na alça: mover a linha no DOM solta a captura do ponteiro */
    document.addEventListener("pointermove",mover,{passive:false});document.addEventListener("pointerup",soltar);document.addEventListener("pointercancel",soltar)}
  function ajMenuRenomear(card,g){var tit=card.querySelector(".aj-mn-gnome"),inp=h("input",{type:"text",class:"aj-campo",maxlength:"40","aria-label":"Novo nome do grupo "+g.nome}),feito=false;inp.value=g.nome;
    function ok(){if(feito)return;feito=true;var r=NUCLEO.mnuGrupoRenomear(AJ.mnu,g.id,inp.value);if(r.erro){ajMenu();ajStatus(r.erro);return}AJ.mnu=r.layout;ajMenuMudou()}
    inp.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();ok()}else if(e.key==="Escape"){feito=true;ajMenu()}};inp.onblur=ok;tit.parentNode.replaceChild(inp,tit);inp.focus();inp.select()}
  function ajMenuSalvar(){var v=NUCLEO.mnuIgual(AJ.mnu,NUCLEO.mnuPadrao(rotasMenuItens()))?{}:ajCopia(AJ.mnu);
    pessoalGravar("menu",v,function(m){ajStatus(m||"✓ Menu salvo. Vale neste e nos outros aparelhos.")});
    AJ.mnuBase=ajCopia(AJ.mnu);rotasPersonalizar();ajMenu();ajStatus("Salvando…")}

  /* ---------- aba Módulos: pausar e retomar (pessoal.modulos = {pausados:[ids]}) ---------- */
  function ajModulos(){var corpo=ajCorpo();if(!corpo)return;corpo.innerHTML="";var paus=modPausados();
    var itens=rotasMenuItens().filter(function(x){return RAC_MOD_FIXOS.indexOf(x.id)<0}).sort(function(a,b){return a.o-b.o});
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    corpo.appendChild(rkAlerta("info","O que pausar faz","O módulo sai do menu e da barra do celular, e nada dele é apagado. A página continua abrindo pela Busca e por links, com um aviso para retomar. O que roda no servidor (resumos, e-mails, Radar) não muda: isso se controla em Notificações."));
    corpo.appendChild(h("div",{class:"aj-linha-info"},rkSelo(paus.length?"info":"ok",paus.length?paus.length+(paus.length===1?" módulo pausado":" módulos pausados"):"Nenhum módulo pausado"),
      h("span",{class:"rac-t-legenda",text:"Ajustes e Sistema não podem ser pausados. O menu da Fernanda não muda."})));
    var por={},ordem=[];itens.forEach(function(x){if(!por[x.amb]){por[x.amb]={nome:x.ambNome,l:[]};ordem.push(x.amb)}por[x.amb].l.push(x)});
    var grade=h("div",{class:"aj-cats"});
    ordem.forEach(function(a){var box=h("div",{class:"aj-tipos"});por[a].l.forEach(function(x){var p=paus.indexOf(x.id)>=0;
      box.appendChild(ajChave(x.titulo,!p,function(v){var nv=paus.filter(function(k){return k!==x.id});if(!v)nv.push(x.id);ajModulosGravar(nv,x.titulo+(v?" voltou ao menu.":" pausado: saiu do menu e da barra."))},
        {id:"mod-"+x.id,sub:p?"Pausado: fora do menu e da barra":x.casa?"Ativo · a Fernanda também usa (para ela nada muda)":"Ativo"}))});
      grade.appendChild(rkCard(por[a].nome,box,{classe:"aj-mod-grupo"}))});
    corpo.appendChild(grade);corpo.appendChild(ajUso(itens))}
  /* medidor de uso (Lote 3 da excelência): quantas vezes cada tela foi aberta pelo dono, somando os aparelhos; ajuda a decidir o que pausar */
  function ajUso(itens){var nomes={},ap=[];itens.forEach(function(x){nomes[x.id]=x.titulo});var meu=typeof usoLer==="function"?usoLer():null;
    Object.keys(PESSOAL).forEach(function(k){if(k.indexOf("uso-")===0&&(!meu||k!=="uso-"+meu.id))ap.push(PESSOAL[k])});if(meu)ap.push(meu.m);
    var l=NUCLEO.usoResumo(ap,Object.keys(nomes)),max=l.length?l[0].n:0;
    return rkRecolher("Uso das telas",h("span",{class:"rac-t-legenda",text:max?"a mais aberta: "+nomes[l[0].id]:"começa a contar agora"}),h("div",{class:"stack"},
      h("p",{class:"rac-t-sec",text:"Quantas vezes você abriu cada tela neste mês e nos dois anteriores, somando os seus aparelhos. Guarda só a contagem: nada do conteúdo, e nada da Fernanda."}),
      h("ul",{class:"rac-lista aj-uso"},l.map(function(x){return h("li",{class:"aj-uso-it"},h("span",{text:nomes[x.id]}),h("b",{text:x.n===1?"1 vez":x.n+" vezes"}))}))))}
  function ajModulosGravar(l,msg){pessoalGravar("modulos",{pausados:l},function(m){ajStatus(m||"✓ "+msg)});rotasAjustesAplicar();AJ.bar=null;ajModulos();ajStatus("Salvando…")}

  /* ---------- aba Barra do celular: 4 atalhos (pessoal.barra = [ids], "+" = Capturar); sem o Capturar, o + volta a flutuar ---------- */
  function ajBarraNome(k){return k==="+"?"Capturar (+)":(ROTAS[k]?ROTAS[k].titulo:k)}
  function ajBarra(){var corpo=ajCorpo();if(!corpo)return;corpo.innerHTML="";
    var salva=rotasBarraLista(),op=rotasBarraOpcoes();if(!AJ.bar)AJ.bar=salva.length===4?salva.slice():RAC_BARRA.dono.slice();
    var valido=NUCLEO.mnuIgual(NUCLEO.barNormalizar(AJ.bar,op,[]),AJ.bar),sujo=!NUCLEO.mnuIgual(AJ.bar,salva);
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    /* prévia: o desenho da barra, com o Mais no fim */
    var prev=h("div",{class:"aj-bar-prev","aria-label":"Prévia da barra do celular",role:"img"});
    AJ.bar.concat(["mais"]).forEach(function(k){var ic=h("span",{class:"aj-bar-ico"+(k==="+"?" aj-bar-cap":"")});
      if(k==="+")ic.appendChild(ajSvg("mais"));else if(k==="mais")ic.appendChild(ajSvg("grade"));else if(ROTAS[k])ic.innerHTML=ROTAS[k].ico;
      prev.appendChild(h("span",{class:"aj-bar-it"},ic,h("span",{class:"aj-bar-t",text:k==="+"?"Capturar":k==="mais"?"Mais":(RAC_BARRA_ROT[k]||ROTAS[k]&&(ROTAS[k].curto||ROTAS[k].titulo)||k)})))});
    var slots=h("div",{class:"aj-bar-slots"});
    AJ.bar.forEach(function(k,i){var sel=h("select",{class:"aj-hora aj-bar-sel",id:"aj-bar-"+i},op.map(function(x){var o=h("option",{value:x,text:ajBarraNome(x)});if(x===k)o.selected=true;return o}));
      sel.onchange=function(){AJ.bar[i]=sel.value;ajBarra()};
      slots.appendChild(h("label",{class:"aj-bar-slot","for":"aj-bar-"+i},h("span",{class:"rac-t-rotulo",text:(i+1)+"º atalho"}),sel))});
    var salvar=rkBtn("pri","Salvar a barra"),cancelar=rkBtn("sec","Cancelar"),padrao=rkBtn("ter","Restaurar padrão");
    salvar.disabled=!valido||!sujo;cancelar.disabled=!sujo;
    salvar.onclick=function(){var v=NUCLEO.mnuIgual(AJ.bar,RAC_BARRA.dono)?[]:AJ.bar.slice();pessoalGravar("barra",v,function(m){ajStatus(m||"✓ Barra salva. Vale neste e nos outros aparelhos.")});rotasBarraAplicar();AJ.bar=null;ajBarra();ajStatus("Salvando…")};
    cancelar.onclick=function(){AJ.bar=null;ajBarra()};
    padrao.onclick=function(){AJ.bar=RAC_BARRA.dono.filter(function(k){return op.indexOf(k)>=0});while(AJ.bar.length<4)AJ.bar.push(op.filter(function(k){return AJ.bar.indexOf(k)<0})[0]);ajBarra();ajStatus("Padrão na prévia. Salve para valer.")};
    var avisos=[];
    if(!valido)avisos.push(rkAlerta("aviso","Atalho repetido","Cada um dos 4 lugares precisa de um atalho diferente."));
    if(AJ.bar.indexOf("+")<0)avisos.push(h("p",{class:"rac-t-legenda",text:"Sem o Capturar na barra, o botão + volta a flutuar no canto da tela, acima da barra."}));
    corpo.appendChild(rkCard("Prévia",h("div",{class:"stack"},prev,h("p",{class:"rac-t-legenda",text:"A barra aparece só no celular (telas até 860 px). No computador, o menu lateral faz esse papel."})),{variante:"plano"}));
    corpo.appendChild(rkSecao("Atalhos","O que fica na barra",h("div",{class:"stack"},slots,avisos.length?h("div",{class:"stack"},avisos):null,
      h("div",{class:"aj-mn-barra"+(sujo?" aj-mn-sujo":"")},rkSelo(!valido?"erro":sujo?"aviso":"ok",!valido?"Corrija o repetido":sujo?"Prévia, ainda não salva":"Barra salva"),h("div",{class:"aj-botoes"},salvar,cancelar,padrao)))))}


  /* ---------- aba Hoje e Início (18/12/2026): a tela de abertura (pessoal.abertura, vale na hora) e os cartões do RAC Hoje e do Início
     (pessoal.cartoes = {hoje,inicio}; rascunho AJ.crt × salvo AJ.crtBase, vale com Salvar). Regras puras: NUCLEO.crt*; quem monta as telas é js/hoje.js e js/app.js. ---------- */
  var AJ_CRT_TELAS=[["hoje","RAC Hoje","A saudação e o contexto do dia ficam sempre no topo. No computador, cartões de meia largura vizinhos dividem a linha.","#rachoje"],
    ["inicio","Início","A página antiga de cartões: abre pelo endereço #inicio ou como tela de abertura.","#inicio"]];
  function ajInicio(){if(AJ.crtTela){AJ.crtTela();return}
    var corpo=ajCorpo();if(!corpo)return;var rolar=scrollY;corpo.innerHTML="";
    if(!AJ.crt){AJ.crtBase=NUCLEO.crtLer(PESSOAL.cartoes);AJ.crt=ajCopia(AJ.crtBase)}
    var sujo=!NUCLEO.crtIgual(AJ.crt,AJ.crtBase);
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    corpo.appendChild(ajAbertura());
    var salvar=rkBtn("pri","Salvar os cartões"),cancelar=rkBtn("sec","Cancelar"),restaurar=rkBtn("ter","Restaurar original");
    salvar.disabled=cancelar.disabled=!sujo;
    salvar.onclick=function(){pessoalGravar("cartoes",NUCLEO.crtGravavel(AJ.crt),function(m){ajStatus(m||"✓ Cartões salvos. Valem neste e nos outros aparelhos.")});AJ.crtBase=ajCopia(AJ.crt);ajInicio();ajStatus("Salvando…")};
    cancelar.onclick=function(){AJ.crt=ajCopia(AJ.crtBase);ajInicio();ajStatus("Alterações descartadas: os cartões voltaram ao que estava salvo.")};
    restaurar.onclick=function(){AJ.crt=NUCLEO.crtLer({});ajInicio();ajStatus("Ordem original e todos os cartões visíveis. Salve para valer.")};
    corpo.appendChild(h("div",{class:"aj-mn-barra"+(sujo?" aj-mn-sujo":"")},rkSelo(sujo?"aviso":"ok",sujo?"Mudanças ainda não salvas":"Cartões salvos"),h("div",{class:"aj-botoes"},salvar,cancelar,restaurar)));
    var grade=h("div",{class:"aj-cr-grade"});AJ_CRT_TELAS.forEach(function(t){grade.appendChild(ajCrtLista(t))});corpo.appendChild(grade);
    if(rolar)scrollTo(0,rolar)}
  function ajAbertura(){var op=rotasAberturaOpcoes(),atual=rotaInicial();
    var sel=h("select",{class:"aj-hora aj-bar-sel",id:"aj-abertura"},op.map(function(k){var o=h("option",{value:k,text:ROTAS[k]?ROTAS[k].titulo:k});if(k===atual)o.selected=true;return o}));
    sel.onchange=function(){var v=sel.value,nm=sel.options[sel.selectedIndex].text;ajStatus("Salvando…");pessoalGravar("abertura",v==="rachoje"?"":v,function(m){ajStatus(m||"✓ O RAC passa a abrir em "+nm+".")})};
    return rkCard("Tela de abertura",h("div",{class:"stack"},h("label",{class:"aj-bar-slot","for":"aj-abertura"},h("span",{class:"rac-t-rotulo",text:"O RAC abre em"}),sel),
      h("p",{class:"rac-t-legenda",text:"Vale ao abrir o app e no botão de início do topo. Páginas pausadas em Módulos não aparecem aqui; se a escolhida for pausada depois, o RAC volta a abrir no RAC Hoje."})),
      {sub:"Vale na hora, em todos os aparelhos.",classe:"aj-cr-abertura"})}
  /* ---------- Personalizar dentro do próprio RAC Hoje (Lote 3 da excelência, 22/12/2026): o mesmo editor, na página do Hoje, com "Adicionar à tela" (o catálogo de componentes da
     Minha Casa: um de cada tipo, com a configuração dele). aoFechar(salvou) devolve a tela ao Hoje. ---------- */
  var AJ_WID_MODS=["widgets","widgets-base","widgets-modulos","widgets-sinais"],AJ_WID_FORA=["nota.fixa","hoje.resumo"];   /* a Nota e o resumo do dia já são do RAC Hoje */
  function ajWidDef(id){var t=NUCLEO.crtWid(id);return t&&typeof WIDGETS!=="undefined"&&WIDGETS[t]||null}
  function ajWidLista(){return widgetLista().filter(function(d){return AJ_WID_FORA.indexOf(d.tipo)<0&&!d.config.some(function(c){return c.longo})&&NUCLEO.wsPodeUsarTipo(d,{tipoEspaco:"pessoal",papel:"proprietario",modulos:tabs,dono:isOwner()}).ok})}
  function ajPersonalizarHoje(raizEl,aoFechar){
    AJ.crtBase=NUCLEO.crtLer(PESSOAL.cartoes);AJ.crt=ajCopia(AJ.crtBase);AJ.crtRaiz=raizEl;AJ.crtCfg=null;var st=h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"});
    AJ.crtTela=function(){if(!AJ.crt||!raizEl.isConnected)return;var rolar=scrollY,sujo=!NUCLEO.crtIgual(AJ.crt,AJ.crtBase);raizEl.innerHTML="";
      var salvar=rkBtn("pri","Salvar"),cancelar=rkBtn("sec",sujo?"Cancelar":"Fechar"),restaurar=rkBtn("ter","Restaurar original");salvar.disabled=!sujo;
      function sair(ok){AJ.crtTela=null;AJ.crt=null;AJ.crtRaiz=null;aoFechar(ok)}
      salvar.onclick=function(){pessoalGravar("cartoes",NUCLEO.crtGravavel(AJ.crt));sair(true)};
      cancelar.onclick=function(){sair(false)};
      restaurar.onclick=function(){AJ.crt.hoje=NUCLEO.crtLer({}).hoje;ajInicio();ajStatus("Ordem original e todos os cartões visíveis. Salve para valer.")};
      raizEl.appendChild(h("div",{class:"rh-largo aj-ph"},h("h2",{class:"rac-t-secao",text:"Personalizar o RAC Hoje"}),h("p",{class:"rac-t-sec",text:"Escolha o que aparece, a ordem e o que mais quer ver aqui. Vale em todos os seus aparelhos depois de Salvar."}),
        h("div",{class:"aj-mn-barra"+(sujo?" aj-mn-sujo":"")},rkSelo(sujo?"aviso":"ok",sujo?"Mudanças ainda não salvas":"Tela salva"),h("div",{class:"aj-botoes"},salvar,cancelar,restaurar)),st,
        ajCrtLista(["hoje","Na tela","Arraste, ou use as setas. O olho esconde sem apagar."]),ajWidAdicionar()));
      if(rolar)scrollTo(0,rolar)};
    AJ.crtTela()}
  function ajWidAdicionar(){var ord=AJ.crt.hoje.ordem,cheio=ord.filter(NUCLEO.crtWid).length>=NUCLEO.CRT_WID_MAX,l=ajWidLista().filter(function(d){return ord.indexOf("w:"+d.tipo)<0});
    var ul=h("ul",{class:"rac-lista aj-wid"},l.map(function(d){var b=rkBtn("sec","Adicionar",{"aria-label":"Adicionar "+d.titulo});b.disabled=cheio;
      b.onclick=function(){ajCrtMudar("hoje",NUCLEO.crtIncluir(AJ.crt.hoje,d.tipo),d.titulo+" entrou no topo da lista. Mova para onde quiser e salve.","w:"+d.tipo)};
      return h("li",{class:"aj-wid-it"},h("span",{class:"aj-wid-txt"},h("b",{class:"rac-t-cartao",text:d.titulo}),h("span",{class:"rac-t-legenda",text:d.descricao})),b)}));
    return rkCard("Adicionar à tela",l.length?ul:rkEstado("vazio","Você já adicionou tudo o que existe."),{sub:cheio?"Você chegou a "+NUCLEO.CRT_WID_MAX+" componentes. Retire um para adicionar outro.":"Componentes só de leitura, com os seus dados."})}
  /* a configuração de um componente, na própria linha da lista */
  function ajWidConfig(def){var cfg=NUCLEO.wsConfigNormalizar(def,(AJ.crt.hoje.widgets||{})[def.tipo]||{}).config,corpo=h("div",{class:"stack aj-wid-cfg"}),form=widgetForm(def,cfg,corpo),ok=rkBtn("sec","Aplicar");
    ok.onclick=function(){AJ.crtCfg=null;ajCrtMudar("hoje",NUCLEO.crtConfigurar(AJ.crt.hoje,def.tipo,NUCLEO.wsConfigNormalizar(def,form.ler()).config),def.titulo+": configuração aplicada. Salve para valer.","w:"+def.tipo)};
    corpo.appendChild(ok);return corpo}
  function ajCrtLista(t){var tela=t[0],cfg=AJ.crt[tela],por={};NUCLEO.CRT_TELAS[tela].forEach(function(c){por[c.id]=c});
    /* componentes acrescentados pelo Personalizar: o nome vem do catálogo, carregado só quando há algum */
    var wid=cfg.ordem.filter(NUCLEO.crtWid);if(wid.length&&typeof WIDGETS==="undefined")precisa(AJ_WID_MODS).then(function(){if(AJ.crt)ajInicio()},function(e){logErro("ajustes",e)});
    wid.forEach(function(k){var d=ajWidDef(k);por[k]={id:k,nome:d?d.titulo:"Componente",sub:d?d.descricao:null,def:d}});
    var n=cfg.ordem.length,vis=NUCLEO.crtVisiveis(cfg).length,ul=h("ul",{class:"aj-mn-lista aj-cr-lista","data-tela":tela,"aria-label":"Cartões do "+t[1]});
    cfg.ordem.forEach(function(k,i){ul.appendChild(ajCrtItem(tela,por[k],i,n,cfg.ocultos.indexOf(k)>=0))});
    return rkCard(t[1],h("div",{class:"stack"},h("p",{class:"rac-t-legenda",text:t[2]}),ul),{sub:vis+" de "+n+" cartões aparecem",acao:t[3]?rkLink("ter","Abrir o "+t[1],t[3]):null,classe:"aj-cr"})}
  function ajCrtItem(tela,c,i,n,oc){var li;
    var al=h("button",{type:"button",class:"aj-mn-alca","aria-label":"Mover "+c.nome+": arraste, ou use as setas para cima e para baixo",title:"Arraste para mudar de lugar"});al.appendChild(ajSvg("arrastar"));
    var nome=h("span",{class:"aj-mn-nome aj-cr-nome"},h("b",{class:"rac-t-cartao",text:c.nome}),oc?rkSelo("neutro","Oculto"):null,c.sub?h("span",{class:"rac-t-legenda aj-cr-sub",text:c.sub}):null);
    var sobe=ajIcoBtn("cima","Subir "+c.nome,function(){ajCrtMudar(tela,NUCLEO.crtPasso(AJ.crt[tela],c.id,-1),null,c.id,"Subir")});sobe.disabled=i===0;
    var desce=ajIcoBtn("baixo","Descer "+c.nome,function(){ajCrtMudar(tela,NUCLEO.crtPasso(AJ.crt[tela],c.id,1),null,c.id,"Descer")});desce.disabled=i===n-1;
    var olho=ajIcoBtn(oc?"olhoNao":"olho",(oc?"Mostrar ":"Ocultar ")+c.nome,function(){ajCrtMudar(tela,NUCLEO.crtOcultar(AJ.crt[tela],c.id,!oc),c.nome+(oc?" volta a aparecer.":" fica oculto: nem é carregado."),c.id,oc?"Ocultar":"Mostrar")},{"aria-pressed":oc?"true":"false"});
    al.onkeydown=function(e){var d=e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0;if(!d)return;e.preventDefault();ajCrtMudar(tela,NUCLEO.crtPasso(AJ.crt[tela],c.id,d),null,c.id,"Mover")};
    al.onpointerdown=function(e){ajArrastarLista(e,li,function(pos){ajCrtMudar(tela,NUCLEO.crtPara(AJ.crt[tela],c.id,pos))})};
    if(NUCLEO.crtWid(c.id)){olho=ajIcoBtn("lixo","Retirar "+c.nome,function(){ajCrtMudar(tela,NUCLEO.crtRetirar(AJ.crt[tela],c.id),c.nome+" saiu da tela.")});
      if(c.def&&c.def.config.length){var aberto=AJ.crtCfg===c.id,bc=rkBtn("ter",aberto?"Fechar opções":"Opções",{"aria-expanded":aberto?"true":"false","aria-label":(aberto?"Fechar opções de ":"Opções de ")+c.nome});
        bc.onclick=function(){AJ.crtCfg=aberto?null:c.id;ajInicio()};nome.appendChild(bc)}}
    li=h("li",{class:"aj-mn-item aj-cr-item"+(oc?" aj-mn-off":""),"data-id":c.id},al,nome,sobe,desce,olho,c.def&&AJ.crtCfg===c.id?ajWidConfig(c.def):null);return li}
  /* muda o rascunho, redesenha e devolve o foco ao mesmo controle (o botão pode ter ficado desabilitado no fim da lista: aí vai para a alça) */
  function ajCrtMudar(tela,cfg,msg,id,foco){AJ.crt[tela]=cfg;ajInicio();if(msg)ajStatus(msg);if(!id)return;
    var item=(AJ.crtTela?AJ.crtRaiz:document.getElementById("ajustes-view")).querySelector('.aj-cr-lista[data-tela="'+tela+'"] .aj-mn-item[data-id="'+id+'"]');if(!item)return;
    var b=foco&&item.querySelector('button[aria-label^="'+foco+'"]');if(!b||b.disabled)b=item.querySelector(".aj-mn-alca");if(b)b.focus()}
  /* arrastar dentro de uma lista só (mouse ou dedo, Pointer Events); ouvintes no documento, como no Menu (mover a linha no DOM solta a captura do ponteiro) */
  function ajArrastarLista(e,li,aoSoltar){if(e.button>0)return;e.preventDefault();var pid=e.pointerId,ul=li.parentNode,antes=Array.prototype.indexOf.call(ul.children,li);
    li.classList.add("aj-mn-arrasta");document.documentElement.classList.add("aj-arrastando");var rol=0,timer=null;
    function mover(ev){if(ev.pointerId!==pid)return;ev.preventDefault();var y=ev.clientY,baixo=innerHeight-(innerWidth<=860?150:70);rol=y<90?-1:y>baixo?1:0;
      if(rol&&!timer)timer=setInterval(function(){if(rol)scrollBy(0,rol*10)},16);
      var el=document.elementFromPoint(ev.clientX,y),alvo=el&&el.closest(".aj-mn-item");
      if(alvo&&alvo!==li&&alvo.parentNode===ul){var r=alvo.getBoundingClientRect();ul.insertBefore(li,y<r.top+r.height/2?alvo:alvo.nextSibling)}}
    function soltar(ev){if(ev&&ev.pointerId!==pid)return;document.removeEventListener("pointermove",mover);document.removeEventListener("pointerup",soltar);document.removeEventListener("pointercancel",soltar);clearInterval(timer);timer=null;
      li.classList.remove("aj-mn-arrasta");document.documentElement.classList.remove("aj-arrastando");
      var pos=Array.prototype.indexOf.call(ul.children,li);if(pos!==antes)aoSoltar(pos);else ajInicio()}
    document.addEventListener("pointermove",mover,{passive:false});document.addEventListener("pointerup",soltar);document.addEventListener("pointercancel",soltar)}

  /* ===== Pedidos ao RAC (097, 18/12/2026; docs/pedidos.md): a fila de mudanças que o dono pede pelo site. Privada (RLS + "mfa"), fora do GitHub (repositório público).
     O site cria, edita na fila, cancela, pede de novo e apaga; quem responde (andamento, feito, não feito, resposta e link) é o agente. Regras puras: NUCLEO.ped*. ===== */
  var AJP={lista:null,erro:null,filtro:"abertos",editando:null,rascunho:null};
  function ajPedidosLer(){return Promise.resolve(SB.from("pedidos_rac").select("id,criado_em,atualizado_em,texto,tipo,pagina,urgente,estado,resposta,pr_url,atendido_em,visto").order("criado_em",{ascending:false}).limit(300)).then(sbOk)}
  function ajPedidos(pagina){var corpo=ajCorpo();if(!corpo)return;corpo.innerHTML="";
    corpo.appendChild(h("p",{class:"rac-t-sec aj-status",role:"status","aria-live":"polite"}));
    corpo.appendChild(ajPedidoForm(pagina&&ROTAS[pagina]?pagina:(typeof RAC_PAG_ANTERIOR!=="undefined"&&RAC_PAG_ANTERIOR)||""));
    corpo.appendChild(h("div",{class:"aj-ped-lista"},rkEstado("carregando","Lendo os seus pedidos…")));
    ajPedidosLer().then(function(l){AJP.lista=l||[];AJP.erro=null;ajPedidosLista();
      /* abrir a aba marca as respostas novas como vistas (o selo "Novo" aparece só desta vez) */
      if(AJP.lista.some(function(p){return p.visto===false}))Promise.resolve(SB.from("pedidos_rac").update({visto:true}).eq("visto",false)).then(function(){},function(){})},
      function(e){AJP.lista=null;AJP.erro=e;ajPedidosLista()})}
  function ajPedidoForm(pagina){var tipo="mudanca";
    var txt=h("textarea",{class:"aj-campo aj-ped-texto",id:"aj-ped-texto",rows:"4",maxlength:String(NUCLEO.PED_MAX),placeholder:"Ex.: no Mercado, quero ver o total do mês logo no topo."});
    if(AJP.rascunho)txt.value=AJP.rascunho;txt.oninput=function(){AJP.rascunho=txt.value};
    var chips=h("div",{class:"aj-ped-tipos",role:"radiogroup","aria-label":"Tipo do pedido"});
    function desenharChips(){chips.innerHTML="";NUCLEO.PED_TIPOS.forEach(function(t){var b=h("button",{type:"button",class:"rac-chip",role:"radio","aria-checked":t[0]===tipo?"true":"false",text:t[1]});
      b.onclick=function(){tipo=t[0];desenharChips()};chips.appendChild(b)})}
    desenharChips();
    var sel=h("select",{class:"aj-hora aj-ped-pagina",id:"aj-ped-pagina"},[h("option",{value:"",text:"Geral (o RAC todo)"})].concat(rotasMenuItens().slice().sort(function(a,b){return a.titulo.localeCompare(b.titulo,"pt")}).map(function(x){var o=h("option",{value:x.id,text:x.titulo});if(x.id===pagina)o.selected=true;return o})));
    var urg=false,chUrg=ajChave("Urgente",false,function(v){urg=v},{id:"ped-urgente",sub:"Vai para a frente da fila."});
    var enviar=rkBtn("pri","Enviar pedido");
    enviar.onclick=function(){var r=NUCLEO.pedValidar({texto:txt.value,tipo:tipo,pagina:sel.value,urgente:urg});if(r.erro){ajStatus(r.erro);txt.focus();return}
      enviar.disabled=true;ajStatus("Enviando…");
      Promise.resolve(SB.from("pedidos_rac").insert(r.valor)).then(sbOk).then(function(){AJP.rascunho=null;AJP.filtro="abertos";ajPedidos(sel.value);ajStatus("✓ Pedido na fila. A resposta aparece aqui.")},
        function(e){enviar.disabled=false;ajStatus("Não consegui enviar: "+NUCLEO.erroHumano(e)+" O texto continua aqui.")})};
    return rkCard("Novo pedido",h("div",{class:"stack"},
      h("label",{class:"rac-t-rotulo","for":"aj-ped-texto",text:"O que você quer"}),txt,chips,
      h("label",{class:"aj-bar-slot","for":"aj-ped-pagina"},h("span",{class:"rac-t-rotulo",text:"Página"}),sel),chUrg,
      h("div",{class:"aj-botoes"},enviar),
      h("p",{class:"rac-t-legenda",text:"Fica só na sua conta: o código do site é público, então o pedido não vira tarefa no GitHub e o texto não vai para o código. A Fernanda não vê os pedidos."})),{classe:"aj-ped-form"})}
  function ajPedidosLista(){var box=document.querySelector("#ajustes-view .aj-ped-lista");if(!box)return;box.innerHTML="";
    if(AJP.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){ajPedidos()};
      box.appendChild(rkEstado("erro",/pedidos_rac|relation|schema cache/i.test(AJP.erro&&AJP.erro.message||"")?"A fila de pedidos ainda não existe no banco (migration 097).":"Não consegui ler os pedidos ("+NUCLEO.erroHumano(AJP.erro)+").",t));return}
    var l=AJP.lista||[],c=NUCLEO.pedContar(l);
    var filtros=h("div",{class:"aj-abas aj-ped-filtros",role:"group","aria-label":"Quais pedidos"},[["abertos","Na fila ("+c.abertos+")"],["atendidos","Atendidos ("+c.atendidos+")"],["todos","Todos ("+c.todos+")"]].map(function(f){
      var b=h("button",{type:"button",class:"rac-chip","aria-pressed":AJP.filtro===f[0]?"true":"false",text:f[1]});b.onclick=function(){AJP.filtro=f[0];ajPedidosLista()};return b}));
    box.appendChild(rkSecao("Fila","Seus pedidos",h("div",{class:"stack"},filtros,c.novidades?rkAlerta("ok",c.novidades===1?"1 pedido respondido":c.novidades+" pedidos respondidos","Veja a resposta em Atendidos."):null,ajPedidosItens(NUCLEO.pedFiltrar(l,AJP.filtro)))))}
  function ajPedidosItens(l){if(!l.length)return rkEstado("vazio",AJP.filtro==="abertos"?"Nada na fila. Escreva acima o que quer mudar.":AJP.filtro==="atendidos"?"Nenhum pedido atendido ainda.":"Nenhum pedido ainda.");
    return h("ul",{class:"aj-ped-itens"},l.map(ajPedidoItem))}
  function ajPedidoItem(p){var est=NUCLEO.pedEstado(p),li=h("li",{class:"rac-card aj-ped","data-id":p.id,"data-estado":p.estado});
    var quando=new Date(p.criado_em).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"});
    li.appendChild(h("div",{class:"aj-ped-cab"},rkSelo(est[0],est[1]),rkSelo("neutro",NUCLEO.pedTipoRotulo(p.tipo)),p.urgente?rkSelo("aviso","Urgente"):null,p.visto===false?rkSelo("info","Novo"):null,
      h("span",{class:"rac-t-legenda aj-ped-meta",text:quando+(p.pagina&&ROTAS[p.pagina]?" · "+ROTAS[p.pagina].titulo:p.pagina?" · "+p.pagina:" · Geral")})));
    if(AJP.editando===p.id){var ed=h("textarea",{class:"aj-campo aj-ped-texto",rows:"4",maxlength:String(NUCLEO.PED_MAX),"aria-label":"Editar o pedido"});ed.value=p.texto;
      var ok=rkBtn("pri","Salvar"),nao=rkBtn("ter","Desistir");
      ok.onclick=function(){var r=NUCLEO.pedValidar({texto:ed.value,tipo:p.tipo,pagina:p.pagina,urgente:p.urgente});if(r.erro){ajStatus(r.erro);return}ajPedidoMudar(p,{texto:r.valor.texto},"✓ Pedido atualizado.")};
      nao.onclick=function(){AJP.editando=null;ajPedidosLista()};
      li.appendChild(ed);li.appendChild(h("div",{class:"aj-botoes"},ok,nao));setTimeout(function(){ed.focus()},0);return li}
    li.appendChild(h("p",{class:"rac-t-texto aj-ped-txt",text:p.texto}));
    if(p.resposta||p.pr_url){var resp=h("div",{class:"aj-ped-resp"},h("span",{class:"rac-t-rotulo",text:"Resposta"+(p.atendido_em?" · "+new Date(p.atendido_em).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}):"")}),
        p.resposta?h("p",{class:"rac-t-sec aj-ped-txt",text:p.resposta}):null,
        p.pr_url&&/^https:\/\/github\.com\//.test(p.pr_url)?h("a",{class:"rac-btn rac-btn--ter aj-ped-link",href:p.pr_url,target:"_blank",rel:"noopener",text:"Ver a mudança no GitHub"}):null);
      li.appendChild(resp)}
    var acoes=[];
    if(NUCLEO.pedPodeEditar(p)){var e=rkBtn("sec","Editar");e.onclick=function(){AJP.editando=p.id;ajPedidosLista()};var c=rkBtn("ter","Cancelar pedido");c.onclick=function(){ajPedidoMudar(p,{estado:"cancelado"},"Pedido cancelado.")};acoes.push(e,c)}
    if(NUCLEO.pedPodeReabrir(p)){var r=rkBtn("sec",p.estado==="cancelado"?"Voltar para a fila":"Pedir de novo");r.onclick=function(){ajPedidoMudar(p,{estado:"novo"},"Pedido de volta na fila. Se quiser, edite o texto para explicar o que faltou.")};acoes.push(r)}
    if(p.estado!=="em_andamento"){var a=rkBtn("ter","Apagar");a.onclick=function(){if(!confirm("Apagar este pedido? Não dá para desfazer."))return;
      Promise.resolve(SB.from("pedidos_rac").delete().eq("id",p.id)).then(sbOk).then(function(){AJP.lista=AJP.lista.filter(function(x){return x.id!==p.id});ajPedidosLista();ajStatus("Pedido apagado.")},function(e){ajStatus("Não consegui apagar: "+NUCLEO.erroHumano(e))})};acoes.push(a)}
    else acoes.push(h("span",{class:"rac-t-legenda",text:"Em andamento: o agente está trabalhando nele."}));
    li.appendChild(h("div",{class:"aj-botoes"},acoes));return li}
  function ajPedidoMudar(p,mud,msg){ajStatus("Salvando…");
    Promise.resolve(SB.from("pedidos_rac").update(mud).eq("id",p.id).select("id,criado_em,atualizado_em,texto,tipo,pagina,urgente,estado,resposta,pr_url,atendido_em,visto")).then(sbOk).then(function(l){
      var novo=l&&l[0]?l[0]:Object.assign({},p,mud);AJP.lista=AJP.lista.map(function(x){return x.id===p.id?novo:x});AJP.editando=null;ajPedidosLista();ajStatus(msg)},
      function(e){ajStatus("Não consegui salvar: "+NUCLEO.erroHumano(e))})}
