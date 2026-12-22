/* Dia a Dia RAC — Finanças (12/12/2026; docs/financas.md). Só o dono. Contas da casa do mês (vencimento, previsto, pago, em aberto) e o atalho para as
   compras do mês na Central de Compras. Dado em PESSOAL.contas (gravado com pessoalGravar), regras em NUCLEO.ct*. Só despesas registradas: sem saldo e sem entradas
   (decisão do dono, docs/planejamento/26-assistente-pessoal-e-familiar.md, seção 3). Os vencimentos entram na Agenda (NUCLEO.ctAgenda) e, por ela,
   no RAC Hoje, nos Sinais e no resumo da manhã (supabase/functions/garmin/contas.ts). */
  var FNC={mes:null,raiz:null,form:null,pagando:null,msg:null};
  var FNC_SELO={paga:["ok","Paga"],atrasada:["erro","Atrasada"],hoje:["aviso","Vence hoje"],perto:["aviso","Vence logo"],aberta:["neutro","Em aberto"],debito:["info","Débito automático"]};
  function fncReais(v){return NUCLEO.hojeReais(v)}
  function fncMesRotulo(m){return MESES[+m.slice(5,7)-1]+" de "+m.slice(0,4)}
  function fncValorCampo(v){return v==null?"":String(v.toFixed(2)).replace(".",",")}
  function fncQuando(i){var d=i.dias,v="vence "+dataBR(i.venc);
    if(i.situacao==="paga")return "paga em "+dataBR(i.pago.em);
    if(i.situacao==="debito")return v+" · débito automático, confirme quando sair";
    return v+(d<0?" · atrasada há "+(-d)+(d===-1?" dia":" dias"):d===0?" · hoje":d===1?" · amanhã":d<=3?" · em "+d+" dias":"")}
  function fncGravar(novo,okTexto){
    pessoalGravar("contas",novo,function(msg){if(msg){FNC.msg={tipo:"aviso",titulo:"Não salvou na conta",texto:msg};fncDesenhar()}});
    if(okTexto)FNC.msg={tipo:"ok",titulo:okTexto};fncDesenhar()}

  function renderFinancas(mes){var root=$("#financas-view");root.innerHTML="";FNC.raiz=root;
    if(!isOwner()){root.appendChild(rkEstado("vazio","Finanças é só do dono do RAC."));return}
    FNC.mes=/^\d{4}-(0[1-9]|1[0-2])$/.test(mes||"")?mes:hojeISO().slice(0,7);FNC.form=(typeof capTomar==="function"?capTomar("financas"):null)==="conta"?{}:null;FNC.pagando=null;   /* Central de Ações do +: "Conta a pagar" abre o formulário */
    var nova=rkBtn("pri","+ Nova conta");nova.onclick=function(){FNC.form={};FNC.pagando=null;fncDesenhar();fncFoco()};
    root.appendChild(h("div",{class:"cx fnc"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Finanças"}),
      h("p",{class:"rh-hero-data",text:"Contas da casa e o que já saiu no mês. Só o que você registra: o RAC não calcula saldo nem entradas."})),h("div",{class:"wk-barra"},nova)),
      h("div",{class:"cx-corpo stack"})));
    fncDesenhar()}
  function fncFoco(){var c=FNC.raiz&&FNC.raiz.querySelector(".fnc-form input");if(c){c.focus();if(c.scrollIntoView)c.scrollIntoView({block:"center"})}}

  function fncDesenhar(){var corpo=FNC.raiz&&FNC.raiz.querySelector(".cx-corpo");if(!corpo)return;corpo.innerHTML="";
    var hoje=hojeISO(),atual=hoje.slice(0,7),m=NUCLEO.ctMes(PESSOAL.contas,FNC.mes,hoje),t=m.total,cad=NUCLEO.ctNorm(PESSOAL.contas).contas;
    if(FNC.msg){corpo.appendChild(rkAlerta(FNC.msg.tipo,FNC.msg.titulo,FNC.msg.texto||"",null));FNC.msg=null}
    if(FNC.form)corpo.appendChild(fncForm(FNC.form));
    var ant=rkBtn("icone","‹",{"aria-label":"Mês anterior"}),prox=rkBtn("icone","›",{"aria-label":"Próximo mês"});
    ant.onclick=function(){location.hash="#financas/"+NUCLEO.ctMesSoma(FNC.mes,-1)};prox.onclick=function(){location.hash="#financas/"+NUCLEO.ctMesSoma(FNC.mes,1)};
    corpo.appendChild(h("div",{class:"fnc-mes"},ant,h("h2",{class:"rac-t-secao",text:fncMesRotulo(FNC.mes)}),prox,FNC.mes!==atual?rkLink("ter","Voltar a este mês","#financas"):null));
    corpo.appendChild(h("div",{class:"rac-grade fnc-kpis"},
      rkKpi({rotulo:"Contas do mês",valor:fncReais(t.previsto),alvo:".fnc-lista",apoio:t.n?t.n+(t.n===1?" conta":" contas")+(t.semValor?" · "+t.semValor+" sem valor":""):"nenhuma conta"}),
      rkKpi({rotulo:"Pago",valor:fncReais(t.pago),sec:true,alvo:['.fnc-lista li[data-situacao="paga"]',".fnc-lista"],apoio:t.pagas+" de "+t.n}),
      rkKpi({rotulo:"Em aberto",valor:fncReais(t.aberto),sec:true,alvo:['.fnc-lista li[data-situacao="atrasada"]','.fnc-lista li:not([data-situacao="paga"])',".fnc-lista"],alerta:t.atrasadas>0,apoio:t.atrasadas?t.atrasadas+(t.atrasadas===1?" atrasada":" atrasadas"):"nenhuma atrasada"}),
      fncKpiCompras()));
    if(t.atrasadas)corpo.appendChild(rkAlerta("aviso",t.atrasadas===1?"1 conta atrasada":t.atrasadas+" contas atrasadas","Toque em Paguei quando pagar: o aviso sai da Agenda, do RAC Hoje e do resumo da manhã.",null));
    if(!cad.length){var pri=rkBtn("pri","+ Cadastrar a primeira conta");pri.onclick=function(){FNC.form={};fncDesenhar();fncFoco()};
      corpo.appendChild(rkEstado("vazio","Nenhuma conta cadastrada ainda. Cadastre energia, água, internet, condomínio e as outras: o RAC mostra o mês e avisa antes de cada vencimento.",pri));return}
    corpo.appendChild(rkSecao("Mês","Contas de "+MESES[+FNC.mes.slice(5,7)-1].toLowerCase(),m.itens.length?fncLista(m.itens,hoje):rkEstado("vazio","Nenhuma conta neste mês (as contas começam a contar no mês em que foram cadastradas).")));
    corpo.appendChild(rkRecolher("Suas contas ("+cad.length+")",null,fncCadastro(cad),false))}

  /* compras do mês: atalho para a Central de Compras, sem valor próprio. A Central soma notas e pedidos com a sua regra (descontos, frete, cancelados,
     duplicidade: NUCLEO.cuResumo); somar aqui por outra conta daria um número diferente do dela para a mesma coisa */
  function fncKpiCompras(){var k=rkKpi({rotulo:"Compras do mês",valor:"Ver na Central",sec:true,href:"#mercado",apoio:"mercado e pedidos online, com descontos e frete"});k.classList.add("fnc-kpi-compras");return k}

  function fncLista(itens,hoje){var ul=h("ul",{class:"rac-lista fnc-lista"});
    itens.forEach(function(i){var tp=NUCLEO.ctTipo(i.conta.tipo),s=FNC_SELO[i.situacao],acao;
      if(i.situacao==="paga"){acao=rkBtn("ter","Desfazer",{"aria-label":"Desfazer o pagamento de "+i.conta.nome});acao.onclick=function(){fncGravar(NUCLEO.ctDesfazer(PESSOAL.contas,i.chave),"Pagamento desfeito: "+i.conta.nome+" voltou a ficar em aberto.")}}
      else{acao=rkBtn("sec","Paguei",{"aria-label":"Registrar o pagamento de "+i.conta.nome});acao.onclick=function(){FNC.pagando=FNC.pagando===i.chave?null:i.chave;FNC.form=null;fncDesenhar();
        var c=FNC.raiz.querySelector(".fnc-pagar input");if(c)c.focus()}}
      ul.appendChild(h("li",{"data-situacao":i.situacao},h("div",{class:"fnc-linha"},
        h("span",{class:"fnc-ico","aria-hidden":"true"},tp.ico),
        h("span",{class:"fnc-corpo"},h("b",{class:"rac-t-cartao",text:i.conta.nome}),h("span",{class:"rac-t-sec",text:fncQuando(i)})),
        h("b",{class:"fnc-valor",text:i.valor==null?"sem valor":(i.estimado?"≈ ":"")+fncReais(i.valor)}),
        h("span",{class:"fnc-acao"},rkSelo(s[0],i.situacao==="perto"?"Em "+i.dias+(i.dias===1?" dia":" dias"):s[1]),acao))));
      if(FNC.pagando===i.chave)ul.appendChild(h("li",{class:"fnc-pagar-li"},fncPagar(i,hoje)))});
    return ul}
  function fncPagar(i,hoje){var vid="fnc-v-"+i.conta.id,did="fnc-d-"+i.conta.id,erro=h("span",{class:"rac-campo-ajuda",id:vid+"-aj",text:"Valor que saiu da conta, em reais."});
    var v=h("input",{class:"rac-campo-entrada",id:vid,type:"text",inputmode:"decimal",autocomplete:"off","aria-describedby":vid+"-aj"});v.value=fncValorCampo(i.valor);
    var d=h("input",{class:"rac-campo-entrada",id:did,type:"date"});d.value=hoje.slice(0,7)===i.mes?hoje:i.venc;
    var ok=rkBtn("pri","Confirmar pagamento"),canc=rkBtn("ter","Cancelar"),cv=h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":vid,text:"Valor pago"}),v,erro);
    canc.onclick=function(){FNC.pagando=null;fncDesenhar()};
    ok.onclick=function(){var val=NUCLEO.ctValor(v.value);
      if(val==null||val<=0){cv.classList.add("rac-campo--erro");v.setAttribute("aria-invalid","true");erro.textContent="✗ Escreva o valor pago (ex.: 189,90).";v.focus();return}
      FNC.pagando=null;fncGravar(NUCLEO.ctPagar(PESSOAL.contas,i.chave,val,d.value||hoje),"Pago: "+i.conta.nome+" · "+fncReais(val)+".")};
    var f=h("form",{class:"fnc-pagar","aria-label":"Pagamento de "+i.conta.nome},cv,h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":did,text:"Pago em"}),d),h("div",{class:"fnc-acoes"},ok,canc));
    f.onsubmit=function(e){e.preventDefault();ok.click()};return f}

  function fncCadastro(cad){var ul=h("ul",{class:"rac-lista rac-lista--leve fnc-cad"});
    cad.slice().sort(function(a,b){return (b.ativa-a.ativa)||a.dia-b.dia||a.nome.localeCompare(b.nome)}).forEach(function(c){var tp=NUCLEO.ctTipo(c.tipo),ed=rkBtn("ter","Editar",{"aria-label":"Editar "+c.nome});
      ed.onclick=function(){FNC.form=c;FNC.pagando=null;fncDesenhar();fncFoco()};
      ul.appendChild(h("li",c.ativa?null:{"data-encerrada":"1"},h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-ico","aria-hidden":"true"},tp.ico),
        h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:c.nome}),h("span",{class:"rac-t-sec",text:[tp.n,"dia "+c.dia,c.valor!=null?"≈ "+fncReais(c.valor):"sem valor estimado",c.auto?"débito automático":"",c.ativa?"":"encerrada"].filter(Boolean).join(" · ")})),
        h("span",{class:"rac-linha-meta"},ed))))});
    return ul}

  /* cadastro e edição: nome, tipo, dia do vencimento, valor estimado (opcional) e débito automático; editar oferece encerrar (guarda o histórico) e, sem pagamento, apagar */
  function fncForm(c){var novo=!c.id,ids={n:"fnc-nome",t:"fnc-tipo",d:"fnc-dia",v:"fnc-valor",a:"fnc-auto"};
    var nome=h("input",{class:"rac-campo-entrada",id:ids.n,type:"text",maxlength:"80",autocomplete:"off",placeholder:"Ex.: Energia (CPFL)"});nome.value=c.nome||"";
    var tipo=h("select",{class:"rac-campo-entrada",id:ids.t},NUCLEO.CT_TIPOS.map(function(x){var o=h("option",{value:x[0],text:x[2]+" "+x[1]});if(x[0]===(c.tipo||"energia"))o.selected=true;return o}));
    var dia=h("input",{class:"rac-campo-entrada",id:ids.d,type:"number",min:"1",max:"31",inputmode:"numeric"});dia.value=c.dia||"";
    var val=h("input",{class:"rac-campo-entrada",id:ids.v,type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"Ex.: 189,90"});val.value=fncValorCampo(c.valor==null?null:c.valor);
    var auto=h("input",{id:ids.a,type:"checkbox"});auto.checked=!!c.auto;
    function campo(rot,el,id,ajuda){return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,ajuda?h("span",{class:"rac-campo-ajuda",id:id+"-aj",text:ajuda}):null)}
    var cN=campo("Nome da conta",nome,ids.n,null),cD=campo("Dia do vencimento",dia,ids.d,"Dia 31 vence no último dia dos meses mais curtos."),
      cV=campo("Valor estimado (opcional)",val,ids.v,"A média de uma fatura. Serve para prever o mês até você registrar o valor pago.");
    function erro(cx,el,txt){cx.classList.add("rac-campo--erro");el.setAttribute("aria-invalid","true");var a=cx.querySelector(".rac-campo-ajuda");
      if(!a){a=h("span",{class:"rac-campo-ajuda",id:el.id+"-aj"});cx.appendChild(a)}a.textContent="✗ "+txt;el.setAttribute("aria-describedby",a.id);el.focus()}
    var salvar=rkBtn("pri",novo?"Cadastrar conta":"Salvar"),canc=rkBtn("ter","Cancelar"),extra=[];
    canc.onclick=function(){FNC.form=null;fncDesenhar()};
    salvar.onclick=function(){var n=nome.value.replace(/\s+/g," ").trim(),dd=Math.round(+dia.value),vv=val.value.trim()?NUCLEO.ctValor(val.value):null;
      if(!n)return erro(cN,nome,"Dê um nome para a conta.");
      if(!(dd>=1&&dd<=31))return erro(cD,dia,"Escreva um dia entre 1 e 31.");
      if(val.value.trim()&&vv==null)return erro(cV,val,"Valor inválido (ex.: 189,90).");
      var atual=hojeISO().slice(0,7),reg={id:c.id||"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nome:n,tipo:tipo.value,dia:dd,valor:vv,auto:auto.checked,
        ativa:novo?true:c.ativa,desde:c.desde||(FNC.mes<atual?FNC.mes:atual)};
      FNC.form=null;fncGravar(NUCLEO.ctGuardar(PESSOAL.contas,reg),novo?"Conta cadastrada: "+n+".":"Conta atualizada: "+n+".")};
    if(!novo){var enc=rkBtn("sec",c.ativa?"Encerrar conta":"Reativar conta");
      enc.onclick=function(){var r={};Object.keys(c).forEach(function(k){r[k]=c[k]});r.ativa=!c.ativa;FNC.form=null;
        fncGravar(NUCLEO.ctGuardar(PESSOAL.contas,r),c.ativa?c.nome+" encerrada: os meses pagos continuam no histórico.":c.nome+" reativada.")};extra.push(enc);
      if(!NUCLEO.ctTemPagamento(PESSOAL.contas,c.id)){var ap=rkBtn("perigo","Apagar");
        ap.onclick=function(){if(!confirm("Apagar a conta "+c.nome+"? Ela não tem pagamentos registrados."))return;FNC.form=null;fncGravar(NUCLEO.ctApagar(PESSOAL.contas,c.id),"Conta apagada: "+c.nome+".")};extra.push(ap)}}
    var f=h("form",{class:"fnc-form stack","aria-label":novo?"Nova conta":"Editar conta"},cN,campo("Tipo",tipo,ids.t,null),h("div",{class:"fnc-par"},cD,cV),
      h("label",{class:"fnc-check","for":ids.a},auto,h("span",{text:"Débito automático (não avisa atraso; você confirma quando sair)"})),
      h("div",{class:"fnc-acoes"},salvar,canc,extra));
    f.onsubmit=function(e){e.preventDefault();salvar.click()};
    return rkCard(novo?"Nova conta":"Editar "+c.nome,f,{classe:"fnc-form-card"})}
