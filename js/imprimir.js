/* Dia a Dia RAC — folha para imprimir ou salvar em PDF (Lote 7 da excelência, 22/12/2026). Usada pelo preparador de consulta e pelo livro do primeiro ano.
   No iPhone: Imprimir → abrir a prévia com dois dedos → Compartilhar → Salvar em Arquivos. Nada sai do aparelho: a folha é montada na própria página. */
  /* folha = elemento (.cvdoc) já montado; o botão Imprimir só libera quando todas as fotos carregaram (ou falharam: a que falhou sai da folha, com aviso) */
  function impAbrir(titulo,folha){
    var old=$("#impressao");if(old)old.remove();var y=window.scrollY,foco=document.activeElement;
    var imp=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Imprimir ou salvar em PDF"}),fechar=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Fechar"}),st=h("span",{class:"sub",role:"status",text:titulo});
    var w=h("div",{id:"impressao",class:"imp-folha",role:"dialog","aria-modal":"true","aria-label":titulo},h("div",{class:"impbar"},st,imp,fechar),folha);
    function sair(){w.remove();document.documentElement.classList.remove("imprimindo");window.removeEventListener("hashchange",sair);document.removeEventListener("keydown",tecla);window.scrollTo(0,y);try{foco.focus({preventScroll:true})}catch(e){}}
    function tecla(e){if(e.key==="Escape")sair()}
    fechar.onclick=sair;imp.onclick=function(){window.print()};window.addEventListener("hashchange",sair);document.addEventListener("keydown",tecla);
    document.body.appendChild(w);document.documentElement.classList.add("imprimindo");window.scrollTo(0,0);
    var fotos=[].slice.call(folha.querySelectorAll("img")),faltam=fotos.length,ruins=0;
    function pronta(){imp.disabled=false;st.textContent=titulo+(ruins?" · "+ruins+(ruins===1?" foto não carregou e ficou":" fotos não carregaram e ficaram")+" de fora":"");try{imp.focus({preventScroll:true})}catch(e){}}
    if(!faltam){pronta();return w}
    imp.disabled=true;st.textContent="Carregando "+faltam+(faltam===1?" foto…":" fotos…");
    fotos.forEach(function(i){var feito=false;function uma(ok){if(feito)return;feito=true;if(!ok){ruins++;(i.closest("figure")||i).remove()}if(!--faltam)pronta()}
      if(i.complete&&i.src){uma(i.naturalWidth>0);return}i.addEventListener("load",function(){uma(true)});i.addEventListener("error",function(){uma(false)});setTimeout(function(){uma(i.naturalWidth>0)},30000)});
    return w}
