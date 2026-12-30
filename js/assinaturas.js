/* Dia a Dia RAC — Assinaturas e viagens pelo e-mail (Lote 7 da auditoria, 20/12/2026). Cartão "Do seu e-mail" da Agenda, só do dono (o Inbox é dele).
   Lê o cache do Inbox (inbox_mensagens_ref: assunto, remetente e data). As regras são do NUCLEO (assDetectar, assPreco, assSubiu, viaDetectar, viaDatas):
   - Assinaturas: recibos agrupados por serviço, ritmo (mensal, trimestral, anual), próxima renovação provável e o valor lido do texto do recibo (inboxChamar
     "ler_mensagem", sem IA). O preço que subiu vira aviso. Banco, cartão e compra avulsa ficam de fora (decisão do dono).
   - Viagens: reserva, check-in ou embarque no e-mail; as datas são lidas do texto e o dono confirma a data antes de pôr na Agenda.
   - "É assinatura" (30/12/2026): um toque põe o serviço na página Assinaturas (#assinaturas, js/minhas-assinaturas.js) com o aviso da renovação ligado; o que já foi confirmado sai daqui.
   Escreve só com o toque do dono: a assinatura confirmada (PESSOAL.assinaturas, com Desfazer), lembrete na Agenda (PESSOAL.lembretes, com Desfazer), álbum em Memórias (mem_albuns, com Desfazer) e a preferência
   pessoal.assinaturasEmail (o que não é assinatura, viagens resolvidas e os valores já lidos, para não reler). Nada de IA. */
  var ASG={vez:0};
  function asgPref(){var v=PESSOAL.assinaturasEmail;return v&&typeof v==="object"?v:{}}
  function asgMudar(f){var p=JSON.parse(JSON.stringify(asgPref()));p.ignorar=p.ignorar||[];p.viagens=p.viagens||[];p.valores=p.valores||{};f(p);
    p.ignorar=p.ignorar.slice(-200);p.viagens=p.viagens.slice(-200);var ks=Object.keys(p.valores);if(ks.length>300)ks.slice(0,ks.length-300).forEach(function(k){delete p.valores[k]});
    pessoalGravar("assinaturasEmail",p)}
  function asgDinheiro(v,moeda){try{return Number(v).toLocaleString("pt-BR",{style:"currency",currency:moeda||"BRL"})}catch(e){return (moeda||"")+" "+v}}
  function asgLinkMsg(m){return "#inbox/"+m.conta_id+"/"+m.pasta_id+"/"+m.id}
  /* lembrete na Agenda com Desfazer: mesmo formato do formulário da Agenda (NUCLEO.lembNovo; com hora, o RAC avisa no celular); não repete o mesmo id */
  function asgLembrete(id,data,t,st,depois,hora){var l=PESSOAL.lembretes||[];if(l.some(function(x){return x.id===id})){st.textContent="Esse lembrete já está na Agenda.";return}
    pessoalGravar("lembretes",[NUCLEO.lembNovo(id,data,t,hora)].concat(l));st.textContent="";
    var des=rkBtn("ter","Desfazer");des.onclick=function(){pessoalGravar("lembretes",(PESSOAL.lembretes||[]).filter(function(x){return x.id!==id}));st.textContent="Desfeito: o lembrete saiu da Agenda.";if(depois)depois(false)};
    st.appendChild(h("span",{class:"rac-t-sec",text:"✓ Na Agenda em "+dataBR(data)+(hora?" às "+hora:"")+". "}));st.appendChild(des);if(depois)depois(true)}
  function asgCartao(alvo){if(!alvo||!isOwner())return;var vez=++ASG.vez;alvo.innerHTML="";
    var corpo=h("div",{class:"asg"});alvo.appendChild(rkCard("Do seu e-mail",corpo,{sub:"Assinaturas e viagens que o RAC encontrou nos e-mails do Inbox. Cartão e banco ficam de fora.",origem:"Fonte: Inbox (assunto, remetente e data; o valor e as datas são lidos do texto do e-mail)"}));
    corpo.appendChild(rkEstado("carregando","Procurando recibos e reservas no e-mail…"));
    var desde=new Date(Date.now()-400*864e5).toISOString();
    precisa(["inbox-servico"]).then(function(){return SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,uid,recebida_em,assunto,remetente_nome,remetente_endereco").gte("recebida_em",desde).order("recebida_em",{ascending:false}).limit(1500).then(sbOk)})
      .then(function(ms){if(vez!==ASG.vez)return;corpo.innerHTML="";asgDesenhar(corpo,ms||[])},function(e){if(vez!==ASG.vez)return;logErro("assinaturas",e);corpo.innerHTML="";
        var de=rkBtn("sec","Tentar de novo");de.onclick=function(){asgCartao(alvo)};corpo.appendChild(rkEstado("erro","Não consegui ler o e-mail agora.",de))})}
  function asgDesenhar(corpo,ms){var pref=asgPref(),hoje=hojeISO(),todas=NUCLEO.assDetectar(ms,asgFora(),hoje,pref.valores),ass=todas.filter(function(x){return x.estado==="assinatura"}),pos=todas.filter(function(x){return x.estado!=="assinatura"});
    var avisos=h("div",{class:"asg-avisos"}),lista=h("div",{class:"asg-bloco"});corpo.appendChild(avisos);
    lista.appendChild(h("h4",{class:"rac-t-rotulo",text:"Assinaturas"}));
    if(!ass.length)lista.appendChild(rkEstado("vazio",NUCLEO.assChaves(PESSOAL.assinaturas).length?"Nenhuma assinatura nova para confirmar.":"Nenhuma assinatura nos recibos do último ano."));
    else{var ul=h("ul",{class:"asg-lista"});ass.forEach(function(a){ul.appendChild(asgLinha(a,avisos))});lista.appendChild(ul)}
    if(pos.length){var ul2=h("ul",{class:"asg-lista"});pos.forEach(function(a){ul2.appendChild(asgLinha(a,null))});
      lista.appendChild(rkRecolher("Recibos avulsos ("+pos.length+")",h("span",{class:"rac-t-legenda",text:"um recibo só: confira se é assinatura"}),ul2))}
    lista.appendChild(rkLink("ter","Ver minhas assinaturas","#assinaturas"));
    corpo.appendChild(lista);corpo.appendChild(asgViagens(ms,pref));
    /* recibo de loja (Google, Apple) lido agora mostra o nome do serviço: redesenha uma vez */
    asgLerValores(todas,avisos,function(){corpo.innerHTML="";asgDesenhar(corpo,ms)})}
  /* o que não entra nas sugestões: o que o dono tirou e o que já está em Assinaturas */
  function asgFora(){return (asgPref().ignorar||[]).concat(NUCLEO.assChaves(PESSOAL.assinaturas))}
  /* lê um recibo e devolve o que se guarda dele: valor, moeda, serviço (s) e ritmo (r); nunca o texto */
  function asgLerRecibo(m){return inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){
    if(!r||!r.ok)throw new Error(NUCLEO.inbErroTexto(r&&r.erro));var pr=NUCLEO.assPreco(r.texto||""),sv=NUCLEO.assServico(r.texto||"")||{},v=pr?{valor:pr.valor,moeda:pr.moeda}:{valor:0};v.s=sv.nome||"";if(sv.ritmo)v.r=sv.ritmo;return v})}
  /* "É assinatura": lê os recibos que faltam (até 8), põe em Assinaturas e oferece Desfazer. Recibo de loja pode trazer mais de um serviço: cada um entra separado */
  function asgConfirmar(a,st,depois){var falta=a.msgs.filter(function(m){return NUCLEO.assPagou(m)&&NUCLEO.assFaltaLer(m,asgPref().valores)}).slice(0,8),lidos={},erro=null;
    st.textContent=falta.length?"Lendo os recibos…":"";
    return falta.reduce(function(p,m){return p.then(function(){return asgLerRecibo(m).then(function(v){lidos[m.id]=v},function(e){erro=e})})},Promise.resolve()).then(function(){
      if(Object.keys(lidos).length)asgMudar(function(p){Object.keys(lidos).forEach(function(k){p.valores[k]=lidos[k]})});
      var val=asgPref().valores||{},antes=PESSOAL.assinaturas||null,novo=antes,hoje=hojeISO(),g=NUCLEO.assDetectar(a.msgs,[],hoje,val);if(!g.length)g=[a];
      g.forEach(function(x){novo=NUCLEO.assConfirmar(novo,x,val,hoje)});pessoalGravar("assinaturas",novo);if(erro)logErro("assinaturas (confirmar)",erro);
      var supos=g.some(function(x){return !x.ritmo});st.textContent="";
      st.appendChild(h("span",{class:"rac-t-sec",text:"✓ Está em Assinaturas"+(supos?". Não achei o ritmo no recibo e deixei mensal: confira lá.":", com aviso 3 dias antes de renovar.")}));
      var des=rkBtn("ter","Desfazer");des.onclick=function(){pessoalGravar("assinaturas",antes||{itens:[]});st.textContent="";if(depois)depois(false)};
      st.appendChild(des);if(location.hash.indexOf("#assinaturas")!==0)st.appendChild(rkLink("ter","Abrir Assinaturas","#assinaturas"));if(depois)depois(true)})}
  function asgLinha(a,avisos){var pref=asgPref(),val=asgValores(a,pref);
    var sub=[a.ritmo?a.ritmo.charAt(0).toUpperCase()+a.ritmo.slice(1):null,a.proxima?"renova por volta de "+dataBR(a.proxima):"último recibo em "+dataBR(a.ultima),a.recibos?a.recibos+(a.recibos===1?" recibo":" recibos"):"só avisos, nenhum recibo"].filter(Boolean).join(" · ");
    var preco=h("span",{class:"asg-preco",text:val[0]?asgDinheiro(val[0].valor,val[0].moeda):""}),st=h("div",{class:"asg-st",role:"status"});
    var acoes=h("div",{class:"asg-acoes"}),abrir=h("a",{class:"rac-btn rac-btn--ter",href:asgLinkMsg(a.msgs[0]),text:"Abrir recibo"}),nao=rkBtn("ter",a.estado==="assinatura"?"Não é assinatura":"Não é");
    var sim=rkBtn("sec","É assinatura",{"aria-label":"É assinatura: "+a.nome});sim.onclick=function(){if(sim.disabled)return;sim.disabled=true;sim.setAttribute("aria-busy","true");
      asgConfirmar(a,st,function(ok){sim.disabled=false;sim.removeAttribute("aria-busy");sim.hidden=nao.hidden=ok})};
    acoes.appendChild(sim);acoes.appendChild(abrir);acoes.appendChild(nao);
    var li=h("li",{class:"asg-item","data-dom":a.chave},h("div",{class:"asg-cab"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:a.nome}),h("span",{class:"rac-t-sec",text:sub})),preco),acoes,st);
    nao.onclick=function(){asgMudar(function(p){if(p.ignorar.indexOf(a.chave)<0)p.ignorar.push(a.chave)});li.hidden=true;
      var des=rkBtn("ter","Desfazer");var aviso=h("li",{class:"asg-item asg-tirado"},h("span",{class:"rac-t-sec",text:a.nome+" saiu da lista. "}),des);li.parentNode.insertBefore(aviso,li.nextSibling);
      des.onclick=function(){asgMudar(function(p){p.ignorar=p.ignorar.filter(function(d){return d!==a.chave})});li.hidden=false;aviso.parentNode&&aviso.parentNode.removeChild(aviso)}};
    li._asg={a:a,preco:preco};return li}
  /* os valores já lidos deste serviço, do recibo mais novo para o mais velho */
  function asgValores(a,pref){var v=(pref||asgPref()).valores||{};return a.msgs.map(function(m){var x=v[m.id];return x&&x.valor>0?{valor:x.valor,moeda:x.moeda,data:String(m.recebida_em).slice(0,10)}:null}).filter(Boolean)}
  /* lê o valor dos 2 recibos mais novos de cada assinatura (no máximo 8 leituras por vez), um de cada vez; lido uma vez, fica guardado */
  function asgLerValores(ass,avisos,redesenhar){var vez=ASG.vez,fila=[],loja=false;
    ass.forEach(function(a){if(a.estado!=="assinatura"&&!NUCLEO.assLoja(a.msgs[0]))return;a.msgs.slice(0,2).forEach(function(m){if(NUCLEO.assFaltaLer(m,asgPref().valores))fila.push({a:a,m:m})})});fila=fila.slice(0,8);
    function aviso(){avisos.innerHTML="";ass.forEach(function(a){var s=NUCLEO.assSubiu(asgValores(a));if(s)avisos.appendChild(rkAlerta("aviso","O preço de "+a.nome+" subiu",asgDinheiro(s.de,s.moeda)+" → "+asgDinheiro(s.para,s.moeda)+" no recibo mais novo."))});
      [].forEach.call(document.querySelectorAll(".asg-item"),function(li){var x=li._asg;if(!x)return;var v=asgValores(x.a);if(v[0])x.preco.textContent=asgDinheiro(v[0].valor,v[0].moeda)})}
    aviso();
    fila.reduce(function(p,x){return p.then(function(){if(vez!==ASG.vez)return;return asgLerRecibo(x.m).then(function(v){
      asgMudar(function(p){p.valores[x.m.id]=v});if(v.s&&x.a.chave===x.a.dominio)loja=loja||NUCLEO.assDetectar([x.m],[],hojeISO(),asgPref().valores).some(function(g){return g.chave!==g.dominio});aviso()},function(e){logErro("assinaturas (valor)",e)})})},Promise.resolve())
      .then(function(){if(loja&&redesenhar&&vez===ASG.vez)redesenhar()})}
  /* ---------- viagens ---------- */
  function asgViagens(ms,pref){var box=h("div",{class:"asg-bloco"});box.appendChild(h("h4",{class:"rac-t-rotulo",text:"Viagens"}));
    var desde=new Date(Date.now()-120*864e5).toISOString(),vs=NUCLEO.viaDetectar(ms.filter(function(m){return String(m.recebida_em)>=desde}),pref.viagens).slice(0,8);
    if(!vs.length){box.appendChild(rkEstado("vazio","Nenhuma reserva de viagem no e-mail dos últimos 120 dias. Quando chegar, aparece aqui para pôr na Agenda."));return box}
    var ul=h("ul",{class:"asg-lista"});vs.forEach(function(m){ul.appendChild(asgViagem(m))});box.appendChild(ul);return box}
  function asgViagem(m){var st=h("div",{class:"asg-st",role:"status"}),datas=h("div",{class:"asg-datas"}),acoes=h("div",{class:"asg-acoes"});
    var ler=rkBtn("sec","Ler as datas"),abrir=h("a",{class:"rac-btn rac-btn--ter",href:asgLinkMsg(m),text:"Abrir o e-mail"}),nao=rkBtn("ter","Não é viagem");
    acoes.appendChild(ler);acoes.appendChild(abrir);acoes.appendChild(nao);
    var li=h("li",{class:"asg-item"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:m.assunto||"(sem assunto)"}),h("span",{class:"rac-t-sec",text:(m.remetente_nome||m.remetente_endereco||"")+" · "+dataBR(String(m.recebida_em).slice(0,10))})),datas,acoes,st);
    nao.onclick=function(){asgMudar(function(p){p.viagens.push(m.id)});li.hidden=true};
    ler.onclick=function(){ler.disabled=true;ler.setAttribute("aria-busy","true");st.textContent="Lendo o e-mail…";
      inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){ler.removeAttribute("aria-busy");
        if(!r||!r.ok)throw new Error(NUCLEO.inbErroTexto(r&&r.erro));ler.hidden=true;st.textContent="";asgViagemForm(m,NUCLEO.viaDatas(r.texto||"",hojeISO()),datas,st,li)},
        function(e){ler.disabled=false;ler.removeAttribute("aria-busy");st.textContent="⚠ Não consegui ler o e-mail agora ("+(e&&e.message||e)+")."})};
    return li}
  /* a data vem do texto, mas quem confirma é o dono: o campo já vem com a primeira data futura encontrada */
  function asgViagemForm(m,ds,datas,st,li){datas.innerHTML="";
    var id="asg-d-"+m.id,inp=h("input",{type:"date",id:id,class:"rac-campo-entrada",value:ds[0]||""}),nome=String(m.assunto||"Viagem").replace(/^(re|fwd?):\s*/i,"").slice(0,80);
    datas.appendChild(h("p",{class:"rac-t-sec",text:ds.length?"Datas no e-mail: "+ds.map(dataBR).join(", ")+". Confira a data da ida:":"Não achei data no texto. Escolha a data da ida:"}));
    if(ds.length>1){var chips=h("div",{class:"asg-chips"});ds.forEach(function(d){var b=rkBtn("ter",dataBR(d));b.onclick=function(){inp.value=d};chips.appendChild(b)});datas.appendChild(chips)}
    var pAg=rkBtn("pri","Pôr na Agenda"),alb=rkBtn("sec","Criar álbum em Memórias");
    datas.appendChild(h("div",{class:"rac-campo asg-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:"Data da viagem"}),inp));datas.appendChild(h("div",{class:"asg-acoes"},pAg,alb));
    pAg.onclick=function(){if(!inp.value){inp.focus();return}asgLembrete("vg-"+m.id,inp.value,"Viagem: "+nome,st,function(ok){pAg.hidden=ok;asgMudar(function(p){p.viagens=p.viagens.filter(function(x){return x!==m.id});if(ok)p.viagens.push(m.id)})})};
    alb.onclick=function(){alb.disabled=true;alb.setAttribute("aria-busy","true");var nomeAlb=("Viagem · "+nome).slice(0,80);
      Promise.resolve().then(function(){return SB.rpc("mem_espaco_casa")}).then(sbOk).then(function(esp){if(!esp)throw new Error("o espaço das Memórias não respondeu");
        return SB.from("mem_albuns").insert({espaco_id:esp,nome:nomeAlb}).select("id").then(sbOk)}).then(function(r){var aid=r&&r[0]&&r[0].id;alb.hidden=true;alb.removeAttribute("aria-busy");
        var ok=h("p",{class:"rac-t-sec"},"✓ Álbum “"+nomeAlb+"” criado. ",h("a",{href:"#memorias",text:"Abrir Memórias"})," ");
        var des=rkBtn("ter","Desfazer");des.onclick=function(){des.disabled=true;Promise.resolve().then(function(){return SB.from("mem_albuns").delete().eq("id",aid).then(sbOk)}).then(function(){ok.textContent="Desfeito: o álbum foi apagado.";alb.hidden=false;alb.disabled=false},
          function(e){des.disabled=false;logErro("assinaturas (álbum)",e)})};ok.appendChild(des);datas.appendChild(ok)},
        function(e){alb.disabled=false;alb.removeAttribute("aria-busy");logErro("assinaturas (álbum)",e);st.textContent="⚠ Não consegui criar o álbum agora."})}}
