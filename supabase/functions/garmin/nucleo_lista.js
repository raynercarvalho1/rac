// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function norm(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  function chaveProduto(t){return norm(t).replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim()}
  var NOTA_CAIXA=/^(?:[-*•·]\s*)?(\[[ xX]?\]|[☐☑✅✓✔◦○◯⚪])\s*/;
  function notaLista(texto){
    var ls=[],emenda=[],ant="";   /* emenda: a linha vem colada em outra de texto solto, sem linha em branco no meio */
    String(texto||"").replace(/\r/g,"").split("\n").forEach(function(l){l=l.replace(/\u00a0/g," ").trim();if(l){emenda.push(ls.length>1&&!!ant&&!NOTA_CAIXA.test(ant));ls.push(l)}ant=l});
    var
      caixas=ls.some(function(l){return /^(?:[-*•·]\s*)?(?:\[[ xX]?\]|[☐☑◦○◯⚪])/.test(l)}),titulo=/\blista de compras\b/.test(norm(ls[0])),secao="",por={},out=[];
    ls.forEach(function(l,i){
      var m=NOTA_CAIXA.exec(l),t=(m?l.slice(m[0].length):l.replace(/^[-*•·]\s*/,"")).trim(),feito=!!m&&/[xX☑✅✓✔]/.test(m[1]);
      if(i===0&&titulo)return;
      if(!m&&(caixas||/:$/.test(t)||/^(demais itens|outros|outros itens|outras coisas)$/.test(norm(t)))){if(!caixas||NOTA_CAIXA.test(ls[i+1]||""))secao=!caixas||/:$/.test(t)||(!emenda[i]&&!/^\d/.test(t))?t.replace(/:$/,"").trim().slice(0,60):"";return}
      var k=chaveProduto(t)||norm(t);if(!k)return;   /* só emoji também é item */
      /* o mesmo item duas vezes na nota: vale o que ainda falta comprar */
      if(por[k]){if(!feito&&por[k].feito){por[k].feito=false;por[k].secao=secao}return}
      por[k]={chave:k.slice(0,200),item:t.slice(0,200),secao:secao,feito:feito,ordem:out.length};out.push(por[k])});
    return {valida:titulo&&(caixas||out.length>0),itens:out}}
  function notaEspera(id,estoqueAuto,liberados){var m=estoqueAuto||{};return (liberados||[]).indexOf(id)<0&&Object.keys(m).some(function(k){return !!m[k]&&m[k].id===id})}
  function notaFalta(texto,soltos,estoqueAuto,liberados){var n=notaLista(texto),tem={},out=[];if(!n.valida)return {valida:false,itens:[]};
    var ch=function(t){return (chaveProduto(t)||norm(t)).slice(0,200)};n.itens.forEach(function(i){if(!i.feito)tem["k"+i.chave]=1});
    (soltos||[]).forEach(function(x){if(!x||!x.item||notaEspera(x.id,estoqueAuto,liberados))return;
      var so=String(x.item).replace(/\s+/g," ").trim(),t=(so+(x.qtd?" "+String(x.qtd).replace(/\s+/g," ").trim():"")).slice(0,200),a="k"+ch(so),b="k"+ch(t);
      if(!so||b==="k"||tem[a]||tem[b])return;tem[a]=tem[b]=1;out.push(t)});
    return {valida:true,itens:out}}
export { notaLista, notaFalta };
