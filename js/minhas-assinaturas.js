/* Dia a Dia RAC — Assinaturas (30/12/2026; docs/assinaturas.md). Página #assinaturas, só do dono: o que ele assina, quanto já gastou e quanto vai gastar.
   As sugestões vêm dos recibos do e-mail (js/assinaturas.js) ou do cadastro à mão; só entra na conta o que o dono confirmou. Regras no NUCLEO.ass*. Sem IA e sem banco nem cartão.
   Dado em PESSOAL.assinaturas (pessoalGravar). Recibo novo de assinatura confirmada soma sozinho; o antigo, achado em "Buscar recibos antigos", espera a conferência. Toda mudança tem Desfazer.
   A próxima renovação vai para a Agenda e, 3 dias antes, para o resumo da manhã (NUCLEO.assAgenda). */
  var MAS={raiz:null,msgs:[],vez:0,msg:null,aberto:null,falha:null,lendo:"",falta:0,buscou:null};
  var MAS_TERMOS=["recibo","receipt","invoice","assinatura","subscription","renova","renewal","mensalidade","plano","your plan","membership","premium","pagamento","payment","cobran","fatura d"];
  function masD(){return NUCLEO.assNorm(PESSOAL.assinaturas)}
  function masDin(v,m){return NUCLEO.assDinheiro(v,m)}
  function masRitmo(i){return NUCLEO.ASS_RITMOS[i.ritmo]}
  /* grava e mostra o aviso com Desfazer (volta ao dado de antes) */
  function masGravar(novo,texto){var antes=PESSOAL.assinaturas||{itens:[]};
    pessoalGravar("assinaturas",novo,function(msg){if(msg){MAS.msg={tipo:"aviso",titulo:"Não salvou na conta",texto:msg};masDesenhar()}});
    if(texto){var des=rkBtn("ter","Desfazer");des.onclick=function(){pessoalGravar("assinaturas",antes);MAS.msg=null;masDesenhar()};MAS.msg={tipo:"ok",titulo:texto,acao:des}}masDesenhar()}

  function renderAssinaturas(){var root=$("#assinaturas-view");root.innerHTML="";MAS.raiz=root;MAS.vez++;MAS.msg=MAS.falha=MAS.buscou=null;MAS.lendo="";MAS.falta=0;MAS.aberto=null;
    if(!isOwner()){root.appendChild(rkEstado("vazio","Assinaturas é só do dono do RAC."));return}
    var nova=rkBtn("pri","+ Nova assinatura"),bus=rkBtn("sec","Buscar recibos antigos",{class:"rac-btn rac-btn--sec mas-buscar"});nova.onclick=function(){masForm({})};bus.onclick=function(){masBuscar(bus)};
    root.appendChild(h("div",{class:"cx mas"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Assinaturas"}),
      h("p",{class:"rh-hero-data",text:"O que você assina, quanto já gastou e quando renova. Os recibos vêm do seu e-mail; só conta o que você confirmou."})),h("div",{class:"wk-barra"},nova,bus)),
      h("div",{class:"mas-form"}),h("div",{class:"cx-corpo stack"})));
    masDesenhar();masCarregar();
    if((typeof capTomar==="function"?capTomar("assinaturas"):null)==="nova")masForm({})}

  /* ---------- leitura dos e-mails ---------- */
  function masCarregar(limite){var vez=MAS.vez,desde=new Date(Date.now()-400*864e5).toISOString();MAS.lendo=MAS.lendo||"Procurando recibos no e-mail…";masEstado();
    return Promise.resolve().then(function(){return SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,uid,recebida_em,assunto,remetente_nome,remetente_endereco").gte("recebida_em",desde)
      .or(MAS_TERMOS.map(function(t){return "assunto.ilike.*"+t+"*"}).join(",")).order("recebida_em",{ascending:false}).limit(1500).then(sbOk)}).then(function(ms){if(vez!==MAS.vez)return;
        MAS.msgs=ms||[];MAS.falha=null;return masLer(limite||8)},function(e){if(vez!==MAS.vez)return;logErro("assinaturas",e);MAS.falha=e;MAS.lendo="";masDesenhar()})}
  /* o que os e-mails dizem agora: recibos novos já somados (gravados), os que esperam conferência e as sugestões */
  function masLeitura(){var val=asgPref().valores||{},hoje=hojeISO(),r=NUCLEO.assReceber(PESSOAL.assinaturas,MAS.msgs,val,hoje);if(r.mudou)pessoalGravar("assinaturas",r.dados);
    r.sug=NUCLEO.assDetectar(MAS.msgs,asgFora(),hoje,val);
    r.sug.forEach(function(a){a.msgs.slice(0,a.estado==="assinatura"?12:1).forEach(function(m){if(NUCLEO.assPagou(m)&&NUCLEO.assFaltaLer(m,val))r.ler.push(m)})});return r}
  /* lê os recibos que faltam, um por vez, até o limite; grava os valores de 8 em 8 e só redesenha a tela no fim */
  function masLer(limite){var vez=MAS.vez,r=masLeitura(),todos=r.ler,fila=todos.slice(0,limite),lidos={},ruins=0;MAS.falta=0;
    function guardar(){var ks=Object.keys(lidos);if(!ks.length)return;asgMudar(function(p){ks.forEach(function(k){p.valores[k]=lidos[k]})});lidos={}}
    MAS.lendo=fila.length?"Lendo os valores dos recibos…":"";masDesenhar();
    return fila.reduce(function(p,m,i){return p.then(function(){if(vez!==MAS.vez)return;MAS.lendo="Lendo o recibo "+(i+1)+" de "+fila.length+"…";masEstado();
      return asgLerRecibo(m).then(function(v){lidos[m.id]=v;if(i%8===7)guardar()},function(e){ruins++;logErro("assinaturas (recibo)",e)})})},Promise.resolve()).then(function(){
        guardar();if(vez!==MAS.vez)return;MAS.lendo="";MAS.falta=ruins+todos.length-fila.length;if(fila.length)masDesenhar();else masEstado()})}

  /* "Buscar recibos antigos": pede ao provedor os recibos dos últimos 12 meses (só cabeçalhos entram no cache), depois lê os valores. Nada soma sem a conferência */
  function masBuscar(bt){if(bt.disabled)return;var vez=MAS.vez,B={contas:[],novas:0},achadas={};bt.disabled=true;bt.setAttribute("aria-busy","true");MAS.msg=null;MAS.lendo="Procurando nas suas contas de e-mail…";masDesenhar();
    function pedir(c,t,tent){return inboxChamar("buscar_mensagens",{conta_id:c.id,termo:t}).then(function(r){
      if(!r.ok&&r.erro==="sincronizacao_em_andamento"&&tent<1)return new Promise(function(ok){setTimeout(ok,4000)}).then(function(){return pedir(c,t,tent+1)});return r})}
    return Promise.resolve().then(function(){return SB.from("inbox_contas").select("id,apelido,provedor,estado").then(sbOk)}).then(function(cs){
      return (cs||[]).filter(function(c){return c.estado!=="desconectada"}).reduce(function(p,c){return p.then(function(){
        var ts=NUCLEO.assBuscas(c.provedor,hojeISO()),x={nome:c.apelido||c.provedor,estado:ts.length?"ok":"cache"};B.contas.push(x);if(vez===MAS.vez){MAS.lendo="Procurando em "+x.nome+"…";masEstado()}
        return ts.reduce(function(q,t){return q.then(function(){return pedir(c,t,0).then(function(r){if(r.ok)r.ids.forEach(function(id){achadas[id]=1});else x.estado=r.erro==="provedor_sem_operacao"?"cache":"erro"},function(){x.estado="erro"})})},Promise.resolve())})},Promise.resolve())}).then(function(){
      if(vez!==MAS.vez)return;var tem={};MAS.msgs.forEach(function(m){tem[m.id]=1});B.novas=Object.keys(achadas).filter(function(id){return !tem[id]}).length;MAS.buscou=B;return masCarregar(40)},
      function(e){logErro("assinaturas (busca)",e);if(vez!==MAS.vez)return;MAS.lendo="";MAS.msg={tipo:"erro",titulo:"Não consegui procurar agora",texto:NUCLEO.erroHumano(e)};masDesenhar()}).then(function(){bt.disabled=false;bt.removeAttribute("aria-busy")})}
  function masBuscouTexto(){var B=MAS.buscou,so=B.contas.filter(function(c){return c.estado==="cache"}).map(function(c){return c.nome}),er=B.contas.filter(function(c){return c.estado==="erro"}).map(function(c){return c.nome});
    return [so.length?"Em "+so.join(", ")+" só dá para ver os e-mails que o RAC já trouxe.":"",er.length?"Não consegui procurar em "+er.join(", ")+": tente de novo mais tarde.":"","Confira abaixo o que apareceu antes de somar."].filter(Boolean).join(" ")}

  /* ---------- tela ---------- */
  function masEstado(){var el=MAS.raiz&&MAS.raiz.querySelector(".mas-lendo");if(!el)return;el.innerHTML="";el.hidden=!MAS.lendo&&!MAS.falta;
    if(MAS.lendo)el.appendChild(h("span",{class:"rac-t-sec",text:MAS.lendo}));
    else if(MAS.falta){el.appendChild(h("span",{class:"rac-t-sec",text:MAS.falta===1?"Falta ler o valor de 1 recibo.":"Falta ler o valor de "+MAS.falta+" recibos."}));var b=rkBtn("ter","Ler agora");b.onclick=function(){masLer(40)};el.appendChild(b)}}
  /* um total com mais de uma moeda: a primeira no número, as outras no apoio (moedas não se somam) */
  function masTotal(R,campo){var l=R.moedas.filter(function(m){return m[campo]>0});return {v:l.length?masDin(l[0][campo],l[0].moeda):masDin(0,"BRL"),mais:l.slice(1).map(function(m){return "mais "+masDin(m[campo],m.moeda)}).join(", ")}}
  function masDesenhar(){var c=MAS.raiz&&MAS.raiz.querySelector(".cx-corpo");if(!c)return;var L=masLeitura(),d=masD(),hoje=hojeISO(),R=NUCLEO.assResumo(PESSOAL.assinaturas,hoje);c.innerHTML="";
    if(MAS.msg)c.appendChild(rkAlerta(MAS.msg.tipo,MAS.msg.titulo,MAS.msg.texto||"",MAS.msg.acao||null));
    c.appendChild(h("div",{class:"mas-lendo",role:"status"}));masEstado();
    if(MAS.falha){var de=rkBtn("sec","Tentar de novo");de.onclick=function(){masCarregar()};c.appendChild(rkAlerta("erro","Não consegui ler o e-mail agora","As assinaturas que você já confirmou continuam abaixo.",de))}
    if(MAS.buscou&&!MAS.lendo)c.appendChild(rkAlerta("info",MAS.buscou.novas?(MAS.buscou.novas===1?"1 e-mail antigo encontrado":MAS.buscou.novas+" e-mails antigos encontrados"):"Nenhum recibo novo na busca",masBuscouTexto()));
    L.cobrou.forEach(function(x){c.appendChild(masCobrou(x))});
    d.itens.forEach(function(i){var s=i.estado==="ativa"&&i.pagos[0]&&NUCLEO.diasEntre(i.pagos[0].data,hoje)<=45&&NUCLEO.assSubiu(i.pagos);if(s)c.appendChild(rkAlerta("aviso","O preço de "+i.nome+" subiu",masDin(s.de,s.moeda)+" → "+masDin(s.para,s.moeda)+" no recibo mais novo."))});
    var ass=L.sug.filter(function(a){return a.estado==="assinatura"}),pos=L.sug.filter(function(a){return a.estado!=="assinatura"});
    if(d.itens.length)c.appendChild(masKpis(R));
    if(ass.length||pos.length){var bx=h("div",{class:"mas-conf stack"});if(ass.length)bx.appendChild(masSugestoes(ass));
      if(pos.length)bx.appendChild(rkRecolher("Recibos avulsos ("+pos.length+")",h("span",{class:"rac-t-legenda",text:"confira se algum é assinatura"}),masSugestoes(pos)));
      c.appendChild(rkSecao("Do seu e-mail","Para confirmar",bx))}
    L.conferir.forEach(function(x){c.appendChild(masConferir(x))});
    var at=d.itens.filter(function(i){return i.estado==="ativa"}).sort(function(a,b){return String(NUCLEO.assProxima(a,hoje)||"9").localeCompare(String(NUCLEO.assProxima(b,hoje)||"9"))||a.nome.localeCompare(b.nome)}),en=d.itens.filter(function(i){return i.estado!=="ativa"});
    if(at.length)c.appendChild(rkSecao(at.length===1?"1 assinatura":at.length+" assinaturas","Ativas",h("ul",{class:"rac-lista mas-lista mas-ativas"},at.map(function(i){return masItem(i,hoje)}))));
    else if(!MAS.lendo&&!ass.length&&!L.conferir.length){var pri=rkBtn("pri","+ Cadastrar à mão");pri.onclick=function(){masForm({})};
      c.appendChild(rkEstado("vazio",en.length?"Nenhuma assinatura ativa.":"Nenhuma assinatura por aqui ainda. Procure nos recibos antigos do seu e-mail ou cadastre à mão.",pri))}
    if(R.meses.some(function(m){return m.v>0}))c.appendChild(rkSecao("Últimos 12 meses","Quanto saiu por mês",h("div",{class:"rac-card mas-graf"},h("div",{class:"rac-grafico"},masGrafico(R.meses)),R.moedas.some(function(m){return m.moeda!=="BRL"&&m.doze>0})?h("p",{class:"rac-t-legenda",text:"Só os pagamentos em reais."}):null)));
    if(en.length)c.appendChild(rkRecolher("Encerradas ("+en.length+")",h("span",{class:"rac-t-legenda",text:"o que já foi gasto continua na conta"}),h("ul",{class:"rac-lista mas-lista mas-encerradas"},en.map(function(i){return masItem(i,hoje)})),!!en.filter(function(i){return i.id===MAS.aberto}).length))}
  function masKpis(R){var mes=masTotal(R,"mes"),ano=masTotal(R,"ano"),doze=masTotal(R,"doze"),tot=masTotal(R,"total"),sv=R.semValor?R.semValor+" sem valor":"";
    return h("div",{class:"rac-grade mas-kpis"},
      rkKpi({rotulo:"Gasto em 12 meses",valor:doze.v,alvo:[".mas-graf",".mas-ativas"],apoio:doze.mais||"só o que tem valor lido ou informado"}),
      rkKpi({rotulo:"Já gasto no total",valor:tot.v,sec:true,alvo:[".mas-ativas",".mas-encerradas"],apoio:tot.mais||(R.recibos===1?"1 pagamento somado":R.recibos+" pagamentos somados")}),
      rkKpi({rotulo:"Previsão por mês",valor:mes.v,sec:true,alvo:".mas-ativas",apoio:[mes.mais,sv].filter(Boolean).join(" · ")||"as ativas, pelo valor de hoje"}),
      rkKpi({rotulo:"Previsão por ano",valor:ano.v,sec:true,alvo:".mas-ativas",apoio:[ano.mais,sv].filter(Boolean).join(" · ")||"se nada mudar"}))}
  function masGrafico(M){var B=M.map(function(m){return {nome:MESES[+m.mes.slice(5,7)-1]+" de "+m.mes.slice(0,4),cima:MESES[+m.mes.slice(5,7)-1].slice(0,3).toLowerCase(),baixo:m.mes.slice(2,4)}});
    return rsColunas(B,M.map(function(m){return m.v}),function(v){return NUCLEO.iaNum(v,0)},function(i){return [B[i].nome,M[i].v?masDin(M[i].v,"BRL")+" · "+M[i].n+(M[i].n===1?" pagamento":" pagamentos"):"nenhum pagamento"]})}
  function masSugestoes(l){var ul=h("ul",{class:"asg-lista"});l.forEach(function(a){var li=asgLinha(a,null);ul.appendChild(li);
      /* confirmada aqui: a linha vira a assinatura na lista de baixo, com o Desfazer no aviso do alto */
      var sim=li.querySelector(".asg-acoes .rac-btn--sec"),st=li.querySelector(".asg-st");if(sim)sim.onclick=function(){if(sim.disabled)return;sim.disabled=true;sim.setAttribute("aria-busy","true");var antes=PESSOAL.assinaturas||{itens:[]};
        asgConfirmar(a,st,function(ok){if(!ok)return;var des=rkBtn("ter","Desfazer");des.onclick=function(){pessoalGravar("assinaturas",antes);MAS.msg=null;masDesenhar()};
          var novos=masD().itens.filter(function(i){return !NUCLEO.assAchar(NUCLEO.assNorm(antes),i.id)}),supos=novos.some(function(i){return i.supos});
          MAS.msg={tipo:"ok",titulo:(novos.length?novos.map(function(i){return i.nome}).join(", "):a.nome)+" entrou nas suas assinaturas",texto:supos?"Não achei o ritmo no recibo e deixei mensal: confira em Detalhes.":"Você recebe um aviso 3 dias antes de renovar.",acao:des};masDesenhar()})}});return ul}
  function masCobrou(x){var re=rkBtn("sec","Continua ativa"),ig=rkBtn("ter","Já sei"),ac=h("div",{class:"asg-acoes"},re,rkLink("ter","Abrir recibo",asgLinkMsg(x.msg)),ig);
    re.onclick=function(){var i=x.item;i.estado="ativa";i.encerradaEm=null;masGravar(NUCLEO.assGuardar(PESSOAL.assinaturas,i),i.nome+" voltou para as ativas")};
    ig.onclick=function(){var d=masD();d.fora.push(x.msg.id);masGravar(d,"Certo: esse recibo de "+x.item.nome+" não entra na conta")};
    return rkAlerta("aviso",x.item.nome+" mandou um recibo depois de encerrada","Chegou em "+dataBR(String(x.msg.recebida_em).slice(0,10))+". Confira se o cancelamento valeu.",ac)}

  /* recibos antigos de uma assinatura já confirmada: nada soma sem este toque */
  function masConferir(x){var val=asgPref().valores||{},marc={},st=h("b"),bt=rkBtn("pri",""),nao=rkBtn("ter","Nenhum é desta assinatura");
    function rot(){var n=x.msgs.filter(function(m){return marc[m.id]}).length;bt.textContent=n===1?"Somar 1 recibo":"Somar "+n+" recibos";bt.disabled=!n}
    var ul=h("ul",{class:"mas-marcas"},x.msgs.map(function(m){marc[m.id]=true;var i=h("input",{type:"checkbox"});i.checked=true;i.onchange=function(){marc[m.id]=i.checked;rot()};
      return h("li",null,h("label",{class:"mas-marca"},i,h("span",{class:"mas-marca-t",text:dataBR(String(m.recebida_em).slice(0,10))}),h("b",{text:masDin(val[m.id].valor,val[m.id].moeda)})))}));
    function fechar(todos){var d=masD(),i=NUCLEO.assAchar(d,x.item.id),n=0;x.msgs.forEach(function(m){if(todos&&marc[m.id]&&NUCLEO.assSomar(i,NUCLEO.assPagoDe(m,val)))n++;else d.fora.push(m.id)});
      masGravar(d,n?(n===1?"1 recibo antigo somado":n+" recibos antigos somados")+" em "+x.item.nome:"Os recibos antigos de "+x.item.nome+" ficaram de fora")}
    bt.onclick=function(){fechar(true)};nao.onclick=function(){fechar(false)};rot();
    return rkCard((x.msgs.length===1?"1 recibo antigo":x.msgs.length+" recibos antigos")+" de "+x.item.nome,h("div",{class:"mas-conferir"},ul,h("div",{class:"asg-acoes"},bt,nao)),{sub:"Desmarque o que não for desta assinatura e some o resto."})}

  function masQuando(i,hoje){if(i.estado!=="ativa")return "encerrada"+(i.encerradaEm?" em "+dataBR(i.encerradaEm):"");var p=NUCLEO.assProxima(i,hoje);if(!p)return "sem data de renovação";
    var n=NUCLEO.diasEntre(hoje,p);return "renova "+(n===0?"hoje":n===1?"amanhã":"em "+dataBR(p)+(n<=7?" (faltam "+n+" dias)":""))}
  function masItem(i,hoje){var ab=MAS.aberto===i.id,g=NUCLEO.assGasto(i),det=rkBtn("ter",ab?"Fechar":"Detalhes",{"aria-expanded":ab?"true":"false","aria-label":(ab?"Fechar os detalhes de ":"Detalhes de ")+i.nome});
    det.onclick=function(){MAS.aberto=ab?null:i.id;masDesenhar();var b=MAS.raiz.querySelector('[data-ass="'+CSS.escape(i.id)+'"] .rac-btn');if(b)b.focus()};
    return h("li",{class:"mas-item","data-ass":i.id},h("div",{class:"mas-cab"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:i.nome}),
        h("span",{class:"rac-t-sec",text:masRitmo(i)[1]+" · "+masQuando(i,hoje)}),h("span",{class:"rac-t-sec",text:g.length?"já gasto "+g.map(function(x){return masDin(x.valor,x.moeda)}).join(" e ")+" em "+i.pagos.length+(i.pagos.length===1?" pagamento":" pagamentos"):"nenhum pagamento somado"})),
        h("div",{class:"mas-preco"},h("b",{class:"asg-preco",text:i.valor?masDin(i.valor,i.moeda):"sem valor"}),i.valor?h("span",{class:"rac-t-legenda",text:masRitmo(i)[2]}):null)),
      h("div",{class:"mas-pe"},i.supos&&i.estado==="ativa"?rkSelo("aviso","Confira o ritmo"):i.estado!=="ativa"?rkSelo("neutro","Encerrada"):!i.avisar?rkSelo("neutro","Sem aviso"):!i.proxima?rkSelo("aviso","Falta a data"):h("span"),det),ab?masDetalhe(i,hoje):null)}
  function masDetalhe(i,hoje){var ed=rkBtn("sec","Editar"),enc=rkBtn("ter",i.estado==="ativa"?"Encerrar":"Voltar para ativas"),ap=rkBtn("ter","Apagar"),box=h("div",{class:"mas-det"});
    function copia(){return NUCLEO.assAchar(masD(),i.id)}
    if(i.estado==="ativa"){var av=h("input",{type:"checkbox"});av.checked=i.avisar;av.onchange=function(){var x=copia();x.avisar=av.checked;masGravar(NUCLEO.assGuardar(PESSOAL.assinaturas,x),av.checked?"Aviso ligado: "+i.nome:"Aviso desligado: "+i.nome)};
      box.appendChild(h("label",{class:"mas-marca"},av,h("span",{class:"mas-marca-t",text:"Avisar 3 dias antes de renovar"})))}
    ed.onclick=function(){masForm(copia())};
    enc.onclick=function(){var x=copia();if(x.estado==="ativa"){x.estado="encerrada";x.encerradaEm=hoje}else{x.estado="ativa";x.encerradaEm=null}masGravar(NUCLEO.assGuardar(PESSOAL.assinaturas,x),x.estado==="ativa"?i.nome+" voltou para as ativas":i.nome+" foi para Encerradas. O RAC não cancela no serviço: faça isso por lá")};
    ap.onclick=function(){MAS.aberto=null;masGravar(NUCLEO.assTirar(PESSOAL.assinaturas,i.id),i.nome+" foi apagada, com os pagamentos dela")};
    box.appendChild(h("h4",{class:"rac-t-rotulo",text:"Pagamentos"}));
    if(i.pagos.length){var ul=h("ul",{class:"mas-pagos"},i.pagos.map(function(p){var m=MAS.msgs.filter(function(x){return x.id===p.id})[0],ti=rkBtn("ter","Não conta",{"aria-label":"Tirar da conta o pagamento de "+dataBR(p.data)});
        ti.onclick=function(){var d=masD(),x=NUCLEO.assAchar(d,i.id);x.pagos=x.pagos.filter(function(q){return q.id!==p.id});d.fora.push(p.id);masGravar(d,"O pagamento de "+dataBR(p.data)+" saiu da conta")};
        return h("li",null,h("span",{class:"mas-marca-t",text:dataBR(p.data)}),h("b",{text:masDin(p.valor,p.moeda)}),m?rkLink("ter","Recibo",asgLinkMsg(m)):null,ti)}));
      box.appendChild(i.pagos.length>6?rkRecolher("Ver os "+i.pagos.length+" pagamentos",null,ul):ul)}
    else box.appendChild(h("p",{class:"rac-t-sec",text:"Nenhum ainda. Recibo novo entra sozinho; pagamento sem recibo você informa abaixo."}));
    box.appendChild(masInformar(i,hoje));box.appendChild(h("div",{class:"asg-acoes"},ed,enc,ap));return box}
  function masCampo(rot,el,id,aj){el.id=id;el.classList.add("rac-campo-entrada");return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":id,text:rot}),el,h("span",{class:"rac-campo-ajuda",id:id+"-aj",text:aj||"",hidden:aj?null:""}))}
  function masErro(cp,el,t){cp.classList.add("rac-campo--erro");el.setAttribute("aria-invalid","true");var a=cp.querySelector(".rac-campo-ajuda");a.hidden=false;a.textContent="✗ "+t;el.focus()}
  function masInformar(i,hoje){var v=h("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"Ex.: 39,90"}),dt=h("input",{type:"date",max:hoje}),ok=rkBtn("sec","Somar pagamento",{type:"submit"});dt.value=hoje;if(i.valor)v.value=i.valor.toFixed(2).replace(".",",");
    var cv=masCampo("Valor pago ("+({BRL:"R$",USD:"US$",EUR:"€"})[i.moeda]+")",v,"mas-pv"),cd=masCampo("Pago em",dt,"mas-pd"),f=h("form",{class:"mas-par","aria-label":"Informar um pagamento de "+i.nome},cv,cd,h("div",{class:"asg-acoes"},ok));
    f.onsubmit=function(e){e.preventDefault();var n=NUCLEO.ctValor(v.value);if(!(n>0)){masErro(cv,v,"Escreva o valor pago (ex.: 39,90).");return}if(!dt.value||dt.value>hoje){masErro(cd,dt,"Escolha um dia até hoje.");return}
      var d=masD(),x=NUCLEO.assAchar(d,i.id),val=x.valor,mo=x.moeda;if(!NUCLEO.assSomar(x,{id:"mao-"+novoId(),data:dt.value,valor:n,moeda:i.moeda})){masErro(cv,v,"Já existe um pagamento desse dia com esse valor.");return}
      if(val){x.valor=val;x.moeda=mo}masGravar(d,"Pagamento somado em "+i.nome+": "+masDin(n,i.moeda))};
    return rkRecolher("Informar um pagamento",null,f)}

  /* cadastro e edição; fica fora da área que se redesenha, para a leitura dos recibos não apagar o que está sendo digitado */
  function masForm(i){var bx=MAS.raiz.querySelector(".mas-form"),novo=!i.id;bx.innerHTML="";
    var nome=h("input",{type:"text",maxlength:"60",autocomplete:"off",placeholder:"Ex.: Streaming de filmes"}),val=h("input",{type:"text",inputmode:"decimal",autocomplete:"off",placeholder:"Ex.: 39,90"}),prox=h("input",{type:"date"}),av=h("input",{type:"checkbox"});
    function lista(ops,v){var s=h("select",null,ops.map(function(o){return h("option",{value:o[0],text:o[1]})}));s.value=v;return s}
    var mo=lista([["BRL","Real (R$)"],["USD","Dólar (US$)"],["EUR","Euro (€)"]],i.moeda||"BRL"),rit=lista(Object.keys(NUCLEO.ASS_RITMOS).map(function(k){return [k,NUCLEO.ASS_RITMOS[k][1]]}),i.ritmo||"mensal");
    nome.value=i.nome||"";val.value=i.valor?i.valor.toFixed(2).replace(".",","):"";prox.value=(novo?"":NUCLEO.assProxima(i,hojeISO())||i.proxima)||"";av.checked=i.avisar!==false;
    var cn=masCampo("Nome",nome,"mas-nome"),cv=masCampo("Valor (opcional)",val,"mas-valor","Sem valor, ela não entra na previsão."),cp=masCampo("Próxima renovação (opcional)",prox,"mas-prox","Sem data, não há aviso."),ok=rkBtn("pri",novo?"Salvar assinatura":"Salvar mudanças",{type:"submit"}),ca=rkBtn("ter","Cancelar");
    ca.onclick=function(){bx.innerHTML=""};
    var f=h("form",{class:"mas-par"},cn,cv,masCampo("Moeda",mo,"mas-moeda"),masCampo("Cobrança",rit,"mas-ritmo"),cp,h("label",{class:"mas-marca"},av,h("span",{class:"mas-marca-t",text:"Avisar 3 dias antes de renovar"})),h("div",{class:"asg-acoes"},ok,ca));
    f.onsubmit=function(e){e.preventDefault();var n=nome.value.replace(/\s+/g," ").trim(),v=NUCLEO.ctValor(val.value);if(!n){masErro(cn,nome,"Escreva o nome da assinatura.");return}
      if(val.value.trim()&&!(v>0)){masErro(cv,val,"Escreva só o valor (ex.: 39,90) ou deixe vazio.");return}
      var x=novo?{id:"mao-"+novoId(),chaves:[],pagos:[],estado:"ativa",desde:hojeISO()}:NUCLEO.assAchar(masD(),i.id)||i;x.nome=n;x.valor=v||null;x.moeda=mo.value;x.ritmo=rit.value;x.supos=false;x.proxima=prox.value||null;x.avisar=av.checked;
      bx.innerHTML="";masGravar(NUCLEO.assGuardar(PESSOAL.assinaturas,x),novo?n+" entrou nas suas assinaturas":"Mudanças salvas: "+n)};
    bx.appendChild(rkCard(novo?"Nova assinatura":"Editar "+i.nome,f));nome.focus();if(bx.scrollIntoView)bx.scrollIntoView({block:"center"})}
