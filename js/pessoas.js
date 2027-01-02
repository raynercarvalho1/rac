  /* Seletor de pessoas das fotos (26/12/2026, pedido do dono): os quatro da casa, os mais marcados e "＋ Pessoa", que acha quem já existe ou cria um nome novo. Usado em Memórias e na Caixa de entrada.
     A lista vem das próprias marcações (NUCLEO.memPessoasLista); não há cadastro. Só mexe em `sel` (a lista de nomes escolhidos) e avisa por o.mudou; quem chama grava.
     O que foi escrito NUNCA se perde (02/01/2027: o dono escreveu três nomes, tocou em Guardar e nenhum foi gravado): vírgula, Enter, sair do campo ou tocar em qualquer coisa fora dele marca os nomes.
     o = {lista, ui (guarda {aberto,texto,novas} entre redesenhos), mudou, digitou, nome (rótulo do chip), id} */
  var PES_CHIPS=8,PES_SUG=8;
  /* na fase de captura: os nomes entram antes de o botão tocado (Guardar, Salvar…) ler a lista */
  document.addEventListener("click",function(e){[].forEach.call(document.querySelectorAll(".mm-pes"),function(p){if(p.pesConfirmar&&!p.contains(e.target))p.pesConfirmar()})},true);
  function pesSeletor(sel,o){
    var ui=o.ui||{},lista=o.lista||[],id=o.id||"pes",tem=function(n){return NUCLEO.memPessoaTem(sel,n)};ui.novas=ui.novas||[];
    var chips=h("div",{class:"mm-chips",role:"group","aria-label":"Quem aparece"}),aviso=h("p",{class:"rac-t-sec",role:"status"}),sug=h("div",{class:"mm-chips"});
    var campo=h("input",{class:"rac-campo-entrada",id:id+"-nova",type:"text",maxlength:"200",autocomplete:"off",autocapitalize:"words",enterkeyhint:"done",placeholder:"Ex.: Vovó Maria",value:ui.texto||""});
    var painel=h("div",{class:"mm-pes-nova"},h("label",{class:"rac-campo-rotulo","for":id+"-nova",text:"Quem mais aparece?"}),campo,h("span",{class:"rac-campo-ajuda",text:"Vários nomes? Separe por vírgula. Depois de guardar, eles aparecem aqui para marcar com um toque."}),sug);
    var chip=function(n,on,fn){var b=h("button",{type:"button",class:"mm-chip"+(on?" mm-chip--on":""),"aria-pressed":on?"true":"false",text:o.nome?o.nome(n):n});b.onclick=fn;return b};
    var alternar=function(n){var i=NUCLEO.memPessoaOnde(sel,n);aviso.textContent="";
      if(i>=0)sel.splice(i,1);else if(sel.length>=NUCLEO.MEM_PESSOAS_MAX){aviso.textContent="Cada foto aceita até "+NUCLEO.MEM_PESSOAS_MAX+" pessoas.";return false}else sel.push(n);
      if(!NUCLEO.memPessoaTem(ui.novas,n))ui.novas.push(n);   /* quem foi tocado agora não some da fileira ao desmarcar */
      desenhar();if(o.mudou)o.mudou();return true};
    var incluir=function(n){if(tem(n)||alternar(n)){campo.value="";ui.texto="";sugerir();campo.focus()}};
    /* marca os nomes escritos; o que passar do limite fica no campo, com o aviso */
    var escrever=function(t){var resta=[],pos=0;NUCLEO.memPessoaPartes(t).forEach(function(n){n=NUCLEO.memPessoaSugerir(lista,sel,n,1).exata||n;if(tem(n))return;if(sel.length>=NUCLEO.MEM_PESSOAS_MAX){resta.push(n);return}sel.push(n);if(!NUCLEO.memPessoaTem(ui.novas,n))ui.novas.push(n);pos++});
      aviso.textContent=resta.length?"Cada foto aceita até "+NUCLEO.MEM_PESSOAS_MAX+" pessoas.":"";if(pos){desenhar();if(o.mudou)o.mudou()}return resta.join(", ")};
    var confirmar=function(){if(!campo.value.trim())return true;campo.value=ui.texto=escrever(campo.value);sugerir();return !ui.texto};
    var sugerir=function(){sug.innerHTML="";if(!ui.aberto)return;var r=NUCLEO.memPessoaSugerir(lista,sel,campo.value,PES_SUG+(campo.value.trim()?0:PES_CHIPS)),fila=campo.value.trim()?[]:NUCLEO.memPessoasFileira(lista,sel,ui.novas,PES_CHIPS);   /* sem nada escrito, não repete quem já está na fileira */
      r.achados.filter(function(n){return !NUCLEO.memPessoaTem(fila,n)}).slice(0,PES_SUG).forEach(function(n){sug.appendChild(chip(n,false,function(){incluir(n)}))});
      if(r.nova){var b=rkBtn("sec","Criar “"+r.nova+"”");b.onclick=function(){incluir(r.nova)};sug.appendChild(b)}
      if(r.ja)sug.appendChild(h("span",{class:"rac-t-legenda",text:r.ja+" já está marcado aqui."}))};
    var desenhar=function(){chips.innerHTML="";NUCLEO.memPessoasFileira(lista,sel,ui.novas,PES_CHIPS).forEach(function(n){chips.appendChild(chip(n,tem(n),function(){alternar(n);sugerir()}))});
      var mais=h("button",{type:"button",class:"mm-chip mm-chip--mais","aria-expanded":ui.aberto?"true":"false",text:ui.aberto?"Pronto":"＋ Pessoa"});
      mais.onclick=function(){if(ui.aberto&&!confirmar())return;ui.aberto=!ui.aberto;desenhar();sugerir();if(ui.aberto)campo.focus()};chips.appendChild(mais);painel.hidden=!ui.aberto};
    campo.oninput=function(){var t=campo.value,c=Math.max(t.lastIndexOf(","),t.lastIndexOf(";"));aviso.textContent="";
      if(c>=0){var resta=escrever(t.slice(0,c));campo.value=(resta?resta+", ":"")+t.slice(c+1)}
      if(/^\s/.test(campo.value))campo.value=campo.value.replace(/^\s+/,"");   /* o espaço depois da vírgula */
      ui.texto=campo.value;sugerir();if(o.digitou)o.digitou()};
    /* o ✓ do teclado só tira o foco: marca também, menos quando o que está escrito é o começo de alguém que já existe (a sugestão está na tela) */
    campo.onblur=function(){setTimeout(function(){if(campo.isConnected&&document.activeElement!==campo&&!NUCLEO.memPessoaSugerir(lista,sel,campo.value,1).achados.length)confirmar()},250)};
    campo.onkeydown=function(e){if(e.key!=="Enter")return;e.preventDefault();confirmar()};   /* Enter não envia o formulário */
    desenhar();sugerir();var raiz=h("div",{class:"mm-pes"},chips,painel,aviso);raiz.pesConfirmar=confirmar;return raiz}
