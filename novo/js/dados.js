/* Plantas, histórias, numeração e troca com o servidor. Tudo é gravado primeiro no aparelho. */
import {ler,todos,por,tx,uid,hoje,hora,norm,b64,aviso} from './base.js';
import {sigla,aceito} from './nomes.js';
import {prepara} from './aparelho.js';
export let P=new Map(),E=[],CFG={};
const ouvintes=new Set();export const aoMudar=f=>ouvintes.add(f);const mudou=()=>ouvintes.forEach(f=>f());
export const LUGARES=['Quarentena','Viveiro de plantas','Estufa bromélias','Estufa aráceas','Jardim'];
export const COLECOES=['Conservação','Histórico-cultural'];
export const EQUIPE=[['Marcos de Freitas Mortara','MFM'],['Marcio de Melo Leodegario','MML'],['Lucas Gonçalves Ferreira','LGF']];
export const TIPOS={flor:['Deu flor','flower','lil'],fruto:['Deu fruto','fruit','ama'],lugar:['Mudou de lugar','move','ver'],divisao:['Dividi em mudas','split','ver'],visto:['Só passei para ver','eye','ped'],morte:['Morreu','dead','ped'],coleta:['Coletada','cam','ver'],entrada:['Entrou no Jardim','tag','ama'],nome:['Ganhou nome','search','lil'],origem:['Origem contada','book','ver'],conferido:['Nome conferido','check','lil']};
export async function abrir(){const [p,e,c]=await Promise.all([todos('plantas'),todos('eventos'),ler('meta','cfg')]);P=new Map(p.map(x=>[x.uid,x]));E=e;CFG=c||{};if(CFG.servidor)estado.fotos=(await todos('fotos')).filter(f=>f._sujo&&f.blob&&!f.exemplo).length;}
export async function salvaCfg(x){Object.assign(CFG,x);await por('meta','cfg',CFG);}
export const vivas=()=>[...P.values()].filter(p=>p.viva!==false&&!p.apagada);
export const codigo=p=>p.num?`${sigla(p.fam)} ${p.num}${p.sub?' '+p.sub:''}`:p.antigo||p.coleta||'Sem número';
export const nomeDe=p=>p.nome?(p.qual?p.nome.replace(/^(\S+) /,`$1 ${p.qual} `):p.nome.includes(' ')?p.nome:p.nome+' sp.'):p.fam||'Sem nome ainda';
export const partes=p=>[p.fotos?.length>0,!!p.num,!!p.nome,!!(p.origem||p.mun||p.lat!=null)];
/* Grava só os campos mudados, cada um com seu horário: dois celulares podem completar a mesma planta. */
export async function muda(id,campos,ev){
  const a=P.get(id)||{uid:id,_t:{},fotos:[],viva:true},t=Date.now(),n={...a,...campos,_t:{...a._t},_sujo:1};for(const k in campos)n._t[k]=t;
  const h=ev?{uid:uid(),planta:id,data:hoje(),hora:hora(),por:CFG.nome||'',_c:t,_sujo:1,...ev}:null;
  await tx(['plantas','eventos'],'readwrite',x=>{x.objectStore('plantas').put(n,id);if(h)x.objectStore('eventos').put(h,h.uid);});
  P.set(id,n);if(h)E.push(h);mudou();logo();return n;
}
export const historia=id=>E.filter(e=>e.planta===id&&!e.apagada).sort((a,b)=>b.data.localeCompare(a.data)||b._c-a._c);
/* Número de coleta: um contador por pessoa. */
export const proxColeta=()=>(CFG.ultima||0)+1;
export async function novaColeta(campos){const n=proxColeta();await salvaCfg({ultima:n});return muda(uid(),{coleta:`${CFG.sigla} ${n}`,coletores:[CFG.nome],data:hoje(),hora:hora(),etapa:'mata',...campos},{tipo:'coleta'});}
/* Número do Jardim: único e nunca reaproveitado. Com servidor, cada celular reserva um bloco e pode numerar sem internet. */
async function numero(){
  if(CFG.servidor){let b=(CFG.blocos||[]).filter(x=>x[0]<=x[1]);if(!b.length){await reservar();b=(CFG.blocos||[]).filter(x=>x[0]<=x[1]);}if(!b.length)throw Error('Os números reservados neste celular acabaram. Conecte à internet uma vez para reservar mais.');const n=b[0][0]++;await salvaCfg({blocos:b});return n;}
  const n=Math.max(CFG.ultimoNum||1000,...[...P.values()].map(p=>+p.num||0))+1;await salvaCfg({ultimoNum:n});return n;
}
async function reservar(){try{const r=await servidor('reservar',{quantos:30});await salvaCfg({blocos:[...(CFG.blocos||[]).filter(x=>x[0]<=x[1]),[r.de,r.ate]]});}catch{}}
export async function numerar(ids,campos={}){const f=[];for(const id of ids){const p=P.get(id);if(p.num){f.push(p);continue;}f.push(await muda(id,{num:await numero(),numLocal:!CFG.servidor,etapa:'jardim',entrada:hoje(),etq:false,...campos},{tipo:'entrada',nota:campos.lugar||p.lugar||''}));}return f;}
export async function dividir(id,n){const p=P.get(id),us=[...P.values()].filter(x=>x.num===p.num).map(x=>x.sub||'A'),f=[];let c=65;if(!p.sub)await muda(id,{sub:'A'});for(let i=0;i<n;i++){do c++;while(us.includes(String.fromCharCode(c)));if(c>90)throw Error('Esta planta já tem mudas de A a Z.');const {uid:_,_t,fotos,etq,sub,pn,...r}=p;f.push(await muda(uid(),{...r,sub:String.fromCharCode(c),mae:id,fotos:[...fotos],etq:false},{tipo:'entrada',nota:'Muda de '+codigo(p)}));}return f;}
export async function dizerNome(id,nome,fam,qual,extra={}){const p=P.get(id),h=p.pn?.res;let ac=p.pn&&!p.pn.exemplo&&h?{pos:h.findIndex(x=>x.nome===nome||aceito(x.nome)?.nome===nome),gen:h.slice(0,3).some(x=>x.nome.split(' ')[0]===nome.split(' ')[0])}:p.pnAcerto||null;
  return muda(id,{nome,fam,qual:qual||'',det:CFG.nome,detData:hoje(),conf:false,pnAcerto:ac,...extra},{tipo:'nome',nota:[p.nome?'Antes: '+nomeDe(p):'',nomeDe({nome,qual,fam})].filter(Boolean).join('. ')});}
