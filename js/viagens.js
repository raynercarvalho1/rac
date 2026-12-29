/* Dia a Dia RAC — Viagens (27/12/2026; docs/viagens.md; decisões do dono no Grill Me de 27/12/2026). Módulo próprio (#viagens), igual para o dono e para a casa (Fernanda).
   A pessoa diz de onde, para onde, quando e quem vai; o servidor (função viagens) acompanha o preço das passagens daquelas datas e a tela responde duas perguntas:
   quanto custa a viagem inteira e se é hora de comprar. Endereços: #viagens · #viagens/nova · #viagens/editar/<id> · #viagens/v/<id>.
   Três históricos, sempre identificados: ANAC (12 meses da rota, arquivos em dados/voos/), Google Flights (~60 dias daquelas datas) e as consultas do próprio RAC.
   As contas são do núcleo (NUCLEO.vi*); aqui só tela. Falta de preço é "falta cotar", nunca zero. A IA (racIA) só preenche o formulário: quem salva é a pessoa. */
  var VJ={raiz:null,aba:"",id:null,d:null,det:{},erro:null,lendo:false,rotas:{},aero:null,aeroPed:null,ia:null,carro:null,nasc:null,extras:null,msg:null,f:null,uso:null,ocupado:"",par:"",cia:"",aberto:{}};
  var VJ_MES=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  var VJ_ERRO={limite_dia:"O limite de consultas de hoje já foi usado. Amanhã volta a funcionar; o acompanhamento automático continua.",sem_cota:"As consultas grátis deste mês acabaram (o que sobra é do Radar de Preços). Elas voltam no dia 1º.",cota_indisponivel:"Não consegui conferir quantas consultas restam. Tente de novo em alguns minutos.",
    encerrada:"Esta viagem já passou ou já foi comprada.",sem_voo:"O Google não mostrou nenhum voo para estas datas.",sem_volta:"Não consegui ver as voltas deste voo.",mudou:"A viagem mudou durante a consulta. Peça de novo.",sem_datas:"Não há datas vizinhas para comparar.",mfa:"Confirme a verificação em duas etapas e tente de novo.",chave_recusada:"A fonte de preços recusou a chave do RAC.",tempo_esgotado:"A fonte de preços demorou demais. Tente de novo em alguns minutos.",nao_encontrada:"Não encontrei esta viagem."};

  /* ---------- utilidades ---------- */
  function vjR(v,dec){return NUCLEO.viReais(v,dec)}
  function vjTexto(e){return String(e&&e.message||e||"erro desconhecido").slice(0,140)}
  function vjNum(s){s=String(s==null?"":s).replace(/[R$\s]/g,"");if(/,/.test(s))s=s.replace(/\./g,"").replace(",",".");else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,"");var x=parseFloat(s);return isFinite(x)&&x>0?x:null}
  function vjQuando(iso){var m=Math.max(0,Math.round((Date.now()-Date.parse(iso))/6e4));return m<2?"agora há pouco":m<60?"há "+m+" min":m<1440?"há "+Math.round(m/60)+" h":"há "+Math.round(m/1440)+(m<2880?" dia":" dias")}
  function vjDatas(v){var a=v.ida.slice(0,4)!==hojeISO().slice(0,4)?"/"+v.ida.slice(0,4):"";return NUCLEO.viDS(v.ida)+(v.volta?" a "+NUCLEO.viDS(v.volta)+a:a+" · só ida")}
  function vjPrazo(v){var n=v.volta?NUCLEO.viDias(v.ida,v.volta):0,d=NUCLEO.viDias(hojeISO(),v.ida);return [n>0?n+(n===1?" noite":" noites"):null,d>1?"faltam "+d+" dias":d===1?"é amanhã":d===0?"é hoje":null].filter(Boolean).join(" · ")}
  function vjAero(c){return NUCLEO.VI_REF[c]&&NUCLEO.VI_REF[c].nome||vjCidade(c)}
  function vjCidade(c){var a=(VJ.aero||[]).filter(function(x){return x[0]===c})[0];return a?a[1]:c}
  function vjRota(v){return v.origem.map(vjAero).join(" ou ")+" → "+v.destino.map(vjCidade).join(" ou ")}
  function vjCampo(rot,el,ajuda){if(!el.id)el.id="vj-c"+(++VJ_SEQ);el.classList.add("rac-campo-entrada");return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":el.id,text:rot}),el,ajuda?h("span",{class:"rac-campo-ajuda",text:ajuda}):null)}
  var VJ_SEQ=0;
  function vjEntrada(tipo,valor,mudou,extra){var a={type:tipo};Object.keys(extra||{}).forEach(function(k){a[k]=extra[k]});var i=h("input",a);if(valor!=null)i.value=valor;i.oninput=function(){mudou(i.value)};return i}
  function vjLista(ops,valor,mudou){var s=h("select",null,ops.map(function(o){return h("option",{value:o[0],text:o[1]})}));s.value=valor;s.onchange=function(){mudou(s.value)};return s}
  function vjMarca(rot,valor,mudou){var i=h("input",{type:"checkbox"});i.checked=!!valor;i.onchange=function(){mudou(i.checked)};return h("label",{class:"vj-marca"},i,h("span",{text:rot}))}
  function vjFora(texto,url,tipo){return h("a",{class:"rac-btn rac-btn--"+(tipo||"ter"),href:url,target:"_blank",rel:"noopener noreferrer",text:texto+" ↗"})}
  function vjIr(hs){if(location.hash===hs)rotaViagens(hs.split("/").slice(1));else location.hash=hs}
  function vjSelo(f){return rkSelo(NUCLEO.VI_FAIXA[f].selo,NUCLEO.VI_FAIXA[f].n)}
  function vjFuncao(corpo){return SB.functions.invoke("viagens",{body:corpo}).then(function(r){if(!r.error)return r.data;var c=r.error.context;return (c&&c.json?c.json().catch(function(){return null}):Promise.resolve(null)).then(function(j){return j&&j.erro?j:{ok:false,erro:"rede",mensagem:r.error.message}})})}
  function vjPorque(r){return VJ_ERRO[r&&r.erro]||"Não consegui falar com a fonte de preços agora. Tente de novo em alguns minutos."}

  /* ---------- leitura ---------- */
  function vjCarregar(){if(VJ.lendo)return;VJ.lendo=true;
    Promise.all([dadosPaginar(function(de){return SB.from("viagens").select("*").order("ida").order("id").range(de,de+999)}),
      dadosPaginar(function(de){return SB.from("viagens_precos").select("id,viagem_id,em,chave,tipo,ida,volta,consultas,estado,menor,jeito,aero_de,aero_para,tipico:serie->tipico").order("em",{ascending:false}).order("id").range(de,de+999)}),
      dadosPaginar(function(de){return SB.from("viagens_custos").select("*").order("criado_em",{ascending:false}).order("id").range(de,de+999)}),
      Promise.resolve(SB.from("viagens_silencio").select("user_id")).then(sbOk)])
      .then(function(r){VJ.d={viagens:r[0]||[],precos:r[1]||[],custos:r[2]||[],silencio:!!(r[3]||[]).length,em:Date.now()};VJ.erro=null;VJ.lendo=false;Object.keys(VJ.det).forEach(function(k){VJ.det[k].velho=true});vjDesenhar()},
        function(e){VJ.lendo=false;VJ.erro=vjTexto(e);logErro("viagens",e);vjDesenhar()})}
  function vjReler(){VJ.lendo=false;vjCarregar()}
  /* a última leitura inteira (voos, série do Google) da viagem aberta */
  function vjDetalhe(v){var k=NUCLEO.viChave(v),a=VJ.det[v.id],c;if(a&&a.k===k&&(!a.velho||a.lendo))return a;
    /* releitura: o que já estava na tela fica até o novo chegar */
    c=VJ.det[v.id]={k:k,lendo:true,grupo:a&&a.k===k?a.grupo:null,hist:a&&a.k===k?a.hist:null};
    var um=function(tipo){return Promise.resolve(SB.from("viagens_precos").select("*").eq("viagem_id",v.id).eq("chave",k).eq("tipo",tipo).eq("estado","ok").order("em",{ascending:false}).limit(1)).then(sbOk).then(function(l){return l&&l[0]||null})};
    Promise.all([um("grupo"),um("historico")]).then(function(r){c.grupo=r[0];c.hist=r[1];c.lendo=false;vjDesenhar()},function(e){c.lendo=false;c.erro=vjTexto(e);logErro("viagens",e);vjDesenhar()});return c}
  function vjAeroportos(){if(VJ.aero||VJ.aeroPed)return;VJ.aeroPed=true;fetch("dados/voos/aeroportos.json").then(function(r){if(!r.ok)throw new Error("aeroportos: "+r.status);return r.json()}).then(function(j){VJ.aero=j.lista||[];vjDesenhar()}).catch(function(e){VJ.aeroPed=false;logErro("viagens",e)})}
  /* o ano da ANAC para um par de aeroportos: objeto, null (rota sem dado) ou undefined (ainda lendo) */
  function vjAno(a,b){var p=NUCLEO.viPar(a,b),r=VJ.rotas[p[0]];
    if(!r){r=VJ.rotas[p[0]]={};fetch("dados/voos/rotas/"+p[0]+".json").then(function(x){if(x.status===404)return {pares:{}};if(!x.ok)throw new Error("rotas: "+x.status);return x.json()}).then(function(j){r.j=j;vjDesenhar()}).catch(function(e){r.j={pares:{},falhou:true};logErro("viagens",e);vjDesenhar()})}
    return r.j?(r.j.pares[p[1]]?Object.assign({de:r.j.de,ate:r.j.ate},r.j.pares[p[1]]):null):undefined}
  /* os anos de todos os pares da viagem, do que costuma ser mais barato para o mais caro */
  function vjAnos(v){var lendo=false,l=NUCLEO.viRotas(v).map(function(p){var x=vjAno(p[0],p[1]);if(x===undefined)lendo=true;return x?{par:p,ano:x}:null}).filter(Boolean);l.sort(function(a,b){return a.ano.q[10]-b.ano.q[10]});return {l:l,lendo:lendo}}
  /* o que vem de outros módulos, só para a conta do carro e o aviso do bebê; falhou = segue sem */
  function vjExtras(){if(VJ.extras)return;VJ.extras=true;
    Promise.resolve(SB.from("registros").select("id,quem,tipo,data,titulo,valor,dados").eq("quem","civic").eq("tipo","abastecimento").order("data",{ascending:false}).limit(120)).then(sbOk).then(function(l){VJ.carro=NUCLEO.viCarro(l);vjDesenhar()}).catch(function(e){logErro("viagens",e)});
    Promise.resolve(SB.from("registros").select("data").eq("quem","olivia").eq("tipo","nascimento").limit(1)).then(sbOk).then(function(l){VJ.nasc=l&&l[0]&&l[0].data||null;vjDesenhar()}).catch(function(e){logErro("viagens",e)})}
  function vjIa(acao){if(!VJ.ia)VJ.ia=Promise.resolve(SB.from("ia_config").select("modo,acoes_reais,acoes_casa,acoes_reais_casa").maybeSingle()).then(sbOk).catch(function(){VJ.ia=null;return null});
    return VJ.ia.then(function(c){return NUCLEO.iaAcaoReal(c,acao,isOwner())})}
  /* o bloco de IA só aparece quando a leitura de verdade está ligada para quem está usando */
  function vjSeIa(acao,monta){var b=h("div",{class:"vj-ia"});vjIa(acao).then(function(ok){if(ok)b.appendChild(monta());else b.hidden=true});return b}

  /* ---------- tela ---------- */
  function rotaViagens(p){var root=$("#viagens-view");if(!root)return;VJ.raiz=root;p=p||[];
    if(!isDonoOuCasa()){root.innerHTML="";root.appendChild(rkEstado("erro","Entre na sua conta para usar Viagens."));return}
    var aba=["nova","editar","v"].indexOf(p[0])>=0?p[0]:"";if(aba!==VJ.aba||(p[1]||null)!==VJ.id){VJ.f=null;VJ.par="";VJ.cia="";VJ.aberto={aba:"voos"}}
    VJ.aba=aba;VJ.id=p[1]||null;vjAeroportos();vjExtras();if(!VJ.d||Date.now()-VJ.d.em>3*6e4)vjCarregar();vjDesenhar()}
  function vjViagem(){return ((VJ.d&&VJ.d.viagens)||[]).filter(function(x){return x.id===VJ.id})[0]||null}
  function vjDesenhar(){var root=VJ.raiz;if(!root||!root.isConnected)return;
    /* quem está digitando não perde o campo: o formulário só redesenha o que muda sozinho (o painel do ano) */
    if(VJ.f&&root.querySelector(".vj-form")){if(VJ.f.redesenhar)VJ.f.redesenhar();return}
    var onde=VJ.aba+"/"+(VJ.id||"");
    if(VJ.onde===onde&&root.contains(document.activeElement)&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)&&document.activeElement.type!=="checkbox"){clearTimeout(VJ.espera);VJ.espera=setTimeout(vjDesenhar,1500);return}
    VJ.onde=onde;root.innerHTML="";var corpo=h("div",{class:"cx-corpo stack vj-corpo"}),v=VJ.aba==="v"||VJ.aba==="editar"?vjViagem():null,ac=null;
    if(VJ.aba==="")ac=rkLink("pri","+ Viagem","#viagens/nova");
    root.appendChild(h("div",{class:"cx vj"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:VJ.aba==="nova"?"Nova viagem":VJ.aba==="editar"?"Editar viagem":v?v.titulo:"Viagens"}),
      h("p",{class:"rh-hero-data",text:VJ.aba==="v"&&v?vjRota(v)+" · "+vjDatas(v)+(vjPrazo(v)?" · "+vjPrazo(v):""):"Quanto custa a viagem inteira e se é hora de comprar."})),ac?h("div",{class:"wk-barra"},ac):null),corpo));
    if(VJ.aba!=="")corpo.appendChild(h("div",{class:"vj-acoes"},rkLink("ter",VJ.aba==="editar"?"‹ Voltar à viagem":"‹ Viagens",VJ.aba==="editar"?"#viagens/v/"+VJ.id:"#viagens")));
    /* o aviso fica alguns segundos: a releitura logo depois redesenha e ele não pode sumir */
    if(VJ.msg&&VJ.msg.em&&Date.now()-VJ.msg.em>2e4)VJ.msg=null;if(VJ.msg){VJ.msg.em=VJ.msg.em||Date.now();corpo.appendChild(rkAlerta(VJ.msg.tipo,VJ.msg.titulo,VJ.msg.texto))}
    if(VJ.erro){var de=rkBtn("sec","Tentar de novo");de.onclick=vjReler;corpo.appendChild(rkEstado("erro","Não consegui ler as viagens: "+VJ.erro+".",de));return}
    if(VJ.aba==="nova"){corpo.appendChild(vjFormulario(null));return}
    if(!VJ.d){corpo.appendChild(rkEstado("carregando","Lendo as viagens…"));return}
    if(VJ.aba===""){vjInicio(corpo);return}
    if(!v){corpo.appendChild(rkEstado("erro","Não encontrei esta viagem.",rkLink("sec","Ver todas","#viagens")));return}
    corpo.appendChild(VJ.aba==="editar"?vjFormulario(v):vjPagina(v))}

  /* ---------- lista ---------- */
  function vjLeituras(v,tipo){var k=NUCLEO.viChave(v);return VJ.d.precos.filter(function(p){return p.viagem_id===v.id&&p.tipo===tipo&&p.chave===k&&p.estado==="ok"&&p.menor!=null})}
  function vjInicio(corpo){var hoje=hojeISO(),l=VJ.d.viagens,vivas=l.filter(function(v){return (v.estado==="ativa"||v.estado==="pausada")&&v.ida>=hoje}),compradas=l.filter(function(v){return v.estado==="comprada"&&(v.volta||v.ida)>=hoje}),
      resto=l.filter(function(v){return vivas.indexOf(v)<0&&compradas.indexOf(v)<0});
    if(!l.length)corpo.appendChild(rkEstado("vazio","Nenhuma viagem ainda. Diga de onde, para onde e quando: o RAC acompanha o preço e avisa a hora de comprar.",rkLink("pri","Criar a primeira viagem","#viagens/nova")));
    if(vivas.length)corpo.appendChild(rkSecao("Acompanhando",vivas.length===1?"1 viagem":vivas.length+" viagens",h("div",{class:"vj-grade"},vivas.map(vjCartao))));
    if(compradas.length)corpo.appendChild(rkSecao("Compradas","Próximas viagens",h("div",{class:"vj-grade"},compradas.map(vjCartao))));
    if(resto.length)corpo.appendChild(rkRecolher("Viagens que já passaram ou foram arquivadas",h("span",{class:"rac-t-legenda",text:String(resto.length)}),rkLista(resto.slice().reverse().map(function(v){return {titulo:v.titulo,sub:vjRota(v)+" · "+vjDatas(v)+(v.preco_pago?" · pagou "+vjR(v.preco_pago):""),href:"#viagens/v/"+v.id}}),true)));
    corpo.appendChild(vjAvisos());corpo.appendChild(vjFontes())}
  /* o ano do par de aeroportos do voo, o mesmo na lista e na página; sem saber o par, o mais barato */
  function vjParDe(anos,de,para){var k=de&&para?NUCLEO.viPar(de,para).join("-"):"";return k?anos.l.filter(function(x){return x.par.join("-")===k})[0]||null:anos.l[0]||null}
  /* a resposta de uma viagem, a mesma na lista e na página: a opinião da IA quando existe e ainda vale para o preço; senão, a conta fixa do núcleo */
  function vjResposta(v,voo){if(!voo||!(voo.p>0)||v.ida<=hojeISO())return null;var p=v.parecer,h0=VJ.d.precos.filter(function(x){return x.viagem_id===v.id&&x.tipo==="historico"&&x.estado==="ok"&&x.chave===NUCLEO.viChave(v)})[0],tip=NUCLEO.viTipico(v,voo,h0),par=vjParDe(vjAnos(v),voo.de,voo.para),f=par?NUCLEO.viFaixa(par.ano.q,NUCLEO.viTrecho(voo.p,v)):null,c=NUCLEO.viConselho(v,tip,f,hojeISO()),
      ia=p&&p.decisao&&p.motivo&&p.preco&&Math.abs(voo.p/p.preco-1)<0.05?{comprar:["ok","Vale comprar"],esperar:["info","Vale esperar"],tanto_faz:["neutro","Tanto faz"]}[p.decisao]:null;
    return {tip:tip,faixa:f,r:ia?{selo:ia[0],titulo:ia[1],motivo:p.motivo,muda:p.muda,fonte:"Opinião da IA em "+NUCLEO.viDM(p.dia)+", certeza "+String(p.certeza).replace("media","média")+". Não é garantia."}:c?Object.assign({fonte:tip?"Conta do RAC com a faixa de preço do Google para estas datas. Não é garantia.":"Conta do RAC com os 12 meses da ANAC. Não é garantia."},c):null}}
  function vjCartao(v){var p=vjLeituras(v,"grupo"),u=p[0]||null,ant=p.filter(function(x){return u&&Date.parse(u.em)-Date.parse(x.em)>20*36e5})[0]||null,pct=u&&ant?Math.round((u.menor/ant.menor-1)*100):null,q=u?vjResposta(v,{p:+u.menor,de:u.aero_de,para:u.aero_para}):null,comprada=v.estado==="comprada";
    return h("a",{class:"rac-card vj-cartao",href:"#viagens/v/"+v.id},h("div",{class:"vj-cartao-cab"},h("b",{class:"rac-t-cartao",text:v.titulo}),comprada?rkSelo("ok","Comprada"):v.estado==="pausada"?rkSelo("neutro","Pausada"):q&&q.r?rkSelo(q.r.selo,q.r.titulo):null),
      h("span",{class:"rac-t-sec",text:vjRota(v)}),h("span",{class:"rac-t-sec",text:vjDatas(v)+(vjPrazo(v)?" · "+vjPrazo(v):"")}),
      h("div",{class:"vj-preco"},h("b",{class:"rac-t-num",text:comprada?vjR(v.preco_pago):u?vjR(u.menor):"—"}),!comprada?rkDelta(pct,"alta","desde "+(ant?vjQuando(ant.em).replace("há ",""):"")):null),
      h("span",{class:"rac-t-legenda",text:comprada?"pago nas passagens · "+NUCLEO.viQuem(v):u?"passagens de ida"+(v.volta?" e volta":"")+" para "+NUCLEO.viQuem(v)+" · visto "+vjQuando(u.em):"esperando a primeira consulta · "+NUCLEO.viQuem(v)}))}
  function vjAvisos(){var sil=VJ.d.silencio,b=rkBtn("sec",sil?"Voltar a receber":"Silenciar os meus avisos"),st=h("p",{class:"rac-t-sec",role:"status",text:sil?"Seus avisos de Viagens estão silenciados. "+(isOwner()?"A Fernanda":"O Rayner")+" continua recebendo os próprios.":"Chegou no preço-alvo: avisa na hora. Novo menor preço ou queda de 10%: das 7h em diante."});
    b.onclick=function(){b.disabled=true;Promise.resolve(sil?SB.from("viagens_silencio").delete().eq("user_id",EU.id):SB.from("viagens_silencio").insert({user_id:EU.id})).then(sbOk).then(function(){VJ.d.silencio=!sil;vjDesenhar()},function(e){b.disabled=false;logErro("viagens",e);st.textContent="Não consegui mudar: "+vjTexto(e)})};
    return rkCard("Avisos no celular",h("div",{class:"rac-pilha"},st,sil?null:pushAparelho("Este aparelho ainda não recebe avisos do RAC."),h("div",{class:"vj-acoes"},b)),{variante:"plano"})}
  function vjFontes(){var st=h("p",{class:"rac-t-sec",text:"Consultas grátis do mês: conferindo…"});
    function diz(u){st.textContent=u&&u.ok&&u.restam!=null?"Consultas grátis do mês: restam "+u.restam+" de "+u.mes+" ("+u.reserva+" reservadas para o Radar de Preços). Hoje foram "+u.hoje+" em Viagens; o ritmo automático é de até "+u.porDia+" por dia, de dia e de madrugada.":"Não consegui conferir as consultas do mês agora."}
    if(VJ.uso)diz(VJ.uso);
    var rec=rkRecolher("De onde vêm os preços",null,h("div",{class:"rac-pilha"},h("p",{class:"rac-t-sec",text:"Preço de hoje e os últimos 60 dias: Google Flights, pela SerpApi. É o total do grupo, com taxas; mala despachada costuma ser à parte."}),
      h("p",{class:"rac-t-sec",text:"Histórico de 12 meses: tarifas vendidas ao público, publicadas pela ANAC (só voos no Brasil, com cerca de um mês de atraso, sem milhas nem taxa de embarque). Para comparar, o RAC tira a taxa média de "+vjR(NUCLEO.VI_TAXA)+" por trecho do preço de hoje."}),st));rec.addEventListener("toggle",function(){if(rec.open&&!VJ.uso)vjFuncao({tipo:"cota"}).then(function(r){if(r&&r.ok)VJ.uso=r;diz(r)},function(){diz(null)})});return rec}

  /* ---------- formulário ---------- */
  function vjFormulario(v){var hoje=hojeISO(),F=VJ.f;
    if(!F)F=VJ.f=v?{titulo:v.titulo,origem:v.origem.slice(),destino:v.destino.slice(),ida:v.ida,volta:v.volta||"",so_ida:!v.volta,adultos:v.adultos,criancas:v.criancas,bebes:v.bebes,malas:v.malas,alvo:v.alvo!=null?String(v.alvo).replace(".",","):"",pref:JSON.parse(JSON.stringify(v.pref||{}))}
      :{titulo:"",origem:["VCP","CGH"],destino:[],ida:"",volta:"",so_ida:false,adultos:2,criancas:0,bebes:0,malas:1,alvo:"",pref:{trajeto:"carro"}};
    F.nova=!v;var form=h("div",{class:"stack vj-form"}),ano=h("div"),err=h("p",{class:"vj-erro",role:"alert"}),bebe=h("div");
    function monta(){return {titulo:F.titulo.trim()||(F.destino.length?vjCidade(F.destino[0]):"Viagem")+(F.ida?" em "+NUCLEO.viDM(F.ida):""),origem:F.origem,destino:F.destino,ida:F.ida,volta:F.so_ida?null:F.volta||null,adultos:+F.adultos,criancas:+F.criancas,bebes:+F.bebes,malas:+F.malas,alvo:F.alvo?vjNum(F.alvo):null,pref:F.pref}}
    function viva(){if(F.ref)F.ref();ano.innerHTML="";if(F.origem.length&&F.destino.length)ano.appendChild(vjPainelAno(monta(),null));
      bebe.innerHTML="";var c=NUCLEO.viColo(VJ.nasc,monta());if(c)bebe.appendChild(rkAlerta("aviso",c.faz<=hoje?"O bebê já fez 2 anos":"Vai fazer 2 anos antes da volta","A partir de "+dataBR(c.faz)+" não pode mais viajar no colo: conte como criança, com assento próprio."))}
    F.redesenhar=function(){viva();if(F.aeros)F.aeros()};
    if(!v)form.appendChild(vjSeIa("viagens.frase",function(){var t=h("textarea",{rows:"2",placeholder:"Ex.: ir para Recife de 10 a 15 de abril, nós dois e a bebê, voo direto"}),b=rkBtn("sec","✨ Preencher"),st=h("p",{class:"rac-t-sec",role:"status"});
      b.onclick=function(){if(!t.value.trim()){st.textContent="Escreva a viagem numa frase.";return}b.disabled=true;st.textContent="Lendo…";racIA("viagens","viagens.frase",{texto:t.value.trim().slice(0,600),imagens:[]},{data:hoje}).then(function(r){b.disabled=false;
        if(!(r&&r.ok&&r.modo==="REAL"&&r.resultado&&!r.resultado._demo)){st.textContent=(r&&r.mensagem||"A IA não respondeu.")+" Preencha os campos abaixo.";return}
        vjDaFrase(F,r.resultado);VJ.msg={tipo:"info",titulo:"Confira antes de salvar",texto:"Preenchi com o que você escreveu. Nada foi salvo ainda."};VJ.raiz.innerHTML="";vjDesenhar()},function(e){b.disabled=false;logErro("rac-ia",e);st.textContent="Não consegui ler agora. Preencha os campos abaixo."})};
      return rkCard("Conte a viagem numa frase",h("div",{class:"rac-pilha"},vjCampo("Sua viagem",t),h("div",{class:"vj-acoes"},b),st),{variante:"plano"})}));
    var or=vjAeros("De onde sai",F.origem,["VCP","CGH","GRU"],viva),de=vjAeros("Para onde vai",F.destino,[],viva);F.aeros=function(){or.lista();de.lista()};
    form.appendChild(rkCard("Trajeto",h("div",{class:"rac-pilha"},or.el,de.el)));form.appendChild(ano);
    var ida=vjCampo("Ida",vjEntrada("date",F.ida,function(x){F.ida=x;if(vo.value&&vo.value<x){vo.value=x;F.volta=x}vo.min=x;viva()},{min:hoje})),vo=vjEntrada("date",F.volta,function(x){F.volta=x;viva()},{min:F.ida||hoje}),voc=vjCampo("Volta",vo);voc.hidden=F.so_ida;
    var P=F.pref,hor=function(k){return vjEntrada("time",P[k]||"",function(x){if(x)P[k]=x;else delete P[k]})},hv=h("div",{class:"vj-perna-f"},voc,vjCampo("Volta: sair a partir das",hor("volta_de")),vjCampo("Volta: sair até as",hor("volta_ate")));hv.hidden=F.so_ida;
    form.appendChild(rkCard("Datas, horários e quem vai",h("div",{class:"rac-pilha"},h("div",{class:"vj-perna-f"},ida,vjCampo("Ida: sair a partir das",hor("ida_de")),vjCampo("Ida: sair até as",hor("ida_ate"))),hv,
      vjMarca("Só ida",F.so_ida,function(x){F.so_ida=x;voc.hidden=x;hv.hidden=x;viva()}),
      h("div",{class:"vj-par vj-quem"},vjNumero("Adultos",F,"adultos",1,9,viva),vjNumero("Crianças (2 a 11)",F,"criancas",0,8,viva),vjNumero("Bebês de colo",F,"bebes",0,4,viva),vjNumero("Malas despachadas",F,"malas",0,10,viva)),bebe,
      vjMarca("Prefiro voo direto",P.direto,function(x){P.direto=x}),
      h("div",{class:"rac-pilha"},h("span",{class:"rac-campo-rotulo",text:"Companhias preferidas"}),h("div",{class:"vj-chips",role:"group","aria-label":"Companhias preferidas"},["Azul","Gol","LATAM"].map(function(n){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":(P.cias||[]).indexOf(n)>=0?"true":"false",text:n});b.onclick=function(){var l=(P.cias||[]).slice(),i=l.indexOf(n);if(i>=0)l.splice(i,1);else l.push(n);P.cias=l;b.setAttribute("aria-pressed",i<0?"true":"false")};return b})))),
      {origem:"Horário, voo direto e companhia são opcionais e não escondem nada: o RAC mostra o mais barato de todos e o mais barato do seu jeito."}));
    var volta=h("div",{class:"rac-pilha"},vjCampo("Como vão até o aeroporto",vjLista([["carro","Carro próprio"],["onibus","Ônibus"],["uber","Uber"],["outro","Carona ou outro, sem custo"]],P.trajeto||"carro",function(x){P.trajeto=x}),"Carro próprio soma combustível, pedágio e estacionamento."),vjMarca("Vamos alugar carro no destino",P.aluga,function(x){P.aluga=x}));
    var alvo=vjEntrada("text",F.alvo,function(x){F.alvo=x},{inputmode:"decimal",placeholder:"Ex.: 1.200"}),nome=vjEntrada("text",F.titulo,function(x){F.titulo=x},{maxlength:"80",placeholder:"O destino e a data, se ficar vazio"});
    var ref=h("div",{class:"rac-pilha"});F.ref=function(){ref.innerHTML="";ref.appendChild(vjAlvoRef(monta(),v,F.alvo?vjNum(F.alvo):null,function(x){F.alvo=x?String(x):"";alvo.value=F.alvo;F.ref()}))};
    form.appendChild(rkCard("Quando avisar",h("div",{class:"rac-pilha"},ref,vjCampo("Avisar quando as passagens do grupo chegarem a (opcional)",alvo,"Total de todos, a qualquer hora. Sem um valor, o RAC avisa se o preço cair 10% ou bater o menor já visto."))));
    form.appendChild(rkCard("Outros custos e nome",h("div",{class:"rac-pilha"},volta,vjCampo("Nome da viagem (opcional)",nome))));
    var ok=rkBtn("pri",v?"Salvar":"Criar e acompanhar");ok.onclick=function(){var n=monta();if(F.alvo&&!n.alvo){err.textContent="O preço-alvo não parece um valor em reais.";return}
      if(!F.so_ida&&!F.volta){err.textContent="Falta: escolha a data da volta (ou marque Só ida).";return}
      var e=NUCLEO.viConferir(n,hoje,!!v&&n.ida===v.ida);if(e.length){err.textContent="Falta: "+e.join("; ")+".";return}
      if(v&&n.alvo===(v.alvo==null?null:+v.alvo)&&JSON.stringify(n.pref)===JSON.stringify(v.pref)&&NUCLEO.viChave(n)===NUCLEO.viChave(v)&&n.titulo===v.titulo&&n.malas===v.malas){vjIr("#viagens/v/"+v.id);return}
      ok.disabled=true;err.textContent="";var id=v?v.id:(F.id=F.id||novoId()),mudou=!v||NUCLEO.viChave(n)!==NUCLEO.viChave(v);if(!v)n.id=id;
      Promise.resolve(v?SB.from("viagens").update(n).eq("id",id):SB.from("viagens").insert(n)).then(sbOk).catch(function(x){if(!v&&x&&(x.code==="23505"||/duplicate key/.test(x.message||"")))return null;throw x}).then(function(){VJ.f=null;VJ.d=null;VJ.msg=v?{tipo:"ok",titulo:"Viagem atualizada",texto:mudou?"Mudou a busca: o preço vai ser lido de novo.":""}:null;vjIr("#viagens/v/"+id);if(mudou)vjConsultar(id,true)},function(x){ok.disabled=false;logErro("viagens",x);err.textContent="Não consegui salvar: "+vjTexto(x)+". O que você preencheu continua aqui."})};
    form.appendChild(h("div",{class:"rac-pilha"},err,h("div",{class:"vj-acoes"},ok,rkLink("ter","Cancelar",v?"#viagens/v/"+v.id:"#viagens"))));viva();return form}
  /* o que ajuda a escolher o alvo: quanto custa hoje, quanto é normal e valores prontos para tocar. n = a viagem do formulário; v = a gravada, com leituras (se houver) */
  function vjAlvoRef(n,v,atual,escolhe){var B=h("div",{class:"rac-pilha"}),mesma=v&&NUCLEO.viChave(n)===NUCLEO.viChave(v),c=mesma?vjDetalhe(v):null,voo=c&&c.grupo?NUCLEO.viMelhores((c.grupo.opcoes||{}).voos||[],{}).menor:null,s=c&&c.hist&&c.hist.serie&&c.hist.serie.dias||[],a=n.origem.length&&n.destino.length?vjAnos(n):{l:[]},par=voo?vjParDe(a,voo.de,voo.para):a.l[0],f=par?NUCLEO.viFaixas(par.ano.q):null,t=voo?NUCLEO.viTipico(n,voo,c.hist):null,
      l=NUCLEO.viAlvos(n,{hoje:voo?voo.p:null,menor:s.length>1?Math.min.apply(null,s.map(function(x){return x[1]}))*NUCLEO.viAssentos(n):null,faixas:f}),meio=f?NUCLEO.viGrupo(f.meio,n):null;
    B.appendChild(h("p",{class:"rac-t-sec",text:voo?"Hoje: "+vjR(voo.p)+(t?". O normal nestas datas vai de "+vjR(t.de)+" a "+vjR(t.ate):"")+".":meio?"Nesta rota, a viagem de vocês costuma custar por volta de "+vjR(meio)+". Se preferir, deixe vazio: depois da primeira consulta o RAC mostra o preço das suas datas e sugere um alvo.":"Escolha o trajeto para ver quanto costuma custar. Se preferir, deixe vazio e defina depois, já com o preço de hoje na tela."}));
    if(l.length)B.appendChild(h("div",{class:"vj-chips",role:"group","aria-label":"Sugestões de preço-alvo"},l.map(function(x){var b=h("button",{type:"button",class:"rac-chip vj-chip-2","aria-pressed":atual===x.valor?"true":"false"},h("b",{text:vjR(x.valor)}),h("span",{class:"rac-t-legenda",text:x.rotulo}));b.onclick=function(){escolhe(atual===x.valor?null:x.valor)};return b})));
    return B}
  /* o alvo escolhido na própria página da viagem, sem abrir o formulário inteiro */
  function vjAlvoCartao(v){var F=VJ.aberto.alvo,err=h("p",{class:"vj-erro",role:"alert"}),e=vjEntrada("text",F.valor,function(x){F.valor=x},{inputmode:"decimal",placeholder:"Outro valor"}),ok=rkBtn("pri","Salvar alvo"),nao=rkBtn("ter","Cancelar"),sem=v.alvo?rkBtn("ter","Tirar o alvo"):null,ref=h("div");
    function mostra(){ref.innerHTML="";ref.appendChild(vjAlvoRef(v,v,F.valor?vjNum(F.valor):null,function(x){F.valor=x?String(x):"";e.value=F.valor;mostra()}))}
    function grava(x){ok.disabled=true;vjMudar(v,{alvo:x},{tipo:"ok",titulo:x?"Alvo definido: "+vjR(x):"Alvo retirado",texto:x?"O RAC avisa na hora em que as passagens chegarem a esse valor.":"O RAC continua avisando quedas de 10% e novos menores preços."}).then(function(){VJ.aberto.alvo=null;vjDesenhar()})}
    ok.onclick=function(){var x=F.valor?vjNum(F.valor):null;if(!x){err.textContent="Toque em uma sugestão ou escreva um valor em reais.";return}grava(x)};nao.onclick=function(){VJ.aberto.alvo=null;vjDesenhar()};if(sem)sem.onclick=function(){grava(null)};mostra();
    return h("div",{class:"rac-pilha vj-op",id:"vj-alvo"},h("b",{class:"rac-t-cartao",text:"Avisar quando chegar a"}),ref,vjCampo("Valor total das passagens",e),err,h("div",{class:"vj-acoes"},ok,nao,sem))}
  function vjNumero(rot,F,k,mi,ma,mudou){var ops=[];for(var i=mi;i<=ma;i++)ops.push([String(i),String(i)]);return vjCampo(rot,vjLista(ops,String(F[k]),function(x){F[k]=+x;mudou()}))}
  function vjDaFrase(F,r){function cid(n){var a=n?NUCLEO.viAcharAero(VJ.aero,n)[0]:null;if(!a)return [];var l=a[4]?VJ.aero.filter(function(x){return x[4]&&x[1]===a[1]}).map(function(x){return x[0]}).slice(0,3):[];return l.length?l:[a[0]]}
    var de=/sorocaba/i.test(r.origem||"")?[]:cid(r.origem);if(de.length)F.origem=de;var pa=cid(r.destino);if(pa.length)F.destino=pa;
    if(r.ida)F.ida=r.ida;if(r.volta){F.volta=r.volta;F.so_ida=false}["adultos","criancas","bebes","malas"].forEach(function(k){if(r[k]>=0&&!(k==="adultos"&&r[k]<1))F[k]=r[k]});if(r.direto)F.pref.direto=true;["ida_de","ida_ate","volta_de","volta_ate"].forEach(function(k){if(r[k])F.pref[k]=r[k]});if(r.alvo>0)F.alvo=String(r.alvo).replace(".",",")}
  /* escolha de até 3 aeroportos: atalhos, busca por cidade e os escolhidos em chips que saem no toque */
  function vjAeros(rot,sel,atalhos,mudou){var chips=h("div",{class:"vj-chips"}),res=h("div",{class:"vj-sug"}),q=h("input",{type:"search",autocomplete:"off",placeholder:"Cidade ou código do aeroporto"});
    function lista(){chips.innerHTML="";sel.concat(atalhos.filter(function(x){return sel.indexOf(x)<0})).forEach(function(c){var on=sel.indexOf(c)>=0,b=h("button",{type:"button",class:"rac-chip","aria-pressed":on?"true":"false",text:c+" · "+vjCidade(c)});
      b.onclick=function(){if(on)sel.splice(sel.indexOf(c),1);else if(sel.length<3)sel.push(c);else return;lista();mudou()};chips.appendChild(b)});sugere()}
    function sugere(){res.innerHTML="";if(!q.value.trim())return;var l=NUCLEO.viAcharAero(VJ.aero,q.value).filter(function(a){return sel.indexOf(a[0])<0});
      if(!l.length){res.appendChild(h("p",{class:"rac-t-sec",text:VJ.aero?"Não achei este aeroporto.":"Carregando os aeroportos…"}));return}
      l.slice(0,6).forEach(function(a){var b=h("button",{type:"button",class:"vj-sug-item"},h("b",{text:a[1]+" ("+a[0]+")"}),h("span",{class:"rac-t-legenda",text:a[2]+" · "+a[3]}));b.onclick=function(){if(sel.length>=3){res.innerHTML="";res.appendChild(h("p",{class:"rac-t-sec",text:"São no máximo 3 aeroportos: tire um para trocar."}));return}sel.push(a[0]);q.value="";lista();mudou()};res.appendChild(b)})}
    q.oninput=sugere;lista();return {el:h("div",{class:"rac-pilha"},vjCampo(rot,q,"Até 3 aeroportos: a busca olha todos de uma vez."),res,chips),lista:lista}}

  /* ---------- o ano da rota (ANAC) ---------- */
  /* sem preço de hoje (ao criar): o que é barato e o que é caro nesta rota. Com preço: o veredito e o gráfico dos 12 meses */
  function vjPainelAno(v,voo){var a=vjAnos(v),c=[];
    if(!a.l.length)return rkCard("Quanto costuma custar para vocês",a.lendo?rkEstado("carregando","Lendo os 12 meses…"):h("p",{class:"rac-t-sec",text:"A ANAC não publica tarifas desta rota (ela só cobre voos no Brasil com venda regular). O RAC compara com os 60 dias do Google e com as próprias consultas."}),{variante:"plano"});
    a.l.forEach(function(x){var f=NUCLEO.viFaixas(x.ano.q);c.push(h("div",{class:"vj-ano"},h("b",{class:"rac-t-cartao",text:vjParNome(v,x.par)}),h("div",{class:"vj-faixas"},
      [["Menor do ano",f.menor],["Ótimo até",f.otimo],["Preço do meio",f.meio],["Caro acima de",f.caro]].map(function(z){return h("div",null,h("span",{class:"rac-t-legenda",text:z[0]}),h("b",{text:vjR(NUCLEO.viGrupo(z[1],v))}))}))))});
    return rkCard("Quanto costuma custar para vocês",h("div",{class:"rac-pilha"},c),{origem:"Total para "+NUCLEO.viQuem(v)+(v.volta?", ida e volta":", só ida")+", com taxas: conta do RAC sobre as passagens vendidas na rota em 12 meses, em qualquer data de voo (ANAC, "+vjPeriodo(a.l[0].ano)+")."})}
  /* "Congonhas → Uberlândia", no sentido da viagem */
  function vjParNome(v,par){var i=v.origem.indexOf(par[0])>=0?0:1;return vjAero(par[i])+" → "+vjCidade(par[1-i])}
  function vjPeriodo(a){var m=function(x){return VJ_MES[+x.slice(5,7)-1]+"/"+x.slice(0,4)};return m(a.de)+" a "+m(a.ate)}
  /* 12 colunas: o preço do meio de cada mês, com a linha do preço de hoje; troca de aeroporto e de companhia */
  function vjGraficoAno(v,voo){var a=vjAnos(v);if(!a.l.length)return null;var k=VJ.par||(voo?NUCLEO.viPar(voo.de,voo.para).join("-"):a.l[0].par.join("-")),x=a.l.filter(function(y){return y.par.join("-")===k})[0]||a.l[0],cias=Object.keys(x.ano.cias||{}).filter(function(c){return x.ano.cias[c].n>=100}).sort(function(p,q){return x.ano.cias[q].n-x.ano.cias[p].n}).slice(0,4),
      NOME={AZU:"Azul",GLO:"Gol",TAM:"LATAM",PTB:"VOEPASS",ABJ:"Abaeté"},cia=cias.indexOf(VJ.cia)>=0?VJ.cia:"",G=function(n){return n?NUCLEO.viGrupo(n,v):null},hoje=voo?voo.p:null,B=x.ano.meses.map(function(m){var md=cia?(m[5]||{})[cia]:m[4];return {mes:VJ_MES[+m[0].slice(5,7)-1],ano:m[0].slice(0,4),nome:VJ_MES[+m[0].slice(5,7)-1]+"/"+m[0].slice(0,4),v:G(md),n:m[1],min:G(m[2]),p25:G(m[3])}}),
      mx=Math.max.apply(null,B.map(function(b){return b.v||0}).concat([hoje||0]))*1.05||1,curto=function(n){return n>=1000?String(Math.round(n/100)/10).replace(".",",")+"k":String(Math.round(n))};
    function chips(l,sel,muda,nome){return h("div",{class:"vj-chips",role:"group","aria-label":nome},l.map(function(o){var b=h("button",{type:"button",class:"rac-chip","aria-pressed":o[0]===sel?"true":"false",text:o[1]});b.onclick=function(){muda(o[0]);vjDesenhar()};return b}))}
    var gr=h("div",{class:"vj-meses"},B.map(function(b,i){var c=h("button",{type:"button",class:"vj-mes","aria-label":b.nome+": "+(b.v?vjR(b.v):"sem venda")},h("span",{class:"vj-mes-v"},b.v?[h("span",{class:"vj-so-largo",text:vjR(b.v)}),h("span",{class:"vj-so-estreito",text:curto(b.v)})]:"–"),h("span",{class:"vj-mes-t"},h("span",{class:"vj-mes-f",style:"height:"+(b.v?Math.max(2,b.v/mx*100):0).toFixed(1)+"%"}),hoje?h("i",{class:"vj-mes-hoje",style:"bottom:"+(hoje/mx*100).toFixed(1)+"%"}):null),h("span",{class:"vj-mes-l",text:b.mes}),h("span",{class:"vj-mes-l",text:i===0||b.mes==="jan"?"’"+b.ano.slice(2):"\u00a0"}));
      racDica.ligar(c,function(){return [b.nome+(cia?" · "+NOME[cia]:""),b.v?"meio "+vjR(b.v)+(cia?"":" · 1 em 4 até "+vjR(b.p25)+" · menor "+vjR(b.min)+" · "+b.n.toLocaleString("pt-BR")+" passagens"):"sem venda no mês"]});return c}));
    var com=B.filter(function(b){return b.v}).sort(function(p,q){return p.v-q.v}),lo=com[0],hi=com[com.length-1];
    return h("div",{class:"rac-pilha"},a.l.length>1?chips(a.l.map(function(y){return [y.par.join("-"),vjParNome(v,y.par)]}),x.par.join("-"),function(z){VJ.par=z},"Aeroportos"):null,cias.length>1?chips([["","Todas"]].concat(cias.map(function(c){return [c,NOME[c]||c]})),cia,function(z){VJ.cia=z},"Companhias"):null,
      vjTituloGrafico(vjParNome(v,x.par)+(v.volta?", ida e volta":", só ida")+(cia?", "+NOME[cia]:""),"Passagens vendidas de "+vjPeriodo(x.ano)+". Total para "+NUCLEO.viQuem(v)+", com taxas."),gr,
      hoje?h("p",{class:"rac-t-sec vj-leg"},h("i",{"aria-hidden":"true"}),"linha tracejada: preço de hoje, "+vjR(hoje)):null,com.length>1?h("p",{class:"rac-t-sec",text:"Mês mais barato para comprar: "+lo.nome+" ("+vjR(lo.v)+"). Mais caro: "+hi.nome+" ("+vjR(hi.v)+")."}):null,
      h("p",{class:"rac-t-legenda",text:"O mês é o da compra, não o do voo. Cada barra é o preço do meio: metade das passagens saiu por menos. Fonte: ANAC."}),h("span",{class:"rac-t-legenda vj-so-estreito",text:"1,5k = R$ 1.500."}))}
  function vjTituloGrafico(tit,sub){return h("div",{class:"vj-gtit"},h("b",{class:"rac-t-cartao",text:tit}),h("span",{class:"rac-t-sec",text:sub}))}
  /* linha do preço dia a dia; toque ou arraste mostra o dia (racDica); menor, maior e último ficam sempre escritos */
  function vjLinha(s,rotulo,alvo){if(s.length<2)return null;var vs=s.map(function(x){return x[1]}),mi=Math.min.apply(null,vs.concat(alvo?[alvo]:[])),ma=Math.max.apply(null,vs.concat(alvo?[alvo]:[])),W=320,H=96,d0=s[0][0],dt=Math.max(1,NUCLEO.viDias(d0,s[s.length-1][0])),X=function(x){return s[0].length>2?s.indexOf(x)/(s.length-1)*W:NUCLEO.viDias(d0,x[0])/dt*W},Y=function(p){return ma===mi?H/2:4+(ma-p)/(ma-mi)*(H-8)};
    var b=h("button",{type:"button",class:"vj-linha","aria-label":rotulo+": menor "+vjR(Math.min.apply(null,vs))+", maior "+vjR(Math.max.apply(null,vs))+", último "+vjR(vs[vs.length-1])});
    b.innerHTML='<svg viewBox="0 0 '+W+" "+H+'" preserveAspectRatio="none" aria-hidden="true">'+(alvo?'<line class="vj-l-alvo" x1="0" x2="'+W+'" y1="'+Y(alvo).toFixed(1)+'" y2="'+Y(alvo).toFixed(1)+'"/>':"")+'<polyline points="'+s.map(function(x){return X(x).toFixed(1)+","+Y(x[1]).toFixed(1)}).join(" ")+'"/></svg>';
    function mostra(e){var r=b.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W,m=s[0];s.forEach(function(x){if(Math.abs(X(x)-px)<Math.abs(X(m)-px))m=x});racDica.em(r.left+X(m)/W*r.width,r.top+Y(m[1])/H*r.height,dataBR(m[0])+(m[2]?" "+m[2]:""),vjR(m[1]))}
    b.onpointermove=mostra;b.onclick=mostra;b.onpointerleave=function(){racDica.fechar()};b.onblur=function(){racDica.fechar()};
    var it=function(t,x){return h("span",null,t+" ",h("b",{text:vjR(x)}))};
    return h("div",{class:"vj-linha-c"},b,h("div",{class:"vj-eixo rac-t-legenda"},h("span",{text:dataBR(d0)}),h("span",{text:dataBR(s[s.length-1][0])})),h("div",{class:"vj-num rac-t-sec"},it("menor",Math.min.apply(null,vs)),it("maior",Math.max.apply(null,vs)),it("último",vs[vs.length-1]),alvo?it("alvo",alvo):null))}

  /* ---------- a página da viagem ---------- */
  function vjPagina(v){var c=vjDetalhe(v),S=h("div",{class:"stack"}),op=c.grupo&&c.grupo.opcoes||{},voos=op.voos||[],m=NUCLEO.viMelhores(voos,v.pref),comprada=v.estado==="comprada",passou=v.ida<=hojeISO();
    if(comprada)S.appendChild(vjComprada(v,m.jeito||m.menor));
    if(c.lendo&&!c.grupo&&!comprada){S.appendChild(rkEstado("carregando","Lendo os preços…"));return S}
    if(c.erro)S.appendChild(rkAlerta("erro","Não consegui ler os preços guardados",c.erro));
    var bb=NUCLEO.viColo(VJ.nasc,v),al=bb&&!passou?rkAlerta("aviso","O bebê vai precisar de assento",(bb.faz<=hojeISO()?"Fez":"Faz")+" 2 anos em "+dataBR(bb.faz)+", antes da volta. Conte como criança para ver o preço certo.",rkLink("ter","Editar a viagem","#viagens/editar/"+v.id)):null;
    var orc=vjCustoConta(v,comprada?Object.assign({},m.menor||{de:v.origem[0],para:v.destino[0],cia:["comprado"],sai:""},{p:+v.preco_pago}):m.jeito||m.menor);
    if(!comprada)S.appendChild(vjResumo(v,m,c,passou,op,orc));if(al)S.appendChild(al);
    if(VJ.aberto.compra&&!comprada)S.appendChild(vjComprei(v,m.menor));
    if(comprada)S.appendChild(vjCustos(v,orc,voos,true));
    else if(m.menor){var A=[["voos","Voos"],["custo","Custo total"],["hist","Histórico"]],aba=VJ.aberto.aba||"voos";
      S.appendChild(h("div",{class:"vj-abas",role:"tablist","aria-label":"Partes da viagem"},A.map(function(a){var b=h("button",{type:"button",class:"rac-chip",role:"tab",id:"vj-aba-"+a[0],"aria-controls":"vj-painel","aria-selected":a[0]===aba?"true":"false",text:a[1]});b.onclick=function(){vjAba(a[0])};return b})));
      var P=h("div",{class:"stack",id:"vj-painel",role:"tabpanel","aria-labelledby":"vj-aba-"+aba});
      if(aba==="voos"){vjVoosAba(v,m,voos,P);if(!passou)P.appendChild(vjVizinhas(v,m.menor))}else if(aba==="custo")P.appendChild(vjCustos(v,orc,voos,false));else vjHistoricoAba(v,m.menor,c,P);
      S.appendChild(P)}
    else S.appendChild(vjPainelAno(v));
    S.appendChild(vjRodape(v));return S}
  function vjAba(a,rola){VJ.aberto.aba=a;vjDesenhar();if(rola)rkIrPara(".vj-abas");else{var b=document.getElementById("vj-aba-"+a);if(b)b.focus({preventScroll:true})}}
  /* a resposta primeiro: comprar ou esperar, o preço do grupo, onde ele cai na faixa normal destas datas e os três números que mais importam */
  function vjResumo(v,m,c,passou,op,orc){var voo=m.menor,oc=vjOcupado(v),at=rkBtn(voo?"ter":"sec",oc==="consultar"?"Consultando…":"Atualizar agora",VJ.ocupado?{disabled:""}:{});at.onclick=function(){vjConsultar(v.id)};
    if(!voo)return rkCard("Passagens",passou?h("p",{class:"rac-t-sec",text:"A data da ida já passou."}):rkEstado(oc==="consultar"?"carregando":"vazio",oc==="consultar"?"Consultando o preço agora. Leva até um minuto…":"Ainda não há preço para estas datas. O RAC consulta sozinho; se preferir, peça agora.",VJ.ocupado?null:at));
    var q=vjResposta(v,voo),r=q&&q.r,t=q&&q.tip,n=NUCLEO.viAssentos(v),B=h("div",{class:"rac-pilha"}),d=vjDetalheDe(v,voo),ag=d&&(d.vendas||[]).filter(function(x){return x.p<voo.p&&!x.cia}).sort(function(a,b){return a.p-b.p})[0],sg=c.hist&&c.hist.serie&&c.hist.serie.dias||[],mi=sg.length>1?Math.min.apply(null,sg.map(function(x){return x[1]}))*n:null;
    if(r)B.appendChild(h("div",{class:"vj-resp vj-resp--"+r.selo},h("b",{class:"vj-resp-t",text:r.titulo}),h("p",{class:"rac-t-texto",text:r.motivo}),r.muda?h("p",{class:"rac-t-sec",text:"Muda se: "+r.muda}):null,h("span",{class:"rac-t-legenda",text:r.fonte})));
    B.appendChild(h("div",{class:"vj-grande"},h("b",{class:"rac-t-num",text:vjR(voo.p)}),h("span",{class:"rac-t-sec",text:"passagens de "+(v.volta?"ida e volta":"ida")+" para "+NUCLEO.viQuem(v)+", com taxas"+(n>1?" · "+vjR(voo.p/n)+" por "+(+v.criancas?"assento":"adulto"):"")})));
    if(ag)B.appendChild(h("p",{class:"rac-t-sec",text:"Por agência, sai a partir de "+vjR(ag.p)+" ("+ag.quem+")."}));
    if(t)B.appendChild(h("div",{class:"vj-regua",role:"img","aria-label":"Nestas datas, o normal vai de "+vjR(t.de)+" a "+vjR(t.ate)+". Hoje: "+vjR(voo.p)+"."},h("div",{class:"vj-regua-b"},h("i",{class:"vj-regua-n"}),h("i",{class:"vj-regua-h",style:"left:"+t.pos+"%"})),
      h("div",{class:"vj-regua-l rac-t-legenda"},h("span",{text:"barato"}),h("span",{text:"normal: "+vjR(t.de)+" a "+vjR(t.ate)}),h("span",{text:"caro"}))));
    var K=function(rot,val,sub,aba){var b=h("button",{type:"button",class:"vj-fato"},h("span",{class:"rac-t-legenda",text:rot}),h("b",{text:val}),h("span",{class:"rac-t-legenda",text:sub}));b.onclick=function(){vjAba(aba,true)};return b};
    B.appendChild(h("div",{class:"vj-fatos"},K("Viagem inteira",vjR(orc.total),orc.falta.length?"falta cotar "+orc.falta.length+(orc.falta.length===1?" item":" itens"):"tudo somado","custo"),mi?K("Menor em "+sg.length+" dias",vjR(mi),voo.p<=mi*1.005?"é o preço de hoje":vjR(voo.p-mi)+" a menos que hoje","hist"):null));
    if(!passou){var link=op.url||"https://www.google.com/travel/flights?q="+encodeURIComponent("voos de "+voo.de+" para "+voo.para+" em "+v.ida+(v.volta?" até "+v.volta:"")),cp=rkBtn("sec","✓ Comprei");cp.onclick=function(){VJ.aberto.compra={valor:String(voo.p).replace(".",","),data:hojeISO(),obs:""};vjDesenhar();rkIrPara("#vj-comprei")};
      B.appendChild(h("div",{class:"vj-acoes"},vjFora("Abrir no Google Flights",link,"pri"),cp));
      B.appendChild(h("div",{class:"vj-aviso"},h("p",{class:"rac-t-sec",text:v.estado==="pausada"?"Acompanhamento pausado: sem consultas e sem avisos.":VJ.d.silencio?"Seus avisos de Viagens estão silenciados.":v.alvo?"Seu alvo: "+vjR(v.alvo)+(voo.p<=v.alvo?" · chegou!":" · faltam "+vjR(voo.p-v.alvo))+". O RAC avisa na hora.":"O RAC avisa se cair 10% ou bater o menor preço já visto."}),v.estado!=="pausada"&&!VJ.d.silencio&&!VJ.aberto.alvo?(function(){var b=rkBtn("ter",v.alvo?"Mudar o alvo":"Definir preço-alvo");b.onclick=function(){VJ.aberto.alvo={valor:v.alvo?String(v.alvo).replace(".",","):""};vjDesenhar();rkIrPara("#vj-alvo")};return b})():null));if(VJ.aberto.alvo)B.appendChild(vjAlvoCartao(v))}
    B.appendChild(h("div",{class:"vj-visto"},h("span",{class:"rac-t-legenda",text:"Preço visto "+vjQuando(c.grupo.em)+"."}),passou?null:at));
    return rkCard(null,B)}
  function vjDur(m){return m?Math.floor(m/60)+"h"+(m%60?("0"+m%60).slice(-2):""):""}
  function vjVoo(x,pref,volta){var f=NUCLEO.viTemPref(pref,volta)?NUCLEO.viFalta(x,pref,volta):[];
    return h("div",{class:"vj-voo"},h("div",{class:"vj-voo-c"},h("b",{class:"rac-t-cartao",text:x.sai+" → "+x.chega+(x.mais?" (+"+x.mais+")":"")}),h("span",{class:"rac-t-sec",text:vjVooSub(x)}),f.length?h("span",{class:"rac-t-legenda",text:f.join(", ")}):null),h("b",{class:"vj-voo-p",text:vjR(x.p)}))}
  function vjVooSub(x){return [x.cia.join(" e "),x.de+" → "+x.para,vjDur(x.min),x.esc?x.esc+(x.esc===1?" escala":" escalas"):"direto"].filter(Boolean).join(" · ")}
  function vjMesmo(a,b){return !!(a&&b)&&a.sai===b.sai&&a.voo.join()===b.voo.join()}
  /* a volta e os vendedores só valem para a ida que foi consultada */
  function vjDetalheDe(v,voo){var d=v.detalhe;return d&&d.em&&d.ida&&vjMesmo(d.ida,voo)?d:null}
  function vjPerna(rot,dia,x){return h("div",{class:"vj-perna"},h("span",{class:"rac-t-rotulo",text:rot+" · "+NUCLEO.viDS(dia)}),x?h("b",{class:"vj-perna-h",text:x.sai+" → "+x.chega+(x.mais?" (+"+x.mais+")":"")}):null,x?h("span",{class:"rac-t-sec",text:vjVooSub(x)}):h("span",{class:"rac-t-sec",text:"Horário ainda não consultado."}))}
  function vjVoosAba(v,m,voos,P){var pref=v.pref||{},tem=NUCLEO.viTemPref(pref),igual=vjMesmo(m.jeito,m.menor),oc=vjOcupado(v),alvo=m.jeito||m.menor,d=vjDetalheDe(v,alvo),passou=v.ida<=hojeISO();
    function pede(txt){var b=rkBtn("sec",oc==="detalhe"?"Consultando…":txt,VJ.ocupado?{disabled:""}:{});b.onclick=function(){vjPedir(v,"detalhe")};return b}
    function cartao(tit,x,extra){var dx=vjDetalheDe(v,x);return rkCard(tit,h("div",{class:"rac-pilha"},vjPerna("Ida",v.ida,x),v.volta?vjPerna("Volta",v.volta,dx&&dx.volta):null,extra?h("p",{class:"rac-t-sec",text:extra}):null,!passou&&!dx&&vjMesmo(x,alvo)?h("div",{class:"vj-acoes"},pede(v.volta?"Ver a volta e onde comprar":"Ver onde comprar")):null,!dx&&oc==="detalhe"&&vjMesmo(x,alvo)?h("p",{class:"rac-t-sec",role:"status",text:"Buscando "+(v.volta?"a volta e ":"")+"quem vende. Leva cerca de um minuto."}):null),{acao:h("b",{class:"vj-voo-p",text:vjR(x.p)})})}
    P.appendChild(cartao(igual?"Mais barato, e do seu jeito":"Mais barato de todos",m.menor));
    if(tem&&!igual){if(m.jeito)P.appendChild(cartao("Mais barato do seu jeito",m.jeito,"Custa "+vjR(m.jeito.p-m.menor.p)+" a mais."));else P.appendChild(rkCard("Mais barato do seu jeito",h("p",{class:"rac-t-sec",text:"Nenhum voo atende tudo o que você prefere nestas datas."})))}
    if(d&&(d.vendas||[]).length){var L=d.vendas.slice().sort(function(a,b){return a.p-b.p}),topo=L.slice(0,1).concat(L.filter(function(x,i){return i>0&&x.cia}).slice(0,1));if(topo.length<2&&L[1])topo.push(L[1]);var resto=L.filter(function(x){return topo.indexOf(x)<0}),li=function(x){return h("li",null,h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:x.quem||"Vendedor"}),h("span",{class:"rac-t-legenda",text:(x.cia?"site da companhia":"agência")+(x===L[0]?" · mais barato":"")})),h("b",{class:"vj-voo-p",text:vjR(x.p)}))},bag=NUCLEO.viBagagem(d.bagagem);
      P.appendChild(rkCard("Onde comprar",h("div",{class:"rac-pilha"},h("ul",{class:"vj-custos"},topo.map(li)),resto.length?rkRecolher("Outros vendedores",h("span",{class:"rac-t-legenda",text:String(resto.length)}),h("ul",{class:"vj-custos"},resto.map(li))):null,
        h("p",{class:"rac-t-sec",text:"Bagagem: "+(bag.length?bag.join("; ")+".":"o Google não informou.")+(+v.malas>0&&!/despachad/.test(bag.join())?" A mala despachada é cobrada à parte.":"")}),L[0]&&!L[0].cia?h("p",{class:"rac-t-sec",text:"Em agência, confira as taxas e a regra de cancelamento antes de pagar."}):null,passou?null:h("div",{class:"vj-visto"},h("span",{class:"rac-t-legenda",text:"Total do grupo, visto "+vjQuando(d.em)+"."}),pede("Ver de novo")))))}
    var ou=voos.filter(function(x){return !vjMesmo(x,m.menor)&&!vjMesmo(x,m.jeito)}),ov=d?(d.voltas||[]).filter(function(x){return !vjMesmo(x,d.volta)}):[];
    if(ou.length||ov.length)P.appendChild(rkCard("Outros horários",h("div",{class:"rac-pilha"},ou.length?rkRecolher("Ida · "+NUCLEO.viDS(v.ida),h("span",{class:"rac-t-legenda",text:ou.length+(ou.length===1?" voo":" voos")}),h("div",{class:"vj-voos"},ou.map(function(x){return vjVoo(x,pref)}))):null,ov.length?rkRecolher("Volta · "+NUCLEO.viDS(v.volta),h("span",{class:"rac-t-legenda",text:ov.length+(ov.length===1?" voo":" voos")}),h("div",{class:"vj-voos"},ov.map(function(x){return vjVoo(x,pref,true)}))):null),{origem:v.volta?"Cada preço já é o total de ida e volta do grupo.":"Total do grupo."}))}
  function vjHistoricoAba(v,voo,c,P){var n=NUCLEO.viAssentos(v),ls=vjLeituras(v,"grupo").slice().reverse().map(function(p){var b=NUCLEO.viBrasilia(Date.parse(p.em));return [b.dia,+p.menor,b.hora+"h"]}),sg=(c.hist&&c.hist.serie&&c.hist.serie.dias||[]).map(function(x){return [x[0],x[1]*n]}),l1=vjLinha(sg,"Preço no Google"),l2=vjLinha(ls,"Preço visto pelo RAC",v.alvo?+v.alvo:null);
    var perna="ida "+NUCLEO.viDS(v.ida)+(v.volta?" e volta "+NUCLEO.viDS(v.volta):""),par=c.hist&&c.hist.aero_de?vjAero(c.hist.aero_de)+" → "+vjCidade(c.hist.aero_para):vjRota(v);
    P.appendChild(rkCard("O preço da sua viagem, dia a dia",l1?h("div",{class:"rac-pilha"},vjTituloGrafico(par+", "+perna,"Quanto custava em cada dia, de "+dataBR(sg[0][0])+" a "+dataBR(sg[sg.length-1][0])+". Total para "+n+(n===1?" assento":" assentos")+", com taxas."),l1):h("p",{class:"rac-t-sec",text:"O Google ainda não informou o histórico destas datas."}),l1?{origem:"Fonte: Google Flights"+(n>1?", que informa o preço de 1 adulto; o RAC multiplica por "+n+".":".")}:null));
    if(l2)P.appendChild(rkCard("O que o RAC já consultou",h("div",{class:"rac-pilha"},vjTituloGrafico(vjRota(v)+", "+perna,ls.length+" consultas, de "+dataBR(ls[0][0])+" a "+dataBR(ls[ls.length-1][0])+". Total para "+NUCLEO.viQuem(v)+", com taxas."),l2)));
    var a=vjAno(voo.de,voo.para),f=a?NUCLEO.viFaixa(a.q,NUCLEO.viTrecho(voo.p,v)):null,g=vjGraficoAno(v,voo);
    P.appendChild(rkCard("Quanto a rota custou em 12 meses",h("div",{class:"rac-pilha"},f?h("div",{class:"vj-acoes"},vjSelo(f.faixa),h("span",{class:"rac-t-sec",text:NUCLEO.viFrase(f.pct).replace(/^./,function(x){return x.toUpperCase()})+", contando qualquer data de voo."})):null,g||h("p",{class:"rac-t-sec",text:"Sem o histórico de 12 meses da ANAC para esta rota."}))))}

  /* ---------- o custo da viagem inteira ---------- */
  var VJ_TIPO={estacionamento:"Estacionamento",combustivel:"Combustível",pedagio:"Pedágio",onibus:"Ônibus até o aeroporto",uber:"Uber até o aeroporto",malas:"Malas despachadas",aluguel:"Carro alugado",outro:"Outro gasto"};
  function vjCustoConta(v,voo){return NUCLEO.viOrcamento(v,voo,VJ.d.custos.filter(function(c){return c.viagem_id===v.id}),VJ.carro)}
  function vjCustos(v,o,voos,comprada){var cs=VJ.d.custos.filter(function(c){return c.viagem_id===v.id}),B=h("div",{class:"rac-pilha"});
    B.appendChild(h("div",{class:"vj-grande"},h("b",{class:"rac-t-num",text:vjR(o.total)}),h("span",{class:"rac-t-sec",text:o.falta.length?"ainda sem "+o.falta.join(" e ").toLowerCase():"saindo de "+(NUCLEO.VI_REF[o.aero]?NUCLEO.VI_REF[o.aero].nome:vjCidade(o.aero))+", ida e volta"})));
    var U=h("ul",{class:"vj-custos"});o.linhas.forEach(function(x){var li=h("li",null,h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:x.nome}),x.obs&&!(comprada&&x.k==="voo")?h("span",{class:"rac-t-legenda",text:x.obs}):null),h("div",{class:"vj-custo-v"},x.valor!=null?h("b",{text:vjR(x.valor)}):rkSelo("aviso","falta cotar"),x.sit?h("span",{class:"rac-t-legenda",text:comprada&&x.k==="voo"?"pago":NUCLEO.VI_SIT[x.sit]}):null),
      x.k!=="voo"?(function(){var b=rkBtn("ter",x.valor==null?"Informar":"Trocar",{"aria-label":(x.valor==null?"Informar ":"Trocar ")+x.nome});b.onclick=function(){VJ.aberto.custo={tipo:x.k,titulo:"",valor:"",aero:x.aero||""};vjDesenhar();rkIrPara("#vj-custo-form")};return b})():h("span",{class:"vj-custo-vazio"}));U.appendChild(li)});B.appendChild(U);
    var pa=voos.length?NUCLEO.viPorAeroporto(v,voos,cs,VJ.carro):[];if(pa.length>1&&!comprada)B.appendChild(h("div",{class:"rac-pilha"},h("b",{class:"rac-t-cartao",text:"De qual aeroporto sai mais barato, contando tudo"}),h("ul",{class:"vj-custos"},pa.map(function(x,i){return h("li",null,h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:vjAero(x.aero)}),h("span",{class:"rac-t-legenda",text:"passagens "+vjR(x.voo.p)+" + "+vjR(x.total-x.voo.p)+" do resto"})),h("div",{class:"vj-custo-v"},h("b",{text:vjR(x.total)}),h("span",{class:"rac-t-legenda",text:i===0?"mais barato":vjR(x.total-pa[0].total)+" a mais"})))}))));
    var F=VJ.aberto.custo;if(F)B.appendChild(vjCustoForm(v,F));else{var ad=rkBtn("sec","+ Informar um custo");ad.onclick=function(){VJ.aberto.custo={tipo:"outro",titulo:"",valor:""};vjDesenhar()};B.appendChild(h("div",{class:"vj-acoes"},ad))}
    B.appendChild(vjSeIa("viagens.cotacao",function(){return vjPrint(v)}));
    if(cs.length)B.appendChild(rkRecolher("Custos informados",h("span",{class:"rac-t-legenda",text:String(cs.length)}),h("ul",{class:"vj-custos"},cs.map(function(c){var us=rkBtn("ter",c.escolhido?"Não usar":"Usar"),ap=rkBtn("ter","Apagar",{"aria-label":"Apagar "+c.titulo});us.onclick=function(){vjUsar(v,c,!c.escolhido)};ap.onclick=function(){if(!confirm("Apagar \""+c.titulo+"\"?"))return;vjGravaCusto(SB.from("viagens_custos").delete().eq("id",c.id))};
      return h("li",null,h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:c.titulo}),h("span",{class:"rac-t-legenda",text:[VJ_TIPO[c.tipo],c.aero,NUCLEO.VI_SIT[c.situacao],"visto em "+dataBR(c.visto_em),c.obs].filter(Boolean).join(" · ")}),c.url?vjFora("Abrir",c.url):null),h("div",{class:"vj-custo-v"},h("b",{text:vjR(c.valor)}),us,ap))}))));
    B.appendChild(vjCotar(v,o.aero));
    return rkCard("Custo da viagem inteira",B,{origem:"Estimado = conta do RAC com preços coletados em "+dataBR(NUCLEO.VI_REF.visto)+" e o consumo do carro em Veículos. Troque pelo valor real quando souber."})}
  function vjGravaCusto(q){return Promise.resolve(q).then(function(r){return r&&r.error?sbOk(r):r}).then(function(){VJ.aberto.custo=null;vjCarregar()},function(e){logErro("viagens",e);VJ.msg={tipo:"erro",titulo:"Não consegui gravar o custo",texto:vjTexto(e)};vjDesenhar()})}
  /* um só escolhido por tipo e aeroporto ("outro" soma todos) */
  /* roda DEPOIS de gravar o novo: se a gravação falhar, o que valia antes continua valendo. O que serve para qualquer aeroporto substitui todos do mesmo tipo */
  function vjSoEste(v,tipo,aero,este){if(tipo==="outro")return Promise.resolve();var q=SB.from("viagens_custos").update({escolhido:false}).eq("viagem_id",v.id).eq("tipo",tipo).neq("id",este);if(aero)q=q.eq("aero",aero);return Promise.resolve(q).then(sbOk)}
  function vjUsar(v,c,sim){vjGravaCusto(Promise.resolve(SB.from("viagens_custos").update({escolhido:sim}).eq("id",c.id)).then(sbOk).then(function(){return sim?vjSoEste(v,c.tipo,c.aero,c.id):null}))}
  function vjNovoCusto(v,n){var id=novoId();return vjGravaCusto(Promise.resolve(SB.from("viagens_custos").insert(Object.assign({id:id,viagem_id:v.id,visto_em:hojeISO()},n))).then(sbOk).then(function(){return vjSoEste(v,n.tipo,n.aero||null,id)}))}
  function vjCustoForm(v,F){var err=h("p",{class:"vj-erro",role:"alert"}),ok=rkBtn("pri","Salvar custo"),nao=rkBtn("ter","Cancelar"),soAero=["estacionamento","combustivel","pedagio","onibus","uber"].indexOf(F.tipo)>=0&&v.origem.length>1;
    nao.onclick=function(){VJ.aberto.custo=null;vjDesenhar()};
    ok.onclick=function(){var val=String(F.valor).trim()==="0"?0:vjNum(F.valor);if(val==null){err.textContent="Escreva o valor total em reais.";return}if(F.url&&!/^https:\/\//.test(F.url)){err.textContent="O link precisa começar com https://";return}ok.disabled=true;
      vjNovoCusto(v,{tipo:F.tipo,titulo:(F.titulo||"").trim()||VJ_TIPO[F.tipo],valor:val,situacao:F.sit||"informado",aero:F.aero||null,url:F.url||null,obs:F.obs||null})};
    return h("div",{class:"vj-op",id:"vj-custo-form"},h("div",{class:"rac-pilha"},h("div",{class:"vj-par"},vjCampo("O que é",vjLista(Object.keys(VJ_TIPO).map(function(k){return [k,VJ_TIPO[k]]}),F.tipo,function(x){F.tipo=x})),vjCampo("Valor total",vjEntrada("text",F.valor,function(x){F.valor=x},{inputmode:"decimal",placeholder:"Ex.: 180"}))),
      vjCampo("Descrição",vjEntrada("text",F.titulo,function(x){F.titulo=x},{maxlength:"120",placeholder:"Ex.: nome da empresa"})),
      h("div",{class:"vj-par"},vjCampo("Situação",vjLista([["informado","Informado por você"],["cotado","Cotado"],["confirmado","Confirmado (reservado ou pago)"]],F.sit||"informado",function(x){F.sit=x})),soAero?vjCampo("Vale para",vjLista([["","Qualquer aeroporto"]].concat(v.origem.map(function(a){return [a,a+" · "+vjCidade(a)]})),F.aero||"",function(x){F.aero=x})):null),
      vjCampo("Link (opcional)",vjEntrada("url",F.url||"",function(x){F.url=x.trim()},{maxlength:"500",placeholder:"https://"})),err,h("div",{class:"vj-acoes"},ok,nao)))}
  /* o print de uma cotação: a IA lê, a pessoa escolhe e confere no formulário */
  /* a leitura fica guardada em VJ.aberto.print: é paga, e um redesenho da tela não pode jogar fora */
  function vjPrint(v){var P=VJ.aberto.print||{},a=h("input",{type:"file",accept:"image/*",multiple:"","aria-label":"Print da cotação",hidden:""}),b=rkBtn("sec","✨ Ler print de cotação",P.lendo?{disabled:""}:{}),L=h("div",{class:"rac-pilha"});b.onclick=function(){a.click()};
    a.onchange=function(){var fs=[].slice.call(a.files||[]).slice(0,3);if(!fs.length)return;var N=VJ.aberto.print={lendo:true,texto:"Lendo o print…",ops:[]};vjDesenhar();Promise.all(fs.map(iaFoto)).then(function(x){return racIA("viagens","viagens.cotacao",{texto:"",imagens:x},{data:hojeISO()})}).then(function(r){N.lendo=false;
      if(!(r&&r.ok&&r.modo==="REAL"&&r.resultado&&!r.resultado._demo))N.texto=(r&&r.mensagem||"A IA não respondeu.")+" Informe o custo à mão.";
      else{N.ops=r.resultado.opcoes;N.texto=N.ops.length?"Escolha uma para conferir e salvar."+((r.avisos||[]).length?" "+r.avisos.join(" "):""):(r.avisos||[]).join(" ")||"Não encontrei uma cotação com preço."}
      vjDesenhar()},function(e){N.lendo=false;logErro("rac-ia",e);N.texto="Não consegui ler: "+vjTexto(e);vjDesenhar()})};
    (P.ops||[]).forEach(function(x){var t=NUCLEO.viCotaTotal(x,v),us=x.tipo==="passagem"?null:rkBtn("sec","Conferir");if(us)us.onclick=function(){VJ.aberto.custo={tipo:x.tipo,titulo:x.titulo,valor:String(t.valor).replace(".",","),sit:"cotado",obs:x.detalhe.slice(0,200)};vjDesenhar();rkIrPara("#vj-custo-form")};
      L.appendChild(h("div",{class:"vj-voo"},h("div",{class:"vj-voo-c"},h("b",{class:"rac-t-cartao",text:x.titulo}),h("span",{class:"rac-t-sec",text:[t.conta,x.detalhe].filter(Boolean).join(" · ")}),x.tipo==="passagem"?h("span",{class:"rac-t-legenda",text:"o preço das passagens o RAC já acompanha"}):null),h("div",{class:"vj-custo-v"},h("b",{text:vjR(t.valor)}),us)))});
    return h("div",{class:"rac-pilha"},a,h("div",{class:"vj-acoes"},b),h("p",{class:"rac-t-sec",role:"status",text:P.texto||""}),L)}
  /* onde cotar o que não tem preço automático; o estacionamento tem a tabela de referência, com um toque para usar */
  function vjCotar(v,aero){var r=NUCLEO.VI_REF[aero],d=NUCLEO.viDiarias(v),pref=v.pref||{},l=[];
    if((pref.trajeto||"carro")==="carro"&&r&&d)l.push(h("div",{class:"rac-pilha"},h("b",{class:"rac-t-cartao",text:"Estacionamentos de "+r.nome+", "+d+(d===1?" diária":" diárias")}),h("ul",{class:"vj-custos"},r.vagas.map(function(x){var t=Math.round(x.d*Math.max(d,x.min||1)*100)/100,b=rkBtn("ter","Usar",{"aria-label":"Usar "+x.n});b.onclick=function(){vjNovoCusto(v,{tipo:"estacionamento",titulo:x.n,valor:t,situacao:"cotado",aero:aero,obs:vjR(x.d,1)+" por diária",visto_em:NUCLEO.VI_REF.visto})};
      return h("li",null,h("div",{class:"vj-custo-c"},h("b",{class:"rac-t-cartao",text:x.n}),h("span",{class:"rac-t-legenda",text:vjR(x.d,1)+" por diária"+(x.min?", mínimo "+x.min:"")})),h("div",{class:"vj-custo-v"},h("b",{text:vjR(t)}),b))}))));
    var ks=[vjFora("Ônibus: VB Transportes","https://www.vbtransportes.com.br/"),vjFora("Ônibus: ClickBus","https://www.clickbus.com.br/"),vjFora("Carro: Kayak","https://www.kayak.com.br/cars"),vjFora("Carro: Localiza","https://www.localiza.com/"),vjFora("Uber: estimar","https://www.uber.com/br/pt-br/price-estimate/")];
    l.push(h("div",{class:"vj-acoes"},ks));return rkRecolher("Onde cotar",null,h("div",{class:"rac-pilha"},l,h("p",{class:"rac-t-legenda",text:"Preços coletados em "+dataBR(NUCLEO.VI_REF.visto)+"; confirme no site. Aluguel de carro e mala despachada não têm preço automático: informe à mão ou mande o print."})))}

  /* ---------- datas vizinhas, comprei e rodapé ---------- */
  function vjVizinhas(v,voo){var k=NUCLEO.viVizinhas(v,hojeISO()),b=rkBtn("sec",vjOcupado(v)==="vizinhas"?"Consultando…":"Comparar datas vizinhas",VJ.ocupado?{disabled:""}:{}),L=[],base=NUCLEO.viChave(v).split("|");
    b.onclick=function(){vjPedir(v,"vizinhas")};
    k.forEach(function(d){var l=VJ.d.precos.filter(function(x){return x.viagem_id===v.id&&x.tipo==="vizinha"&&x.estado!=="andamento"&&x.ida===d.ida&&(x.volta||null)===(d.volta||null)&&x.chave.split("|")[0]===base[0]&&x.chave.split("|")[3]===base[3]}),p=l.filter(function(x){return x.estado!=="erro"})[0]||l[0];if(p)L.push({d:d,p:p})});
    L.sort(function(x,y){return (x.p.menor||1e9)-(y.p.menor||1e9)});
    return rkCard("E se mudar um dia?",h("div",{class:"rac-pilha"},L.length?rkLista(L.map(function(x){var df=voo&&x.p.menor?x.p.menor-voo.p:null;return {titulo:dataBR(x.d.ida)+(x.d.volta?" a "+dataBR(x.d.volta):""),sub:x.p.estado==="erro"?"não consegui consultar esta data":x.p.menor==null?"sem voo com preço nesta data":df==null?null:Math.abs(df)<1?"mesmo preço":df<0?vjR(-df)+" mais barato":vjR(df)+" mais caro",meta:x.p.menor!=null?vjR(x.p.menor):"—"}}),true):h("p",{class:"rac-t-sec",text:"Compara com um dia antes e um dia depois. Usa "+k.length+" consultas do mês."}),
      L.length?h("p",{class:"rac-t-legenda",text:"Visto "+vjQuando(L[0].p.em)+"."}):null,vjOcupado(v)==="vizinhas"?h("p",{class:"rac-t-sec",role:"status",text:"Consultando "+k.length+" datas. Leva cerca de um minuto…"}):null,h("div",{class:"vj-acoes"},b)))}
  function vjComprei(v,voo){
    var F=VJ.aberto.compra,err=h("p",{class:"vj-erro",role:"alert"}),ok=rkBtn("pri","Salvar compra"),nao=rkBtn("ter","Cancelar");nao.onclick=function(){VJ.aberto.compra=null;vjDesenhar()};
    ok.onclick=function(){var p=vjNum(F.valor);if(!p){err.textContent="Escreva quanto pagou no total.";return}ok.disabled=true;Promise.resolve(SB.from("viagens").update({estado:"comprada",preco_pago:p,comprada_em:F.data||hojeISO(),compra_obs:F.obs.trim()||null}).eq("id",v.id)).then(sbOk).then(function(){VJ.aberto.compra=null;VJ.msg={tipo:"ok",titulo:"Boa viagem!",texto:"A compra ficou guardada e as consultas pararam."};vjCarregar()},function(e){ok.disabled=false;logErro("viagens",e);err.textContent="Não consegui salvar: "+vjTexto(e)})};
    return rkCard("Comprei",h("div",{class:"rac-pilha",id:"vj-comprei"},h("p",{class:"rac-t-sec",text:"O RAC para de consultar, mostra quanto você economizou"+(isOwner()?" e põe a viagem na Agenda.":".")}),h("div",{class:"vj-par"},vjCampo("Quanto pagou nas passagens",vjEntrada("text",F.valor,function(x){F.valor=x},{inputmode:"decimal"}),"Total do grupo, com taxas."),vjCampo("Quando comprou",vjEntrada("date",F.data,function(x){F.data=x},{max:hojeISO()}))),vjCampo("Anotação (opcional)",vjEntrada("text",F.obs,function(x){F.obs=x},{maxlength:"300",placeholder:"Ex.: LATAM, voo das 18h30"})),err,h("div",{class:"vj-acoes"},ok,nao)))}
  function vjComprada(v,voo){var a=vjParDe(vjAnos(v),voo&&voo.de,voo&&voo.para),e=a?NUCLEO.viEconomia(v,a.ano.q):null,b=rkBtn("ter","Voltar a acompanhar");b.onclick=function(){if(!confirm("Voltar a acompanhar o preço? O valor pago deixa de aparecer."))return;vjMudar(v,{estado:"ativa",preco_pago:null,comprada_em:null,compra_obs:null})};
    return rkCard("Passagens compradas",h("div",{class:"rac-pilha"},h("div",{class:"vj-grande"},h("b",{class:"rac-t-num",text:vjR(v.preco_pago)}),h("span",{class:"rac-t-sec",text:"para "+NUCLEO.viQuem(v)+(v.comprada_em?" · "+dataBR(v.comprada_em):"")})),
      e?h("div",{class:"vj-acoes"},vjSelo(e.faixa.faixa),h("span",{class:"rac-t-texto",text:e.dif>=0?"Economizou "+vjR(e.dif)+" contra o preço do meio do ano em "+a.par.join(" ↔ ")+" ("+vjR(e.meio)+").":vjR(-e.dif)+" acima do preço do meio do ano em "+a.par.join(" ↔ ")+" ("+vjR(e.meio)+")."})):null,v.compra_obs?h("p",{class:"rac-t-sec",text:v.compra_obs}):null,h("div",{class:"vj-acoes"},b)))}
  function vjMudar(v,n,msg){return Promise.resolve(SB.from("viagens").update(n).eq("id",v.id)).then(sbOk).then(function(){if(msg)VJ.msg=msg;vjCarregar()},function(e){logErro("viagens",e);VJ.msg={tipo:"erro",titulo:"Não consegui mudar a viagem",texto:vjTexto(e)};vjDesenhar()})}
  function vjRodape(v){var l=[rkLink("sec","Editar","#viagens/editar/"+v.id)],b;
    if(v.estado==="ativa"||v.estado==="pausada"){b=rkBtn("ter",v.estado==="ativa"?"Pausar":"Voltar a acompanhar");b.onclick=function(){vjMudar(v,{estado:v.estado==="ativa"?"pausada":"ativa"})};l.push(b)}
    b=rkBtn("ter",v.estado==="arquivada"?"Desarquivar":"Arquivar");b.onclick=function(){vjMudar(v,{estado:v.estado==="arquivada"?v.preco_pago?"comprada":"ativa":"arquivada"})};l.push(b);
    b=rkBtn("perigo","Apagar");b.onclick=function(){if(!confirm("Apagar \""+v.titulo+"\"? Os preços guardados e os custos desta viagem também saem. Não dá para desfazer."))return;Promise.resolve(SB.from("viagens").delete().eq("id",v.id)).then(sbOk).then(function(){VJ.d=null;VJ.msg={tipo:"ok",titulo:"Viagem apagada"};vjIr("#viagens")},function(e){logErro("viagens",e);VJ.msg={tipo:"erro",titulo:"Não consegui apagar",texto:vjTexto(e)};vjDesenhar()})};l.push(b);
    return h("div",{class:"vj-acoes vj-rodape"},l)}
  /* o que está sendo consultado PARA esta viagem; a troca de página não esquece a consulta em curso */
  function vjOcupado(v){return VJ.ocupadoId===v.id?VJ.ocupado:""}
  function vjConsultar(id,completa){if(VJ.ocupado)return;VJ.ocupado="consultar";VJ.ocupadoId=id;vjDesenhar();vjFuncao({tipo:"consultar",viagem:id}).then(function(r){VJ.ocupado="";VJ.uso=null;
      if(!r||!r.ok)VJ.msg={tipo:"aviso",titulo:"Preço não atualizado",texto:vjPorque(r)};else if(r.andamento)VJ.msg={tipo:"info",titulo:"Consulta em andamento",texto:"Já tem uma consulta desta viagem rodando. Atualize em um minuto."};else if(r.recente)VJ.msg={tipo:"info",titulo:"Já está atualizado",texto:"A última consulta foi há menos de 10 minutos."};else if(r.vazio)VJ.msg={tipo:"aviso",titulo:"Sem voos por enquanto",texto:VJ_ERRO.sem_voo};vjReler();if(completa&&r&&r.ok&&!r.vazio&&!r.andamento&&!r.mudou)vjPedir({id:id},"detalhe",true)},
    function(e){VJ.ocupado="";logErro("viagens",e);VJ.msg={tipo:"aviso",titulo:"Preço não atualizado",texto:vjPorque(null)};vjReler()})}
  function vjPedir(v,tipo,quieto){if(VJ.ocupado)return;VJ.ocupado=tipo;VJ.ocupadoId=v.id;vjDesenhar();vjFuncao({tipo:tipo,viagem:v.id}).then(function(r){VJ.ocupado="";VJ.uso=null;if((!r||!r.ok)&&!quieto)VJ.msg={tipo:"aviso",titulo:"Não deu para consultar",texto:vjPorque(r)};vjReler()},function(e){VJ.ocupado="";logErro("viagens",e);VJ.msg={tipo:"aviso",titulo:"Não deu para consultar",texto:vjPorque(null)};vjReler()})}
