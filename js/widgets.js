/* Dia a Dia RAC — catálogo de widgets do Workspace (Lote 1 do novo RAC; docs/planejamento/14-arquitetura-do-workspace.md, seção 4). Módulo leve, sem tela: o REGISTRO onde cada tipo de
   widget se inscreve (widgetRegistrar) e o contêiner do corpo de um widget com todos os estados tratados (carregando, vazio, erro, tempo esgotado). Acrescentar um widget é só registrar
   uma definição (js/widgets-base.js é o exemplo): o motor (nucleo.js, ws*) e a tela (js/workspace.js) não mudam. A definição é conferida por NUCLEO.wsDefValida antes de entrar.
   Um widget só DESENHA e LÊ pelo contrato de fontes (fonteLer) com a sessão de quem está vendo: o banco decide o que a pessoa pode ler. Ele nunca grava dado de negócio. */
  var WIDGETS={},WIDGETS_ERROS=[];
  function widgetRegistrar(def){
    var v=NUCLEO.wsDefValida(def);
    if(!v.ok){WIDGETS_ERROS.push({tipo:def&&def.tipo,erros:v.erros});try{console.warn("widget recusado: "+(def&&def.tipo)+" · "+v.erros.join("; "))}catch(e){}return false}
    WIDGETS[def.tipo]=def;return true}
  /* o catálogo, por categoria e nome */
  function widgetLista(){return Object.keys(WIDGETS).map(function(k){return WIDGETS[k]}).sort(function(a,b){return a.categoria.localeCompare(b.categoria)||a.titulo.localeCompare(b.titulo)})}
  /* o corpo de um widget: esqueleto enquanto lê; o que renderizar() devolve (elemento, {vazio:true,texto} ou uma promessa dos dois) vira o conteúdo; falha ou mais de 15 s vira
     um aviso com "Tentar de novo" dentro do próprio cartão (a falha de um widget nunca derruba a página nem os outros) */
  function widgetCorpo(def,item,ctx){
    var caixa=h("div",{class:"wk-corpo-in"},rkEstado("carregando","Carregando…")),fim=false,tmo=null;
    function mostrar(no){if(fim)return;fim=true;clearTimeout(tmo);caixa.innerHTML="";caixa.appendChild(no)}
    function erro(e){logErro("widget "+def.tipo,e);var b=rkBtn("sec","Tentar de novo");b.onclick=function(){if(caixa.parentNode)caixa.parentNode.replaceChild(widgetCorpo(def,item,ctx),caixa)};
      mostrar(rkEstado("erro","Não consegui carregar este componente"+(e&&e.message?" ("+String(e.message).slice(0,80)+")":"")+".",b))}
    function resolver(r){if(r&&r.vazio)return mostrar(rkEstado("vazio",r.texto||"Nada por aqui."));if(r&&r.nodeType)return mostrar(r);mostrar(rkEstado("vazio","Nada por aqui."))}
    tmo=setTimeout(function(){if(!fim)erro(new Error("demorou demais"))},15000);
    try{Promise.resolve(def.renderizar(ctx)).then(resolver,erro)}catch(e){erro(e)}
    return caixa}
  /* o formulário da configuração de um widget (usado pela Minha Casa e pelo Personalizar do RAC Hoje): põe os campos em corpo; ler() devolve a configuração escolhida */
  function widgetForm(def,config,corpo){var campos={},it={config:config};
    def.config.forEach(function(c){var v=it.config[c.chave],el,rot=h("label",null,c.rotulo);
      if(c.tipo==="periodo"){el=h("select");[["hoje","Hoje"],["7d","7 dias"],["30d","30 dias"],["mes","Este mês"],["12m","12 meses"]].forEach(function(o){el.appendChild(h("option",{value:o[0],text:o[1],selected:o[0]===v?"":null}))})}
      else if(c.tipo==="selecao"&&c.multiplo){el=h("div",{class:"wk-checks",role:"group","aria-label":c.rotulo});(c.opcoes||[]).forEach(function(o){var val=o.valor!==undefined?o.valor:o,ck=h("input",{type:"checkbox",value:val,checked:(v||[]).indexOf(val)>=0?"":null});el.appendChild(h("label",{class:"wk-check"},ck,o.rotulo||val))})}
      else if(c.tipo==="selecao"){el=h("select");(c.opcoes||[]).forEach(function(o){var val=o.valor!==undefined?o.valor:o;el.appendChild(h("option",{value:val,text:o.rotulo||val,selected:val===v?"":null}))})}
      else if(c.tipo==="numero"){el=h("input",{type:"number",min:c.min,max:c.max,value:v})}
      else if(c.tipo==="booleano"){el=h("input",{type:"checkbox",checked:v?"":null})}
      else if(c.longo){el=h("textarea",{rows:"4",maxlength:String(c.max||500)});el.value=v||""}
      else{el=h("input",{type:"text",maxlength:String(c.max||120),value:v||""})}
      campos[c.chave]={el:el,c:c};rot.appendChild(el);corpo.appendChild(rot);if(c.ajuda)corpo.appendChild(h("p",{class:"sub",text:c.ajuda}))});
    return {ler:function(){var cfg=NUCLEO.wsClonar(config);
      Object.keys(campos).forEach(function(k){var c=campos[k].c,el=campos[k].el;
        if(c.tipo==="numero")cfg[k]=el.value===""?undefined:Number(el.value);else if(c.tipo==="booleano")cfg[k]=el.checked;
        else if(c.tipo==="selecao"&&c.multiplo)cfg[k]=[].slice.call(el.querySelectorAll("input:checked")).map(function(i){return i.value});
        else if(c.tipo==="selecao"){var o=(c.opcoes||[]).filter(function(o){return String(o.valor!==undefined?o.valor:o)===el.value})[0];cfg[k]=o?(o.valor!==undefined?o.valor:o):el.value}
        else cfg[k]=el.value});
      return cfg}}}
