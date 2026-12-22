/* Dia a Dia RAC — formulário de compromisso (22/12/2026, pedido do dono; docs/agenda.md). Um só para criar e editar, dentro da folha do + (js/app.js): título, dia inteiro ou hora, duração, alerta e anotação.
   Grava em PESSOAL.lembretes, como sempre; o alerta é a notificação do RAC (110). Só grava no toque em Salvar ou Excluir. */
  function compCampo(rot,el){return h("label",null,rot,el)}
  function compEscolha(lista,valor){var s=h("select");lista.forEach(function(x){s.appendChild(h("option",{value:String(x[0]),text:x[1]}))});s.value=String(valor);return s}
  function compAvisar(){document.dispatchEvent(new Event("rac-lembrete"))}
  /* pre: {data} para um novo ou {lembrete} para editar; pronto(msg) mostra o resultado e fecha a folha */
  function compFormulario(f,pre,ok,st,pronto){var l=pre.lembrete||null,
      t=h("input",{type:"text",maxlength:"200",placeholder:"Ex.: consulta da Olivia"}),d=h("input",{type:"date"}),hr=h("input",{type:"time"}),di=h("input",{type:"checkbox"}),
      dur=compEscolha(NUCLEO.LEMB_DURACOES,l&&l.dur||0),ob=h("textarea",{rows:"2",maxlength:"500",placeholder:"Local ou anotação (opcional)"}),caixaAl=h("div"),al=null,
      linhaHora=h("div",{class:"cx-duplo comp-hora"},compCampo("Hora",hr),compCampo("Duração",dur));
    t.value=l?l.t:pre.texto||"";d.value=l?l.data:pre.data||hojeISO();hr.value=l&&l.hora||(l?"":"09:00");di.checked=!!(l&&!l.hora);ob.value=l&&l.obs||"";
    function alertas(valor){caixaAl.innerHTML="";al=compEscolha(di.checked?NUCLEO.LEMB_ALERTAS_DIA:NUCLEO.LEMB_ALERTAS,valor);caixaAl.appendChild(compCampo("Alerta no celular",al))}
    function trocar(){linhaHora.hidden=di.checked;alertas(di.checked?"-540":"0")}
    di.onchange=trocar;linhaHora.hidden=di.checked;alertas(l?NUCLEO.lembAlerta(l):"0");
    [compCampo("Título",t),compCampo("Dia",d),h("label",{class:"comp-dia"},di,h("span",{text:"Dia inteiro"})),linhaHora,caixaAl,compCampo("Anotação",ob)].forEach(function(x){f.appendChild(x)});
    if(l){var ex=h("button",{type:"button",class:"ghostbtn comp-excluir",text:"Excluir compromisso"});ex.onclick=function(){if(!confirm("Excluir “"+l.t+"”?"))return;
      pessoalGravar("lembretes",(PESSOAL.lembretes||[]).filter(function(x){return x.id!==l.id}));pronto("Compromisso excluído.");compAvisar()};f.appendChild(ex)}
    ok.onclick=function(){if(!t.value.trim()){st.textContent="Dê um título ao compromisso.";t.focus();return}if(!d.value){st.textContent="Escolha o dia.";d.focus();return}
      if(!di.checked&&!hr.value){st.textContent="Escolha a hora ou marque Dia inteiro.";hr.focus();return}
      var n=NUCLEO.lembNovo(l?l.id:"l"+Date.now().toString(36),d.value,t.value,di.checked?"":hr.value,{dur:dur.value,alerta:al.value,obs:ob.value}),lista=PESSOAL.lembretes||[];
      pessoalGravar("lembretes",l?lista.map(function(x){if(x.id!==l.id)return x;var y=Object.assign({},x);["data","t","hora","dur","obs","alerta"].forEach(function(k){delete y[k]});return Object.assign(y,n)}):[n].concat(lista));
      var q=NUCLEO.lembQuandoAvisa(n),passou=q&&q<new Date(Date.now()-3*36e5).toISOString().slice(0,16);
      pronto("✓ "+n.t+": "+dataBR(n.data)+(n.hora?" às "+n.hora:", dia inteiro")+"."+(!q?" Sem alerta.":passou?" O horário do alerta já passou.":" Alerta: "+al.options[al.selectedIndex].text.toLowerCase()+"."));compAvisar()}}
