/* Dia a Dia RAC — módulo carregado quando a seção abre. Eddie, Olivia e veículos: registros, resumo, exames, gráficos, importação, abastecimento e quilometragem.
   Usa as funções do núcleo (js/app.js), que ficam no escopo global. */
  /* ===== Eddie e Olivia: linha do tempo com exames, vacinas, consultas, peso e momentos, com fotos, PDFs e vídeos.
     Tabela "registros" e cofre de arquivos "familia" no Supabase (004_familia.sql); o Rayner e a esposa veem juntos. ===== */
  /* a configuração dos integrantes (FAM), os tipos de registro (TIPOS, TIPOS_VEIC, TIPOS_DOCS) e tipoInfo moram na fonte da Família
     (js/fonte-familia.js, Fase 2 · A4), que carrega antes desta tela e também serve a Agenda e o RAC Hoje sem carregar a tela */
  function ehVeic(quem){return !!(FAM[quem]&&FAM[quem].veic)}
  function tiposDe(quem){return ehVeic(quem)?TIPOS_VEIC:FAM[quem]&&FAM[quem].docs?TIPOS_DOCS:TIPOS}
  /* abre o formulário de edição de um registro (definido quando a tela de Eddie/Olivia desenha); usado pelos botões "Editar" das tabelas da caderneta e dos gráficos */
  var famEditar=null;
  var famFiltro={},famVista={},famAlvo={};Object.keys(FAM).forEach(function(k){famFiltro[k]="";famVista[k]="resumo";famAlvo[k]=null});
  function idadeTxt(iso){
    var n=new Date(iso+"T12:00:00"),t=new Date(),m=(t.getFullYear()-n.getFullYear())*12+t.getMonth()-n.getMonth();if(t.getDate()<n.getDate())m--;
    if(m<1)return Math.max(0,Math.floor((t-n)/864e5))+" dias";
    var a=Math.floor(m/12),r=m%12;return (a?a+(a===1?" ano":" anos"):"")+(a&&r?" e ":"")+(r?r+(r===1?" mês":" meses"):"")}
  function nomeSeguro(n){return norm(n).replace(/[^a-z0-9.]+/g,"-").replace(/^-+|-+$/g,"").slice(-60)||"arquivo"}
  function enviarArquivos(quem,id,files,status){
    var out=[],i=0;
    /* enquanto as fotos sobem, o botão de atualizar espera (atuDurante) */
    return atuDurante("o envio das fotos",function(){return Array.prototype.reduce.call(files,function(p,f){return p.then(function(){
      i++;status("Enviando arquivo "+i+" de "+files.length+"…");
      if(f.size>50*1024*1024)throw new Error("“"+f.name+"” passa de 50 MB. Vídeo longo: deixe no iCloud e cole o link nos detalhes.");
      return encolher(f).then(function(g){
        var path=DONO+"/"+quem+"/"+id+"/"+Date.now()+"-"+nomeSeguro(g.name);
        return SB.storage.from("familia").upload(path,g,{contentType:g.type||"application/octet-stream",upsert:false}).then(function(r){
          if(r.error)throw new Error(r.error.message);out.push({path:path,nome:f.name,tipo:g.type,tamanho:g.size})})})})},Promise.resolve())}).then(function(){return out})}

  function refTxt(it){return it.min!=null&&it.max!=null?fmtN(it.min)+" a "+fmtN(it.max)+(it.u?" "+it.u:""):""}
  function foraRef(it){return it.max!=null&&it.v>it.max?"alto":it.min!=null&&it.v<it.min?"baixo":""}
  /* o peso já pode ter sido guardado com a unidade ("9,8 kg"): escreve o número e uma unidade só */
  function pesoTxt(r){var n=pesoNum(r);return n==null?String(r.valor||""):fmtN(n)+" kg"}
  function pesoNum(r){var v=parseFloat(String(r.valor||"").replace(",","."));return isFinite(v)?v:null}
  function dadosDe(r){return r.dados||{}}
  /* a próxima data ainda em aberto (a que a pessoa já respondeu na folha da pendência não conta; js/pendencia.js) */
  function famProx(r){return r.proxima&&!NUCLEO.regPendFeita(r,"p")?r.proxima:null}
  /* Ciclo de vida: metadados em dados para não exigir migration nem quebrar registros antigos. */
  function famCiclo(r){return dadosDe(r).cicloVida||{estado:"ativo"}}
  function famPodeFinalizar(r,quem){return !ehVeic(quem)&&!FAM[quem].docs&&["consulta","tratamento","sintoma","exame","pedido","outro"].indexOf(r.tipo)>=0}
  function famCicloAcao(r,quem,pronto){
    var c=famCiclo(r),b=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:c.estado==="resolvido"?"Reabrir":c.estado==="arquivado"?"Reabrir":"Finalizar"});
    b.onclick=function(){
      var novo,nota="";
      if(c.estado==="ativo"){
        if(!window.confirm("Finalizar este registro? Ele continuará no histórico, mas será identificado como resolvido."))return;
        nota=window.prompt("Observação da finalização (opcional):","")||"";
        novo={estado:"resolvido",em:new Date().toISOString(),nota:nota};
      }else{
        if(!window.confirm("Reabrir este registro?"))return;
        novo={estado:"ativo",reabertoEm:new Date().toISOString(),estadoAnterior:c.estado};
      }
      b.disabled=true;
      var d=Object.assign({},dadosDe(r));d.cicloVida=novo;
      SB.from("registros").update({dados:d}).eq("id",r.id).then(sbOk).then(pronto)
        .catch(function(e){b.disabled=false;alert("Não consegui atualizar o registro: "+e.message)});
    };
    return b;
  }
  /* remédios de todas as receitas, com início, fim e se está em uso hoje: a regra mora no núcleo (NUCLEO.famMeds, Fase 2 · A5) */
  function famMeds(regs){return NUCLEO.famMeds(regs,hojeISO())}
  function famAtivos(regs){var vis={};return famMeds(regs).filter(function(x){var k=norm(x.m.nome).split(/\s+/).slice(0,2).join(" ");if(!x.ativo||vis[k])return false;vis[k]=1;return true})}
  function medLinha(x){
    var m=x.m,quando=m.continuo?"uso contínuo desde "+dataBR(x.ini):dataBR(x.ini)+(x.fim!==x.ini?" a "+dataBR(x.fim):"")+(m.dias?" ("+m.dias+(m.dias===1?" dia)":" dias)"):"");
    return h("li",{class:x.ativo?"ativo":null},h("span",{class:"grow"},h("b",{text:m.nome}),h("span",{class:"sub",text:[m.dose,m.como].filter(Boolean).join(" · ")})),h("span",{class:"end sub",text:quando}))}
  function famSangue(regs){return regs.filter(function(r){var d=dadosDe(r);return r.tipo==="exame"&&(d.laudo||[]).length&&(!d.categoria||d.categoria==="sangue")}).sort(function(a,b){return a.data.localeCompare(b.data)})}
  function famUS(regs){return regs.filter(function(r){var d=dadosDe(r);return r.tipo==="exame"&&(d.orgaos||[]).length&&(!d.categoria||d.categoria==="ultrassom")}).sort(function(a,b){return a.data.localeCompare(b.data)})}
  function seta(it){var f=foraRef(it);return f==="alto"?" ↑":f==="baixo"?" ↓":""}

  /* "Como está agora": diagnóstico, peso, último exame comparado ao anterior, remédios em uso e o que venceu */
  /* cada linha leva ao registro de onde a informação saiu (ir), já aberto e detalhado */
  function famAgora(quem,regs,ir){
    var p=rkPainel("Como "+(quem==="olivia"?"a ":"o ")+FAM[quem].n+" está agora","Toque numa linha para ver o exame ou a receita completa."),ul=h("ul",{class:"wl famagora"}),hoje=hojeISO(),ativosReg=regs.filter(function(r){var e=famCiclo(r).estado;return e!=="resolvido"&&e!=="arquivado"});
    function item(rot,val,sub,cls,alvo){
      var li=h("li",{class:(cls||"")+(alvo?" clic":""),tabindex:alvo?"0":null,role:alvo?"button":null},h("span",{class:"grow"},h("b",{text:rot}),sub?h("span",{class:"sub",text:sub}):null),val?h("span",{class:"end",text:val}):null);
      if(alvo){li.onclick=function(){ir(alvo)};li.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();ir(alvo)}}}
      ul.appendChild(li)}
    /* o mais recente entre os laudos importados e as consultas cadastradas; a Olivia segue só com o que traz diagnóstico escrito */
    var dg=FAM[quem].bebe?(function(){var l=ativosReg.filter(function(r){return dadosDe(r).diagnostico}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];return l?{r:l,texto:l.dados.diagnostico,vet:l.dados.vet||""}:null})():NUCLEO.famDiagnostico(ativosReg);
    if(dg)item("Diagnóstico mais recente",dg.texto,dataBR(dg.r.data)+(dg.vet?" · "+dg.vet:""),"",{r:dg.r});
    var ps=regs.filter(function(r){return r.tipo==="peso"&&pesoNum(r)!=null}).sort(function(a,b){return b.data.localeCompare(a.data)});
    if(ps.length){var d=ps[1]?pesoNum(ps[0])-pesoNum(ps[1]):0;
      item("Peso",fmtN(pesoNum(ps[0]))+" kg","em "+dataBR(ps[0].data)+(ps[1]?" · "+(d>0?"+":"")+fmtN(Math.round(d*10)/10)+" kg desde "+dataBR(ps[1].data)+" ("+(d>0?"+":"")+Math.round(d/pesoNum(ps[1])*100)+"%)":""),(function(){var nasc=regs.filter(function(r){return r.tipo==="nascimento"})[0];/* bebê: ganhar peso é o esperado; só a perda chama atenção */return nasc&&nasc.data>maisDias(hojeISO(),-730)?(d<0?"alerta":"bom"):(Math.abs(d)>=0.05*pesoNum(ps[1]||ps[0])?"alerta":null)})(),{r:ps[0],filtro:"peso"})}
    var sg=famSangue(regs),ult=sg[sg.length-1],ant=sg[sg.length-2];
    if(ult){
      var fora=ult.dados.laudo.filter(foraRef);
      item("Exame de sangue de "+dataBR(ult.data),fora.length?fora.length+" fora da referência":"tudo na referência",fora.map(function(it){return it.n+" "+fmtN(it.v)+seta(it)}).join(" · "),fora.length?"alerta":null,{r:ult});
      if(ant){var antes={};ant.dados.laudo.forEach(function(it){antes[it.k]=it});
        var melhor=[],pior=[];
        function longe(it){return foraRef(it)==="alto"?it.v-it.max:it.min-it.v}
        ult.dados.laudo.forEach(function(it){var a=antes[it.k];if(!a)return;
          if(foraRef(a)&&!foraRef(it))melhor.push(it.n+" ("+fmtN(a.v)+" → "+fmtN(it.v)+")");
          else if(!foraRef(a)&&foraRef(it))pior.push(it.n+" ("+fmtN(a.v)+" → "+fmtN(it.v)+")");
          /* fora nas duas datas: melhorou se chegou mais perto da faixa de referência */
          else if(foraRef(a)&&foraRef(it))(longe(it)<longe(a)?melhor:pior).push(it.n+" ("+fmtN(a.v)+" → "+fmtN(it.v)+")")});
        if(melhor.length)item("Melhorou ou voltou ao normal desde "+dataBR(ant.data),"",melhor.join(" · "),"bom",{r:ult});
        if(pior.length)item("Piorou ou saiu da referência desde "+dataBR(ant.data),"",pior.join(" · "),"alerta",{r:ult})}}
    var us=famUS(regs),uu=us[us.length-1];
    if(uu)item("Ultrassom de "+dataBR(uu.data),"",uu.dados.resumo||uu.dados.orgaos.filter(function(o){return o.a}).map(function(o){return o.o}).join(", "),"",{r:uu});
    var ativos=famAtivos(regs);
    item("Remédios em uso",ativos.length?String(ativos.length):"nenhum",ativos.map(function(x){return x.m.nome+(x.m.continuo?" (contínuo)":" até "+dataBR(x.fim))}).join(" · "),"",{vista:"remedios"});
    /* vacina ou antipulgas cuja próxima dose passou sem nenhum registro novo do mesmo tipo */
    ativosReg.filter(function(r){return /^(vacina|preventivo)$/.test(r.tipo)&&famProx(r)&&r.proxima<hoje&&r.proxima>=maisDias(hoje,-365)&&!regs.some(function(o){return o.tipo===r.tipo&&o.data>r.data})})
      .forEach(function(r){item(r.titulo,"atrasado","a próxima dose era em "+dataBR(r.proxima)+" e não há dose nova registrada","alerta",{r:r})});
    var prox=ativosReg.filter(function(r){return famProx(r)&&r.proxima>=hoje}).sort(function(a,b){return a.proxima.localeCompare(b.proxima)});
    prox.forEach(function(r){item(r.titulo,dataBR(r.proxima),tipoInfo(r.tipo)[1]+" · próxima data","",{r:r})});
    p.appendChild(ul);
    p.appendChild(h("p",{class:"note",text:"Resumo montado a partir dos laudos e receitas."}));
    return p}

  /* Peso ao longo do tempo: o mesmo gráfico dos preços do Mercado (balão com o dia ao passar o mouse ou tocar) */
  var famPesoPer={eddie:"3",olivia:"tudo"},famMedida={eddie:"peso",olivia:"peso"};
  /* medidas de crescimento guardadas nos registros "peso": o peso no valor; comprimento e cabeça em dados */
  var MEDIDAS=[["peso","Peso","kg",function(r){return pesoNum(r)}],["altura","Comprimento","cm",function(r){var v=dadosDe(r).altura;return typeof v==="number"?v:null}],
    ["cabeca","Cabeça","cm",function(r){var v=dadosDe(r).cabeca;return typeof v==="number"?v:null}]];
  function famPeso(regs,quem){
    var pesos=regs.filter(function(r){return r.tipo==="peso"}).sort(function(a,b){return a.data.localeCompare(b.data)});
    var meds=MEDIDAS.filter(function(m){return pesos.filter(function(r){return m[3](r)!=null}).length>=2});
    if(!meds.length||!window.RACmercado)return null;
    if(!meds.some(function(m){return m[0]===famMedida[quem]}))famMedida[quem]=meds[0][0];
    /* bebê (menos de 2 anos): mostra também o ganho por dia, que é o que o pediatra acompanha */
    var nasc=regs.filter(function(r){return r.tipo==="nascimento"})[0],bebe=nasc&&nasc.data>maisDias(hojeISO(),-730);
    var p=rkPainel(meds.length>1?"Crescimento":"Peso"),corpo=h("div"),segM=h("div",{class:"seg famseg famper",role:"group","aria-label":"Medida"});
    var seg=h("div",{class:"seg famseg famper",role:"group","aria-label":"Período"}),PER=[];
    function desenhar(){
      var m=meds.filter(function(x){return x[0]===famMedida[quem]})[0],val=m[3],un=m[2];
      var todos=pesos.filter(function(r){return val(r)!=null});
      function fmt(v){return fmtN(Math.round(v*(un==="kg"?100:10))/(un==="kg"?100:10))+" "+un}
      /* período: o histórico inteiro espreme o gráfico (filhote, anos sem pesagem), então o padrão do Eddie são os últimos 3 anos */
      PER=[["1","Último ano",365],["3","Últimos 3 anos",1095],["tudo","Tudo",0]].filter(function(x){return !x[2]||todos[0].data<maisDias(hojeISO(),-x[2])});
      if(!PER.some(function(x){return x[0]===famPesoPer[quem]}))famPesoPer[quem]="tudo";
      seg.innerHTML="";seg.hidden=PER.length<2;
      PER.forEach(function(x){var b=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:x[1],"aria-pressed":String(x[0]===famPesoPer[quem])});b.onclick=function(){famPesoPer[quem]=x[0];desenhar()};seg.appendChild(b)});
      segM.querySelectorAll("button").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.k===m[0]))});
      var per=PER.filter(function(x){return x[0]===famPesoPer[quem]})[0],ini=per[2]?maisDias(hojeISO(),-per[2]):"0000";
      var pts=todos.filter(function(r){return r.data>=ini});if(pts.length<2)pts=todos.slice(-2);
      var vs=pts.map(val),ult=vs[vs.length-1],d=ult-vs[0];
      corpo.innerHTML="";
      var dias=Math.max(1,(new Date(pts[pts.length-1].data)-new Date(pts[0].data))/864e5);
      corpo.appendChild(h("div",{class:"kgasto"},
        kLigar(h("div",null,h("span",{class:"kl",text:"Agora"}),h("b",{class:"kv",text:fmt(ult)})),"grafico"),
        kLigar(h("div",null,h("span",{class:"kl",text:"Menor"}),h("b",{class:"kv",text:fmt(Math.min.apply(null,vs))})),"grafico"),
        kLigar(h("div",null,h("span",{class:"kl",text:"Maior"}),h("b",{class:"kv",text:fmt(Math.max.apply(null,vs))})),"grafico"),
        kLigar(h("div",null,h("span",{class:"kl",text:"Desde "+dataBR(pts[0].data)}),h("b",{class:"kv",text:(d>0?"+":"")+fmt(d)})),"grafico"),
        bebe&&m[0]==="peso"?kLigar(h("div",null,h("span",{class:"kl",text:"Ganho por dia"}),h("b",{class:"kv",text:fmtN(Math.round(d*1000/dias))+" g"})),"grafico"):null,
        bebe&&m[0]!=="peso"?kLigar(h("div",null,h("span",{class:"kl",text:"Por mês"}),h("b",{class:"kv",text:(d>0?"+":"")+fmtN(Math.round(d/dias*30.4*10)/10)+" cm"})),"grafico"):null));
      /* colunas, uma por medição (mesmo estilo do "Mês a mês" do Mercado); tocar ou passar o mouse mostra o detalhe embaixo */
      var n=pts.length,maxv=Math.max.apply(null,vs),minv=Math.min.apply(null,vs),cap=h("p",{class:"vbcap",role:"status"}),barras=[];
      function det(i){var r=pts[i],ant=pts[i-1],dd=ant?val(r)-val(ant):0;
        return dataBR(r.data)+" · "+fmt(val(r))+(ant?" ("+(dd>0?"+":"")+fmt(dd)+" desde "+dataBR(ant.data)+")":"")+(r.titulo&&!/^Pesagem$|^Pesagem e medidas$/.test(r.titulo)?" · "+r.titulo.replace(/^Pesagem\s*\(?|\)$/g,""):"")}
      var selI=pts.length-1;
      function marcar(i){selI=i;barras.forEach(function(b,j){b.classList.toggle("on",j===i)});cap.textContent=det(i)}
      var mostraV=function(i){return n<=14||i===n-1||vs[i]===maxv||vs[i]===minv};
      /* comprimento e cabeça: as colunas começam perto do menor valor, senão ficariam todas iguais */
      var base=m[0]==="peso"?0:Math.max(0,Math.floor(minv*0.9));
      var vb=h("div",{class:"vbars vbpeso"},pts.map(function(r,i){var v=vs[i],p2=r.data.split("-");
        var b=h("button",{type:"button",class:"vb","aria-label":det(i),title:det(i)},
          h("span",{class:"vbv"+(mostraV(i)?"":" opc"),text:fmtN(Math.round(v*10)/10)}),
          h("span",{class:"vbt"},h("span",{class:"vbf",style:"height:"+Math.max(2,(v-base)/((maxv-base)||1)*100).toFixed(1)+"%"})),
          bebe?vbRotulo(p2[2],MES3[+p2[1]-1]):vbRotulo(MES3[+p2[1]-1],p2[0].slice(2)));
        b.onclick=function(){marcar(i)};b.onmouseenter=function(){marcar(i)};barras.push(b);
        racDica.ligar(b,function(){var d=det(i).split(" · ");return [d[0],d.slice(1).join(" · ")]});return b}));
      corpo.appendChild(vb);corpo.appendChild(cap);marcar(n-1);vbFim(vb);
      var edM=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Editar esta medição"});edM.onclick=function(){if(famEditar)famEditar(pts[selI])};corpo.appendChild(h("div",{class:"vfil"},edM));
      corpo.appendChild(h("p",{class:"sub",text:pts.length+" medições, de "+dataBR(pts[0].data)+" a "+dataBR(pts[pts.length-1].data)+". Toque numa coluna para ver os detalhes."+(base?" As colunas começam em "+fmt(base)+".":"")}))}
    meds.forEach(function(m){var b=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:m[1]});b.dataset.k=m[0];b.onclick=function(){famMedida[quem]=m[0];desenhar()};segM.appendChild(b)});
    if(meds.length>1)p.appendChild(segM);
    p.appendChild(seg);p.appendChild(corpo);desenhar();
    return p}

  /* Exames de sangue lado a lado: cada linha um indicador, cada coluna uma data */
  function famComparaSangue(regs){
    var sg=famSangue(regs);if(!sg.length)return null;
    var ordem=[],por={};
    sg.forEach(function(r){r.dados.laudo.forEach(function(it){if(!por[it.k]){por[it.k]={n:it.n,g:it.g,u:it.u,v:{}};ordem.push(it.k)}por[it.k].v[r.id]=it})});
    var p=rkPainel("Exames de sangue: como estava × como está",sg.length===1?"Um exame até agora.":"Valores de "+sg.map(function(r){return dataBR(r.data)}).join(", ")+". Vermelho: fora da referência do laboratório.");
    var tb=h("table",{class:"famtab"}),hd=h("tr",null,h("th",{text:"Indicador"}),sg.map(function(r){return h("th",{text:dataBR(r.data)})}),h("th",{text:"Referência"}),sg.length>1?h("th",{text:"Mudança"}):null);
    tb.appendChild(h("thead",null,hd));var bd=h("tbody");tb.appendChild(bd);var grupo=null;
    ordem.forEach(function(k){var x=por[k];
      if(x.g!==grupo){grupo=x.g;bd.appendChild(h("tr",{class:"famg"},h("td",{colspan:String(sg.length+3),text:grupo||"Outros"})))}
      var ult=null,pri=null;sg.forEach(function(r){var it=x.v[r.id];if(it){if(!pri)pri=it;ult=it}});
      var mud=pri&&ult&&pri!==ult&&pri.v?Math.round((ult.v-pri.v)/Math.abs(pri.v)*100):null;
      bd.appendChild(h("tr",null,h("td",null,h("b",{text:x.n})),
        sg.map(function(r){var it=x.v[r.id];return h("td",{class:it?foraRef(it)||null:null,title:it?refTxt(it):null,text:it?fmtN(it.v)+seta(it):"—"})}),
        h("td",{class:"sub",text:ult?refTxt(ult):""}),
        sg.length>1?h("td",{class:"sub",text:mud==null?"":(mud>0?"+":"")+mud+"%"}):null))});
    p.appendChild(h("div",{class:"famtabw"},tb));return p}

  /* Ultrassons lado a lado: cada linha um órgão */
  function famComparaUS(regs){
    var us=famUS(regs);if(!us.length)return null;
    var ordem=[],por={};
    us.forEach(function(r){r.dados.orgaos.forEach(function(o){if(!por[o.o]){por[o.o]={};ordem.push(o.o)}por[o.o][r.id]=o})});
    var p=rkPainel("Ultrassons: como estava × como está","⚠ marca o que o laudo apontou como alterado.");
    var tb=h("table",{class:"famtab famus"});
    tb.appendChild(h("thead",null,h("tr",null,h("th",{text:"Órgão"}),us.map(function(r){return h("th",{text:dataBR(r.data)})}))));
    var bd=h("tbody");tb.appendChild(bd);
    ordem.forEach(function(k){bd.appendChild(h("tr",null,h("td",null,h("b",{text:k})),us.map(function(r){var o=por[k][r.id];return h("td",{class:o&&o.a?"alto":null,text:o?(o.a?"⚠ ":"")+o.r:"—"})})))});
    p.appendChild(h("div",{class:"famtabw"},tb));return p}

  function famTratamentos(regs){
    var ms=famMeds(regs);if(!ms.length)return null;
    var p=rkPainel("Remédios e tratamentos",famMedTxt(regs)),ativos=famAtivos(regs);
    if(ativos.length){p.appendChild(h("h3",{class:"dayh",text:"Em uso agora"}));p.appendChild(h("ul",{class:"wl fammeds"},ativos.map(medLinha)))}
    var porReg=[],vis={};ms.forEach(function(x){if(!vis[x.r.id]){vis[x.r.id]=1;porReg.push(x.r)}});
    porReg.forEach(function(r){var d=dadosDe(r);
      p.appendChild(h("h3",{class:"dayh",text:dataBR(r.data)+" · "+r.titulo}));
      if(d.vet||d.diagnostico)p.appendChild(h("p",{class:"sub",text:[d.diagnostico?"Diagnóstico: "+d.diagnostico:"",d.vet].filter(Boolean).join(" · ")}));
      p.appendChild(h("ul",{class:"wl fammeds"},ms.filter(function(x){return x.r===r}).map(medLinha)));
      if((d.orientacoes||[]).length)p.appendChild(h("ul",{class:"famori"},d.orientacoes.map(function(o){return h("li",{text:o})})))});
    return p}

  /* itens das notas do Mercado que são dela, no formato de registro (só para os Gastos).
     Se no mesmo dia já houver um registro com custo de fralda/fórmula, vale o registro, para não contar duas vezes;
     e a compra que virou "Lata N aberta" (dados.compra.id) sai daqui, porque o registro da lata já leva o preço dela. */
  function famMercado(quem,regs,estrito){
    var M=FAM[quem].merc;if(!M)return Promise.resolve([]);
    var or=M.termos.map(function(t){return "produto.ilike.*"+t+"*,descricao.ilike.*"+t+"*"}).join(",");
    return SB.from("compras").select("id,data,mercado,descricao,produto,quantidade,unidade,valor_total").or(or).order("data",{ascending:false}).then(sbOk).then(function(l){
      var dias={},usadas={};regs.forEach(function(r){var d=dadosDe(r);if(d.compra&&d.compra.id)usadas[d.compra.id]=1;else if(/^(produto|alimentacao)$/.test(r.tipo)&&typeof d.custo==="number")dias[r.data]=1});
      return l.filter(function(x){return M.re.test(x.produto||"")||M.re.test(x.descricao||"")}).filter(function(x){return !dias[x.data]&&!usadas[x.id]&&+x.valor_total>0}).map(function(x){
        var n=x.produto||x.descricao,q=+x.quantidade;
        return {id:"m-"+x.id,merc:true,tipo:"produto",data:x.data,titulo:n+(q>1&&x.unidade!=="kg"?" ("+fmtN(q)+" un)":""),dados:{custo:Math.round(+x.valor_total*100)/100,clinica:x.mercado}}})
    }).catch(function(e){if(estrito)throw e;return []})}
  function famAbrirLata(quem,regs,r){
    var n=regs.reduce(function(m,x){var k=/^Lata (\d+)\b/i.exec(x.titulo||"");return k?Math.max(m,+k[1]):m},0)+1;
    var num=prompt("Número da lata (a sequência está na "+(n-1)+")",String(n));if(num==null)return;num=parseInt(num,10);if(!(num>0))return;
    var dt=prompt("Data em que a lata foi aberta (dd/mm/aaaa). A compra foi em "+dataBR(r.data)+".",dataBR(hojeISO()));if(dt==null)return;
    var m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(dt.trim());if(!m){alert("Use o formato dd/mm/aaaa.");return}
    var data=(m[3].length===2?"20"+m[3]:m[3])+"-"+("0"+m[2]).slice(-2)+"-"+("0"+m[1]).slice(-2),c=r.dados.custo,merc=r.dados.clinica||"";
    SB.from("registros").insert({quem:quem,tipo:"produto",data:data,titulo:"Lata "+num+" de fórmula NAN aberta",valor:"NAN",
      detalhes:"Comprada em "+dataBR(r.data)+(merc?" no "+merc:""),dados:{custo:c,clinica:merc||undefined,itensCusto:[["Lata de fórmula NAN",c]],compra:{id:r.id.replace(/^m-/,""),data:r.data,mercado:merc}}})
      .then(sbOk).then(function(){renderFamilia(quem)},function(e){alert("Não consegui salvar: "+e.message)})}
  function famGastos(regs,ir,quem){
    var cs=regs.filter(function(r){return typeof dadosDe(r).custo==="number"}).sort(function(a,b){return b.data.localeCompare(a.data)});if(!cs.length)return null;
    var anos={};cs.forEach(function(r){var a=r.data.slice(0,4);anos[a]=(anos[a]||0)+r.dados.custo});
    var p=rkPainel("Gastos","Por ano: "+Object.keys(anos).sort().reverse().map(function(a){return a+": "+brl(anos[a])}).join(" · "));
    /* total geral e quanto foi em cada tipo de gasto */
    var grupos=ehVeic(quem)?[["Revisões e manutenção",/^(revisao|oleo|manutencao|bateria|pneu)$/],["Combustível",/^abastecimento$/],["Seguro",/^seguro$/],["Licenciamento e impostos",/^documento$/]]:[[quem==="eddie"?"Veterinário":"Saúde",/^(consulta|exame|tratamento|pedido|sintoma|vacina|medicacao)$/],["Antipulgas e vermífugo",/^preventivo$/],[quem==="eddie"?"Ração":"Alimentação",/^alimentacao$/],["Fraldas, fórmula e produtos",/^produto$/]];var tot={};
    cs.forEach(function(r){var g=(grupos.filter(function(x){return x[1].test(r.tipo)})[0]||["Outros"])[0];tot[g]=(tot[g]||0)+r.dados.custo});
    var gLista=function(){return p.querySelector("ul.famagora")};   /* total e tipos de gasto: a lista logo abaixo */
    p.appendChild(h("div",{class:"kgasto"},kLigar(h("div",null,h("span",{class:"kl",text:"Total desde "+dataBR(cs[cs.length-1].data)}),h("b",{class:"kv",text:brl(cs.reduce(function(s,r){return s+r.dados.custo},0))})),gLista),
      grupos.map(function(x){return x[0]}).concat(["Outros"]).filter(function(g){return tot[g]}).map(function(g){return kLigar(h("div",null,h("span",{class:"kl",text:g}),h("b",{class:"kv",text:brl(tot[g])})),gLista)})));
    p.appendChild(h("ul",{class:"wl famagora"},cs.map(function(r){var li=h("li",{class:"clic",tabindex:"0",role:"button"},h("span",{class:"grow"},h("b",{text:r.titulo}),h("span",{class:"sub",text:dataBR(r.data)+(r.dados.clinica?" · "+r.dados.clinica:"")+(r.merc?" · nota do Mercado":"")})),h("span",{class:"end",text:brl(r.dados.custo)}));
      function abre(){if(r.merc&&window.RACmercado)window.RACmercado.verProduto(r.titulo.replace(/ \(\S+ un\)$/,""));else ir({r:r,custo:true})}
      if(r.merc)li.title="Compra do Mercado: toque para ver o histórico de preço";
      /* lata de NAN que veio da nota: vira "Lata N de fórmula NAN aberta", com a data em que foi aberta (não a da compra) */
      if(r.merc&&quem==="olivia"&&/(^|[^a-zà-ú])nan([^a-zà-ú]|$)/i.test(r.titulo)){var ab=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Abrir como lata"});
        ab.onclick=function(e){e.stopPropagation();famAbrirLata(quem,regs,r)};li.appendChild(ab)}
      li.onclick=abre;li.onkeydown=function(e){if(e.key==="Enter")abre()};return li})));
    return p}

  /* O que o registro traz além do texto: profissional, diagnóstico, resumo, remédios, valores do exame, órgãos e custo */
  function fmtKm(v){return Math.round(v).toLocaleString("pt-BR")+" km"}
  function famDetalhe(card,r,regs){
    var d=dadosDe(r);
    if(typeof d.km==="number"||typeof d.proxKm==="number"||d.vigenciaFim||d.garantiaAte)card.appendChild(h("p",{class:"sub"},[
      typeof d.km==="number"?"Quilometragem: "+fmtKm(d.km):"",typeof d.proxKm==="number"?"Próxima com "+fmtKm(d.proxKm):"",
      d.vigenciaFim?"Vigência até "+dataBR(d.vigenciaFim):"",d.garantiaAte?"Garantia até "+dataBR(d.garantiaAte):""].filter(Boolean).join(" · ")));
    var man=r.quem==="docs"&&r.tipo==="garantia"?NUCLEO.garManualUrl(r.titulo):null;
    if(man)card.appendChild(h("p",{class:"sub"},h("a",{class:"rac-btn rac-btn--ter",href:man,target:"_blank",rel:"noopener",text:"Achar o manual"})," Baixou o PDF? Anexe em Editar."));
    if(typeof d.litros==="number")card.appendChild(h("p",{class:"sub",text:fmtLitros(d.litros)+" litros"+(d.precoLitro?" a "+brl(d.precoLitro)+"/l":"")+(d.combustivel?" · "+d.combustivel:"")+(r.tipo==="abastecimento"?" · "+(d.tanque==="cheio"?"tanque cheio":d.tanque==="parcial"?"parcial":"tanque não informado"):"")+(d.pagamento?" · "+d.pagamento:"")}));
    if(r.tipo==="abastecimento"&&(d.origem||d.atualizadoEm))card.appendChild(h("p",{class:"sub",text:[d.origem==="ia"?"Lido pela IA e conferido":d.origem==="claude"?"Lido pelo Claude e conferido":d.origem==="manual"?"Lançado à mão":"",d.atualizadoEm?"editado em "+dataBR(d.atualizadoEm.slice(0,10)):""].filter(Boolean).join(" · ")}));
    (d.alertas||[]).forEach(function(a){card.appendChild(h("p",{class:"qrwarn",text:"⚠ "+a}))});
    var quem=[d.clinica,r.tipo==="medicacao"?"":d.vet].filter(Boolean).join(" · ");if(quem)card.appendChild(h("p",{class:"sub",text:quem}));
    if(r.tipo==="medicacao"&&d.vet)card.appendChild(h("p",null,h("b",{text:"Orientação: "}),d.vet));
    if(r.tipo==="medicacao"&&d.via)card.appendChild(h("p",null,h("b",{text:"Via: "}),d.via));
    if(d.motivo)card.appendChild(h("p",null,h("b",{text:"Motivo: "}),d.motivo));
    if(d.diagnostico)card.appendChild(h("p",null,h("b",{text:"Diagnóstico: "}),d.diagnostico));
    if(d.resumo)card.appendChild(h("p",{class:"famres",text:d.resumo}));
    if((d.meds||[]).length)card.appendChild(h("ul",{class:"wl fammeds"},famMeds([r]).map(medLinha)));
    if((d.orientacoes||[]).length)card.appendChild(h("ul",{class:"famori"},d.orientacoes.map(function(o){return h("li",{text:o})})));
    if((d.laudo||[]).length){
      var ant=famSangue(regs).filter(function(x){return x.data<r.data}).pop(),antes={};if(ant)ant.dados.laudo.forEach(function(it){antes[it.k]=it});
      var fora=d.laudo.filter(foraRef).length,tb=h("table",{class:"famtab"});
      tb.appendChild(h("thead",null,h("tr",null,h("th",{text:"Indicador"}),h("th",{text:"Resultado"}),h("th",{text:"Referência"}),ant?h("th",{text:"Em "+dataBR(ant.data)}):null)));
      tb.appendChild(h("tbody",null,d.laudo.map(function(it){var a=antes[it.k];
        return h("tr",null,h("td",{text:it.n}),h("td",{class:foraRef(it)||null,text:fmtN(it.v)+(it.u?" "+it.u:"")+seta(it)}),h("td",{class:"sub",text:refTxt(it)}),ant?h("td",{class:a?foraRef(a)||"sub":"sub",text:a?fmtN(a.v)+seta(a):"—"}):null)})));
      card.appendChild(h("details",{class:"famvals"},h("summary",{text:"Ver os "+d.laudo.length+" valores"+(fora?" ("+fora+" fora da referência)":"")}),h("div",{class:"famtabw"},tb)))}
    if((d.orgaos||[]).length)card.appendChild(h("details",{class:"famvals"},h("summary",{text:d.categoria==="ultrassom"||!d.categoria?"Ver o laudo por órgão":"Ver o laudo"}),
      h("ul",{class:"famori"},d.orgaos.map(function(o){return h("li",{class:o.a?"alto":null},h("b",{text:(o.a?"⚠ ":"")+o.o+": "}),o.r)}))));
    if((d.dias||[]).length){
      var COLD=[["coco","Cocôs"],["xixi","Xixis"],["fraldas","Fraldas"],["mamadas","Mamadas"],["peito","Só peito"],["formula","Só fórmula"],["mistas","Mistas"],["peitoMin","Peito (min)"],["formulaMl","Fórmula (ml)"],["maternoMl","Leite materno (ml)"],["ordenhaMl","Ordenha (ml)"],["remedios","Remédios"]]
        .filter(function(c){return d.dias.some(function(x){return x[c[0]]!=null})});
      var tbd=h("table",{class:"famtab famdiario"},h("thead",null,h("tr",null,h("th",{text:"Dia"}),COLD.map(function(c){return h("th",{text:c[1]})}))),
        h("tbody",null,d.dias.map(function(x){var p=x.data.split("-");return h("tr",null,h("td",null,h("b",{text:p[2]+"/"+p[1]}),x.obs?h("span",{class:"sub",text:" ("+x.obs+")"}):null),
          COLD.map(function(c){var v=x[c[0]];return h("td",{class:c[0]==="remedios"?"sub":null,text:v==null?"—":String(v)})}))})));
      card.appendChild(h("details",{class:"famvals",open:""},h("summary",{text:"Ver os "+d.dias.length+" dias"}),h("div",{class:"famtabw"},tbd)))}
    if(typeof d.custo==="number")card.appendChild(h("details",{class:"famvals"},h("summary",{text:"Custo: "+brl(d.custo)}),
      h("ul",{class:"famori"},(d.itensCusto||[]).map(function(x){return h("li",{text:x[0]+": "+brl(x[1])})}))))}

  /* Importar histórico: um .json (montado a partir dos laudos) junto com os PDFs e fotos citados nele.
     O que já existe (mesmo tipo, data e título) é pulado, então dá para importar de novo sem duplicar. */
  function famImportar(quem,regs,pronto,fechar){
    var p=rkPainel("Importar histórico","Escolha de uma vez o arquivo .json do histórico e os PDFs e fotos que ele cita (estão na mesma pasta).");
    var inp=h("input",{type:"file",multiple:"",accept:".json,application/json,image/*,video/*,application/pdf"}),st=h("p",{class:"sub",role:"status"});
    var ok=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Importar"}),canc=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Fechar"});canc.onclick=fechar;
    ok.onclick=function(){
      var fs=Array.prototype.slice.call(inp.files||[]),js=fs.filter(function(f){return /\.json$/i.test(f.name)})[0];
      if(!js){st.textContent="Inclua o arquivo .json do histórico.";return}
      var porNome={};fs.forEach(function(f){porNome[norm(f.name.normalize("NFC"))]=f});
      ok.disabled=true;st.textContent="Lendo o histórico…";
      /* compara com o que está na conta agora (não com a tela, que pode estar desatualizada) */
      Promise.all([js.text(),dadosPaginar(function(f){return SB.from("registros").select("*").eq("quem",quem).order("id").range(f,f+999)})]).then(function(rr){
        var t=rr[0];regs=rr[1];
        var j=JSON.parse(t),lista=(j.registros||[]).filter(function(r){return r.tipo&&r.data&&r.titulo});
        if(j.quem&&j.quem!==quem)throw new Error("esse histórico é de "+j.quem);
        var existe={};regs.forEach(function(r){existe[r.tipo+"|"+r.data+"|"+norm(r.titulo)]=1});
        /* "juntar": completa um registro que já existe (mesmo tipo e data) com arquivos, remédios e texto que faltam */
        function alvoDe(r){var l=regs.filter(function(x){return x.tipo===r.tipo&&x.data===r.data});return l.filter(function(x){return norm(x.titulo)===norm(r.titulo)})[0]||l[0]||null}
        function pegarArquivos(r,ja){var tem={};(ja||[]).forEach(function(a){tem[norm(String(a.nome).normalize("NFC"))]=1});
          return (r.arquivos||[]).filter(function(n){return !tem[norm(String(n).normalize("NFC"))]}).map(function(n){var f=porNome[norm(String(n).normalize("NFC"))];
            /* um registro, um arquivo citado e um só arquivo escolhido: vale mesmo com outro nome (ex.: moto.jpeg em vez de Foto da moto.jpg) */
            if(!f&&lista.length===1&&(r.arquivos||[]).length===1&&outros.length===1)f=outros[0];
            if(!f)faltam.push(n);return f}).filter(Boolean)}
        var faltam=[],feitos=0,criados=0,juntados=0,iguais=0,outros=fs.filter(function(f){return f!==js});
        var fila=lista.filter(function(r){return r.juntar||!existe[r.tipo+"|"+r.data+"|"+norm(r.titulo)]});
        iguais=lista.length-fila.length;
        if(!fila.length){st.textContent="Tudo desse histórico já está aqui.";ok.disabled=false;return}
        return fila.reduce(function(pr,r){return pr.then(function(){
          feitos++;st.textContent="Salvando "+feitos+" de "+fila.length+": "+r.titulo+"…";
          var alvo=r.juntar?alvoDe(r):null;
          if(alvo){
            var upd={},nd=r.dados?juntarDados(alvo.dados,r.dados):null,arqs=pegarArquivos(r,alvo.arquivos);
            if(nd)upd.dados=nd;
            if(r.detalhes&&(alvo.detalhes||"").indexOf(r.detalhes)<0)upd.detalhes=(alvo.detalhes?alvo.detalhes+"\n\n":"")+r.detalhes;
            if(!Object.keys(upd).length&&!arqs.length){iguais++;return}
            juntados++;
            return (arqs.length?enviarArquivos(quem,alvo.id,arqs,function(x){st.textContent=r.titulo+": "+x.toLowerCase()}):Promise.resolve([])).then(function(up){
              if(up.length)upd.arquivos=(alvo.arquivos||[]).concat(up);
              return SB.from("registros").update(upd).eq("id",alvo.id).then(sbOk)})}
          criados++;
          var dados={quem:quem,tipo:r.tipo,data:r.data,titulo:r.titulo,valor:r.valor||null,proxima:r.proxima||null,detalhes:r.detalhes||null};
          if(r.dados)dados.dados=r.dados;
          return SB.from("registros").insert(dados).select("id,arquivos").single().then(sbOk).then(function(row){
            var arqs=pegarArquivos(r,[]);
            if(!arqs.length)return;
            return enviarArquivos(quem,row.id,arqs,function(x){st.textContent=r.titulo+": "+x.toLowerCase()}).then(function(up){return SB.from("registros").update({arquivos:up}).eq("id",row.id).then(sbOk)})})})},Promise.resolve())
          .then(function(){st.textContent="✓ "+criados+(criados===1?" registro novo":" registros novos")+(juntados?", "+juntados+" completados":"")+(iguais?" ("+iguais+" já estavam aqui)":"")+"."+(faltam.length?" Faltaram estes arquivos: "+faltam.join(", ")+". Importe de novo escolhendo-os junto com o .json, ou anexe pelo Editar.":"");
            setTimeout(pronto,faltam.length?6000:1500)})
      }).catch(function(e){ok.disabled=false;logErro("importação",e,{quem:quem});
        st.textContent=/dados/.test(e.message)&&/column|schema/i.test(e.message)?"Falta rodar o supabase/005_registros_dados.sql no Supabase (uma vez) para guardar os valores dos exames.":"Não consegui importar: "+e.message})};
    p.appendChild(h("div",{class:"wform"},inp,h("div",{class:"vfil"},ok,canc),st));return p}

  /* Miniatura da 1ª página do PDF (pdf.js, carregado só quando aparece um PDF na tela); tocar abre o arquivo */
  var PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",PDFW="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",pdfLib=null;
  function pdfjs(){
    if(!pdfLib)pdfLib=new Promise(function(res,rej){var sc=document.createElement("script");sc.src=PDFJS;
      sc.onload=function(){window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;res(window.pdfjsLib)};sc.onerror=function(){pdfLib=null;rej(new Error("pdf.js"))};document.head.appendChild(sc)});
    return pdfLib}
  var pdfObs="IntersectionObserver" in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){pdfObs.unobserve(e.target);e.target._desenhar()}})},{rootMargin:"300px"}):null;
  function pdfMini(url,nome){
    var cv=h("canvas",{"aria-hidden":"true"}),a=h("a",{class:"fampdf",href:url,target:"_blank",rel:"noopener",title:"Abrir "+nome},h("span",{class:"fampg"},cv,h("span",{class:"fampdfx",text:"PDF"})),h("span",{class:"fampn",text:nome.replace(/\.pdf$/i,"")}));
    a._desenhar=function(){
      pdfjs().then(function(lib){return lib.getDocument({url:url}).promise}).then(function(doc){return doc.getPage(1)}).then(function(pg){
        var k=(160*(window.devicePixelRatio||1))/pg.getViewport({scale:1}).width,vp=pg.getViewport({scale:k});
        cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);
        return pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise}).then(function(){a.classList.add("pronto")}).catch(function(){a.classList.add("falhou")})};
    if(pdfObs)pdfObs.observe(a);else setTimeout(a._desenhar,0);
    return a}


  /* ===== Veículos (a lista de FAM: hoje Civic e Moto). Mesmo motor de registros do Eddie e da Olivia, com resumo próprio ===== */
  var veicAtual=null,veicAbastecer=false;
  function renderVeiculos(qual){
    var lista=Object.keys(FAM).filter(ehVeic);
    /* atalho "⛽ Abastecimento" do botão +: abre o último veículo usado com o formulário aberto; o endereço volta a ser o do veículo (o atalho funciona de novo) */
    if(qual==="abastecer"){veicAbastecer=true;qual=null}
    try{veicAtual=lista.indexOf(qual)>=0?qual:(veicAtual||localStorage.getItem("rac-veic")||lista[0])}catch(e){veicAtual=lista[0]}
    if(lista.indexOf(veicAtual)<0)veicAtual=lista[0];
    var seg=$("#veicseg");seg.innerHTML="";
    lista.forEach(function(k){var b=h("button",{type:"button","aria-pressed":String(k===veicAtual),text:FAM[k].n});b.onclick=function(){try{localStorage.setItem("rac-veic",k)}catch(e){}renderVeiculos(k)};seg.appendChild(b)});
    if(veicAbastecer)try{history.replaceState(null,"","#veiculos/"+veicAtual)}catch(e){}
    renderFamilia(veicAtual)}
  /* maior quilometragem anotada (e quando) */
  function veicKm(regs){var m=null;regs.forEach(function(r){var k=dadosDe(r).km;if(typeof k==="number"&&(!m||k>m.km))m={km:k,data:r.data}});return m}
  /* ritmo de uso: km por dia entre a primeira e a última quilometragem do último ano (precisa de 20 dias) */
  function veicRitmo(regs){
    var pts=regs.map(function(r){return {data:r.data,km:dadosDe(r).km}}).filter(function(x){return typeof x.km==="number"&&x.data>=maisDias(hojeISO(),-365)}).sort(function(a,b){return a.data.localeCompare(b.data)});
    if(pts.length<2)return null;var a=pts[0],b=pts[pts.length-1],dias=(new Date(b.data)-new Date(a.data))/864e5;
    return dias>=20&&b.km>a.km?{kmDia:(b.km-a.km)/dias,de:a,ate:b}:null}
  /* custo por km (tudo que tem custo) e só do combustível, no período do ritmo; o consumo é o de tanque cheio a tanque cheio (NUCLEO.abConsumo) */
  function veicCustos(regs,rit){
    if(!rit||rit.ate.km-rit.de.km<300)return null;var rod=rit.ate.km-rit.de.km,tot=0,comb=0;
    regs.forEach(function(r){var c=dadosDe(r).custo;if(typeof c!=="number"||r.data<=rit.de.data||r.data>rit.ate.data)return;tot+=c;if(r.tipo==="abastecimento")comb+=c});
    return {rod:rod,tot:tot,comb:comb,porKm:tot/rod,combKm:comb/rod,consumo:NUCLEO.abConsumo(regs).kml}}
  function veicAgora(quem,regs,ir){
    var p=rkPainel("Como "+(quem==="moto"?"a ":"o ")+FAM[quem].n+" está","Toque numa linha para ver o registro completo."),ul=h("ul",{class:"wl famagora"}),hoje=hojeISO(),km=veicKm(regs);
    function item(rot,val,sub,cls,r){var li=h("li",{class:(cls||"")+(r?" clic":""),tabindex:r?"0":null,role:r?"button":null},h("span",{class:"grow"},h("b",{text:rot}),sub?h("span",{class:"sub",text:sub}):null),val?h("span",{class:"end",text:val}):null);
      if(r){li.onclick=function(){ir({r:r})};li.onkeydown=function(e){if(e.key==="Enter")ir({r:r})}}ul.appendChild(li)}
    var rit=veicRitmo(regs);
    if(km)item("Quilometragem",fmtKm(km.km),"última anotada, em "+dataBR(km.data)+(rit?" · você roda uns "+fmtKm(Math.round(rit.kmDia*30))+" por mês":""));
    /* próxima revisão / troca de óleo: o registro mais recente de cada tipo que diz quando é a próxima */
    ["oleo","revisao"].forEach(function(t){
      var r=regs.filter(function(x){var d=dadosDe(x);return x.tipo===t&&(x.proxima||typeof d.proxKm==="number")}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];if(!r)return;
      /* uma revisão depois da última troca de óleo também troca o óleo */
      var depois=t==="oleo"&&regs.filter(function(x){return x.tipo==="revisao"&&x.data>r.data}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];
      if(depois){item("Troca de óleo","em dia","feita na revisão de "+dataBR(depois.data)+"; anote a próxima quando a oficina informar","bom",depois);return}
      /* um registro mais novo do mesmo tipo, sem próxima anotada, substitui o antigo */
      var novo=regs.filter(function(x){return x.tipo===t&&x.data>r.data}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];
      if(novo){item(t==="oleo"?"Troca de óleo":"Revisão","em dia","feita em "+dataBR(novo.data)+"; anote a próxima quando a oficina informar","bom",novo);return}
      var d=dadosDe(r),falta=km&&typeof d.proxKm==="number"?d.proxKm-km.km:null,venc=(famProx(r)&&r.proxima<hoje)||(falta!=null&&falta<=0);
      /* no seu ritmo, quando chega no km da próxima (e se isso vem antes da data marcada) */
      var prev=!venc&&falta!=null&&rit?maisDias(km.data,Math.ceil(falta/rit.kmDia)):null;if(prev&&r.proxima&&r.proxima<prev)prev=null;
      item(t==="oleo"?"Próxima troca de óleo":"Próxima revisão",venc?"atrasada":(falta!=null?"faltam "+fmtKm(falta):dataBR(r.proxima)),
        [typeof d.proxKm==="number"?"com "+fmtKm(d.proxKm):"",r.proxima?"ou até "+dataBR(r.proxima):"",prev?"no seu ritmo, por volta de "+dataBR(prev):"","última em "+dataBR(r.data)].filter(Boolean).join(" · "),venc?"alerta":(falta!=null&&falta<1500)||(prev&&prev<maisDias(hoje,30))?"alerta":null,r)});
    var cu=veicCustos(regs,rit);
    if(cu)item("Custo por km",brl(cu.porKm)+"/km",[brl(cu.tot)+" em "+fmtKm(cu.rod)+" desde "+dataBR(rit.de.data),cu.comb?"combustível "+brl(cu.combKm)+"/km":"",cu.consumo?"consumo médio "+fmtN(Math.round(cu.consumo*10)/10)+" km/l":""].filter(Boolean).join(" · "));
    var seg=regs.filter(function(x){return x.tipo==="seguro"&&dadosDe(x).vigenciaFim}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];
    if(seg){var vf=seg.dados.vigenciaFim;item("Seguro: "+(seg.valor||seg.titulo),vf<hoje?"vencido":"até "+dataBR(vf),vf<hoje?"venceu em "+dataBR(vf):"vigente",vf<hoje||vf<maisDias(hoje,30)?"alerta":"bom",seg)}
    var bat=regs.filter(function(x){return x.tipo==="bateria"}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];
    if(bat){var ga=dadosDe(bat).garantiaAte;item(bat.titulo,ga?(ga<hoje?"fora da garantia":"garantia até "+dataBR(ga)):"","trocada em "+dataBR(bat.data),null,bat)}
    var doc=regs.filter(function(x){return x.tipo==="documento"}).sort(function(a,b){return b.data.localeCompare(a.data)})[0];
    if(doc)item(doc.titulo,"pago","em "+dataBR(doc.data),null,doc);
    /* avisos das oficinas que ainda não foram resolvidos (o registro mais recente com aviso) */
    regs.filter(function(x){return (dadosDe(x).alertas||[]).length}).sort(function(a,b){return b.data.localeCompare(a.data)}).slice(0,2)
      .forEach(function(r){r.dados.alertas.forEach(function(a){item("Aviso da oficina ("+dataBR(r.data)+")","",a,"alerta",r)})});
    if(!ul.children.length)return null;
    p.appendChild(ul);return p}
  /* só lê (não mexe na tela): os registros, os links das fotos e os gastos do Mercado. estrito: o que falhar derruba a leitura toda
     (o botão de atualizar não troca o que está na tela por uma leitura com buraco) */
  function famLer(quem,estrito){
    return dadosPaginar(function(f){return SB.from("registros").select("*").eq("quem",quem).order("data",{ascending:false}).order("criado_em",{ascending:false}).order("id").range(f,f+999)}).then(function(regs){
      var paths=[];regs.forEach(function(r){(r.arquivos||[]).forEach(function(a){paths.push(a.path)})});
      var urls={};
      return Promise.all([paths.length?SB.storage.from("familia").createSignedUrls(paths,3600).then(function(r){if(estrito&&r.error)throw new Error(r.error.message);(r.data||[]).forEach(function(x){if(x.signedUrl)urls[x.path]=x.signedUrl})}):null,famMercado(quem,regs,estrito)])
        .then(function(r){return {regs:regs,urls:urls,merc:r[1]}})})}
  /* botão de atualizar da Olivia: registros, fotos, gastos do Mercado e (se já estavam na memória) os eventos do bebê, tudo de novo;
     troca só com todas as leituras. A vista, o filtro e o cartão aberto ficam (famVista, famFiltro, famAlvo) */
  var famPronto={};
  atuModulo("olivia",{
    buscar:function(){var comBebe=typeof bebeLer==="function"&&BEBE.evs&&BEBE.quem==="olivia";
      return Promise.all([atuLer(function(){return famLer("olivia",true)}),comBebe?atuLer(function(){return bebeLer("olivia")}):null])
        .then(function(r){var o={registros:r[0]};if(r[1])o.bebe=r[1];return o})},
    antes:function(){return typeof BEBE!=="undefined"&&BEBE.evs&&BEBE.quem==="olivia"?{bebe:{ok:true}}:{}},
    trocar:function(n){famPronto.olivia=n.registros.v;if(n.bebe){BEBE.evs=n.bebe.v;BEBE.quem="olivia"}}});
  /* pronto: o que o botão de atualizar já leu; desenha direto, sem "Carregando" e sem ler de novo */
  function renderFamilia(quem,pronto){
    var root=$("#"+(FAM[quem].root||quem+"-view")),F=FAM[quem],merc=[];
    /* iPhone: o campo com foco sai do DOM no redesenho; tirar o foco antes deixa o teclado e o seletor fecharem normalmente (ver o ajuste da janela em js/app.js) */
    try{var af=document.activeElement;if(af&&af.blur&&af!==document.body)af.blur()}catch(e){}
    if(!pronto&&ATU.rodando&&famPronto[quem])pronto=famPronto[quem];delete famPronto[quem];
    if(!pronto){root.innerHTML="";root.appendChild(h("div",{class:"rac-card rac-card--legado"},loading()))}
    (pronto?Promise.resolve(pronto):famLer(quem)).then(function(x){merc=x.merc;desenhar(x.regs,x.urls)
    }).catch(function(e){logErro("família ("+quem+")",e);root.innerHTML="";root.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:/registros|relation|schema cache/i.test(e.message)?"Falta rodar o supabase/004_familia.sql no Supabase para ligar esta área.":"Não consegui carregar ("+e.message+")."})))});

    function desenhar(regs,urls){
      root.innerHTML="";
      var fotoBg=regs.filter(function(r){return dadosDe(r).perfil}).map(function(r){return (r.arquivos||[]).filter(function(a){return urls[a.path]&&/^image\//.test(a.tipo)})[0]}).filter(Boolean)[0];
      /* só troca o fundo se a pessoa ainda estiver nesta página quando os links chegarem */
      var topoH=(location.hash||"").replace("#","").split("/")[0];
      if(topoH===quem||(ehVeic(quem)&&topoH==="veiculos"))fundoPagina(fotoBg?urls[fotoBg.path]:null,F.n,ehVeic(quem));
      var nasc=regs.filter(function(r){return r.tipo==="nascimento"})[0],ultPeso=regs.filter(function(r){return r.tipo==="peso"&&r.valor})[0];
      var foto=regs.filter(function(r){return dadosDe(r).perfil&&(r.arquivos||[]).some(function(a){return urls[a.path]&&/^image\//.test(a.tipo)})})[0];
      /* um só botão cheio por cartão (RAC Tech, 05/12/2026): no veículo a ação principal é o abastecimento; "Adicionar registro" fica secundário */
      var add=h("button",{type:"button",class:ehVeic(quem)?"rac-btn rac-btn--sec":"rac-btn rac-btn--pri",text:"+ Adicionar registro"}),imp=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Importar histórico"}),abf=ehVeic(quem)?h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"⛽ Abastecer"}):null,akm=ehVeic(quem)?h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Atualizar km"}):null;
      var cons=!ehVeic(quem)&&!F.docs&&regs.length?h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Preparar consulta"}):null;
      var topo=h("div",{class:"rac-card rac-card--legado famhead"},foto?h("img",{class:"famav",src:urls[foto.arquivos.filter(function(a){return /^image\//.test(a.tipo)})[0].path],alt:F.n}):null,
        h("div",{class:"grow"},ehVeic(quem)?h("h2",{text:F.n}):null,
        h("p",{class:"sub",text:F.docs?"Documentos, garantias, notas fiscais e contratos da casa. O que tem validade entra na Agenda.":ehVeic(quem)?[(regs.filter(function(r){return dadosDe(r).ficha})[0]||{dados:{ficha:F.desc}}).dados.ficha,(function(){var k=veicKm(regs);return k?fmtKm(k.km)+" em "+dataBR(k.data):""})()].filter(Boolean).join(" · "):[nasc?idadeTxt(nasc.data)+" (nasceu em "+dataBR(nasc.data)+")":"Adicione um registro “Nascimento” para mostrar a idade",ultPeso?"último peso "+pesoTxt(ultPeso)+" em "+dataBR(ultPeso.data):""].filter(Boolean).join(" · ")})),
        h("div",{class:"vfil famacoes"},abf,add,akm,imp,cons));
      root.appendChild(topo);
      var formBox=h("div");root.appendChild(formBox);
      /* Lote 7 da auditoria: garantias encontradas nas notas da Central Fiscal (js/garantias.js, sob demanda; dono e casa) */
      if(F.docs){var garBox=h("div",{class:"gar-box"});root.appendChild(garBox);precisa(["garantias"]).then(function(){garCartao(garBox,regs,function(){renderFamilia(quem)})},function(e){logErro("garantias",e)})}
      add.onclick=function(){abrirForm(null)};
      if(cons)cons.onclick=function(){precisa(["consulta"]).then(function(){consFamilia(formBox,quem,F.n,regs);formBox.scrollIntoView({behavior:"smooth",block:"start"})},function(e){logErro("consulta",e)})};
      if(akm)akm.onclick=function(){formBox.innerHTML="";formBox.appendChild(veicKmForm(quem,regs,function(){renderFamilia(quem)},function(){formBox.innerHTML=""}));formBox.scrollIntoView({behavior:"smooth",block:"start"})};
      if(abf)abf.onclick=function(){abrirAb(null)};
      /* RAC Mobile · Lote 4: abastecimento começado e não salvo (o iPhone pode ter recarregado o app com a câmera aberta) reabre com o que foi preenchido */
      if(abf&&(veicAbastecer||typeof RACrascunho!=="undefined"&&RACrascunho.existe("abast:novo:"+quem))){veicAbastecer=false;setTimeout(function(){if(formBox.isConnected&&!formBox.firstChild)abrirAb(null)},0)}
      /* abastecimento novo ou editado: depois de salvar, abre o veículo em que ficou */
      function abrirAb(reg,fotosIni){formBox.innerHTML="";formBox.appendChild(abForm(quem,regs,reg,function(q){try{localStorage.setItem("rac-veic",q)}catch(e){}if(q===quem)renderFamilia(quem);else if(location.hash!=="#veiculos/"+q)location.hash="#veiculos/"+q;else renderVeiculos(q)},function(){formBox.innerHTML=""},fotosIni));formBox.scrollIntoView({behavior:"smooth",block:"start"})}
      imp.onclick=function(){formBox.innerHTML="";formBox.appendChild(famImportar(quem,regs,function(){renderFamilia(quem)},function(){formBox.innerHTML=""}));formBox.scrollIntoView({behavior:"smooth",block:"start"})};
      function abrirForm(reg,tipoIni){formBox.innerHTML="";formBox.appendChild(famForm(quem,reg,function(){renderFamilia(quem)},function(){formBox.innerHTML=""},tipoIni));formBox.scrollIntoView({behavior:"smooth",block:"start"})}
      famEditar=abrirForm;
      /* Central de Ações do + (docs/captura-acoes.md): o veículo, a Olivia ou o Eddie desta tela é o destino das ações; um pedido do + abre o formulário certo, uma vez */
      var rotaCap=ehVeic(quem)?"veiculos":F.docs?"documentos":quem,ped=(typeof capTomar==="function"?capTomar(rotaCap):null);
      if(typeof capContexto==="function")capContexto(F.docs?null:ehVeic(quem)?"veiculo":"pessoa",quem,F.n,rotaCap);
      /* a Caixa de entrada mandou a foto do cupom, da bomba ou do painel (js/caixa.js): abre o abastecimento com ela */
      var pedArq=abf&&typeof capTomar==="function"?capTomar("veiculos:arquivos",true):null;if(pedArq&&pedArq.dados)setTimeout(function(){if(formBox.isConnected)abrirAb(null,pedArq.dados.arquivos)},0);
      if(!ped&&typeof RACrascunho!=="undefined"&&RACrascunho.existe("fam:novo:"+quem))setTimeout(function(){if(formBox.isConnected&&!formBox.firstChild)abrirForm(null)},0);
      if(ped)setTimeout(function(){if(!formBox.isConnected)return;if(ped==="abastecer"&&abf)abrirAb(null);else if(ped==="km"&&akm)akm.onclick();else if(ped==="novo")abrirForm(null);else if(/^tipo=[a-z]+$/.test(ped))abrirForm(null,ped.slice(5))},0);
      if(!regs.length&&ehVeic(quem)){root.appendChild(veicTopo(quem,regs));return}
      if(!regs.length){root.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:F.docs?"Nada guardado ainda. Toque em “Adicionar registro” para guardar o primeiro documento, garantia ou nota fiscal (com foto ou PDF e a validade).":"Nada registrado ainda. Toque em “Adicionar registro” para lançar o primeiro exame, vacina ou foto, ou em “Importar histórico”."})));return}
      /* quatro jeitos de ver: resumo, exames, remédios e a linha do tempo completa */
      var temSaude=ehVeic(quem)||F.bebe||regs.some(function(r){var d=dadosDe(r);return d.laudo||d.orgaos||d.meds});
      var vistas=ehVeic(quem)?[["resumo","Resumo"],["linha","Linha do tempo"]]:F.bebe?[["resumo","Início"],["rotina","Rotina"],["caderneta","Caderneta"],["crescimento","Crescimento e vacinas"],["meses","Mês a mês"],["exames","Exames"],["remedios","Remédios"],["linha","Linha do tempo"]]:[["resumo","Resumo"],["exames","Exames"],["remedios","Remédios"],["linha","Linha do tempo"]];
      if(!temSaude)famVista[quem]="linha";
      var vista=famVista[quem],seg=h("div",{class:"seg famseg famvista",role:"group","aria-label":"Ver"});
      if(temSaude){vistas.forEach(function(v){var b=h("button",{type:"button","aria-pressed":vista===v[0]?"true":"false",text:v[1]});b.onclick=function(){famVista[quem]=v[0];desenhar(regs,urls)};seg.appendChild(b)});root.appendChild(seg)}
      function cards(lista,box){
        var ano=null;
        lista.forEach(function(r){
          var a=r.data.slice(0,4);if(a!==ano){ano=a;box.appendChild(h("h2",{class:"sec",text:a}))}
          var ti=tipoInfo(r.tipo),ciclo=famCiclo(r),card=h("article",{class:"rac-card rac-card--legado famcard","data-reg":r.id});
          var pills=[h("span",{class:"vp",text:ti[1]}),h("span",{class:"when",text:dataBR(r.data)+(NUCLEO.famHora(r)?" às "+NUCLEO.famHora(r):"")})];
          if(r.proxima)pills.push(h("span",{class:"sub",text:"próxima: "+dataBR(r.proxima)+(famProx(r)?"":(dadosDe(r).pend.p.estado==="nao"?" (não vai ser feito)":" (✓ feito)"))}));
          if(ciclo.estado==="resolvido")pills.push(h("span",{class:"vp",text:"✓ Resolvido"}));
          else if(ciclo.estado==="arquivado")pills.push(h("span",{class:"vp",text:"Arquivado"}));
          card.appendChild(h("div",{class:"rac-reg-cab"},window.RACcat?RACcat.deMeta({quem:r.quem||quem,tipo:r.tipo}):null,h("div",{class:"rac-reg-corpo"},
            h("div",{class:"vpills"},pills),
            h("h3",{text:r.titulo}))));
          if(ciclo.estado==="resolvido"&&ciclo.nota)card.appendChild(h("p",{class:"famdet",text:"Finalizado: "+ciclo.nota}));
          if(r.valor)card.appendChild(h("p",null,h("b",{text:(ti[3]||"Valor")+": "}),r.valor+(r.tipo==="peso"&&/^[\d.,]+$/.test(r.valor)?" kg":"")));
          if(r.tipo==="peso"&&r.dados){[["altura","Comprimento"],["cabeca","Perímetro cefálico"]].forEach(function(x){if(typeof r.dados[x[0]]==="number")card.appendChild(h("p",null,h("b",{text:x[1]+": "}),fmtN(r.dados[x[0]])+" cm"))})}
          if(r.detalhes)card.appendChild(h("p",{class:"famdet",text:r.detalhes}));
          famDetalhe(card,r,regs);
          var arqs=r.arquivos||[];
          if(arqs.length){var g=h("div",{class:"famarq"});
            arqs.forEach(function(x){var u=urls[x.path];if(!u){g.appendChild(h("span",{class:"sub",text:x.nome}));return}
              if(/^image\//.test(x.tipo))g.appendChild(h("a",{href:u,target:"_blank",rel:"noopener",title:x.nome},h("img",{src:u,alt:x.nome,loading:"lazy"})));
              else if(/^video\//.test(x.tipo))g.appendChild(h("video",{src:u,controls:"",preload:"metadata",playsinline:""}));
              else if(/pdf/i.test(x.tipo)||/\.pdf$/i.test(x.nome))g.appendChild(pdfMini(u,x.nome));
              else g.appendChild(ext(u,"📄 Abrir "+x.nome,"rac-btn rac-btn--sec"))});
            card.appendChild(g)}
          var ed=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Editar"});ed.onclick=function(){if(r.tipo==="abastecimento")abrirAb(r);else abrirForm(r)};
          var del=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Apagar"}),armado=false;
          del.onclick=function(){
            if(!armado){armado=true;del.textContent="Toque de novo para apagar";del.classList.add("danger");setTimeout(function(){armado=false;del.textContent="Apagar";del.classList.remove("danger")},5000);return}
            del.disabled=true;
            var ps=(r.arquivos||[]).map(function(x){return x.path});
            (ps.length?SB.storage.from("familia").remove(ps):Promise.resolve()).then(function(){return SB.from("registros").delete().eq("id",r.id).then(sbOk)})
              /* a pesagem que veio com o registro (Eddie: "Peso do dia") some junto; apagar uma pesagem avulsa solta o vínculo do registro de origem */
              .then(function(){var dr=r.dados||{};
                if(dr.pesoRegId)return SB.from("registros").delete().eq("id",dr.pesoRegId).then(sbOk);
                if(dr.pesoDe)return SB.from("registros").select("dados").eq("id",dr.pesoDe).single().then(sbOk).then(function(o){var d2=Object.assign({},o&&o.dados||{});delete d2.peso;delete d2.pesoRegId;return SB.from("registros").update({dados:d2}).eq("id",dr.pesoDe).then(sbOk)}).catch(function(){})})
              .then(function(){renderFamilia(quem)})
              .catch(function(e){del.disabled=false;del.textContent="Não apagou ("+e.message+")"})};
          var acoes=[ed];
          if(famPodeFinalizar(r,quem))acoes.push(famCicloAcao(r,quem,function(){renderFamilia(quem)}));
          acoes.push(del);
          card.appendChild(h("div",{class:"vfoot"},acoes));
          box.appendChild(card)})}
      /* do Resumo para o registro: troca de vista, rola até o cartão e abre os detalhes */
      function ir(a){
        famAlvo[quem]=a.r?{id:a.r.id,custo:a.custo}:null;
        if(a.vista)famVista[quem]=a.vista;
        else{famVista[quem]=/^(exame|pedido)$/.test(a.r.tipo)?"exames":"linha";famFiltro[quem]=a.filtro||""}
        desenhar(regs,urls);if(!famAlvo[quem])root.scrollIntoView({behavior:"smooth",block:"start"})}
      function irAoAlvo(){
        var a=famAlvo[quem];famAlvo[quem]=null;if(!a)return;
        var c=root.querySelector('[data-reg="'+a.id+'"]');if(!c)return;
        c.querySelectorAll("details").forEach(function(d){if(!/^Custo/.test(d.querySelector("summary").textContent)||a.custo)d.open=true});
        c.classList.add("alvo");setTimeout(function(){c.classList.remove("alvo")},2600);
        setTimeout(function(){c.scrollIntoView({behavior:"smooth",block:"start"})},30)}
      var box=h("div",{class:"stack"});root.appendChild(box);
      var atvCtx={urls:urls,editar:function(r){abrirForm(r)},ver:function(r){ir({r:r})},novo:function(t){abrirForm(null,t)}};
      if(vista==="resumo"&&ehVeic(quem)){[veicTopo(quem,regs),veicAgora(quem,regs,ir),abHistorico(quem,regs,abrirAb,function(){renderFamilia(quem)}),famGastos(regs,ir,quem)].forEach(function(x){if(x)box.appendChild(x)});return}
      if(vista==="resumo"){[F.bebe?famInicio(quem,regs,atvCtx):null,famAgora(quem,regs,ir),famPeso(regs,quem),famGastos(regs.concat(merc),ir,quem)].forEach(function(x){if(x)box.appendChild(x)});return}
      if(vista==="exames"){[famComparaSangue(regs),famComparaUS(regs)].forEach(function(x){if(x)box.appendChild(x)});
        cards(regs.filter(function(r){return r.tipo==="exame"||r.tipo==="pedido"}),box);irAoAlvo();return}
      if(vista==="remedios"){box.appendChild(famRemedios(quem,regs,atvCtx));return}
      /* bebê: rotina do Napper, curvas da OMS e vacinas, e mês a mês (módulo js/bebe.js, carregado aqui) */
      if(/^(rotina|crescimento|meses|caderneta)$/.test(vista)){box.appendChild(h("p",{class:"sub",text:"Carregando…"}));precisa(["bebe"]).then(function(){box.innerHTML="";
        if(vista==="rotina")bebeRotina(box,quem);else if(vista==="caderneta")bebeCaderneta(box,quem,regs,urls);else if(vista==="crescimento")bebeCrescimento(box,quem,regs);else{(BEBE.evs?Promise.resolve():bebeCarregar(quem).catch(function(){})).then(function(){bebeMeses(box,quem,regs,urls)})}})
        .catch(function(e){box.innerHTML="";box.appendChild(h("p",{class:"empty",text:"Não consegui abrir ("+e.message+")."}))});return}
      /* linha do tempo: filtro por tipo */
      var usados=tiposDe(quem).filter(function(t){return regs.some(function(r){return r.tipo===t[0]})});
      var fseg=h("div",{class:"seg famseg",role:"group","aria-label":"Tipo"});
      [["","Tudo"]].concat(usados).forEach(function(t){var b=h("button",{type:"button","aria-pressed":famFiltro[quem]===t[0]?"true":"false",text:t[1]});b.onclick=function(){famFiltro[quem]=t[0];desenhar(regs,urls)};fseg.appendChild(b)});
      box.appendChild(fseg);
      cards(regs.filter(function(r){return !famFiltro[quem]||r.tipo===famFiltro[quem]}),box);irAoAlvo()}
  }

  /* só a quilometragem do painel, sem abastecimento: vira um registro "Quilometragem" com a data */
  function veicKmForm(quem,regs,pronto,fechar){
    var p=rkPainel("Atualizar a quilometragem","Olhe o total do painel (não o Trip)."),ult=veicKm(regs);
    var km=h("input",{type:"text",inputmode:"numeric",placeholder:ult?"Última: "+fmtKm(ult.km):"Ex.: 104308"}),data=h("input",{type:"date",value:hojeISO()});
    var st=h("p",{class:"sub",role:"status"}),ok=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Salvar"}),canc=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Cancelar"});
    canc.onclick=fechar;
    ok.onclick=function(){var K=parseInt(km.value.replace(/\D/g,""),10);
      if(!(K>0)){st.textContent="Escreva a quilometragem, como 104308.";km.focus();return}
      if(ult&&K<ult.km&&!ok.dataset.conf){ok.dataset.conf="1";st.textContent="⚠ É menor que a última anotada ("+fmtKm(ult.km)+"). Toque em Salvar de novo se estiver certo.";return}
      ok.disabled=true;st.textContent="Salvando…";
      SB.from("registros").insert({quem:quem,tipo:"outro",data:data.value||hojeISO(),titulo:"Quilometragem",valor:null,detalhes:null,dados:{km:K}}).then(sbOk).then(pronto)
        .catch(function(e){ok.disabled=false;st.textContent="Não consegui salvar: "+e.message})};
    p.appendChild(h("div",{class:"wform"},h("div",{class:"two"},h("label",null,"Quilometragem total",km),h("label",null,"Data",data)),h("div",{class:"vfil"},ok,canc),st));
    setTimeout(function(){km.focus()},50);return p}
  /* ===== Abastecimento: utilidades da tela ===== */
  function abNovoId(){try{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID()}catch(e){}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){var r=Math.random()*16|0;return (c==="x"?r:(r&3|8)).toString(16)})}
  /* litros como a bomba mostra: até 3 casas (4,581 l), sem arredondar para 2 */
  function fmtLitros(v){return v.toLocaleString("pt-BR",{maximumFractionDigits:3})}
  function abNumBR(s){s=String(s==null?"":s).replace(/[R$\s]/g,"");if(!s)return null;if(/,/.test(s))s=s.replace(/\./g,"").replace(",",".");var x=parseFloat(s);return isFinite(x)&&x>0?x:null}
  function abCombLer(t){t=norm(t);return /aditiv/.test(t)?"gasolina aditivada":/gasolina/.test(t)?"gasolina comum":/etanol|alcool/.test(t)?"etanol":/diesel/.test(t)?"diesel":""}
  function abTitulo(comb,posto){comb=comb||"Combustível";return comb.charAt(0).toUpperCase()+comb.slice(1)+(posto?" ("+posto+")":"")}
  /* a leitura por IA do abastecimento roda de verdade para quem está usando? (ia_config, mesma regra do servidor: NUCLEO.iaAcaoReal).
     Lida uma vez por sessão; se a leitura falhar, tenta de novo na próxima abertura. Sem leitura real, o botão de IA não aparece. */
  var VEIC_IA=null;
  function veicIaReal(){if(!VEIC_IA)VEIC_IA=Promise.resolve().then(function(){return SB.from("ia_config").select("modo,acoes_reais,acoes_casa,acoes_reais_casa").maybeSingle()}).then(sbOk)
    .then(function(c){return NUCLEO.iaAcaoReal(c,"abastecimento.interpretar",isOwner())}).catch(function(){VEIC_IA=null;return false});return VEIC_IA}
  /* campo do Design System: rótulo visível ligado ao campo (for/id) e a ajuda embaixo, fora do rótulo */
  function abCampo(rot,el,ajuda){if(!el.id)el.id="ab-c"+(++AB_SEQ);if(el.tagName!=="DIV")el.classList.add("rac-campo-entrada");
    return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":el.id,text:rot}),el,ajuda?h("span",{class:"rac-campo-ajuda",text:ajuda}):null)}
  var AB_SEQ=0;
  /* ===== Abastecimento novo e edição (decisões do dono, 14/12/2026; docs/veiculos.md) =====
     Obrigatórios: veículo, data, combustível, litros e total. Quilometragem, tanque, fotos e o resto são opcionais e podem vir depois (Editar ou
     Informar km). O preço por litro é a conta total ÷ litros quando não é digitado (nunca é gravado). A IA é opcional e só aparece quando a
     leitura é real: preenche só o que está vazio, mostra as diferenças e pergunta antes de trocar o veículo; só o Salvar grava.
     O id nasce aqui, um por tela: toque duplo ou nova tentativa depois de falha de rede não criam outro registro (o banco recusa o mesmo id),
     e antes de gravar o banco é consultado (NUCLEO.abDuplicado): mesma km = é o mesmo (não grava); só o mesmo valor = pergunta. */
  function abForm(quem,regs,reg,pronto,fechar,fotosIni){
    var A=reg?NUCLEO.abLer(reg):null,novo=!reg,id=reg?reg.id:abNovoId(),origem=novo?"manual":A.origem||"manual",alertas=reg&&dadosDe(reg).alertas||[],salvando=false,gravado=null,mesmoAssim=false;
    var hoje=hojeISO(),veics=Object.keys(FAM).filter(ehVeic);
    /* o último combustível usado neste veículo (visível e editável; nada de km presumida) */
    var ultComb=regs.filter(function(r){return r.tipo==="abastecimento"&&dadosDe(r).combustivel}).sort(function(a,b){return b.data.localeCompare(a.data)})[0]||null;
    var f=h("div",{class:"wform abconf"});
    /* veículo: botões (um toque), o valor fica num campo escondido para o rascunho */
    var veic=h("input",{type:"hidden",value:reg?reg.quem:(veics.indexOf(quem)>=0?quem:veics[0])}),vseg=h("div",{class:"rac-linha-flex abveic",role:"group","aria-label":"Veículo"});
    function desenhaVeic(){vseg.innerHTML="";veics.forEach(function(k){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":String(veic.value===k),text:FAM[k].n});
      b.onclick=function(){if(veic.value===k)return;veic.value=k;veic.dispatchEvent(new Event("change"));desenhaVeic();conferir()};vseg.appendChild(b)})}
    var data=h("input",{type:"date",value:reg?reg.data:hoje,max:hoje}),hora=h("input",{type:"time",value:A&&A.hora||""});
    var km=h("input",{type:"text",inputmode:"numeric",autocomplete:"off",placeholder:"Ex.: 18181",value:A&&A.km!=null?String(A.km):""});
    /* litros e preço da bomba podem ter 3 casas (4,581 l; R$ 6,399): não arredondar o que foi lido */
    var br=function(v,c,mx){return v==null?"":v.toLocaleString("pt-BR",{minimumFractionDigits:c,maximumFractionDigits:mx||c})};
    var lit=h("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"Ex.: 5",value:A?br(A.litros,2,3):""}),tot=h("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"Ex.: 30,00",value:A?br(A.total,2):""});
    var pre=h("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"só se quiser anotar o da bomba",value:A?br(A.preco,2,3):""});
    var combs=NUCLEO.AB_COMBUST.slice();if(A&&A.combustivel&&combs.indexOf(A.combustivel)<0)combs.push(A.combustivel);
    var combIni=A?A.combustivel||"":ultComb?dadosDe(ultComb).combustivel:"";if(combIni&&combs.indexOf(combIni)<0)combs.push(combIni);
    var comb=h("select",null,(combIni?[]:[h("option",{value:"",text:"Escolha"})]).concat(combs.map(function(c){return h("option",{value:c,selected:combIni===c?"":null,text:c.charAt(0).toUpperCase()+c.slice(1)})})));
    var precoTxt=h("p",{class:"rac-t-sec abpreco",role:"status"});
    /* tanque: um botão que liga e desliga. Desligado = não informado (ou o parcial que o registro já tinha) */
    var tanque=A?A.tanque:null,tq=h("button",{type:"button",class:"rac-chip abtanque"});
    function desenhaTanque(){tq.setAttribute("aria-pressed",String(tanque==="cheio"));tq.textContent=(tanque==="cheio"?"✓ ":"")+"Completei o tanque"}
    tq.onclick=function(){tanque=tanque==="cheio"?(A&&A.tanque==="parcial"?"parcial":null):"cheio";desenhaTanque();conferir();if(rasc)rasc.salvar()};
    desenhaTanque();desenhaVeic();
    var fFotos=h("input",{type:"file",multiple:"",accept:"image/*,application/pdf","aria-label":"Fotos do abastecimento"}),arquivosAtuais=(reg&&reg.arquivos||[]).slice(),arquivosRemover=[];
    var fotosTxt=h("span",{class:"rac-campo-ajuda",text:"Painel, bomba ou cupom. Ficam guardadas como comprovante."});
    fFotos.addEventListener("change",function(){var n=fotosTodas().length;fotosTxt.textContent=n?n+(n===1?" foto escolhida.":" fotos escolhidas."):"Painel, bomba ou cupom. Ficam guardadas como comprovante."});
    /* IA opcional: o botão só aparece quando a leitura é real para quem está usando */
    var iaB=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"✨ Ler as fotos com IA"}),iaSt=h("p",{class:"rac-t-sec",role:"status"}),iaDif=h("div",{class:"abdif"}),iaBox=h("div",{class:"abia",hidden:""},iaB,iaSt,iaDif);
    veicIaReal().then(function(sim){if(sim&&f.isConnected!==false)iaBox.hidden=false});
    var dl=h("datalist",{id:"abpag-"+id},["Crédito","Débito","Pix","Dinheiro","Vale-combustível"].map(function(x){return h("option",{value:x})}));
    var pag=h("input",{type:"text",list:"abpag-"+id,autocomplete:"off",placeholder:"Ex.: Crédito",value:A&&A.pagamento||""}),posto=h("input",{type:"text",autocomplete:"off",placeholder:"Ex.: Posto Shell",value:A&&A.posto||""});
    var obs=h("textarea",{rows:"2",placeholder:"Opcional"});obs.value=reg&&reg.detalhes||"";
    var aviso=h("p",{class:"qrwarn abaviso",hidden:""}),falta=h("p",{class:"rac-t-sec abfalta"}),st=h("p",{class:"rac-t-sec",role:"status"});
    var salvar=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:novo?"Salvar abastecimento":"Salvar alterações"}),canc=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Cancelar"});
    var mesmo=h("button",{type:"button",class:"rac-btn rac-btn--sec",hidden:"",text:"Salvar mesmo assim"}),apagar=novo?null:h("button",{type:"button",class:"rac-btn rac-btn--perigo",text:"Apagar"});
    /* Cancelar descarta o rascunho (RAC Mobile · Lote 4); com algo preenchido, pergunta antes */
    canc.onclick=function(){if(rasc&&rasc.sujo()&&!confirm("Descartar o que foi preenchido neste abastecimento?"))return;if(rasc)rasc.limpar();fechar()};
    var anexosBox=h("div",{class:"ab-anexos"});
    var mais=rkRecolher("Mais detalhes",h("span",{class:"rac-t-legenda",text:"hora, posto, pagamento, preço, observações"}),h("div",{class:"abmais"},
      h("div",{class:"two"},abCampo("Hora",hora),abCampo("Posto",posto)),
      h("div",{class:"two"},abCampo("Forma de pagamento",h("div",null,pag,dl)),abCampo("Preço por litro (R$)",pre)),
      abCampo("Observações",obs)),!novo&&!!(A.hora||A.posto||A.pagamento||A.preco||reg.detalhes));
    var pf=pag.parentNode;pag.classList.add("rac-campo-entrada");pag.id="ab-pag-"+id;pf.parentNode.querySelector("label").setAttribute("for",pag.id);
    f.appendChild(h("div",{class:"rac-campo"},h("span",{class:"rac-campo-rotulo",text:"Veículo"}),vseg,veic));
    f.appendChild(h("div",{class:"two"},abCampo("Data",data),abCampo("Combustível",comb)));
    f.appendChild(h("div",{class:"two"},abCampo("Litros",lit),abCampo("Total pago (R$)",tot)));
    f.appendChild(precoTxt);
    f.appendChild(abCampo("Quilometragem (opcional)",km,"Total do painel (ODO), não o Trip. Dá para informar depois."));
    f.appendChild(h("div",{class:"rac-campo"},tq,h("span",{class:"rac-campo-ajuda",text:"Marque quando encher o tanque: com a km, é o que mede o consumo."})));
    f.appendChild(h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":"ab-fotos-"+id,text:novo?"📷 Fotos (opcional)":"📷 Mais fotos (opcional)"}),fFotos,fotosTxt));
    fFotos.id="ab-fotos-"+id;
    f.appendChild(iaBox);
    if(reg)f.appendChild(anexosBox);
    f.appendChild(mais);
    f.appendChild(aviso);f.appendChild(falta);
    f.appendChild(h("div",{class:"rac-linha-flex abbotoes"},salvar,mesmo,canc,apagar));f.appendChild(st);
    var p=rkCard(novo?"⛽ Novo abastecimento":"Editar abastecimento",f,{classe:"abform",sub:novo?"Só litros e total já bastam. A km, o tanque e as fotos podem ficar para depois. Nada é gravado antes do Salvar.":"Corrija ou complete o que precisar. A data em que foi lançado não muda, e os valores anteriores ficam guardados no registro."});
    /* Os anexos existentes são metadados já gravados: nunca voltam para o input de upload. A remoção só é efetivada ao salvar. */
    function desenharAnexos(){
      anexosBox.innerHTML="";
      if(!arquivosAtuais.length){anexosBox.appendChild(h("p",{class:"rac-t-sec",text:"Nenhum anexo neste abastecimento."}));return}
      anexosBox.appendChild(h("p",{class:"rac-t-sec",text:"Fotos e comprovantes já salvos"}));
      var caminhos=arquivosAtuais.map(function(a){return a.path}).filter(Boolean);
      if(!caminhos.length)return;
      SB.storage.from("familia").createSignedUrls(caminhos,3600).then(function(resp){
        if(resp&&resp.error)throw resp.error;
        var urls={};(resp.data||[]).forEach(function(x){if(x.signedUrl)urls[x.path]=x.signedUrl});
        anexosBox.innerHTML="";
        anexosBox.appendChild(h("p",{class:"rac-t-sec",text:"Fotos e comprovantes já salvos"}));
        arquivosAtuais.forEach(function(a){
          var removido=arquivosRemover.indexOf(a.path)>=0,linha=h("div",{class:"vfil ab-anexo-item"}),u=urls[a.path];
          if(u&&/^image\//.test(a.tipo||""))linha.appendChild(h("a",{href:u,target:"_blank",rel:"noopener",class:"ab-anexo-link"},h("img",{src:u,alt:a.nome||"Foto do abastecimento",loading:"lazy"})));
          else if(u)linha.appendChild(h("a",{href:u,target:"_blank",rel:"noopener",class:"rac-btn rac-btn--sec",text:"Abrir "+(a.nome||"comprovante")}));
          else linha.appendChild(h("span",{class:"sub",text:(a.nome||"Arquivo")+" · prévia indisponível"}));
          var b=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:removido?"Desfazer":"Remover"});
          b.setAttribute("aria-label",(removido?"Manter ":"Remover ")+(a.nome||"anexo"));
          b.onclick=function(){var i=arquivosRemover.indexOf(a.path);if(i>=0)arquivosRemover.splice(i,1);else arquivosRemover.push(a.path);desenharAnexos()};
          linha.appendChild(h("span",{class:"sub",text:(a.nome||"Arquivo")+(removido?" · será removido ao salvar":"")}));
          linha.appendChild(b);anexosBox.appendChild(linha);
        });
      }).catch(function(e){anexosBox.appendChild(h("p",{class:"sub",role:"status",text:"Não consegui carregar as fotos: "+(e.message||e)}))});
    }
    if(reg)desenharAnexos();
    /* a km anotada antes e depois do dia (o veículo da tela; outro veículo escolhido no formulário não tem a lista aqui) */
    function kmViz(c){return c.quem===quem?NUCLEO.abKmVizinhos(regs,quem,c.data,id):{ant:null,dep:null}}
    function coletar(){var K=parseInt(String(km.value).replace(/\D/g,""),10);
      return {quem:veic.value,data:data.value,hora:hora.value||null,km:K>0?K:null,litros:abNumBR(lit.value),preco:abNumBR(pre.value),total:abNumBR(tot.value),
        combustivel:comb.value,tanque:tanque,pagamento:pag.value.trim()||null,origem:origem}}
    /* obrigatórios: litros e total (no novo, também o combustível); na edição de um registro antigo, só o que ele já tinha (não piora o que existe) */
    var exigir=["litros","total"].filter(function(k){return novo||A[k]!=null});
    function checar(c){var v=kmViz(c),r=NUCLEO.abConferir(c,{hoje:hoje,ultimaKm:v.ant?v.ant.km:null,exigirTanque:false,exigirComb:novo,exigir:exigir});
      if(c.km!=null&&v.dep&&c.km>v.dep.km)r.avisos.push("A quilometragem é maior que a anotada depois, em "+dataBR(v.dep.data)+" ("+fmtKm(v.dep.km)+"). Confira.");
      return r}
    /* o Salvar só fica habilitado com o mínimo válido; a linha de baixo diz o que falta */
    function conferir(){var c=coletar(),r=checar(c),avs=r.avisos.slice();
      if(alertas.length)avs.unshift("Luz acesa no painel: "+alertas.join(", ")+". Se continuar acesa com o motor ligado, vale levar para avaliar.");
      aviso.textContent=avs.map(function(a){return "⚠ "+a}).join(" ");aviso.hidden=!avs.length;
      var pc=c.preco!=null?c.preco:NUCLEO.abPrecoCalc(c.litros,c.total);
      precoTxt.textContent=pc!=null?"Preço por litro: R$ "+br(pc,2,3)+(c.preco!=null?" (anotado)":" (total ÷ litros)"):"O preço por litro aparece quando houver litros e total.";
      falta.textContent=r.erros.length?"Para salvar: "+r.erros.join(" "):"✓ Pronto para salvar.";
      if(!salvando)salvar.disabled=!gravado&&r.erros.length>0}
    [data,km,lit,pre,tot,comb,hora].forEach(function(x){x.addEventListener("change",conferir);x.addEventListener("input",conferir)});
    /* as fotos vêm do input ou, se o iPhone recarregou o app com a câmera aberta, do rascunho guardado neste aparelho */
    function fotosTodas(){return (fotosIni||[]).concat(rasc?rasc.arquivos("fotos"):[].slice.call(fFotos.files||[])).filter(Boolean)}
    if(fotosIni&&fotosIni.length)fotosTxt.textContent=fotosIni.length+(fotosIni.length===1?" foto veio":" fotos vieram")+" de Capturas.";
    /* ----- leitura por IA: só preenche o formulário (nunca grava) ----- */
    function num(el){return abNumBR(el.value)}
    function iguais(a,b){return a!=null&&b!=null&&Math.abs(a-b)<0.005}
    function aplicarIA(r,avisosIA){
      var feitos=[],dif=[];
      function poe(el,val,txt,rot,lerEl){if(val==null||val==="")return;var atual=lerEl?lerEl(el):el.value.trim();
        if(atual==null||atual===""){el.value=txt;feitos.push(rot);return}
        if(lerEl?!iguais(atual,val):atual!==txt)dif.push({el:el,txt:txt,rot:rot})}
      poe(lit,r.litros,br(r.litros,2,3),"litros",num);poe(tot,r.total,br(r.total,2),"total",num);poe(pre,r.preco,br(r.preco,2,3),"preço por litro",num);
      poe(km,r.km,r.km!=null?String(r.km):"","quilometragem",function(el){var k=parseInt(String(el.value).replace(/\D/g,""),10);return k>0?k:null});
      poe(hora,r.hora,r.hora,"hora");poe(posto,r.posto,r.posto,"posto");
      if(r.data&&r.data!==data.value&&r.data<=hoje)dif.push({el:data,txt:r.data,rot:"data ("+dataBR(r.data)+")"});
      var cb=abCombLer(r.combustivel);if(cb){if(!comb.value){comb.value=cb;feitos.push("combustível")}else if(comb.value!==cb)dif.push({el:comb,txt:cb,rot:"combustível ("+cb+")"})}
      if((r.alertas||[]).length)alertas=r.alertas;
      if(feitos.length||dif.length)origem="ia";
      iaDif.innerHTML="";
      if(r.veiculo&&FAM[r.veiculo]&&r.veiculo!==veic.value){var tv=h("button",{type:"button",class:"rac-btn rac-btn--ter",text:"Trocar para "+FAM[r.veiculo].n});
        tv.onclick=function(){veic.value=r.veiculo;veic.dispatchEvent(new Event("change"));desenhaVeic();tv.parentNode.remove();conferir()};
        iaDif.appendChild(h("p",{class:"rac-t-sec"},"A foto parece ser do "+FAM[r.veiculo].n+". ",tv))}
      if(dif.length){var usar=h("button",{type:"button",class:"rac-btn rac-btn--ter",text:"Usar os valores da foto"});
        usar.onclick=function(){dif.forEach(function(d){d.el.value=d.txt;d.el.dispatchEvent(new Event("input"))});usar.parentNode.remove();conferir()};
        iaDif.appendChild(h("p",{class:"rac-t-sec"},"A foto diz outra coisa em: "+dif.map(function(d){return d.rot+" "+(d.el===data||d.el===comb?"":d.txt)}).join(", ").replace(/ ,/g,",").trim()+". Ficou o que você digitou. ",usar))}
      iaSt.textContent=(feitos.length?"✓ Lido pela IA: preenchi "+feitos.join(", ")+".":dif.length?"✓ Lido pela IA.":"A IA não achou nada novo nas fotos.")+" Confira antes de salvar."+((avisosIA||[]).length?" "+avisosIA.join(" "):"");
      conferir();if(rasc)rasc.salvar()}
    iaB.onclick=function(){if(iaB.disabled)return;
      var fs=fotosTodas().filter(function(x){return /^image\//.test(x.type||"")}).slice(0,4);
      if(!fs.length){iaSt.textContent="Escolha uma foto (painel, bomba ou cupom) primeiro.";return}
      iaB.disabled=true;iaSt.textContent="Lendo as fotos…";iaDif.innerHTML="";
      var c=coletar(),v=kmViz(c),ctx={veiculo_sugerido:veic.value==="moto"?"moto":"carro"};if(v.ant)ctx.ultima_km=v.ant.km;
      Promise.all(fs.map(iaFoto)).then(function(imgs){return racIA("abastecimento","abastecimento.interpretar",{texto:"",imagens:imgs},ctx)}).then(function(r){iaB.disabled=false;
        /* só resposta REAL validada chega ao formulário (DEMO nunca vira texto: NUCLEO.iaAbastTexto recusa _demo) */
        var t=r&&r.ok&&r.modo==="REAL"&&r.resultado?NUCLEO.iaAbastTexto(r.resultado):"";
        if(t){var L=lerAbast(t);if(r.resultado.preco_litro==null)L.preco=null;if(r.resultado.total==null)L.total=null;aplicarIA(L,r.avisos);return}
        iaSt.textContent=(r&&r.ok&&r.modo==="DEMO"?"A leitura por IA não está disponível agora.":(r&&r.mensagem||"A IA não respondeu."))+" Nada foi alterado: preencha os campos à mão."})
        .catch(function(e){iaB.disabled=false;iaSt.textContent="Não consegui ler as fotos ("+(e&&e.message||e)+"). Nada foi alterado: preencha os campos à mão.";logErro("rac-ia",e)})};
    function anexar(q,row){
      var fs=fotosTodas(),rem=arquivosRemover.slice(),manter=arquivosAtuais.filter(function(a){return rem.indexOf(a.path)<0});
      if(!fs.length&&!rem.length)return Promise.resolve(row);
      return (fs.length?enviarArquivos(q,row.id,fs,function(t){st.textContent=t}):Promise.resolve([])).then(function(n){
        var final=manter.concat(n);
        return SB.from("registros").update({arquivos:final}).eq("id",row.id).then(sbOk).then(function(){
          arquivosAtuais=final;arquivosRemover=[];fFotos.value="";row.arquivos=final;if(reg)desenharAnexos();
          if(!rem.length)return row;
          return SB.storage.from("familia").remove(rem).then(function(r){if(r&&r.error)st.textContent="Anexos retirados do registro; não consegui limpar o arquivo do armazenamento: "+r.error.message;return row});
        }).catch(function(e){if(n.length)return SB.storage.from("familia").remove(n.map(function(a){return a.path})).catch(function(){}).then(function(){throw e});throw e})
      })
    }
    /* insert com o id desta tela: se o banco disser que o id já existe, é a mesma gravação repetida (a resposta anterior se perdeu ou o app
       recarregou depois de gravar): atualiza o mesmo registro e devolve os anexos que ele já tem (RAC Mobile · Lote 4: nunca dois registros nem anexos em dobro) */
    function inserir(row){return SB.from("registros").insert(row).select("id,arquivos").single().then(function(r){
      if(r&&r.error&&r.error.code==="23505"){var u={};Object.keys(row).forEach(function(k){if(k!=="id")u[k]=row[k]});
        return SB.from("registros").update(u).eq("id",row.id).select("id,arquivos").single().then(sbOk).then(function(x){return {id:row.id,arquivos:x&&x.arquivos||[],repetido:true}})}
      return sbOk(r)})}
    function gravarAbast(c){st.textContent="Conferindo se já foi lançado…";
      return SB.from("registros").select("id,quem,tipo,data,valor,dados").eq("quem",c.quem).eq("tipo","abastecimento").eq("data",c.data).then(sbOk).then(function(l){
        /* o id é o desta tela (fica no rascunho): o próprio registro de uma tentativa anterior não conta como duplicado */
        var dup=NUCLEO.abDuplicado(c,l,id);if(dup&&(dup.forte||!mesmoAssim))throw {dup:dup};
        st.textContent="Salvando…";var d=NUCLEO.abDados(c,reg,new Date().toISOString());if(alertas.length)d.alertas=alertas;
        var row={quem:c.quem,tipo:"abastecimento",data:c.data,titulo:abTitulo(c.combustivel,posto.value.trim()),valor:posto.value.trim()||null,detalhes:obs.value.trim()||null,dados:d};
        if(novo){row.id=id;return inserir(row)}
        return SB.from("registros").update(row).eq("id",id).select("id,arquivos").single().then(sbOk)})}
    salvar.onclick=function(){
      if(salvando)return;
      var c=coletar();
      if(!gravado){
        var chk=checar(c);
        if(chk.erros.length){st.textContent=chk.erros.join(" ");return}
        if(navigator.onLine===false){st.textContent="Sem internet: nada foi salvo. Os dados continuam aqui (e guardados neste aparelho); toque em Salvar quando a conexão voltar.";return}}
      salvando=true;salvar.disabled=true;mesmo.hidden=true;
      var seg=gravado?Promise.resolve(gravado):gravarAbast(c);
      seg.then(function(row){gravado=row;return row.repetido&&(row.arquivos||[]).length?null:anexar(c.quem,row)})
        .then(function(){st.textContent="✓ Salvo.";if(rasc)rasc.limpar();pronto(c.quem)})
        .catch(function(e){salvando=false;salvar.disabled=false;
          if(e&&e.dup){var dd=e.dup,qual=dataBR(dd.data)+(dd.km!=null?", "+fmtKm(dd.km):"")+(dd.litros!=null?", "+fmtLitros(dd.litros)+" l":"")+(dd.total!=null?", "+brl(dd.total):"");
            if(dd.forte){st.textContent="Este abastecimento já está lançado ("+qual+"). Nada foi salvo de novo.";return}
            st.textContent="Parece repetido: já há um abastecimento igual neste dia ("+qual+"). Se for outro, toque em Salvar mesmo assim.";mesmo.hidden=false;return}
          st.textContent=gravado?"O abastecimento foi salvo, mas as fotos não foram ("+(e&&e.message||e)+"). Toque em Salvar para tentar enviar as fotos de novo.":"Não consegui salvar: "+(e&&e.message||e)+". Nada foi gravado; toque em Salvar de novo."})};
    mesmo.onclick=function(){mesmoAssim=true;mesmo.hidden=true;salvar.onclick()};
    /* Apagar (só na edição): dois toques; as fotos saem do armazenamento junto */
    if(apagar){var armado=false;apagar.onclick=function(){
      if(!armado){armado=true;apagar.textContent="Toque de novo para apagar";setTimeout(function(){armado=false;if(!apagar.disabled)apagar.textContent="Apagar"},5000);return}
      apagar.disabled=true;st.textContent="Apagando…";
      var ps=(reg.arquivos||[]).map(function(x){return x.path}).filter(Boolean);
      (ps.length?SB.storage.from("familia").remove(ps):Promise.resolve()).then(function(){return SB.from("registros").delete().eq("id",reg.id).then(sbOk)})
        .then(function(){if(rasc)rasc.limpar();pronto(reg.quem)})
        .catch(function(e){apagar.disabled=false;apagar.textContent="Apagar";st.textContent="Não apagou ("+(e&&e.message||e)+")."})}}
    /* RAC Mobile · Lote 4: rascunho neste aparelho (js/rascunho.js). Guarda antes de a câmera ou a galeria abrirem; o id do lançamento novo vai junto, para a repetição nunca duplicar */
    var rasc=typeof RACrascunho!=="undefined"?RACrascunho.ligar(novo?"abast:novo:"+quem:"abast:"+id,{raiz:f,
      campos:{veic:veic,data:data,hora:hora,km:km,lit:lit,pre:pre,tot:tot,comb:comb,pag:pag,posto:posto,obs:obs},
      arquivos:{fotos:fFotos},
      extra:function(){return {id:id,tanque:tanque,origem:origem,alertas:alertas,sujo:tanque!==(A?A.tanque:null)}},
      aplicar:function(x,o){if(x){if(novo&&x.id)id=x.id;if(x.tanque!==undefined)tanque=x.tanque;if(x.origem)origem=x.origem;if(x.alertas)alertas=x.alertas;desenhaTanque()}desenhaVeic();
        var n=fotosTodas().length;if(n)fotosTxt.textContent=n+(n===1?" foto escolhida.":" fotos escolhidas.");conferir()},
      descartado:function(){tanque=A?A.tanque:null;origem=novo?"manual":A.origem||"manual";alertas=reg&&dadosDe(reg).alertas||[];iaSt.textContent="";iaDif.innerHTML="";desenhaTanque();desenhaVeic();conferir()},
      aviso:f}):null;
    conferir();return p}

  /* "Informar km" num abastecimento sem quilometragem: só a km, conferida com a anotada antes e depois do dia; grava com versão (abDados) */
  function abInformarKm(r,li,regs,pronto){
    var x=li.querySelector(".abkm");if(x){x.remove();return}
    var A=NUCLEO.abLer(r),inp=h("input",{type:"text",inputmode:"numeric",autocomplete:"off",class:"rac-campo-entrada",placeholder:"Ex.: 18181","aria-label":"Quilometragem do painel em "+dataBR(r.data)});
    var ok=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Salvar km"}),volta=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Cancelar"}),st=h("p",{class:"rac-t-sec",role:"status"}),conf=false;
    var box=h("div",{class:"abkm"},h("div",{class:"rac-linha-flex"},inp,ok,volta),st);li.appendChild(box);
    box.onclick=function(e){e.stopPropagation()};
    inp.addEventListener("input",function(){conf=false});
    volta.onclick=function(){box.remove()};
    ok.onclick=function(){if(ok.disabled)return;var K=parseInt(String(inp.value).replace(/\D/g,""),10);
      if(!(K>0&&K<2e6)){st.textContent="Escreva a quilometragem total do painel, como 18181.";inp.focus();return}
      var v=NUCLEO.abKmVizinhos(regs,r.quem,r.data,r.id),av=v.ant&&K<v.ant.km?"menor que a anotada em "+dataBR(v.ant.data)+" ("+fmtKm(v.ant.km)+")":v.dep&&K>v.dep.km?"maior que a anotada depois, em "+dataBR(v.dep.data)+" ("+fmtKm(v.dep.km)+")":"";
      if(av&&!conf){conf=true;st.textContent="⚠ É "+av+". Confira se não é o Trip e toque em Salvar km de novo se estiver certo.";return}
      ok.disabled=true;st.textContent="Salvando…";
      var c={km:K,litros:A.litros,preco:A.preco,total:A.total,combustivel:A.combustivel,tanque:A.tanque,pagamento:A.pagamento,hora:A.hora};
      SB.from("registros").update({dados:NUCLEO.abDados(c,r,new Date().toISOString())}).eq("id",r.id).then(sbOk).then(pronto)
        .catch(function(e){ok.disabled=false;st.textContent="Não consegui salvar: "+(e&&e.message||e)})};
    setTimeout(function(){inp.focus()},50)}

  /* histórico do veículo: a lista por mês, com o consumo de cada trecho de tanque cheio a tanque cheio (os números do topo ficam em veicTopo) */
  function abHistorico(quem,regs,editar,pronto){
    var ab=regs.filter(function(r){return r.tipo==="abastecimento"}).sort(function(a,b){return b.data.localeCompare(a.data)||String(b.criado_em||"").localeCompare(String(a.criado_em||""))});
    if(!ab.length)return null;
    var co=NUCLEO.abConsumo(ab),f1=function(v){return fmtN(Math.round(v*10)/10)},corpo=h("div",{class:"abhistc"});
    var exp=!co.ancoras?"Para medir o consumo, toque em “Completei o tanque” quando encher e anote a quilometragem (pode ser depois, em Informar km).":
      !co.trechos.length?"O primeiro tanque cheio com km é a referência: o consumo aparece no próximo tanque cheio com km.":
      co.descartados?co.descartados+(co.descartados===1?" trecho ficou":" trechos ficaram")+" fora do consumo por dado faltando ou incoerente (o motivo está na linha).":"";
    if(exp)corpo.appendChild(h("p",{class:"rac-t-sec",text:exp}));
    var porFim={},refs={};co.trechos.forEach(function(t){porFim[t.ate.id]=t});
    var ua=co.ultAncora[quem];if(ua&&!porFim[ua]||ua&&co.trechos.every(function(t){return t.de.id!==ua}))refs[ua]=1;
    var mes=null,ul=null;
    ab.forEach(function(r){var A=NUCLEO.abLer(r),m=r.data.slice(0,7);
      if(m!==mes){mes=m;var tm=ab.filter(function(x){return x.data.slice(0,7)===m}).reduce(function(s,x){return s+(NUCLEO.abLer(x).total||0)},0);
        corpo.appendChild(h("h3",{class:"mbag","data-mes":m,text:new Date(+m.slice(0,4),+m.slice(5,7)-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})+(tm?" · "+brl(tm):"")}));ul=h("ul",{class:"wl famagora abhist"});corpo.appendChild(ul)}
      var t=porFim[r.id],linha=t?(t.ok?"⛽ "+f1(t.kml)+" km/l em "+fmtKm(t.km)+" desde "+dataBR(t.de.data)+(t.custo!=null?" · "+brl(t.custo/t.km)+"/km":""):"Fora do consumo: "+t.motivo):refs[r.id]?"Referência para o próximo tanque cheio":"";
      var li=h("li",{"data-reg":r.id},h("span",{class:"grow"},
        h("b",{text:dataBR(r.data)+(A.hora?" "+A.hora:"")+(A.km!=null?" · "+fmtKm(A.km):"")}),
        h("span",{class:"sub",text:[A.litros!=null?fmtLitros(A.litros)+" l":"",A.precoEf!=null?brl(A.precoEf)+"/l":"",A.combustivel,A.posto,A.pagamento].filter(Boolean).join(" · ")}),
        linha?h("span",{class:t&&!t.ok?"sub abfora":"sub abcons",text:linha}):null),
        h("span",{class:"end"},A.total!=null?brl(A.total):"—",A.tanque?h("small",{class:"vp abtq-"+A.tanque,text:A.tanque==="cheio"?"tanque cheio":"parcial"}):null,
          A.km==null?h("small",{class:"vp absemkm",text:"sem km"}):null));
      if(A.km==null){var ik=h("button",{type:"button",class:"rac-btn rac-btn--ter",text:"Informar km"});ik.onclick=function(e){if(e&&e.stopPropagation)e.stopPropagation();abInformarKm(r,li,regs,pronto)};
        li.appendChild(h("div",{class:"vfil abacoes"},ik))}
      li.style.cursor="pointer";li.setAttribute("tabindex","0");li.setAttribute("aria-label","Abrir abastecimento de "+dataBR(r.data));
      li.onclick=function(e){if(e&&e.target&&e.target.closest&&e.target.closest("button,a,input,.abkm"))return;editar(r)};
      li.onkeydown=function(e){if((e.key==="Enter"||e.key===" ")&&e.target===li){e.preventDefault();editar(r)}};
      ul.appendChild(li)});
    return rkCard("Abastecimentos",corpo,{classe:"abhistcard",sub:ab.length+(ab.length===1?" lançado":" lançados")+". Toque numa linha para ver, completar ou apagar."})}

  /* topo do veículo (Design System): gasto do mês × mês passado, último abastecimento, consumo (só com base válida), preço médio e o gráfico de 12 meses */
  function veicTopo(quem,regs){
    var ab=regs.filter(function(r){return r.tipo==="abastecimento"});
    if(!ab.length)return rkCard("Combustível",rkEstado("vazio","Nenhum abastecimento ainda. Toque em ⛽ Abastecer: litros e total já bastam."),{classe:"veictopo"});
    var hoje=hojeISO(),t=NUCLEO.abTopo(ab,hoje),f1=function(v){return fmtN(Math.round(v*10)/10)},co=t.consumo,u=t.ultimo,M=RS_MESES_AB;
    var mesN=M[+t.mes.slice(5,7)-1],antN=M[+NUCLEO.abMesAnt(t.mes).slice(5,7)-1],pr=NUCLEO.abPrecos(ab.filter(function(r){return r.data>=maisDias(hoje,-365)}));
    var kpis=h("div",{class:"veic-kpis"},
      rkKpi({rotulo:"Gasto em "+mesN,valor:brl(t.gastoMes),destaque:true,alvo:[".abhistcard [data-mes='"+t.mes+"']",".abhistcard"],delta:t.delta!=null?rkDelta(t.delta,"alta","vs. "+antN):null,
        apoio:t.nMes?t.nMes+(t.nMes===1?" abastecimento":" abastecimentos")+" · "+fmtLitros(t.litrosMes)+" l"+(t.nAnt?" · "+antN+": "+brl(t.gastoAnt):""):"nenhum neste mês"+(t.nAnt?" · "+antN+": "+brl(t.gastoAnt):"")}),
      u?rkKpi({rotulo:"Último abastecimento",valor:dataBR(u.data),alvo:[u.id?".abhistcard [data-reg='"+u.id+"']":".abhistcard",".abhistcard"],apoio:[u.litros!=null?fmtLitros(u.litros)+" l":"",u.total!=null?brl(u.total):"",u.km!=null?fmtKm(u.km):"sem km"].filter(Boolean).join(" · ")}):null,
      co.validos?rkKpi({rotulo:"Consumo médio",valor:f1(co.kml)+" km/l",alvo:[function(){var c=document.querySelector(".abhistcard .abcons");return c&&c.closest("li")},".abhistcard"],apoio:"base: "+co.validos+(co.validos===1?" trecho, ":" trechos, ")+fmtKm(co.km)+(co.custoKm?" · "+brl(co.custoKm)+"/km":"")})
        :rkKpi({rotulo:"Consumo médio",valor:"—",sec:true,alvo:".abhistcard",apoio:!co.ancoras?"marque “Completei o tanque” e a km para medir":"aparece no próximo tanque cheio com km"}),
      pr.ponderado?rkKpi({rotulo:"Preço médio (12 meses)",valor:brl(pr.ponderado)+"/l",sec:true,alvo:".abhistcard",apoio:"total pago ÷ litros"}):null);
    var B=t.meses.map(function(x){return {cima:MES3[+x.m.slice(5,7)-1],baixo:x.m.slice(2,4),nome:M[+x.m.slice(5,7)-1]+" de "+x.m.slice(0,4)}}),vals=t.meses.map(function(x){return x.gasto});
    var curto=function(v){return v>=1000?fmtN(Math.round(v/100)/10)+" mil":String(Math.round(v))};
    var graf=vals.some(function(v){return v})?rsColunas(B,vals,curto,function(i,v){var x=t.meses[i];return [B[i].nome,v?brl(v)+" · "+fmtLitros(x.litros)+" l · "+x.n+(x.n===1?" abastecimento":" abastecimentos"):"sem abastecimento"]}):null;
    return rkCard("Combustível",h("div",{class:"veictopo-corpo"},kpis,graf?h("h3",{class:"mbag",text:"Gasto por mês (12 meses)"}):null,graf),
      {classe:"veictopo",origem:"Fonte: abastecimentos do "+FAM[quem].n+" (o total pago na bomba; com ou sem km)."})}
  var RS_MESES_AB=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  /* ===== Olivia · Início (Dia a dia da Olivia) e Remédios: atividades recentes, um registro por atividade, e as administrações de medicação =====
     Regras puras em NUCLEO (famAtividades, famAdmins…); aqui só a tela. Cada registro é uma linha própria: nada é agrupado nem some. */
  function famMedTxt(regs){return NUCLEO.famAdmins(regs).length?"O que foi prescrito (receitas e tratamentos). As doses realmente dadas ficam em “Administrações registradas”. Em destaque, o que está em uso hoje.":"Do mais recente para o mais antigo. Em destaque, o que está em uso hoje."}
  function famBtn(tipo,texto){return h("button",{type:"button",class:"rac-btn rac-btn--"+tipo,text:texto})}
  function famDiaTitulo(iso,hoje){var d=dataBR(iso);return iso===hoje?"Hoje · "+d:iso===maisDias(hoje,-1)?"Ontem · "+d:cap(new Date(iso+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"long"}))+" · "+d}
  /* o complemento de cada tipo (segunda linha do cartão) */
  function famAtivInfo(r){
    var d=dadosDe(r),v=r.valor||"",l=[];
    if(r.tipo==="vacina")l=[v,d.clinica,d.lote?"lote "+d.lote:""];
    else if(r.tipo==="medicacao")l=[NUCLEO.famDoseTxt(d.dose,d.unidade)||v,d.via,d.motivo];
    else if(r.tipo==="consulta")l=[v,d.clinica];
    else if(r.tipo==="peso")l=[v?pesoTxt(r):"",typeof d.altura==="number"?fmtN(d.altura)+" cm":"",typeof d.cabeca==="number"?"cabeça "+fmtN(d.cabeca)+" cm":""];
    else if(r.tipo==="midia")l=[(r.arquivos||[]).length?(r.arquivos||[]).length+((r.arquivos||[]).length===1?" arquivo":" arquivos"):""];
    else l=[v,d.clinica];
    l=l.filter(Boolean);if(!l.length&&r.detalhes)l=[String(r.detalhes).replace(/\s+/g," ").slice(0,80)];
    return l.join(" · ")}
  /* uma atividade: linha com ícone, tipo, título, data e hora; toque abre os detalhes, com Editar e Ver completo.
     ctx = {urls, editar(r), ver(r)}; regs só para os detalhes que cruzam registros */
  function famAtivItem(r,regs,ctx){
    var info=famAtivInfo(r),hora=NUCLEO.famHora(r),ti=tipoInfo(r.tipo),det=null,ab=false;
    var linha=h("div",{class:"rac-linha-item oli-linha",role:"button",tabindex:"0","aria-expanded":"false"},
      h("span",{class:"oli-ico","aria-hidden":"true",text:NUCLEO.FAM_ATIV_ICO[r.tipo]||NUCLEO.FAM_ATIV_ICO.outro}),
      h("b",{class:"oli-tit",text:r.titulo}),
      h("span",{class:"oli-quando"},r.data.slice(0,4)===hojeISO().slice(0,4)?dataBR(r.data).slice(0,5):dataBR(r.data),hora?h("b",{text:" · "+hora}):null),
      h("span",{class:"oli-desc"},h("span",{class:"vp oli-tipo",text:ti[1]}),info?h("span",{class:"oli-info",text:info}):null));
    var li=h("li",{"data-cat":"none","data-reg":r.id},linha);
    function alternar(){ab=!ab;linha.setAttribute("aria-expanded",String(ab));
      if(!det){det=h("div",{class:"oli-det"});
        famDetalhe(det,r,regs);
        if(r.valor&&r.tipo!=="medicacao"&&r.tipo!=="peso")det.appendChild(h("p",null,h("b",{text:(ti[3]||"Valor")+": "}),r.valor));
        if(r.detalhes)det.appendChild(h("p",{class:"famdet",text:r.detalhes}));
        var imgs=(r.arquivos||[]).filter(function(a){return ctx.urls&&ctx.urls[a.path]&&/^image\//.test(a.tipo)}).slice(0,4);
        if(imgs.length)det.appendChild(h("div",{class:"famarq"},imgs.map(function(a){return h("a",{href:ctx.urls[a.path],target:"_blank",rel:"noopener",title:a.nome},h("img",{src:ctx.urls[a.path],alt:a.nome,loading:"lazy"}))})));
        var ed=famBtn("sec","Editar"),ver=famBtn("ter","Ver completo");
        ed.onclick=function(){ctx.editar(r)};ver.onclick=function(){ctx.ver(r)};
        det.appendChild(h("div",{class:"vfil oli-acoes"},ed,ver));li.appendChild(det)}
      det.hidden=!ab}
    linha.onclick=alternar;linha.onkeydown=function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();alternar()}};
    return li}
  /* lista de atividades com um dia por bloco e "Ver mais": carrega aos poucos, sem pesar na abertura */
  function famAtivLista(lista,regs,ctx,passo,vazio){
    var box=h("div",{class:"oli-lista"}),mostrados=0,ult=null,ul=null,mais=h("div",{class:"vfil oli-mais"}),hoje=hojeISO();
    if(!lista.length){box.appendChild(h("p",{class:"empty",text:vazio}));return box}
    function mais20(){lista.slice(mostrados,mostrados+passo).forEach(function(r){
      if(r.data!==ult){ult=r.data;box.insertBefore(h("h3",{class:"dayh",text:famDiaTitulo(r.data,hoje)}),mais);ul=h("ul",{class:"rac-lista oli-dia"});box.insertBefore(ul,mais)}
      ul.appendChild(famAtivItem(r,regs,ctx))});
      mostrados=Math.min(lista.length,mostrados+passo);mais.innerHTML="";
      if(mostrados<lista.length){var b=famBtn("sec","Ver mais ("+(lista.length-mostrados)+" restantes)");b.onclick=mais20;mais.appendChild(b)}}
    box.appendChild(mais);mais20();return box}
  /* Início da Olivia: só a lista de atividades recentes, sem título nem atalhos (o "+ Adicionar registro" do topo da página já cobre o cadastro) */
  function famInicio(quem,regs,ctx){
    var atv=NUCLEO.famAtividades(regs,hojeISO()),box=h("div",{class:"stack faminicio"}),pa=h("div",{class:"rac-card rac-card--legado"});
    pa.appendChild(famAtivLista(atv,regs,ctx,20,"Ainda não há atividades. Use “+ Adicionar registro” para lançar a primeira."));box.appendChild(pa);
    return box}
  /* aba Remédios: administrações (o que foi dado) em cima, receitas e tratamentos (o que foi prescrito) embaixo */
  function famRemedios(quem,regs,ctx){
    var box=h("div",{class:"stack"}),ad=NUCLEO.famAdmins(regs),trat=famTratamentos(regs);
    if(FAM[quem].medicacao){
      var p=rkPainel("Administrações registradas","Cada dose dada é um registro próprio, com data, hora, quantidade e via.");
      var novo=famBtn("pri","💊 Registrar medicação");novo.onclick=function(){ctx.novo("medicacao")};p.appendChild(h("div",{class:"vfil oli-rapido"},novo));
      if(ad.length){var pm=NUCLEO.famAdminsPorMed(regs);
        p.appendChild(h("h3",{class:"dayh",text:"Por medicamento"}));
        p.appendChild(h("ul",{class:"wl denso oli-pormed"},pm.map(function(m){var u=m.ultimo,hr=NUCLEO.famHora(u);
          return h("li",null,h("span",{class:"grow"},h("b",{text:m.nome}),h("span",{class:"sub",text:"última em "+dataBR(u.data)+(hr?" às "+hr:"")+(NUCLEO.famDoseTxt(dadosDe(u).dose,dadosDe(u).unidade)?" · "+NUCLEO.famDoseTxt(dadosDe(u).dose,dadosDe(u).unidade):"")})),h("span",{class:"end",text:m.n+(m.n===1?" vez":" vezes")}))})));
        p.appendChild(h("h3",{class:"dayh",text:"Histórico"}));p.appendChild(famAtivLista(ad,regs,ctx,20,""))}
      else p.appendChild(h("p",{class:"empty",text:"Nenhuma medicação registrada ainda. Toque em “Registrar medicação” a cada dose dada."}));
      box.appendChild(p)}
    if(trat)box.appendChild(trat);
    else if(!FAM[quem].medicacao)box.appendChild(h("div",{class:"rac-card rac-card--legado"},h("p",{class:"empty",text:"Nenhuma receita ou tratamento registrado ainda."})));
    return box}

  /* Formulário de registro: tipo, data, título, valor, próxima data, detalhes e arquivos */
  function famForm(quem,reg,pronto,cancelar,tipoIni){
    var p=rkPainel(reg?"Editar registro":"Novo registro "+(ehVeic(quem)?"do ":"de ")+FAM[quem].n),f=h("div",{class:"wform"});
    var tipo=h("select",{"aria-label":"Tipo"},tiposDe(quem).filter(function(t){return (reg||t[0]!=="abastecimento")&&!(FAM[quem].bebe&&t[0]==="preventivo"&&!(reg&&reg.tipo==="preventivo"))&&(t[0]!=="medicacao"||FAM[quem].medicacao||(reg&&reg.tipo==="medicacao"))}).map(function(t){return h("option",{value:t[0],selected:(reg?reg.tipo:(tipoIni||(ehVeic(quem)?"revisao":"exame")))===t[0]?"":null,text:FAM[quem].bebe&&t[0]==="peso"?"Peso e medidas":t[1]})}));
    var data=h("input",{type:"date",value:reg?reg.data:hojeISO()}),titulo=h("input",{type:"text",value:reg?reg.titulo:""});
    var valor=h("input",{type:"text",value:reg&&reg.valor||""}),prox=h("input",{type:"date",value:reg&&reg.proxima||""});
    /* quanto custou (consulta, remédio, lata de fórmula, pacote de fraldas…): entra no quadro de gastos */
    var custoV=reg&&reg.dados&&typeof reg.dados.custo==="number"?reg.dados.custo:null;
    var custo=h("input",{type:"text",inputmode:"decimal",placeholder:"Ex.: 80,00",value:custoV!=null?custoV.toLocaleString("pt-BR",{minimumFractionDigits:2}):""});
    var det=h("textarea",{rows:"3",placeholder:"Contexto: como foi, o que o veterinário ou o pediatra disse, valores importantes…"});det.value=reg&&reg.detalhes||"";
    var arq=h("input",{type:"file",multiple:"",accept:"image/*,video/*,application/pdf"});
    var lValor=h("label",null,h("span"),valor),lProx=h("label",null,h("span"),prox);
    function ajustar(){var t=tipoInfo(tipo.value);titulo.placeholder=t[2]||"Título";lValor.firstChild.textContent=t[3]||"Valor (opcional)";lValor.hidden=!t[3]||tipo.value==="medicacao";
      lProx.firstChild.textContent=FAM[quem].docs?"Vence em (opcional)":/^(vacina|preventivo)$/.test(tipo.value)?"Próxima dose":"Retorno (opcional)";lProx.hidden=!FAM[quem].docs&&!/^(vacina|consulta|exame|preventivo|tratamento)$/.test(tipo.value)}
    tipo.addEventListener("change",ajustar);ajustar();
    f.appendChild(h("div",{class:"two"},h("label",null,"Tipo",tipo),h("label",null,"Data",data)));
    f.appendChild(h("label",null,"Título",titulo));
    f.appendChild(h("div",{class:"two"},lValor,lProx));
    /* Eddie: qualquer tipo de registro pode levar o peso do dia (opcional). Ele vira uma pesagem de verdade (tipo "peso"), que alimenta o quadro, o gráfico e o resumo de peso */
    var pesoDia=!!FAM[quem].pesoEmTodos,pesoAntigo=reg&&reg.dados&&reg.dados.pesoRegId||null,pv=reg&&reg.dados&&typeof reg.dados.peso==="number"?reg.dados.peso:null;
    var pesoI=h("input",{type:"text",inputmode:"decimal",placeholder:"Ex.: 12,5",value:pv!=null?String(pv).replace(".",","):""}),lPeso=h("label",null,"Peso do dia (kg, opcional)",pesoI);
    function ajustarPeso(){lPeso.hidden=tipo.value==="peso"}tipo.addEventListener("change",ajustarPeso);ajustarPeso();
    if(pesoDia)f.appendChild(lPeso);
    f.appendChild(h("label",null,"Quanto custou (R$, opcional)",custo));
    /* Olivia: comprimento e perímetro cefálico (cm) ficam em dados.altura e dados.cabeca do registro de peso, como os importados da OMS */
    var rdb=reg&&reg.dados||{},compI=h("input",{type:"text",inputmode:"decimal",placeholder:"Ex.: 61,5",value:typeof rdb.altura==="number"?String(rdb.altura).replace(".",","):""}),cabI=h("input",{type:"text",inputmode:"decimal",placeholder:"Ex.: 42",value:typeof rdb.cabeca==="number"?String(rdb.cabeca).replace(".",","):""});
    var lMed=h("div",{class:"two"},h("label",null,"Comprimento (cm, opcional)",compI),h("label",null,"Perímetro cefálico (cm, opcional)",cabI));
    function ajustarMed(){lMed.hidden=!(FAM[quem].bebe&&tipo.value==="peso")}tipo.addEventListener("change",ajustarMed);ajustarMed();
    if(FAM[quem].bebe)f.appendChild(lMed);
    /* Olivia: onde, lote e anotações da caderneta (vacina e consulta) e os dados que vieram da caderneta (nascimento e ficha), para corrigir o que estiver errado */
    var ondeI=h("input",{type:"text",placeholder:"Ex.: Posto de saúde, Vaccinate",value:rdb.clinica||""}),loteI=h("input",{type:"text",placeholder:"Ex.: ABXF46AB",value:rdb.lote||""}),notasI=h("input",{type:"text",placeholder:"Anotações da caderneta",value:rdb.notasCaderneta||""});
    var lOnde=h("label",null,"Onde foi (opcional)",ondeI),lLote=h("label",null,"Lote (opcional)",loteI),lNotas=h("label",null,"Anotações da caderneta (opcional)",notasI);
    function ajustarCad(){var b=!!FAM[quem].bebe;lOnde.hidden=!(b&&/^(vacina|consulta)$/.test(tipo.value));lLote.hidden=!(b&&tipo.value==="vacina");lNotas.hidden=!(b&&tipo.value==="consulta")}tipo.addEventListener("change",ajustarCad);ajustarCad();
    if(FAM[quem].bebe)[lOnde,lLote,lNotas].forEach(function(x){f.appendChild(x)});
    var ROT_CAD={hora:"Hora do nascimento (HH:MM)",hospital:"Hospital",peso:"Peso ao nascer (g)",comprimento:"Comprimento ao nascer (cm)",cabeca:"Perímetro cefálico ao nascer (cm)",apgar:"Apgar",prenatal:"Pré-natal",diagnosticos:"Ao nascer (diagnósticos)",internacao:"Internação",alta:"Data da alta (AAAA-MM-DD)",pesoAlta:"Peso na alta (g)",comprimentoAlta:"Comprimento na alta (cm)"},edGrupos=[];
    if(FAM[quem].bebe)[["nasc","Dados do nascimento e da alta"],["ficha","Ficha e documentos"]].forEach(function(g){var o=rdb[g[0]];if(!o||typeof o!=="object"||Array.isArray(o))return;
      var bloco=h("div",{class:"wform"},h("p",{class:"sub",text:g[1]+" (vieram da caderneta; corrija o que estiver errado)"})),campos=[];
      Object.keys(o).forEach(function(k){var v=o[k];if(v!==null&&typeof v==="object"||typeof v==="boolean")return;var rot=g[0]==="nasc"&&ROT_CAD[k]||k,inp=h("input",{type:"text",value:v==null?"":String(v).replace(".",typeof v==="number"?",":".")});campos.push({k:k,rot:rot,inp:inp,num:typeof v==="number"});bloco.appendChild(h("label",null,rot,inp))});
      if(campos.length){edGrupos.push({chave:g[0],campos:campos});f.appendChild(bloco)}});
    var rd=reg&&reg.dados||{},kmI=h("input",{type:"text",inputmode:"numeric",placeholder:"Ex.: 103372",value:rd.km!=null?String(rd.km):""}),pkI=h("input",{type:"text",inputmode:"numeric",placeholder:"Ex.: 108500",value:rd.proxKm!=null?String(rd.proxKm):""});
    if(ehVeic(quem))f.appendChild(h("div",{class:"two"},h("label",null,"Quilometragem (opcional)",kmI),h("label",null,"Próxima com quantos km (opcional)",pkI)));
    /* Medicação (Olivia): cada administração é um registro. Nome = título; hora, dose, unidade, via, motivo e origem da orientação ficam em dados (hora, dose, unidade, via, motivo, vet); valor guarda "dose unidade" para os cartões; as observações são os detalhes */
    var UNID_MED=["ml","gotas","comprimido","aplicação","mg","sachê","jato","outra"],VIAS_MED=["","Oral","Retal","Tópica (pele)","Inalatória (nebulização)","Injetável","Nasal","Ocular","Auricular","Outra"],dm0=reg&&reg.dados||{};
    var horaI=h("input",{type:"time",value:dm0.hora||(!reg?new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):"")}),doseI=h("input",{type:"text",inputmode:"decimal",placeholder:"Ex.: 2,5",value:dm0.dose!=null?String(dm0.dose).replace(".",","):""});
    var uniSel=h("select",{"aria-label":"Unidade"},UNID_MED.map(function(u){return h("option",{value:u,text:u==="outra"?"outra…":u})})),uniOut=h("input",{type:"text",placeholder:"Qual unidade?",value:""});
    if(dm0.unidade){if(UNID_MED.indexOf(dm0.unidade)>=0)uniSel.value=dm0.unidade;else{uniSel.value="outra";uniOut.value=dm0.unidade}}else uniSel.value="ml";
    var viaSel=h("select",{"aria-label":"Via de administração"},VIAS_MED.map(function(v){return h("option",{value:v,text:v||"Não informada"})})),viaOut=h("input",{type:"text",placeholder:"Qual via?",value:""});
    if(dm0.via){if(VIAS_MED.indexOf(dm0.via)>=0)viaSel.value=dm0.via;else{viaSel.value="Outra";viaOut.value=dm0.via}}
    var motI=h("input",{type:"text",placeholder:"Ex.: febre, cólica, refluxo",value:dm0.motivo||""}),orgI=h("input",{type:"text",placeholder:"Ex.: Dra. Ana (pediatra), bula, farmácia",value:dm0.vet||""});
    var lMedHora=h("div",{class:"two"},h("label",null,"Horário da administração",horaI),h("label",null,"Dose ou quantidade",doseI)),
      lUniOut=h("label",null,"Outra unidade",uniOut),lViaOut=h("label",null,"Outra via",viaOut),lMedUni=h("div",{class:"two"},h("label",null,"Unidade",uniSel),lUniOut),
      lMedVia=h("div",{class:"two"},h("label",null,"Via de administração",viaSel),lViaOut),
      lMedMot=h("div",{class:"two"},h("label",null,"Motivo ou finalidade",motI),h("label",null,"Quem orientou (opcional)",orgI)),blocoMed=[lMedHora,lMedUni,lMedVia,lMedMot];
    function ajustarOutros(){lUniOut.hidden=uniSel.value!=="outra";lViaOut.hidden=viaSel.value!=="Outra"}
    uniSel.addEventListener("change",ajustarOutros);viaSel.addEventListener("change",ajustarOutros);
    function ajustarMedicacao(){var m=tipo.value==="medicacao";blocoMed.forEach(function(x){x.hidden=!m});if(m)ajustarOutros();
      det.placeholder=m?"Ex.: como ela reagiu, se cuspiu, intervalo até a próxima dose…":"Contexto: como foi, o que o veterinário ou o pediatra disse, valores importantes…";lDet.firstChild.textContent=m?"Observações":"Detalhes"}
    var lDet=h("label",null,h("span",{text:"Detalhes"}),det);
    tipo.addEventListener("change",ajustarMedicacao);
    blocoMed.forEach(function(x){f.appendChild(x)});ajustarMedicacao();
    f.appendChild(lDet);
    f.appendChild(h("label",null,reg&&(reg.arquivos||[]).length?"Mais arquivos (fotos, PDFs, vídeos de até 50 MB)":"Arquivos (fotos, PDFs, vídeos de até 50 MB)",arq));
    var st=h("p",{class:"sub",role:"status"}),salvar=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Salvar"}),canc=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Cancelar"});
    /* Central de Ações do + (21/12/2026): registro NOVO guarda rascunho neste aparelho (js/rascunho.js), como o abastecimento: se o iPhone recarregar o app com a câmera ou a galeria abertas,
       o formulário volta com o que foi preenchido e as fotos escolhidas. Sai com o Salvar confirmado ou com Cancelar. */
    var rasc=!reg&&typeof RACrascunho!=="undefined"?RACrascunho.ligar("fam:novo:"+quem,{raiz:f,campos:{tipo:tipo,data:data,titulo:titulo,valor:valor,prox:prox,custo:custo,det:det},arquivos:{arq:arq},
      aplicar:function(){try{tipo.dispatchEvent(new Event("change"))}catch(e){}},aviso:f}):null;
    function arquivosEscolhidos(){return rasc?rasc.arquivos("arq"):[].slice.call(arq.files||[])}
    canc.onclick=function(){if(rasc)rasc.limpar();cancelar()};
    salvar.onclick=function(){
      if(!titulo.value.trim()){st.textContent="Escreva um título.";titulo.focus();return}
      if(!data.value){st.textContent="Escolha a data.";return}
      salvar.disabled=true;st.textContent="Salvando…";
      var dados={quem:quem,tipo:tipo.value,data:data.value,titulo:titulo.value.trim(),valor:valor.value.trim()||null,proxima:lProx.hidden?null:(prox.value||null),detalhes:det.value.trim()||null};
      /* preserva metadados de ciclo de vida ao editar um registro existente */
      if(reg&&reg.dados)dados.dados=Object.assign({},reg.dados);
      var cv=custo.value.trim().replace(/[R$\s]/g,""),cn=cv?parseFloat(/,/.test(cv)?cv.replace(/\./g,"").replace(",","."):cv):null;
      if(cv&&!(cn>=0)){st.textContent="O valor precisa ser um número, como 80,00.";salvar.disabled=false;return}
      if(cn!=null||(reg&&reg.dados&&reg.dados.custo!=null)){var dd0=Object.assign({},reg&&reg.dados||{});
        if(cn!=null){dd0.custo=Math.round(cn*100)/100;if(!dd0.itensCusto||dd0.itensCusto.length<2)dd0.itensCusto=[[titulo.value.trim(),dd0.custo]]}else{delete dd0.custo;delete dd0.itensCusto}
        dados.dados=dd0}
      if(FAM[quem].bebe&&(/^(vacina|consulta)$/.test(tipo.value)||edGrupos.length)){var dc=Object.assign({},dados.dados||reg&&reg.dados||{}),errC=null;
        if(/^(vacina|consulta)$/.test(tipo.value))[["clinica",ondeI],["lote",loteI],["notasCaderneta",notasI]].forEach(function(x){if(x[0]==="lote"&&tipo.value!=="vacina")return;if(x[0]==="notasCaderneta"&&tipo.value!=="consulta")return;var tx=x[1].value.trim();if(tx)dc[x[0]]=tx;else delete dc[x[0]]});
        edGrupos.forEach(function(g){var o=Object.assign({},dc[g.chave]||{});g.campos.forEach(function(c){var tx=c.inp.value.trim();if(!tx){delete o[c.k];return}
          if(c.num){var n=parseFloat(tx.replace(",","."));if(!/^-?\d+([.,]\d+)?$/.test(tx)||!isFinite(n)){errC=errC||"“"+c.rot+"” precisa ser um número.";return}o[c.k]=n}else o[c.k]=tx});dc[g.chave]=o});
        if(errC){st.textContent=errC;salvar.disabled=false;return}
        dados.dados=dc}
      if(FAM[quem].bebe&&tipo.value==="peso"){var db=Object.assign({},dados.dados||reg&&reg.dados||{}),errM=null,algum=!!valor.value.trim();
        [["altura",compI,20,130,"O comprimento"],["cabeca",cabI,20,60,"O perímetro cefálico"]].forEach(function(x){var tx=x[1].value.trim().replace(",",".");
          if(!tx){delete db[x[0]];return}var n=parseFloat(tx);if(!/^\d+(\.\d+)?$/.test(tx)||!(n>=x[2]&&n<=x[3])){errM=errM||x[4]+" deve ser um número entre "+x[2]+" e "+x[3]+" cm.";return}db[x[0]]=Math.round(n*10)/10;algum=true});
        if(errM){st.textContent=errM;salvar.disabled=false;return}
        if(!algum){st.textContent="Informe o peso, o comprimento ou o perímetro cefálico.";salvar.disabled=false;return}
        dados.dados=db}
      if(tipo.value==="medicacao"){var dmz=Object.assign({},dados.dados||reg&&reg.dados||{}),dtx=doseI.value.trim().replace(/\s+/g," "),errMed=null;
        if(dtx&&!/^\d+([.,]\d+)?$/.test(dtx)&&!/^\d+\/\d+$/.test(dtx)){errMed="A dose precisa ser um número, como 2,5 ou 1/2.";}
        var uni=uniSel.value==="outra"?uniOut.value.trim():uniSel.value,via=viaSel.value==="Outra"?viaOut.value.trim():viaSel.value;
        if(uniSel.value==="outra"&&!uni&&dtx)errMed=errMed||"Diga qual é a unidade.";
        if(viaSel.value==="Outra"&&!via)errMed=errMed||"Diga qual é a via.";
        if(errMed){st.textContent=errMed;salvar.disabled=false;return}
        var dnum=/^\d+([.,]\d+)?$/.test(dtx)?parseFloat(dtx.replace(",",".")):dtx;
        [["hora",horaI.value||""],["dose",dtx?dnum:""],["unidade",dtx?uni:""],["via",via],["motivo",motI.value.trim()],["vet",orgI.value.trim()]].forEach(function(x){if(x[1]!==""&&x[1]!=null)dmz[x[0]]=x[1];else delete dmz[x[0]]});
        dados.dados=dmz;dados.valor=NUCLEO.famDoseTxt(dtx?dnum:"",dtx?uni:"")||null;dados.proxima=null}
      var pesoKg=null;
      if(pesoDia){var dpz=Object.assign({},dados.dados||reg&&reg.dados||{}),ptx=pesoI.value.trim().replace(",",".");
        if(tipo.value!=="peso"&&ptx){pesoKg=/^\d+(\.\d+)?$/.test(ptx)?parseFloat(ptx):NaN;
          if(!(pesoKg>=0.1&&pesoKg<=150)){st.textContent="O peso precisa ser um número em kg, como 12,5.";salvar.disabled=false;return}
          pesoKg=Math.round(pesoKg*100)/100;dpz.peso=pesoKg}
        else{delete dpz.peso;delete dpz.pesoRegId}
        dados.dados=dpz}
      if(ehVeic(quem)){var dv=Object.assign({},dados.dados||reg&&reg.dados||{});
        [["km",kmI],["proxKm",pkI]].forEach(function(x){var v=parseInt(x[1].value.replace(/\D/g,""),10);if(v>0)dv[x[0]]=v;else delete dv[x[0]]});
        dados.dados=dv}
      var passo=reg?SB.from("registros").update(dados).eq("id",reg.id).select("id,arquivos").single():SB.from("registros").insert(dados).select("id,arquivos").single();
      /* a pesagem acompanha o registro: cria, atualiza ou apaga a pesagem ligada a ele (dados.pesoDe), sem mexer em nenhum outro registro de peso */
      function sincronizarPeso(row){
        if(!pesoDia)return Promise.resolve();
        if(pesoKg==null)return pesoAntigo?SB.from("registros").delete().eq("id",pesoAntigo).then(sbOk):Promise.resolve();
        var pf={quem:quem,tipo:"peso",data:data.value,titulo:"Pesagem ("+String(tipoInfo(tipo.value)[1]).toLowerCase()+")",valor:String(pesoKg).replace(".",","),dados:{pesoDe:row.id}};
        if(pesoAntigo)return SB.from("registros").update(pf).eq("id",pesoAntigo).then(sbOk);
        return SB.from("registros").insert(pf).select("id").single().then(sbOk).then(function(c){
          var dl=Object.assign({},dados.dados||{});dl.pesoRegId=c.id;return SB.from("registros").update({dados:dl}).eq("id",row.id).then(sbOk)})}
      passo.then(sbOk).then(function(row){return sincronizarPeso(row).then(function(){return row})}).then(function(row){
        var fs=arquivosEscolhidos();if(!fs.length)return;
        return enviarArquivos(quem,row.id,fs,function(t){st.textContent=t}).then(function(novos){
          return SB.from("registros").update({arquivos:(row.arquivos||[]).concat(novos)}).eq("id",row.id).then(sbOk)})
      }).then(function(){if(rasc)rasc.limpar();pronto()}).catch(function(e){salvar.disabled=false;st.textContent="Não consegui salvar: "+e.message})};
    f.appendChild(h("div",{class:"vfil"},salvar,canc));f.appendChild(st);
    p.appendChild(f);return p}
