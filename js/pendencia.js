/* Dia a Dia RAC — resolver uma pendência (30/12/2026). Folha que abre ao tocar num item do RAC Hoje, da Agenda ou da Próxima melhor ação: mostra o que é e pergunta
   se foi feito. O que dá para responder é regra do núcleo (NUCLEO.pendOpcoes, pelos ids que o item traz, NUCLEO.pendIds); aqui ficam a folha e a gravação de cada resposta,
   sempre no registro de origem, com Desfazer. Registro da Família: a resposta mora em registros.dados.pend, presa à data respondida (NUCLEO.regPendFeita), então uma data nova
   volta a avisar e o registro em si não muda. Módulo leve; a Agenda (aviso com Desfazer e ações do funil) só é carregada na hora de gravar. */
  var PEND={fechar:null};
  function pendFechar(){if(PEND.fechar)PEND.fechar()}
  function pendFolha(titulo,sub,corpo){pendFechar();document.dispatchEvent(new Event("rac-captura"));   /* fecha o aviso da Agenda, que ficaria por cima */
    var fundo=h("div",{class:"capfundo",role:"presentation"}),fx=h("button",{type:"button",class:"ghostbtn",text:"Fechar"}),foco=document.activeElement,cam=0,
      folha=h("div",{class:"capfolha panel pd-folha",role:"dialog","aria-modal":"true","aria-label":titulo},h("div",{class:"caph"},h("div",{class:"caph-t"},h("b",{text:titulo}),sub?h("span",{class:"caph-sub",text:sub}):null),fx),corpo);
    function fechar(){if(PEND.fechar!==fechar)return;PEND.fechar=null;document.removeEventListener("keydown",tecla,true);fundo.remove();if(cam)camadaFechar(cam);try{if(foco&&foco.focus&&document.body.contains(foco))foco.focus({preventScroll:true})}catch(e){}}
    function tecla(e){if(e.key==="Escape"){e.stopPropagation();fechar()}else if(e.key==="Tab"){var els=[].slice.call(folha.querySelectorAll("button,input,a[href]")).filter(function(x){return !x.disabled&&x.offsetParent!==null}),i=els.indexOf(document.activeElement);if(!els.length)return;
      if(e.shiftKey&&i<=0){e.preventDefault();els[els.length-1].focus()}else if(!e.shiftKey&&(i<0||i===els.length-1)){e.preventDefault();els[0].focus()}}}
    PEND.fechar=fechar;fx.onclick=fechar;fundo.onclick=function(e){if(e.target===fundo)fechar()};document.addEventListener("keydown",tecla,true);
    fundo.appendChild(folha);document.body.appendChild(fundo);cam=camadaAbrir(function(){fechar()});fx.focus({preventScroll:true});return fechar}
  /* o calendário de adiar (pedido do dono, 01/01/2027), o mesmo em todo "Adiar": um toque no dia já escolhe. Só de amanhã em diante; max (opcional) = último dia aceito */
  function pendCal(max,escolher){var hj=hojeISO(),am=maisDias(hj,1),ref=NUCLEO.agdMesRef(am),cx=h("div",{class:"ag-cal pd-cal",role:"group","aria-label":"Escolha o dia"});
    function nav(rot,txt,delta,fim){var b=h("button",{type:"button",class:"ag-cal-nav","aria-label":rot,text:txt});if(fim){b.disabled=true;b.setAttribute("data-fora","1")}
      b.onclick=function(){ref=NUCLEO.agdMesMover(ref,delta);pintar();var n=cx.querySelectorAll(".ag-cal-nav"),f=n[delta<0?0:1];if(f.disabled)f=n[delta<0?1:0];f.focus({preventScroll:true})};return b}
    function pintar(){var m=NUCLEO.agdMes([],ref,hj,null),grade=h("div",{class:"ag-cal-grade"}),mes=ref.ano+"-"+String(ref.mes).padStart(2,"0");cx.innerHTML="";
      ["D","S","T","Q","Q","S","S"].forEach(function(l){grade.appendChild(h("span",{class:"ag-cal-sem","aria-hidden":"true",text:l}))});
      m.semanas.forEach(function(w){w.forEach(function(x){var b=h("button",{type:"button",class:"ag-cal-dia"+(x.fora?" ag-cal-dia--fora":"")+(x.hoje?" ag-cal-dia--hoje":""),"data-dia":x.data,
          "aria-label":new Date(x.data+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})},h("b",{class:"dd",text:String(x.dia)}));
        if(x.data<am||max&&x.data>max){b.disabled=true;b.setAttribute("data-fora","1")}else b.onclick=function(){escolher(x.data)};grade.appendChild(b)})});
      cx.appendChild(h("div",{class:"ag-cal-cab"},nav("Mês anterior","‹",-1,mes<=am.slice(0,7)),h("b",{class:"ag-cal-titulo","aria-live":"polite",text:m.titulo}),nav("Próximo mês","›",1,!!max&&mes>=max.slice(0,7))));cx.appendChild(grade)}
    pintar();return cx}
  function pendAte(d){return d===maisDias(hojeISO(),1)?"amanhã":dataBR(d)}
  /* a folha que só pergunta o dia (botão "Adiar" do Hoje, da Agenda e dos Sinais): fechar sem escolher não muda nada */
  function pendAdiar(titulo,explica,escolher,max){pendFolha("Adiar: "+titulo,explica,h("div",{class:"rac-pilha pd-corpo"},pendCal(max,function(d){pendFechar();escolher(d)})))}
  /* o registro como está agora no banco: a tela pode estar com uma leitura antiga, e "dados" é gravado inteiro */
  function pendRegLer(id){return Promise.resolve(SB.from("registros").select("id,quem,tipo,titulo,proxima,dados").eq("id",id).maybeSingle()).then(sbOk).then(function(r){if(!r)throw new Error("o registro não está mais aqui");return r})}
  function pendRegGravar(id,mud){return Promise.resolve(SB.from("registros").update(mud).eq("id",id).select("id")).then(sbOk).then(function(l){if(!l||!l.length)throw new Error("o registro não foi alterado")})}
  function pendRegData(r,c){var d=r.dados||{},v=c==="p"?r.proxima:c==="v"?d.vigenciaFim:d.garantiaAte;return v?String(v).slice(0,10):null}
  function pendRegMarcar(it,estado){return pendRegLer(it.rid).then(function(r){var alvo=pendRegData(r,it.rc);
      if(alvo!==it.data)throw new Error("a data deste registro já mudou"+(alvo?" para "+dataBR(alvo):"")+"; atualize a tela");
      var d=Object.assign({},r.dados||{}),antes=(d.pend||{})[it.rc],p=Object.assign({},d.pend||{});p[it.rc]={estado:estado,data:alvo,em:hojeISO()};d.pend=p;
      return pendRegGravar(r.id,{dados:d}).then(function(){return function(){return pendRegLer(r.id).then(function(x){var y=Object.assign({},x.dados||{}),q=Object.assign({},y.pend||{});if(antes)q[it.rc]=antes;else delete q[it.rc];
        if(Object.keys(q).length)y.pend=q;else delete y.pend;return pendRegGravar(x.id,{dados:y})})}})})}
  function pendRegMudar(it,nova){function por(valor){return pendRegLer(it.rid).then(function(r){var antes=pendRegData(r,it.rc);
      return pendRegGravar(r.id,it.rc==="p"?{proxima:valor}:{dados:Object.assign({},r.dados||{},{vigenciaFim:valor})}).then(function(){return antes})})}
    return por(nova).then(function(antes){return function(){return por(antes)}})}
  /* grava a resposta e devolve (promessa) a função que desfaz */
  function pendGravar(it,k,data){var hj=hojeISO();
    if(it.rid)return k==="data"?pendRegMudar(it,data):pendRegMarcar(it,k==="nao"?"nao":"feito");
    if(it.tid){var marcar=function(sim){return bancoOuFila({t:"lista",acao:"update",id:it.tid,dados:{feito:sim,feito_em:sim?new Date().toISOString():null}})};return marcar(true).then(function(){return function(){return marcar(false)}})}
    if(it.lid||it.cid){var ref=it.cid?{cid:it.cid}:{lid:it.lid},antes=proximaCopia(ref);if(!antes)return Promise.reject(new Error("o registro não está mais aqui"));
      if(k==="data")pessoalGravar("lembretes",(PESSOAL.lembretes||[]).map(function(l){return l.id===it.lid?Object.assign({},l,{data:data}):l}));else proximaAcao(k,ref,null,data);
      return Promise.resolve(function(){proximaDesfazer(ref,antes);return Promise.resolve()})}
    if(it.ck){pessoalGravar("contas",NUCLEO.ctPagar(PESSOAL.contas,it.ck,data,hj));return Promise.resolve(function(){pessoalGravar("contas",NUCLEO.ctDesfazer(PESSOAL.contas,it.ck));return Promise.resolve()})}
    if(it.mk){var mba=function(sim){var o=Object.assign({},PESSOAL.mbaFeito||{});if(sim)o[it.mk]=hj;else delete o[it.mk];pessoalGravar("mbaFeito",o);return Promise.resolve()};return mba(true).then(function(){return function(){return mba(false)}})}
    if(it.ipva)return Promise.resolve(SB.from("registros").select("id,titulo").eq("quem",it.iq).eq("tipo","documento").order("data",{ascending:false}).limit(200)).then(sbOk).then(function(l){   /* já lançado (outra tela ou resposta perdida na rede): não lança de novo */
      if((l||[]).some(function(r){return /ipva/i.test(r.titulo||"")&&String(r.titulo).indexOf(String(it.ipva))>=0}))throw new Error("o IPVA "+it.ipva+" já está lançado; atualize a tela");
      return SB.from("registros").insert({quem:it.iq,tipo:"documento",data:hj,titulo:"IPVA "+it.ipva+" pago"}).select("id").single()}).then(sbOk).then(function(r){return function(){return Promise.resolve(SB.from("registros").delete().eq("id",r.id)).then(sbOk)}});
    if(it.mid)return precisa(["remedios"]).then(function(){return SB.from("medicamentos").select("*")}).then(sbOk).then(function(l){var m=(l||[]).filter(function(x){return x.id===it.mid})[0];if(!m)throw new Error("o remédio não está mais aqui");
      function por(sit,em){return Promise.resolve(SB.from("medicamentos").update({situacao:sit,descartado_em:em||null}).eq("id",m.id)).then(sbOk)}
      return por(k,k==="descartado"?new Date().toISOString():null).then(function(){RMD.itens=l;return k==="acabou"?rmdRepor(m).then(null,function(e){logErro("pendência",e);return null}):null})   /* acabou e não há outra caixa: entra na Lista, como em Remédios */
        .then(function(id){if(id)it.nota=" Entrou na Lista de compras.";return function(){return por(m.situacao,m.descartado_em).then(function(){return id?Promise.resolve(SB.from("lista").delete().eq("id",id)).then(sbOk):null})}})});
    return Promise.reject(new Error("não há o que gravar"))}
  var PEND_FEZ={feito:"Resolvido",registrar:"Resolvido",pago:"Pago",nao:"Não vai ser feito",adiar:"Adiado",semretorno:"Encerrado sem retorno",acabou:"Acabou",descartado:"Descartado"};
  /* it = {titulo, data, sub, href + os ids de NUCLEO.pendIds}; opc = {ir (endereço do módulo), adiar(data) (só no Hoje; aniversário não tem), mudou(desfeito)} */
  function pendAbrir(it,opc){opc=opc||{};var p=NUCLEO.pendOpcoes(it),corpo=h("div",{class:"rac-pilha pd-corpo"}),st=h("div",{"aria-live":"polite"}),hj=hojeISO(),minha=null,dias=it.data?Math.round((new Date(it.data+"T12:00:00")-new Date(hj+"T12:00:00"))/864e5):null;
    function diz(no){st.innerHTML="";if(no)st.appendChild(no)}
    function trava(sim){[].forEach.call(corpo.querySelectorAll("button:not([data-fora]),input"),function(b){b.disabled=sim})}
    function mudou(desfeito){if(typeof HOJE!=="undefined")HOJE.quando=0;   /* o Hoje guarda a leitura por 10 minutos: a próxima visita lê de novo */
      if(opc.mudou)opc.mudou(desfeito);document.dispatchEvent(new Event("rac-proxima"));if(typeof agdReler==="function")agdReler()}
    function responder(k,data,feitoTxt){trava(true);diz(rkEstado("carregando","Salvando…"));
      precisa(["agenda"]).then(function(){return pendGravar(it,k,data)}).then(function(voltar){if(minha)minha();mudou(false);
        var txt=(feitoTxt||PEND_FEZ[k])+": "+it.titulo+(it.nota?"."+it.nota:"");
        agdAviso(txt,function(){voltar().then(function(){mudou(true);agdAviso("Desfeito: "+it.titulo)},function(e){logErro("pendência",e);agdAviso("Não consegui desfazer ("+NUCLEO.erroHumano(e)+").")})});
        if(k==="registrar")pendRegistrar(it)})
      .catch(function(e){logErro("pendência",e);trava(false);var t="Não consegui salvar ("+NUCLEO.erroHumano(e)+").";if(PEND.fechar===minha)diz(rkEstado("erro",t+" Nada mudou."));else if(typeof agdAviso==="function")agdAviso(t+" "+it.titulo+" continua pendente.")   /* a folha já foi fechada: o erro não pode sumir */})}
    function escolherData(depoisDe){var cx=h("div",{class:"pd-data"}),inp=h("input",{type:"date",class:"rac-campo-entrada",min:hj,"aria-label":"Nova data"}),ok=rkBtn("pri","Salvar a data");
      [["Em 7 dias",7],["Em 30 dias",30]].forEach(function(x){var b=rkBtn("sec",x[0]);b.onclick=function(){vai(maisDias(hj,x[1]))};cx.appendChild(b)});
      function vai(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d||"")||d<hj){diz(rkEstado("aviso","Escolha uma data de hoje em diante."));return}if(d===it.data){diz(rkEstado("aviso","Essa já é a data atual."));return}responder("data",d,"Nova data, "+dataBR(d))}
      ok.onclick=function(){vai(inp.value)};cx.appendChild(h("div",{class:"pd-data-l"},inp,ok));depoisDe.parentNode.insertBefore(cx,depoisDe.nextSibling);return cx}
    function pagar(depoisDe){var v=(NUCLEO.ctAgenda(PESSOAL.contas,hj).filter(function(c){return c.id==="conta|"+it.ck})[0]||{}).valor,inp=h("input",{type:"text",inputmode:"decimal",class:"rac-campo-entrada",placeholder:"0,00","aria-label":"Valor pago",value:v==null?null:v.toFixed(2).replace(".",",")}),ok=rkBtn("pri","Confirmar");
      ok.onclick=function(){var n=NUCLEO.ctValor(inp.value);if(n==null){diz(rkEstado("aviso","Diga quanto foi pago, em reais."));return}responder("pago",n)};
      var cx=h("div",{class:"pd-data"},h("span",{class:"rac-t-sec",text:"Quanto foi pago?"}),h("div",{class:"pd-data-l"},inp,ok));depoisDe.parentNode.insertBefore(cx,depoisDe.nextSibling);return cx}
    function adiarAte(depoisDe){var cx=pendCal(null,function(d){responder("adiar",d,"Adiado para "+pendAte(d))});depoisDe.parentNode.insertBefore(cx,depoisDe.nextSibling);return cx}
    var ABRE={data:escolherData,pago:pagar,adiar:adiarAte};
    if(p){corpo.appendChild(h("p",{class:"pd-perg",text:p.pergunta}));var bts=h("div",{class:"pd-acoes"}),extra=null;corpo.appendChild(bts);
      p.acoes.forEach(function(a,i){var b=rkBtn(i===0?"pri":"sec",a.rot);b.onclick=function(){diz(null);
        if(ABRE[a.k]){if(extra){extra.remove();extra=null;b.setAttribute("aria-expanded","false");return}extra=ABRE[a.k](b);b.setAttribute("aria-expanded","true");return}
        responder(a.k)};if(ABRE[a.k])b.setAttribute("aria-expanded","false");bts.appendChild(b)})}
    else corpo.appendChild(h("p",{class:"rac-t-sec",text:opc.adiar?"Isto sai daqui sozinho quando for resolvido na página dele. Se não for a hora, dá para tirar da frente até o dia que você escolher.":"Sai daqui sozinho depois do dia."}));
    corpo.appendChild(st);
    var pe=h("div",{class:"pd-pe"}),fora=/^https?:\/\//i.test(it.href||"")?it.href:null,ir=opc.ir||(fora?null:it.href);
    if(it.rid){var ab=rkBtn(p?"ter":"pri","Abrir o registro");ab.onclick=function(){pendIr(function(){return precisa(["sistema"]).then(function(){abrirResultado({reg:{id:it.rid,quem:it.rq}})})})};pe.appendChild(ab)}
    else if(ir&&ir!==location.hash){var R=typeof ROTAS!=="undefined"&&ROTAS[ir.replace("#","").split("/")[0]],al=rkBtn(p?"ter":"pri",R&&R.titulo?"Abrir "+R.titulo:"Abrir a página");al.onclick=function(){pendIr(function(){location.hash=ir})};pe.appendChild(al)}
    if(fora)pe.appendChild(h("a",{class:"rac-btn rac-btn--ter",href:fora,target:"_blank",rel:"noopener",text:"Abrir o site"}));
    corpo.appendChild(pe);
    if(opc.adiar){var cxA=h("div",{class:"pd-adiar"}),cal=null,bA=rkBtn("ter","Tirar do Hoje até outro dia",{"aria-expanded":"false"});
      bA.onclick=function(){if(cal){cal.remove();cal=null}else{cal=h("div",{class:"rac-pilha"},h("span",{class:"rac-t-sec",text:"O prazo não muda. Em que dia isto deve voltar?"}),pendCal(null,function(d){pendFechar();opc.adiar(d)}));cxA.appendChild(cal);if(cal.scrollIntoView)cal.scrollIntoView({block:"nearest"})}
        bA.setAttribute("aria-expanded",cal?"true":"false")};cxA.appendChild(bA);corpo.appendChild(cxA)}
    var quando=dias==null?"":(dias<0?"era para "+dataBR(it.data)+", há "+(-dias)+(dias===-1?" dia":" dias"):dias===0?"para hoje":dias===1?"para amanhã, "+dataBR(it.data):"para "+dataBR(it.data)+", em "+dias+" dias");
    minha=pendFolha(it.titulo,[quando,String(it.sub||"").replace(/ · estava previsto para [\d/]+$/,"")].filter(Boolean).join(" · "),corpo)}
  /* sair da folha para outra página: espera o histórico da folha se desfazer (history.back pendente), senão a ida seria cancelada */
  function pendIr(fn){pendFechar();var t0=Date.now();setTimeout(function ir(){if(CAMADA_IGN&&Date.now()-t0<3000){setTimeout(ir,50);return}fn()},30)}
  /* "Sim, e lançar o registro": o formulário da Família já no tipo certo (ex.: o resultado do exame) */
  function pendRegistrar(it){pendIr(function(){var F=FAM[it.rq]||{},v=F.veic,h0=v?"#veiculos/"+it.rq:F.docs?"#documentos":"#"+it.rq;capPedir(h0,v?"veiculos":F.docs?"documentos":it.rq,"tipo="+it.rt)})}
