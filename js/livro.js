/* Dia a Dia RAC — Livro do primeiro ano da Olivia (Lote 7 da excelência, 22/12/2026; docs/mapa.md). Uma folha para imprimir ou salvar em PDF, montada do que já está em Mês a mês:
   medidas, sono, momentos, vacinas, fotos e as cartas da cápsula (só se a pessoa marcar). Sem os dados da caderneta, exames nem documentos. Nada é gravado. */
  function livroPainel(alvo,quem,regs,urls){var nasc=(regs.filter(function(r){return r.tipo==="nascimento"})[0]||{}).data;if(!nasc)return;
    var cx=h("input",{type:"checkbox",id:"livro-cartas"}),b=rkBtn("pri","Abrir o livro"),st=h("p",{class:"rac-t-legenda",role:"status"});
    b.onclick=function(){b.disabled=true;st.textContent="Montando…";precisa(["imprimir"]).then(function(){var L=NUCLEO.livroAno(regs,BEBE.evs?NUCLEO.bebeDias(BEBE.evs):[],hojeISO());impAbrir("Livro da "+FAM[quem].n,livroFolha(FAM[quem].n,L,urls,regs,cx.checked));b.disabled=false;st.textContent=""})
      .catch(function(e){logErro("livro",e);b.disabled=false;st.textContent="Não consegui montar o livro agora."})};
    alvo.appendChild(rkCard("Livro do primeiro ano",h("div",{class:"rac-pilha"},h("label",{class:"livro-op"},cx,h("span",{text:"Incluir as cartas da cápsula do tempo"})),h("div",{class:"asg-acoes"},b),st),
      {sub:"Um capítulo por mês, com fotos, medidas e momentos, para imprimir ou guardar em PDF. Ele cresce com o que vocês registrarem."}))}
  function livroFolha(nome,L,urls,regs,cartas){var perfil=regs.filter(function(r){return dadosDe(r).perfil})[0],capa=perfil&&(perfil.arquivos||[]).filter(function(a){return urls[a.path]&&/^image\//.test(a.tipo)})[0];
    function foto(p,alt){return h("figure",null,h("img",{src:urls[p],alt:alt||""}))}
    var doc=h("article",{class:"cvdoc livro"},h("header",{class:"livro-capa"},capa?foto(capa.path,nome):null,h("h1",{text:nome}),h("p",{class:"cvtit",text:"O primeiro ano"}),h("p",{class:"cvcont",text:"Nasceu em "+dataBR(L.nasc)})));
    L.meses.forEach(function(m){var info=[m.peso!=null?fmtN(m.peso)+" kg":"",m.altura!=null?fmtN(m.altura)+" cm":"",m.sono!=null?"dormia "+fmtN(m.sono)+" h por dia":""].filter(Boolean),fs=m.fotos.filter(function(p){return urls[p]});
      doc.appendChild(h("section",{class:"livro-mes"},h("h2",{text:m.n+"º mês"}),h("p",{class:"cvcont",text:dataBR(m.de)+" a "+dataBR(m.ate)+(info.length?" · "+info.join(" · "):"")}),
        fs.length?h("div",{class:"livro-fotos"},fs.map(function(p){return foto(p,"Foto do "+m.n+"º mês")})):null,
        m.momentos.length?h("ul",{class:"livro-mom"},m.momentos.map(function(x){return h("li",null,h("b",{text:x.titulo}),h("span",{text:" · "+dataBR(x.data)}),x.detalhes?h("p",{class:"cvp",text:x.detalhes}):null)})):null,
        m.vacinas.length?h("p",{class:"livro-vac",text:"Vacinas: "+m.vacinas.join(", ")+"."}):null,
        cartas?m.cartas.map(function(c){return h("div",{class:"livro-carta"},h("b",{text:c.titulo}),h("p",{class:"cvp",text:c.texto}))}):null))});
    if(!L.meses.length)doc.appendChild(h("p",{text:"Ainda não há registros para montar o livro."}));
    return doc}
