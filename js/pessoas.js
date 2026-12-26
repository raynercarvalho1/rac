  /* Seletor de pessoas das fotos (26/12/2026, pedido do dono): os quatro da casa, os mais marcados e "＋ Pessoa", que acha quem já existe ou cria um nome novo. Usado em Memórias e na Caixa de entrada.
     A lista vem das próprias marcações (NUCLEO.memPessoasLista); não há cadastro. Só mexe em `sel` (a lista de nomes escolhidos) e avisa por o.mudou; quem chama grava.
     o = {lista, ui (guarda {aberto,texto,novas} entre redesenhos), mudou, nome (rótulo do chip), id} */
  var PES_CHIPS=8,PES_SUG=8;
  function pesSeletor(sel,o){
    var ui=o.ui||{},lista=o.lista||[],id=o.id||"pes",tem=function(n){return NUCLEO.memPessoaTem(sel,n)};ui.novas=ui.novas||[];
    var chips=h("div",{class:"mm-chips",role:"group","aria-label":"Quem aparece"}),aviso=h("p",{class:"rac-t-sec",role:"status"}),sug=h("div",{class:"mm-chips"});
    var campo=h("input",{class:"rac-campo-entrada",id:id+"-nova",type:"text",maxlength:"40",autocomplete:"off",autocapitalize:"words",enterkeyhint:"done",placeholder:"Ex.: Vovó Maria",value:ui.texto||""});
    var painel=h("div",{class:"mm-pes-nova"},h("label",{class:"rac-campo-rotulo","for":id+"-nova",text:"Quem mais aparece?"}),campo,sug);
    var chip=function(n,on,fn){var b=h("button",{type:"button",class:"mm-chip"+(on?" mm-chip--on":""),"aria-pressed":on?"true":"false",text:o.nome?o.nome(n):n});b.onclick=fn;return b};
    var alternar=function(n){var i=NUCLEO.memPessoaOnde(sel,n);aviso.textContent="";
      if(i>=0)sel.splice(i,1);else if(sel.length>=NUCLEO.MEM_PESSOAS_MAX){aviso.textContent="Cada foto aceita até "+NUCLEO.MEM_PESSOAS_MAX+" pessoas.";return false}else sel.push(n);
      if(!NUCLEO.memPessoaTem(ui.novas,n))ui.novas.push(n);   /* quem foi tocado agora não some da fileira ao desmarcar */
      desenhar();if(o.mudou)o.mudou();return true};
    var incluir=function(n){if(tem(n)||alternar(n)){campo.value="";ui.texto="";sugerir();campo.focus()}};
    var sugerir=function(){sug.innerHTML="";if(!ui.aberto)return;var r=NUCLEO.memPessoaSugerir(lista,sel,campo.value,PES_SUG);
      r.achados.forEach(function(n){sug.appendChild(chip(n,false,function(){incluir(n)}))});
      if(r.nova){var b=rkBtn("sec","Criar “"+r.nova+"”");b.onclick=function(){incluir(r.nova)};sug.appendChild(b)}
      if(r.ja)sug.appendChild(h("span",{class:"rac-t-legenda",text:r.ja+" já está marcado aqui."}))};
    var desenhar=function(){chips.innerHTML="";NUCLEO.memPessoasFileira(lista,sel,ui.novas,PES_CHIPS).forEach(function(n){chips.appendChild(chip(n,tem(n),function(){alternar(n);sugerir()}))});
      var mais=h("button",{type:"button",class:"mm-chip mm-chip--mais","aria-expanded":ui.aberto?"true":"false",text:ui.aberto?"Fechar":"＋ Pessoa"});
      mais.onclick=function(){ui.aberto=!ui.aberto;if(!ui.aberto){campo.value="";ui.texto=""}desenhar();sugerir();if(ui.aberto)campo.focus()};chips.appendChild(mais);painel.hidden=!ui.aberto};
    campo.oninput=function(){ui.texto=campo.value;aviso.textContent="";sugerir()};
    campo.onkeydown=function(e){if(e.key!=="Enter")return;e.preventDefault();var r=NUCLEO.memPessoaSugerir(lista,sel,campo.value,PES_SUG);if(r.exata||r.nova)incluir(r.exata||r.nova)};   /* Enter não envia o formulário */
    desenhar();sugerir();return h("div",{class:"mm-pes"},chips,painel,aviso)}
