/* Dia a Dia RAC — Remédios em casa (12/12/2026; docs/remedios.md). Dono e casa: a Fernanda vê e cadastra (decisão do dono). Estoque de remédios
   com validade, para quem é, onde está guardado e foto da caixa. Tabela medicamentos (supabase/090_medicamentos.sql, RLS da casa), fotos no balde
   "familia" (pasta medicamentos/<id>, mesmo envio da Família: enviarArquivos), regras em NUCLEO.med*. As validades entram na Agenda
   (NUCLEO.medAgenda), nos Sinais (casa.remedio_vence) e no resumo da manhã do dono e da casa (supabase/functions/garmin/remedios.ts). */
  var RMD={raiz:null,itens:null,erro:null,filtro:"todos",form:null,msg:null,urls:{},salvando:false};
  var RMD_SELO={vencido:["erro","Vencido"],vence:["aviso",""],ok:["ok","Na validade"],sem:["neutro","Sem validade"]};
  function rmdQuem(k){return NUCLEO.medRotulo(NUCLEO.MED_QUEM,k)||"Casa (todos)"}
  function rmdSeloTexto(v){if(v.estado!=="vence")return RMD_SELO[v.estado][1];return v.dias===0?"Vence hoje":v.dias===1?"Vence amanhã":"Vence em "+v.dias+" dias"}

  function renderRemedios(filtro){var root=$("#remedios-view");root.innerHTML="";RMD.raiz=root;RMD.form=null;RMD.msg=null;
    RMD.filtro=/^(todos|vencendo|arquivados|casa|rayner|fernanda|olivia|eddie)$/.test(filtro||"")?filtro:"todos";
    var novo=rkBtn("pri","+ Novo remédio");novo.onclick=function(){rmdAbrirForm({})};
    root.appendChild(h("div",{class:"cx rmd"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Remédios em casa"}),
      h("p",{class:"rh-hero-data",text:"O que tem em casa, para quem é, onde está e até quando vale. O RAC avisa 30 dias antes de vencer."})),h("div",{class:"wk-barra"},novo)),
      h("div",{class:"cx-corpo stack"})));
    rmdCarregar();if((typeof capTomar==="function"?capTomar("remedios"):null)==="novo"||typeof RACrascunho!=="undefined"&&RACrascunho.existe("rmd:novo"))rmdAbrirForm({})}   /* Central de Ações do +: "Novo remédio" */
  function rmdAbrirForm(m){RMD.form=m;RMD.msg=null;rmdDesenhar();var c=RMD.raiz&&RMD.raiz.querySelector(".rmd-form input");if(c){c.focus();if(c.scrollIntoView)c.scrollIntoView({block:"center"})}}

  function rmdCarregar(){var corpo=RMD.raiz&&RMD.raiz.querySelector(".cx-corpo");if(!corpo)return;
    if(RMD.itens==null){corpo.innerHTML="";corpo.appendChild(rkEstado("carregando","Lendo os remédios da casa…"))}
    SB.from("medicamentos").select("id,nome,quem,apresentacao,concentracao,validade,quantidade,local,observacao,situacao,aberto_em,descartado_em,arquivos,atualizado_em")
      .order("nome").then(sbOk).then(function(l){RMD.itens=l||[];RMD.erro=null;rmdFotos();rmdDesenhar()},function(e){logErro("remedios",e);RMD.erro=String(e&&e.message||e);rmdDesenhar()})}
  /* fotos das caixas: links assinados por 1 hora, pedidos de uma vez */
  function rmdFotos(){var p=[];(RMD.itens||[]).forEach(function(m){(m.arquivos||[]).forEach(function(a){if(a&&a.path&&!RMD.urls[a.path])p.push(a.path)})});
    if(!p.length)return;
    try{SB.storage.from("familia").createSignedUrls(p,3600).then(function(r){(r.data||[]).forEach(function(x){if(x.signedUrl)RMD.urls[x.path]=x.signedUrl});rmdDesenhar()},function(e){logErro("remedios",e)})}catch(e){logErro("remedios",e)}}

  function rmdDesenhar(){var corpo=RMD.raiz&&RMD.raiz.querySelector(".cx-corpo");if(!corpo)return;corpo.innerHTML="";var hoje=hojeISO();
    if(RMD.msg){corpo.appendChild(rkAlerta(RMD.msg.tipo,RMD.msg.titulo,RMD.msg.texto||"",RMD.msg.acao||null));RMD.msg=null}
    if(RMD.erro&&RMD.itens==null){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){RMD.erro=null;rmdCarregar()};
      corpo.appendChild(rkEstado("erro","Não consegui ler os remédios agora ("+RMD.erro.slice(0,80)+"). Confira a internet e tente de novo.",t));return}
    if(RMD.itens==null){corpo.appendChild(rkEstado("carregando","Lendo os remédios da casa…"));return}
    if(RMD.form)corpo.appendChild(rmdForm(RMD.form));
    var c=NUCLEO.medContagem(RMD.itens,hoje),arq=RMD.itens.filter(function(m){return !NUCLEO.medAtivo(m)}).length;
    corpo.appendChild(h("div",{class:"rac-grade rmd-kpis"},
      rkKpi({rotulo:"Em casa",valor:String(c.total),acao:rmdFiltrarKpi("todos"),alvo:".rmd-filtros",apoio:c.total===1?"remédio guardado ou em uso":"remédios guardados ou em uso"}),
      rkKpi({rotulo:"Vencidos",valor:String(c.vencidos),sec:true,acao:rmdFiltrarKpi("vencendo"),alvo:['.rmd-lista li[data-estado="vencido"]',".rmd-filtros"],alerta:c.vencidos>0,apoio:c.vencidos?"descarte ou reponha":"nenhum vencido"}),
      rkKpi({rotulo:"Vencem em 30 dias",valor:String(c.vencem),sec:true,acao:rmdFiltrarKpi("vencendo"),alvo:['.rmd-lista li[data-estado="vence"]',".rmd-filtros"],apoio:c.vencem?"veja abaixo":"nenhum perto de vencer"})));
    if(!RMD.itens.length){var pri=rkBtn("pri","+ Cadastrar o primeiro remédio");pri.onclick=function(){rmdAbrirForm({})};
      corpo.appendChild(rkEstado("vazio","Nenhum remédio cadastrado ainda. Cadastre o que tem em casa, com a validade e uma foto da caixa: o RAC avisa antes de vencer.",pri));return}
    corpo.appendChild(rmdFiltros(c,arq));
    var f=RMD.filtro,l=NUCLEO.medLista(RMD.itens,{quem:/^(casa|rayner|fernanda|olivia|eddie)$/.test(f)?f:null,vencendo:f==="vencendo",arquivados:f==="arquivados"},hoje);
    corpo.appendChild(l.length?rmdLista(l):rkEstado("vazio",f==="vencendo"?"Nenhum remédio vencido ou perto de vencer. Tudo em dia.":f==="arquivados"?"Nada acabou nem foi descartado ainda.":"Nenhum remédio neste filtro."))}

  /* o quadro aplica o filtro dele (o mesmo dos chips) antes de rolar até a lista */
  function rmdFiltrarKpi(k){return function(){if(RMD.filtro===k)return;RMD.filtro=k;RMD.form=null;history.replaceState(null,"",k==="todos"?"#remedios":"#remedios/"+k);rmdDesenhar()}}
  function rmdFiltros(c,arq){var nav=h("div",{class:"rmd-filtros",role:"group","aria-label":"Filtrar remédios"});
    function chip(k,rot,n){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":RMD.filtro===k?"true":"false"},rot+(n!=null?" ("+n+")":""));
      b.onclick=function(){RMD.filtro=k;RMD.form=null;history.replaceState(null,"",k==="todos"?"#remedios":"#remedios/"+k);rmdDesenhar()};nav.appendChild(b)}
    chip("todos","Todos",c.total);chip("vencendo","Vencendo",c.vencidos+c.vencem);
    NUCLEO.MED_QUEM.forEach(function(q){if(c.porQuem[q[0]])chip(q[0],q[0]==="casa"?"Casa":q[1],c.porQuem[q[0]])});
    if(arq)chip("arquivados","Acabou ou descartado",arq);
    return nav}

  function rmdLista(l){var ul=h("ul",{class:"rac-lista rmd-lista"});
    l.forEach(function(x){var m=x.m,v=x.val,s=RMD_SELO[v.estado],ap=NUCLEO.medRotulo(NUCLEO.MED_APRES,m.apresentacao),foto=(m.arquivos||[])[0],url=foto&&RMD.urls[foto.path];
      var ed=rkBtn("ter","Editar",{"aria-label":"Editar "+m.nome});ed.onclick=function(){rmdAbrirForm(m)};
      var desc=[rmdQuem(m.quem),[ap,m.concentracao].filter(Boolean).join(" "),m.quantidade,m.local?"em "+m.local:""].filter(Boolean).join(" · ");
      var arq=!NUCLEO.medAtivo(m),quando=arq?(m.situacao==="descartado"?"descartado em "+dataBR(String(m.descartado_em).slice(0,10)):"acabou"):m.validade?"validade "+dataBR(m.validade):"validade não informada";
      ul.appendChild(h("li",{"data-estado":arq?"arquivado":v.estado},h("div",{class:"rmd-linha"},
        url?h("a",{class:"rmd-foto",href:url,target:"_blank",rel:"noopener","aria-label":"Foto de "+m.nome},h("img",{src:url,alt:"",loading:"lazy"})):h("span",{class:"rmd-foto rmd-foto--vazia","aria-hidden":"true"},"💊"),
        h("span",{class:"rmd-corpo"},h("b",{class:"rac-t-cartao",text:m.nome}),h("span",{class:"rac-t-sec",text:desc}),h("span",{class:"rac-t-sec",text:quando+(m.situacao==="em_uso"?" · em uso":"")})),
        h("span",{class:"rmd-acao"},arq?rkSelo("neutro",NUCLEO.medRotulo(NUCLEO.MED_SITUACOES,m.situacao)):rkSelo(s[0],rmdSeloTexto(v)),ed))))});
    return ul}

  /* cadastro e edição. Gravação direta na tabela (RLS da casa); a foto sobe antes, para a pasta do id do remédio */
  function rmdForm(m){var novo=!m.id,ids={n:"rmd-nome",q:"rmd-quem",a:"rmd-apres",c:"rmd-conc",v:"rmd-val",qt:"rmd-qtd",l:"rmd-local",o:"rmd-obs",s:"rmd-sit",f:"rmd-foto"};
    function inp(id,tipo,max,ph,val){var e=h("input",{class:"rac-campo-entrada",id:id,type:tipo,autocomplete:"off"});if(max)e.setAttribute("maxlength",max);if(ph)e.setAttribute("placeholder",ph);e.value=val||"";return e}
    function sel(id,lista,val,vazio){var e=h("select",{class:"rac-campo-entrada",id:id},vazio?h("option",{value:"",text:vazio}):null,lista.map(function(x){var o=h("option",{value:x[0],text:x[1]});if(x[0]===val)o.selected=true;return o}));return e}
    function campo(rot,el,id,ajuda){return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,ajuda?h("span",{class:"rac-campo-ajuda",id:id+"-aj",text:ajuda}):null)}
    var nome=inp(ids.n,"text","120","Ex.: Dipirona",m.nome),quem=sel(ids.q,NUCLEO.MED_QUEM,m.quem||"casa"),apres=sel(ids.a,NUCLEO.MED_APRES,m.apresentacao,"Não informar"),
      conc=inp(ids.c,"text","60","Ex.: 500 mg/ml",m.concentracao),val=inp(ids.v,"date",null,null,m.validade),qtd=inp(ids.qt,"text","40","Ex.: 1 caixa, meio frasco",m.quantidade),
      local=inp(ids.l,"text","80","Ex.: armário do banheiro",m.local),sit=sel(ids.s,NUCLEO.MED_SITUACOES,m.situacao||"guardado"),
      obs=h("textarea",{class:"rac-campo-entrada",id:ids.o,maxlength:"500",rows:"2",placeholder:"Ex.: receita do pediatra, dar com comida"}),
      foto=h("input",{class:"rac-campo-entrada",id:ids.f,type:"file",accept:"image/*"}),status=h("p",{class:"rac-t-sec rmd-status","aria-live":"polite"});
    obs.value=m.observacao||"";
    var cN=campo("Nome do remédio",nome,ids.n,null),cV=campo("Validade",val,ids.v,"Está na caixa ou no frasco. Sem validade, o RAC não avisa.");
    var salvar=rkBtn("pri",novo?"Cadastrar remédio":"Salvar"),canc=rkBtn("ter","Cancelar"),extra=[];
    canc.onclick=function(){if(rasc)rasc.limpar();RMD.form=null;rmdDesenhar()};
    salvar.onclick=function(){if(RMD.salvando)return;
      if(!nome.value.trim()){cN.classList.add("rac-campo--erro");nome.setAttribute("aria-invalid","true");
        var a=cN.querySelector(".rac-campo-ajuda")||cN.appendChild(h("span",{class:"rac-campo-ajuda",id:ids.n+"-aj"}));a.textContent="✗ Escreva o nome do remédio.";nome.setAttribute("aria-describedby",a.id);nome.focus();return}
      var reg=NUCLEO.medRegistro({nome:nome.value,quem:quem.value,apresentacao:apres.value,concentracao:conc.value,validade:val.value,quantidade:qtd.value,local:local.value,
        observacao:obs.value,situacao:sit.value,aberto_em:m.aberto_em||(sit.value==="em_uso"&&m.situacao!=="em_uso"?hojeISO():null),descartado_em:m.situacao==="descartado"?m.descartado_em:null});
      rmdGravar(m,reg,rasc?rasc.arquivos("foto"):foto.files,status,novo?"Remédio cadastrado: "+reg.nome+".":"Remédio atualizado: "+reg.nome+".",salvar)};
    if(!novo){
      if(NUCLEO.medAtivo(m)){var acab=rkBtn("sec","Acabou"),desc=rkBtn("sec","Descartei");
        acab.onclick=function(){rmdSituacao(m,"acabou",m.nome+" marcado como acabou: saiu dos avisos.",true)};
        desc.onclick=function(){rmdSituacao(m,"descartado",m.nome+" descartado: saiu dos avisos.")};extra.push(acab,desc)}
      else{var vol=rkBtn("sec","Voltou para casa");vol.onclick=function(){rmdSituacao(m,"guardado",m.nome+" de volta à lista.")};extra.push(vol)}
      var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar "+m.nome+"? Use só para cadastro errado; para o que acabou, use Acabou ou Descartei."))return;rmdApagar(m)};extra.push(ap)}
    var f=h("form",{class:"rmd-form stack","aria-label":novo?"Novo remédio":"Editar remédio"},cN,
      h("div",{class:"rmd-par"},campo("Para quem",quem,ids.q,null),campo("Apresentação",apres,ids.a,null)),
      h("div",{class:"rmd-par"},campo("Concentração (opcional)",conc,ids.c,null),cV),
      h("div",{class:"rmd-par"},campo("Quantidade (opcional)",qtd,ids.qt,null),campo("Onde fica (opcional)",local,ids.l,null)),
      h("div",{class:"rmd-par"},campo("Situação",sit,ids.s,null),campo((m.arquivos||[]).length?"Trocar a foto da caixa":"Foto da caixa (opcional)",foto,ids.f,"Ajuda a achar o remédio e a conferir a validade.")),
      campo("Observação (opcional)",obs,ids.o,null),status,h("div",{class:"rmd-acoes"},salvar,canc,extra));
    f.onsubmit=function(e){e.preventDefault();salvar.click()};
    /* Central de Ações do + (21/12/2026): remédio NOVO guarda rascunho neste aparelho (js/rascunho.js); a foto da caixa abre a câmera e o iPhone pode recarregar o app */
    var rasc=novo&&typeof RACrascunho!=="undefined"?RACrascunho.ligar("rmd:novo",{raiz:f,campos:{nome:nome,quem:quem,apres:apres,conc:conc,val:val,qtd:qtd,local:local,sit:sit,obs:obs},arquivos:{foto:foto},aviso:f}):null;
    RMD.rasc=rasc;
    return rkCard(novo?"Novo remédio":"Editar "+m.nome,f,{classe:"rmd-form-card"})}

  function rmdFalhou(e,status,botao){RMD.salvando=false;if(botao)botao.disabled=false;logErro("remedios",e);status.textContent="";
    RMD.msg={tipo:"aviso",titulo:"Não salvou",texto:String(e&&e.message||e).slice(0,140)};rmdDesenhar()}
  function rmdGravar(m,reg,files,status,okTexto,botao){RMD.salvando=true;botao.disabled=true;status.textContent="Salvando…";
    var id=m.id||(window.crypto&&crypto.randomUUID?crypto.randomUUID():null);
    var pFoto=files&&files.length&&id?enviarArquivos("medicamentos",id,[files[0]],function(t){status.textContent=t}):Promise.resolve(null);
    pFoto.then(function(arqs){if(arqs)reg.arquivos=arqs;
      if(m.id)return SB.from("medicamentos").update(reg).eq("id",m.id).then(sbOk);
      if(id)reg.id=id;return SB.from("medicamentos").insert(reg).then(sbOk)})
    .then(function(){RMD.salvando=false;RMD.form=null;if(!m.id&&RMD.rasc){RMD.rasc.limpar();RMD.rasc=null}RMD.msg={tipo:"ok",titulo:okTexto};rmdCarregar()},function(e){rmdFalhou(e,status,botao)})}
  function rmdSituacao(m,sit,okTexto,repor){var o={};Object.keys(m).forEach(function(k){o[k]=m[k]});o.situacao=sit;o.descartado_em=null;
    var reg=NUCLEO.medRegistro(o);SB.from("medicamentos").update({situacao:reg.situacao,descartado_em:reg.descartado_em}).eq("id",m.id).then(sbOk)
      .then(function(){return repor?rmdRepor(m).then(null,function(e){logErro("remedios (lista)",e);return null}):null})
      .then(function(id){RMD.form=null;RMD.msg={tipo:"ok",titulo:okTexto};if(id)rmdReporAviso(m,id);rmdCarregar()},function(e){logErro("remedios",e);RMD.msg={tipo:"aviso",titulo:"Não salvou",texto:String(e&&e.message||e).slice(0,140)};rmdDesenhar()})}
  /* Lote 5 da auditoria (20/12/2026): "Acabou" e não sobrou outra caixa boa em casa → o remédio entra na Lista de compras (regra exata, NUCLEO.remediosParaRepor),
     com Desfazer no aviso. Já aberto na Lista não entra de novo. Dono e casa (a Lista e os remédios são da casa). Devolve o id do item ou null. */
  function rmdRepor(m){var hoje=hojeISO(),agora=new Date().toISOString(),k=NUCLEO.chaveProduto(m.nome);
    var meds=(RMD.itens||[]).map(function(x){if(x.id!==m.id)return x;var o={};Object.keys(x).forEach(function(c){o[c]=x[c]});o.situacao="acabou";o.atualizado_em=agora;return o});
    return SB.from("lista").select("item").eq("tipo","compra").eq("feito",false).then(sbOk).then(function(ab){
      if(!NUCLEO.remediosParaRepor(meds,hoje,ab||[]).some(function(x){return x.chave===k}))return null;
      var id=novoId();return SB.from("lista").insert({id:id,tipo:"compra",item:String(m.nome).slice(0,200)}).then(sbOk).then(function(){return id})})}
  function rmdReporAviso(m,id){var des=rkBtn("sec","Desfazer",{"aria-label":"Tirar "+m.nome+" da Lista de compras"});
    RMD.msg.texto="Não há outra caixa em casa: entrou na Lista de compras.";RMD.msg.acao=des;
    des.onclick=function(){des.disabled=true;SB.from("lista").delete().eq("id",id).then(sbOk).then(function(){RMD.msg={tipo:"info",titulo:m.nome+" saiu da Lista de compras."};rmdDesenhar()},
      function(e){des.disabled=false;logErro("remedios (lista)",e)})}}
  function rmdApagar(m){SB.from("medicamentos").delete().eq("id",m.id).then(sbOk).then(function(){
      var p=(m.arquivos||[]).map(function(a){return a.path}).filter(Boolean);if(p.length)SB.storage.from("familia").remove(p).then(null,function(e){logErro("remedios",e)});
      RMD.form=null;RMD.msg={tipo:"ok",titulo:"Apagado: "+m.nome+"."};rmdCarregar()},function(e){logErro("remedios",e);RMD.msg={tipo:"aviso",titulo:"Não apagou",texto:String(e&&e.message||e).slice(0,140)};rmdDesenhar()})}
