/* Dia a Dia RAC — Garantias encontradas nas notas (Lote 7 da auditoria, 20/12/2026). Cartão no topo de Documentos, para o dono e para a casa
   (a Central Fiscal é dos dois). Lê os itens das notas da Central Fiscal (notas_fiscais e notas_fiscais_itens) e mostra os produtos duráveis
   (eletrônicos e eletrodomésticos, NUCLEO.garCandidatos) que ainda não têm garantia guardada. "Guardar garantia" grava, com o toque, um registro de
   Documentos do tipo garantia (data da nota, loja e "garantia até" um ano depois, que entra na Agenda), com Desfazer. "Não precisa" fica só no aparelho
   (a casa não grava a preferência do dono). Nada de IA. */
  var GAR={vez:0};
  function garIgnorados(){try{return JSON.parse(localStorage.getItem("rac-garantias-ignorar")||"[]")}catch(e){return []}}
  function garIgnorar(id,sai){var l=garIgnorados().filter(function(x){return x!==id});if(sai)l.push(id);try{localStorage.setItem("rac-garantias-ignorar",JSON.stringify(l.slice(-300)))}catch(e){}}
  function garCartao(alvo,regs,depois){if(!alvo)return;var vez=++GAR.vez;alvo.innerHTML="";
    var desde=NUCLEO.somaDiasISO(hojeISO(),-400);
    Promise.resolve().then(function(){return SB.from("notas_fiscais").select("id,data_emissao,emitente_nome").gte("data_emissao",desde).limit(500).then(sbOk)}).then(function(ns){
      if(!ns.length)return [];var por={};ns.forEach(function(n){por[n.id]=n});
      return SB.from("notas_fiscais_itens").select("id,nota_id,descricao,unitario").in("nota_id",ns.map(function(n){return n.id})).limit(5000).then(sbOk).then(function(its){
        return its.map(function(i){var n=por[i.nota_id]||{};return {id:i.id,nota_id:i.nota_id,descricao:i.descricao,unitario:i.unitario,data:n.data_emissao,loja:n.emitente_nome}})})})
      .then(function(itens){if(vez!==GAR.vez)return;var c=NUCLEO.garCandidatos(itens,regs,hojeISO(),garIgnorados()).slice(0,8);if(!c.length)return;
        var ul=h("ul",{class:"asg-lista"});c.forEach(function(x){ul.appendChild(garLinha(x,depois))});
        alvo.appendChild(rkCard("Garantias nas suas notas",ul,{sub:"Produtos das notas da Central Fiscal que costumam ter garantia. Guarde aqui e o fim da garantia entra na Agenda.",origem:"Fonte: Central Fiscal (itens das notas do último ano)"}))},
        function(e){logErro("garantias",e)})}   /* sem notas ou com erro, o cartão simplesmente não aparece: Documentos segue igual */
  function garLinha(x,depois){var st=h("div",{class:"asg-st",role:"status"}),gua=rkBtn("pri","Guardar garantia"),nao=rkBtn("ter","Não precisa");
    var sub=[x.loja,"nota de "+dataBR(x.data),x.vencida?"garantia de 1 ano já passou":"garantia provável até "+dataBR(x.garantiaAte)].filter(Boolean).join(" · ");
    var li=h("li",{class:"asg-item"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:x.titulo}),h("span",{class:"rac-t-sec",text:sub})),h("div",{class:"asg-acoes"},gua,nao),st);
    nao.onclick=function(){garIgnorar(x.id,true);li.hidden=true};
    gua.onclick=function(){gua.disabled=true;gua.setAttribute("aria-busy","true");var id=novoId();
      bancoOuFila({t:"registros",acao:"insert",dados:{id:id,quem:"docs",tipo:"garantia",data:x.data,titulo:x.titulo,valor:x.loja?x.loja.slice(0,80):null,
        detalhes:"Garantia de 1 ano contada da nota (ajuste se o fabricante der outro prazo).",dados:{garantiaAte:x.garantiaAte,notaItem:x.id,notaId:x.notaId}}}).then(function(r){
        gua.removeAttribute("aria-busy");gua.hidden=true;nao.hidden=true;st.innerHTML="";
        st.appendChild(h("span",{class:"rac-t-sec",text:r&&r.enfileirado?"Sem internet: guardado neste aparelho, sobe sozinho. ":"✓ Garantia guardada até "+dataBR(x.garantiaAte)+". "}));
        var des=rkBtn("ter","Desfazer");des.onclick=function(){des.disabled=true;bancoOuFila({t:"registros",acao:"delete",id:id}).then(function(){st.textContent="Desfeito: a garantia saiu dos Documentos.";gua.hidden=false;gua.disabled=false;nao.hidden=false;if(depois)depois()},
          function(e){des.disabled=false;logErro("garantias",e)})};st.appendChild(des);
        var ver=h("a",{class:"rac-btn rac-btn--ter",href:"#documentos",text:"Ver nos Documentos"});ver.onclick=function(){if(depois)depois()};st.appendChild(ver)},
        function(e){gua.disabled=false;gua.removeAttribute("aria-busy");logErro("garantias",e);st.textContent="⚠ Não consegui guardar agora. Tente de novo."})};
    return li}
