// GERADO de nucleo.js por scripts/nucleo_servidor.mjs. Não edite aqui: mude o núcleo e rode o script.
/* eslint-disable */
// deno-lint-ignore-file
// @ts-nocheck
  function memExifInicio(v,n){var p,mk,len;
    if(n>=4&&v.getUint16(0)===0xFFD8){p=2;while(p+4<=n){if(v.getUint8(p)!==0xFF)return -1;mk=v.getUint8(p+1);len=v.getUint16(p+2);if(mk===0xD9||mk===0xDA)return -1;
        if(mk===0xE1&&p+10<=n&&v.getUint32(p+4)===0x45786966)return p+10;p+=2+len}return -1}
    if(n>=12&&v.getUint32(4)===0x66747970)for(p=8;p+14<=n;p++)if(v.getUint8(p)===0x45&&v.getUint32(p)===0x45786966&&v.getUint16(p+4)===0){mk=v.getUint32(p+6);if(mk===0x4D4D002A||mk===0x49492A00)return p+6}
    return -1}
  function memExif(buf){
    try{if(!buf||!buf.byteLength)return null;var v=new DataView(buf),n=v.byteLength,t=memExifInicio(v,n);if(t<0)return null;var le=v.getUint16(t)===0x4949;
      var u16=function(o){return v.getUint16(t+o,le)},u32=function(o){return v.getUint32(t+o,le)};
      var ler=function(ifd,tag){var k=u16(ifd);for(var i=0;i<k;i++){var e=ifd+2+i*12;if(u16(e)===tag)return e}return -1};
      var texto=function(e){var c=u32(e+4),o=c>4?u32(e+8):e+8,s="";for(var i=0;i<c&&t+o+i<n;i++){var ch=v.getUint8(t+o+i);if(!ch)break;s+=String.fromCharCode(ch)}return s};
      var ifd0=u32(4),r={data:null,lat:null,lon:null};
      try{var ex=ler(ifd0,0x8769),e=-1;if(ex>=0)e=ler(u32(ex+8),0x9003);if(e<0)e=ler(ifd0,0x0132);
        var m=e<0?null:/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(texto(e));if(m&&+m[1]>=1900&&+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=new Date(Date.UTC(+m[1],+m[2],0)).getUTCDate()&&+m[4]<24&&+m[5]<60&&+m[6]<60)r.data=m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+m[6]}catch(x){}
      try{var g=ler(ifd0,0x8825);if(g>=0){g=u32(g+8);
        var graus=function(tag,ref,neg){var a=ler(g,tag),b=ler(g,ref);if(a<0||b<0||u16(a+2)!==5||u32(a+4)!==3)return null;var o=u32(a+8),q=[0,1,2].map(function(i){var d=u32(o+i*8+4);return d?u32(o+i*8)/d:(i===2?0:NaN)}),x=q[0]+q[1]/60+q[2]/3600;return isFinite(x)?Math.round((texto(b).charAt(0).toUpperCase()===neg?-x:x)*1e6)/1e6:null};
        var la=graus(2,1,"S"),lo=graus(4,3,"W");if(la!==null&&lo!==null&&Math.abs(la)<=90&&Math.abs(lo)<=180&&!(la===0&&lo===0)){r.lat=la;r.lon=lo}}}catch(x2){}
      return r.data||r.lat!==null?r:null}catch(e3){return null}}
export { memExif };
