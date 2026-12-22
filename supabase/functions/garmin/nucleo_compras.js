// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function norm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  var AL_PLATAFORMAS={ifood:"iFood","99food":"99Food",direto:"Direto no estabelecimento",outro:"Outro"};
  function alModo(p){var m=String((p||{}).modo||""),pl=String((p||{}).plataforma||"");return m==="delivery"||(!m&&(pl==="ifood"||pl==="99food"))?"delivery":"restaurante"}
  var AL_ABREV={refri:"refrigerante",refrig:"refrigerante",trad:"tradicional",integ:"integral",desn:"desnatado",choc:"chocolate",bisc:"biscoito",qj:"queijo",mus:"mussarela",mussar:"mussarela",
    pres:"presunto",fgo:"frango",frgo:"frango",cong:"congelado",min:"mineral",ling:"linguica",semidesnatado:"semidesnatado"};
  var AL_PARADA=/^(de|da|do|das|dos|com|c|e|un|und|unid|unidade|unidades|kg|g|gr|l|lt|ml)$/;
  var AL_VERSOES=["zero","diet","light","sem acucar","sem lactose","zero lactose","integral","desnatado","semidesnatado","sem gluten","organico","congelado","resfriado","fatiado","descafeinado","lata","pet","garrafa","long neck","retornavel","sem sal"];
  var AL_VERSOES_FRACAS={tradicional:1,original:1};
  function alTamanho(nome){var t=norm(nome).replace(/(\d),(\d)/g,"$1.$2"),re=/(\d+(?:\.\d+)?)\s*(litros?|lts?|l|ml|kgs?|quilos?|gramas?|grs?|g)(?![a-z])/g,m,v=null,ok=true;
    while((m=re.exec(t))){var n=parseFloat(m[1]),u=m[2],x=/^(ml)$/.test(u)?{ml:n}:/^(litros?|lts?|l)$/.test(u)?{ml:n*1000}:/^(kgs?|quilos?)$/.test(u)?{g:n*1000}:{g:n};
      x.ml!=null&&(x.ml=Math.round(x.ml*1000)/1000);x.g!=null&&(x.g=Math.round(x.g*1000)/1000);
      if(v&&(v.ml!==x.ml||v.g!==x.g))ok=false;v=x}
    return ok?v:null}
  function alProdutoInfo(nome){var base=norm(nome).replace(/(\d),(\d)/g,"$1.$2"),tam=alTamanho(nome);
    var semTam=base.replace(/(\d+(?:\.\d+)?)\s*(litros?|lts?|l|ml|kgs?|quilos?|gramas?|grs?|g)(?![a-z])/g," ");
    var pal=semTam.replace(/[^a-z0-9.]+/g," ").split(" ").map(function(w){w=w.replace(/^\.+|\.+$/g,"");return AL_ABREV[w]||w}).filter(function(w){return w&&!AL_PARADA.test(w)});
    var txt=" "+pal.join(" ")+" ",ver=AL_VERSOES.filter(function(v){return txt.indexOf(" "+v+" ")>=0}).sort(),fracas=pal.filter(function(w){return AL_VERSOES_FRACAS[w]});
    var tamTxt=tam?(tam.ml!=null?tam.ml+"ml":tam.g+"g"):"";
    return {palavras:pal,tamanho:tam,versoes:ver,fracas:fracas,numeros:pal.filter(function(w){return /\d/.test(w)}).sort(),
      chave:pal.slice().sort().join(" ")+(tamTxt?" "+tamTxt:""),colado:pal.join("")+tamTxt}}
  function alChaveProduto(nome){return alProdutoInfo(nome).chave}
  var CO_LOJAS={amazon:"Amazon",mercadolivre:"Mercado Livre",shopee:"Shopee",magalu:"Magazine Luiza",outra:"Outra loja"};
  var CO_CAT_PALAVRAS=[["Pet",/bravecto|nexgard|simparic|credeli|ra[cç][aã]o|petisco|antipulga|vermifug|coleira|areia (?:sanit|higi)|\bpet\b(?!\s*\d+\s*(?:ml|l|litros?)\b)|\bcaes\b|\bcaes\b|gatos?\b/],["Bebê",/fralda|pampers|huggies|\bnan\b|aptamil|mamadeira|chupeta|len[cç]o umedecido|bebe\b/],
    ["Saúde e farmácia",/vitamina|suplemento|medicament|dipirona|paracetamol|ibuprofeno|termometro|curativo|whey|creatina/],["Higiene e beleza",/shampoo|condicionador|sabonete|desodorante|creme dental|escova de dente|perfume|protetor solar|hidratante/],
    ["Eletrônicos",/fone|cabo usb|carregador|celular|smartphone|notebook|tablet|kindle|echo|alexa|mouse|teclado|monitor|ssd|hd externo|pilha|bateria|smartwatch|hdmi/],
    ["Livros e papelaria",/livro|caderno|caneta|papel a4|agenda|lapis|marca texto/],["Veículos",/oleo de motor|lubrificante|pneu|palheta|automotiv|capacete|moto\b/],
    ["Casa",/panela|toalha|lencol|travesseiro|organizador|lampada|ferramenta|cozinha|limpeza|detergente|vassoura|aspirador|cafeteira|filtro de agua|limpador|desinfetante|amaciante/],
    ["Vestuário",/camiseta|camisa|calca|tenis|bermuda|meia|cueca|vestido|jaqueta/],["Alimentação",/cafe |capsula|chocolate|biscoito|azeite|arroz|feijao|leite|cerveja|refrigerante|coca-cola|milho|ketchup|maionese/]];
  function coCategoria(desc){var n=" "+norm(desc)+" ";for(var i=0;i<CO_CAT_PALAVRAS.length;i++)if(CO_CAT_PALAVRAS[i][1].test(n))return CO_CAT_PALAVRAS[i][0];return "Outros"}
  function coNumeroPedido(n){return String(n||"").toUpperCase().replace(/[^A-Z0-9]/g,"").replace(/^0+(?=.)/,"")}
  function coRegra(c){c=c||{};var k=coClassificar(c),tot=+c.total_pago,
      o={conta:false,valor:0,motivo:"conta",tratamento:k.tratamento,situacao:k.situacao,excluido:0,referencia:k.valor_referencia||0,pendente:k.valor_pendente||0,categoria:k.categoria||null,avisos:k.avisos||[]};
    if(!c.data){o.motivo="sem_data";return o}
    if(c.total_pago==null||c.total_pago===""||!isFinite(tot)){o.motivo="sem_valor";return o}
    if(k.situacao==="cancelada"){o.motivo="cancelada";o.excluido=tot;return o}
    if(c.fora_das_contas){o.motivo="fora_das_contas";o.excluido=tot;return o}
    if(k.tratamento==="outro_modulo"){o.motivo="outro_modulo";o.excluido=tot;return o}
    if(k.tratamento==="pendente"){o.motivo="pendente";o.excluido=k.valor_pendente;return o}
    if(k.tratamento==="referencia_historica"){o.motivo="referencia_historica";o.excluido=k.valor_referencia;return o}
    o.conta=true;o.valor=k.tratamento==="despesa"?tot:k.valor_despesa;return o}
  function coDescontos(c){c=c||{};var ger=amR2(Math.max(0,+c.desconto||0)),id=0,bruto=0,liq=0;
    (c.itens||[]).forEach(function(i){i=i||{};var d=Math.max(0,+i.desconto||0),t=+i.total||0;id+=d;bruto+=t;liq+=t-d});id=amR2(id);
    if(!(id>0))return {geral:ger,itens:0,total:ger,modo:"sem_itens"};
    var sub=c.subtotal==null||c.subtotal===""?NaN:+c.subtotal,m=null;
    if(isFinite(sub)){if(Math.abs(sub-bruto)<=0.02&&ger>=id-0.02)m="contemplado";else if(Math.abs(sub-liq)<=0.02)m="somado"}
    if(m==="somado")return {geral:ger,itens:id,total:amR2(ger+id),modo:m};
    if(m==="contemplado")return {geral:amR2(Math.max(0,ger-id)),itens:id,total:ger,modo:m};
    var tot=Math.max(ger,id);return {geral:amR2(tot-id),itens:id,total:amR2(tot),modo:"incerto"}}
  function coLojaDe(c){c=c||{};return c.vendedor&&c.loja==="outra"?c.vendedor:(CO_LOJAS[c.loja]||c.loja)}
  function coCategoriaItem(i){i=i||{};var k=String(i.categoria==null?"":i.categoria).trim();return k||coCategoria(i.descricao||"")}
  function coAjZero(){return {total:0,frete:0,taxas:0,desconto_geral:0,outros:0,detalhe:{item_cancelado:0,item_sem_nome:0,sem_itens:0,nao_explicado:0}}}
  function coPedidoPartes(c,r){c=c||{};r=r||coRegra(c);
    var hist=r.tratamento==="despesa_digital"||r.tratamento==="misto",nat=coNatureza(c),itens=[],soma=0,canc=0,semNome=0;
    (c.itens||[]).forEach(function(i){i=i||{};var k=alChaveProduto(i.descricao),v,cancelado=norm(i.status_norm||i.situacao||"")==="cancelado";
      if(hist){var x=coItemHist(i,nat);if(x.destino!=="digital")return;v=x.v}else{v=coItemTotal(i);if(cancelado){if(v>0)canc+=v;return}}
      if(!k){if(v>0)semNome+=v;return}
      itens.push({chave:k,nome:i.descricao,qtd:+i.qtd>0?+i.qtd:1,v:v,cat:hist?CO_CAT_DIGITAL:coCategoriaItem(i)});soma=amR2(soma+v)});
    var aj=coAjZero(),fr=0,tx=0,dg=0;aj.total=amR2(r.valor-soma);
    if(!hist){fr=amR2(Math.max(0,+c.frete||0));tx=amR2(Math.max(0,+c.taxas||0));dg=0-coDescontos(c).geral}
    aj.frete=fr;aj.taxas=tx;aj.desconto_geral=dg;aj.outros=amR2(aj.total-fr-tx-dg);
    var d=aj.detalhe,sobra=aj.outros,a;
    if(sobra>0&&canc>0){a=Math.min(sobra,amR2(canc));d.item_cancelado=a;sobra=amR2(sobra-a)}
    if(sobra>0&&semNome>0){a=Math.min(sobra,amR2(semNome));d.item_sem_nome=a;sobra=amR2(sobra-a)}
    if(sobra>0&&!itens.length)d.sem_itens=sobra;else d.nao_explicado=sobra;
    return {itens:itens,aj:aj}}
  function coDeBanco(r){r=r||{};var c={},n=function(v){return v==null||v===""||!isFinite(+v)?null:+v};
    Object.keys(r).forEach(function(k){if(k!=="compras_online_itens")c[k]=r[k]});
    ["subtotal","desconto","frete","taxas","total_pago","impostos_info","recorrencia_meses"].forEach(function(k){if(k in r)c[k]=n(r[k])});
    var its=r.compras_online_itens||r.itens;
    if(its)c.itens=its.slice().sort(function(a,b){return (a.ordem||0)-(b.ordem||0)}).map(function(i){return {id:i.id,descricao:i.descricao,codigo:i.codigo,qtd:n(i.qtd),unitario:n(i.unitario),total:n(i.total),desconto:n(i.desconto)||0,
      categoria:i.categoria,imagem_path:i.imagem_path,natureza:i.natureza==null?null:i.natureza,total_linha:n(i.total_linha),situacao:i.situacao==null?null:i.situacao}});
    return c}
  function coItemTotal(i){i=i||{};var q=+i.qtd>0?+i.qtd:1,b=0;
    if(i.total!=null&&i.total!==""&&isFinite(+i.total))b=+i.total;else if(i.unitario!=null&&i.unitario!==""&&isFinite(+i.unitario))b=+i.unitario*q;
    return amR2(b-(+i.desconto||0))}
  var CO_CANAIS={amazon:"Amazon",shopee:"Shopee",mercado_livre:"Mercado Livre",outro_marketplace:"Outro marketplace",presencial:"Loja presencial"};
  var CO_LOJA_CANAL={amazon:"amazon",shopee:"shopee",mercadolivre:"mercado_livre",magalu:"outro_marketplace",outra:"outro_marketplace"};
  var CO_CAT_DIGITAL="Compras online · Digital";
  function coCanalDe(c){c=c||{};if(CO_CANAIS[c.canal])return c.canal;return CO_LOJA_CANAL[c.loja]||"outro_marketplace"}
  function coSegmentoDe(c){c=c||{};var e=c.segmento==null?"":norm(c.segmento).trim();if(e)return e==="supermercado"||e==="combustivel"?e:null;if(c.canal!=="presencial")return null;
    var k=norm(c.categoria||"").trim();return /^(supermercado|mercado)$/.test(k)?"supermercado":/^(combustivel|combustiveis|abastecimento)$/.test(k)?"combustivel":null}
  function coModuloDestino(c){var s=coSegmentoDe(c);return s==="supermercado"?"mercado":s==="combustivel"?"veiculos":"compras"}
  function amR2(x){return Math.round(x*100)/100}
  var CO_STATUS_EFETIVO={concluido:1,efetivado:1,efetivada:1,enviado:1,enviada:1,entregue:1,delivered:1,shipped:1,closed:1};
  function coSituacao(c){c=c||{};var s=norm(c.status_norm||c.status||"").trim();
    if(s==="cancelado"||s==="cancelada")return "cancelada";
    if(s==="autorizado"||s==="autorizada"||s==="authorized"||s==="desconhecido")return "pendente";
    if(c.historico===true||c.origem==="historico_amazon")return CO_STATUS_EFETIVO[s]?"efetiva":"pendente";
    return "efetiva"}
  function coNatureza(c){c=c||{};return c.natureza==="digital"||c.natureza==="fisica"?c.natureza:null}
  function coItemHist(i,nat){i=i||{};var n=i.natureza||nat,v=+(i.total_linha!=null?i.total_linha:i.total)||0,st=norm(i.status_norm||i.situacao||""),d;
    if(st==="cancelado")d="cancelado";else if(n==="digital")d=st==="autorizado"||st==="desconhecido"?"pendente":"digital";else if(n==="fisica")d="referencia";else d="indefinido";
    return {destino:d,v:v}}
  function coClassificar(c){c=c||{};var canal=coCanalDe(c),total=+c.total_pago,av=[],hist=c.historico===true||c.origem==="historico_amazon",
      nat=coNatureza(c),mod=coModuloDestino(c),sit=coSituacao(c);if(!isFinite(total))total=0;
    var o={canal:canal,modulo:mod,historico:hist,natureza:nat,situacao:sit,tratamento:"despesa",valor_despesa:total,valor_referencia:0,valor_pendente:0,categoria:null,avisos:av};
    if(mod!=="compras"){o.tratamento="outro_modulo";o.valor_despesa=0;av.push("Este registro pertence ao módulo "+(mod==="mercado"?"Mercado":"Veículos")+", não a Compras.");return o}
    if(sit==="cancelada"){o.tratamento="cancelado";o.valor_despesa=0;return o}
    if(hist&&canal==="amazon"){var dig=0,ref=0,ind=0,aut=0;
      /* item cancelado fica fora; item AUTORIZADO ou DESCONHECIDO (digital) é pendente mesmo dentro de pedido concluído: o valor dele não é despesa até ser efetivado.
         Físico autorizado ou desconhecido continua só referência (físico histórico nunca é despesa). O banco grava a situação do item em "situacao" (o importador, em "status_norm"). */
      (c.itens||[]).forEach(function(i){var x=coItemHist(i,nat);
        if(x.destino==="digital")dig+=x.v;else if(x.destino==="pendente")aut+=x.v;else if(x.destino==="referencia")ref+=x.v;else if(x.destino==="indefinido")ind+=x.v});
      if(!(dig+ref+ind+aut>0)){if(nat==="digital")dig=total;else if(nat==="fisica")ref=total;else ind=total}
      if(ind>0)av.push("Natureza (física ou digital) não identificada: fica só como referência até ser revisada.");
      o.valor_referencia=amR2(ref+ind);
      if(sit==="pendente"){o.valor_pendente=amR2(dig+aut);o.valor_despesa=0;av.push("Pedido autorizado ou com status desconhecido: fora das despesas até ser efetivado.")}
      else{o.valor_despesa=amR2(dig);if(aut>0){o.valor_pendente=amR2(aut);av.push("Item autorizado ou desconhecido em pedido concluído: o valor dele fica pendente, fora das despesas, até ser efetivado.")}}
      o.tratamento=o.valor_despesa>0&&o.valor_referencia>0?"misto":o.valor_despesa>0?"despesa_digital":o.valor_pendente>0?"pendente":"referencia_historica";if(dig>0)o.categoria=CO_CAT_DIGITAL;return o}
    if(sit==="pendente"){o.tratamento="pendente";o.valor_pendente=total;o.valor_despesa=0;av.push("Pedido autorizado ou com status desconhecido: fora das despesas até ser efetivado.")}
    return o}
  var MK_CATEGORIAS=["Mercearia","Padaria","Açougue/Frios","Hortifruti","Chocolates/Doces","Bebidas","Limpeza","Higiene Pessoal","Peixaria","Casa/Utilidades","Bebê/Infantil","Farmácia"];
  var MK_CAT_ANTIGAS={"limpeza/descartaveis":"Limpeza","descartaveis":"Limpeza","bebe":"Bebê/Infantil","infantil":"Bebê/Infantil"};
  function mkCatOficial(c){var t=String(c==null?"":c).trim(),n=norm(t).replace(/\s*\/\s*/g,"/");if(!t)return t;
    for(var i=0;i<MK_CATEGORIAS.length;i++)if(norm(MK_CATEGORIAS[i])===n)return MK_CATEGORIAS[i];
    return MK_CAT_ANTIGAS[n]||t}
  var CU_CAT_ALIAS={"veiculos":"Automotivo","eletronicos":"Tecnologia","bebe":"Bebê/Infantil","casa":"Casa/Utilidades","saude e farmacia":"Saúde","higiene e beleza":"Higiene Pessoal"};
  function cuSemCidade(n){return String(n==null?"":n).replace(/\s*\(.*\)$/,"").trim()}
  function cuCat(c){var t=String(c==null?"":c).trim();if(!t)return "Sem categoria";return CU_CAT_ALIAS[norm(t)]||mkCatOficial(t)}
  function cuCanaisValidos(raw){var o={},n=raw&&raw.notas&&typeof raw.notas==="object"?raw.notas:{};
    Object.keys(n).slice(0,3000).forEach(function(k){var v=n[k]||{};if(v.canal!=="online"&&v.canal!=="presencial")return;var pl=v.plataforma==null?"":String(v.plataforma).trim().slice(0,40);if(/[<>]/.test(pl))pl="";o[k]={canal:v.canal,plataforma:v.canal==="online"&&pl?pl:null}});return o}
  function cuNotaChave(x){return x.nota||(x.data+"|"+x.mercado+"|"+(x.numero||""))}
  function cuDeNotas(linhas,canais){canais=canais||{};var g={},ord=[];
    (linhas||[]).forEach(function(x){var k=cuNotaChave(x),n=g[k];if(!n){n=g[k]={chave:k,data:x.data,mercado:x.mercado,numero:x.numero||null,pagamento:x.forma_pagamento||null,nota_id:x.nota_id||null,linhas:[]};ord.push(k)}n.linhas.push(x)});
    return ord.map(function(k){var n=g[k],o=canais[k]||{},cats={},tot=0,desc=0,on=o.canal==="online",pl=on&&o.plataforma?o.plataforma:null;
      var itens=n.linhas.map(function(x){var v=+x.valor_total||0,c=cuCat(x.categoria);tot+=v;desc+=+x.desconto||0;cats[c]=amR2((cats[c]||0)+v);
        return {nome:x.produto||x.descricao,qtd:+x.quantidade||0,unidade:x.unidade||null,valor:amR2(v),desconto:amR2(+x.desconto||0),categoria:c,sub:x.subcategoria||null,produto_chave:x.produto||x.descricao,unitario:+x.valor_unitario||0,item_id:x.id||null}});
      return {id:"nota:"+k,fonte:"nota",chave:k,nota_id:n.nota_id,data:n.data,mes:String(n.data).slice(0,7),emissor:n.mercado,estabelecimento:cuSemCidade(pl||n.mercado),plataforma:pl,vendedor:null,
        canal:on?"online":"presencial",canal_informado:!!o.canal,nota_abre:String(n.data)+"|"+String(n.mercado)+"|"+(n.numero||""),valor:amR2(tot),desconto:amR2(desc),n_itens:itens.length,categorias:cats,ajustes:0,aj:null,numero:n.numero,numero_nf:n.numero,pagamento:n.pagamento,itens:itens}})}
  function cuDeOnline(compras){var o={compras:[],fora:{}};
    (compras||[]).forEach(function(c){if(!c)return;var r=coRegra(c);
      if(!r.conta){var f=o.fora[r.motivo]||(o.fora[r.motivo]={n:0,valor:0});f.n++;f.valor=amR2(f.valor+(+r.excluido||0));return}
      var pt=coPedidoPartes(c,r),cats={},canal=coCanalDe(c),itens=pt.itens.map(function(i){var k=cuCat(i.cat);cats[k]=amR2((cats[k]||0)+i.v);return {nome:i.nome,qtd:i.qtd,unidade:null,valor:amR2(i.v),categoria:k,sub:null,produto_chave:i.chave}});
      o.compras.push({id:"online:"+c.id,fonte:"online",chave:c.id,data:c.data,mes:String(c.data).slice(0,7),emissor:c.emitente||null,estabelecimento:coLojaDe(c),plataforma:CO_LOJAS[c.loja]||null,vendedor:c.vendedor||null,
        canal:canal==="presencial"?"presencial":"online",canal_informado:true,canal_origem:canal,valor:r.valor,desconto:coDescontos(c).total,n_itens:itens.length,categorias:cats,ajustes:pt.aj.total,aj:pt.aj,
        numero:c.numero||null,numero_nf:c.numero_nf||null,pagamento:c.pagamento||null,itens:itens,tratamento:r.tratamento,situacao:r.situacao})});
    return o}
  function cuDeDelivery(pedidos){var o={compras:[],fora:{}};
    (pedidos||[]).forEach(function(p){if(!p||!p.data)return;var tot=+p.total_pago;if(!isFinite(tot)||tot<=0||p.total_pago==null){var f=o.fora.delivery_sem_valor||(o.fora.delivery_sem_valor={n:0,valor:0});f.n++;return}
      var modo=alModo(p),cat=modo==="delivery"?"Delivery":"Restaurante",pl=String(p.plataforma||""),app=pl==="ifood"||pl==="99food",cats={},soma=0,
        itens=(p.itens||[]).map(function(i){var v=amR2((+i.total||0)-(+i.desconto||0));soma=amR2(soma+v);cats[cat]=amR2((cats[cat]||0)+v);
          return {nome:i.descricao,qtd:+i.qtd>0?+i.qtd:1,unidade:null,valor:v,desconto:amR2(+i.desconto||0),categoria:cat,sub:null,produto_chave:i.descricao}}),
        aj={frete:amR2(+p.taxa_entrega||0),taxas:amR2(+p.taxa_servico||0),gorjeta:amR2(+p.gorjeta||0),desconto_geral:-amR2((+p.desconto_loja||0)+(+p.desconto_plataforma||0))};
      aj.total=amR2(tot-soma);aj.outros=amR2(aj.total-aj.frete-aj.taxas-aj.gorjeta-aj.desconto_geral);
      var est=app?(NUCLEO_AL_PLAT(pl)):cuSemCidade(p.estabelecimento);
      o.compras.push({id:"delivery:"+p.id,fonte:"delivery",chave:p.id,data:p.data,mes:String(p.data).slice(0,7),emissor:p.estabelecimento||null,estabelecimento:est,plataforma:app?est:null,vendedor:p.estabelecimento||null,
        canal:app?"online":"presencial",canal_informado:true,valor:amR2(tot),desconto:amR2((+p.desconto_loja||0)+(+p.desconto_plataforma||0)),n_itens:itens.length,categorias:cats,ajustes:aj.total,aj:aj,
        numero:p.numero||null,numero_nf:null,pagamento:p.pagamento||null,itens:itens,tratamento:"despesa",situacao:"",modo:modo})});
    return o}
  function NUCLEO_AL_PLAT(pl){return AL_PLATAFORMAS[pl]||pl}
  function cuUnificar(notas,online){online=online||{compras:[],fora:{}};var porData={},dup=[],fora={},compras=(notas||[]).slice(),cob=0;
    (notas||[]).forEach(function(n){(porData[n.data]=porData[n.data]||[]).push(n)});
    Object.keys(online.fora||{}).forEach(function(k){fora[k]={n:online.fora[k].n,valor:online.fora[k].valor}});
    online.compras.forEach(function(p){var cand=(porData[p.data]||[]).filter(function(n){return Math.abs(n.valor-p.valor)<=0.01}),
        forte=cand.filter(function(n){return p.numero_nf&&n.numero_nf&&coNumeroPedido(n.numero_nf)===coNumeroPedido(p.numero_nf)})[0];
      if(forte){dup.push({nivel:"forte",online:p.id,nota:forte.id,valor:p.valor,data:p.data});var f=fora.coberta_por_nota||(fora.coberta_por_nota={n:0,valor:0});f.n++;f.valor=amR2(f.valor+p.valor);cob=amR2(cob+p.valor);return}
      var q=p;if(cand.length){q=Object.assign({},p,{possivel_duplicata:cand[0].id});dup.push({nivel:"provavel",online:p.id,nota:cand[0].id,valor:p.valor,data:p.data})}
      compras.push(q)});
    compras.sort(function(a,b){return a.data<b.data?1:a.data>b.data?-1:(a.id<b.id?1:-1)});
    var tm=0,to=0,td=0;compras.forEach(function(c){if(c.fonte==="nota")tm=amR2(tm+c.valor);else if(c.fonte==="delivery")td=amR2(td+c.valor);else to=amR2(to+c.valor)});
    return {compras:compras,fora:fora,duplicidades:dup,totais:{notas:tm,online:to,delivery:td,total:amR2(tm+to+td),coberta:cob}}}
  function cuSemanaAviso(compras,hoje){
    function soma(de,ate){return (compras||[]).reduce(function(r,c){if(c.data>=de&&c.data<=ate){r.total=amR2(r.total+c.valor);r.n++}return r},{total:0,n:0})}
    function br(v){var p=Math.abs(v).toFixed(2).split(".");return (v<0?"-":"")+"R$ "+p[0].replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+p[1]}
    function menos(n){return new Date(Date.parse(hoje+"T12:00:00Z")-n*864e5).toISOString().slice(0,10)}
    var a=soma(menos(6),hoje),b=soma(menos(13),menos(7)),m=soma(hoje.slice(0,8)+"01",hoje);if(!a.n)return null;
    var d=amR2(a.total-b.total);
    return {semana:a,anterior:b,mes:m,titulo:"Compras da semana: "+br(a.total),
      corpo:a.n+(a.n===1?" compra":" compras")+". "+(b.n?(Math.abs(d)<0.01?"Igual à semana anterior. ":br(Math.abs(d))+(d>0?" a mais":" a menos")+" que na semana anterior. "):"")+"No mês: "+br(m.total)+"."}}
export { cuCanaisValidos, cuDeNotas, cuDeOnline, cuDeDelivery, cuUnificar, cuSemanaAviso, coDeBanco };
