/* Dia a Dia RAC — Minhas Finanças (13/12/2026; docs/minhas-financas.md). SÓ DO DONO: rota sem casa:true, tabelas mf_* com RLS "só o dono" + 2ª etapa
   (supabase/091_minhas_financas.sql) e a função minhas-financas (Open Finance pela Pluggy; credenciais só nos Secrets do servidor, nunca aqui).
   Independente do Financeiro antigo (#financas), da Central de Compras, da Central Fiscal e de Minha Casa: não lê nem grava nada deles, e nenhum
   provedor, widget, busca, Timeline, sinal ou RAC Hoje lê estas tabelas (há teste). Regras em NUCLEO.mf* (centavos inteiros, nada de ponto flutuante).
   Sem números fictícios: sem dado, a tela diz que não há. Nenhuma conexão é simulada: sem credencial no servidor, o estado é "não configurado". */
  var MFI={raiz:null,aba:"visao",sub:null,d:null,erro:null,lendo:false,fn:null,msg:null,form:null,sinc:{},auto:false,salvando:false,
    f:{mes:null,tipo:"todas",cat:"",onde:"",busca:"",marc:false,n:150},rel:"1"};
  var MFI_ABAS=[["visao","Visão geral"],["contas","Contas"],["cartoes","Cartões"],["movimentacoes","Movimentações"],["planejamento","Planejamento"],["compromissos","Compromissos"],["relatorios","Relatórios"],["instituicoes","Instituições"]];
  var MFI_NAT={transferencia:"Transferência entre contas",pagamento_fatura:"Pagamento de fatura",estorno:"Estorno"};
  var MFI_SIT_FAT={paga:["ok","Paga"],parcial:["aviso","Paga em parte"],vencida:["erro","Vencida"],fechada:["aviso","Fechada"],aberta:["info","Aberta"]};
  var MFI_SIT_AG={baixada:["ok","Pago"],no_extrato:["ok","No extrato"],atrasada:["erro","Atrasado"],aberta:["info","A vencer"]};
  var MFI_MESES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  /* ---------- utilidades ---------- */
  function mfiR(c){return NUCLEO.mfReais(c)}
  function mfiC(v){return NUCLEO.mfCent(v)}
  function mfiData(iso){return iso?dataBR(String(iso).slice(0,10)):"—"}
  function mfiQuando(ts){if(!ts)return "nunca";var d=new Date(ts);if(isNaN(d))return "—";function z(n){return ("0"+n).slice(-2)}
    return z(d.getDate())+"/"+z(d.getMonth()+1)+" às "+z(d.getHours())+":"+z(d.getMinutes())}
  function mfiMes(ym){return MFI_MESES[+ym.slice(5,7)-1].slice(0,3)+"/"+ym.slice(2,4)}
  function mfiMesLongo(ym){var n=MFI_MESES[+ym.slice(5,7)-1];return n.charAt(0).toUpperCase()+n.slice(1)+" de "+ym.slice(0,4)}
  function mfiAchar(l,id){for(var i=0;i<(l||[]).length;i++)if(l[i].id===id)return l[i];return null}
  function mfiValorBR(v){var c=mfiC(v);return c==null?"":NUCLEO.mfDec(c).replace(".",",")}
  function mfiAgora(){return new Date().toISOString()}
  /* registro de erro só com o código: mensagem do banco pode citar valores, e nada financeiro vai para o log */
  function mfiLog(e){logErro("minhas-financas",{message:"falha "+String(e&&(e.erro||e.code)||"desconhecida").slice(0,40)})}
  function mfiTxtErro(e){var c=e&&(e.erro||e.code);if(c==="23505")return "Já existe um registro igual: nada foi duplicado.";if(c&&NUCLEO.MF_ERROS[c])return NUCLEO.MF_ERROS[c];
    return String(e&&e.message||"Não foi possível concluir.").slice(0,140)}

  /* ---------- servidor (função minhas-financas): só códigos voltam, nunca texto do provedor ---------- */
  function mfiChamar(op,extra){var corpo={operacao:op};if(extra)Object.keys(extra).forEach(function(k){corpo[k]=extra[k]});
    return Promise.resolve(SB.functions.invoke("minhas-financas",{body:corpo})).then(function(r){
      if(r&&r.error){var c=r.error.context;if(c&&typeof c.json==="function")return c.json().then(function(j){throw {erro:j&&j.erro||"rede"}},function(){throw {erro:"rede"}});throw {erro:"rede"}}
      var j=r&&r.data;if(!j||j.ok===false)throw {erro:j&&j.erro||"rede"};return j},function(e){if(e&&e.erro)throw e;throw {erro:"rede"}})}
  function mfiEstadoFn(){mfiChamar("estado").then(function(r){MFI.fn=r},function(e){MFI.fn={ok:false,erro:e.erro||"rede"}}).then(function(){mfiDesenhar();mfiAuto()})}

  /* ---------- leitura (13 meses de lançamentos; o resto inteiro) ---------- */
  function mfiTodas(t,ajusta){return dadosPaginar(function(de){var q=SB.from(t).select("*");if(ajusta)q=ajusta(q);return q.range(de,de+999)})}
  function mfiCarregar(){if(MFI.lendo)return;MFI.lendo=true;var hoje=hojeISO(),desde=NUCLEO.mfSomaMes(hoje.slice(0,7),-12)+"-01",d30=new Date(Date.now()-30*864e5).toISOString();
    var lst=[["config","mf_config"],["conexoes","mf_conexoes",function(q){return q.order("criado_em")}],["contas","mf_contas",function(q){return q.order("nome")}],
      ["cartoes","mf_cartoes",function(q){return q.order("nome")}],["faturas","mf_faturas",function(q){return q.order("vencimento",{ascending:false})}],["pagamentos","mf_pagamentos_fatura"],
      ["saldos","mf_saldos",function(q){return q.gte("data",desde).order("data")}],["orcamentos","mf_orcamentos"],["compromissos","mf_compromissos",function(q){return q.order("vencimento")}],
      ["baixas","mf_compromisso_baixas"],["metas","mf_metas",function(q){return q.order("criado_em")}],["regras","mf_regras",function(q){return q.order("padrao")}],
      ["sincs","mf_sincronizacoes",function(q){return q.gte("iniciada_em",d30).order("iniciada_em",{ascending:false})}],
      ["transacoes","mf_transacoes",function(q){return q.is("apagada_em",null).gte("data",desde).order("data",{ascending:false}).order("id")}]];
    Promise.all(lst.map(function(x){return mfiTodas(x[1],x[2])})).then(function(r){var d={desde:desde,em:Date.now()};lst.forEach(function(x,i){d[x[0]]=r[i]||[]});
      d.config=d.config[0]||null;MFI.d=d;MFI.erro=null;MFI.lendo=false;mfiDesenhar();mfiAuto();mfiPedido()},
      function(e){MFI.lendo=false;mfiLog(e);MFI.erro=mfiTxtErro(e);mfiDesenhar()})}
  function mfiRecarregar(){MFI.lendo=false;mfiCarregar()}
  function mfiCfg(){var c=MFI.d&&MFI.d.config||{};return {alerta_limite_pct:c.alerta_limite_pct||80,dias_desatualizado:c.dias_desatualizado||3,sync_auto_horas:c.sync_auto_horas==null?12:c.sync_auto_horas}}

  /* sincronização: automática ao abrir (uma vez por visita, pelas horas da configuração) ou quando eu peço */
  function mfiAuto(){if(MFI.auto||!MFI.d||!MFI.fn||!MFI.fn.configurado)return;var hs=mfiCfg().sync_auto_horas,ag=mfiAgora();MFI.auto=true;
    var l=MFI.d.conexoes.filter(function(c){return NUCLEO.mfPrecisaSync(c,ag,hs)});if(l.length)mfiSincronizar(l,"automatica")}
  function mfiSincronizar(lista,gatilho){if(MFI.sinc.rodando||!lista.length)return;MFI.sinc={rodando:true,feitas:0,total:lista.length};mfiDesenhar();var novas=0,erros=[],p=Promise.resolve();
    lista.forEach(function(cx){p=p.then(function(){return mfiChamar("sincronizar",{conexao_id:cx.id,gatilho:gatilho}).then(function(r){novas+=(r.sincronizacao||{}).transacoes_novas||0},
      function(e){mfiLog(e);if(gatilho==="manual"||e.erro!=="cedo_demais")erros.push(cx.instituicao+": "+(NUCLEO.MF_ERROS[e.erro]||"falhou"))}).then(function(){MFI.sinc.feitas++;mfiDesenhar()})})});
    p.then(function(){MFI.sinc={};if(gatilho==="manual"||erros.length||novas)MFI.msg=erros.length?{tipo:"aviso",titulo:"Sincronização com problema",texto:erros.join(" · ")}:
      {tipo:"ok",titulo:"Sincronizado",texto:novas?novas+(novas===1?" lançamento novo.":" lançamentos novos."):"Nada novo desde a última vez."};mfiRecarregar()})}

  /* ---------- tela ---------- */
  function renderMinhasFinancas(aba,sub){var root=$("#minhas-financas-view");if(!root)return;root.innerHTML="";MFI.raiz=root;
    if(!isOwner()){MFI.d=null;root.appendChild(rkEstado("erro","Minhas Finanças é uma área exclusiva do dono."));return}
    MFI.aba=MFI_ABAS.some(function(a){return a[0]===aba})?aba:"visao";MFI.sub=sub||null;MFI.form=null;MFI.msg=null;MFI.pedido=(typeof capTomar==="function"?capTomar("minhas-financas"):null);   /* Central de Ações do +: Lançamento ou Importar extrato, aberto quando os dados chegam (mfiPedido) */
    var novo=rkBtn("pri","+ Lançamento");novo.onclick=function(){if(MFI.d)mfiAbrir({tipo:"tx",t:{}})};
    var nav=h("nav",{class:"mfi-abas","aria-label":"Áreas de Minhas Finanças"},MFI_ABAS.map(function(a){return h("a",{class:"rac-chip",href:"#minhas-financas/"+a[0],"aria-current":a[0]===MFI.aba?"page":null,text:a[1]})}));
    root.appendChild(h("div",{class:"cx mfi"},h("div",{class:"rh-hero wk-hero wk-hero--pag"},h("div",null,h("h2",{text:"Minhas Finanças"}),
      h("p",{class:"rh-hero-data",text:"Só você vê. Contas, cartões, faturas e planejamento, com Open Finance onde a instituição permite."})),h("div",{class:"wk-barra"},novo)),
      nav,h("div",{class:"cx-corpo stack mfi-corpo"})));
    if(!MFI.d||Date.now()-MFI.d.em>5*60e3)mfiCarregar();mfiDesenhar();if(!MFI.fn)mfiEstadoFn();if(!MFI.lendo)mfiPedido()}
  function mfiIr(aba,sub){var hs="#minhas-financas/"+aba+(sub?"/"+sub:"");if(location.hash===hs)renderMinhasFinancas(aba,sub);else location.hash=hs}
  function mfiPedido(){var p=MFI.pedido;if(!p||!MFI.d)return;MFI.pedido=null;if(p==="lancamento")mfiAbrir({tipo:"tx",t:{}});else if(p==="importar")mfiAbrir({tipo:"importar"})}
  function mfiAbrir(f){MFI.form=f;MFI.msg=null;mfiDesenhar();var c=MFI.raiz&&MFI.raiz.querySelector(".mfi-form-card input:not([disabled]),.mfi-form-card select");
    if(c){c.focus();if(c.scrollIntoView)c.scrollIntoView({block:"center"})}}
  function mfiFechar(){MFI.form=null;mfiDesenhar()}

  function mfiDesenhar(){var corpo=MFI.raiz&&MFI.raiz.querySelector(".mfi-corpo");if(!corpo)return;corpo.innerHTML="";var d=MFI.d;
    if(MFI.msg)corpo.appendChild(rkAlerta(MFI.msg.tipo,MFI.msg.titulo,MFI.msg.texto||"",null));
    if(!d){if(MFI.erro){var t=rkBtn("sec","Tentar de novo");t.onclick=function(){MFI.erro=null;mfiCarregar();mfiDesenhar()};
        corpo.appendChild(rkEstado("erro","Não consegui ler Minhas Finanças agora ("+MFI.erro+"). Confira a internet e tente de novo.",t))}
      else corpo.appendChild(rkEstado("carregando","Lendo suas finanças…"));return}
    d.nat=NUCLEO.mfClassificar(d.transacoes,d.faturas);
    var fx=mfiFaixa(d);if(fx)corpo.appendChild(fx);
    if(MFI.form)corpo.appendChild(mfiForm(MFI.form,d));
    var V={visao:mfiVisao,contas:mfiContas,cartoes:mfiCartoes,movimentacoes:mfiMovs,planejamento:mfiPlano,compromissos:mfiCompromissos,relatorios:mfiRelatorios,instituicoes:mfiInstituicoes};
    V[MFI.aba](corpo,d)}

  /* faixa de sincronização (quando há instituição conectada) */
  function mfiFaixa(d){var at=d.conexoes.filter(function(c){return c.estado!=="desconectada"});if(!at.length)return null;
    var ult=at.reduce(function(m,c){return c.ultima_sync_ok_em&&(!m||c.ultima_sync_ok_em>m)?c.ultima_sync_ok_em:m},null),cfg=mfiCfg();
    var pr=at.filter(function(c){var e=NUCLEO.mfEstadoConexao(c,null,cfg);return e.tipo==="erro"||e.tipo==="aviso"});
    var b=rkBtn("sec",MFI.sinc.rodando?"Sincronizando "+Math.min(MFI.sinc.feitas+1,MFI.sinc.total)+" de "+MFI.sinc.total+"…":"Sincronizar agora",{"aria-busy":MFI.sinc.rodando?"true":null});
    if(MFI.sinc.rodando||!(MFI.fn&&MFI.fn.configurado))b.disabled=true;b.onclick=function(){mfiSincronizar(at,"manual")};
    return h("div",{class:"mfi-faixa"},h("span",{class:"rac-t-sec",text:(ult?"Dados bancários de "+mfiQuando(ult):"Ainda não sincronizado")+" · "+at.length+(at.length===1?" instituição conectada":" instituições conectadas")+
      (pr.length?" · "+pr.length+" com aviso":"")}),b)}

  /* ---------- listas ---------- */
  function mfiOnde(t,d){var c=t.cartao_id?mfiAchar(d.cartoes,t.cartao_id):mfiAchar(d.contas,t.conta_id);return c?c.nome:"—"}
  function mfiLinhaTx(t,d,opc){var n=(d.nat[t.id]||{}).natureza||"normal",cat=NUCLEO.mfCategoriaEfetiva(t,d.regras),v=mfiC(t.valor),ent=t.sentido==="entrada";
    var sub=[opc&&opc.semData?null:mfiData(t.data),MFI_NAT[n]||NUCLEO.mfCatNome(cat),opc&&opc.semOnde?null:mfiOnde(t,d),t.parcela_total>1?"parcela "+t.parcela_numero+"/"+t.parcela_total:null,
      t.situacao==="pendente"?"pendente":null,t.origem==="importada"?"importada":t.origem==="manual"?"manual":null,t.marcada?"★ marcada":null].filter(Boolean).join(" · ");
    var b=h("button",{type:"button",class:"mfi-tx"+(n==="transferencia"||n==="pagamento_fatura"?" mfi-tx--neutra":""),"aria-label":"Editar "+t.descricao+": "+(ent?"entrada de ":"saída de ")+mfiR(v)},
      h("span",{class:"mfi-tx-corpo"},h("b",{class:"rac-t-cartao",text:t.descricao}),h("span",{class:"rac-t-sec",text:sub}),t.observacao?h("span",{class:"rac-t-legenda",text:t.observacao}):null),
      h("span",{class:"mfi-v"+(ent?" mfi-v--entrada":""),text:(ent?"+":"−")+mfiR(v)}));
    b.onclick=function(){mfiAbrir({tipo:"tx",t:t})};return b}
  function mfiListaTx(l,d,opc){opc=opc||{};if(!l.length)return rkEstado("vazio",opc.vazio||"Nenhum lançamento.");var ul=h("ul",{class:"rac-lista mfi-lista"}),dia=null,lim=opc.n||l.length;
    l.slice(0,lim).forEach(function(t){if(opc.dias&&t.data!==dia){dia=t.data;ul.appendChild(h("li",{class:"mfi-dia",text:mfiData(t.data)}))}ul.appendChild(h("li",null,mfiLinhaTx(t,d,{semData:opc.dias,semOnde:opc.semOnde})))});
    if(l.length>lim&&opc.mais){var m=rkBtn("ter","Mostrar mais "+Math.min(150,l.length-lim)+" de "+(l.length-lim));m.onclick=opc.mais;return h("div",{class:"stack"},ul,m)}
    return ul}
  function mfiVoltar(aba,txt){return h("a",{class:"mfi-voltar rac-btn rac-btn--ter",href:"#minhas-financas/"+aba,text:"← "+txt})}
  function mfiDl(itens){return h("dl",{class:"mfi-dl"},itens.filter(Boolean).map(function(x){return h("div",null,h("dt",{class:"rac-t-rotulo",text:x[0]}),h("dd",{class:"rac-t-cartao mfi-num",text:x[1]}))}))}
  /* progresso (metas): barra clicável com o valor (racDica) */
  function mfiProgresso(pct,rotulo,dica){var b=h("button",{type:"button",class:"mfi-prog","aria-label":rotulo+": "+pct+"%"},h("span",{class:"mfi-prog-trilho"},h("span",{class:"mfi-prog-f",style:"width:"+Math.max(0,Math.min(100,pct))+"%"})));
    racDica.ligar(b,function(){return [rotulo+": "+pct+"%",dica]});return b}

  /* quadros que levam ao resultado (21/12/2026): Movimentações já filtradas pelo mês e pelo tipo; nos Relatórios, o primeiro cartão que existir */
  function mfiIrMovs(ym,tipo){return function(){var F=MFI.f;F.mes=ym;F.tipo=tipo;F.cat="";F.onde="";F.busca="";F.marc=false;F.n=150;location.hash="#minhas-financas/movimentacoes"}}
  function mfiFiltroTipo(tipo){return function(){if(MFI.f.tipo!==tipo){MFI.f.tipo=tipo;mfiDesenhar()}}}
  function mfiListaMes(){return rkCardTit(mfiMesLongo(MFI.f.mes))}
  function mfiRelCard(tits){return tits.map(function(t){return function(){return rkCardTit(t)}})}
  /* ---------- Visão geral ---------- */
  function mfiVisao(corpo,d){var hoje=hojeISO(),ym=hoje.slice(0,7),cfg=mfiCfg();
    if(!d.contas.length&&!d.cartoes.length&&!d.conexoes.length&&!d.transacoes.length){corpo.appendChild(mfiComeco());return}
    var res=NUCLEO.mfResumoMes(d,ym,hoje),div=NUCLEO.mfDividaCartoes(d,hoje),pat=NUCLEO.mfPatrimonio(d.contas,div);
    var ag=NUCLEO.mfAgenda(d,hoje,NUCLEO.mfSomaDias(hoje,30),hoje).filter(function(x){return x.tipo==="pagar"&&(x.situacao==="aberta"||x.situacao==="atrasada")}),
      atr=NUCLEO.mfAgenda(d,NUCLEO.mfSomaDias(hoje,-60),NUCLEO.mfSomaDias(hoje,-1),hoje).filter(function(x){return x.tipo==="pagar"&&x.situacao==="atrasada"}),
      comp=ag.concat(atr).reduce(function(s,x){return s+x.valor},0),nFat=0;
    d.cartoes.forEach(function(c){if(!c.arquivado_em)NUCLEO.mfFaturas(c,d,hoje).forEach(function(f){if(f.situacao!=="paga"&&f.aberto>0)nFat++})});
    var temSaldo=pat.contas>0;
    corpo.appendChild(h("div",{class:"rac-grade mfi-kpis"},
      rkKpi({rotulo:"Patrimônio",valor:temSaldo||div?mfiR(pat.patrimonio):"—",destaque:true,href:"#minhas-financas/contas",apoio:temSaldo?"saldo das contas menos faturas em aberto; limite de crédito não entra"+(pat.semSaldo?" · "+pat.semSaldo+" conta(s) sem saldo":""):"sem saldo de conta informado"}),
      rkKpi({rotulo:"Saldo em contas",valor:temSaldo?mfiR(pat.saldo):"—",sec:true,href:"#minhas-financas/contas",apoio:pat.contas+(pat.contas===1?" conta":" contas")+" com saldo"}),
      rkKpi({rotulo:"Disponível",valor:temSaldo?mfiR(pat.disponivel):"—",sec:true,href:"#minhas-financas/contas",apoio:"fora poupança e investimentos"}),
      rkKpi({rotulo:"Comprometido",valor:mfiR(comp),sec:true,href:"#minhas-financas/compromissos",alerta:atr.length>0,apoio:(ag.length+atr.length)+" a pagar em 30 dias"+(atr.length?" · "+atr.length+" atrasado(s)":"")}),
      rkKpi({rotulo:"Receitas de "+mfiMes(ym),valor:mfiR(res.receitas),sec:true,acao:mfiIrMovs(ym,"receitas")}),
      rkKpi({rotulo:"Despesas de "+mfiMes(ym),valor:mfiR(res.despesas),sec:true,acao:mfiIrMovs(ym,"despesas")}),
      rkKpi({rotulo:"Resultado do mês",valor:mfiR(res.resultado),sec:true,acao:mfiIrMovs(ym,"todas"),alerta:res.resultado<0,apoio:"transferências e pagamento de fatura não contam"}),
      rkKpi({rotulo:"Faturas em aberto",valor:mfiR(div),sec:true,apoio:nFat+(nFat===1?" fatura":" faturas"),href:"#minhas-financas/cartoes"})));
    var ins=NUCLEO.mfInsights(d,hoje,cfg),fortes=ins.filter(function(x){return x.tipo!=="info"}),leves=ins.filter(function(x){return x.tipo==="info"});
    fortes.slice(0,6).forEach(function(x){corpo.appendChild(rkAlerta(x.tipo,x.titulo,x.texto,null))});
    if(leves.length)corpo.appendChild(rkCard("Análise do mês",rkLista(leves.map(function(x){return {titulo:x.titulo,sub:x.texto}}),true),{origem:"Análise automática feita no aparelho, sem IA, só com os seus dados."}));
    var serie=NUCLEO.mfSerie(d,hoje,6);while(serie.length>1&&!serie[0].qtd)serie.shift();   /* meses antes do primeiro lançamento não viram barra vazia */
    corpo.appendChild(rkCard(serie.length>1?"Receitas e despesas por mês":"Receitas e despesas",serie.some(function(s){return s.qtd})?rkComparar(serie.map(function(s){return {nome:mfiMes(s.ym),atual:s.receitas,anterior:s.despesas,txtAtual:mfiR(s.receitas),txtAnterior:mfiR(s.despesas)}}),"Receitas","Despesas")
      :rkEstado("vazio","Sem lançamentos nos últimos 6 meses."),{origem:"Transferências entre suas contas e pagamentos de fatura não entram como receita nem despesa."}));
    var prox=atr.concat(ag).slice(0,6);
    corpo.appendChild(rkCard("Próximos vencimentos",prox.length?rkLista(prox.map(function(x){var s=MFI_SIT_AG[x.situacao]||["info",""];return {titulo:x.descricao,sub:mfiData(x.data)+(x.estimado?" · valor estimado":""),meta:h("span",{class:"mfi-meta"},rkSelo(s[0],s[1]),h("b",{class:"mfi-num",text:mfiR(x.valor)}))}}))
      :rkEstado("vazio","Nada a pagar nos próximos 30 dias."),{acao:rkLink("ter","Ver todos","#minhas-financas/compromissos")}));
    var cs=d.cartoes.filter(function(c){return !c.arquivado_em&&NUCLEO.mfLimite(c).informado}).sort(function(a,b){return (NUCLEO.mfLimite(b).pct||0)-(NUCLEO.mfLimite(a).pct||0)}).slice(0,4);
    if(cs.length)corpo.appendChild(rkCard("Limite dos cartões",h("div",{class:"stack"},cs.map(function(c){var l=NUCLEO.mfLimite(c);
      return h("div",{class:"mfi-lim"},h("div",{class:"mfi-lim-cab"},h("a",{class:"rac-t-cartao",href:"#minhas-financas/cartoes/"+c.id,text:c.nome}),h("span",{class:"rac-t-sec mfi-num",text:"disponível "+mfiR(l.disponivel)})),
        l.pct!=null?rkMedidor(l.pct,null,"Limite usado de "+c.nome,mfiR(l.utilizado)+" de "+mfiR(l.total)):h("span",{class:"rac-t-sec",text:"Uso do limite não informado."}))}))));
    corpo.appendChild(mfiPrivacidade())}
  function mfiComeco(){var a=rkBtn("pri","+ Cadastrar conta");a.onclick=function(){mfiAbrir({tipo:"conta",c:{}})};var b=rkBtn("sec","+ Cadastrar cartão");b.onclick=function(){mfiAbrir({tipo:"cartao",c:{}})};
    var st=MFI.fn==null?"Verificando a integração bancária…":MFI.fn.configurado?"Integração bancária pronta: conecte uma instituição em Instituições.":"Integração bancária ainda não configurada no servidor: nenhuma instituição está conectada. Use contas manuais e importação de arquivo enquanto isso.";
    return h("div",{class:"stack"},rkEstado("vazio","Nenhuma conta, cartão ou instituição ainda. Nada aqui é inventado: os números aparecem quando houver dados seus."),
      rkCard("Comece por aqui",h("div",{class:"stack"},h("p",{class:"rac-t-texto",text:"1. Cadastre suas contas e cartões (manual), ou conecte uma instituição pelo Open Finance. 2. Importe extratos e faturas em OFX ou CSV de quem não tem Open Finance (como a Brasilcard). 3. Defina orçamentos e compromissos em Planejamento."}),
        h("p",{class:"rac-t-sec",text:st}),h("div",{class:"mfi-acoes"},a,b,rkLink("ter","Conectar instituição","#minhas-financas/instituicoes")))),mfiPrivacidade())}
  function mfiPrivacidade(){return h("p",{class:"rac-t-legenda mfi-priv",text:"🔒 Privado: só você vê esta área. O banco de dados recusa a leitura para qualquer outra pessoa da casa; não é só o menu escondido."})}

  /* ---------- Contas ---------- */
  function mfiContas(corpo,d){if(MFI.sub){var c=mfiAchar(d.contas,MFI.sub);if(c)return mfiConta(corpo,d,c);corpo.appendChild(rkEstado("aviso","Conta não encontrada.",mfiVoltar("contas","Contas")));return}
    var nova=rkBtn("pri","+ Nova conta");nova.onclick=function(){mfiAbrir({tipo:"conta",c:{}})};var imp=rkBtn("sec","Importar extrato");imp.onclick=function(){mfiAbrir({tipo:"importar"})};
    corpo.appendChild(h("div",{class:"mfi-acoes"},nova,imp));
    var at=d.contas.filter(function(c){return !c.arquivada_em}),arq=d.contas.filter(function(c){return c.arquivada_em});
    if(!at.length){corpo.appendChild(rkEstado("vazio","Nenhuma conta ainda. Cadastre uma conta manual ou conecte uma instituição em Instituições."));}
    else{var pat=NUCLEO.mfPatrimonio(at,0);
      corpo.appendChild(rkCard("Contas",h("div",{class:"stack"},rkLista(at.map(mfiLinhaConta)),h("p",{class:"rac-t-sec mfi-num",text:"Total das contas no patrimônio: "+(pat.contas?mfiR(pat.saldo):"—")+(pat.semSaldo?" · "+pat.semSaldo+" sem saldo informado":"")}))))}
    if(arq.length)corpo.appendChild(rkRecolher("Contas arquivadas ("+arq.length+")",null,rkLista(arq.map(mfiLinhaConta)),false))}
  function mfiLinhaConta(c){var tipo=(NUCLEO.MF_TIPOS_CONTA.filter(function(x){return x[0]===c.tipo})[0]||[0,"Conta"])[1],s=mfiC(c.saldo);
    return {titulo:c.nome,sub:[c.instituicao,tipo,c.numero_final?"final "+c.numero_final:null,c.origem==="sincronizada"?"Open Finance":"manual",c.incluir_patrimonio===false?"fora do patrimônio":null].filter(Boolean).join(" · "),
      meta:h("b",{class:"mfi-num",text:s==null?"sem saldo":mfiR(s)}),href:"#minhas-financas/contas/"+c.id}}
  function mfiConta(corpo,d,c){var hoje=hojeISO(),sinc=c.origem==="sincronizada",cx=mfiAchar(d.conexoes,c.conexao_id),s=mfiC(c.saldo),dsp=mfiC(c.saldo_disponivel);
    var acoes=[];
    if(!sinc){var ed=rkBtn("sec","Editar");ed.onclick=function(){mfiAbrir({tipo:"conta",c:c})};acoes.push(ed);
      var im=rkBtn("sec","Importar extrato");im.onclick=function(){mfiAbrir({tipo:"importar",alvo:"c:"+c.id})};acoes.push(im)}
    var lc=rkBtn("sec","+ Lançamento");lc.onclick=function(){mfiAbrir({tipo:"tx",t:{},onde:"c:"+c.id})};acoes.push(lc);
    var pt=rkBtn("ter",c.incluir_patrimonio===false?"Incluir no patrimônio":"Tirar do patrimônio");pt.onclick=function(){mfiGravar(SB.from("mf_contas").update({incluir_patrimonio:c.incluir_patrimonio===false}).eq("id",c.id).then(sbOk),"Conta atualizada.",pt)};acoes.push(pt);
    if(!sinc){var ar=rkBtn("ter",c.arquivada_em?"Desarquivar":"Arquivar");ar.onclick=function(){mfiGravar(SB.from("mf_contas").update({arquivada_em:c.arquivada_em?null:mfiAgora()}).eq("id",c.id).then(sbOk),c.arquivada_em?"Conta de volta.":"Conta arquivada: sai do patrimônio e das listas.",ar)};acoes.push(ar);
      var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar a conta "+c.nome+" e todos os lançamentos dela? Para guardar o histórico, prefira Arquivar."))return;
        mfiGravar(SB.from("mf_contas").delete().eq("id",c.id).then(sbOk).then(function(){MFI.sub=null;history.replaceState(null,"","#minhas-financas/contas")}),"Conta apagada.",ap)};acoes.push(ap)}
    corpo.appendChild(mfiVoltar("contas","Contas"));
    corpo.appendChild(rkCard(c.nome,h("div",{class:"stack"},mfiDl([["Saldo",s==null?"não informado":mfiR(s)],dsp!=null&&dsp!==s?["Disponível agora",mfiR(dsp)]:null,["Instituição",c.instituicao],
      ["Origem",sinc?"Open Finance"+(cx?" ("+cx.instituicao+")":""):"Cadastro manual"],["Saldo de",c.saldo_em?mfiQuando(c.saldo_em):"—"]]),h("div",{class:"mfi-acoes"},acoes)),
      {sub:sinc?"Dados da instituição: o saldo e o extrato chegam pela sincronização e não são editáveis aqui.":"Conta manual: você mantém o saldo e os lançamentos (ou importa o extrato)."}));
    var hs=d.saldos.filter(function(x){return x.conta_id===c.id}).slice(-12);
    if(hs.length>=2){var vs=hs.map(function(x){return mfiC(x.saldo)});
      corpo.appendChild(rkCard("Histórico de saldo",vs.every(function(v){return v>=0})?rsColunas(hs.map(function(x){return {nome:mfiData(x.data),cima:x.data.slice(8,10)+"/"+x.data.slice(5,7),baixo:""}}),vs,function(v){return mfiR(v).replace(",00","")},function(i,v){return [mfiData(hs[i].data),mfiR(v)]})
        :rkLista(hs.slice().reverse().map(function(x){return {titulo:mfiData(x.data),meta:h("b",{class:"mfi-num",text:mfiR(mfiC(x.saldo))})}}),true),{origem:"Um ponto por dia em que o saldo foi lido ou atualizado."}))}
    var meses=mfiMesesDisp(d),ym=MFI.f.mes&&meses.indexOf(MFI.f.mes)>=0?MFI.f.mes:hoje.slice(0,7);
    var sel=mfiSel("mfi-conta-mes",meses.map(function(m){return [m,mfiMesLongo(m)]}),ym);sel.onchange=function(){MFI.f.mes=sel.value;mfiDesenhar()};
    var l=d.transacoes.filter(function(t){return t.conta_id===c.id&&String(t.data).slice(0,7)===ym});
    corpo.appendChild(rkCard("Extrato",h("div",{class:"stack"},mfiCampo("Mês",sel),mfiListaTx(l,d,{dias:true,semOnde:true,vazio:"Nenhum lançamento nesta conta em "+mfiMesLongo(ym)+"."})),{origem:"Toque num lançamento para mudar a categoria, a observação ou marcar."}))}
  function mfiMesesDisp(d){var hoje=hojeISO(),o={},l=[];for(var i=0;i<13;i++)o[NUCLEO.mfSomaMes(hoje.slice(0,7),-i)]=1;d.transacoes.forEach(function(t){o[String(t.data).slice(0,7)]=1});
    Object.keys(o).sort().reverse().forEach(function(m){if(m>=d.desde.slice(0,7))l.push(m)});return l}

  /* ---------- Cartões ---------- */
  function mfiCartoes(corpo,d){if(MFI.sub){var c=mfiAchar(d.cartoes,MFI.sub);if(c)return mfiCartao(corpo,d,c);corpo.appendChild(rkEstado("aviso","Cartão não encontrado.",mfiVoltar("cartoes","Cartões")));return}
    var hoje=hojeISO(),novo=rkBtn("pri","+ Novo cartão");novo.onclick=function(){mfiAbrir({tipo:"cartao",c:{}})};var imp=rkBtn("sec","Importar fatura");imp.onclick=function(){mfiAbrir({tipo:"importar",cartao:true})};
    corpo.appendChild(h("div",{class:"mfi-acoes"},novo,imp));
    var at=d.cartoes.filter(function(c){return !c.arquivado_em}),arq=d.cartoes.filter(function(c){return c.arquivado_em});
    if(!at.length)corpo.appendChild(rkEstado("vazio","Nenhum cartão ainda. Cadastre um cartão manual ou conecte uma instituição em Instituições."));
    else corpo.appendChild(h("div",{class:"rac-grade mfi-cartoes"},at.map(function(c){return mfiCardCartao(c,d,hoje)})));
    if(arq.length)corpo.appendChild(rkRecolher("Cartões arquivados ("+arq.length+")",null,rkLista(arq.map(function(c){return {titulo:c.nome,sub:c.instituicao,href:"#minhas-financas/cartoes/"+c.id}})),false))}
  function mfiCardCartao(c,d,hoje){var l=NUCLEO.mfLimite(c),fs=NUCLEO.mfFaturas(c,d,hoje),f=fs.filter(function(x){return x.situacao!=="paga"})[0]||fs[0],sf=f?MFI_SIT_FAT[f.situacao]:null;
    return rkCard(c.nome,h("div",{class:"stack"},h("span",{class:"rac-t-sec",text:[c.instituicao,c.bandeira,c.numero_final?"final "+c.numero_final:null,c.tipo_titular==="adicional"?"adicional":null,c.origem==="sincronizada"?"Open Finance":"manual"].filter(Boolean).join(" · ")}),
      l.informado?h("div",{class:"stack mfi-aperto"},l.pct!=null?rkMedidor(l.pct,null,"Limite usado de "+c.nome,mfiR(l.utilizado)+" de "+mfiR(l.total)):null,
        h("span",{class:"rac-t-sec mfi-num",text:"Disponível "+mfiR(l.disponivel)+" de "+mfiR(l.total)+(l.pct!=null?" · "+l.pct+"% usado":"")})):h("span",{class:"rac-t-sec",text:"Limite não informado pela instituição."}),
      f?h("div",{class:"mfi-lim-cab"},h("span",{class:"rac-t-sec",text:"Fatura "+mfiMes(f.vencimento.slice(0,7))+" · vence "+mfiData(f.vencimento)}),h("span",{class:"mfi-meta"},rkSelo(sf[0],sf[1]),h("b",{class:"mfi-num",text:mfiR(f.aberto||f.valor)}))):
        h("span",{class:"rac-t-sec",text:c.dia_vencimento?"Sem fatura no período.":"Sem fatura: datas de fechamento e vencimento não informadas."})),{acao:rkLink("ter","Abrir","#minhas-financas/cartoes/"+c.id)})}
  function mfiCartao(corpo,d,c){var hoje=hojeISO(),sinc=c.origem==="sincronizada",l=NUCLEO.mfLimite(c),fs=NUCLEO.mfFaturas(c,d,hoje),ci=NUCLEO.mfCiclo(c,hoje),acoes=[];
    if(!sinc){var ed=rkBtn("sec","Editar");ed.onclick=function(){mfiAbrir({tipo:"cartao",c:c})};acoes.push(ed);
      var im=rkBtn("sec","Importar fatura");im.onclick=function(){mfiAbrir({tipo:"importar",alvo:"k:"+c.id,cartao:true})};acoes.push(im);
      var nf=rkBtn("sec","+ Fatura");nf.onclick=function(){mfiAbrir({tipo:"fatura",cartao:c})};acoes.push(nf)}
    if(sinc){var fc=rkBtn("sec",c.dia_fechamento?"Alterar fechamento":"Informar fechamento");fc.onclick=function(){mfiAbrir({tipo:"fechamento",c:c})};acoes.push(fc)}
    var cp=rkBtn("sec","+ Compra");cp.onclick=function(){mfiAbrir({tipo:"tx",t:{},onde:"k:"+c.id})};acoes.push(cp);
    if(!sinc){var ar=rkBtn("ter",c.arquivado_em?"Desarquivar":"Arquivar");ar.onclick=function(){mfiGravar(SB.from("mf_cartoes").update({arquivado_em:c.arquivado_em?null:mfiAgora()}).eq("id",c.id).then(sbOk),c.arquivado_em?"Cartão de volta.":"Cartão arquivado.",ar)};acoes.push(ar);
      var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar o cartão "+c.nome+" com faturas e compras? Para guardar o histórico, prefira Arquivar."))return;
        mfiGravar(SB.from("mf_cartoes").delete().eq("id",c.id).then(sbOk).then(function(){MFI.sub=null;history.replaceState(null,"","#minhas-financas/cartoes")}),"Cartão apagado.",ap)};acoes.push(ap)}
    corpo.appendChild(mfiVoltar("cartoes","Cartões"));
    var princ=c.principal_id?mfiAchar(d.cartoes,c.principal_id):null,adic=d.cartoes.filter(function(x){return x.principal_id===c.id});
    corpo.appendChild(rkCard(c.nome,h("div",{class:"stack"},l.pct!=null?rkMedidor(l.pct,null,"Limite usado",mfiR(l.utilizado)+" de "+mfiR(l.total)):null,
      mfiDl([["Limite total",l.total!=null?mfiR(l.total):"não informado"],["Disponível",l.disponivel!=null?mfiR(l.disponivel):"não informado"],["Usado",l.utilizado!=null?mfiR(l.utilizado)+(l.pct!=null?" ("+l.pct+"%)":""):"não informado"],
        ["Fechamento",c.dia_fechamento?"dia "+c.dia_fechamento:"não informado"],["Vencimento",c.dia_vencimento?"dia "+c.dia_vencimento:"não informado"],["Titular",c.tipo_titular==="adicional"?"adicional"+(princ?" de "+princ.nome:""):(c.titular||"titular")]]),
      sinc&&!c.dia_fechamento?rkAlerta("aviso","Falta o dia de fechamento","A instituição não informa o fechamento pelo Open Finance. Informe o dia para o RAC calcular a fatura do ciclo atual; até lá ela só aparece quando a instituição a entrega.",null):null,
      adic.length?h("p",{class:"rac-t-sec",text:"Adicionais: "+adic.map(function(x){return x.nome+(x.numero_final?" final "+x.numero_final:"")}).join(", ")}):null,h("div",{class:"mfi-acoes"},acoes)),
      {sub:[c.instituicao,c.bandeira,c.numero_final?"final "+c.numero_final:null,sinc?"Open Finance":"manual"].filter(Boolean).join(" · ")}));
    corpo.appendChild(rkCard("Faturas",fs.length?h("div",{class:"stack"},fs.slice(0,8).map(function(f,i){return mfiFaturaBloco(f,c,d,i===0)})):
      rkEstado("vazio",ci?"Nenhuma compra no ciclo atual.":"Nenhuma fatura ainda."+(sinc?" Elas aparecem quando a instituição as entrega.":" Informe os dias de fechamento e vencimento para calcular a do ciclo, ou lance a fatura.")),
      {origem:ci?"Ciclo atual: "+mfiData(ci.abre)+" a "+mfiData(ci.fechamento)+", vence "+mfiData(ci.vencimento)+".":null}));
    var pf=NUCLEO.mfParcelasFuturas(d,hoje).filter(function(p){return p.cartao_id===c.id&&p.ym>hoje.slice(0,7)}),pm={};pf.forEach(function(p){pm[p.ym]=(pm[p.ym]||0)+p.valor});
    if(pf.length)corpo.appendChild(rkCard("Parcelas futuras",h("div",{class:"stack"},rsBarras(Object.keys(pm).sort().slice(0,12).map(function(m){return {nome:mfiMes(m),v:pm[m],txt:mfiR(pm[m]),dica:pf.filter(function(p){return p.ym===m}).length+" parcela(s)"}})),
      rkRecolher("Ver as parcelas",null,rkLista(pf.slice(0,40).map(function(p){return {titulo:p.descricao,sub:mfiMes(p.ym)+" · parcela "+p.n+"/"+p.total+(p.projetada?" · prevista":""),meta:h("b",{class:"mfi-num",text:mfiR(p.valor)})}}),true),false)),
      {origem:"Previstas pelas parcelas já lançadas (a instituição pode ainda não ter enviado)."}))}
  function mfiFaturaBloco(f,c,d,aberto){var s=MFI_SIT_FAT[f.situacao],corpo=[];
    corpo.push(mfiDl([["Valor",mfiR(f.valor)+(f.calculada?" (calculado)":"")],f.minimo!=null?["Mínimo",mfiR(f.minimo)]:null,["Pago",mfiR(f.pago)],["Em aberto",mfiR(f.aberto)],["Fechamento",f.fechamento?mfiData(f.fechamento):"não informado"],["Vencimento",mfiData(f.vencimento)]]));
    if(f.calculada)corpo.push(h("p",{class:"rac-t-sec",text:"Calculada pelas compras do ciclo: a instituição ainda não entregou esta fatura."}));
    if(f.pagamentos.length)corpo.push(h("div",{class:"stack"},h("b",{class:"rac-t-cartao",text:"Pagamentos"}),rkLista(f.pagamentos.map(function(p){return {titulo:mfiR(p.valor),sub:mfiData(p.data)+" · "+(p.origem==="manual"?"registrado por você":"da instituição")+(p.duplicado?" · já contado pela instituição, não soma de novo":"")}}),true)));
    if(f.situacao!=="paga"&&f.aberto>0){var pg=rkBtn("sec","Registrar pagamento");pg.onclick=function(){mfiAbrir({tipo:"pagamento",cartao:c,fat:f})};corpo.push(h("div",{class:"mfi-acoes"},pg))}
    if(f.compras.length)corpo.push(h("div",{class:"stack"},h("b",{class:"rac-t-cartao",text:"Compras ("+f.compras.length+")"}),mfiListaTx(f.compras.slice().sort(function(a,b){return a.data<b.data?1:-1}),d,{semOnde:true,n:60})));
    return rkRecolher(mfiMesLongo(f.vencimento.slice(0,7))+" · vence "+mfiData(f.vencimento),h("span",{class:"mfi-meta"},rkSelo(s[0],s[1]),h("b",{class:"mfi-num",text:mfiR(f.valor)})),h("div",{class:"stack"},corpo),aberto)}

  /* ---------- Movimentações ---------- */
  function mfiMovs(corpo,d){var hoje=hojeISO(),F=MFI.f,meses=mfiMesesDisp(d);if(!F.mes||meses.indexOf(F.mes)<0)F.mes=hoje.slice(0,7);
    var sMes=mfiSel("mfi-f-mes",meses.map(function(m){return [m,mfiMesLongo(m)]}),F.mes),sTipo=mfiSel("mfi-f-tipo",[["todas","Todas"],["despesas","Despesas"],["receitas","Receitas"],["transferencias","Transferências e faturas"],["pendentes","Pendentes"]],F.tipo),
      sCat=mfiSel("mfi-f-cat",NUCLEO.MF_CATEGORIAS.map(function(c){return [c[0],c[1]]}),F.cat,"Todas as categorias"),sOnde=mfiSel("mfi-f-onde",mfiOndes(d,true),F.onde,"Todas as contas e cartões"),
      busca=mfiInp("mfi-f-busca","search",F.busca,{ph:"Descrição ou observação",max:"60"}),marc=mfiCheck("mfi-f-marc","Só marcadas",F.marc);
    function mudou(){F.mes=sMes.value;F.tipo=sTipo.value;F.cat=sCat.value;F.onde=sOnde.value;F.busca=busca.value;F.marc=marc.querySelector("input").checked;F.n=150;mfiDesenhar()}
    [sMes,sTipo,sCat,sOnde].forEach(function(s){s.onchange=mudou});marc.querySelector("input").onchange=mudou;var tm=null;busca.oninput=function(){clearTimeout(tm);tm=setTimeout(function(){mudou();var b=$("#mfi-f-busca");if(b){b.focus();b.setSelectionRange(b.value.length,b.value.length)}},350)};
    corpo.appendChild(rkCard(null,h("div",{class:"mfi-filtros"},mfiCampo("Mês",sMes),mfiCampo("Tipo",sTipo),mfiCampo("Categoria",sCat),mfiCampo("Conta ou cartão",sOnde),mfiCampo("Buscar",busca),h("div",{class:"mfi-filtro-check"},marc)),{classe:"mfi-filtros-card"}));
    var q=NUCLEO.mfNorm(F.busca),l=d.transacoes.filter(function(t){if(String(t.data).slice(0,7)!==F.mes)return false;var n=(d.nat[t.id]||{}).natureza||"normal",e=NUCLEO.mfEfeito(t,n);
      if(F.tipo==="despesas"&&!(e.despesa>0))return false;if(F.tipo==="receitas"&&!(e.receita>0))return false;if(F.tipo==="transferencias"&&n!=="transferencia"&&n!=="pagamento_fatura")return false;
      if(F.tipo==="pendentes"&&t.situacao!=="pendente")return false;if(F.cat&&NUCLEO.mfCategoriaEfetiva(t,d.regras)!==F.cat)return false;
      if(F.onde&&(F.onde!==(t.cartao_id?"k:"+t.cartao_id:"c:"+t.conta_id)))return false;if(F.marc&&!t.marcada)return false;
      if(q&&NUCLEO.mfNorm(t.descricao+" "+(t.observacao||"")).indexOf(q)<0)return false;return true});
    var rec=0,desp=0;l.forEach(function(t){var e=NUCLEO.mfEfeito(t,(d.nat[t.id]||{}).natureza||"normal");rec+=e.receita;desp+=e.despesa});
    corpo.appendChild(h("div",{class:"rac-grade mfi-kpis"},rkKpi({rotulo:"Receitas",valor:mfiR(rec),sec:true,acao:mfiFiltroTipo("receitas"),alvo:mfiListaMes}),rkKpi({rotulo:"Despesas",valor:mfiR(desp),sec:true,acao:mfiFiltroTipo("despesas"),alvo:mfiListaMes}),rkKpi({rotulo:"Resultado",valor:mfiR(rec-desp),sec:true,acao:mfiFiltroTipo("todas"),alvo:mfiListaMes,alerta:rec-desp<0,apoio:l.length+(l.length===1?" lançamento":" lançamentos")})));
    corpo.appendChild(rkCard(mfiMesLongo(F.mes),mfiListaTx(l,d,{dias:true,n:F.n,vazio:d.transacoes.length?"Nenhum lançamento com estes filtros.":"Nenhum lançamento ainda. Conecte uma instituição, importe um extrato ou lance à mão.",mais:function(){F.n+=150;mfiDesenhar()}}),
      {origem:"Toque num lançamento para corrigir a categoria, marcar como transferência, observar ou marcar.",acao:(function(){var b=rkBtn("ter","+ Lançamento");b.onclick=function(){mfiAbrir({tipo:"tx",t:{},onde:F.onde})};return b})()}))}
  function mfiOndes(d,todos){var o=[];d.contas.forEach(function(c){if(todos||!c.arquivada_em)o.push(["c:"+c.id,"Conta · "+c.nome])});d.cartoes.forEach(function(c){if(todos||!c.arquivado_em)o.push(["k:"+c.id,"Cartão · "+c.nome])});return o}

  /* ---------- Planejamento ---------- */
  function mfiPlano(corpo,d){var hoje=hojeISO(),ym=hoje.slice(0,7),res=NUCLEO.mfResumoMes(d,ym,hoje),orc=NUCLEO.mfOrcamento(d.orcamentos,res.porCategoria,ym,hoje);
    var no=rkBtn("ter","+ Orçamento");no.onclick=function(){mfiAbrir({tipo:"orcamento",o:{}})};
    corpo.appendChild(rkCard("Orçamento de "+mfiMesLongo(ym),orc.length?h("div",{class:"stack"},orc.map(function(o){var ed=rkBtn("ter","Editar",{"aria-label":"Editar orçamento de "+o.nome});ed.onclick=function(){mfiAbrir({tipo:"orcamento",o:mfiAchar(d.orcamentos,o.id)})};
        return h("div",{class:"mfi-lim"},h("div",{class:"mfi-lim-cab"},h("b",{class:"rac-t-cartao",text:o.nome+(o.especifico?" (só este mês)":"")}),ed),rkMedidor(o.pct||0,o.projPct,o.nome,"gasto "+mfiR(o.gasto)+" de "+mfiR(o.limite)+" · projeção "+mfiR(o.projecao)),
          h("span",{class:"rac-t-sec mfi-num",text:mfiR(o.gasto)+" de "+mfiR(o.limite)+(o.acima?" · passou do limite":o.vaiPassar?" · no ritmo atual passa do limite":"")}))})):
      rkEstado("vazio","Nenhum orçamento definido. Defina um limite por categoria para acompanhar o mês."),{acao:no,origem:"A marca no medidor é a projeção do mês pelo ritmo de gastos até hoje."}));
    var nm=rkBtn("ter","+ Meta");nm.onclick=function(){mfiAbrir({tipo:"meta",m:{}})};
    corpo.appendChild(rkCard("Metas",d.metas.length?h("div",{class:"stack"},d.metas.map(function(m){var r=NUCLEO.mfMeta(m,d.contas),ed=rkBtn("ter","Editar",{"aria-label":"Editar meta "+m.nome});ed.onclick=function(){mfiAbrir({tipo:"meta",m:m})};
        return h("div",{class:"mfi-lim"},h("div",{class:"mfi-lim-cab"},h("b",{class:"rac-t-cartao",text:m.nome+(m.concluida_em?" ✓":"")}),ed),mfiProgresso(r.pct,m.nome,mfiR(r.atual)+" de "+mfiR(r.alvo)),
          h("span",{class:"rac-t-sec mfi-num",text:mfiR(r.atual)+" de "+mfiR(r.alvo)+(r.falta?" · faltam "+mfiR(r.falta):" · alcançada")+(m.prazo?" · até "+mfiData(m.prazo):"")+(r.conta?" · pelo saldo de "+r.conta.nome:"")}))})):
      rkEstado("vazio","Nenhuma meta ainda. Crie uma (reserva, viagem…) e, se quiser, ligue a uma conta para acompanhar pelo saldo."),{acao:nm}));
    var pj=NUCLEO.mfProjecao(d,hoje,3);
    corpo.appendChild(rkCard("Próximos meses",rkLista(pj.map(function(p){return {titulo:mfiMesLongo(p.ym),sub:"Despesa estimada "+mfiR(p.despesaEstimada)+" (compromissos "+mfiR(p.compromissos)+", parcelas "+mfiR(p.parcelas)+(p.mediaDespesas!=null?", média "+mfiR(p.mediaDespesas):"")+") · receita estimada "+mfiR(p.receitaEstimada),
      meta:h("b",{class:"mfi-num",text:mfiR(p.receitaEstimada-p.despesaEstimada)})}}),true),{origem:pj[0]&&pj[0].base?"Estimativa: compromissos e parcelas conhecidos, ou a média dos últimos "+pj[0].base+" meses, o que for maior.":"Sem histórico suficiente: só compromissos e parcelas conhecidos."}));
    var rc=NUCLEO.mfRecorrencias(d,hoje).filter(function(r){return r.sentido==="saida"});
    if(rc.length)corpo.appendChild(rkCard("Gastos que se repetem",rkLista(rc.slice(0,12).map(function(r){return {titulo:r.descricao,sub:NUCLEO.mfCatNome(r.categoria)+" · "+r.meses+" meses · último em "+mfiData(r.ultima),meta:h("b",{class:"mfi-num",text:mfiR(r.valor)})}}),true),
      {origem:"Encontrados no extrato (mesma descrição em 3 meses ou mais). Cadastre os fixos em Compromissos para prever o mês."}));
    if(d.regras.length)corpo.appendChild(rkRecolher("Regras de categoria ("+d.regras.length+")",null,h("ul",{class:"rac-lista rac-lista--leve"},d.regras.map(function(r){var ap=rkBtn("ter","Apagar",{"aria-label":"Apagar regra "+r.padrao});
      ap.onclick=function(){mfiGravar(SB.from("mf_regras").delete().eq("id",r.id).then(sbOk),"Regra apagada.",ap)};return h("li",null,h("div",{class:"rac-linha-item"},h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:"“"+r.padrao+"”"}),h("span",{class:"rac-t-sec",text:"sempre "+NUCLEO.mfCatNome(r.categoria)})),h("span",{class:"rac-linha-meta"},ap)))})),false))}

  /* ---------- Compromissos ---------- */
  function mfiCompromissos(corpo,d){var hoje=hojeISO(),ag=NUCLEO.mfAgenda(d,NUCLEO.mfSomaDias(hoje,-60),NUCLEO.mfSomaDias(hoje,60),hoje);
    var atr=ag.filter(function(x){return x.situacao==="atrasada"}),abe=ag.filter(function(x){return x.situacao==="aberta"}),ok=ag.filter(function(x){return x.situacao==="baixada"||x.situacao==="no_extrato"});
    var d30=NUCLEO.mfSomaDias(hoje,30),pag=abe.filter(function(x){return x.tipo==="pagar"&&x.data<=d30}).reduce(function(s,x){return s+x.valor},0),rcb=abe.filter(function(x){return x.tipo==="receber"&&x.data<=d30}).reduce(function(s,x){return s+x.valor},0);
    var nv=rkBtn("pri","+ Compromisso");nv.onclick=function(){mfiAbrir({tipo:"compromisso",c:{}})};corpo.appendChild(h("div",{class:"mfi-acoes"},nv));
    corpo.appendChild(h("div",{class:"rac-grade mfi-kpis"},rkKpi({rotulo:"A pagar em 30 dias",valor:mfiR(pag),sec:true,alvo:function(){return rkCardTit("Próximos 60 dias")}}),rkKpi({rotulo:"A receber em 30 dias",valor:mfiR(rcb),sec:true,alvo:function(){return rkCardTit("Próximos 60 dias")}}),
      rkKpi({rotulo:"Atrasados",valor:String(atr.length),sec:true,alvo:[function(){return rkCardTit("Atrasados")},function(){return rkCardTit("Próximos 60 dias")}],alerta:atr.length>0,apoio:atr.length?mfiR(atr.reduce(function(s,x){return s+x.valor},0)):"nada atrasado"})));
    corpo.appendChild(mfiCalendario(ag,hoje));
    if(atr.length)corpo.appendChild(rkCard("Atrasados",mfiAgLista(atr,d)));
    corpo.appendChild(rkCard("Próximos 60 dias",abe.length?mfiAgLista(abe,d):rkEstado("vazio",d.compromissos.length||d.cartoes.length?"Nada a vencer nos próximos 60 dias.":"Nenhum compromisso. Cadastre contas a pagar, a receber e assinaturas; as faturas de cartão aparecem sozinhas."),
      {origem:"Faturas de cartão entram sozinhas. O que já aparece no extrato com o mesmo valor (até 5 dias) não fica pendente: nada é contado duas vezes."}));
    if(ok.length)corpo.appendChild(rkRecolher("Resolvidos ("+ok.length+")",null,mfiAgLista(ok,d),false));
    if(d.compromissos.length)corpo.appendChild(rkRecolher("Cadastro de compromissos ("+d.compromissos.length+")",null,rkLista(d.compromissos.map(function(c){
      var rec={unica:"uma vez",semanal:"toda semana",mensal:"todo mês",anual:"todo ano"}[c.recorrencia];var ed=rkBtn("ter","Editar",{"aria-label":"Editar "+c.descricao});ed.onclick=function(){mfiAbrir({tipo:"compromisso",c:c})};
      return {titulo:c.descricao+(c.ativo===false?" (pausado)":""),sub:(c.tipo==="pagar"?"a pagar":"a receber")+" · "+rec+" · desde "+mfiData(c.vencimento)+(c.termina_em?" até "+mfiData(c.termina_em):"")+(c.assinatura?" · assinatura":""),meta:h("span",{class:"mfi-meta"},h("b",{class:"mfi-num",text:mfiR(mfiC(c.valor))}),ed)}})),false))}
  /* calendário do mês (só leitura): marca os dias com vencimentos; a lista abaixo tem os detalhes */
  function mfiCalendario(ag,hoje){var ym=hoje.slice(0,7),n=+NUCLEO.mfFimMes(ym),ini=new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1,1)).getUTCDay(),por={},cel=[];
    ag.forEach(function(x){if(String(x.data).slice(0,7)===ym)(por[x.data]=por[x.data]||[]).push(x)});
    ["D","S","T","Q","Q","S","S"].forEach(function(s){cel.push(h("span",{class:"mfi-cal-sem","aria-hidden":"true",text:s}))});
    for(var i=0;i<ini;i++)cel.push(h("span",{class:"mfi-cal-vazio","aria-hidden":"true"}));
    for(var dd=1;dd<=n;dd++){var iso=ym+"-"+("0"+dd).slice(-2),l=por[iso]||[],sit=l.some(function(x){return x.situacao==="atrasada"})?"atrasada":l.some(function(x){return x.situacao==="aberta"||x.situacao==="no_extrato"})?"aberta":l.length?"ok":"";
      var tot=l.reduce(function(s,x){return s+x.valor},0);
      cel.push(h("span",{class:"mfi-cal-dia"+(sit?" mfi-cal-dia--"+sit:"")+(iso===hoje?" mfi-cal-hoje":""),role:"listitem","aria-label":dd+(l.length?": "+l.length+" vencimento(s), "+mfiR(tot):": nada")},h("span",{text:String(dd)}),l.length?h("span",{class:"mfi-cal-n",text:String(l.length)}):null))}
    return rkCard("Calendário de "+mfiMesLongo(ym),h("div",{class:"mfi-cal",role:"list"},cel),{origem:"Vermelho: atrasado · azul: a vencer · verde: resolvido. O número é a quantidade de vencimentos do dia."})}
  function mfiAgLista(l,d){return h("ul",{class:"rac-lista mfi-lista"},l.map(function(x){var s=MFI_SIT_AG[x.situacao],ac=null;
    if(x.origem==="fatura")ac=rkLink("ter","Ver cartão","#minhas-financas/cartoes/"+x.cartao.id);
    else if(x.situacao==="aberta"||x.situacao==="atrasada"||x.situacao==="no_extrato"){ac=rkBtn("ter",x.situacao==="no_extrato"?"Confirmar":"Dar baixa",{"aria-label":"Dar baixa em "+x.descricao+" de "+mfiData(x.data)});
      ac.onclick=function(){mfiGravar(SB.from("mf_compromisso_baixas").insert({compromisso_id:x.compromisso.id,competencia:x.data,baixado_em:hojeISO(),valor:NUCLEO.mfDec(x.valor),transacao_id:x.transacao?x.transacao.id:null}).then(sbOk),"Baixa registrada: "+x.descricao+".",ac)}}
    else if(x.baixa){ac=rkBtn("ter","Desfazer",{"aria-label":"Desfazer baixa de "+x.descricao});ac.onclick=function(){mfiGravar(SB.from("mf_compromisso_baixas").delete().eq("id",x.baixa.id).then(sbOk),"Baixa desfeita.",ac)}}
    return h("li",null,h("div",{class:"mfi-ag"},h("span",{class:"mfi-tx-corpo"},h("b",{class:"rac-t-cartao",text:x.descricao}),h("span",{class:"rac-t-sec",text:mfiData(x.data)+" · "+(x.tipo==="pagar"?"a pagar":"a receber")+(x.estimado?" · valor estimado":"")+(x.situacao==="no_extrato"&&x.transacao?" · achado no extrato em "+mfiData(x.transacao.data):"")})),
      h("span",{class:"mfi-meta"},rkSelo(s[0],s[1]),h("b",{class:"mfi-num",text:mfiR(x.valor)}),ac)))}))}

  /* ---------- Relatórios ---------- */
  function mfiRelatorios(corpo,d){var hoje=hojeISO(),ym=hoje.slice(0,7),P=MFI.rel,meses=P==="ant"?[NUCLEO.mfSomaMes(ym,-1)]:[];if(P!=="ant")for(var i=(+P||1)-1;i>=0;i--)meses.push(NUCLEO.mfSomaMes(ym,-i));
    var sel=mfiSel("mfi-rel",[["1","Este mês"],["ant","Mês passado"],["3","Últimos 3 meses"],["6","Últimos 6 meses"],["12","Últimos 12 meses"]],P);sel.onchange=function(){MFI.rel=sel.value;mfiDesenhar()};
    corpo.appendChild(rkCard(null,mfiCampo("Período",sel),{classe:"mfi-filtros-card"}));
    var A={receitas:0,despesas:0,porCategoria:{},porCatReceita:{},porInstituicao:{},porCartao:{},porConta:{},qtd:0},rs=meses.map(function(m){var r=NUCLEO.mfResumoMes(d,m,hoje);A.receitas+=r.receitas;A.despesas+=r.despesas;A.qtd+=r.qtd;
      ["porCategoria","porCatReceita","porInstituicao","porCartao","porConta"].forEach(function(k){Object.keys(r[k]).forEach(function(x){A[k][x]=(A[k][x]||0)+r[k][x]})});return r});
    var avisos=[],ruins=d.conexoes.filter(function(c){var e=NUCLEO.mfEstadoConexao(c,null,mfiCfg());return c.estado!=="desconectada"&&(e.tipo==="erro"||e.rotulo==="Desatualizada")});
    if(ruins.length)avisos.push(ruins.map(function(c){return c.instituicao}).join(", ")+" com sincronização atrasada ou falhando");
    var prim=d.transacoes.reduce(function(m,t){return !m||t.data<m?t.data:m},null);if(prim&&meses[0]+"-01"<prim.slice(0,7)+"-01")avisos.push("o primeiro lançamento é de "+mfiData(prim));
    if(d.contas.some(function(c){return !c.arquivada_em&&c.origem==="manual"}))avisos.push("contas manuais dependem do que você lançou ou importou");
    if(avisos.length)corpo.appendChild(rkAlerta("info","Dados possivelmente incompletos",avisos.join("; ")+".",null));
    if(!A.qtd){corpo.appendChild(rkEstado("vazio","Nenhuma receita ou despesa neste período."));return}
    corpo.appendChild(h("div",{class:"rac-grade mfi-kpis"},rkKpi({rotulo:"Receitas",valor:mfiR(A.receitas),sec:true,alvo:mfiRelCard(["Receitas por categoria","Receitas e despesas por mês"])}),rkKpi({rotulo:"Despesas",valor:mfiR(A.despesas),sec:true,alvo:mfiRelCard(["Despesas por categoria"])}),
      rkKpi({rotulo:"Resultado",valor:mfiR(A.receitas-A.despesas),sec:true,alerta:A.receitas<A.despesas,alvo:mfiRelCard(["Comparado com o mês anterior","Receitas e despesas por mês","Despesas por categoria"])}),A.receitas?rkKpi({rotulo:"Comprometimento da renda",valor:NUCLEO.mfPct(A.despesas,A.receitas)+"%",sec:true,alvo:mfiRelCard(["Despesas por categoria"]),alerta:A.despesas>A.receitas,apoio:"das receitas foram para despesas"}):null,meses.length>1?rkKpi({rotulo:"Despesa média por mês",valor:mfiR(Math.round(A.despesas/meses.length)),sec:true,alvo:mfiRelCard(["Receitas e despesas por mês","Despesas por categoria"])}):null));
    function barras(mapa,nome,tot){var l=NUCLEO.mfRanking(mapa,nome);return l.length?rsBarras(l.slice(0,12).map(function(x){return {nome:x.nome,v:x.v,txt:mfiR(x.v),dica:mfiR(x.v)+" · "+NUCLEO.mfPct(x.v,tot)+"% do total"}})):rkEstado("vazio","Nada no período.")}
    corpo.appendChild(rkCard("Despesas por categoria",barras(A.porCategoria,NUCLEO.mfCatNome,A.despesas)));
    if(meses.length===1){var ant=NUCLEO.mfResumoMes(d,NUCLEO.mfSomaMes(meses[0],-1),hoje),ks={};Object.keys(rs[0].porCategoria).concat(Object.keys(ant.porCategoria)).forEach(function(k){ks[k]=1});
      var ls=Object.keys(ks).map(function(k){return {nome:NUCLEO.mfCatNome(k),atual:rs[0].porCategoria[k]||0,anterior:ant.porCategoria[k]||0,txtAtual:mfiR(rs[0].porCategoria[k]||0),txtAnterior:mfiR(ant.porCategoria[k]||0)}}).sort(function(a,b){return b.atual-a.atual}).slice(0,10);
      if(ant.qtd)corpo.appendChild(rkCard("Comparado com o mês anterior",rkComparar(ls,mfiMes(meses[0]),mfiMes(NUCLEO.mfSomaMes(meses[0],-1)))))}
    else corpo.appendChild(rkCard("Receitas e despesas por mês",rkComparar(rs.map(function(r){return {nome:mfiMes(r.ym),atual:r.receitas,anterior:r.despesas,txtAtual:mfiR(r.receitas),txtAnterior:mfiR(r.despesas)}}),"Receitas","Despesas")));
    var m12=[];for(var j=11;j>=0;j--)m12.push(NUCLEO.mfSomaMes(ym,-j));
    var sm=NUCLEO.mfSaldosMensais(d.contas,d.saldos,m12);
    if(sm.length)corpo.appendChild(rkCard("Evolução do saldo em contas",sm.every(function(x){return x.saldo>=0})?rsColunas(sm.map(function(x){return {nome:mfiMes(x.ym),cima:mfiMes(x.ym),baixo:""}}),sm.map(function(x){return x.saldo}),function(v){return mfiR(v).replace(",00","")},function(i,v){return [mfiMesLongo(sm[i].ym),mfiR(v)+(sm[i].faltam?" · "+sm[i].faltam+" conta(s) sem saldo registrado":"")]})
      :rkLista(sm.slice().reverse().map(function(x){return {titulo:mfiMesLongo(x.ym),meta:h("b",{class:"mfi-num",text:mfiR(x.saldo)})}}),true),
      {origem:"Base do patrimônio: soma das contas incluídas no patrimônio no fim de cada mês, pelo histórico de saldo. As faturas em aberto só são descontadas no valor de hoje (Visão geral)."+(sm.some(function(x){return x.faltam})?" Há meses sem o saldo de alguma conta: o total desses meses está incompleto.":"")}));
    var fm=NUCLEO.mfFaturasMensais(d,hoje,m12.concat([NUCLEO.mfSomaMes(ym,1)]));
    if(fm.length)corpo.appendChild(rkCard("Evolução das faturas",rsBarras(fm.map(function(x){return {nome:mfiMes(x.ym)+(x.calculadas?" *":""),v:x.valor,txt:mfiR(x.valor),dica:x.qtd+" fatura(s)"+(x.calculadas?", "+x.calculadas+" calculada(s) pelo ciclo":"")}})),
      {origem:"Total por mês de vencimento, somando os cartões."+(fm.some(function(x){return x.calculadas})?" * inclui fatura calculada pelas compras do ciclo (a instituição ainda não a entregou).":"")}));
    corpo.appendChild(rkCard("Receitas por categoria",barras(A.porCatReceita,NUCLEO.mfCatNome,A.receitas)));
    corpo.appendChild(rkCard("Despesas por instituição",barras(A.porInstituicao,null,A.despesas)));
    if(Object.keys(A.porCartao).length)corpo.appendChild(rkCard("Despesas por cartão",barras(A.porCartao,function(k){var c=mfiAchar(d.cartoes,k);return c?c.nome:"Cartão"},A.despesas)));
    if(Object.keys(A.porConta).length)corpo.appendChild(rkCard("Despesas por conta",barras(A.porConta,function(k){var c=mfiAchar(d.contas,k);return c?c.nome:"Conta"},A.despesas)));
    var fx={fixa:0,variavel:0,sem:0};d.transacoes.forEach(function(t){if(meses.indexOf(String(t.data).slice(0,7))<0||t.data>hoje)return;var e=NUCLEO.mfEfeito(t,(d.nat[t.id]||{}).natureza||"normal");if(e.despesa)fx[t.tipo_despesa||"sem"]+=e.despesa});
    corpo.appendChild(rkCard("Fixas e variáveis",rsBarras([["fixa","Fixas"],["variavel","Variáveis"],["sem","Sem classificação"]].filter(function(x){return fx[x[0]]>0}).map(function(x){return {nome:x[1],v:fx[x[0]],txt:mfiR(fx[x[0]]),dica:NUCLEO.mfPct(fx[x[0]],A.despesas)+"% das despesas"}})),
      {origem:"Classifique um lançamento como fixo ou variável tocando nele em Movimentações."}));
    var pf=NUCLEO.mfParcelasFuturas(d,hoje).filter(function(p){return p.ym>ym}),pm={};pf.forEach(function(p){pm[p.ym]=(pm[p.ym]||0)+p.valor});
    if(pf.length)corpo.appendChild(rkCard("Parcelas de cartão a vencer",rsBarras(Object.keys(pm).sort().slice(0,12).map(function(m){return {nome:mfiMes(m),v:pm[m],txt:mfiR(pm[m])}}))))}

  /* ---------- Instituições ---------- */
  /* testa as credenciais no provedor (sem trazer dado): útil depois de trocar o client secret, que vence em 180 dias */
  function mfiVerificarBtn(){var b=rkBtn("ter","Verificar integração");b.onclick=function(){b.disabled=true;b.setAttribute("aria-busy","true");b.textContent="Verificando…";
    mfiChamar("verificar").then(function(){MFI.msg={tipo:"ok",titulo:"Integração verificada",texto:"O provedor aceitou as credenciais do servidor. Já dá para conectar uma instituição."};mfiDesenhar()},
      function(e){mfiLog(e);MFI.msg={tipo:"aviso",titulo:"A verificação falhou",texto:NUCLEO.MF_ERROS[e.erro]||"O provedor não respondeu."};mfiDesenhar()})};return b}
  function mfiInstituicoes(corpo,d){var fn=MFI.fn,cfg=mfiCfg();
    var st=fn==null?rkEstado("carregando","Verificando a integração bancária…"):fn.ok&&fn.configurado?rkAlerta("ok","Integração configurada","Open Finance pela "+(fn.provedor==="pluggy"?"Pluggy":fn.provedor)+". As credenciais ficam só no servidor.",mfiVerificarBtn()):
      fn.ok?rkAlerta("aviso","Integração não configurada","Faltam as credenciais do provedor nos Secrets do servidor. Nenhuma instituição está conectada; nada é simulado. Enquanto isso, use contas manuais e importação de OFX ou CSV.",null):
      rkAlerta("erro","Serviço de integração indisponível",NUCLEO.MF_ERROS[fn.erro]||"A função do servidor não respondeu.",(function(){var b=rkBtn("ter","Tentar de novo");b.onclick=function(){MFI.fn=null;mfiDesenhar();mfiEstadoFn()};return b})());
    corpo.appendChild(st);
    var cn=rkBtn("pri","Conectar instituição");cn.onclick=function(){mfiAbrir({tipo:"conectar"})};if(!(fn&&fn.configurado))cn.disabled=true;
    corpo.appendChild(rkCard("Conexões",d.conexoes.length?h("div",{class:"stack"},d.conexoes.map(function(c){return mfiConexao(c,d,cfg)})):rkEstado("vazio","Nenhuma instituição conectada."),{acao:cn}));
    corpo.appendChild(rkCard("O que cada instituição oferece",h("div",{class:"stack"},NUCLEO.MF_INSTITUICOES.map(function(i){var cx=d.conexoes.filter(function(c){return c.instituicao_chave===i.chave&&c.estado!=="desconectada"})[0];
      var M={sim:["ok","sim"],nao:["erro","não"],confirmar:["aviso","a confirmar"]},R={contas:"Contas",saldos:"Saldos",extrato:"Extrato",cartoes:"Cartões",faturas:"Faturas",limites:"Limites"};
      return h("div",{class:"mfi-inst"},h("div",{class:"mfi-lim-cab"},h("b",{class:"rac-t-cartao",text:i.nome}),cx?rkSelo("ok","conectada"):rkSelo("neutro","não conectada")),h("span",{class:"rac-t-sec",text:"Via: "+i.via}),
        h("div",{class:"mfi-selos"},Object.keys(R).map(function(k){var m=M[i[k]]||M.confirmar;return rkSelo(m[0],R[k]+": "+m[1])})),i.nota?h("span",{class:"rac-t-sec",text:i.nota}):null)})),
      {origem:"Conferido em 13/12/2026 nas fontes oficiais e na conexão real das cinco instituições (docs/minhas-financas.md)."}));
    var lim=mfiInp("mfi-cfg-lim","number",cfg.alerta_limite_pct,{modo:"numeric"}),dias=mfiInp("mfi-cfg-dias","number",cfg.dias_desatualizado,{modo:"numeric"}),
      hs=mfiSel("mfi-cfg-hs",[["0","Só quando eu pedir"],["6","A cada 6 horas"],["12","A cada 12 horas"],["24","Uma vez por dia"]],String(cfg.sync_auto_horas)),sv=rkBtn("sec","Salvar preferências");
    sv.onclick=function(){var a=parseInt(lim.value,10),b=parseInt(dias.value,10);if(!(a>=1&&a<=100)||!(b>=1&&b<=30)){MFI.msg={tipo:"aviso",titulo:"Valores fora do intervalo",texto:"Alerta de limite entre 1 e 100%; dias entre 1 e 30."};mfiDesenhar();return}
      mfiGravar(SB.from("mf_config").upsert({alerta_limite_pct:a,dias_desatualizado:b,sync_auto_horas:parseInt(hs.value,10)},{onConflict:"dono"}).then(sbOk),"Preferências salvas.",sv)};
    corpo.appendChild(rkCard("Preferências",h("div",{class:"stack"},h("div",{class:"mfi-par"},mfiCampo("Avisar quando o cartão passar de (%)",lim),mfiCampo("Dados desatualizados depois de (dias)",dias),mfiCampo("Sincronizar ao abrir",hs)),h("div",{class:"mfi-acoes"},sv))));
    corpo.appendChild(mfiPrivacidade())}
  function mfiConexao(c,d,cfg){var e=NUCLEO.mfEstadoConexao(c,null,cfg),ac=[],des=c.estado==="desconectada",conf=MFI.fn&&MFI.fn.configurado;
    if(!des){var s=rkBtn("sec","Sincronizar");s.disabled=!!MFI.sinc.rodando||!conf;s.onclick=function(){mfiSincronizar([c],"manual")};ac.push(s);
      var r=rkBtn("ter","Renovar autorização");r.disabled=!conf;r.onclick=function(){mfiAbrir({tipo:"renovar",cx:c})};ac.push(r)}
    var x=rkBtn(des?"perigo":"ter",des?"Apagar dados":"Desconectar");x.disabled=!conf&&!des;x.onclick=function(){mfiAbrir({tipo:"desconectar",cx:c})};ac.push(x);
    var hs=d.sincs.filter(function(s){return s.conexao_id===c.id}).slice(0,10);
    return h("div",{class:"mfi-inst"},h("div",{class:"mfi-lim-cab"},h("b",{class:"rac-t-cartao",text:c.instituicao}),rkSelo(e.tipo,e.rotulo)),
      h("span",{class:"rac-t-sec",text:["Última sincronização: "+mfiQuando(c.ultima_sync_ok_em),c.consentimento_expira_em?"autorização até "+mfiData(c.consentimento_expira_em):null,c.produtos&&c.produtos.length?"dados: "+c.produtos.join(", ").toLowerCase():null].filter(Boolean).join(" · ")}),
      e.texto?h("span",{class:"rac-t-sec",text:e.texto}):null,h("div",{class:"mfi-acoes"},ac),
      hs.length?rkRecolher("Histórico de sincronizações",null,rkLista(hs.map(function(s){var ok={ok:["ok","ok"],parcial:["aviso","parcial"],erro:["erro","falhou"],rodando:["info","rodando"]}[s.situacao]||["neutro",s.situacao];
        return {titulo:mfiQuando(s.iniciada_em)+" · "+({manual:"pedida por você",automatica:"automática",conexao:"ao conectar"}[s.gatilho]||s.gatilho),sub:s.erro?(NUCLEO.MF_ERROS[s.erro]||s.erro):[s.contas!=null?s.contas+" conta(s)":null,s.cartoes!=null?s.cartoes+" cartão(ões)":null,s.transacoes_novas!=null?s.transacoes_novas+" lançamento(s) novo(s)":null].filter(Boolean).join(" · "),meta:rkSelo(ok[0],ok[1])}}),true),false):null)}

  /* ---------- formulários ---------- */
  function mfiInp(id,tipo,val,o){o=o||{};var e=h("input",{class:"rac-campo-entrada",id:id,type:tipo||"text",autocomplete:"off",inputmode:o.modo||null,maxlength:o.max||null,placeholder:o.ph||null});e.value=val==null?"":val;if(o.off)e.disabled=true;return e}
  function mfiSel(id,lista,val,vazio){return h("select",{class:"rac-campo-entrada",id:id},vazio!=null?h("option",{value:"",text:vazio}):null,lista.map(function(x){var o=h("option",{value:x[0],text:x[1]});if(String(x[0])===String(val==null?"":val))o.selected=true;return o}))}
  function mfiArea(id,val,max){var e=h("textarea",{class:"rac-campo-entrada",id:id,maxlength:String(max||300),rows:"2"});e.value=val||"";return e}
  function mfiCampo(rot,el,ajuda){return h("div",{class:"rac-campo"},h("label",{class:"rac-campo-rotulo","for":el.id,text:rot}),el,h("span",{class:"rac-campo-ajuda",id:el.id+"-aj","data-ajuda":ajuda||"",text:ajuda||""}))}
  function mfiCheck(id,rot,val){var i=h("input",{type:"checkbox",id:id});i.checked=!!val;return h("label",{class:"mfi-check","for":id},i,h("span",{text:rot}))}
  /* erros no próprio campo (o que foi digitado fica) e foco no primeiro */
  function mfiErros(campos,erros){var pri=null;Object.keys(campos).forEach(function(k){var c=campos[k];if(!c)return;var aj=c.querySelector(".rac-campo-ajuda"),inp=c.querySelector("input,select,textarea"),e=erros[k];
      c.classList.toggle("rac-campo--erro",!!e);if(inp){if(e){inp.setAttribute("aria-invalid","true");inp.setAttribute("aria-describedby",aj.id)}else inp.removeAttribute("aria-invalid")}
      aj.textContent=e?"✗ "+e:aj.getAttribute("data-ajuda")||"";if(e&&!pri)pri=inp});if(pri)pri.focus();return !pri}
  function mfiGravar(prom,ok,botao,depois){if(MFI.salvando)return;MFI.salvando=true;if(botao)botao.disabled=true;
    return Promise.resolve(prom).then(function(){MFI.salvando=false;MFI.form=null;MFI.msg={tipo:"ok",titulo:ok};if(depois)depois();mfiRecarregar();mfiDesenhar()},
      function(e){MFI.salvando=false;if(botao)botao.disabled=false;mfiLog(e);MFI.msg={tipo:"aviso",titulo:"Não salvou",texto:mfiTxtErro(e)};mfiDesenhar()})}
  function mfiFormCard(titulo,filhos,botoes,sub){var f=h("form",{class:"mfi-form stack","aria-label":titulo},filhos,h("div",{class:"mfi-acoes"},botoes));
    f.onsubmit=function(e){e.preventDefault();if(botoes[0])botoes[0].click()};return rkCard(titulo,f,{classe:"mfi-form-card",sub:sub||null})}
  function mfiCancelar(){var c=rkBtn("ter","Cancelar");c.onclick=mfiFechar;return c}

  function mfiForm(f,d){var F={conta:mfiFormConta,cartao:mfiFormCartao,tx:mfiFormTx,importar:mfiFormImportar,pagamento:mfiFormPagamento,fatura:mfiFormFatura,orcamento:mfiFormOrcamento,
    meta:mfiFormMeta,compromisso:mfiFormCompromisso,conectar:mfiFormConectar,renovar:mfiFormRenovar,desconectar:mfiFormDesconectar,fechamento:mfiFormFechamento}[f.tipo];return F?F(f,d):h("div")}

  function mfiFormConta(f){var c=f.c||{},novo=!c.id,P="mfi-ct-";
    var nome=mfiInp(P+"nome","text",c.nome,{max:"80",ph:"Ex.: Conta salário"}),inst=mfiInp(P+"inst","text",c.instituicao,{max:"80",ph:"Ex.: Brasilcard"}),tipo=mfiSel(P+"tipo",NUCLEO.MF_TIPOS_CONTA,c.tipo||"corrente"),
      saldo=mfiInp(P+"saldo","text",mfiValorBR(c.saldo),{modo:"decimal",ph:"0,00"}),fin=mfiInp(P+"fin","text",c.numero_final,{modo:"numeric",max:"4",ph:"1234"}),pat=mfiCheck(P+"pat","Somar no patrimônio",c.incluir_patrimonio!==false);
    var cp={nome:mfiCampo("Nome",nome),instituicao:mfiCampo("Instituição",inst),saldo:mfiCampo("Saldo atual",saldo,"Negativo com sinal de menos. Em branco: sem saldo informado.")},sv=rkBtn("pri",novo?"Cadastrar conta":"Salvar");
    sv.onclick=function(){var v=NUCLEO.mfValidarConta({nome:nome.value,instituicao:inst.value,tipo:tipo.value,saldo:saldo.value.trim(),numero_final:fin.value.trim(),incluir_patrimonio:pat.querySelector("input").checked});
      if(!mfiErros(cp,v.erros))return;var r=v.reg,mudouSaldo=r.saldo!==(c.saldo==null?null:NUCLEO.mfDec(mfiC(c.saldo)));if(mudouSaldo)r.saldo_em=r.saldo==null?null:mfiAgora();
      var p=novo?SB.from("mf_contas").insert(Object.assign({origem:"manual"},r)).select("id").single().then(sbOk):SB.from("mf_contas").update(r).eq("id",c.id).then(sbOk).then(function(){return {id:c.id}});
      mfiGravar(p.then(function(x){if(mudouSaldo&&r.saldo!=null)return SB.from("mf_saldos").upsert({conta_id:x.id,data:hojeISO(),saldo:r.saldo},{onConflict:"conta_id,data"}).then(sbOk)}),novo?"Conta cadastrada: "+r.nome+".":"Conta atualizada.",sv)};
    return mfiFormCard(novo?"Nova conta":"Editar "+c.nome,[cp.nome,cp.instituicao,h("div",{class:"mfi-par"},mfiCampo("Tipo",tipo),cp.saldo),h("div",{class:"mfi-par"},mfiCampo("Últimos dígitos (opcional)",fin),pat)],[sv,mfiCancelar()],
      "Conta manual: para instituições sem Open Finance ou dinheiro em espécie. Nunca informe senha ou número completo.")}
  /* cartão sincronizado: o Open Finance não informa o dia de fechamento; informado aqui, a sincronização o mantém (ela só o troca se a instituição mandar) */
  function mfiFormFechamento(f){var c=f.c,fe=mfiInp("mfi-fe-dia","number",c.dia_fechamento,{modo:"numeric"}),sv=rkBtn("pri","Salvar");
    var cp={dia_fechamento:mfiCampo("Dia do fechamento",fe,"Veja no app do banco o dia em que a fatura fecha (a melhor data de compra costuma ser o dia seguinte).")};
    sv.onclick=function(){var n=fe.value===""?null:Number(fe.value),er={};if(n!=null&&!(n===Math.floor(n)&&n>=1&&n<=31))er.dia_fechamento="Informe um dia de 1 a 31.";if(!mfiErros(cp,er))return;
      mfiGravar(SB.from("mf_cartoes").update({dia_fechamento:n}).eq("id",c.id).then(sbOk),n?"Fechamento no dia "+n+": a fatura do ciclo atual passa a aparecer.":"Fechamento apagado.",sv)};
    return mfiFormCard("Fechamento de "+c.nome,[cp.dia_fechamento],[sv,mfiCancelar()],"Só o dia de fechamento: o resto vem da instituição.")}
  function mfiFormCartao(f){var c=f.c||{},novo=!c.id,P="mfi-cc-";
    var nome=mfiInp(P+"nome","text",c.nome,{max:"80",ph:"Ex.: Brasilcard"}),inst=mfiInp(P+"inst","text",c.instituicao,{max:"80"}),band=mfiInp(P+"band","text",c.bandeira,{max:"30",ph:"Ex.: Visa"}),
      fin=mfiInp(P+"fin","text",c.numero_final,{modo:"numeric",max:"4",ph:"1234"}),lim=mfiInp(P+"lim","text",mfiValorBR(c.limite_total),{modo:"decimal",ph:"0,00"}),uso=mfiInp(P+"uso","text",mfiValorBR(c.limite_utilizado),{modo:"decimal",ph:"0,00"}),
      fe=mfiInp(P+"fe","number",c.dia_fechamento,{modo:"numeric"}),ve=mfiInp(P+"ve","number",c.dia_vencimento,{modo:"numeric"});
    var cp={nome:mfiCampo("Nome",nome),instituicao:mfiCampo("Instituição",inst),limite_total:mfiCampo("Limite total (opcional)",lim),dia_fechamento:mfiCampo("Dia do fechamento",fe,"Com fechamento e vencimento o RAC calcula a fatura do ciclo."),dia_vencimento:mfiCampo("Dia do vencimento",ve)},sv=rkBtn("pri",novo?"Cadastrar cartão":"Salvar");
    sv.onclick=function(){var v=NUCLEO.mfValidarCartao({nome:nome.value,instituicao:inst.value,bandeira:band.value,numero_final:fin.value.trim(),limite_total:lim.value.trim(),limite_utilizado:uso.value.trim(),dia_fechamento:fe.value,dia_vencimento:ve.value});
      if(!mfiErros(cp,v.erros))return;var r=v.reg;r.saldo_em=mfiAgora();
      mfiGravar(novo?SB.from("mf_cartoes").insert(Object.assign({origem:"manual",tipo_titular:"titular"},r)).then(sbOk):SB.from("mf_cartoes").update(r).eq("id",c.id).then(sbOk),novo?"Cartão cadastrado: "+r.nome+".":"Cartão atualizado.",sv)};
    return mfiFormCard(novo?"Novo cartão":"Editar "+c.nome,[h("div",{class:"mfi-par"},cp.nome,cp.instituicao),h("div",{class:"mfi-par"},mfiCampo("Bandeira (opcional)",band),mfiCampo("Últimos 4 dígitos (opcional)",fin)),
      h("div",{class:"mfi-par"},cp.limite_total,mfiCampo("Limite usado agora (opcional)",uso)),h("div",{class:"mfi-par"},cp.dia_fechamento,cp.dia_vencimento)],[sv,mfiCancelar()],"Nunca informe o número completo, a validade nem o código de segurança.")}

  function mfiFormTx(f,d){var t=f.t||{},novo=!t.id,sinc=t.origem==="sincronizada",P="mfi-tx-",hoje=hojeISO(),cat=t.id?NUCLEO.mfCategoriaEfetiva(t,d.regras):"outros";
    var ondes=mfiOndes(d,!!t.id),onde0=t.id?(t.cartao_id?"k:"+t.cartao_id:"c:"+t.conta_id):NUCLEO.mfOndePadrao(ondes,f.onde,racPrefLocal("rac-mfi-onde"));
    var desc=mfiInp(P+"desc","text",t.descricao,{max:"200",ph:"Ex.: Padaria",off:sinc}),val=mfiInp(P+"val","text",mfiValorBR(t.valor),{modo:"decimal",ph:"0,00",off:sinc}),dt=mfiInp(P+"data","date",t.data||hoje,{off:sinc}),
      sen=mfiSel(P+"sen",[["saida","Saída (gasto)"],["entrada","Entrada (receita)"]],t.sentido||"saida"),onde=mfiSel(P+"onde",ondes,onde0,"Escolha"),
      sit=mfiSel(P+"sit",[["efetivada","Efetivada"],["pendente","Pendente"]],t.situacao||"efetivada"),pn=mfiInp(P+"pn","number",t.parcela_numero,{modo:"numeric",off:sinc}),pt=mfiInp(P+"pt","number",t.parcela_total,{modo:"numeric",off:sinc}),
      ca=mfiSel(P+"cat",NUCLEO.MF_CATEGORIAS.map(function(c){return [c[0],c[1]]}),cat),na=mfiSel(P+"nat",[["","Automática"],["normal","Receita ou despesa"],["transferencia","Transferência entre minhas contas"],["pagamento_fatura","Pagamento de fatura"],["estorno","Estorno"]],t.natureza||""),
      td=mfiSel(P+"td",[["","Não classificar"],["fixa","Fixa"],["variavel","Variável"]],t.tipo_despesa||""),obs=mfiArea(P+"obs",t.observacao,500),mc=mfiCheck(P+"marc","Marcar (★)",t.marcada),rc=mfiCheck(P+"rec","É recorrente",t.recorrente),
      rg=mfiCheck(P+"rg","Sempre usar esta categoria quando a descrição tiver:",false),pad=mfiInp(P+"pad","text",String(t.descricao||"").toLowerCase().replace(/\d+/g," ").replace(/\s+/g," ").trim().slice(0,40),{max:"80"});
    if(sinc){sen.disabled=true;onde.disabled=true;sit.disabled=true}
    var cp={descricao:mfiCampo("Descrição",desc),valor:mfiCampo("Valor (R$)",val),data:mfiCampo("Data",dt),onde:mfiCampo("Conta ou cartão",onde),parcela:mfiCampo("Parcela (opcional)",h("div",{class:"mfi-parc",id:P+"parc"},pn,h("span",{class:"rac-t-sec",text:"de"}),pt))};
    cp.parcela.querySelector("label").setAttribute("for",P+"pn");
    var sv=rkBtn("pri",novo?"Lançar":"Salvar"),bts=[sv,mfiCancelar()];
    sv.onclick=function(){var campos,p,ok;var extra={natureza:na.value||null,marcada:mc.querySelector("input").checked,recorrente:rc.querySelector("input").checked,observacao:NUCLEO.mfLimpo(obs.value,500)};
      if(sinc){campos=Object.assign({categoria:ca.value,categoria_manual:t.categoria_manual||ca.value!==cat,tipo_despesa:td.value||null},extra);p=SB.from("mf_transacoes").update(campos).eq("id",t.id).then(sbOk);ok="Lançamento atualizado."}
      else{var o=onde.value||"",v=NUCLEO.mfValidarTransacao({descricao:desc.value,valor:val.value,data:dt.value,sentido:sen.value,conta_id:o.charAt(0)==="c"?o.slice(2):null,cartao_id:o.charAt(0)==="k"?o.slice(2):null,
          situacao:sit.value,parcela_numero:pn.value,parcela_total:pt.value,categoria:ca.value,observacao:obs.value,tipo_despesa:td.value,recorrente:extra.recorrente});
        if(mais&&(v.erros.data||v.erros.parcela||(v.erros.onde&&onde0)))mais.open=true;   /* o erro nunca fica escondido */
        if(!mfiErros(cp,v.erros))return;if(novo)racPrefLocal("rac-mfi-onde",o)   /* só o id interno, neste aparelho */;campos=Object.assign(v.reg,{natureza:extra.natureza,marcada:extra.marcada});
        p=novo?SB.from("mf_transacoes").insert(Object.assign({origem:"manual"},campos)).then(sbOk):SB.from("mf_transacoes").update(campos).eq("id",t.id).then(sbOk);ok=novo?"Lançado: "+campos.descricao+".":"Lançamento atualizado."}
      var rgOk=rg.querySelector("input").checked,padrao=String(pad.value||"").toLowerCase().replace(/\s+/g," ").trim().slice(0,80);
      if(rgOk&&padrao.length>=3)p=p.then(function(){return SB.from("mf_regras").upsert({padrao:padrao,categoria:ca.value},{onConflict:"dono,padrao"}).then(sbOk)});
      mfiGravar(p,ok,sv)};
    if(t.id&&!sinc){var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar o lançamento "+t.descricao+"?"))return;mfiGravar(SB.from("mf_transacoes").update({apagada_em:mfiAgora()}).eq("id",t.id).then(sbOk),"Lançamento apagado.",ap)};bts.push(ap)}
    var filhos=[],mais=null;
    /* lançamento novo em três campos (22/12/2026): valor, descrição e categoria. Data (hoje) e conta (a última usada) já vêm prontas e aparecem no resumo do "Mais opções" */
    if(novo){var res=h("span",{class:"rac-t-sec"}),resumo=function(){var o=onde.options[onde.selectedIndex];res.textContent=[sen.value==="entrada"?"Entrada":"Saída",dt.value===hoje?"hoje":mfiData(dt.value),onde.value&&o?o.text:""].filter(Boolean).join(" · ")};
      [sen,dt,onde].forEach(function(e){e.addEventListener("change",resumo)});resumo();
      mais=rkRecolher("Mais opções",res,[onde0?h("div",{class:"mfi-par"},cp.onde,cp.data):cp.data,h("div",{class:"mfi-par"},mfiCampo("Tipo",sen),mfiCampo("Situação",sit)),h("div",{class:"mfi-par"},cp.parcela,mfiCampo("Despesa fixa ou variável",td)),
        mfiCampo("Natureza",na,"Transferência entre suas contas e pagamento de fatura não contam como receita nem despesa."),h("div",{class:"mfi-regra"},rg,pad),h("div",{class:"stack mfi-checks"},mc,rc),mfiCampo("Observação (opcional)",obs)]);mais.classList.add("mfi-mais");
      return mfiFormCard("Novo lançamento",[cp.valor,cp.descricao,mfiCampo("Categoria",ca),onde0?null:cp.onde,mais],bts)}
    if(sinc)filhos.push(h("p",{class:"rac-t-sec",text:"Veio da instituição em "+mfiData(t.data)+" ("+mfiOnde(t,d)+", "+(t.sentido==="entrada"?"entrada":"saída")+" de "+mfiR(mfiC(t.valor))+(t.situacao==="pendente"?", pendente":"")+"). Valor, data e conta não mudam aqui; categoria, natureza e observação sim."+(t.descricao_original&&t.descricao_original!==t.descricao?" Descrição original: "+t.descricao_original:"")}));
    else filhos.push(cp.descricao,h("div",{class:"mfi-par"},cp.valor,cp.data),h("div",{class:"mfi-par"},mfiCampo("Tipo",sen),cp.onde),h("div",{class:"mfi-par"},mfiCampo("Situação",sit),cp.parcela));
    filhos.push(h("div",{class:"mfi-par"},mfiCampo("Categoria",ca),mfiCampo("Natureza",na,"Transferência entre suas contas e pagamento de fatura não contam como receita nem despesa.")),h("div",{class:"mfi-regra"},rg,pad),
      h("div",{class:"mfi-par"},mfiCampo("Despesa fixa ou variável",td),h("div",{class:"stack mfi-checks"},mc,rc)),mfiCampo("Observação (opcional)",obs));
    return mfiFormCard(novo?"Novo lançamento":"Lançamento",filhos,bts)}

  function mfiFormPagamento(f,d){var fat=f.fat,c=f.cartao,P="mfi-pg-",val=mfiInp(P+"val","text",NUCLEO.mfDec(fat.aberto).replace(".",","),{modo:"decimal"}),dt=mfiInp(P+"data","date",hojeISO()),
      ct=mfiSel(P+"ct",d.contas.filter(function(x){return !x.arquivada_em}).map(function(x){return [x.id,x.nome]}),"","Não informar"),obs=mfiInp(P+"obs","text","",{max:"300"});
    var cp={valor:mfiCampo("Valor pago (R$)",val),data:mfiCampo("Data do pagamento",dt)},sv=rkBtn("pri","Registrar pagamento");
    sv.onclick=function(){var v=NUCLEO.mfCentBR(val.value),e={};if(v==null||v<=0)e.valor="Valor maior que zero.";if(!NUCLEO.mfIsoValida(dt.value))e.data="Data inválida.";if(!mfiErros(cp,e))return;
      var pf=fat.calculada?SB.from("mf_faturas").insert({cartao_id:c.id,origem:"manual",referencia:fat.referencia,fechamento:fat.fechamento,vencimento:fat.vencimento,valor_total:NUCLEO.mfDec(fat.valor)}).select("id").single().then(sbOk):Promise.resolve({id:fat.id});
      mfiGravar(pf.then(function(x){return SB.from("mf_pagamentos_fatura").insert({fatura_id:x.id,valor:NUCLEO.mfDec(v),data:dt.value,conta_id:ct.value||null,observacao:NUCLEO.mfLimpo(obs.value,300)}).then(sbOk)}),"Pagamento registrado: "+mfiR(v)+".",sv)};
    return mfiFormCard("Pagamento da fatura de "+mfiMesLongo(fat.vencimento.slice(0,7))+" · "+c.nome,[h("div",{class:"mfi-par"},cp.valor,cp.data),h("div",{class:"mfi-par"},mfiCampo("Pago com a conta (opcional)",ct),mfiCampo("Observação (opcional)",obs))],[sv,mfiCancelar()],
      "Se o mesmo pagamento também vier da instituição, ele não é somado duas vezes.")}
  function mfiFormFatura(f){var c=f.cartao,P="mfi-ft-",ve=mfiInp(P+"ve","date",""),fe=mfiInp(P+"fe","date",""),val=mfiInp(P+"val","text","",{modo:"decimal",ph:"0,00"}),mi=mfiInp(P+"mi","text","",{modo:"decimal",ph:"0,00"});
    var cp={vencimento:mfiCampo("Vencimento",ve),fechamento:mfiCampo("Fechamento (opcional)",fe),valor:mfiCampo("Valor total (R$)",val),minimo:mfiCampo("Pagamento mínimo (opcional)",mi)},sv=rkBtn("pri","Lançar fatura");
    sv.onclick=function(){var v=NUCLEO.mfCentBR(val.value),m=mi.value.trim()?NUCLEO.mfCentBR(mi.value):null,e={};if(!NUCLEO.mfIsoValida(ve.value))e.vencimento="Data inválida.";if(fe.value&&(!NUCLEO.mfIsoValida(fe.value)||fe.value>ve.value))e.fechamento="O fechamento vem antes do vencimento.";
      if(v==null||v<0)e.valor="Valor inválido.";if(mi.value.trim()&&(m==null||m<0))e.minimo="Valor inválido.";if(!mfiErros(cp,e))return;
      mfiGravar(SB.from("mf_faturas").insert({cartao_id:c.id,origem:"manual",referencia:ve.value.slice(0,7)+"-01",vencimento:ve.value,fechamento:fe.value||null,valor_total:NUCLEO.mfDec(v),valor_minimo:m==null?null:NUCLEO.mfDec(m)}).then(sbOk),"Fatura lançada.",sv)};
    return mfiFormCard("Nova fatura · "+c.nome,[h("div",{class:"mfi-par"},cp.vencimento,cp.fechamento),h("div",{class:"mfi-par"},cp.valor,cp.minimo)],[sv,mfiCancelar()],"Uma fatura por mês de vencimento.")}
  function mfiFormOrcamento(f,d){var o=f.o||{},P="mfi-or-",ym=hojeISO().slice(0,7),cat=mfiSel(P+"cat",NUCLEO.MF_CATEGORIAS.filter(function(c){return c[2]==="d"}).map(function(c){return [c[0],c[1]]}),o.categoria||"mercado"),
      lim=mfiInp(P+"lim","text",mfiValorBR(o.limite),{modo:"decimal",ph:"0,00"}),so=mfiCheck(P+"so","Só para "+mfiMesLongo(ym),!!o.mes);
    var cp={limite:mfiCampo("Limite por mês (R$)",lim)},sv=rkBtn("pri","Salvar orçamento"),bts=[sv,mfiCancelar()];
    sv.onclick=function(){var v=NUCLEO.mfCentBR(lim.value);if(!mfiErros(cp,v==null||v<=0?{limite:"Valor maior que zero."}:{}))return;var mes=so.querySelector("input").checked?ym+"-01":null;
      var ex=o.id?o:d.orcamentos.filter(function(x){return x.categoria===cat.value&&(x.mes||null)===mes})[0],reg={categoria:cat.value,mes:mes,limite:NUCLEO.mfDec(v)};
      mfiGravar(ex?SB.from("mf_orcamentos").update(reg).eq("id",ex.id).then(sbOk):SB.from("mf_orcamentos").insert(reg).then(sbOk),"Orçamento salvo.",sv)};
    if(o.id){var ap=rkBtn("perigo","Apagar");ap.onclick=function(){mfiGravar(SB.from("mf_orcamentos").delete().eq("id",o.id).then(sbOk),"Orçamento apagado.",ap)};bts.push(ap)}
    return mfiFormCard(o.id?"Editar orçamento":"Novo orçamento",[h("div",{class:"mfi-par"},mfiCampo("Categoria",cat),cp.limite),so],bts)}
  function mfiFormMeta(f,d){var m=f.m||{},P="mfi-mt-",nome=mfiInp(P+"nome","text",m.nome,{max:"80",ph:"Ex.: Reserva de emergência"}),alvo=mfiInp(P+"alvo","text",mfiValorBR(m.valor_alvo),{modo:"decimal",ph:"0,00"}),
      atual=mfiInp(P+"atual","text",mfiValorBR(m.valor_atual),{modo:"decimal",ph:"0,00"}),prazo=mfiInp(P+"prazo","date",m.prazo),ct=mfiSel(P+"ct",d.contas.filter(function(x){return !x.arquivada_em}).map(function(x){return [x.id,x.nome]}),m.conta_id,"Nenhuma (informo o valor)");
    var cp={nome:mfiCampo("Nome",nome),alvo:mfiCampo("Quanto quero juntar (R$)",alvo),atual:mfiCampo("Quanto já tenho (R$)",atual,"Ignorado se a meta estiver ligada a uma conta."),prazo:mfiCampo("Prazo (opcional)",prazo)},sv=rkBtn("pri","Salvar meta"),bts=[sv,mfiCancelar()];
    sv.onclick=function(){var a=NUCLEO.mfCentBR(alvo.value),b=atual.value.trim()?NUCLEO.mfCentBR(atual.value):0,e={};if(!NUCLEO.mfLimpo(nome.value,80))e.nome="Dê um nome à meta.";if(a==null||a<=0)e.alvo="Valor maior que zero.";
      if(b==null||b<0)e.atual="Valor inválido.";if(prazo.value&&!NUCLEO.mfIsoValida(prazo.value))e.prazo="Data inválida.";if(!mfiErros(cp,e))return;
      var reg={nome:NUCLEO.mfLimpo(nome.value,80),valor_alvo:NUCLEO.mfDec(a),valor_atual:NUCLEO.mfDec(b),prazo:prazo.value||null,conta_id:ct.value||null};
      mfiGravar(m.id?SB.from("mf_metas").update(reg).eq("id",m.id).then(sbOk):SB.from("mf_metas").insert(reg).then(sbOk),"Meta salva.",sv)};
    if(m.id){var cc=rkBtn("sec",m.concluida_em?"Reabrir":"Concluir");cc.onclick=function(){mfiGravar(SB.from("mf_metas").update({concluida_em:m.concluida_em?null:mfiAgora()}).eq("id",m.id).then(sbOk),m.concluida_em?"Meta reaberta.":"Meta concluída.",cc)};bts.push(cc);
      var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar a meta "+m.nome+"?"))return;mfiGravar(SB.from("mf_metas").delete().eq("id",m.id).then(sbOk),"Meta apagada.",ap)};bts.push(ap)}
    return mfiFormCard(m.id?"Editar meta":"Nova meta",[cp.nome,h("div",{class:"mfi-par"},cp.alvo,cp.atual),h("div",{class:"mfi-par"},cp.prazo,mfiCampo("Acompanhar pelo saldo da conta",ct))],bts)}
  function mfiFormCompromisso(f,d){var c=f.c||{},P="mfi-cp-",tipo=mfiSel(P+"tipo",[["pagar","A pagar"],["receber","A receber"]],c.tipo||"pagar"),desc=mfiInp(P+"desc","text",c.descricao,{max:"120",ph:"Ex.: Aluguel, escola, salário"}),
      val=mfiInp(P+"val","text",mfiValorBR(c.valor),{modo:"decimal",ph:"0,00"}),ve=mfiInp(P+"ve","date",c.vencimento||hojeISO()),rec=mfiSel(P+"rec",[["unica","Uma vez"],["semanal","Toda semana"],["mensal","Todo mês"],["anual","Todo ano"]],c.recorrencia||"mensal"),
      fim=mfiInp(P+"fim","date",c.termina_em),cat=mfiSel(P+"cat",NUCLEO.MF_CATEGORIAS.map(function(x){return [x[0],x[1]]}),c.categoria||"outros"),es=mfiCheck(P+"est","Valor estimado (varia)",c.estimado),as=mfiCheck(P+"ass","É assinatura",c.assinatura),obs=mfiInp(P+"obs","text",c.observacao,{max:"300"});
    var cp={descricao:mfiCampo("Descrição",desc),valor:mfiCampo("Valor (R$)",val),vencimento:mfiCampo(c.id?"Primeiro vencimento":"Vencimento",ve),termina_em:mfiCampo("Termina em (opcional)",fim)},sv=rkBtn("pri","Salvar compromisso"),bts=[sv,mfiCancelar()];
    sv.onclick=function(){var v=NUCLEO.mfValidarCompromisso({tipo:tipo.value,descricao:desc.value,valor:val.value,vencimento:ve.value,recorrencia:rec.value,termina_em:fim.value,categoria:cat.value,assinatura:as.querySelector("input").checked,
        estimado:es.querySelector("input").checked,observacao:obs.value},d.cartoes.length>0);if(!mfiErros(cp,v.erros))return;
      mfiGravar(c.id?SB.from("mf_compromissos").update(v.reg).eq("id",c.id).then(sbOk):SB.from("mf_compromissos").insert(v.reg).then(sbOk),"Compromisso salvo: "+v.reg.descricao+".",sv)};
    if(c.id){var pa=rkBtn("sec",c.ativo===false?"Reativar":"Pausar");pa.onclick=function(){mfiGravar(SB.from("mf_compromissos").update({ativo:c.ativo===false}).eq("id",c.id).then(sbOk),c.ativo===false?"Compromisso reativado.":"Compromisso pausado.",pa)};bts.push(pa);
      var ap=rkBtn("perigo","Apagar");ap.onclick=function(){if(!confirm("Apagar o compromisso "+c.descricao+" e as baixas dele?"))return;mfiGravar(SB.from("mf_compromissos").delete().eq("id",c.id).then(sbOk),"Compromisso apagado.",ap)};bts.push(ap)}
    return mfiFormCard(c.id?"Editar compromisso":"Novo compromisso",[h("div",{class:"mfi-par"},mfiCampo("Tipo",tipo),cp.descricao),h("div",{class:"mfi-par"},cp.valor,cp.vencimento),h("div",{class:"mfi-par"},mfiCampo("Repete",rec),cp.termina_em),
      h("div",{class:"mfi-par"},mfiCampo("Categoria",cat),h("div",{class:"stack mfi-checks"},es,as)),mfiCampo("Observação (opcional)",obs)],bts,"Faturas de cartão não precisam ser cadastradas: entram sozinhas.")}

  /* conectar uma instituição pelo Meu Pluggy: o dono autoriza no app do banco (Open Finance) e cola aqui só o identificador do item. Nenhuma senha passa pelo RAC. */
  function mfiFormConectar(f,d){var P="mfi-cn-",item=mfiInp(P+"item","text","",{max:"64",ph:"00000000-0000-0000-0000-000000000000"}),
      inst=mfiSel(P+"inst",NUCLEO.MF_INSTITUICOES.filter(function(i){return i.chave!=="brasilcard"}).map(function(i){return [i.nome,i.nome]}).concat([["Outra","Outra instituição"]]),"","Escolha");
    var cp={item:mfiCampo("Identificador do item (Pluggy)",item,"Formato 8-4-4-4-12, copiado do painel da Pluggy."),inst:mfiCampo("Instituição",inst)},sv=rkBtn("pri","Conectar e sincronizar");
    sv.onclick=function(){var v=item.value.trim().toLowerCase(),e={};if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v))e.item="Identificador inválido.";if(!inst.value)e.inst="Escolha a instituição.";if(!mfiErros(cp,e))return;
      sv.disabled=true;sv.setAttribute("aria-busy","true");sv.textContent="Conectando…";
      mfiChamar("registrar",{externo_id:v,instituicao:inst.value}).then(function(r){var s=r.sincronizacao||{};MFI.form=null;MFI.msg={tipo:s.situacao==="ok"?"ok":"aviso",titulo:"Instituição conectada",
        texto:s.situacao?(s.contas||0)+" conta(s), "+(s.cartoes||0)+" cartão(ões) e "+(s.transacoes_novas||0)+" lançamento(s) trazidos.":"Conexão registrada."};mfiRecarregar()},
        function(e){mfiLog(e);sv.disabled=false;sv.removeAttribute("aria-busy");sv.textContent="Conectar e sincronizar";MFI.msg={tipo:"aviso",titulo:"Não conectou",texto:NUCLEO.MF_ERROS[e.erro]||"Falhou."};mfiDesenhar()})};
    return mfiFormCard("Conectar instituição",[h("ol",{class:"mfi-passos rac-t-texto"},h("li",{text:"Entre no Meu Pluggy (meu.pluggy.ai), escolha a instituição e autorize o compartilhamento pelo Open Finance no app do banco. A senha fica no banco, nunca no RAC."}),
      h("li",{text:"No painel da Pluggy (dashboard.pluggy.ai), conecte o conector “MeuPluggy” com a mesma conta e copie o identificador do item criado."}),h("li",{text:"Cole o identificador aqui e escolha a instituição. A autorização vale 12 meses; o RAC avisa antes de vencer."})),
      h("div",{class:"mfi-par"},cp.item,cp.inst)],[sv,mfiCancelar()],"Brasilcard não tem dados no Open Finance: use conta ou cartão manual com importação de arquivo.")}
  function mfiFormRenovar(f){var c=f.cx,P="mfi-rn-",item=mfiInp(P+"item","text","",{max:"64",ph:"00000000-0000-0000-0000-000000000000"}),cp={item:mfiCampo("Novo identificador do item",item,"Depois de renovar a autorização no Meu Pluggy, copie o identificador do item novo.")},sv=rkBtn("pri","Renovar");
    sv.onclick=function(){var v=item.value.trim().toLowerCase();if(!mfiErros(cp,/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)?{}:{item:"Identificador inválido."}))return;sv.disabled=true;sv.textContent="Renovando…";
      mfiChamar("renovar",{conexao_id:c.id,externo_id:v}).then(function(){MFI.form=null;MFI.msg={tipo:"ok",titulo:"Autorização renovada",texto:c.instituicao+": os dados seguem nas mesmas contas, sem duplicar."};mfiRecarregar()},
        function(e){mfiLog(e);sv.disabled=false;sv.textContent="Renovar";MFI.msg={tipo:"aviso",titulo:"Não renovou",texto:NUCLEO.MF_ERROS[e.erro]||"Falhou."};mfiDesenhar()})};
    return mfiFormCard("Renovar autorização · "+c.instituicao,[cp.item],[sv,mfiCancelar()])}
  function mfiFormDesconectar(f){var c=f.cx,des=c.estado==="desconectada",P="mfi-dc-",ap=mfiCheck(P+"ap","Apagar também as contas, cartões e lançamentos trazidos desta instituição",des),sv=rkBtn("perigo",des?"Apagar dados":"Desconectar");
    sv.onclick=function(){var apagar=ap.querySelector("input").checked;if(apagar&&!confirm("Apagar tudo o que veio de "+c.instituicao+"? Não dá para desfazer."))return;sv.disabled=true;
      mfiChamar("desconectar",{conexao_id:c.id,apagar_dados:apagar}).then(function(){MFI.form=null;MFI.msg={tipo:"ok",titulo:apagar?"Conexão e dados apagados":"Desconectada",texto:apagar?"":"A autorização foi revogada; os dados já trazidos ficam."};mfiRecarregar()},
        function(e){mfiLog(e);sv.disabled=false;MFI.msg={tipo:"aviso",titulo:"Não desconectou",texto:NUCLEO.MF_ERROS[e.erro]||"Falhou."};mfiDesenhar()})};
    return mfiFormCard((des?"Apagar dados · ":"Desconectar · ")+c.instituicao,[h("p",{class:"rac-t-sec",text:des?"A conexão já está desconectada.":"A autorização de Open Finance é revogada no provedor e nada novo chega."}),ap],[sv,mfiCancelar()])}

  /* importação de extrato ou fatura (OFX ou CSV) para conta ou cartão manual: prévia antes de gravar, sem duplicar o que já entrou */
  function mfiFormImportar(f,d){var P="mfi-im-",alvos=mfiOndes(d,false).filter(function(o){var x=o[0].charAt(0)==="c"?mfiAchar(d.contas,o[0].slice(2)):mfiAchar(d.cartoes,o[0].slice(2));return x&&x.origem==="manual"});
    if(!alvos.length){var a=rkBtn("pri",f.cartao?"+ Cadastrar cartão":"+ Cadastrar conta");a.onclick=function(){mfiAbrir(f.cartao?{tipo:"cartao",c:{}}:{tipo:"conta",c:{}})};
      return mfiFormCard("Importar arquivo",[h("p",{class:"rac-t-texto",text:"A importação vai para uma conta ou um cartão manual. Cadastre primeiro (ex.: Brasilcard)."})],[a,mfiCancelar()])}
    var alvo=mfiSel(P+"alvo",alvos,f.alvo||(f.cartao?(alvos.filter(function(o){return o[0].charAt(0)==="k"})[0]||alvos[0])[0]:alvos[0][0])),arq=h("input",{class:"rac-campo-entrada",id:P+"arq",type:"file",accept:".ofx,.csv,.txt,text/csv"}),
      sinal=mfiSel(P+"sinal",[["negativo_saida","Valores negativos são gastos"],["positivo_saida","Valores positivos são gastos (fatura)"]],f.cartao?"positivo_saida":"negativo_saida"),prev=h("div",{class:"stack","aria-live":"polite"}),sv=rkBtn("pri","Importar"),lido=null,sal=mfiCheck(P+"sal","",false);
    sv.disabled=true;sal.hidden=true;
    function previa(){prev.innerHTML="";sv.disabled=true;if(!lido)return;if(lido.erro||!lido.transacoes.length){prev.appendChild(rkEstado("aviso","Nada para importar: "+(lido.erro||"nenhum lançamento reconhecido no arquivo")+"."));return}
      var o=alvo.value,alv=o.charAt(0)==="k"?{cartao_id:o.slice(2)}:{conta_id:o.slice(2)},sn=lido.formato==="ofx"?"negativo_saida":sinal.value,regs=NUCLEO.mfParaImportar(lido.transacoes,alv,sn),ja={};
      d.transacoes.forEach(function(t){if(t.origem==="importada"&&(t.conta_id===alv.conta_id&&alv.conta_id||t.cartao_id===alv.cartao_id&&alv.cartao_id))ja[t.chave_natural]=1});
      var novos=regs.filter(function(r){return !ja[r.chave_natural]}),ent=0,sai=0,ds=regs.map(function(r){return r.data}).sort();novos.forEach(function(r){var c=mfiC(r.valor);if(r.sentido==="entrada")ent+=c;else sai+=c});
      prev.appendChild(rkAlerta("info",novos.length+" lançamento(s) novo(s) para importar",[lido.formato.toUpperCase()+" de "+mfiData(ds[0])+" a "+mfiData(ds[ds.length-1]),"entradas "+mfiR(ent),"saídas "+mfiR(sai),regs.length-novos.length?(regs.length-novos.length)+" já importado(s), ignorado(s)":null].filter(Boolean).join(" · ")+".",null));
      if(novos.length)prev.appendChild(rkRecolher("Ver os primeiros",null,rkLista(novos.slice(0,15).map(function(r){return {titulo:r.descricao,sub:mfiData(r.data)+" · "+NUCLEO.mfCatNome(r.categoria),meta:h("b",{class:"mfi-num",text:(r.sentido==="entrada"?"+":"−")+mfiR(mfiC(r.valor))})}}),true),false));
      sal.hidden=!(lido.saldo!=null&&o.charAt(0)==="c");if(!sal.hidden)sal.querySelector("span").textContent="Atualizar o saldo da conta para "+mfiR(lido.saldo)+" (do arquivo)";
      sv.textContent="Importar "+novos.length;sv.disabled=!novos.length;sv.onclick=function(){mfiImportar(novos,alv,lido,sal.querySelector("input").checked&&!sal.hidden,sv)}}
    arq.onchange=function(){var fl=arq.files&&arq.files[0];lido=null;prev.innerHTML="";if(!fl)return;if(fl.size>5*1024*1024){prev.appendChild(rkEstado("aviso","Arquivo grande demais (máximo 5 MB)."));return}
      function ler(cod,cb){var r=new FileReader();r.onload=function(){cb(String(r.result||""))};r.onerror=function(){prev.appendChild(rkEstado("erro","Não consegui ler o arquivo."))};r.readAsText(fl,cod)}
      ler("utf-8",function(t){function fim(tx){lido=/<OFX>|OFXHEADER/i.test(tx)?NUCLEO.mfLerOFX(tx):NUCLEO.mfLerCSV(tx);previa()}if(t.indexOf("�")>=0)ler("windows-1252",fim);else fim(t)})};
    alvo.onchange=previa;sinal.onchange=previa;
    return mfiFormCard("Importar extrato ou fatura",[h("div",{class:"mfi-par"},mfiCampo("Para",alvo),mfiCampo("Arquivo OFX ou CSV",arq,"Baixe no app ou site da instituição. Nada de senha: só o arquivo.")),mfiCampo("No CSV",sinal,"O OFX já traz o sinal certo."),prev,sal],[sv,mfiCancelar()],
      "A prévia mostra o que entra antes de gravar. Lançamentos já importados são ignorados.")}
  function mfiImportar(regs,alv,lido,saldo,botao){var lotes=[],p=Promise.resolve(),n=0;for(var i=0;i<regs.length;i+=500)lotes.push(regs.slice(i,i+500));
    lotes.forEach(function(l){p=p.then(function(){return SB.from("mf_transacoes").insert(l).then(sbOk).then(function(){n+=l.length},function(e){if(!(e&&e.code==="23505"))throw e;
      var q=Promise.resolve();l.forEach(function(r){q=q.then(function(){return SB.from("mf_transacoes").insert(r).then(sbOk).then(function(){n++},function(e2){if(!(e2&&e2.code==="23505"))throw e2})})});return q})})});
    if(saldo)p=p.then(function(){var s=NUCLEO.mfDec(lido.saldo);return SB.from("mf_contas").update({saldo:s,saldo_em:mfiAgora()}).eq("id",alv.conta_id).then(sbOk).then(function(){return SB.from("mf_saldos").upsert({conta_id:alv.conta_id,data:hojeISO(),saldo:s},{onConflict:"conta_id,data"}).then(sbOk)})});
    mfiGravar(p,"Importação concluída.",botao,function(){MFI.msg={tipo:"ok",titulo:"Importação concluída",texto:n+" lançamento(s) importado(s)."}})}
