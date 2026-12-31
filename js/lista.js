/* Dia a Dia RAC — módulo carregado quando a seção abre. Lista de compras e tarefas da casa, compartilhada em tempo real
   com quem está na casa (tabela "lista", 009_lista.sql). Funciona sem internet: o que mudar entra na fila e sobe depois.
   Usa as funções do núcleo (js/app.js), que ficam no escopo global. */
  var COMPRAS={tipo:"compra",itens:[],canal:null,sugestoes:null,carregou:false};
  /* "2 leite", "leite x2" ou "leite 2 un" viram item + quantidade */
  function listaItemDe(txt){txt=String(txt||"").replace(/^\s*(?:[-*•·]|☐|☑|✅|✓|\[[ xX]?\])\s*/,"").trim();if(!txt)return null;
    var m=/^(\d+(?:[.,]\d+)?\s*(?:x|un|kg|g|l|ml|pct|cx)?)\s+(.+)$/i.exec(txt)||null,q=null,t=txt;
    if(m){q=m[1];t=m[2]}else{m=/^(.+?)\s+(?:x\s*)?(\d+(?:[.,]\d+)?\s*(?:un|kg|g|l|ml|pct|cx)?)$/i.exec(txt);if(m&&!/\d$/.test(m[1])){t=m[1];q=m[2]}}
    return {item:t.slice(0,200),qtd:q}}
  function listaCarregar(){return SB.from("lista").select("id,tipo,item,qtd,feito,feito_em,criado,nota_chave,nota_feito,secao,ordem").order("criado",{ascending:true}).then(sbOk).then(function(l){COMPRAS.itens=l;COMPRAS.carregou=true;return l})}
  /* sugestões: produtos do Mercado (mais comprados primeiro) e o que já entrou na lista antes */
  function listaSugestoes(){
    if(COMPRAS.sugestoes)return Promise.resolve(COMPRAS.sugestoes);
    return SB.from("produtos").select("nome").limit(2000).then(function(r){var s={};(r.data||[]).forEach(function(p){s[p.nome]=1});COMPRAS.itens.forEach(function(i){s[i.item]=1});COMPRAS.sugestoes=Object.keys(s).sort();return COMPRAS.sugestoes}).catch(function(){return []})}
  function listaOp(op){return bancoOuFila(op).then(function(r){if(r&&r.enfileirado)listaAviso("Sem internet: guardado neste aparelho, sobe sozinho quando voltar.");return r}).catch(function(e){logErro("lista",e);listaAviso("Não consegui salvar ("+e.message+").")})}
  var listaAvisoEl=null;function listaAviso(t){if(listaAvisoEl)listaAvisoEl.textContent=t}
  function listaAdicionar(textos,tipo){
    var novos=[].concat(textos).map(listaItemDe).filter(Boolean).map(function(x){return {id:novoId(),tipo:tipo,item:x.item,qtd:x.qtd,feito:false,criado:new Date().toISOString()}});
    if(!novos.length)return Promise.resolve();
    COMPRAS.itens=COMPRAS.itens.concat(novos);desenharLista();
    return listaOp({t:"lista",acao:"insert",dados:novos.map(function(x){return {id:x.id,tipo:x.tipo,item:x.item,qtd:x.qtd}})})}
  function renderLista(sub){
    COMPRAS.tipo=sub==="tarefas"?"tarefa":"compra";
    var root=$("#lista-view");root.innerHTML="";
    var seg=h("div",{class:"seg famseg"},h("a",{href:"#lista","aria-pressed":String(COMPRAS.tipo==="compra"),text:"🛒 Compras"}),h("a",{href:"#lista/tarefas","aria-pressed":String(COMPRAS.tipo==="tarefa"),text:"✅ Tarefas da casa"}));
    root.appendChild(seg);
    var p=rkPainel(null),inp=h("input",{type:"text",class:"listainp",placeholder:COMPRAS.tipo==="compra"?"Adicionar à lista (ex.: 2 leite)":"Nova tarefa (ex.: trocar o filtro da água)",autocomplete:"off",list:"lista-sug",enterkeyhint:"done"});
    var dl=h("datalist",{id:"lista-sug"}),add=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Adicionar"});listaAvisoEl=h("p",{class:"sub",role:"status"});
    function enviar(){var v=inp.value.trim();if(!v){inp.focus();return}inp.value="";listaAdicionar(v.split(/\s*[;\n]\s*/),COMPRAS.tipo);inp.focus()}
    add.onclick=enviar;inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();enviar()}});
    p.appendChild(h("div",{class:"listaadd"},inp,add));p.appendChild(dl);p.appendChild(listaAvisoEl);
    var box=h("div",{class:"listabox",id:"listabox"},h("p",{class:"sub",text:"Carregando…"}));p.appendChild(box);root.appendChild(p);
    /* vinda do Notas: cola a lista inteira de uma vez */
    var ta=h("textarea",{rows:"5",placeholder:"Cole aqui a lista do Notas (um item por linha; marcadores e caixinhas são ignorados)"}),imp=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Adicionar todos"});
    imp.onclick=function(){var linhas=ta.value.split(/\n/).filter(function(l){return l.trim()&&!/^\s*(?:☑|✅|✓|\[[xX]\])/.test(l)});ta.value="";listaAdicionar(linhas,COMPRAS.tipo)};
    root.appendChild(h("details",{class:"rac-card rac-card--legado famvals",id:"listacolar"},h("summary",{text:"Colar a lista do Notas"}),h("div",{class:"wform"},ta,h("div",{class:"vfil"},imp),h("p",{class:"sub",text:"Itens já marcados no Notas (☑) ficam de fora."}))));
    if(COMPRAS.tipo==="compra"){COMPRAS.meds=null;COMPRAS.estoqueAviso=null;root.appendChild(h("div",{class:"stack",id:"listaauto"}));root.appendChild(h("div",{class:"stack",id:"listarem"}));var prev=h("div",{class:"stack",id:"listaprev"});root.appendChild(prev);if(isOwner())root.appendChild(listaAtalhos())}
    listaCarregar().then(function(){desenharLista();if(COMPRAS.tipo==="compra")listaPrevisao();return listaSugestoes()}).then(function(s){dl.innerHTML="";s.slice(0,1500).forEach(function(n){dl.appendChild(h("option",{value:n}))})})
      .catch(function(e){box.innerHTML="";box.appendChild(h("p",{class:"empty",text:/lista|relation|schema cache/i.test(e.message)?"Falta rodar o supabase/009_lista.sql no Supabase para ligar a lista.":"Não consegui carregar ("+e.message+")."}));logErro("lista",e)});
    /* tempo real: o que a outra pessoa marcar ou adicionar aparece aqui na hora */
    if(!COMPRAS.canal&&SB.channel){COMPRAS.canal=SB.channel("lista-casa").on("postgres_changes",{event:"*",schema:"public",table:"lista"},function(){
      if(location.hash.indexOf("#lista")===0)listaCarregar().then(function(){desenharLista();if(COMPRAS.tipo==="compra")listaPrevisao()})}).subscribe()}
    setTimeout(function(){if(innerWidth>860)inp.focus()},50)}
  /* ===== O que deve estar acabando (pelas notas do Mercado) e o padrão de compras ===== */
  function listaHistorico(){
    if(COMPRAS.hist)return Promise.resolve(COMPRAS.hist);
    var ini=maisDias(hojeISO(),-365);
    function pag(f,acc){return Promise.resolve().then(function(){return SB.from("compras").select("data,produto,quantidade,valor_total").gte("data",ini).order("data").range(f,f+999)}).then(sbOk)
      .then(function(l){acc=acc.concat(l);return l.length===1000?pag(f+1000,acc):acc})}
    return pag(0,[]).then(function(l){COMPRAS.hist=l.map(function(x){return {data:x.data,produto:x.produto,quantidade:+x.quantidade||1,valor:+x.valor_total||0}});return COMPRAS.hist})}
  /* Estoque da casa (Lote 5 da auditoria, 20/12/2026): o que você compra com ritmo regular e já passou do intervalo de sempre entra sozinho na Lista
     (NUCLEO.estoqueAutomaticos: regra exata, uma vez por ciclo), com Desfazer. Só na sessão do dono: as marcas ficam em pessoal.estoqueAuto. O resto continua sugestão. */
  function listaEstoqueAuto(auto){var hoje=hojeISO(),agora=new Date().toISOString();
    var novos=auto.map(function(x){return {id:novoId(),chave:x.chave,ultima:x.ultima,item:String(x.produto).slice(0,200)}});
    pessoalGravar("estoqueAuto",NUCLEO.estoqueMarcar(PESSOAL.estoqueAuto,novos,hoje));
    COMPRAS.itens=COMPRAS.itens.concat(novos.map(function(x){return {id:x.id,tipo:"compra",item:x.item,qtd:null,feito:false,criado:agora}}));desenharLista();
    listaOp({t:"lista",acao:"insert",dados:novos.map(function(x){return {id:x.id,tipo:"compra",item:x.item,qtd:null}})});
    var des=rkBtn("sec","Desfazer",{"aria-label":"Desfazer: tirar da Lista o que o RAC pôs"}),
      al=h("div",{class:"lista-auto"},rkAlerta("ok","O RAC pôs na Lista: "+novos.map(function(x){return x.item}).join(", ")+".",
        (novos.length===1?"Você compra este item":"Você compra estes itens")+" com regularidade e a última compra já passou do intervalo de sempre. Confira em casa; não volta a pôr até a próxima compra.",des));
    des.onclick=function(){var ids=novos.map(function(x){return x.id});COMPRAS.itens=COMPRAS.itens.filter(function(x){return ids.indexOf(x.id)<0});desenharLista();
      ids.forEach(function(id){listaOp({t:"lista",acao:"delete",id:id})});al.innerHTML="";al.appendChild(rkAlerta("info","Desfeito: tirei da Lista.","O RAC não põe de novo até a próxima compra desses itens.",null))};
    COMPRAS.estoqueAviso=al;return novos}
  function listaPeloRac(id){var m=PESSOAL.estoqueAuto||{};return isOwner()&&Object.keys(m).some(function(k){return m[k]&&m[k].id===id})}
  /* Remédios para repor (Lote 5): o que acabou ou venceu na tela Remédios e não tem outra caixa boa em casa (NUCLEO.remediosParaRepor). Só sugere: "+ Lista" por clique.
     Dono e casa (medicamentos é da casa). Sem nada para repor, o cartão não aparece. */
  function listaRemedios(){var box=$("#listarem");if(!box)return;
    var pr=COMPRAS.meds?Promise.resolve(COMPRAS.meds):Promise.resolve().then(function(){return SB.from("medicamentos").select("nome,quem,situacao,validade,atualizado_em").limit(500)}).then(sbOk).then(function(l){COMPRAS.meds=l||[];return COMPRAS.meds});
    pr.then(function(meds){box.innerHTML="";
      var abertos=COMPRAS.itens.filter(function(i){return i.tipo==="compra"&&!i.feito}),l=NUCLEO.remediosParaRepor(meds,hojeISO(),abertos);if(!l.length)return;
      var ul=h("ul",{class:"rac-lista acab-lista"});
      l.forEach(function(x){var por=rkBtn("sec","+ Lista",{"aria-label":"Adicionar "+x.nome+" à Lista"});
        por.onclick=function(){por.disabled=true;listaAdicionar([x.nome],"compra");listaRemedios()};
        ul.appendChild(h("li",null,h("div",{class:"rac-linha-item acab-item"},h("span",{class:"rac-marca rac-marca--"+(x.motivo==="vencido"?"alta":"media"),"aria-hidden":"true"}),
          h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:x.nome}),h("span",{class:"rac-t-sec",text:(x.motivo==="vencido"?"venceu e ainda está em casa":"acabou")+" · para "+NUCLEO.medRotulo(NUCLEO.MED_QUEM,x.quem).replace(" (todos)","")})),
          h("span",{class:"acab-acoes"},por))))});
      box.appendChild(rkCard("Remédios para repor",ul,{sub:"Da tela Remédios: o que acabou nos últimos 60 dias ou venceu, sem outra caixa boa em casa.",classe:"acab-card"}))
    }).catch(function(e){box.innerHTML="";box.appendChild(rkCard("Remédios para repor",rkEstado("erro","Não consegui ler os remédios agora. A Lista continua funcionando."),{classe:"acab-card"}));logErro("lista (remédios)",e)})}
  /* "Possivelmente acabando" (Entrega 2 do assistente, Doc 26): a regra é a de sempre (NUCLEO.previsaoCompras, pelo intervalo entre as compras das notas do Mercado), agora por
     NUCLEO.acabandoSugestoes, que tira o que já está aberto na Lista e explica a falta de sugestão. Nada é comprado nem adicionado sozinho: "+ Lista" só põe o item na Lista;
     "Ainda tem" adia a sugestão (NUCLEO.acabandoAdiar) e grava em pessoal.acabandoAdiado, chave só do dono (a Fernanda vê e adiciona, mas não adia: a permissão é a de antes). */
  function listaPrevisao(){
    var box=$("#listaprev");if(!box)return;listaRemedios();
    if(!box.firstChild)box.appendChild(rkEstado("carregando","Conferindo o que costuma acabar…"));
    listaHistorico().then(function(hist){
      box.innerHTML="";
      var abertos=COMPRAS.itens.filter(function(i){return i.tipo==="compra"&&!i.feito}),hoje=hojeISO(),
        r=NUCLEO.acabandoSugestoes(hist,hoje,PESSOAL.acabandoAdiado||{},abertos),l=r.itens,corpo=h("div",{class:"rac-pilha"}),MAX=8;
      var auto=isOwner()?NUCLEO.estoqueAutomaticos(l,PESSOAL.estoqueAuto):[];if(auto.length){listaEstoqueAuto(auto);l=l.filter(function(x){return auto.indexOf(x)<0})}
      var avBox=$("#listaauto");if(avBox&&COMPRAS.estoqueAviso&&COMPRAS.estoqueAviso.parentNode!==avBox){avBox.innerHTML="";avBox.appendChild(COMPRAS.estoqueAviso)}
      if(r.motivo==="sem_historico")corpo.appendChild(rkEstado("vazio","Ainda não há notas do Mercado para estimar o que está acabando. As sugestões aparecem depois das primeiras compras lançadas."));
      else if(r.motivo==="insuficiente")corpo.appendChild(rkEstado("vazio","Histórico ainda curto: a estimativa precisa de pelo menos 3 compras do mesmo produto."));
      else if(r.motivo==="nada"||!l.length)corpo.appendChild(rkEstado("vazio","Nada "+(auto.length?"mais ":"")+"parece estar acabando agora."+(r.naLista?" "+r.naLista+(r.naLista===1?" sugestão já está":" sugestões já estão")+" na Lista.":"")));
      var ul=h("ul",{class:"rac-lista acab-lista"});
      l.forEach(function(x,i){
        var por=rkBtn("sec","+ Lista",{"aria-label":"Adicionar "+x.produto+" à Lista"}),tem=isOwner()?rkBtn("ter","Ainda tem",{"aria-label":"Ainda tem "+x.produto+": esconder a sugestão por uns dias"}):null;
        por.onclick=function(){por.disabled=true;listaAdicionar([x.produto],"compra");listaPrevisao()};
        if(tem)tem.onclick=function(){tem.disabled=true;pessoalGravar("acabandoAdiado",NUCLEO.acabandoAdiar(PESSOAL.acabandoAdiado,x.chave,x.intervalo,hojeISO()));listaPrevisao()};
        ul.appendChild(h("li",{hidden:i>=MAX?"":null},h("div",{class:"rac-linha-item acab-item"},h("span",{class:"rac-marca rac-marca--"+(x.status==="acabando"?"alta":"media"),"aria-hidden":"true"}),
          h("span",{class:"rac-linha-corpo"},h("b",{class:"rac-t-cartao",text:x.produto}),
            h("span",{class:"rac-t-sec",text:"costuma comprar a cada ~"+x.intervalo+" dias · a última foi há "+x.dias+(x.dias===1?" dia":" dias")+" ("+dataBR(x.ultima)+")"})),
          h("span",{class:"acab-acoes"},por,tem))))});
      if(l.length)corpo.appendChild(ul);
      if(l.length>MAX){var mais=rkBtn("ter","Ver todos ("+l.length+")");mais.onclick=function(){[].forEach.call(ul.children,function(li){li.hidden=false});mais.remove()};corpo.appendChild(mais)}
      if(l.length&&r.naLista)corpo.appendChild(h("p",{class:"rac-t-legenda",style:"margin:0",text:r.naLista+(r.naLista===1?" outra sugestão já está":" outras sugestões já estão")+" na Lista."}));
      box.appendChild(rkCard("Possivelmente acabando",corpo,{sub:"Estimativa pelo intervalo entre as suas compras de cada produto nas notas do Mercado. Não é estoque: confira em casa antes de comprar.",classe:"acab-card"}));
      if(!hist.length)return;
      /* mais e menos comprados no último ano */
      var pd=NUCLEO.padraoCompras(hist),d=h("details",{class:"rac-card rac-card--legado famvals"},h("summary",{text:"Mais e menos comprados (último ano)"}));
      function tab(lista,cols,fn){var t=h("table",{class:"famtab"});t.appendChild(h("thead",null,h("tr",null,cols.map(function(c){return h("th",{text:c})}))));
        t.appendChild(h("tbody",null,lista.map(function(x){return h("tr",null,fn(x).map(function(v){return h("td",{text:v})}))})));return h("div",{class:"famtabw"},t)}
      d.appendChild(h("h3",{class:"mbag",text:"Os que mais aparecem nas suas notas"}));
      d.appendChild(tab(pd.mais,["Produto","Compras","Gasto","Última"],function(x){return [x.produto,x.vezes+"×",brl(x.gasto),dataBR(x.ultima)]}));
      if(pd.menos.length){d.appendChild(h("h3",{class:"mbag",text:"Comprados uma vez só"}));d.appendChild(tab(pd.menos,["Produto","Gasto","Quando"],function(x){return [x.produto,brl(x.gasto),dataBR(x.ultima)]}))}
      d.appendChild(h("p",{class:"sub",text:pd.total+" produtos diferentes no último ano."}));box.appendChild(d)
    }).catch(function(e){box.innerHTML="";box.appendChild(rkCard("Possivelmente acabando",rkEstado("erro","Não consegui ler as notas do Mercado agora. A Lista continua funcionando."),{classe:"acab-card"}));logErro("lista (previsão)",e)})}
  /* ===== Atalhos do iPhone: a Siri e a nota compartilhada mandam itens direto para esta lista ===== */
  function listaAtalhos(){
    var d=h("details",{class:"rac-card rac-card--legado famvals"},h("summary",{text:"📱 Siri e a nota do iPhone"}));
    var URL=((window.RACdados||{}).url||"")+"/functions/v1/garmin",PUB=(window.RACdados||{}).chave||"";
    d.appendChild(h("p",{class:"sub",text:"Atalhos no app Atalhos do iPhone: um para falar com a Siri (\"E aí Siri, Lista RAC\" → \"leite, pão e café\"), outro que lê a nota compartilhada \"Lista de compras\" toda vez que o Notas é fechado e deixa esta lista igual a ela, o \"RAC anota\", que manda qualquer coisa ditada para Capturas, e o \"RAC guarda\", que aparece no Compartilhar de qualquer app e manda uma foto ou um arquivo para Capturas. Guia completo: docs/atalhos-iphone.md. A chave abaixo é o que libera os atalhos; ela vale para a casa toda (pode instalar no iPhone da Fernanda também)."}));
    var st=h("p",{class:"sub",role:"status"}),gerar=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:PESSOAL.atalho?"Criar uma chave nova":"Criar a chave dos atalhos"}),out=h("div",{class:"stack"});
    if(PESSOAL.atalho)st.textContent="Chave criada em "+dataBR(String(PESSOAL.atalho.criado).slice(0,10))+". Por segurança ela só aparece na hora de criar; se perdeu, crie uma nova (a antiga para de funcionar).";
    function campo(rot,val){var b=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Copiar"});b.onclick=function(){try{navigator.clipboard.writeText(val).then(function(){b.textContent="✓ Copiado"})}catch(e){}};
      return h("li",null,h("span",{class:"grow"},h("b",{text:rot}),h("code",{class:"atcod",text:val})),b)}
    gerar.onclick=function(){
      if(PESSOAL.atalho&&!confirm("Criar uma chave nova? Os atalhos que usam a antiga param até você trocar a chave neles."))return;
      var b=new Uint8Array(24);crypto.getRandomValues(b);var tok=btoa(String.fromCharCode.apply(null,b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
      crypto.subtle.digest("SHA-256",new TextEncoder().encode(tok)).then(function(hb){
        var hex=Array.prototype.map.call(new Uint8Array(hb),function(x){return ("0"+x.toString(16)).slice(-2)}).join("");
        pessoalGravar("atalho",{hash:hex,criado:new Date().toISOString()});st.textContent="✓ Chave criada. Copie agora: ela não aparece de novo.";
        out.innerHTML="";out.appendChild(h("ul",{class:"wl"},campo("Endereço (URL)",URL),campo("Cabeçalho apikey",PUB),campo("Cabeçalho x-rac-atalho (a chave)",tok)))})};
    d.appendChild(h("div",{class:"vfil"},gerar));d.appendChild(st);d.appendChild(out);
    var passos=[["Atalho 1 · \"Lista RAC\" (Siri)",["No app Atalhos, toque em + e dê o nome Lista RAC.","Adicione \"Pedir Entrada\" (Ask for Input): tipo Texto, pergunta \"O que precisa comprar?\".",
        "Adicione \"Obter Conteúdo do URL\" (Get Contents of URL) com o Endereço acima. Toque na seta: Método POST; em Cabeçalhos, adicione apikey e x-rac-atalho com os valores acima; Corpo da Solicitação: JSON, com três campos de texto: tipo = lista_add, texto = Entrada Fornecida, formato = texto.",
        "Adicione \"Mostrar Resultado\" (Show Result). Pronto: \"E aí Siri, Lista RAC\" e fale os itens."]],
      ["Atalho 2 · \"Nota para o RAC\" (a nota compartilhada)",["Novo atalho com o nome Nota para o RAC.","Adicione \"Buscar Notas\" (Find Notes): Nome contém Lista de compras, limite 1.",
        "Adicione \"Obter Texto da Entrada\" (Get Text from Input) com a Nota.","Adicione \"Obter Conteúdo do URL\" igual ao do atalho 1, mas com tipo = lista_notas e texto = Texto.",
        "Na aba Automação, toque em +, escolha App → Notas → \"Está Fechado\" → \"Executar Imediatamente\", e como ação \"Executar Atalho\" → Nota para o RAC. Toda vez que o Notas for fechado, esta lista fica igual à nota: o que entrou, o que foi marcado, o que saiu e as seções (Farmácia, Casa). Linha sem caixinha não entra."]],
      ["Atalho 3 · \"RAC anota\" (captura por voz)",["Novo atalho com o nome RAC anota (é o nome que a Siri escuta).","Adicione \"Ditar Texto\" (Dictate Text), idioma Português (Brasil).",
        "Adicione \"Obter Conteúdo do URL\" igual ao do atalho 1, mas com tipo = captura e texto = Texto Ditado.",
        "Adicione \"Mostrar Resultado\". Pronto: \"E aí Siri, RAC anota\" → \"precisamos comprar leite\". O texto entra em Capturas de quem criou a chave (menu → Capturas), para você organizar depois; a resposta confirma. O mesmo texto repetido em 2 minutos não duplica."]],
      ["Atalho 4 · \"RAC guarda\" (fotos ou arquivos pelo Compartilhar)",["Novo atalho com o nome RAC guarda. Toque no ⓘ (Detalhes) e ligue \"Mostrar na Folha de Compartilhamento\" (Show in Share Sheet); em tipos aceitos, deixe Imagens, Arquivos, PDFs e Mídia.",
        "Adicione \"Repetir com Cada\" (Repeat with Each) com a Entrada do Atalho: cada foto vai num envio, sem limite de quantidade nem de tamanho somado (sem ela, também dá para mandar todas juntas, até 150 MB por vez). As duas ações seguintes ficam DENTRO dela.",
        "Dentro da repetição, adicione \"Codificar em Base64\" (Base64 Encode) com o Item Repetido; toque na seta e escolha Quebras de Linha: Nenhuma.",
        "Ainda dentro da repetição, adicione \"Obter Conteúdo do URL\" igual ao do atalho 1 (Endereço, POST e os dois cabeçalhos), com o Corpo JSON assim: tipo = captura, formato = texto e um campo arquivo do tipo Dicionário. Dentro dele: nome = Item Repetido → Nome, um ponto, e Item Repetido → Extensão do Arquivo (fica algo como IMG_1234.HEIC); base64 = Texto Codificado. Opcional: um campo texto com uma observação.",
        "Depois de \"Fim da Repetição\", adicione \"Mostrar Resultado\" com o Conteúdo do URL. Pronto: em Fotos, Arquivos, Mail ou Safari, selecione e toque em Compartilhar → RAC guarda. Para a foto levar o local, toque em Opções, no alto da folha de compartilhar, e deixe Localização ligada; a resposta diz se o local chegou. Aceita fotos, PDF, texto, CSV, Word, Excel e vídeo até 25 MB cada; vai para Capturas de quem criou a chave, e o RAC manda um aviso que abre direto no item."]],
      ["Atalho 5 · \"Briefing do RAC\" (o seu dia, em voz)",["Novo atalho com o nome Briefing do RAC (é o nome que a Siri escuta).",
        "Adicione \"Obter Conteúdo do URL\" igual ao do atalho 1, com tipo = briefing (sem texto).",
        "Adicione \"Falar Texto\" (Speak Text) com o Conteúdo do URL; se preferir ler, use \"Mostrar Resultado\".",
        "Pronto: \"E aí Siri, Briefing do RAC\" responde o seu dia: chuva, agenda de hoje e de amanhã, atrasados, o que deve estar acabando, a saúde da manhã, o último treino e as Capturas. Contas, boletos e finanças ficam de fora. As seções seguem a Central de Notificações; nada é gravado."]],
      ["Atalho 6 · \"RAC para a nota\" (o caminho de volta)",["Precisa do Atalho 2 pronto e do iOS 27. Segure o dedo no atalho Nota para o RAC, toque em Duplicar e dê à cópia o nome RAC para a nota (exatamente assim: o botão daqui procura por esse nome). Ela já vem com a nota, o endereço e a chave. É a mesma nota \"Lista de compras\": não crie outra.",
        "Na cópia, em \"Obter Conteúdo do URL\", mude só dois campos do corpo: tipo = lista_para_nota e formato = json. Se houver \"Mostrar Resultado\" no fim, apague.",
        "Adicione \"Obter Valor do Dicionário\" (Get Dictionary Value): Valor para itens, em Conteúdos do URL.",
        "Adicione \"Repetir com Cada\" (Repeat with Each), com o Valor do Dicionário. Dentro da repetição, adicione \"Afixar à Nota\" (Append to Note), do Notas, e troque \"Acrescentar\" por \"Prefixar\": é o que põe o item no topo.",
        "No texto dessa ação, escreva - [ ] com um espaço entre os colchetes e outro depois deles, e toque em Item de Repetição na barra acima do teclado (é uma etiqueta azul; não digite). Sem o espaço entre os colchetes, o item entra sem a bolinha de marcar. Em Nota, escolha Lista de compras.",
        "Abra a setinha da mesma ação: Título da Seção = Lista de compras (igual ao título da nota, que precisa estar no estilo Título), Ignorar Linhas Vazias ligado e Interpretar como Markdown ligado.",
        "Depois de \"Parar Repetição\" (End Repeat), adicione \"Executar Atalho\" → Nota para o RAC. Assim a lista daqui já fica igual à nota.",
        "Ponha um item nesta lista e toque em ▶: ele aparece na nota logo abaixo do título, com a bolinha de marcar. Depois, na aba Automação: App → Notas → \"Está Aberto\" → \"Executar Imediatamente\" → \"Executar Atalho\" → RAC para a nota. Monte só no seu iPhone: a nota é compartilhada, e em dois aparelhos o item pode entrar repetido."]]];
    passos.forEach(function(p){d.appendChild(h("h3",{class:"mbag",text:p[0]}));d.appendChild(h("ol",{class:"how"},p[1].map(function(t){return h("li",{text:t})})))});
    d.appendChild(h("p",{class:"sub",text:"Quando a nota fiscal da compra for lançada no Mercado, o que estiver nesta lista e aparecer na nota é riscado sozinho."}));
    return d}
  function desenharLista(){
    var box=$("#listabox");if(!box)return;box.innerHTML="";
    var l=COMPRAS.itens.filter(function(i){return i.tipo===COMPRAS.tipo}),abertos=l.filter(function(i){return !i.feito}),feitos=l.filter(function(i){return i.feito});
    function linha(i){var cb=h("input",{type:"checkbox","aria-label":i.item});cb.checked=i.feito;
      cb.onchange=function(){i.feito=cb.checked;i.feito_em=cb.checked?new Date().toISOString():null;desenharLista();listaOp({t:"lista",acao:"update",id:i.id,dados:{feito:i.feito,feito_em:i.feito_em}})};
      var rm=h("button",{type:"button",class:"listarm","aria-label":"Tirar "+i.item,text:"×"});
      rm.onclick=function(){COMPRAS.itens=COMPRAS.itens.filter(function(x){return x.id!==i.id});desenharLista();listaOp({t:"lista",acao:"delete",id:i.id})};
      return h("li",{class:i.feito?"feito":null},h("label",null,cb,h("span",{class:"grow"},h("span",{class:"listat",text:i.item}),listaPeloRac(i.id)?h("span",{class:"lista-rac",title:"Posto pelo RAC (estoque da casa)",text:"pelo RAC"}):null,i.nota_chave&&i.nota_feito!==i.feito?h("span",{class:"lista-rac",title:"Na nota do iPhone ainda está "+(i.nota_feito?"marcado":"sem marcar"),text:i.feito?"marcado só aqui":"desmarcado só aqui"}):null,i.qtd?h("span",{class:"listaq",text:i.qtd}):null)),i.nota_chave?null:listaEspera(i)?listaLiberar(i):null,i.nota_chave?null:rm)}
    if(!l.length){box.appendChild(h("p",{class:"empty",text:COMPRAS.tipo==="compra"?"Lista vazia. O que está faltando?":"Nenhuma tarefa. 🎉"}));return}
    var g=NUCLEO.lstGrupos(l),colar=$("#listacolar");if(colar)colar.hidden=g.temNota;
    if(COMPRAS.tipo==="compra"&&g.temNota){listaDaNota(box,g,linha);return}
    box.appendChild(h("ul",{class:"listaul"},abertos.map(linha)));
    if(feitos.length){var lim=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Limpar "+(COMPRAS.tipo==="compra"?"o que já está no carrinho":"as feitas")+" ("+feitos.length+")"});
      lim.onclick=function(){var ids=feitos.map(function(i){return i.id});COMPRAS.itens=COMPRAS.itens.filter(function(x){return ids.indexOf(x.id)<0});desenharLista();ids.forEach(function(id){listaOp({t:"lista",acao:"delete",id:id})})};
      box.appendChild(h("h3",{class:"mbag",text:(COMPRAS.tipo==="compra"?"No carrinho":"Feitas")+" ("+feitos.length+")"}));box.appendChild(h("ul",{class:"listaul"},feitos.map(linha)));box.appendChild(h("div",{class:"vfil"},lim))}}
  /* Do RAC para a nota (30/12/2026): só depois que o atalho "RAC para a nota" rodou uma vez (o servidor grava pessoal.notaEnvio). Só o dono: a chave dos atalhos é dele */
  function listaEnvia(){return isOwner()&&!!(PESSOAL.notaEnvio||{}).quando}
  function listaLiberados(){return (PESSOAL.notaEstoque||{}).ids||[]}
  function listaEspera(i){return listaEnvia()&&!i.feito&&NUCLEO.notaEspera(i.id,PESSOAL.estoqueAuto,listaLiberados())}
  function listaLiberar(i){var b=rkBtn("ter","Pôr na nota",{"aria-label":"Pôr "+i.item+" na nota"});
    b.onclick=function(){pessoalGravar("notaEstoque",{ids:listaLiberados().concat(i.id).slice(-60)});listaAviso(i.item+" vai para a nota no próximo envio.");desenharLista()};return b}
  /* a nota do iPhone manda (111): primeiro o que só existe aqui, logo abaixo do campo, com o botão de mandar (pedido do dono, 31/12/2026); depois o que falta na nota, por seção; e o já marcado, recolhido */
  function listaDaNota(box,g,linha){
    var q=(PESSOAL.notaLista||{}).quando,d=q?new Date(q):null,dois=function(n){return ("0"+n).slice(-2)},falta=g.nota.reduce(function(s,x){return s+x.itens.length},0),
      ul=function(l){return h("ul",{class:"listaul"},l.map(linha))},envia=listaEnvia();
    if(g.rac.length){
      var topo=h("div",{class:"lista-topo"}),mandar=envia&&/iPhone|iPad/.test(navigator.userAgent)&&!g.rac.every(listaEspera)?h("a",{class:"rac-btn rac-btn--pri",href:"shortcuts://run-shortcut?name="+encodeURIComponent("RAC para a nota"),text:"Mandar para a nota agora"}):null,
        cp=mandar?rkBtn("sec","Copiar",{"aria-label":"Copiar para colar na nota"}):rkBtn("sec","Copiar para colar na nota");
      cp.onclick=function(){var t=g.rac.map(function(i){return i.item+(i.qtd?" "+i.qtd:"")}).join("\n");
        Promise.resolve().then(function(){return navigator.clipboard.writeText(t)}).then(function(){cp.removeAttribute("aria-label");cp.textContent="✓ Copiado"},function(){listaAviso("Não consegui copiar neste aparelho.")})};
      topo.appendChild(h("h3",{class:"mbag",text:"Só no RAC ("+g.rac.length+")"}));topo.appendChild(h("div",{class:"vfil"},mandar,cp));
      topo.appendChild(ul(g.rac.slice().reverse()));   /* o último posto primeiro, junto do campo */
      topo.appendChild(h("p",{class:"rac-t-legenda",text:envia?(g.rac.every(listaEspera)?"Sugestão do estoque da casa só vai para a nota se você tocar em Pôr na nota.":"Vai para a nota quando o atalho rodar: ao abrir o app Notas ou pelo botão."+(g.rac.some(listaEspera)?" Sugestão do estoque da casa só vai se você tocar em Pôr na nota.":"")):"Isto não está na nota: veio daqui, da Siri ou do estoque da casa."}));box.appendChild(topo)}
    box.appendChild(h("p",{class:"rac-t-sec",text:"Igual à nota \"Lista de compras\" do iPhone"+(d?", lida em "+dois(d.getDate())+"/"+dois(d.getMonth()+1)+" às "+dois(d.getHours())+":"+dois(d.getMinutes()):"")+(envia?". O que você adiciona aqui vai para a nota; para tirar, use a nota.":isOwner()?". Para acrescentar ou tirar, use a nota: o que você adiciona aqui fica só no RAC.":". Para acrescentar ou tirar, use a nota.")}));
    if(!falta)box.appendChild(rkEstado("vazio","Nada a comprar na nota."));
    g.nota.forEach(function(x){if(x.secao)box.appendChild(h("h3",{class:"mbag",text:x.secao+" ("+x.itens.length+")"}));box.appendChild(ul(x.itens))});
    if(g.feitos.length)box.appendChild(h("details",{class:"lista-feitos"},h("summary",{text:"Já marcados ("+g.feitos.length+")"}),ul(g.feitos)))}