export const acharNumero=t=>{t=norm(t).toUpperCase();const v=t.trim(),z=[...P.values()].find(p=>p.antigo&&norm(p.antigo).toUpperCase()===v);if(z)return z;let m=t.match(/MBORAYHU\.ORG\/(\d+)([A-Z])?/)||t.match(/^\s*(?:[A-Z]{3}[\s-]*)?(\d{4,6})\s*([A-Z])?\s*$/);if(m)return [...P.values()].find(p=>p.num===+m[1]&&(!m[2]||(p.sub||'A')===m[2]));return [...P.values()].find(p=>p.coleta&&p.coleta.replace(' ','')===t.replace(/\s/g,''));};
export const link=p=>`HTTPS://MBORAYHU.ORG/${p.num}${p.sub||''}`;
/* "Já temos essa?" */
export function temos(nome){if(!nome)return null;const g=nome.split(' ')[0],so=!nome.includes(' '),x=vivas().filter(p=>p.nome&&(so?p.nome.split(' ')[0]===g:p.nome===nome)&&p.etapa!=='mata'),m={};for(const p of x){const l=p.mun||'origem desconhecida';m[l]=(m[l]||0)+1;}return {n:x.length,muns:Object.entries(m).sort((a,b)=>b[1]-a[1]),x};}
export const conta=()=>{const m=new Map();for(const p of P.values())if(p.nome&&p.viva!==false)m.set(p.nome,(m.get(p.nome)||0)+1);return n=>m.get(n)||0;};
export const tarefas=()=>{const v=vivas();return {entrada:v.filter(p=>!p.num&&p.etapa==='mata'),nome:v.filter(p=>(p.num||p.antigo)&&!p.nome),origem:v.filter(p=>(p.num||p.antigo)&&!p.origem&&!p.mun&&p.lat==null&&!p.semOrigem),conferir:v.filter(p=>p.nome&&p.conf===false),numerar:v.filter(p=>!p.num&&p.antigo),etiqueta:v.filter(p=>p.num&&!p.etq)};};
/* Fotos: original comprimida + miniatura. */
export async function guardaFoto(blob,mini,x={}){const f={id:uid(),blob,mini,orgao:'auto',quando:Date.now(),_sujo:1,...x};await por('fotos',f.id,f);if(CFG.servidor){estado.fotos++;logo();}return f.id;}
const URLS=new Map();export async function fotoURL(id,mini=true){const k=id+(mini?'m':'g');if(URLS.has(k))return URLS.get(k);let f=await ler('fotos',id);if(!f&&CFG.servidor&&navigator.onLine){try{const r=await servidor('verfoto',{id}),bl=await (await fetch('data:'+r.tipo+';base64,'+r.b64)).blob();if(bl.type.startsWith('audio')){f={id,blob:bl,som:true,_sujo:0};await por('fotos',id,f);}else{const i=await createImageBitmap(bl),[g,m]=await prepara(i,i.width,i.height);f={id,blob:g,mini:m,_sujo:0};await por('fotos',id,f);}}catch{}}const b=f&&(mini?f.mini:f.blob);if(!b)return '';const u=URL.createObjectURL(b);URLS.set(k,u);return u;}

