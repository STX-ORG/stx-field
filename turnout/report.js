/* STX Field: turnout report pages, in the same look as the Daily Project Summary PDF.
 * STXT.drawPages adds pages to a jsPDF document. The Daily Report calls it to put the day's
 * turnout progress in its own PDF; turnout.js calls it for the final and customer reports. */
(function(){
"use strict";
const T=window.STXT;
const NAVY=[12,35,64],INK=[20,32,51],MUTED=[92,101,112],LINE=[196,188,168],HEAD=[232,226,212],CREAM=[255,252,245],BRASS=[196,154,54],RED=[155,28,28],OK=[31,107,58];
const W=612,H=792,M=40,CW=W-M*2,BOTTOM=H-34;
const LIMIT=2000000; // same 2 MB cap as the daily report
let logoP=null;
function logo(){if(!logoP)logoP=fetch(new URL('../daily/stx-logo-pdf-v2.jpg',location.href)).then(r=>r.ok?r.blob():Promise.reject()).then(T.toDataUrl).catch(()=>{logoP=null;return''});return logoP}
const longDay=iso=>{const p=String(iso||'').split('-').map(Number);return p.length===3?new Date(p[0],p[1]-1,p[2]).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}):''};
const shortWhen=iso=>{const d=new Date(iso);return isNaN(d)?'':d.toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})};

// Shrink a photo until it fits its share of the 2 MB.
const cache=new Map();
async function fit(blob,cap,key){if(!cap||blob.size<=cap)return blob;const ck=key+'|'+cap;if(cache.has(ck))return cache.get(ck);
 const url=URL.createObjectURL(blob);try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
  const enc=(k,q)=>new Promise(res=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(res,'image/jpeg',q)});
  let k=1,out=await enc(k,.72);for(let n=0;n<6&&out&&out.size>cap;n++){k=Math.max(.12,k*Math.min(.92,Math.sqrt(cap/out.size)*.96));out=await enc(k,.7)}
  if(!out)return blob;if(cache.size>80)cache.clear();cache.set(ck,out);return out}catch(e){return blob}finally{URL.revokeObjectURL(url)}}

// Which photos go in: a day's report has the steps finished that day; the others have every step.
// A turnout finished on the report's date brings its whole final report into that daily.
const isFinalDay=(t,date)=>!!t.finishedAt&&T.dayOf(t.finishedAt)===date;
function photoList(t,mode,date){const steps=T.buildSteps(t),pick=mode==='day'&&!isFinalDay(t,date)?T.finishedOn(t,date).concat(T.workedOn(t,date).map(w=>w.i)).sort((a,b)=>a-b):steps.map((_,i)=>i).filter(i=>!T.stepNA(t,i));
 const out=[];pick.forEach(i=>t.photos[i].forEach((p,n)=>out.push({id:p.id,takenAt:p.takenAt,cap:'Step '+(i+1)+': '+steps[i].t+(n?' ('+(n+1)+')':'')})));return out}

