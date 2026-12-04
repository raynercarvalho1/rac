/* Dia a Dia RAC — protótipos RAC Tech (docs/rac-tech-identidade-visual.md; prancha aprovada pelo dono em 04/12/2026). Módulo carregado sob demanda pela página
   interna #componentes (só do dono): #componentes/rac-tech/<área> desenha, dentro do shell real, o protótipo navegável de uma das 10 áreas da prancha
   (Hoje, Agenda, Compras, Finanças, Saúde, Minha Casa, Memórias, Inbox, Notícias, Menu e busca). TODO dado aqui é de DEMONSTRAÇÃO e aparece marcado como tal:
   nada é lido nem gravado no banco, nenhuma IA é chamada, nenhum outro módulo depende deste. As interações (abas, calendário, filtros, marcar, busca do menu)
   funcionam só na memória da página. O visual vem de css/rac-tech.css (seção 5); as telas reais migram uma a uma (o RAC Hoje é o piloto real). */
  var RTP_AREAS=[["hoje","RAC Hoje"],["agenda","Agenda"],["compras","Central de Compras"],["financas","Finanças"],["saude","Saúde"],["casa","Minha Casa"],["memorias","Memórias"],["inbox","Inbox"],["noticias","Notícias"],["menu","Menu e busca"]];
  function rtpSvg(d,extra){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'+(extra||"")+">"+d+"</svg>"}
  var RTP_ICO={
    casa:rtpSvg('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>'),
    agenda:rtpSvg('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    carrinho:rtpSvg('<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/>'),
    financas:rtpSvg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    moedas:rtpSvg('<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6"/>'),
    coracao:rtpSvg('<path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.6l8.8-8.6a5.2 5.2 0 0 0 0-7.4z"/>'),
    camadas:rtpSvg('<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="m2.5 12.5 9.5 5 9.5-5M2.5 17l9.5 5 9.5-5"/>'),
    inbox:rtpSvg('<path d="M3 13l2.5-7a2 2 0 0 1 1.9-1.3h9.2A2 2 0 0 1 18.5 6L21 13"/><path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5l-1.5 2.5h-3L8 13z"/>'),
    jornal:rtpSvg('<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5M8 16h3"/>'),
    mais:rtpSvg('<path d="M12 5v14M5 12h14"/>'),
    busca:rtpSvg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    sino:rtpSvg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
    esq:rtpSvg('<path d="m15 6-6 6 6 6"/>'),dir:rtpSvg('<path d="m9 6 6 6-6 6"/>'),
    pilula:rtpSvg('<path d="M10.5 20.5a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7z"/><path d="m8.5 8.5 7 7"/>'),
    pontos:rtpSvg('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
    chave:rtpSvg('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'),
    grade:rtpSvg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    documento:rtpSvg('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>'),
    haltere:rtpSvg('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
    balanca:rtpSvg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a5 5 0 0 1 7 0L13 12"/>'),
    lua:rtpSvg('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
    marcador:rtpSvg('<path d="M6 3.5h12v17l-6-4-6 4z"/>'),
    sobe:rtpSvg('<path d="M7 17 17 7M9 7h8v8"/>'),
    nota:rtpSvg('<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    treino:rtpSvg('<path d="M3.5 12h4l2-3 3 6 2-3h6"/>')};
  function rtpIco(nome,tom){var s=h("span",{class:"rtp-ico","aria-hidden":"true"});if(tom)s.setAttribute("data-tom",tom);s.innerHTML=RTP_ICO[nome]||"";return s}
  function rtpHtml(tag,attrs,html){var e=h(tag,attrs);e.innerHTML=html;return e}
  function rtpCab(sobre,titulo,sub,acao){return h("div",{class:"rtp-cab"},h("div",null,sobre?h("p",{class:"rtp-sobre",text:sobre}):null,h("h2",{class:"rtp-titulo",text:titulo}),sub?h("p",{class:"rtp-sub",text:sub}):null),acao||null)}
  function rtpCartao(titulo,filhos,acao,classe){var c=h("section",{class:"rtp-cartao"+(classe?" "+classe:"")});if(titulo)c.appendChild(h("div",{class:"rtp-cartao-cab"},h("h3",{text:titulo}),acao||null));(filhos||[]).forEach(function(f){if(f)c.appendChild(f)});return c}
  function rtpLinha(o){var el=h(o.href?"a":"button",o.href?{class:"rtp-linha",href:o.href}:{class:"rtp-linha",type:"button"});if(o.ico)el.appendChild(rtpIco(o.ico,o.tom));
    el.appendChild(h("span",{class:"rtp-linha-txt"},h("b",{text:o.titulo}),o.sub?h("span",{text:o.sub}):null));if(o.fim)el.appendChild(o.fim);if(o.seta!==false)el.appendChild(h("span",{class:"rtp-seta","aria-hidden":"true"}));if(o.onclick)el.onclick=o.onclick;return h("li",null,el)}
  function rtpBotao(txt,ico,classe){var b=h("button",{type:"button",class:"rtp-btn"+(classe?" "+classe:"")});if(ico)b.innerHTML=RTP_ICO[ico];b.appendChild(document.createTextNode(txt));return b}
  function rtpIcoBtn(ico,rotulo,pressionado){var b=h("button",{type:"button",class:"rtp-icobtn","aria-label":rotulo,title:rotulo});if(pressionado!=null)b.setAttribute("aria-pressed",pressionado?"true":"false");b.innerHTML=RTP_ICO[ico];return b}
  /* segmento (abas em pílula): um só selecionado; muda(i) redesenha o conteúdo */
  function rtpSeg(rotulos,ini,muda,cheio){var g=h("div",{class:"rtp-seg"+(cheio?" rtp-seg--cheio":""),role:"group"}),bs=[];
    rotulos.forEach(function(r,i){var b=h("button",{type:"button","aria-pressed":i===ini?"true":"false",text:r});b.onclick=function(){bs.forEach(function(x,j){x.setAttribute("aria-pressed",j===i?"true":"false")});muda(i)};bs.push(b);g.appendChild(b)});return g}
  function rtpChips(rotulos,ini,muda){var g=h("div",{class:"rac-linha-flex",role:"group"}),bs=[];
    rotulos.forEach(function(r,i){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":i===ini?"true":"false",text:r});b.onclick=function(){bs.forEach(function(x,j){x.setAttribute("aria-pressed",j===i?"true":"false")});muda(i,r)};bs.push(b);g.appendChild(b)});return g}
  function rtpReais(v){return "R$ "+v.toFixed(2).replace(".",",").replace(/\B(?=(\d{3})+(?!\d))/g,".")}

  /* 01 · RAC Hoje */
  function rtpHoje(){var t=h("div",{class:"rtp-tela"});
    t.appendChild(rtpCab("Sexta-feira, 4 de dezembro","Bom dia.","Seu espaço pessoal, em ordem."));
    t.appendChild(h("div",{class:"rtp-capa","aria-hidden":"true",style:"min-height:180px"}));
    var bl=h("div",{class:"rtp-blocos"});
    [["agenda","Agenda","3 hoje","azul","agenda"],["carrinho","Compras","2 listas","azul","compras"],["financas","Finanças","No controle","verde","financas"],["casa","Casa","2 pendências","violeta","casa"]].forEach(function(b){
      var a=h("a",{class:"rtp-bloco",href:"#componentes/rac-tech/"+b[4]},rtpIco(b[0],b[3]),h("b",{text:b[1]}),h("span",{class:"rtp-ap",text:b[2]}));bl.appendChild(a)});
    t.appendChild(bl);
    var g=h("div",{class:"rtp-grade"});
    g.appendChild(rtpCartao("Atividade recente",[h("ul",{class:"rtp-lista"},rtpLinha({ico:"carrinho",titulo:"Compras atualizada",sub:"há 12 min",href:"#componentes/rac-tech/compras"}),rtpLinha({ico:"nota",titulo:"Nota adicionada em Memórias",sub:"há 28 min",href:"#componentes/rac-tech/memorias"}),
      rtpLinha({ico:"treino",titulo:"Treino registrado: corrida de 5 km",sub:"há 2 h",href:"#componentes/rac-tech/saude"}),rtpLinha({ico:"moedas",titulo:"Fatura do cartão fecha amanhã",sub:"ontem",href:"#componentes/rac-tech/financas"}))],null,"rtp-c7"));
    g.appendChild(rtpCartao("Próximos compromissos",[h("div",{class:"rac-pilha",style:"gap:8px"},rtpEvento("Reunião de planejamento","09:00 – 10:00",""),rtpEvento("Academia","12:00 – 13:00","verde"),rtpEvento("Revisar compras da semana","17:00 – 17:30","violeta"))],h("a",{class:"rac-btn rac-btn--ter",href:"#componentes/rac-tech/agenda",text:"Abrir agenda"}),"rtp-c5"));
    t.appendChild(g);return t}
  function rtpEvento(titulo,hora,tom){return h("div",{class:"rtp-evento"},h("i",{"data-tom":tom||null}),h("span",{class:"rtp-linha-txt"},h("b",{text:titulo}),h("span",{text:hora})))}

  /* 02 · Agenda: calendário do mês (toque num dia mostra os compromissos dele), meses anterior e seguinte */
  var RTP_EVENTOS={"2026-12-04":[["Reunião de planejamento","09:00 – 10:00",""],["Academia","12:00 – 13:00","verde"],["Revisar compras da semana","17:00 – 17:30","violeta"]],"2026-12-02":[["Consulta de rotina","08:30 – 09:00","laranja"]],
    "2026-12-08":[["Aula do MBA","19:00 – 22:00",""]],"2026-12-11":[["Entrega do relatório","até 18:00","laranja"],["Jantar em família","20:00","violeta"]],"2026-12-15":[["Revisão do carro","10:00","verde"]],"2026-12-24":[["Ceia de Natal","20:00","violeta"]],"2027-01-05":[["Volta às aulas do MBA","19:00",""]],"2026-11-28":[["Feira do bairro","09:00","verde"]]};
  var RTP_MESES=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  function rtpAgenda(){var t=h("div",{class:"rtp-tela"}),st={a:2026,m:11,sel:"2026-12-04"};
    t.appendChild(rtpCab(null,"Agenda","Compromissos, calendário e visão do dia."));
    var g=h("div",{class:"rtp-grade"}),cal=rtpCartao(null,[],null,"rtp-c5"),lista=rtpCartao(null,[],null,"rtp-c7 rtp-rel");g.appendChild(cal);g.appendChild(lista);t.appendChild(g);
    function iso(a,m,d){return a+"-"+(m<9?"0":"")+(m+1)+"-"+(d<10?"0":"")+d}
    function pintar(){cal.innerHTML="";var ant=rtpIcoBtn("esq","Mês anterior"),seg=rtpIcoBtn("dir","Próximo mês");
      ant.onclick=function(){st.m--;if(st.m<0){st.m=11;st.a--}pintar()};seg.onclick=function(){st.m++;if(st.m>11){st.m=0;st.a++}pintar()};
      cal.appendChild(h("div",{class:"rtp-mes"},ant,h("b",{text:RTP_MESES[st.m]+" "+st.a,"aria-live":"polite"}),seg));
      var sem=h("div",{class:"rtp-semana",role:"grid","aria-label":"Calendário"});["D","S","T","Q","Q","S","S"].forEach(function(d){sem.appendChild(h("small",{text:d,"aria-hidden":"true"}))});
      var pri=new Date(st.a,st.m,1).getDay(),dias=new Date(st.a,st.m+1,0).getDate(),antDias=new Date(st.a,st.m,0).getDate(),n=Math.ceil((pri+dias)/7)*7;
      for(var i=0;i<n;i++){var d=i-pri+1,a=st.a,m=st.m,fora=false;if(d<1){d=antDias+d;m=st.m-1;fora=true;if(m<0){m=11;a--}}else if(d>dias){d=d-dias;m=st.m+1;fora=true;if(m>11){m=0;a++}}
        (function(k,d){var b=h("button",{type:"button",class:"rtp-dia"+(fora?" fora":"")+(RTP_EVENTOS[k]?" tem":""),"aria-pressed":k===st.sel?"true":"false","aria-label":d+" de "+RTP_MESES[+k.slice(5,7)-1]+(RTP_EVENTOS[k]?", "+RTP_EVENTOS[k].length+" compromisso(s)":""),text:String(d)});
          b.onclick=function(){st.sel=k;pintar()};sem.appendChild(b)})(iso(a,m,d),d)}
      cal.appendChild(sem);pintarLista()}
    function pintarLista(){lista.innerHTML="";var p=st.sel.split("-"),ev=RTP_EVENTOS[st.sel]||[],eh=st.sel==="2026-12-04";
      lista.appendChild(h("div",{class:"rtp-cartao-cab"},h("h3",{text:(eh?"Hoje · ":"")+(+p[2])+" de "+RTP_MESES[+p[1]-1].toLowerCase()}),h("span",{class:"rtp-ap",text:ev.length?ev.length+(ev.length===1?" compromisso":" compromissos"):""})));
      if(!ev.length)lista.appendChild(h("p",{class:"rtp-vazio",text:"Nada marcado para este dia. Toque em + para adicionar."}));
      else{var pl=h("div",{class:"rac-pilha",style:"gap:8px"});ev.forEach(function(e){pl.appendChild(rtpEvento(e[0],e[1],e[2]))});lista.appendChild(pl)}
      var fab=h("button",{type:"button",class:"rtp-fab","aria-label":"Novo compromisso (demonstração)"});fab.innerHTML=RTP_ICO.mais;lista.appendChild(h("div",{style:"min-height:60px"}));lista.appendChild(fab)}
    pintar();return t}

  /* 03 · Central de Compras: Listas, Itens e Histórico */
  function rtpCompras(){var t=h("div",{class:"rtp-tela"}),corpo=h("div",{class:"rtp-cartao"}),listas=[["carrinho","Supermercado",12],["casa","Casa",6],["pilula","Farmácia",3],["pontos","Outros",4]],
      itens=[["Arroz 5 kg",true],["Café em grãos",false],["Banana prata",false],["Detergente",true],["Pão de forma",false],["Iogurte natural",false]];
    t.appendChild(rtpCab(null,"Compras","Listas organizadas por contexto, com histórico e controle."));
    t.appendChild(rtpSeg(["Listas","Itens","Histórico"],0,pintar));t.appendChild(corpo);
    function pintar(i){corpo.innerHTML="";
      if(i===0){var ul=h("ul",{class:"rtp-lista"});listas.forEach(function(l){ul.appendChild(rtpLinha({ico:l[0],tom:l[0]==="carrinho"?"azul":null,titulo:l[1],sub:l[2]+(l[2]===1?" item":" itens")}))});corpo.appendChild(ul);
        var nova=rtpBotao("Nova lista","mais","rtp-btn--pilula");nova.style.alignSelf="center";nova.style.minWidth="200px";nova.onclick=function(){listas.push(["nota","Lista "+(listas.length+1),0]);pintar(0)};corpo.appendChild(nova)}
      else if(i===1){var u2=h("ul",{class:"rtp-lista"});itens.forEach(function(x,k){var m=h("button",{type:"button",class:"rtp-marcar","aria-pressed":x[1]?"true":"false","aria-label":(x[1]?"Desmarcar ":"Marcar ")+x[0]});
          var li=rtpLinha({titulo:x[0],sub:x[1]?"no carrinho":"Supermercado",seta:false});li.firstChild.insertBefore(m,li.firstChild.firstChild);if(x[1])li.firstChild.className+=" rtp-feito";li.firstChild.onclick=function(){itens[k][1]=!itens[k][1];pintar(1)};u2.appendChild(li)});corpo.appendChild(u2)}
      else{var u3=h("ul",{class:"rtp-lista"});[["Mercado Alfa","26 nov · 18 itens",156.82],["Atacadão Beta","22 nov · 31 itens",247.19],["Farmácia Vida","18 nov · 3 itens",48.3]].forEach(function(c){u3.appendChild(rtpLinha({ico:"carrinho",titulo:c[0],sub:c[1],fim:h("b",{class:"rtp-num-m",style:"font-size:15px",text:rtpReais(c[2])})}))});corpo.appendChild(u3)}}
    pintar(0);return t}

  /* 04 · Finanças: mês (anterior/seguinte), gastos do mês em área, receitas, saldo e categorias */
  var RTP_FIN=[{mes:"Outubro 2026",gasto:3102.4,pct:4,receita:6200,serie:[180,420,610,900,1200,1450,1700,2050,2300,2650,2900,3102]},{mes:"Novembro 2026",gasto:3093.1,pct:-1,receita:6200,serie:[150,380,560,800,1100,1380,1650,1900,2200,2500,2800,3093]},
    {mes:"Dezembro 2026",gasto:2845.9,pct:-8,receita:6200,serie:[120,310,540,700,980,1150,1490,1720,2060,2290,2600,2846]}];
  var RTP_CATS=[["casa","Moradia",42,"azul"],["carrinho","Mercado",23,"laranja"],["treino","Transporte",14,"verde"],["coracao","Saúde",9,"rosa"],["pontos","Outros",12,null]];
  function rtpFinancas(){var t=h("div",{class:"rtp-tela"}),i=2,corpo=h("div",{class:"rtp-grade"});
    t.appendChild(rtpCab(null,"Finanças","Gastos, receitas, saldo e análise por categoria."));
    var ant=rtpIcoBtn("esq","Mês anterior"),seg=rtpIcoBtn("dir","Próximo mês"),rot=h("b",{"aria-live":"polite"});
    t.appendChild(h("div",{class:"rtp-cartao rtp-mes",style:"padding:6px 8px"},ant,rot,seg));t.appendChild(corpo);
    ant.onclick=function(){if(i>0){i--;pintar()}};seg.onclick=function(){if(i<RTP_FIN.length-1){i++;pintar()}};
    function pintar(){var f=RTP_FIN[i];rot.textContent=f.mes;ant.disabled=i===0;seg.disabled=i===RTP_FIN.length-1;corpo.innerHTML="";
      var badge=h("span",{class:"rtp-badge "+(f.pct<=0?"rtp-badge--ok":"rtp-badge--erro"),text:(f.pct<=0?"▼ ":"▲ ")+Math.abs(f.pct)+"% vs. mês anterior"});
      var g=rtpCartao(null,[h("div",{class:"rtp-cartao-cab"},h("span",{class:"rtp-rot",text:"Gastos do mês"}),badge),h("div",{class:"rtp-num",text:rtpReais(f.gasto)}),rtpArea(f.serie,f.mes),
        h("div",{class:"rtp-dois"},h("div",{class:"rtp-mini"},rtpHtml("span",{class:"rtp-rot"},"Receitas"+'<span class="rtp-ok">'+RTP_ICO.sobe+"</span>"),h("b",{class:"rtp-num-m",text:rtpReais(f.receita)})),
          h("div",{class:"rtp-mini"},rtpHtml("span",{class:"rtp-rot"},"Saldo"+'<span class="rtp-azul">'+RTP_ICO.moedas+"</span>"),h("b",{class:"rtp-num-m",text:rtpReais(f.receita-f.gasto)})))],null,"rtp-c7");
      var cats=h("div");RTP_CATS.forEach(function(c){var tr=h("div",{class:"rtp-trilho"},h("i",{style:"width:"+c[2]+"%"}));cats.appendChild(h("div",{class:"rtp-cat"},h("div",{class:"rtp-cat-cab"},rtpIco(c[0],c[3]),h("b",{text:c[1]}),h("span",{text:c[2]+"% · "+rtpReais(f.gasto*c[2]/100)})),tr))});
      corpo.appendChild(g);corpo.appendChild(rtpCartao("Por categoria",[cats],null,"rtp-c5"))}
    pintar();return t}
  /* gráfico de área: linha e preenchimento em SVG; cada ponto é um alvo de 44 px com a dica do site (racDica) e o eixo tem os rótulos fixos */
  function rtpArea(serie,mes){var w=300,hh=100,max=Math.max.apply(null,serie)*1.1,pts=serie.map(function(v,i){return [i*(w/(serie.length-1)),hh-(v/max)*hh]}),
      linha=pts.map(function(p,i){return (i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)}).join(" "),box=h("div",{class:"rtp-area"});
    box.innerHTML='<svg viewBox="0 0 '+w+" "+hh+'" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rtp-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="rtp-stop-a"/><stop offset="1" class="rtp-stop-b"/></linearGradient></defs><path class="rtp-area-f" d="'+linha+" L"+w+" "+hh+" L0 "+hh+' Z"/><path class="rtp-area-l" d="'+linha+'"/></svg>';
    pts.forEach(function(p,i){var dia=Math.round((i+1)*(31/serie.length)),b=h("button",{type:"button",class:"rtp-ponto"+(i===pts.length-1?" fim":""),style:"left:"+(p[0]/w*100)+"%;top:"+(p[1]/hh*100)+"%","aria-label":"Até o dia "+dia+": "+rtpReais(serie[i])});
      if(window.racDica)racDica.ligar(b,function(){return ["Até o dia "+dia+" · "+mes,rtpReais(serie[i])+" acumulado"]});box.appendChild(b)});
    return h("div",{class:"rac-pilha",style:"gap:8px"},box,h("div",{class:"rtp-eixo","aria-hidden":"true"},h("span",{text:"1"}),h("span",{text:"8"}),h("span",{text:"15"}),h("span",{text:"22"}),h("span",{text:"31"})))}

  /* 05 · Saúde: semana, mês ou ano; quatro indicadores e a atividade em colunas (valor e rótulo fixos, dica ao toque) */
  var RTP_SAUDE=[{rot:["S","T","Q","Q","S","S","D"],v:[42,61,78,74,55,18,66],ativ:"5/7 dias",treino:"3 sessões",peso:"72,4 kg",pesoD:"−0,6 kg",sono:"7h 24min",fr:5/7,titulo:"Atividade da semana",un:"min"},
    {rot:["S1","S2","S3","S4"],v:[310,355,290,372],ativ:"22/30 dias",treino:"13 sessões",peso:"72,4 kg",pesoD:"−1,1 kg",sono:"7h 10min",fr:22/30,titulo:"Atividade do mês",un:"min"},
    {rot:["J","F","M","A","M","J","J","A","S","O","N","D"],v:[18,16,21,19,22,20,23,24,21,22,25,9],ativ:"251 dias",treino:"148 sessões",peso:"72,4 kg",pesoD:"−3,8 kg",sono:"7h 02min",fr:.69,titulo:"Atividade do ano",un:"h"}];
  function rtpSaude(){var t=h("div",{class:"rtp-tela"}),corpo=h("div",{class:"rac-pilha",style:"gap:16px"});
    t.appendChild(rtpCab(null,"Saúde","Treinos, indicadores, peso, sono e evolução."));t.appendChild(rtpSeg(["Semana","Mês","Ano"],0,pintar,true));t.appendChild(corpo);
    function anel(fr){var c=2*Math.PI*18;return rtpHtml("span",{class:"rtp-anel","aria-hidden":"true"},'<svg viewBox="0 0 44 44" width="44" height="44"><circle class="a" cx="22" cy="22" r="18"/><circle class="b" cx="22" cy="22" r="18" stroke-dasharray="'+(c*fr).toFixed(1)+" "+c.toFixed(1)+'" transform="rotate(-90 22 22)"/></svg>')}
    function met(icone,rot,val,ap){return h("div",{class:"rtp-metrica"},icone,h("div",{class:"rtp-linha-txt"},h("span",{text:rot}),h("b",{class:"rtp-num-m",text:val}),ap?h("span",{text:ap}):null))}
    function pintar(i){var s=RTP_SAUDE[i],max=Math.max.apply(null,s.v);corpo.innerHTML="";
      corpo.appendChild(h("div",{class:"rtp-metricas"},met(anel(s.fr),"Atividade",s.ativ),met(rtpIco("haltere","violeta"),"Treino",s.treino),met(rtpIco("balanca","verde"),"Peso",s.peso,s.pesoD),met(rtpIco("lua","violeta"),"Sono",s.sono,"média")));
      var col=h("div",{class:"rtp-barras",style:"grid-template-columns:repeat("+s.v.length+",minmax(0,1fr))"});
      s.v.forEach(function(v,k){var b=h("button",{type:"button",class:"rtp-barra"+(v<max*.3?" baixa":""),"aria-label":s.rot[k]+": "+v+" "+s.un},h("b",{text:String(v)}),h("i",{style:"height:"+Math.max(6,Math.round(v/max*110))+"px"}),h("span",{text:s.rot[k]}));
        if(window.racDica)racDica.ligar(b,function(){return [s.titulo+" · "+s.rot[k],v+" "+s.un+" de atividade"]});col.appendChild(b)});
      corpo.appendChild(rtpCartao(s.titulo,[col]))}
    pintar(0);return t}

  /* 06 · Minha Casa */
  function rtpCasa(){var t=h("div",{class:"rtp-tela"}),pend=[["Trocar o filtro da caixa d'água",false],["Revisar o ar-condicionado da sala",false],["Pintar o portão",true]];
    t.appendChild(rtpCab(null,"Minha Casa",null));
    t.appendChild(h("div",{class:"rtp-capa","data-arte":"casa"},h("h3",{text:"Projetos, manutenção e organização da casa."})));
    var g=h("div",{class:"rtp-grade"}),pc=rtpCartao("Pendências",[],null,"rtp-c5");
    g.appendChild(rtpCartao(null,[h("ul",{class:"rtp-lista"},rtpLinha({ico:"camadas",titulo:"Projetos",sub:"Em andamento"}),rtpLinha({ico:"chave",titulo:"Manutenção",sub:"3 itens pendentes"}),rtpLinha({ico:"grade",titulo:"Ambientes",sub:"Plantas, medidas e referências"}),rtpLinha({ico:"documento",titulo:"Documentos",sub:"Contratos, manuais e receitas"}))],null,"rtp-c7"));
    function pintar(){pc.innerHTML="";pc.appendChild(h("div",{class:"rtp-cartao-cab"},h("h3",{text:"Pendências"}),h("span",{class:"rtp-ap",text:pend.filter(function(p){return !p[1]}).length+" abertas"})));var ul=h("ul",{class:"rtp-lista"});
      pend.forEach(function(p,k){var li=rtpLinha({titulo:p[0],sub:p[1]?"concluída":"manutenção",seta:false}),m=h("button",{type:"button",class:"rtp-marcar","aria-pressed":p[1]?"true":"false","aria-label":(p[1]?"Reabrir ":"Concluir ")+p[0]});li.firstChild.insertBefore(m,li.firstChild.firstChild);if(p[1])li.firstChild.className+=" rtp-feito";li.firstChild.onclick=function(){pend[k][1]=!pend[k][1];pintar()};ul.appendChild(li)});pc.appendChild(ul)}
    pintar();g.appendChild(pc);t.appendChild(g);return t}

  /* 07 · Memórias */
  function rtpMemorias(){var t=h("div",{class:"rtp-tela"}),grade=h("div",{class:"rtp-midias"}),f="Todas",
      itens=[["Fim de tarde em Paraty","Viagens","Viagem · 15 nov","sol",false],["Arquitetura em SP","Ideias","Referência · 2 nov","cidade",true],["Primeiro passeio de bicicleta","Momentos","Momento · 28 out","casa",false],["Estúdio em casa","Ideias","Ideia · 20 out","tela",false]];
    var nova=rtpBotao("Nova memória","mais","rtp-btn--pilula");t.appendChild(rtpCab(null,"Memórias","Registros, viagens, referências e ideias.",nova));
    t.appendChild(rtpChips(["Todas","Viagens","Momentos","Ideias"],0,function(i,r){f=r;pintar()}));t.appendChild(grade);
    nova.onclick=function(){itens.unshift(["Nova memória (demonstração)","Momentos","Momento · agora","sol",false]);pintar()};
    function pintar(){grade.innerHTML="";var l=itens.filter(function(x){return f==="Todas"||x[1]===f});if(!l.length){grade.appendChild(h("p",{class:"rtp-vazio",text:"Nada nesta categoria ainda."}));return}
      l.forEach(function(x){var b=rtpIcoBtn("marcador",x[4]?"Tirar dos favoritos":"Favoritar",x[4]);b.onclick=function(){x[4]=!x[4];pintar()};grade.appendChild(h("article",{class:"rtp-capa","data-arte":x[3]},h("div",null,h("b",{text:x[0]}),h("small",{text:x[2]})),b))})}
    pintar();return t}

  /* 08 · Inbox: itens para revisar, ler, responder ou decidir */
  function rtpInbox(){var t=h("div",{class:"rtp-tela"}),lista=h("ul",{class:"rtp-lista"}),f=0,
      itens=[["Ler: artigo sobre produtividade","Hoje",2,false],["Avaliar nova ferramenta","Amanhã",1,false],["Responder e-mail do banco","Amanhã",1,false],["Ideia: organização da garagem","Sem data",3,false],["Guardar o manual da cafeteira","Sem data",3,true]];
    t.appendChild(rtpCab(null,"Inbox","Itens para revisar, ler, responder ou decidir."));
    t.appendChild(rtpChips(["Todos","Ações","Leituras","Referências"],0,function(i){f=i;pintar()}));t.appendChild(rtpCartao(null,[lista]));
    function pintar(){lista.innerHTML="";var l=itens.filter(function(x){return !f||x[2]===f});if(!l.length){lista.appendChild(h("li",{class:"rtp-vazio",text:"Nada aqui. Tudo em dia."}));return}
      l.forEach(function(x){var m=h("button",{type:"button",class:"rtp-marcar","aria-pressed":x[3]?"true":"false","aria-label":(x[3]?"Reabrir ":"Concluir ")+x[0]}),mais=rtpIcoBtn("pontos","Mais ações para "+x[0]),
          li=rtpLinha({titulo:x[0],sub:x[1],seta:false,fim:mais});li.firstChild.insertBefore(m,li.firstChild.firstChild);if(x[3])li.firstChild.className+=" rtp-feito";
        li.firstChild.onclick=function(ev){if(ev&&ev.target&&ev.target.closest&&ev.target.closest(".rtp-icobtn"))return;x[3]=!x[3];pintar()};
        mais.onclick=function(){var aberto=mais.getAttribute("aria-expanded")==="true";mais.setAttribute("aria-expanded",aberto?"false":"true");var nx=li.querySelector(".rtp-acoes");if(nx){nx.remove();return}
          li.appendChild(h("div",{class:"rtp-acoes rac-linha-flex",style:"padding:8px 4px 0 52px"},h("button",{type:"button",class:"rac-chip",text:"Adiar"}),h("button",{type:"button",class:"rac-chip",text:"Arquivar"}),h("button",{type:"button",class:"rac-chip",text:"Mover para Agenda"})))};lista.appendChild(li)})}
    pintar();return t}

  /* 09 · Notícias: curadoria por tema */
  function rtpNoticias(){var t=h("div",{class:"rtp-tela"}),corpo=h("div",{class:"rac-pilha",style:"gap:12px"}),
      N={Tecnologia:[["Novos recursos de IA chegam aos sistemas operacionais de computador","há 4 h","tela"],["Chips mais eficientes reduzem o consumo dos notebooks","há 6 h","cidade"],["Guia: como organizar senhas e chaves de acesso","ontem","sol"]],
         Design:[["Arquitetura residencial: 5 tendências para 2026","há 8 h","casa"],["Interfaces calmas: menos ruído, mais foco","ontem","tela"]],Economia:[["Inflação desacelera no fim do ano","há 3 h","cidade"],["Como montar a reserva de emergência","ontem","sol"]],Mais:[["Sorocaba amplia ciclovias na zona norte","há 5 h","cidade"]]};
    t.appendChild(rtpCab(null,"Notícias","Curadoria automática de temas de interesse."));
    t.appendChild(rtpChips(["Tecnologia","Design","Economia","Mais"],0,function(i,r){pintar(r)}));t.appendChild(corpo);
    function pintar(tema){corpo.innerHTML="";var l=N[tema],d=l[0];corpo.appendChild(h("a",{class:"rtp-capa",href:"#componentes/rac-tech/noticias","data-arte":d[2],style:"min-height:260px;text-decoration:none"},h("div",null,h("h3",{text:d[0]}),h("small",{text:tema+" · "+d[1]}))));
      var g=h("div",{class:"rtp-midias",style:"grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))"});l.slice(1).forEach(function(x){g.appendChild(h("a",{class:"rtp-noticia",href:"#componentes/rac-tech/noticias"},h("span",{class:"rtp-thumb","data-arte":x[2],"aria-hidden":"true"}),h("span",null,h("b",{text:x[0]}),h("span",{text:tema+" · "+x[1]}))))});corpo.appendChild(g)}
    pintar("Tecnologia");return t}

  /* 10 · Menu e busca (celular): as rotas REAIS do menu; a busca filtra pelo nome e cada item abre a página de verdade */
  var RTP_MENU=["rachoje","agenda","workspace","mercado","fiscal","saude","memorias","inbox"];
  function rtpMenu(){var t=h("div",{class:"rtp-tela"}),cel=h("div",{class:"rtp-celular"}),ul=h("ul",{class:"rtp-menu"}),campo=h("input",{type:"search",placeholder:"Buscar no menu…","aria-label":"Buscar no menu",autocomplete:"off"});
    t.appendChild(rtpCab(null,"Menu e busca","Navegação limpa e rápida, otimizada para o iPhone. Os itens abrem as páginas reais."));
    var marca=rtpHtml("span",{class:"rt-nome"},'rac<i>.</i>'),sinal=rtpHtml("span",{"aria-hidden":"true",style:"display:inline-flex"},'<svg class="rt-sinal" viewBox="0 0 26 20" aria-hidden="true"><path d="M7.5 1h6.2L7.2 19H1z"/><path d="M17.8 1H24l-6.5 18h-6.2z"/></svg>');
    cel.appendChild(h("div",{class:"rtp-celular-cab"},sinal,marca,rtpIcoBtn("sino","Avisos (demonstração)")));cel.appendChild(campo);cel.appendChild(ul);t.appendChild(cel);
    var todas=(typeof RAC_ROTAS!=="undefined"?RAC_ROTAS:[]).filter(function(r){return r.grupo&&r.menu!==false&&r.ico});
    function pintar(){var q=String(campo.value||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").trim(),l=q?todas.filter(function(r){return r.titulo.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").indexOf(q)>=0}):RTP_MENU.map(function(id){return typeof ROTAS!=="undefined"?ROTAS[id]:null}).filter(Boolean);
      ul.innerHTML="";if(!l.length){ul.appendChild(h("li",{class:"rtp-vazio",text:"Nenhuma página com esse nome."}));return}
      l.forEach(function(r){var a=h("a",{href:"#"+r.id});if(r.id==="rachoje")a.setAttribute("aria-current","page");a.innerHTML=r.ico;a.appendChild(h("span",{text:r.id==="workspace"?"Casa":r.id==="mercado"?"Compras":r.id==="fiscal"?"Finanças":r.id==="rachoje"?"Hoje":r.titulo}));ul.appendChild(h("li",null,a))})}
    campo.oninput=pintar;pintar();return t}

  var RTP_TELAS={hoje:rtpHoje,agenda:rtpAgenda,compras:rtpCompras,financas:rtpFinancas,saude:rtpSaude,casa:rtpCasa,memorias:rtpMemorias,inbox:rtpInbox,noticias:rtpNoticias,menu:rtpMenu};
  function rtpRender(root,area){var id=RTP_TELAS[area]?area:"hoje",nav=h("nav",{class:"rtp-nav","aria-label":"Áreas do protótipo"}),wrap=h("div",{class:"rtp"});
    RTP_AREAS.forEach(function(a,i){var l=h("a",{class:"rac-chip",href:"#componentes/rac-tech/"+a[0],text:(i<9?"0":"")+(i+1)+" · "+a[1]});if(a[0]===id)l.setAttribute("aria-current","page"),l.setAttribute("aria-selected","true");nav.appendChild(l)});
    wrap.appendChild(h("div",{class:"rtp-aviso",role:"note"},h("b",{text:"Protótipo RAC Tech"}),h("span",{text:"dados de demonstração; nada é lido nem gravado."}),h("a",{class:"rac-btn rac-btn--ter",href:"#rachoje",text:"Ver o RAC Hoje real"})));
    wrap.appendChild(nav);try{wrap.appendChild(RTP_TELAS[id]())}catch(e){wrap.appendChild(h("p",{class:"rtp-vazio",role:"alert",text:"Não consegui desenhar este protótipo."}));if(typeof logErro==="function")logErro("rac-tech",e)}
    root.appendChild(wrap)}