/* ---------- Servidor (Apps Script do Jardim) ---------- */
export async function servidor(acao,dados={},ms=45000){
  if(!CFG.servidor)throw Error('Este celular ainda não está ligado ao servidor do Jardim.');
  const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(CFG.servidor.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({acao,token:CFG.servidor.token,quem:CFG.nome||'',...dados}),signal:c.signal});let j;try{j=await r.json();}catch{throw Error('O servidor respondeu de um jeito inesperado.');}if(!j.ok)throw Error(j.erro||'O servidor recusou.');return j;}
  catch(e){throw e.name==='AbortError'?Error('O servidor demorou a responder.'):e;}finally{clearTimeout(t);}
}
export const estado={enviando:false,erro:'',fotos:0};
let tl;function logo(){if(!CFG.servidor)return;clearTimeout(tl);tl=setTimeout(()=>trocar().catch(()=>{}),2500);}
export const sujos=()=>[...P.values()].filter(p=>p._sujo).length+E.filter(e=>e._sujo).length+estado.fotos;
let andando=null;export const trocar=()=>andando||=(async()=>{
  if(!CFG.servidor||!navigator.onLine)return;Object.assign(estado,{enviando:true,erro:''});
  try{
    for(;;){const ps=[...P.values()].filter(p=>p._sujo).slice(0,60),es=E.filter(e=>e._sujo).slice(0,120),lp=({_sujo,...x})=>x;
      const r=await servidor('trocar',{desde:CFG.desde||0,plantas:ps.map(lp),eventos:es.map(lp)});
      await tx(['plantas','eventos'],'readwrite',t=>{
        for(const s of ps){const a=P.get(s.uid);if(a===s){a._sujo=0;t.objectStore('plantas').put(a,a.uid);}}
        for(const e of es){e._sujo=0;t.objectStore('eventos').put(e,e.uid);}
        for(const n of r.plantas){const a=P.get(n.uid),m=a?{...a,_t:{...a._t}}:{fotos:[],...n};if(a)for(const k in n._t)if(n._t[k]>=(a._t[k]||0)){m[k]=n[k];m._t[k]=n._t[k];}P.set(n.uid,m);t.objectStore('plantas').put(m,n.uid);}
        for(const n of r.eventos)if(!E.some(e=>e.uid===n.uid)){E.push(n);t.objectStore('eventos').put(n,n.uid);}
      });await salvaCfg({desde:r.agora});if(!ps.length&&!es.length&&!r.mais)break;}
    if((CFG.blocos||[]).reduce((a,x)=>a+Math.max(0,x[1]-x[0]+1),0)<10)await reservar();
    const fs=(await todos('fotos')).filter(f=>f._sujo&&f.blob&&!f.exemplo);estado.fotos=fs.length;for(const f of fs){await servidor('foto',{id:f.id,tipo:f.blob.type.split(';')[0],b64:await b64(f.blob)},90000);await por('fotos',f.id,{...(await ler('fotos',f.id)||f),_sujo:0});estado.fotos--;}
    await perguntarPendentes();
  }catch(e){estado.erro=e.message;throw e;}finally{estado.enviando=false;mudou();}
})().finally(()=>{andando=null;});