async function drawPages(doc,t,o){
 const full=o.mode!=='day'||isFinalDay(t,o.date),cust=o.mode==='customer',steps=T.buildSteps(t);
 const head=full?'TURNOUT COMPLETION REPORT':'TURNOUT PROGRESS REPORT',day=o.mode==='day'?o.date:T.dayOf(t.finishedAt||undefined);
 const sub=[t.jobName,t.jobNumber?'Job # '+t.jobNumber:'',T.label(t)].filter(x=>String(x||'').trim()).join('  \u00b7  ');
 let y=0;const col=c=>doc.setTextColor(c[0],c[1],c[2]),fillc=c=>doc.setFillColor(c[0],c[1],c[2]);
 const font=(b,s)=>{doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(s)};
 const clip=(s,w)=>{s=String(s==null?'':s);if(doc.getTextWidth(s)<=w)return s;while(s.length>3&&doc.getTextWidth(s+'...')>w)s=s.slice(0,-1);return s.trim()+'...'};
 function cont(){doc.addPage();fillc(NAVY);doc.rect(0,0,W,30,'F');fillc(BRASS);doc.rect(0,30,W,2.5,'F');font(true,9);col(CREAM);doc.text(clip(head+'  \u00b7  '+sub,CW),M,19.5);y=46}
 function need(h){if(y+h>BOTTOM)cont()}
 function bar(s,x,w,yy){x=x||M;w=w||CW;yy=yy==null?y:yy;fillc(NAVY);doc.rect(x,yy,w,15,'F');fillc(BRASS);doc.rect(x,yy,3,15,'F');font(true,8);col(CREAM);doc.text(s.toUpperCase(),x+9,yy+10.5)}
 function table(x,w,yy,widths,heads,rows){ // returns the bottom
  if(heads){fillc(HEAD);doc.rect(x,yy,w,13,'F');font(true,7.5);col(INK);let xx=x;heads.forEach((h,i)=>{doc.text(h,i&&i===heads.length-1?xx+widths[i]-5:xx+5,yy+9,{align:i&&i===heads.length-1?'right':'left'});xx+=widths[i]});yy+=13}
  rows.forEach((r,n)=>{if(n%2){doc.setFillColor(250,247,239);doc.rect(x,yy,w,13,'F')}let xx=x;r.c.forEach((c,i)=>{const last=i&&i===r.c.length-1;font(last,8.5);col(last?(r.s==='bad'?RED:r.s==='ok'?OK:MUTED):INK);doc.text(clip(c,widths[i]-9),last?xx+widths[i]-5:xx+5,yy+9.2,{align:last?'right':'left'});xx+=widths[i]});
   doc.setDrawColor(LINE[0],LINE[1],LINE[2]);doc.setLineWidth(.4);doc.line(x,yy+13,x+w,yy+13);yy+=13});return yy}

 // ----- letterhead -----
 if(o.newPage!==false)doc.addPage();
 fillc(CREAM);doc.rect(0,0,W,76,'F');fillc(NAVY);doc.rect(0,76,W,2,'F');fillc(BRASS);doc.rect(0,78,W,3,'F');
 const lg=await logo();if(lg){try{const p=doc.getImageProperties(lg),k=Math.min(240/p.width,54/p.height);doc.addImage(lg,'JPEG',M,11,p.width*k,p.height*k,undefined,'FAST')}catch(e){}}
 font(true,13);col(NAVY);doc.text(head,W-M,25,{align:'right'});
 font(true,10);doc.text(clip(t.jobName||T.label(t),285),W-M,39,{align:'right'});
 font(false,9);doc.text(longDay(day),W-M,52,{align:'right'});doc.text('Job # '+(t.jobNumber||'\u2014'),W-M,64,{align:'right'});
 y=94;

 // ----- big numbers -----
 const today=o.mode==='day'?T.finishedOn(t,o.date):[],part=o.mode==='day'&&!full?T.workedOn(t,o.date):[];
 const spr=T.SP.map((_,i)=>T.spread(t,i)),gau=T.GAUGES.map(g=>T.gauge(t,g[0])),cnt=(a,s)=>a.filter(x=>x.s===s).length;
 const insDone=T.INS.filter((_,j)=>t.ins[j]&&!T.insNA(t,j)).length,insOf=T.INS.filter((_,j)=>!T.insNA(t,j)).length;
 const boxes=full?[[T.stepsFinished(t)+' of '+T.stepsTotal(t),'STEPS COMPLETE'],[cnt(spr,'ok')+' of '+(spr.length-cnt(spr,'na')),'SPREADS IN TOLERANCE'],[cnt(gau,'ok')+' of '+(gau.length-cnt(gau,'na')),'GAUGES PASSED'],[insDone+' of '+insOf,'INSPECTION ITEMS']]
  :[[String(today.length),today.length===1?'STEP FINISHED TODAY':'STEPS FINISHED TODAY'],[String(part.length),part.length===1?'STEP IN PROGRESS':'STEPS IN PROGRESS'],[T.stepsFinished(t)+' of '+T.stepsTotal(t),'STEPS COMPLETE TO DATE']];
 const bw=(CW-(boxes.length-1)*8)/boxes.length;
 boxes.forEach((b,i)=>{const x=M+i*(bw+8);fillc(NAVY);doc.roundedRect(x,y,bw,42,4,4,'F');font(true,17);col(CREAM);doc.text(b[0],x+bw/2,y+21,{align:'center'});font(true,6.8);col(BRASS);doc.text(b[1],x+bw/2,y+34,{align:'center'})});
 y+=52;

 // ----- turnout details -----
 bar('Turnout');y+=15;
 const det=[['Turnout',T.title(t)],['Track / name',t.name||'\u2014'],['Rail',T.railLabel(t)],['Frog',T.FROGS[t.frog]||'\u2014'],['Points / lead','16\'-6" / '+T.LEADS[t.size]],['Switch stand',T.STAND[t.stand]||'\u2014'],['Diverging stock rail',T.BENT[t.bend]||'\u2014'],['Foreman',t.signName||t.foreman||'\u2014']];
 const half=CW/2;det.forEach((d,i)=>{const x=M+(i%2)*half,yy=y+Math.floor(i/2)*13.5;doc.setDrawColor(LINE[0],LINE[1],LINE[2]);doc.setLineWidth(.4);doc.rect(x,yy,half,13.5);font(true,8);col(MUTED);doc.text(d[0],x+6,yy+9.6);font(true,9);col(INK);doc.text(clip(d[1],half-108),x+102,yy+9.6)});
 y+=Math.ceil(det.length/2)*13.5+8;

 if(!full){
  bar('Work done today');y+=15;
  if(today.length||part.length)y=table(M,CW,y,[30,CW-190,160],['#','Step','Status'],today.map(i=>({i,s:'ok',c:[String(i+1),steps[i].t,'Finished '+new Date(t.doneAt[i]).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})]})).concat(part.map(w=>({i:w.i,s:'na',c:[String(w.i+1),steps[w.i].t,'In progress: '+T.workText(w).toLowerCase()]}))).sort((a,b)=>a.i-b.i))+12;
  else{const c=T.current(t);font(false,9);col(INK);doc.text('No turnout work was recorded today.'+(c>=0?' Working on step '+(c+1)+': '+steps[c].t+' ('+T.stepChecks(t,c).n+' of '+T.stepChecks(t,c).of+' items).':''),M+6,y+12,{maxWidth:CW-12});y+=34}
 }else{
  const gw=12,lw=(CW-gw)*.56,rw=CW-gw-lw,rx=M+lw+gw;
  bar('Build steps',M,lw);bar('Stock rail spreads (\u00b1'+T.frac(+t.tol)+'")',rx,rw);
  const a=table(M,lw,y+15,[20,lw-76,56],['#','Step','Finished'],steps.map((s,i)=>({s:T.stepNA(t,i)?'na':T.stepDone(t,i)?'ok':'bad',c:[String(i+1),s.t,T.stepNA(t,i)?'N/A':t.doneAt[i]?new Date(t.doneAt[i]).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'Not done']})));
  const b=table(rx,rw,y+15,[rw*.36,rw*.2,rw*.22,rw*.22],['From PS','Target','Measured','Result'],T.SP.map((s,i)=>{const r=spr[i];return{s:r.s,c:[s[0].replace(' ahead of PS (back)',' ahead').replace(' (heel spread)',' heel'),r.tgt==null?'\u2014':T.frac(r.tgt)+'"',r.s==='na'||r.m==null?'\u2014':T.frac(r.m)+'"',r.s==='ok'?'OK':r.s==='na'?'N/A':r.txt||'Not measured']}}));
  y=Math.max(a,b)+8;
  const insRows=T.INS.map((k,j)=>({s:T.insNA(t,j)?'na':t.ins[j]?'ok':'bad',c:[k,T.insNA(t,j)?'N/A':t.ins[j]?'Checked':'Not checked']}));
  need(15+13+4*13+8);bar('Gauges ('+T.CLASSES[t.cls]+')');
  y=table(M,CW,y+15,[150,90,90,CW-330],['Gauge','Design','Measured','Result'],T.GAUGES.map((g,i)=>({s:gau[i].s,c:[g[1],g[2]+'"',gau[i].s==='na'?'\u2014':(t.g[g[0]]?String(t.g[g[0]]).replace(/["\u201d]+$/,'')+'"':'\u2014'),gau[i].txt||'Not measured']})))+8;
  need(15+insRows.length*13);bar('Final inspection');y=table(M,CW,y+15,[CW-90,90],null,insRows)+4;
  const notes=cust?[]:t.notes.map((n,i)=>String(n||'').trim()?'Step '+(i+1)+': '+String(n).trim():'').filter(Boolean);
  if(notes.length){need(40);bar('Crew notes (office copy only)');y+=15;font(false,9);notes.forEach(n=>doc.splitTextToSize(n,CW-12).forEach(l=>{if(y+12>BOTTOM)cont();font(false,9);col(INK);doc.text(l,M+6,y+10);y+=12}));y+=10}
  need(62);const sl=y+40;doc.setDrawColor(LINE[0],LINE[1],LINE[2]);doc.setLineWidth(.7);doc.line(M,sl,M+200,sl);doc.line(M+240,sl,M+CW,sl);font(false,11);col(INK);doc.text(t.signName||' ',M,sl-6);
  if(t.signature){try{const p=doc.getImageProperties(t.signature),k=Math.min(270/p.width,42/p.height);doc.addImage(t.signature,'PNG',M+240,sl+2-p.height*k,p.width*k,p.height*k,undefined,'FAST')}catch(e){}}
  font(true,8);col(MUTED);doc.text('PRINT NAME',M,sl+12);doc.text('SIGNATURE',M+240,sl+12);if(t.finishedAt)doc.text('Finished '+shortWhen(t.finishedAt),M+CW,sl+12,{align:'right'});y=sl+26;
 }

 // ----- photos, two across -----
 const list=photoList(t,o.mode,o.date),cw=(CW-14)/2,ph=!full&&list.length<=2?205:!full&&list.length<=4?Math.max(150,Math.min(205,(BOTTOM-y-23-38-32)/2)):178;let k=0;
 for(const p of list){let b=null;try{b=await T.getPhoto(p.id)}catch(e){}if(!b)continue;let u='';try{u=await T.toDataUrl(await fit(b,o.caps&&o.caps.get(p.id),p.id))}catch(e){continue}
  if(k===0){if(y+15+ph+44>BOTTOM)cont();bar('Photos');y+=23}
  else if(k%2===0){y+=ph+38;if(y+ph+30>BOTTOM)cont()}
  const x=M+(k%2)*(cw+14);doc.setFillColor(244,241,232);doc.rect(x,y,cw,ph,'F');
  try{const q=doc.getImageProperties(u),r=Math.min(cw/q.width,ph/q.height),w=q.width*r,h=q.height*r;doc.addImage(u,'JPEG',x+(cw-w)/2,y+(ph-h)/2,w,h,undefined,'FAST')}catch(e){}
  doc.setDrawColor(LINE[0],LINE[1],LINE[2]);doc.setLineWidth(.5);doc.rect(x,y,cw,ph);font(true,8.2);col(INK);doc.text(clip(p.cap,cw),x,y+ph+11);font(false,7.5);col(MUTED);doc.text(shortWhen(p.takenAt),x,y+ph+21);k++}
}

// Photo sizes, so whoever builds the PDF can share out the 2 MB.
async function photoSizes(t,mode,date){const out=[];for(const p of photoList(t,mode,date)){let n=0;try{const b=await T.getPhoto(p.id);n=b?b.size:0}catch(e){}out.push([p.id,n])}return out}
async function build(t,mode,date){
 const sizes=await photoSizes(t,mode,date),total=sizes.reduce((a,x)=>a+x[1],0);let target=LIMIT,blob=null;
 for(let n=0;n<4;n++){const avail=target-160000,caps=total>avail?new Map(sizes.map(([id,z])=>[id,Math.max(30000,Math.floor(z*avail/total))])):null;
  const doc=new window.jspdf.jsPDF({unit:'pt',format:'letter'});await drawPages(doc,t,{mode,date,caps,newPage:false});
  const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(MUTED[0],MUTED[1],MUTED[2]);doc.text('STX Corporation \u2014 Turnout '+(mode==='day'?'Progress':'Completion')+' Report',M,H-20);doc.text('Page '+i+' of '+pages,W-M,H-20,{align:'right'})}
  blob=doc.output('blob');if(blob.size<=LIMIT)return blob;target=Math.floor(target*LIMIT/blob.size*.95)}
 return blob}
function fileName(t,mode){const safe=s=>String(s||'').replace(/[\\/:*?"<>|#&]/g,' ').replace(/\s+/g,' ').trim(),ymd=T.dayOf(t.finishedAt||undefined).replace(/-/g,'').slice(2);
 return [safe(t.jobNumber)||'00000',ymd,'Turnout',safe(t.name)||'No '+t.size,mode==='customer'?'customer':''].filter(Boolean).join(' ')+'.pdf'}
Object.assign(T,{drawPages,photoSizes,buildPdf:build,fileName,isFinalDay});
})();
