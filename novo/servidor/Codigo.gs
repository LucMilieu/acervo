/* Servidor do Acervo vivo (versão nova). Cole em uma planilha NOVA: Extensões > Apps Script.
 * 1. Rode a função preparar() uma vez. Ela cria as abas, a pasta de fotos e a senha do app.
 * 2. Em Configurações do projeto > Propriedades do script, veja SENHA e crie PLANTNET com a chave do Pl@ntNet.
 * 3. Implantar > Nova implantação > App da Web: executar como você, acesso "Qualquer pessoa".
 * Nenhuma senha ou chave fica escrita neste arquivo. */
var CAB_P=['uid','rev','Código','Família','Nome','Certeza','Conferido','Lugar','Coleção','Município','Origem','Coletores','Coleta','Data','Entrada','Código antigo','Viva','Nota','json'];
var CAB_E=['uid','rev','Planta','Data','O que aconteceu','Quem','Nota','json'];
function props_(){return PropertiesService.getScriptProperties();}
function preparar(){
  var p=props_(),s=SpreadsheetApp.getActiveSpreadsheet();
  [['Plantas',CAB_P],['Eventos',CAB_E]].forEach(function(x){if(!s.getSheetByName(x[0])){var a=s.insertSheet(x[0]);a.getRange(1,1,1,x[1].length).setValues([x[1]]).setFontWeight('bold');a.setFrozenRows(1);}});
  if(!p.getProperty('SENHA'))p.setProperty('SENHA',Utilities.getUuid().replace(/-/g,'').slice(0,20));
  if(!p.getProperty('PASTA'))p.setProperty('PASTA',DriveApp.createFolder('Acervo vivo, fotos').getId());
  if(!p.getProperty('NUMERO'))p.setProperty('NUMERO','1000');
  if(!p.getProperty('REV'))p.setProperty('REV','0');
}
function doGet(){return sai_({ok:true,app:'acervo-vivo'});}
function sai_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
  try{
    var d=JSON.parse(e.postData.contents),s=props_().getProperty('SENHA');
    if(!s||d.token!==s)return sai_({ok:false,erro:'Senha do app incorreta.'});
    var f={oi:oi_,reservar:comTrava_(reservar_),trocar:comTrava_(trocar_),foto:foto_,verfoto:verfoto_,plantnet:plantnet_}[d.acao];
    if(!f)return sai_({ok:false,erro:'Pedido desconhecido.'});
    var r=f(d);r.ok=true;return sai_(r);
  }catch(x){return sai_({ok:false,erro:String(x.message||x)});}
}
function comTrava_(f){return function(d){var t=LockService.getScriptLock();if(!t.tryLock(25000))throw Error('O servidor está ocupado. O app tenta de novo sozinho.');try{var r=f(d);SpreadsheetApp.flush();return r;}finally{t.releaseLock();}};}
function oi_(){return {plantnet:!!props_().getProperty('PLANTNET')};}
/* Reserva números: cada celular pode numerar sem internet e nenhum número se repete. */
function reservar_(d){var p=props_(),n=Math.min(100,Math.max(1,Number(d.quantos)||30)),a=Number(p.getProperty('NUMERO')||1000);p.setProperty('NUMERO',String(a+n));return {de:a+1,ate:a+n};}
function limpo_(v){v=v==null?'':String(v);return /^[=+\-@]/.test(v)?"'"+v:v;}
function linhaP_(p,r){var c=p.num?String(p.num)+(p.sub||''):'';return [p.uid,r,c,p.fam,p.nome,p.qual,p.conf===true?'Sim':p.conf===false?'Falta':'',p.lugar,p.colecao,p.mun,p.origem,(p.coletores||[]).join('; '),p.coleta,p.data,p.entrada,p.antigo,p.viva===false?'Não':'Sim',p.nota].map(function(v,i){return i===1?v:limpo_(v);}).concat([JSON.stringify(p)]);}
function linhaE_(e,r){return [e.uid,r,e.planta,e.data,e.tipo,e.por,e.nota].map(function(v,i){return i===1?v:limpo_(v);}).concat([JSON.stringify(e)]);}
function trocar_(d){
  var s=SpreadsheetApp.getActiveSpreadsheet(),p=props_(),rev=Number(p.getProperty('REV')||0),desde=Number(d.desde)||0,sai={plantas:[],eventos:[],mais:false};
  var abas=[['Plantas','plantas',CAB_P,linhaP_,true],['Eventos','eventos',CAB_E,linhaE_,false]],todas=[];
  abas.forEach(function(x){
    var a=s.getSheetByName(x[0]),n=a.getLastRow()-1,L=x[2].length,v=n>0?a.getRange(2,1,n,L).getValues():[],ix={},novas=[];
    var donos={};v.forEach(function(l,i){ix[l[0]]=i;if(x[4]){var j=JSON.parse(l[L-1]);if(j.num)donos[j.num+'|'+(j.sub||'')]=j.uid;}});
    (d[x[1]]||[]).forEach(function(o){
      if(!o||!/^[\w-]{8,64}$/.test(o.uid||''))return;var i=ix[o.uid],f=o;
      if(i!=null){var at=JSON.parse(v[i][L-1]);if(!x[4])return; /* evento é imutável: reenvio não duplica */
        var muda=false;f=at;f._t=f._t||{};for(var k in o._t||{})if((o._t[k]||0)>(f._t[k]||0)){f[k]=o[k];f._t[k]=o._t[k];muda=true;}if(!muda)return;}
      /* Dois celulares dividiram a mesma planta sem internet: a segunda muda leva a próxima letra livre e pede etiqueta nova. */
      if(x[4]&&f.num){var ch=function(){return f.num+'|'+(f.sub||'');},c=66;if(donos[ch()]&&donos[ch()]!==f.uid){while(donos[f.num+'|'+String.fromCharCode(c)])c++;if(c>90)throw Error('O número '+f.num+' já tem mudas até Z.');f.sub=String.fromCharCode(c);f.etq=false;f._t=f._t||{};f._t.sub=f._t.etq=Date.now();}donos[ch()]=f.uid;}
      if(JSON.stringify(f).length>45000)delete f.pn;
      var li=x[3](f,++rev);if(li[L-1].length>49000)throw Error('Uma ficha ficou grande demais para a planilha.');
      if(i!=null){v[i]=li;if(i<n)a.getRange(i+2,1,1,L).setValues([li]);else novas[i-n]=li;}else{ix[o.uid]=v.length;v.push(li);novas.push(li);}
    });
    if(novas.length)a.getRange(n+2,1,novas.length,L).setValues(novas);
    v.forEach(function(l){if(Number(l[1])>desde)todas.push([Number(l[1]),x[1],l[L-1]]);});
  });
  p.setProperty('REV',String(rev));todas.sort(function(a,b){return a[0]-b[0];});
  var c=todas.slice(0,400);c.forEach(function(x){sai[x[1]].push(JSON.parse(x[2]));});sai.mais=todas.length>c.length;sai.agora=c.length?c[c.length-1][0]:Math.max(desde,rev);return sai;
}
function pasta_(){return DriveApp.getFolderById(props_().getProperty('PASTA'));}
function id_(x){if(!/^[\w-]{8,64}$/.test(x||''))throw Error('Foto inválida.');return x;}
function foto_(d){var n=id_(d.id),t=/^(image\/(jpeg|png|webp)|audio\/[\w.+-]+)$/.test(d.tipo||'')?d.tipo:'image/jpeg',p=pasta_();if(p.getFilesByName(n).hasNext())return {};p.createFile(Utilities.newBlob(Utilities.base64Decode(d.b64),t,n));return {};}
function verfoto_(d){var f=pasta_().getFilesByName(id_(d.id));if(!f.hasNext())throw Error('Foto ainda não enviada.');var b=f.next().getBlob();return {tipo:b.getContentType(),b64:Utilities.base64Encode(b.getBytes())};}
/* A chave do Pl@ntNet fica só aqui. */
function plantnet_(d){
  var k=props_().getProperty('PLANTNET');if(!k)throw Error('Falta a chave do Pl@ntNet no servidor.');
  var fs=(d.fotos||[]).slice(0,5);if(!fs.length)throw Error('Nenhuma foto para enviar.');
  var B='acervo'+Utilities.getUuid().replace(/-/g,''),c=[],txt=function(s){c=c.concat(Utilities.newBlob(s).getBytes());};
  fs.forEach(function(f){var o=['leaf','flower','fruit','bark','auto'].indexOf(f.orgao)<0?'auto':f.orgao;txt('--'+B+'\r\nContent-Disposition: form-data; name="organs"\r\n\r\n'+o+'\r\n');});
  fs.forEach(function(f,i){txt('--'+B+'\r\nContent-Disposition: form-data; name="images"; filename="foto'+i+'.jpg"\r\nContent-Type: image/jpeg\r\n\r\n');c=c.concat(Utilities.base64Decode(f.b64));txt('\r\n');});
  txt('--'+B+'--\r\n');
  var r=UrlFetchApp.fetch('https://my-api.plantnet.org/v2/identify/all?include-related-images=true&no-reject=true&nb-results=10&lang=pt&api-key='+encodeURIComponent(k),{method:'post',contentType:'multipart/form-data; boundary='+B,payload:c,muteHttpExceptions:true}),q=r.getResponseCode();
  if(q===404)return {resposta:{results:[]}};
  if(q===429)throw Error('O limite de hoje do Pl@ntNet acabou. Amanhã volta.');
  if(q===401||q===403)throw Error('O Pl@ntNet recusou a chave do Jardim.');
  if(q!==200)throw Error('O Pl@ntNet não respondeu agora ('+q+').');
  var j=JSON.parse(r.getContentText());
  return {resposta:{remainingIdentificationRequests:j.remainingIdentificationRequests,results:(j.results||[]).map(function(x){var s=x.species||{};return {score:x.score,species:{scientificNameWithoutAuthor:s.scientificNameWithoutAuthor,family:{scientificNameWithoutAuthor:(s.family||{}).scientificNameWithoutAuthor},commonNames:(s.commonNames||[]).slice(0,2)},images:(x.images||[]).slice(0,6).map(function(i){return {organ:i.organ,url:{m:(i.url||{}).m},citation:i.citation||[i.author,i.license].filter(String).join(', ')};})};})}};
}