/* ---------- Pl@ntNet, pelo servidor do Jardim ---------- */
export const podePerguntar=()=>!!CFG.servidor&&navigator.onLine;
export function limpaPN(j,uf=''){ // junta sinônimos no nome aceito e soma por gênero
  const m=new Map();for(const r of j.results||[]){const s=r.species||{},n0=s.scientificNameWithoutAuthor||'',a=aceito(n0),nome=a?.nome||n0;if(!nome)continue;
    const x=m.get(nome)||{nome,era:a?.era||'',fam:a?.fam||s.family?.scientificNameWithoutAuthor||'',pop:a?.pop||(s.commonNames||[])[0]||'',p:0,ufs:a?.ufs||[],naFlora:!!a,imgs:[]};x.p+=r.score||0;for(const i of r.images||[])if(i.url&&x.imgs.length<6)x.imgs.push({u:i.url.m||i.url.s||i.url.o,o:i.organ||'',c:i.citation||[i.author,i.license].filter(Boolean).join(', ')});m.set(nome,x);}
  const res=[...m.values()].sort((a,b)=>b.p-a.p).slice(0,6),g={};for(const x of m.values()){const k=x.nome.split(' ')[0];g[k]=(g[k]||0)+x.p;}const [gn,gp]=Object.entries(g).sort((a,b)=>b[1]-a[1])[0]||['',0];
  return {res,gen:gn,gp,quando:Date.now(),resta:j.remainingIdentificationRequests};
}
export async function perguntar(id,fotos){const p=P.get(id),env=[];for(const f of fotos.slice(0,5)){const x=await ler('fotos',f);if(x?.blob)env.push({b64:await b64(await menor(x.blob,1000)),orgao:x.orgao||'auto'});}if(!env.length)throw Error('Escolha ao menos uma foto.');
  const r=await servidor('plantnet',{fotos:env},60000),pn=limpaPN(r.resposta);await muda(id,{pn:{...pn,fotos}});return pn;}
async function menor(b,m){const i=await createImageBitmap(b),k=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return new Promise(o=>c.toBlob(o,'image/jpeg',.86));}
async function perguntarPendentes(){const c=navigator.connection;if(CFG.semPN||CFG.temPN===false||c?.saveData||c?.type==='cellular')return;let n=0;for(const p of vivas())if(!p.nome&&!p.pn&&p.fotos?.length&&p.det!=='—'&&n++<15)try{await perguntar(p.uid,p.fotos.slice(0,3));}catch(e){if(/chave|limite|fetch|network|demorou|respondeu/i.test(e.message))break;}}
export function placarPN(){const x=[...P.values()].map(p=>p.pnAcerto).filter(Boolean);return {n:x.length,um:x.filter(a=>a.pos===0).length,tres:x.filter(a=>a.pos>=0&&a.pos<3).length,gen:x.filter(a=>a.gen).length};}

/* Ao ligar o servidor: números dados em modo local eram provisórios e são trocados por números reservados. */
export async function renumerar(){const l=[...P.values()].filter(p=>p.numLocal&&p.num).sort((a,b)=>a.num-b.num),m=new Map();for(const p of l){if(!m.has(p.num))m.set(p.num,await numero());await muda(p.uid,{num:m.get(p.num),numLocal:false,etq:false});}return m.size;}
