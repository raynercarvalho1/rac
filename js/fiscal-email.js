/* Dia a Dia RAC — Central Fiscal · notas do e-mail e baixa na Lista (Lote 4 da auditoria de 20/12/2026; docs/fiscal.md, "Notas do e-mail e baixa na Lista").
   Carregado pela Central Fiscal (js/fiscal.js) depois que a tela abre. Usa dela fxFila (a leitura de sempre, com o "Estou de acordo") e fxMsgErro, e do Inbox o inboxChamar
   (js/inbox-servico.js: ler_mensagem e baixar_anexo; o anexo chega em memória e só vira arquivo da Central se a pessoa confirmar a nota).
   Nunca grava nota nem chama IA sozinho. Escreve só: a Lista (feito/feito_em dos itens que a nota comprou, com Desfazer) e a preferência pessoal.fiscalEmail (e-mails resolvidos). */
  /* ---------- Lote 4 da auditoria (20/12/2026): a Lista dá baixa sozinha quando a nota entra ----------
     Depois do "Estou de acordo", os itens A COMPRAR da Lista que a nota comprou (NUCLEO.lstBaixaDaNota: regra exata e conservadora) são marcados como comprados,
     com "Desfazer" na hora. Vale para o dono e para a casa (a Lista é da casa). Falha aqui nunca mexe na nota, que já está gravada. */
  /* o quadro do e-mail é só do dono (o Inbox é dele); entra logo acima das "Notas já gravadas" (o último quadro). As notas lidas ficam no alto, junto da escolha do arquivo. */
  function fxeMontar(root,corpo,st){if(typeof isOwner==="function"&&isOwner()&&corpo.parentNode===root)root.insertBefore(fxEmailPainel(corpo,st),root.lastChild)}
  /* a leitura pedida neste quadro aparece no alto da tela: leva a pessoa até ela */
  function fxeMostrar(corpo){if(corpo.children.length&&corpo.scrollIntoView)corpo.scrollIntoView({behavior:"smooth",block:"start"})}
  function fxePosGravar(r,n,novo){fxeResolvido(r);novo.appendChild(fxBaixaLista(n));
    var id=r&&r.confirmado&&r.confirmado.notaId;if(!id)return;var gar=h("div",{class:"fxdet",hidden:""});novo.appendChild(gar);precisa(["garantias"]).then(function(){garDaNota(gar,id)}).then(null,function(e){logErro("garantias (nota)",e)})}
  function fxBaixaLista(n){var box=h("div",{class:"fxdet fx-baixa",role:"status",hidden:""}),desc=((n&&n.itens)||[]).map(function(i){return i&&i.descricao}).filter(Boolean);
    if(!desc.length)return box;
    Promise.resolve().then(function(){return SB.from("lista").select("id,tipo,item,feito").eq("tipo","compra").eq("feito",false).then(sbOk)}).then(function(l){
      var ach=NUCLEO.lstBaixaDaNota(l,desc);if(!ach.length)return;var ids=ach.map(function(x){return x.id}),quando=new Date().toISOString();
      return Promise.resolve().then(function(){return SB.from("lista").update({feito:true,feito_em:quando}).in("id",ids).eq("feito",false).then(sbOk)}).then(function(){
        var nomes=ach.map(function(x){return x.item}).join(", "),txt=h("p",{class:"qrok",text:"✓ Lista de compras: "+nomes+(ach.length===1?" foi marcado como comprado.":" foram marcados como comprados.")}),
          des=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Desfazer"});
        des.onclick=function(){des.disabled=true;Promise.resolve().then(function(){return SB.from("lista").update({feito:false,feito_em:null}).in("id",ids).then(sbOk)}).then(function(){
          txt.className="sub";txt.textContent="Desfeito: "+nomes+(ach.length===1?" voltou":" voltaram")+" para a Lista.";des.hidden=true},function(e){des.disabled=false;txt.className="qrwarn";txt.textContent="⚠ Não consegui desfazer agora: "+fxMsgErro(e)})};
        box.appendChild(h("h4",{text:"Lista de compras"}));box.appendChild(txt);box.appendChild(h("div",{class:"vfil"},des,h("a",{href:"#lista",class:"rac-btn rac-btn--sec",text:"Abrir a Lista"})));box.hidden=false})}).then(null,function(e){logErro("fiscal lista",e)});
    return box}
  /* ---------- Lote 4 da auditoria: as notas que chegaram por e-mail (só o dono; o Inbox é dele) ----------
     O RAC procura no Inbox os e-mails dos últimos 120 dias com cara de nota fiscal. XML anexo: baixado e lido sozinho, no aparelho, sem custo, e a nota aparece pronta para o
     "Estou de acordo" (a nota fiscal gravada é imutável, então não há gravação automática sem desfazer: decisão registrada). PDF: lido pela IA só com o toque.
     Sem anexo (a loja manda só o link): fica o atalho para o e-mail. E-mail resolvido (gravado, repetido ou "Já resolvi") sai da lista (pessoal.fiscalEmail). */
  var FXE={arq:{}};
  function fxeFeitos(){var v=PESSOAL.fiscalEmail;return v&&Array.isArray(v.feitos)?v.feitos:[]}
  function fxeMarcar(id){var l=fxeFeitos();if(l.indexOf(id)>=0)return;pessoalGravar("fiscalEmail",{feitos:l.concat([id]).slice(-300)})}
  function fxeResolvido(r){var f=r&&(r.arquivo||(r.arquivos&&r.arquivos[0])),id=f&&FXE.arq[f.name];if(id)fxeMarcar(id)}
  function fxeArquivo(m,a){return inboxChamar("baixar_anexo",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid,parte:a.parte}).then(function(r){
    if(!r.ok)throw new Error(NUCLEO.inbErroTexto(r.erro));var bin=atob(r.base64),b=new Uint8Array(bin.length),i;for(i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
    var nome=String(a.nome||r.nome||"nota").replace(/[\\\/:*?"<>|]+/g,"-").slice(0,120),xml=/\.xml$/i.test(nome)||/xml/i.test(a.tipo||"");if(xml&&!/\.xml$/i.test(nome))nome+=".xml";
    var f=new File([b],nome,{type:xml?"text/xml":"application/pdf"});FXE.arq[f.name]=m.id;return f})}
  function fxEmailPainel(corpo,stFila){var box=h("div",{class:"rac-card rac-card--legado fxe",hidden:""}),lista=h("ul",{class:"fxe-lista"}),st=h("p",{class:"sub",role:"status"});
    box.appendChild(h("div",{class:"wh"},h("h2",{text:"Notas que chegaram por e-mail"})));
    box.appendChild(h("p",{class:"sub",text:"O RAC procura no seu e-mail as notas fiscais dos últimos 120 dias. O XML é lido sozinho e a nota aparece no alto desta tela, pronta para o “Estou de acordo”."}));
    box.appendChild(lista);box.appendChild(st);
    var desde=new Date(Date.now()-120*864e5).toISOString();
    precisa(["inbox-servico"]).then(function(){return SB.from("inbox_mensagens_ref").select("id,conta_id,pasta_id,uid,recebida_em,assunto,remetente_nome,remetente_endereco,anexo_provavel").gte("recebida_em",desde).order("recebida_em",{ascending:false}).limit(400).then(sbOk)}).then(function(ms){
      var feitos=fxeFeitos(),c=ms.filter(function(m){return NUCLEO.fxeEhNota(m)&&feitos.indexOf(m.id)<0}).slice(0,12);
      if(!c.length)return;box.hidden=false;var xmls=[];
      return c.reduce(function(p,m){return p.then(function(){
        var info=h("span",{class:"sub",text:"Conferindo os anexos…"}),acoes=h("div",{class:"vfil"}),li=h("li",{class:"fxe-item"},h("b",{class:"fxe-assunto",text:m.assunto||"(sem assunto)"}),h("span",{class:"sub fxe-de",text:(m.remetente_nome||m.remetente_endereco||"")+" · "+dataBR(String(m.recebida_em).slice(0,10))}),info,acoes);
        var abrir=h("a",{href:"#inbox/"+m.conta_id+"/"+m.pasta_id+"/"+m.id,class:"rac-btn rac-btn--sec",text:"Abrir o e-mail"}),feito=h("button",{type:"button",class:"rac-btn rac-btn--sec",text:"Já resolvi"});
        feito.onclick=function(){fxeMarcar(m.id);li.parentNode&&li.parentNode.removeChild(li);if(!lista.children.length)box.hidden=true};
        lista.appendChild(li);
        if(!m.anexo_provavel){info.textContent="Sem anexo: a loja mandou só o aviso, e a nota fica no site dela.";acoes.appendChild(abrir);acoes.appendChild(feito);return}
        return inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){
          if(!r.ok)throw new Error(NUCLEO.inbErroTexto(r.erro));var ax=NUCLEO.fxeAnexos(r.anexos);
          if(ax.xml.length)return fxeArquivo(m,ax.xml[0]).then(function(f){xmls.push(f);info.textContent="XML da nota lido: confira no alto da tela.";acoes.appendChild(abrir)});
          if(ax.pdf.length){var ler=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Ler o PDF com a IA"});info.textContent="PDF da nota (DANFE): a IA lê com o seu toque.";
            ler.onclick=function(){ler.disabled=true;info.textContent="Baixando o PDF…";fxeArquivo(m,ax.pdf[0]).then(function(f){info.textContent="PDF enviado para a leitura: a nota aparece no alto da tela.";return fxFila([f],false,corpo,stFila)}).then(function(){fxeMostrar(corpo)}).then(null,function(e){ler.disabled=false;info.textContent="⚠ "+(e&&e.message||e)})};
            acoes.appendChild(ler);acoes.appendChild(abrir);acoes.appendChild(feito);return}
          info.textContent="Nenhum XML nem PDF anexo: abra o e-mail para ver a nota.";acoes.appendChild(abrir);acoes.appendChild(feito)}).then(null,function(e){
          info.textContent="⚠ Não consegui ler os anexos agora ("+(e&&e.message||e)+").";acoes.appendChild(abrir);acoes.appendChild(feito)})})},Promise.resolve()).then(function(){
        if(!xmls.length)return;
        /* se a pessoa já está lendo outras notas, não atropela: mostra o botão */
        if(corpo.children.length){var ver=h("button",{type:"button",class:"rac-btn rac-btn--pri",text:"Ver "+(xmls.length===1?"a nota do e-mail":"as "+xmls.length+" notas do e-mail")});ver.onclick=function(){ver.hidden=true;fxFila(xmls,false,corpo,stFila).then(function(){fxeMostrar(corpo)})};st.textContent="";st.appendChild(ver);return}
        return fxFila(xmls,false,corpo,stFila)})}).then(null,function(e){logErro("fiscal e-mail",e)});
    return box}
