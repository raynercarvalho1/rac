/* Dia a Dia RAC — widgets dos módulos para a Minha Casa (Lote 2 do novo RAC; docs/planejamento/14-arquitetura-do-workspace.md, "Minha Casa: catálogo de widgets").
   Os módulos Hoje, Saúde e Compras entram no MESMO catálogo do Workspace (js/widgets.js) como pedaços resumidos, cada um com finalidade, dados, configuração, estado vazio e
   um caminho para a tela original (que continua dona das funções completas). Regras:
   · só LÊ: pelo contrato de fontes (agenda, saúde) ou pelas mesmas tabelas que o módulo já lê (compras, lista), com a sessão de quem vê: o banco decide o que a pessoa pode ler (RLS);
   · nenhuma cópia de dado, nenhuma tabela nova, nenhuma escrita; abrir o original é só um link "#rota";
   · a configuração é da INSTÂNCIA (config do item no layout), nunca da posição: o mesmo tipo pode entrar várias vezes com ajustes diferentes;
   · Saúde é privada (compartilhavel:false, só do dono): o motor recusa em espaço compartilhado ANTES de ler e o banco só devolve as linhas do próprio dono (RLS de garmin_dia e garmin_ativ);
   · as contas são funções puras do núcleo (NUCLEO.wsPeriodo, wm*), testadas em tests/workspace_casa_nucleo.test.mjs.
   Depende de js/widgets.js, do kit, dos gráficos e das fontes Agenda e Saúde. */
  var WM={compras:{}};
  function wmReais(v){return NUCLEO.hojeReais(v)}
  function wmData(iso){return String(iso).slice(8,10)+"/"+String(iso).slice(5,7)}
  function wmMasc(){try{return !!NUCLEO.sauPrefs(PESSOAL.saudePrefs).ocultar}catch(e){return false}}
  function wmMaisLink(txt,href){return h("div",{class:"wm-mais"},rkLink("ter",txt,href))}
  function wmNum(v,d){var f=Math.pow(10,d||0);return (Math.round(v*f)/f).toLocaleString("pt-BR",{maximumFractionDigits:d||0})}
  var WM_PERIODOS=[{valor:"hoje",rotulo:"Hoje"},{valor:"7d",rotulo:"7 dias"},{valor:"30d",rotulo:"30 dias"},{valor:"mes",rotulo:"Este mês"},{valor:"12m",rotulo:"12 meses"}];
  /* ---------- HOJE ---------- */
  /* tarefas abertas da Lista da casa (tipo "tarefa", sem feito): a mesma tabela da tela Lista, só leitura */
  function wmTarefas(limite){return Promise.resolve().then(function(){return SB.from("lista").select("id,item,criado").eq("tipo","tarefa").eq("feito",false).order("criado",{ascending:true}).limit(limite||50)}).then(sbOk)}
  widgetRegistrar({tipo:"hoje.resumo",icone:"☀️",versao:1,titulo:"Resumo do dia",categoria:"Hoje",dominio:"hoje",compartilhavel:false,exige:{modulo:"agenda",dono:true},
    descricao:"Quantos compromissos você tem hoje, amanhã e na semana, mais as tarefas abertas e o que está marcado para hoje.",
    tamanhos:{min:[4,0],padrao:[12,0],max:[12,6]},acoes:[{rotulo:"Abrir o RAC Hoje",rota:"#rachoje"}],
    config:[{chave:"itens",rotulo:"Itens de hoje a mostrar",tipo:"numero",min:0,max:6,padrao:3},{chave:"tarefas",rotulo:"Contar as tarefas abertas",tipo:"booleano",padrao:true}],
    renderizar:function(ctx){var hoje=hojeISO();
      return precisa(["fonte-agenda"]).then(function(){return Promise.all([ctx.ler("agenda"),ctx.config.tarefas?wmTarefas(50).then(function(l){return l.length},function(){return null}):Promise.resolve(null)])}).then(function(r){
        var c=r[0],nt=r[1],d=NUCLEO.wmDiaResumo(c.v||[],hoje);
        var kpis=h("div",{class:"wm-kpis"},
          rkKpi({rotulo:"Hoje",valor:d.hoje.length,apoio:d.hoje.length===1?"compromisso":"compromissos",href:"#agenda",destaque:true}),
          rkKpi({rotulo:"Amanhã",valor:d.amanha,apoio:d.amanha===1?"item":"itens",href:"#agenda",sec:true}),
          rkKpi({rotulo:"Próximos 7 dias",valor:d.semana,apoio:d.semana===1?"item":"itens",href:"#agenda",sec:true}),
          nt==null?null:rkKpi({rotulo:"Tarefas abertas",valor:nt>=50?"50+":nt,apoio:nt===1?"tarefa":"tarefas",href:"#lista/tarefas",sec:true}));
        var corpo=h("div",{class:"rac-pilha"},kpis),n=ctx.config.itens;
        if(n>0&&d.hoje.length)corpo.appendChild(rkLista(d.hoje.slice(0,n).map(function(e){return {titulo:e.t,sub:e.sub||"",href:e.href}}),true));
        else if(!d.hoje.length&&!d.amanha&&!d.semana&&!nt)return {vazio:true,texto:"Nada marcado para os próximos dias e nenhuma tarefa aberta. Um dia livre."};
        else if(!d.hoje.length)corpo.appendChild(h("p",{class:"rac-t-sec",text:"Nada marcado para hoje."}));
        if(c.parcial)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Parte da Agenda não pôde ser lida agora; os números podem estar incompletos."}));
        return corpo})}});
  widgetRegistrar({tipo:"hoje.tarefas",icone:"✅",versao:1,titulo:"Tarefas da casa",categoria:"Hoje",dominio:"lista",compartilhavel:false,exige:{modulo:"lista",dono:true},
    descricao:"As tarefas abertas da Lista, da mais antiga para a mais nova. Marcar como feita continua na Lista.",
    tamanhos:{min:[3,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir as tarefas",rota:"#lista/tarefas"}],
    config:[{chave:"limite",rotulo:"No máximo quantas tarefas",tipo:"numero",min:1,max:15,padrao:5}],
    renderizar:function(ctx){return wmTarefas(ctx.config.limite).then(function(l){
      if(!l.length)return {vazio:true,texto:"Nenhuma tarefa aberta."};
      return h("div",{class:"rac-pilha"},rkLista(l.map(function(t){return {titulo:t.item,href:"#lista/tarefas"}}),true),wmMaisLink("Abrir a Lista","#lista/tarefas"))})}});
  /* ---------- SAÚDE (privada: só do dono, nunca em espaço compartilhado) ---------- */
  /* uma leitura só para os widgets de indicadores e de evolução: 70 dias (a base de comparação da prontidão) e os treinos das últimas 5 semanas; leituras iguais e simultâneas dividem a consulta (fonte-saude) */
  function wmSaude(ctx){var hoje=hojeISO();
    return precisa(["fonte-saude"]).then(function(){return ctx.ler("saude",{desdeDias:NUCLEO.somaDiasISO(hoje,-70),desdeAtiv:NUCLEO.somaDiasISO(hoje,-35),colsDia:"data,dados,atualizado"})})}
  function wmSemSaude(c){return c.vazio||!c.v||(!(c.v.dias||[]).length&&!(c.v.ativs||[]).length)}
  var WM_IND={sono:{rot:"Sono",un:"h",dec:1,melhor:"alta"},passos:{rot:"Passos por dia",un:"",dec:0,melhor:"alta"},vfc:{rot:"Variabilidade cardíaca",un:"ms",dec:0,melhor:"alta"},fc:{rot:"Batimentos em repouso",un:"bpm",dec:0,melhor:"baixa"},estresse:{rot:"Estresse médio",un:"pts",dec:0,melhor:"baixa"}};
  widgetRegistrar({tipo:"saude.indicadores",icone:"❤️",versao:1,titulo:"Saúde: indicadores da semana",categoria:"Saúde",dominio:"saude",compartilhavel:false,exige:{modulo:"saude",dono:true},
    descricao:"A média dos últimos 7 dias dos indicadores do relógio que você escolher, comparada à semana anterior. Só do seu espaço pessoal.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir a Saúde",rota:"#saude"}],
    config:[{chave:"indicadores",rotulo:"Indicadores",tipo:"selecao",multiplo:true,max:4,padrao:["sono","passos","vfc"],opcoes:Object.keys(WM_IND).map(function(k){return {valor:k,rotulo:WM_IND[k].rot}})},
      {chave:"treinos",rotulo:"Mostrar os treinos da semana",tipo:"booleano",padrao:true}],
    renderizar:function(ctx){var hoje=hojeISO();
      return wmSaude(ctx).then(function(c){if(wmSemSaude(c))return {vazio:true,texto:"Ainda não há dados do relógio. Sincronize pela Saúde."};
        var r=NUCLEO.sauResumoSemana(c.v.dias||[],c.v.ativs||[],hoje);if(r.semDados)return {vazio:true,texto:"Poucos dias com dados nesta semana ("+r.diasComDado+" de 7). Os números aparecem com pelo menos 4 dias."};
        var mask=wmMasc(),ks=(ctx.config.indicadores||[]).filter(function(k){return WM_IND[k]}),corpo=h("div",{class:"rac-pilha"}),g=h("div",{class:"wm-kpis"});
        ks.forEach(function(k){var m=WM_IND[k],a=r.atual[k],b=r.anterior[k];if(!a||a.m==null)return;
          var pct=b&&b.m?Math.round((a.m-b.m)/b.m*100):null,pior=pct==null||pct===0?null:(m.melhor==="alta"?"queda":"alta");
          g.appendChild(rkKpi({rotulo:m.rot,valor:mask?"•••":wmNum(a.m,m.dec)+(m.un?" "+m.un:""),delta:mask?null:rkDelta(pct,pior),apoio:"média de "+a.n+(a.n===1?" dia":" dias"),href:"#saude",sec:true}))});
        if(g.childNodes.length)corpo.appendChild(g);
        if(ctx.config.treinos)corpo.appendChild(h("p",{class:"rac-t-sec",text:mask?"Treinos nos 7 dias: valor oculto nos Ajustes da Saúde.":r.treinos.n+(r.treinos.n===1?" treino":" treinos")+" nos últimos 7 dias"+(r.treinos.n?" · "+r.treinos.min+" min":"")+" (caminhada não conta)."}));
        if(!g.childNodes.length&&!ctx.config.treinos)return {vazio:true,texto:"Escolha ao menos um indicador em Configurar."};
        if(c.v.atualizado)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Último dia com dados: "+dataBR(c.ultimo||hoje)+(c.parcial?" · leitura parcial":"")}));
        return corpo})}});
  /* Lote 9: metas de saúde e hábitos da semana (as mesmas do quadro da Saúde, NUCLEO.sauMetas); só leitura, só do dono */
  widgetRegistrar({tipo:"saude.metas",icone:"🎯",versao:1,titulo:"Saúde: metas da semana",categoria:"Saúde",dominio:"saude",compartilhavel:false,exige:{modulo:"saude",dono:true},
    descricao:"Sono, treinos, minutos de intensidade e passos contra as suas metas (definidas nos Ajustes da Saúde). Nenhuma meta de dinheiro.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir a Saúde",rota:"#saude"}],config:[],
    renderizar:function(ctx){var hoje=hojeISO();
      return wmSaude(ctx).then(function(c){if(wmSemSaude(c))return {vazio:true,texto:"Ainda não há dados do relógio. Sincronize pela Saúde."};
        var ms=NUCLEO.sauMetas(c.v.dias||[],c.v.ativs||[],hoje,PESSOAL.saudePrefs),mask=wmMasc();if(!ms.length)return {vazio:true,texto:"Poucos dados do relógio nesta semana."};
        return rkLista(ms.map(function(m){return {titulo:m.rotulo,sub:mask?"valor oculto nos Ajustes da Saúde":m.texto+" · "+m.apoio,href:"#saude",meta:rkSelo(m.ok?"ok":"neutro",mask?"•••":m.pct+"%"),marca:m.ok?"ok":"media"}}))})}});
  widgetRegistrar({tipo:"saude.atividades",icone:"🏃",versao:1,titulo:"Saúde: atividades recentes",categoria:"Saúde",dominio:"saude",compartilhavel:false,exige:{modulo:"saude",dono:true},
    descricao:"As atividades mais recentes do relógio, com tipo, data, distância e duração (as mesmas do RAC Hoje). Toque para ver o treino e o mapa.",
    tamanhos:{min:[3,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Saúde",rota:"#saude"}],
    config:[{chave:"limite",rotulo:"Quantos treinos",tipo:"numero",min:1,max:10,padrao:4}],
    renderizar:function(ctx){return precisa(["fonte-saude"]).then(function(){return ctx.ler("saude",{semDias:true,limiteAtiv:Math.min(30,ctx.config.limite*3+6)})}).then(function(c){
      var oc=NUCLEO.TREINO_OCULTOS,l=((c.v&&c.v.ativs)||[]).filter(function(a){return oc.indexOf(a.tipo)<0}).slice(0,ctx.config.limite).map(NUCLEO.hojeTreinoLinha).filter(Boolean);
      if(!l.length)return {vazio:true,texto:"Nenhum treino registrado ainda."};
      var mask=wmMasc();
      return h("div",{class:"rac-pilha"},rkLista(l.map(function(t){return {titulo:t.titulo,sub:mask?t.sub.split(" · ")[0]:t.sub,href:t.href}}),true),wmMaisLink("Abrir a Saúde","#saude"))})}});
  widgetRegistrar({tipo:"saude.evolucao",icone:"📈",versao:1,titulo:"Saúde: evolução",categoria:"Saúde",dominio:"saude",compartilhavel:false,exige:{modulo:"saude",dono:true},
    descricao:"Um indicador do relógio dia a dia, nos últimos 7, 14 ou 30 dias. Dias sem registro ficam em branco, sem estimativa.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Saúde",rota:"#saude"}],
    config:[{chave:"indicador",rotulo:"Indicador",tipo:"selecao",padrao:"passos",opcoes:Object.keys(WM_IND).map(function(k){return {valor:k,rotulo:WM_IND[k].rot}})},
      {chave:"dias",rotulo:"Janela",tipo:"selecao",padrao:"14",opcoes:[{valor:"7",rotulo:"7 dias"},{valor:"14",rotulo:"14 dias"},{valor:"30",rotulo:"30 dias"}]}],
    renderizar:function(ctx){var hoje=hojeISO(),n=+ctx.config.dias||14,k=WM_IND[ctx.config.indicador]?ctx.config.indicador:"passos",m=WM_IND[k];
      return wmSaude(ctx).then(function(c){if(wmSemSaude(c))return {vazio:true,texto:"Ainda não há dados do relógio. Sincronize pela Saúde."};
        var s=NUCLEO.wmSaudeSerie(c.v.dias||[],k,hoje,n),com=s.filter(function(x){return x.valor!=null});
        if(com.length<2)return {vazio:true,texto:"Poucos registros de "+m.rot.toLowerCase()+" nesta janela ("+com.length+")."};
        if(wmMasc())return {vazio:true,texto:"Valores ocultos nos Ajustes da Saúde."};
        var dec=m.dec,B=s.map(function(x){return {nome:wmData(x.data),cima:n>14?"":wmData(x.data),baixo:""}}),V=s.map(function(x){return x.valor==null?0:x.valor}),med=com.reduce(function(t,x){return t+x.valor},0)/com.length;
        return h("div",{class:"rac-pilha rac-grafico"},h("span",{class:"rac-t-rotulo",text:m.rot+" · média "+wmNum(med,dec)+(m.un?" "+m.un:"")}),
          rsColunas(B,V,function(v){return wmNum(v,dec)},function(i,v){return [B[i].nome,s[i].valor==null?"sem registro do relógio":wmNum(v,dec)+(m.un?" "+m.un:"")]}))})}});
  /* ---------- COMPRAS (as mesmas linhas da Central; o resumo vem das contas da Central, NUCLEO.mkc*) ---------- */
  /* lê as linhas da visão "compras" desde uma data, uma vez para todos os widgets abertos juntos (60 s); falha não fica guardada */
  function wmLinhas(desde){var k=desde||"0000-00-00",agora=Date.now(),achou=null;
    Object.keys(WM.compras).forEach(function(c){var e=WM.compras[c];if(agora-e.t<60e3&&c<=k&&(!achou||c<achou))achou=c});   /* uma leitura que já cobre este período serve (a mais antiga ganha) */
    if(achou){var base=WM.compras[achou].p;return achou===k?base:base.then(function(l){return l.filter(function(x){return String(x.data).slice(0,10)>=k})})}
    var p=dadosPaginar(function(f){var q=SB.from("compras").select("id,data,mercado,numero,categoria,produto,valor_total");if(desde)q=q.gte("data",desde);return q.order("data",{ascending:false}).order("id",{ascending:false}).range(f,f+999)});
    WM.compras[k]={t:agora,p:p};p.catch(function(){delete WM.compras[k]});return p}
  /* limpa a memória curta (o botão ↻ do app e a troca de página chamam) */
  function wmEsquecer(){WM.compras={}}
  var WM_CAT_OPC=[{valor:"",rotulo:"Todas as categorias"}].concat((NUCLEO.MK_CATEGORIAS||[]).map(function(c){return {valor:c,rotulo:c}}));
  widgetRegistrar({tipo:"compras.gastos",icone:"💰",versao:1,titulo:"Compras: gasto do período",categoria:"Compras",dominio:"compras",compartilhavel:true,exige:{modulo:"mercado"},
    descricao:"Quanto foi gasto no período nas compras de mercado, comparado ao período anterior, com o gráfico da evolução.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir a Central de Compras",rota:"#mercado"}],
    config:[{chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:"mes"},{chave:"categoria",rotulo:"Categoria",tipo:"selecao",padrao:"",opcoes:WM_CAT_OPC},{chave:"grafico",rotulo:"Mostrar o gráfico",tipo:"booleano",padrao:true}],
    renderizar:function(ctx){var hoje=hojeISO(),per=NUCLEO.wsPeriodo(ctx.config.periodo,hoje);
      return wmLinhas(per.antDe).then(function(l){var f=ctx.config.categoria?l.filter(function(x){return NUCLEO.mkCatOficial(x.categoria)===ctx.config.categoria}):l,g=NUCLEO.wmGasto(f,per);
        if(!g.atual.itens&&!g.anterior.itens)return {vazio:true,texto:"Nenhuma compra"+(ctx.config.categoria?" de "+ctx.config.categoria:"")+" no período ("+per.rotulo+") nem no anterior."};
        var corpo=h("div",{class:"rac-pilha"});
        corpo.appendChild(rkKpi({rotulo:"Gasto · "+per.rotulo+(ctx.config.categoria?" · "+ctx.config.categoria:""),valor:wmReais(g.atual.total),destaque:true,delta:rkDelta(g.pct,"alta"),
          apoio:g.atual.notas+(g.atual.notas===1?" nota":" notas")+" · antes ("+per.rotuloAnt+"): "+wmReais(g.anterior.total),href:"#mercado"}));
        if(ctx.config.grafico&&per.dias>1){var s=NUCLEO.wmGastoSerie(f,per);if(s.some(function(x){return x.total>0})){var B=s.map(function(x){return {nome:x.rotulo,cima:x.rotulo,baixo:""}}),V=s.map(function(x){return x.total});
          corpo.appendChild(h("div",{class:"rac-grafico"},rsColunas(B,V,function(v){return v>=1000?wmNum(v/1000,1)+"k":wmNum(v,0)},function(i,v){return [(per.dias>31?"Mês ":per.dias>7?"Semana de ":"Dia ")+s[i].rotulo,wmReais(v)]})))}}
        return corpo})}});
  widgetRegistrar({tipo:"compras.recentes",icone:"🧾",versao:1,titulo:"Compras: notas recentes",categoria:"Compras",dominio:"compras",compartilhavel:true,exige:{modulo:"mercado"},
    descricao:"As últimas notas lançadas (uma linha por nota), com loja, data e valor.",
    tamanhos:{min:[3,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Central de Compras",rota:"#mercado"}],
    config:[{chave:"limite",rotulo:"Quantas notas",tipo:"numero",min:1,max:10,padrao:5},{chave:"modo",rotulo:"Apresentação",tipo:"selecao",padrao:"resumido",opcoes:[{valor:"resumido",rotulo:"Resumida"},{valor:"detalhado",rotulo:"Detalhada (itens e número da nota)"}]}],
    renderizar:function(ctx){return wmLinhas(NUCLEO.somaDiasISO(hojeISO(),-120)).then(function(l){var n=NUCLEO.mkUltimasNotas(l,ctx.config.limite);
      if(!n.length)return {vazio:true,texto:"Nenhuma compra lançada nos últimos 120 dias."};
      var det=ctx.config.modo==="detalhado";
      return h("div",{class:"rac-pilha"},rkLista(n.map(function(x){return {titulo:x.loja||"Compra",sub:dataBR(x.data).slice(0,5)+(det?" · "+x.itens+(x.itens===1?" item":" itens"):""),meta:h("b",{class:"rac-t-cartao",text:wmReais(x.total)}),href:"#mercado"}}),true),wmMaisLink("Abrir a Central de Compras","#mercado"))})}});
  widgetRegistrar({tipo:"compras.categorias",icone:"🏷️",versao:1,titulo:"Compras: por categoria",categoria:"Compras",dominio:"compras",compartilhavel:true,exige:{modulo:"mercado"},
    descricao:"As categorias em que mais se gastou no período, com valor e participação. Cada barra abre a categoria (produtos, preços e comparação).",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,10]},acoes:[{rotulo:"Abrir a Central de Compras",rota:"#mercado"}],
    config:[{chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:"mes"},{chave:"limite",rotulo:"Quantas categorias",tipo:"numero",min:2,max:20,padrao:5}],
    renderizar:function(ctx){var per=NUCLEO.wsPeriodo(ctx.config.periodo,hojeISO());
      return wmLinhas(per.de).then(function(l){var c=NUCLEO.wmCategoriasTop(l,per,ctx.config.limite);
        if(!c.linhas.length||!c.total)return {vazio:true,texto:"Nenhuma compra no período ("+per.rotulo+")."};
        var corpo=h("div",{class:"rac-pilha rac-grafico"},h("span",{class:"rac-t-rotulo",text:per.rotulo+" · total "+wmReais(c.total)}),
          rsBarras(c.linhas.map(function(x){return {nome:x.categoria,v:x.total,txt:wmReais(x.total),dica:wmReais(x.total)+" · "+Math.round(x.pct*100)+"% do total",href:"#mercado/categoria/"+encodeURIComponent(x.categoria)}})));
        if(c.restantes)corpo.appendChild(wmMaisLink("Ver as outras "+c.restantes+(c.restantes===1?" categoria":" categorias")+" na Central","#mercado"));
        return corpo})}});
  widgetRegistrar({tipo:"compras.lojas",icone:"🏪",versao:1,titulo:"Compras: últimos estabelecimentos",categoria:"Compras",dominio:"compras",compartilhavel:true,exige:{modulo:"mercado"},
    descricao:"Os estabelecimentos onde você comprou por último (sem repetir), com a data e o valor da última nota.",
    tamanhos:{min:[3,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Central de Compras",rota:"#mercado"}],
    config:[{chave:"limite",rotulo:"Quantos estabelecimentos",tipo:"numero",min:1,max:8,padrao:4}],
    renderizar:function(ctx){return wmLinhas(NUCLEO.somaDiasISO(hojeISO(),-120)).then(function(l){var n=NUCLEO.wmLojasRecentes(l,ctx.config.limite);
      if(!n.length)return {vazio:true,texto:"Nenhuma compra lançada nos últimos 120 dias."};
      return rkLista(n.map(function(x){return {titulo:x.loja,sub:"última compra em "+dataBR(x.data).slice(0,5),meta:h("b",{class:"rac-t-cartao",text:wmReais(x.total)}),href:"#mercado"}}),true)})}});
  widgetRegistrar({tipo:"compras.lista",icone:"🛒",versao:1,titulo:"Compras: lista a comprar",categoria:"Compras",dominio:"lista",compartilhavel:true,exige:{modulo:"lista"},
    descricao:"Os itens que ainda faltam na Lista de compras da casa. Marcar como comprado continua na Lista.",
    tamanhos:{min:[3,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Lista de compras",rota:"#lista"}],
    config:[{chave:"limite",rotulo:"No máximo quantos itens",tipo:"numero",min:1,max:15,padrao:6}],
    renderizar:function(ctx){return Promise.resolve().then(function(){return SB.from("lista").select("id,item,qtd,criado").eq("tipo","compra").eq("feito",false).order("criado",{ascending:true}).order("ordem",{ascending:true}).limit(ctx.config.limite)}).then(sbOk).then(function(l){
      if(!l.length)return {vazio:true,texto:"A lista de compras está vazia."};
      return h("div",{class:"rac-pilha"},rkLista(l.map(function(x){return {titulo:x.item,meta:x.qtd?h("span",{class:"rac-t-sec",text:String(x.qtd)}):null,href:"#lista"}}),true),wmMaisLink("Abrir a Lista de compras","#lista"))})}});

  /* ---------- MAPA (Lote 6): percursos, estabelecimentos e lugares, pelo MESMO provedor e o MESMO desenho da página #mapa (js/mapa.js, js/prov-lugares.js); só leitura; só do dono e nunca em espaço compartilhado.
     Casa e trabalho chegam BORRADOS (lug_publicos) e o começo e o fim dos percursos perto deles são cortados. ---------- */
  widgetRegistrar({tipo:"mapa.percursos",icone:"🗺️",versao:1,titulo:"Mapa: percursos e lugares",categoria:"Mapa",dominio:"mapa",compartilhavel:false,exige:{modulo:"mapa",dono:true},
    descricao:"Os percursos dos treinos com GPS, os estabelecimentos das compras e os lugares salvos num mapa, no período escolhido. Só você vê; casa e trabalho aparecem só como área, e o começo e o fim dos percursos perto deles não são mostrados.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir o Mapa",rota:"#mapa"}],
    config:[{chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:"30d"},{chave:"percursos",rotulo:"Percursos dos treinos",tipo:"booleano",padrao:true},{chave:"estabelecimentos",rotulo:"Estabelecimentos das compras",tipo:"booleano",padrao:false},{chave:"lugares",rotulo:"Lugares salvos",tipo:"booleano",padrao:false}],
    renderizar:function(ctx){return precisa(["mapa"]).then(function(){return mapaWidgetCorpo(ctx)})}});

  /* ---------- TIMELINE (Lote 3): os acontecimentos recentes, pelos MESMOS provedores da página Timeline (js/prov.js); nenhuma consulta própria, nenhuma cópia ---------- */
  var WM_TL_CATS=NUCLEO.TL_CATEGORIAS.map(function(c){return {valor:c,rotulo:NUCLEO.TL_CAT_ROTULO[c]}});
  widgetRegistrar({tipo:"timeline.recente",icone:"🕒",versao:1,titulo:"Timeline: recentes",categoria:"Timeline",dominio:"timeline",compartilhavel:true,
    descricao:"Os acontecimentos mais recentes de todos os módulos (treinos, compras, registros, mensagens, compromissos), em ordem, com o caminho para o registro original. Em espaço compartilhado só aparecem fontes da casa.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir a Timeline",rota:"#timeline"}],
    config:[{chave:"limite",rotulo:"Quantos eventos",tipo:"numero",min:3,max:12,padrao:6},{chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:"7d"},
      {chave:"categorias",rotulo:"Só estas categorias (vazio = todas)",tipo:"selecao",multiplo:true,max:10,opcoes:WM_TL_CATS,padrao:[]},{chave:"resumo",rotulo:"Mostrar o resumo",tipo:"booleano",padrao:true},{chave:"data",rotulo:"Mostrar a data",tipo:"booleano",padrao:true}],
    renderizar:function(ctx){var hoje=hojeISO(),per=NUCLEO.wsPeriodo(ctx.config.periodo,hoje),de=per.valor==="mes"?per.de:per.de,tipo=ctx.espaco&&ctx.espaco.tipo;
      return provEspacosParaWidget().then(function(esp){return provJanela({de:de,ate:hoje,limite:ctx.config.limite*2,tipoEspaco:tipo,espacos:esp,filtros:{categorias:ctx.config.categorias},tempo:6000})}).then(function(r){
        var l=NUCLEO.tlDeduplicar(r.eventos).slice(0,ctx.config.limite);
        if(r.falhas.length&&!l.length)throw new Error("as fontes não responderam")
        if(!l.length)return {vazio:true,texto:r.falhas.length?"Nada chegou e parte das fontes não respondeu.":"Nada registrado "+(ctx.config.periodo==="hoje"?"hoje":ctx.config.periodo==="mes"?"neste mês":"nos "+per.rotulo)+"."};
        var corpo=h("div",{class:"rac-pilha wm-tl"},h("div",{class:"tl-lista"},l.map(function(e){return tlLinha(e,{resumo:ctx.config.resumo,data:ctx.config.data,compacto:true})})));
        if(r.falhas.length)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Sem resposta: "+r.falhas.map(function(x){return x.rotulo}).join(", ")+"."}));
        corpo.appendChild(wmMaisLink("Abrir a Timeline","#timeline"));return corpo})}});
  /* ---------- CAPTURA (Lote 4): a caixa de entrada. Só LÊ a tabela captura_itens (privada do autor pelo RLS) e a fila deste aparelho; nada de escrita, nada de cópia ---------- */
  widgetRegistrar({tipo:"captura.caixa",icone:"📥",versao:1,titulo:"Captura: caixa de entrada",categoria:"Captura",dominio:"captura",compartilhavel:false,exige:{dono:true},
    descricao:"Quantos itens capturados esperam uma decisão, os mais recentes e o que ainda não subiu deste aparelho. Decidir o destino continua na caixa.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir a caixa",rota:"#caixa"}],
    config:[{chave:"limite",rotulo:"Quantos itens mostrar",tipo:"numero",min:1,max:8,padrao:3}],
    renderizar:function(ctx){return Promise.resolve().then(function(){return SB.from("captura_itens").select("id,tipo,conteudo,anexos,criado_em",{count:"exact"}).eq("estado","pendente").order("criado_em",{ascending:false}).limit(ctx.config.limite)}).then(function(r){
      if(r.error)throw new Error(r.error.message);var fila=NUCLEO.cpFilaItens(filaLer()).length,n=r.count||0,l=r.data||[];
      if(!n&&!fila)return {vazio:true,texto:"Nada capturado por enquanto. Use o botão + para capturar um texto, link, foto ou arquivo."};
      var corpo=h("div",{class:"rac-pilha"},rkKpi({rotulo:"Pendentes",valor:n,apoio:n===1?"item espera uma decisão":"itens esperam uma decisão",href:"#caixa",destaque:true}));
      if(fila)corpo.appendChild(h("p",{class:"rac-t-legenda",text:"⏳ "+fila+(fila===1?" item ainda não subiu deste aparelho.":" itens ainda não subiram deste aparelho.")}));
      if(l.length)corpo.appendChild(rkLista(l.map(function(i){return {titulo:NUCLEO.cpTitulo(i.conteudo,i.anexos,60)||"(anexo)",sub:NUCLEO.CP_TIPO_ROTULO[i.tipo]||"",href:"#caixa"}}),true));
      corpo.appendChild(wmMaisLink("Abrir a caixa","#caixa"));return corpo})}});
  /* os espaços da pessoa (para o filtro e para dar id real ao "pessoal" e à "casa"); uma leitura por abertura */
  var WM_ESP=null;
  function provEspacosParaWidget(){if(WM_ESP)return WM_ESP;WM_ESP=Promise.resolve().then(function(){return SB.rpc("rac_iniciar_espacos")}).then(sbOk).then(function(l){return l||[]},function(){return []});setTimeout(function(){WM_ESP=null},60e3);return WM_ESP}
  /* ---------- MÓDULOS PELOS PROVEDORES (Lote 3 da auditoria de 20/12/2026: "construtor de telas") ----------
     Cada módulo vira um widget pelos MESMOS provedores da Timeline e da Busca (js/prov.js): nenhuma consulta própria, nenhuma cópia, nenhuma escrita.
     Finanças, Minhas Finanças e cartões ficam de fora por decisão do dono. E-mail e Newsletter são privados (compartilhavel:false). */
  function wmFeed(o){var ex={modulo:o.modulo};if(o.dono)ex.dono=true;
    var cfg=[{chave:"limite",rotulo:"Quantos itens",tipo:"numero",min:3,max:10,padrao:o.limite||5}];
    if(!o.proximos)cfg.push({chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:o.periodo||"30d"});
    cfg.push({chave:"resumo",rotulo:"Mostrar o resumo",tipo:"booleano",padrao:true});
    widgetRegistrar({tipo:o.tipo,icone:o.icone,versao:1,titulo:o.titulo,categoria:o.categoria,dominio:o.prov,compartilhavel:!!o.compartilhavel,exige:ex,descricao:o.descricao,
      tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir "+o.nome,rota:o.rota}],config:cfg,
      renderizar:function(ctx){var hoje=hojeISO(),lim=ctx.config.limite,tipo=ctx.espaco&&ctx.espaco.tipo,per=o.proximos?null:NUCLEO.wsPeriodo(ctx.config.periodo,hoje);
        return precisa(["prov-"+o.prov]).then(provEspacosParaWidget).then(function(esp){var op={limite:o.filtro?lim*4:lim*2,provedores:[o.prov],tipoEspaco:tipo,espacos:esp,tempo:6000};
          if(o.proximos){op.ate=NUCLEO.somaDiasISO(hoje,o.dias||30);return provProximos(op)}op.de=per.de;op.ate=hoje;return provJanela(op)}).then(function(r){
          var l=NUCLEO.tlDeduplicar(r.eventos).filter(o.filtro||function(){return true}).slice(0,lim);
          if(r.falhas.length&&!l.length)throw new Error(o.nome+" não respondeu");
          if(!l.length)return {vazio:true,texto:o.vazio+(o.proximos?"":" "+(ctx.config.periodo==="hoje"?"hoje":ctx.config.periodo==="mes"?"neste mês":"nos "+per.rotulo)+".")};
          var corpo=h("div",{class:"rac-pilha wm-tl"},h("div",{class:"tl-lista"},l.map(function(e){return tlLinha(e,{resumo:ctx.config.resumo,data:true,compacto:true})})));
          corpo.appendChild(wmMaisLink("Abrir "+o.nome,o.rota));return corpo})}})}
  function wmTipoDe(pref){return function(e){return String(e.tipo||"").indexOf(pref)===0}}
  wmFeed({tipo:"inbox.recentes",icone:"✉️",titulo:"E-mail: mensagens recentes",categoria:"Comunicação",prov:"inbox",modulo:"inbox",rota:"#inbox",nome:"o E-mail",dono:true,periodo:"7d",
    descricao:"As mensagens mais recentes da Inbox, com remetente e assunto. Ler, responder e organizar continua na Inbox. Privado: não entra em espaço compartilhado.",vazio:"Nenhuma mensagem"});
  wmFeed({tipo:"newsletter.edicoes",icone:"📰",titulo:"Newsletter: últimas edições",categoria:"Comunicação",prov:"newsletter",modulo:"newsletter",rota:"#newsletter",nome:"a Newsletter",dono:true,
    descricao:"As edições mais recentes da Newsletter, com o resumo. Ler a edição completa continua na Newsletter.",vazio:"Nenhuma edição"});
  wmFeed({tipo:"fiscal.notas",icone:"🧾",titulo:"Fiscal: notas recentes",categoria:"Compras",prov:"fiscal",modulo:"fiscal",rota:"#fiscal",nome:"a Central Fiscal",compartilhavel:true,
    descricao:"As notas fiscais que entraram na Central Fiscal, com estabelecimento e valor. Conferir e classificar continua na Central Fiscal.",vazio:"Nenhuma nota"});
  wmFeed({tipo:"compras.pedidos",icone:"📦",titulo:"Compras: pedidos online",categoria:"Compras",prov:"compras",modulo:"compras",rota:"#compras",nome:"os Pedidos",compartilhavel:true,
    descricao:"Os pedidos de compra online mais recentes (loja, item e situação). O acompanhamento completo continua em Compras.",vazio:"Nenhum pedido"});
  wmFeed({tipo:"memorias.recentes",icone:"📸",titulo:"Memórias: momentos recentes",categoria:"Família",prov:"memorias",modulo:"memorias",rota:"#memorias",nome:"as Memórias",compartilhavel:true,periodo:"12m",
    descricao:"Os momentos registrados nas Memórias da família, do mais novo para o mais antigo. Fotos e álbum completo continuam em Memórias.",vazio:"Nenhum momento"});
  wmFeed({tipo:"familia.registros",icone:"👨‍👩‍👧",titulo:"Família: registros recentes",categoria:"Família",prov:"registros",modulo:"olivia",rota:"#olivia",nome:"a Família",compartilhavel:true,periodo:"30d",filtro:wmTipoDe("familia."),
    descricao:"Os registros recentes da família (consultas, vacinas, peso, marcos), com quem e quando. Cada linha abre a página do integrante.",vazio:"Nenhum registro da família"});
  wmFeed({tipo:"veiculos.registros",icone:"🚗",titulo:"Veículos: manutenções e registros",categoria:"Casa",prov:"registros",modulo:"veiculos",rota:"#veiculos",nome:"os Veículos",compartilhavel:true,periodo:"12m",filtro:wmTipoDe("veiculos."),
    descricao:"Os registros mais recentes dos veículos (revisões, abastecimentos, documentos). Cada linha abre a página do veículo.",vazio:"Nenhum registro de veículo"});
  wmFeed({tipo:"lembretes.proximos",icone:"⏰",titulo:"Lembretes: próximos",categoria:"Dia",prov:"lembretes",modulo:"agenda",rota:"#agenda",nome:"a Agenda",dono:true,proximos:true,dias:30,
    descricao:"Os lembretes dos próximos 30 dias, em ordem. Criar e concluir continua na Agenda.",vazio:"Nenhum lembrete nos próximos 30 dias."});
  wmFeed({tipo:"biblioteca.recentes",icone:"📚",titulo:"Biblioteca: itens recentes",categoria:"Captura",prov:"biblioteca",modulo:"biblioteca",rota:"#biblioteca",nome:"a Biblioteca",dono:true,periodo:"30d",
    descricao:"O que entrou por último na Biblioteca (links, notas e arquivos guardados). Organizar continua na Biblioteca.",vazio:"Nada novo na Biblioteca"});
  /* ---------- WIDGETS PRÓPRIOS (Lote 3 da auditoria): lidos pelas mesmas tabelas e fontes que a tela do módulo já lê, sem escrita ---------- */
  /* Remédios: os da casa que venceram ou vencem em breve (as contas são do núcleo, as mesmas da tela Remédios) */
  widgetRegistrar({tipo:"remedios.validade",icone:"💊",versao:1,titulo:"Remédios: validade",categoria:"Saúde",dominio:"remedios",compartilhavel:false,exige:{modulo:"remedios"},
    descricao:"Quantos remédios há em casa, quantos venceram e quais vencem em breve. Cadastrar, abrir e descartar continua em Remédios.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir Remédios",rota:"#remedios"}],
    config:[{chave:"limite",rotulo:"Quantos remédios listar",tipo:"numero",min:1,max:10,padrao:4}],
    renderizar:function(ctx){var hoje=hojeISO();return Promise.resolve().then(function(){return SB.from("medicamentos").select("id,nome,quem,validade,situacao").order("validade")}).then(sbOk).then(function(itens){
      var c=NUCLEO.medContagem(itens,hoje),l=NUCLEO.medLista(itens,{vencendo:true},hoje).slice(0,ctx.config.limite);
      if(!c.total)return {vazio:true,texto:"Nenhum remédio cadastrado em casa."};
      var corpo=h("div",{class:"rac-pilha"},h("div",{class:"wm-kpis wm-kpis--3"},rkKpi({rotulo:"Em casa",valor:c.total,href:"#remedios"}),rkKpi({rotulo:"Vencidos",valor:c.vencidos,href:"#remedios",destaque:c.vencidos>0}),rkKpi({rotulo:"Vencem logo",valor:c.vencem,href:"#remedios"})));
      if(l.length)corpo.appendChild(rkLista(l.map(function(x){var q=NUCLEO.medRotulo(NUCLEO.MED_QUEM,x.m.quem);
        return {titulo:x.m.nome,sub:(x.val.estado==="vencido"?"venceu em ":"vence em ")+dataBR(String(x.m.validade).slice(0,10))+(q&&x.m.quem!=="casa"?" · "+q:""),href:"#remedios"}}),true));
      else corpo.appendChild(h("p",{class:"rac-t-legenda",text:"Nenhum remédio vencido ou vencendo."}));
      corpo.appendChild(wmMaisLink("Abrir Remédios","#remedios"));return corpo})}});
  /* Radar de preços: os alertas mais recentes (queda de preço, oferta) com o nome do item */
  widgetRegistrar({tipo:"radar.alertas",icone:"📡",versao:1,titulo:"Radar: alertas de preço",categoria:"Compras",dominio:"radar",compartilhavel:true,exige:{modulo:"radar"},
    descricao:"Os alertas mais recentes do Radar de preços: o item, o preço achado e quanto caiu. Acompanhar e ajustar os itens continua no Radar.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir o Radar",rota:"#radar"}],
    config:[{chave:"limite",rotulo:"Quantos alertas",tipo:"numero",min:1,max:10,padrao:4},{chave:"periodo",rotulo:"Período",tipo:"periodo",padrao:"30d"}],
    renderizar:function(ctx){var hoje=hojeISO(),per=NUCLEO.wsPeriodo(ctx.config.periodo,hoje);
      return Promise.resolve().then(function(){return SB.from("radar_alertas").select("id,item_id,tipo,motivo,pct,preco,criado_em").gte("criado_em",per.de).order("criado_em",{ascending:false}).limit(ctx.config.limite)}).then(sbOk).then(function(al){
        if(!al.length)return {vazio:true,texto:"Nenhum alerta de preço nos "+per.rotulo+"."};
        var ids=al.map(function(a){return a.item_id}).filter(Boolean);
        return (ids.length?Promise.resolve().then(function(){return SB.from("radar_itens").select("id,nome").in("id",ids)}).then(sbOk):Promise.resolve([])).then(function(its){var nome={};its.forEach(function(i){nome[i.id]=i.nome});
          return h("div",{class:"rac-pilha"},rkLista(al.map(function(a){var p=a.pct!=null&&isFinite(a.pct)?Math.round(Math.abs(a.pct))+"% abaixo":"";
            return {titulo:nome[a.item_id]||a.motivo||"Item do Radar",sub:[a.preco!=null?wmReais(a.preco):"",p,wmData(a.criado_em)].filter(Boolean).join(" · "),href:"#radar"}}),true),wmMaisLink("Abrir o Radar","#radar"))})})}});
  /* MBA: as próximas avaliações e aulas, pela fonte "mba" (a mesma que o RAC Hoje e a Agenda leem) */
  widgetRegistrar({tipo:"mba.proximos",icone:"🎓",versao:1,titulo:"MBA: próximas aulas e entregas",categoria:"Dia",dominio:"mba",compartilhavel:false,exige:{modulo:"mba",dono:true},
    descricao:"As próximas avaliações a entregar e as próximas aulas do MBA, com a data. O calendário completo continua no MBA.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,6]},acoes:[{rotulo:"Abrir o MBA",rota:"#mba"}],
    config:[{chave:"limite",rotulo:"Quantos itens",tipo:"numero",min:2,max:10,padrao:4}],
    renderizar:function(ctx){var hoje=hojeISO();return precisa(["fonte-mba"]).then(function(){return ctx.ler("mba")}).then(function(c){var d=(c&&c.v)||{aulas:[],avals:[]};
      var av=(d.avals||[]).filter(function(a){return !a.feita&&a.ate&&a.ate>=hoje}).sort(function(a,b){return a.ate<b.ate?-1:1}).map(function(a){return {titulo:a.t,sub:"entrega até "+dataBR(a.ate)+(a.disc?" · "+a.disc:""),href:"#mba",o:a.ate}}),
        au=(d.aulas||[]).filter(function(a){return a.data>=hoje}).sort(function(a,b){return (a.data+(a.hora||""))<(b.data+(b.hora||""))?-1:1}).map(function(a){return {titulo:a.t||"Aula",sub:"aula "+dataBR(a.data)+(a.hora?" às "+a.hora:""),href:"#mba",o:a.data}}),
        l=av.concat(au).sort(function(a,b){return a.o<b.o?-1:a.o>b.o?1:0}).slice(0,ctx.config.limite);
      if(!l.length)return {vazio:true,texto:"Nenhuma aula nem entrega pela frente."};
      return h("div",{class:"rac-pilha"},rkLista(l,true),wmMaisLink("Abrir o MBA","#mba"))})}});
  /* Esportes: o mesmo cartão de jogos do Início (wEsportes, js/app.js), sem o cabeçalho próprio, que o widget já tem */
  widgetRegistrar({tipo:"esportes.jogos",icone:"⚽",versao:1,titulo:"Esportes: meus times",categoria:"Dia",dominio:"esportes",compartilhavel:true,exige:{modulo:"esportes"},
    descricao:"Os jogos recentes e os próximos dos seus times e as últimas notícias, como no Início. A central completa continua em Esportes.",
    tamanhos:{min:[4,0],padrao:[6,0],max:[12,8]},acoes:[{rotulo:"Abrir Esportes",rota:"#esportes"}],config:[],
    renderizar:function(){return precisa(["esportes"]).then(function(){var p=wEsportes();p.classList.add("wm-legado");return p})}});
