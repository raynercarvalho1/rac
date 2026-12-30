/* Dia a Dia RAC — Preparado para você (Lote 6 da excelência, 22/12/2026). O alto da Caixa de entrada, só do dono (o Inbox é dele).
   Junta num lugar só o que os e-mails e as notas já permitem deixar pronto, pelas regras do NUCLEO.prepItens (sem IA):
   - devolução: a compra pela internet que chegou há até 7 dias e passou de R$ 100; o aviso entra na Agenda 2 dias antes do fim do prazo;
   - assinatura nova para confirmar (a confirmada mora na página Assinaturas), encerrada que cobrou de novo e viagem a confirmar (as linhas são as do cartão "Do seu e-mail", js/assinaturas.js);
   - notas do e-mail (leva à Central Fiscal) e garantias das notas (js/garantias.js).
   A linha do RAC Hoje vem da fonte leve (js/fonte-preparado.js). Nada é gravado sozinho: só o toque grava, sempre com Desfazer. O que já foi resolvido fica em pessoal.preparados. O texto do e-mail é lido pelo serviço do Inbox só para achar
   o valor da compra, e só o valor fica guardado, neste aparelho (rac-prep-valores), para não reler: abrir a tela não grava nada no banco. */
  var PREP={vez:0};
  function prepMarcar(id,sim){var l=prepFeitos().filter(function(x){return x!==id});if(sim)l.push(id);pessoalGravar("preparados",{feitos:l.slice(-300)})}
  function prepGuardar(id,v){var l=prepLidos();l[id]={valor:v||0};var ks=Object.keys(l);ks.slice(0,Math.max(0,ks.length-60)).forEach(function(k){delete l[k]});try{localStorage.setItem("rac-prep-valores",JSON.stringify(l))}catch(e){}}
  function prepMontar(ms){var p=asgPref(),f=PESSOAL.fiscalEmail;
    return NUCLEO.prepItens({msgs:ms,hoje:hojeISO(),feitos:prepFeitos(),viagens:p.viagens,ignorar:p.ignorar,valores:prepLidos(),valoresAss:p.valores,assinaturas:PESSOAL.assinaturas,lembretes:PESSOAL.lembretes,notas:f&&f.feitos})}
  /* o valor da compra: no e-mail da entrega ou, se ele não diz, nos dois anteriores da mesma loja. Uma leitura por vez, até 4 compras; compra de até R$ 100 sai da lista */
  function prepValores(ms){var falta=prepMontar(ms).filter(function(i){return i.tipo==="devolucao"&&!i.lido}).slice(0,4);
    function ler(m){return inboxChamar("ler_mensagem",{conta_id:m.conta_id,pasta_id:m.pasta_id,uid:m.uid}).then(function(r){if(!r||!r.ok)throw new Error(NUCLEO.inbErroTexto(r&&r.erro));return NUCLEO.devValor(r.texto||"")})}
    return falta.reduce(function(p,i){return p.then(function(){
      return [i.msg].concat(NUCLEO.devDoPedido(i.msg,ms)).reduce(function(q,m){return q.then(function(v){return v==null?ler(m):v})},Promise.resolve(null)).then(function(v){
        prepGuardar(i.msg.id,v)},function(e){logErro("preparado (valor)",e)})})},Promise.resolve())}

  function prepCartao(alvo){if(!alvo||!isOwner())return Promise.resolve();var vez=++PREP.vez;alvo.innerHTML="";
    return prepBuscar(400).then(function(ms){return prepValores(ms||[]).then(function(){return ms||[]})}).then(function(ms){
      if(vez!==PREP.vez)return;var itens=prepMontar(ms);if(!itens.length)return;
      var ul=h("ul",{class:"asg-lista"}),dev=0;itens.forEach(function(i){ul.appendChild(prepLinha(i,i.tipo==="devolucao"&&!dev++))});
      alvo.appendChild(rkCard("Preparado para você",ul,{sub:"Encontrado nos seus e-mails. Confira e salve o que quiser: nada é guardado sem o seu toque.",origem:"Fonte: Inbox. Cartão e banco ficam de fora."}))},
      function(e){if(vez!==PREP.vez)return;logErro("preparado",e);var de=rkBtn("sec","Tentar de novo");de.onclick=function(){prepCartao(alvo)};
        alvo.appendChild(rkCard("Preparado para você",rkEstado("erro","Não consegui ler o e-mail agora.",de),{}))})
      .then(function(){if(vez!==PREP.vez)return;
        return SB.from("registros").select("dados").eq("quem","docs").eq("tipo","garantia").limit(1000).then(sbOk).then(function(regs){if(vez!==PREP.vez)return;
          var gar=h("div",{class:"gar-box"});alvo.appendChild(gar);garCartao(gar,regs||[],function(){})})}).then(null,function(e){logErro("preparado (garantias)",e)})}
  function prepLinha(i,explica){
    if(i.tipo==="assinatura")return asgLinha(i.a,null);
    if(i.tipo==="cobrou")return h("li",{class:"asg-item"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:i.item.nome+" mandou um recibo depois de encerrada"}),
      h("span",{class:"rac-t-sec",text:"Chegou em "+dataBR(String(i.msg.recebida_em).slice(0,10))+". Confira se o cancelamento valeu."})),h("div",{class:"asg-acoes"},rkLink("sec","Ver em Assinaturas","#assinaturas"),rkLink("ter","Abrir recibo",asgLinkMsg(i.msg))));
    if(i.tipo==="viagem")return asgViagem(i.msg);
    if(i.tipo==="notas")return h("li",{class:"asg-item"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:i.n===1?"1 nota fiscal no seu e-mail":i.n+" notas fiscais no seu e-mail"}),
      h("span",{class:"rac-t-sec",text:"A Central Fiscal lê a nota e deixa pronta para o “Estou de acordo”."})),h("div",{class:"asg-acoes"},h("a",{class:"rac-btn rac-btn--sec",href:"#fiscal",text:"Conferir as notas"})));
    return prepDevolucao(i,explica)}
  function prepDevolucao(i,explica){var st=h("div",{class:"asg-st",role:"status"}),sal=rkBtn("pri","Salvar aviso"),nao=rkBtn("ter","Vou ficar");
    var li=h("li",{class:"asg-item","data-prep":i.id},h("div",{class:"asg-cab"},h("div",{class:"asg-txt"},h("b",{class:"rac-t-cartao",text:"Dá para devolver até "+dataBR(i.ate)}),
        h("span",{class:"rac-t-sec",text:i.loja+" · chegou em "+dataBR(i.recebida)+(i.valor?"":" · valor não encontrado no e-mail")}),
        explica?h("span",{class:"rac-t-legenda",text:"7 dias por lei nas compras pela internet; a loja pode dar mais."}):null),h("span",{class:"asg-preco",text:i.valor?asgDinheiro(i.valor,"BRL"):""})),
      h("div",{class:"asg-acoes"},sal,nao,h("a",{class:"rac-btn rac-btn--ter",href:asgLinkMsg(i.msg),text:"Abrir o e-mail"})),st);
    sal.onclick=function(){var q=NUCLEO.devAviso(i,hojeISO());asgLembrete(i.id,q.data,"Devolver até "+dataBR(i.ate)+", se for o caso: compra "+i.loja,st,function(ok){sal.hidden=ok;nao.hidden=ok},q.hora)};
    nao.onclick=function(){prepMarcar(i.msg.id,true);sal.hidden=nao.hidden=true;st.textContent="Certo, saiu da lista. ";
      var des=rkBtn("ter","Desfazer");des.onclick=function(){prepMarcar(i.msg.id,false);sal.hidden=nao.hidden=false;st.textContent=""};st.appendChild(des)};
    return li}
