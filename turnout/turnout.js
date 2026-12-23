/* STX Field: Build a Turnout. The crew's screens. Steps, pictures and storage are in data.js, PDFs in report.js. */
(function(){
"use strict";
const VERSION='3',OFFICE='reports@stxrailroad.com';
const T=window.STXT,esc=T.esc,$=id=>document.getElementById(id);
let db=T.load(),id='',tab='build',note='';
const urls=new Map();
const HOME='<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>';
const cur=()=>db.turnouts[id];
function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),3200)}
function store(t,step){if(t){t.updatedAt=new Date().toISOString();T.restamp(t);if(step!=null)T.touch(t,step)}if(!T.save(db))toast('Phone storage is full. Delete old turnouts or sent reports.')}
// A finished turnout is locked, so the signed report and the turnout always match.
function locked(t){if(!t.finishedAt)return false;toast('This turnout is finished. Tap Reopen on the Report tab to change it.');return true}
function ask(text,yes,cls){return new Promise(res=>{const d=document.createElement('div');d.className='ask';d.innerHTML='<div class="card" role="dialog" aria-modal="true"><p>'+esc(text)+'</p><button class="btn '+(cls||'navy')+'" data-y>'+esc(yes)+'</button><button class="btn" data-n>Cancel</button></div>';document.body.appendChild(d);const end=v=>{d.remove();res(v)};d.querySelector('[data-y]').onclick=()=>end(true);d.querySelector('[data-n]').onclick=()=>end(false);d.querySelector('[data-n]').focus()})}
// Job and foreman already typed in the Daily Report.
function daily(){let s=null;try{s=JSON.parse(localStorage.getItem('stx-dps-pages-v1'))}catch(e){}const st=(s&&s.settings)||{},n=st.lastProject||'';return{foreman:st.defaultName||'',jobNumber:n,jobName:(st.projectNames||{})[n]||'',names:st.projectNames||{},mySig:/^data:image\/png/.test(st.mySig||'')?st.mySig:''}}

function head(kicker,h1,sub,back,prog){return '<header><div class="top"><div class="logo-chip"><img src="../assets/stx-logo.png" alt="STX Corporation"></div><div class="hb">'+back+'<a class="hbtn" href="../" aria-label="STX Home">'+HOME+'</a></div></div><small>'+esc(kicker)+'</small><h1>'+esc(h1)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+(prog==null?'':'<div class="prog"><i style="width:'+prog+'%"></i></div>')+'</header>'}
const backA='<a class="hbtn" href="../bob/" aria-label="Back to Building With Bob">\u2039</a>',backB='<button type="button" class="hbtn" data-act="list" aria-label="All turnouts">\u2039</button>';
const seg=(k,v,o)=>'<div class="seg">'+o.map(x=>'<button type="button" data-seg="'+k+'" data-v="'+x[0]+'" class="'+(String(v)===String(x[0])?'on':'')+'" aria-pressed="'+(String(v)===String(x[0]))+'">'+esc(x[1])+'</button>').join('')+'</div>';
const sel=(k,v,o,none)=>'<select data-sel="'+k+'" id="s-'+k+'">'+(none?'<option value="">'+none+'</option>':'')+o.map(x=>'<option value="'+x[0]+'"'+(String(v)===String(x[0])?' selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select>';
const txt=(k,v,ph,extra)=>'<input type="text" id="t-'+k+'" data-txt="'+k+'" value="'+esc(v)+'" placeholder="'+esc(ph||'')+'" '+(extra||'')+' autocomplete="off">';

/* ---------- list ---------- */
function listHtml(){
 const items=db.order.map(k=>db.turnouts[k]);
 return head('Building With Bob','Build a Turnout','Step by step, with a photo at every step',backA)+'<main>'+
  '<button class="btn brass" data-act="new" style="margin:0 0 14px">Start a new turnout</button>'+
  (items.length?items.map(t=>{const n=T.stepsFinished(t),of=T.stepsTotal(t),c=T.current(t);return '<button type="button" class="tile'+(t.finishedAt?' done':'')+'" data-open="'+t.id+'"><div class="txt"><b>'+esc(T.label(t))+'</b><span>'+esc([t.jobName,t.jobNumber&&'Job # '+t.jobNumber].filter(Boolean).join(' \u00b7 ')||'No job entered')+'</span><span>'+(t.finishedAt?'Finished '+new Date(t.finishedAt).toLocaleDateString():n+' of '+of+' steps done'+(c>=0?' \u00b7 on step '+(c+1):''))+'</span><div class="mini"><i style="width:'+Math.round(100*n/of)+'%"></i></div></div><div class="go">\u203a</div></button>'}).join(''):'<div class="card"><p class="hint" style="margin:0">No turnouts on this phone yet. Start one, and it saves as you go, even with no signal.</p></div>')+
  '<div class="card"><h2>Taking over from someone?</h2><p class="hint">Have them open the turnout, tap Report, then Send to another phone. Load the file they send you here.</p><button class="btn line" data-act="load">Load a turnout file</button><input type="file" id="loadFile" hidden></div>'+
  '<p class="hint">General guide. The turnout blueprint, the job plans and the owning railroad\'s standards govern.</p></main><footer>Build a Turnout v'+VERSION+'</footer>'}

/* ---------- job details ---------- */
function infoCard(t){return '<div class="card"><h2>Job and turnout</h2>'+
 '<label class="f" for="t-jobName">Job name</label>'+txt('jobName',t.jobName,'e.g. Englewood Yard')+
 '<div class="row"><div><label class="f" for="t-jobNumber">Job number</label>'+txt('jobNumber',t.jobNumber,'Job number','inputmode="numeric"')+'</div><div><label class="f" for="t-name">Track / turnout</label>'+txt('name',t.name,'e.g. Track 3')+'</div></div>'+
 '<label class="f" for="t-foreman">Foreman</label>'+txt('foreman',t.foreman,'Your name')+
 '<label class="f">Turnout size</label>'+seg('size',t.size,[['8','No. 8'],['10','No. 10']])+
 '<label class="f">Hand</label>'+seg('hand',t.hand,[['r','Right hand'],['l','Left hand']])+
 '<label class="f" for="s-rail">Rail size</label>'+sel('rail',t.rail,T.RAILS,'Pick the rail size')+
 (t.rail==='other'?'<label class="f" for="t-railOther">What rail is it?</label>'+txt('railOther',t.railOther,'e.g. 100 RE'):'')+
 '<label class="f" for="s-frog">Frog type</label>'+sel('frog',t.frog,Object.entries(T.FROGS),'Pick the frog type')+
 '<p class="hint" style="margin:8px 0 0">'+(t.frog==='SMSG'?'Self-guarded frog: no guard rails, so step '+(T.GUARD_STEP+1)+' and the guard gauges are marked N/A.':t.frog==='RBM'?'Rail bound manganese frog: guard rails go in at step '+(T.GUARD_STEP+1)+'.':'A self-guarded frog has no guard rails, so step '+(T.GUARD_STEP+1)+' and the guard gauges get marked N/A for you.')+'</p></div>'}

/* ---------- build ---------- */
function buildHtml(t){
 const st=T.buildSteps(t),i=Math.min(t.step,st.length-1),s=st[i],na=T.stepNA(t,i),fig=T.stepFigures(t,s,i),ph=t.photos[i],c=T.stepChecks(t,i);
 const ck=(list,arr,attr)=>'<ul class="ck">'+list.map((k,j)=>'<li><label><input type="checkbox" data-'+attr+'="'+j+'"'+(arr[j]?' checked':'')+'><span>'+esc(k)+'</span></label></li>').join('')+'</ul>';
 let h='<div class="dots">'+st.map((x,k)=>'<button type="button" data-step="'+k+'" class="'+(k===i?'on ':'')+(T.stepNA(t,k)?'na':T.stepDone(t,k)?'done':T.stepChecks(t,k).n||t.photos[k].length?'part':'')+'" aria-label="Step '+(k+1)+': '+esc(x.t)+(T.stepDone(t,k)?', done':'')+'">'+(k+1)+'</button>').join('')+'</div>';
 h+='<div class="st-h"><small>Step '+(i+1)+' of '+st.length+(T.stepDone(t,i)?' \u00b7 done':'')+'</small><h2>'+esc(s.t)+'</h2></div>';
 if(na)return h+'<div class="ready">Not needed. This turnout has a self-guarded frog, so there are no guard rails.</div><p class="hint">Wrong frog? Change it on the Report tab under Job and turnout.</p>'+nav(i,st.length);
 h+=fig.top;
 if(s.stand)h+='<div class="note">Switch stand side: <b>'+(T.STAND[t.stand]||'not recorded. Check the job blueprints and record it in step 1.')+'</b></div>';
 if(s.bend){if(t.bend==='pre')h+='<div class="note">Stock rail recorded as <b>pre-bent</b>. Check the bend against the blueprint before setting it.</div>';
  else if(t.bend!=='field')h+='<div class="note">Pre-bent or bend on site is <b>not recorded</b>. Confirm it and record it in step 1.</div>';
  else h+='<h3>Bend the stock rail first</h3>'+ck(T.BEND,t.bd,'b')+'<div class="note">Draft bending procedure, still being reviewed. The turnout blueprint, the bender\'s manual and the railroad\'s rules govern.</div><h3>Then set the rail</h3>'}
 h+=ck(s.k,t.done[i],'k');
 if(s.picks)h+='<div class="card"><h2>Record these</h2><label class="f">Rail size</label>'+sel('rail',t.rail,T.RAILS,'Pick the rail size')+(t.rail==='other'?'<label class="f">What rail is it?</label>'+txt('railOther',t.railOther,'e.g. 100 RE'):'')+'<label class="f">Frog type</label>'+sel('frog',t.frog,Object.entries(T.FROGS),'Pick the frog type')+'<label class="f">Switch stand side</label>'+seg('stand',t.stand,Object.entries(T.STAND))+'<label class="f">Diverging stock rail</label>'+seg('bend',t.bend,Object.entries(T.BENT))+'<p class="hint" style="margin:8px 0 0">If you pick Bend on site, the bending steps open in step '+(T.BEND_STEP+1)+'.</p></div>';
 h+='<div class="card ph'+(ph.length?' ok':'')+'" id="phCard"><h2>Step '+(i+1)+' photo '+(ph.length?'\u2713':'(required)')+'</h2><p class="hint">Get '+esc(T.SHOTS[i])+'.</p>'+
  (ph.length?'<div class="thumbs">'+ph.map(p=>'<div><img data-photo="'+esc(p.id)+'" alt="Step '+(i+1)+' photo"><button type="button" data-rm="'+esc(p.id)+'" aria-label="Remove photo">\u00d7</button></div>').join('')+'</div>':'')+
  (ph.length<4?'<div class="row"><button class="btn navy" data-act="cam">'+(ph.length?'Take another':'Take photo')+'</button><button class="btn line" data-act="lib">From library</button></div>':'')+'<input type="file" id="cam" accept="image/*" capture="environment" hidden><input type="file" id="lib" accept="image/*" hidden></div>';
 h+=fig.bottom;if(s.note)h+='<div class="note">'+esc(s.note)+(s.link?' <button type="button" class="btn line" data-tab="spreads">Open Spreads</button>':'')+'</div>';
 h+='<div class="card"><h2>Notes for the office</h2><p class="hint">Optional. Missing parts, problems, anything different. The customer copy leaves these out.</p><textarea data-note="'+i+'" aria-label="Notes for step '+(i+1)+'">'+esc(t.notes[i])+'</textarea></div>';
 const left=[];if(c.n<c.of)left.push(c.of-c.n+(c.of-c.n===1?' item':' items')+' left');if(!ph.length)left.push('photo needed');
 h+=T.stepDone(t,i)?'<div class="ready" id="stState">\u2713 Step '+(i+1)+' is done.</div>':'<p class="hint" id="stState"><b>Not done yet:</b> '+left.join(', ')+'.</p>';
 return h+nav(i,st.length)+(t.finishedAt?'':'<button class="btn line" data-tab="report">Done for the day</button>')}
const nav=(i,n)=>'<div class="nav"><button class="btn" data-step="'+(i-1)+'"'+(i?'':' disabled')+'>Previous</button>'+(i<n-1?'<button class="btn navy" data-step="'+(i+1)+'">Next step</button>':'<button class="btn navy" data-tab="spreads">Spreads</button>')+'</div>';

/* ---------- spreads ---------- */
function spreadsHtml(t){const src=T.spreadSrc(t);
 return '<div class="card"><h2>Stock rail spreads, 16\'6" points</h2><p class="hint">Enter inches, like <b>57 3/8</b>. Measure with the point next to the straight stock rail open and the turnout-side point closed.</p>'+
 '<label class="f">Target numbers</label>'+seg('spSrc',src,[['sheet','STX 132/136 sheet'],['mine','From my blueprint']])+(src==='mine'?'<p class="hint" style="margin-top:8px">Type the target from this turnout\'s offset sheet, then what you measured.</p>':'<p class="hint" style="margin-top:8px">If the blueprint shows different numbers, use the blueprint.</p>')+
 '<label class="f" for="s-tol">Allowed variation</label>'+sel('tol',t.tol,T.TOLS)+'</div><div class="card">'+
 T.SP.map((s,i)=>{const r=T.spread(t,i);return '<div class="sp"><b>'+esc(s[0])+'</b><span class="res s-'+r.s+'" id="sr'+i+'">'+esc(r.txt)+'</span>'+(src==='sheet'?'<span class="t">Target '+T.frac(s[1])+'"</span>':'')+'<div class="in">'+(src==='mine'?'<input type="text" data-spt="'+i+'" value="'+esc(t.spT[i])+'" placeholder="Target" aria-label="Target at '+esc(s[0])+'">':'')+'<input type="text" data-sp="'+i+'" value="'+esc(t.sp[i])+'" placeholder="Measured" aria-label="Measured at '+esc(s[0])+'"'+(t.spNA[i]?' disabled':'')+'><label><input type="checkbox" data-spna="'+i+'"'+(t.spNA[i]?' checked':'')+'>N/A</label></div></div>'}).join('')+'</div><button class="btn navy" data-tab="inspect">Go to inspection</button>'}

/* ---------- inspection ---------- */
function inspectHtml(t){const f=T.FRA[t.cls]||T.FRA[1],hint={gGauge:'Design 4\' 8 1/2"',gCheck:'Design 4\' 6 5/8". FRA minimum '+T.ftin(f[0]),gFace:'Design 4\' 4 7/8". FRA maximum '+T.ftin(f[1]),gFlange:'Design 1 7/8"'};
 return '<div class="card"><h2>Gauges</h2><p class="hint">Build to the design numbers. The FRA numbers are the legal limits for track in service (49 CFR 213.143), not targets.</p><label class="f" for="s-cls">Class of track</label>'+sel('cls',t.cls,Object.entries(T.CLASSES))+
 T.GAUGES.map(([k,n,ph])=>{const r=T.gauge(t,k);return '<div class="sp"><b>'+n+'</b><span class="res s-'+r.s+'" id="gr-'+k+'">'+esc(r.txt)+'</span>'+(r.s==='na'?'':'<span class="t" style="grid-column:1/-1">'+esc(hint[k])+'</span><div class="in"><input type="text" data-g="'+k+'" value="'+esc(t.g[k])+'" placeholder="'+esc(ph)+'" aria-label="'+n+'"></div>')+'</div>'}).join('')+'</div>'+
 '<h3>Final inspection</h3><ul class="ck">'+T.INS.map((k,j)=>{const auto=j===T.INS_GUARD&&!T.guarded(t),na=T.insNA(t,j);return '<li class="'+(na?'off':'')+'"><label><input type="checkbox" data-i="'+j+'"'+(t.ins[j]&&!na?' checked':'')+(auto?' disabled':'')+'><span>'+esc(k)+'</span></label><label class="na"><input type="checkbox" data-n="'+j+'"'+(na?' checked':'')+(auto?' disabled':'')+' aria-label="Not applicable: '+esc(k)+'">N/A</label></li>'}).join('')+'</ul><button class="btn navy" data-tab="report">Go to the report</button>'}

/* ---------- report ---------- */
// What today's daily report will say about this turnout.
function todayList(t,day){const st=T.buildSteps(t),a=T.finishedOn(t,day).map(i=>({i,ok:1,s:'Finished'})).concat(T.workedOn(t,day).map(w=>({i:w.i,s:T.workText(w)}))).sort((x,y)=>x.i-y.i);
 return a.length?a.map(x=>'<div class="sp"><b>'+(x.i+1)+'. '+esc(st[x.i].t)+'</b><span class="res s-'+(x.ok?'ok':'todo')+'">'+esc(x.s)+'</span></div>').join(''):'<p class="hint">Nothing recorded today yet. Check off what got done on the Build tab first.</p>'}
function reportHtml(t){const day=T.dayOf(),bl=T.blockers(t),d=daily(),any=T.activeOn(t,day);let h='';
 if(t.finishedAt)h+='<div class="ready">\u2713 Finished '+new Date(t.finishedAt).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})+(t.signName?' by '+esc(t.signName):'')+'</div><div class="card"><h2>Final report</h2><button class="btn brass" data-act="office">Send to the office</button><button class="btn navy" data-act="customer">Send the customer copy</button><div class="row"><button class="btn line" data-act="pvfinal">Preview office</button><button class="btn line" data-act="pvcust">Preview customer</button></div><p class="hint" style="margin:10px 0 0">It also goes in the daily report for '+new Date(t.finishedAt).toLocaleDateString()+' by itself. The customer copy leaves out the crew notes.</p>'+(T.dayOf(t.finishedAt)===day?'<a class="btn line" style="text-decoration:none" href="../daily/#turnout='+t.id+'">Open it in today\'s daily report</a>':'')+'<button class="btn" data-act="reopen">Reopen to make a change</button></div>';
 else{h+='<div class="card"><h2>Done for the day</h2>'+todayList(t,day)+(any?'<a class="btn brass" style="text-decoration:none" href="../daily/#turnout='+t.id+'">Add to today\'s daily report</a><button class="btn line" data-act="pvday">Preview today\'s pages</button><p class="hint" style="margin:10px 0 0">Finished and unfinished steps both go in, with today\'s photos. Anything you add later today updates the report by itself until it\'s sent.</p>':'')+'</div>';
  h+='<div class="card"><h2>Final report</h2>'+(bl.length?'<p class="hint">These have to be finished, fixed or marked N/A first. Tap one to go to it.</p>'+bl.map((b,i)=>'<button type="button" class="blk" data-blk="'+i+'">'+esc(b.txt)+'</button>').join(''):
   '<div class="ready">Everything checks out. Sign it to finish the turnout.</div><label class="f" for="t-signName">Print name</label>'+txt('signName',t.signName||t.foreman,'Your name')+'<label class="f">Signature</label>'+(t.signature?'<div class="pic" style="padding:10px"><img src="'+esc(t.signature)+'" alt="Signature" style="max-width:100%;max-height:110px;display:block;margin:auto"></div><button class="btn" data-act="clearsig">Sign again</button>':'<canvas class="sig" id="sig" aria-label="Sign here"></canvas>'+(d.mySig?'<button class="btn" data-act="mysig">Use my saved signature</button>':''))+'<button class="btn brass" data-act="finish">Finish the turnout</button>')+'</div>'}
 h+='<div class="card"><h2>Send to another phone</h2><p class="hint">If someone else is taking over, send them this turnout with its photos. After that, only one of you should keep working on it. The two phones don\'t stay in sync.</p><button class="btn line" data-act="hand">Send this turnout</button></div>';
 return h+infoCard(t)+'<button class="btn bad" data-act="del">Delete this turnout</button>'}

/* ---------- draw ---------- */
function render(keep){const t=cur(),y=window.scrollY;
 if(!t){$('app').innerHTML=listHtml()}
 else{const n=T.stepsFinished(t),of=T.stepsTotal(t),body=tab==='new'?infoCard(t)+'<button class="btn brass" data-act="begin">Start building</button><button class="btn" data-act="cancelnew">Cancel</button>':({build:buildHtml,spreads:spreadsHtml,inspect:inspectHtml,report:reportHtml}[tab])(t);
  $('app').innerHTML=head(tab==='new'?'New turnout':[t.jobName,t.jobNumber&&'Job # '+t.jobNumber].filter(Boolean).join(' \u00b7 ')||'Build a Turnout',tab==='new'?'What are you building?':T.label(t),tab==='new'?'':n+' of '+of+' steps done'+(t.finishedAt?' \u00b7 finished':''),backB,tab==='new'?null:Math.round(100*n/of))+
   (tab==='new'?'':'<nav class="tabs">'+[['build','Build'],['spreads','Spreads'],['inspect','Inspection'],['report','Report']].map(x=>'<button type="button" data-tab="'+x[0]+'" class="'+(tab===x[0]?'on':'')+'"'+(tab===x[0]?' aria-current="page"':'')+'>'+x[1]+'</button>').join('')+'</nav>')+'<main>'+body+'</main>';
  sigPad();photos()}
 window.scrollTo(0,keep?y:0)}
async function photos(){for(const im of document.querySelectorAll('img[data-photo]')){const k=im.dataset.photo;if(!urls.has(k)){let b=null;try{b=await T.getPhoto(k)}catch(e){}if(!b)continue;urls.set(k,URL.createObjectURL(b))}im.src=urls.get(k)}}
function go(t,s){tab=s;render()}

/* ---------- photos in ---------- */
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',.8)};i.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('image'))};i.src=u})}
async function addPhoto(file){const t=cur(),i=t&&t.step;if(!file||!t||locked(t))return;try{const b=await shrink(file),k=T.uid();await T.putPhoto(k,b);t.photos[i].push({id:k,takenAt:new Date(file.lastModified||Date.now()).toISOString()});const was=!!t.doneAt[i];store(t,i);render(true);if(!was&&t.doneAt[i])toast('Step '+(i+1)+' is done.')}catch(e){toast('Could not add that photo.')}}

/* ---------- signature ---------- */
function sigPad(){const c=$('sig');if(!c)return;const w=c.clientWidth||300,h=c.clientHeight||150,x=c.getContext('2d');c.width=w*2;c.height=h*2;x.setTransform(2,0,0,2,0,0);x.lineWidth=2.6;x.lineCap=x.lineJoin='round';x.strokeStyle='#142033';let on=false,p=null;
 const at=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 c.onpointerdown=e=>{e.preventDefault();on=true;p=at(e);try{c.setPointerCapture(e.pointerId)}catch(z){}x.beginPath();x.arc(p[0],p[1],1.2,0,7);x.fillStyle='#142033';x.fill()};
 c.onpointermove=e=>{if(!on)return;const q=at(e);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke();p=q;c.dataset.ink='1'};c.onpointerup=c.onpointercancel=()=>{on=false}}
function trim(c){const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data;let a=W,b=H,e=-1,f=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>10){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}if(e<0)return'';a=Math.max(0,a-10);b=Math.max(0,b-10);e=Math.min(W-1,e+10);f=Math.min(H-1,f+10);const o=document.createElement('canvas');o.width=e-a+1;o.height=f-b+1;o.getContext('2d').drawImage(c,a,b,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png')}

/* ---------- PDFs and files ---------- */
let packs={};
const packKey=(t,m)=>t.id+m+t.updatedAt;
async function pdf(t,mode){const k=packKey(t,mode);if(!packs[k])packs={...packs,[k]:await T.buildPdf(t,mode,T.dayOf())};return packs[k]}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove()}
const phone=()=>/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));
// iPhones only open the share sheet right after a tap, so a slow PDF asks for a second tap.
async function share(file,text,mail){const can=()=>{try{return phone()&&navigator.canShare&&navigator.canShare({files:[file]})}catch(e){return false}};
 if(!can()){save(file,file.name);if(mail)location.href='mailto:'+encodeURIComponent(mail.to)+'?subject='+encodeURIComponent(mail.subject)+'&body='+encodeURIComponent('Attach '+file.name+', which was just downloaded.');return true}
 try{await navigator.share({files:[file],title:file.name.replace(/\.[^.]+$/,''),text});return true}catch(e){if(e&&e.name==='AbortError')return false;if(e&&e.name==='NotAllowedError'&&await ask(file.name+' is ready.','Share it','brass')){try{await navigator.share({files:[file],title:file.name,text});return true}catch(z){if(z&&z.name==='AbortError')return false}}else if(e&&e.name==='NotAllowedError')return false;save(file,file.name);return true}}
async function preview(t,mode){const v=document.createElement('div');v.className='pv';v.innerHTML='<div class="pv-bar"><button type="button">Back</button><span></span></div><div class="pv-b"><p>Building the PDF\u2026</p></div>';v.querySelector('button').onclick=()=>v.remove();v.querySelector('span').textContent=mode==='day'?'Today\'s pages':T.fileName(t,mode);document.body.appendChild(v);const b=v.querySelector('.pv-b');
 try{const blob=await pdf(t,mode);if(!window.pdfjsLib)await new Promise((r,j)=>{const s=document.createElement('script');s.src='../daily/pdf.min.js';s.onload=r;s.onerror=j;document.head.appendChild(s)}).catch(()=>{});
  const u=URL.createObjectURL(blob);if(!window.pdfjsLib){b.innerHTML='<iframe title="Report PDF" src="'+u+'"></iframe>';return}
  window.pdfjsLib.GlobalWorkerOptions.workerSrc='../daily/pdf.worker.min.js';const d=await window.pdfjsLib.getDocument({url:u}).promise;b.innerHTML='';for(let i=1;i<=d.numPages&&v.isConnected;i++){const p=await d.getPage(i),q=p.getViewport({scale:Math.min(2,window.devicePixelRatio||1)*1.2}),c=document.createElement('canvas');c.width=q.width;c.height=q.height;b.appendChild(c);await p.render({canvasContext:c.getContext('2d'),viewport:q}).promise}
 }catch(e){b.innerHTML='<p>Could not build the PDF. Go back and try again.</p>'}}
async function send(t,mode){toast('Building the PDF\u2026');try{const blob=await pdf(t,mode),f=new File([blob],T.fileName(t,mode),{type:'application/pdf'}),office=mode==='final';
 if(office&&navigator.clipboard)navigator.clipboard.writeText(OFFICE).then(()=>toast('Office email copied. Paste it in To.'),()=>{});
 if(await share(f,'Turnout completion report, '+T.label(t)+(office?'. Please send to '+OFFICE+'.':'.'),{to:office?OFFICE:'',subject:'Turnout completion report - '+[t.jobNumber,T.label(t)].filter(Boolean).join(' - ')})){db.turnouts[t.id][office?'officeSentAt':'customerSentAt']=new Date().toISOString();T.save(db)}}catch(e){toast('Could not build the PDF.')}}
async function hand(t){toast('Packing the photos\u2026');try{const s=await T.exportFile(t),name=('STX turnout '+(t.name||T.title(t))).replace(/[^\w .-]+/g,' ').trim();let f=new File([s],name+'.json',{type:'application/json'});try{if(phone()&&navigator.canShare&&!navigator.canShare({files:[f]}))f=new File([s],name+'.txt',{type:'text/plain'})}catch(e){}await share(f,'STX Field turnout file. Save it, then in STX Field open Building With Bob, Build a Turnout, Load a turnout file.')}catch(e){toast('Could not pack this turnout.')}}
async function loadFile(file){if(!file)return;try{const r=await T.importFile(await file.text()),have=db.turnouts[r.t.id];
 if(have&&!await ask('This turnout is already on this phone, last changed '+new Date(have.updatedAt).toLocaleString()+'. The file is from '+new Date(r.t.updatedAt).toLocaleString()+'. Replace it?','Replace it'))return;
 for(const k in r.photos)if(r.t.photos.some(l=>l.some(p=>p.id===k)))await T.putPhoto(k,T.toBlob(r.photos[k]));
 db.turnouts[r.t.id]=r.t;if(!have)db.order.unshift(r.t.id);if(!T.save(db)){toast('Phone storage is full.');return}id=r.t.id;tab='build';const c=T.current(r.t);if(c>=0)r.t.step=c;render();toast('Turnout loaded.')}catch(e){toast(e&&e.message&&/turnout file/.test(e.message)?e.message:'Could not load that file.')}}
async function remove(t){for(const l of t.photos)for(const p of l)await T.deletePhoto(p.id);delete db.turnouts[t.id];db.order=db.order.filter(k=>k!==t.id);T.save(db);id='';render()}

/* ---------- taps ---------- */
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const t=cur(),d=b.dataset;
 if(d.open){id=d.open;tab=db.turnouts[id].finishedAt?'report':'build';const c=T.current(db.turnouts[id]);if(c>=0)db.turnouts[id].step=c;return render()}
 if(d.tab){tab=d.tab;return render()}
 if(d.step!=null&&t){const n=+d.step;if(n<0||n>11)return;t.step=n;T.save(db);tab='build';return render()}
 if(d.blk!=null){const x=T.blockers(t)[+d.blk];if(!x)return;if(x.tab==='info'){tab='build';t.step=0}else{tab=x.tab;if(x.step!=null)t.step=x.step}return render()}
 if(d.seg){if(locked(t))return;t[d.seg]=d.v;store(t,d.seg==='stand'||d.seg==='bend'?0:null);return render(true)}
 if(d.rm){if(locked(t)||!await ask('Remove this photo?','Remove','bad'))return;t.photos[t.step]=t.photos[t.step].filter(p=>p.id!==d.rm);await T.deletePhoto(d.rm);store(t,t.step);return render(true)}
 const a=d.act;if(!a)return;
 if(a==='list'){if(tab==='new')return discard();id='';return render()}
 if(a==='new'){const p=daily(),n=T.blank({jobName:p.jobName,jobNumber:p.jobNumber,foreman:p.foreman});db.turnouts[n.id]=n;db.order.unshift(n.id);id=n.id;tab='new';return render()}
 if(a==='cancelnew')return discard();
 if(a==='begin'){if(!t.rail||!t.frog)return toast('Pick the '+(!t.rail?'rail size':'frog type')+' first.');store(t);tab='build';t.step=0;return render()}
 if(a==='load')return $('loadFile').click();
 if(a==='cam'||a==='lib'){if(!locked(t))$(a).click();return}
 if(a==='pvday')return preview(t,'day');if(a==='pvfinal')return preview(t,'final');if(a==='pvcust')return preview(t,'customer');
 if(a==='office')return send(t,'final');if(a==='customer')return send(t,'customer');if(a==='hand')return hand(t);
 if(a==='mysig'){t.signature=daily().mySig;store(t);return render(true)}if(a==='clearsig'){t.signature='';store(t);return render(true)}
 if(a==='finish'){const nm=String(t.signName||t.foreman||'').trim();if(!nm)return toast('Print your name first.');if(!t.signature){const c=$('sig');if(!c||!c.dataset.ink)return toast('Sign it first.');t.signature=trim(c)}
  if(T.blockers(t).length)return render();t.signName=nm;t.finishedAt=new Date().toISOString();store(t);render();return toast('Turnout finished.')}
 if(a==='reopen'){if(!await ask('Reopen this turnout? The signature comes off, and you\'ll need to sign and send it again.','Reopen'))return;t.finishedAt='';t.signature='';store(t);return render()}
 if(a==='del'&&await ask('Delete this turnout and its photos from this phone? This can\'t be undone.','Delete it','bad'))return remove(t)});
function discard(){const k=id;delete db.turnouts[k];db.order=db.order.filter(x=>x!==k);T.save(db);id='';tab='build';render()}
document.addEventListener('change',e=>{const el=e.target,d=el.dataset,t=cur();
 if(el.id==='loadFile'){const f=el.files[0];el.value='';return loadFile(f)}if(el.id==='cam'||el.id==='lib'){const f=el.files[0];el.value='';return addPhoto(f)}
 if(!t)return;const box=d.k!=null||d.b!=null||d.i!=null||d.n!=null||d.spna!=null;if(!box&&!d.sel)return;
 if(t.finishedAt){locked(t);return render(true)}
 if(d.sel){t[d.sel]=el.value;store(t);return render(true)}
 const i=t.step,was=!!t.doneAt[i];
 if(d.k!=null)t.done[i][+d.k]=el.checked;if(d.b!=null)t.bd[+d.b]=el.checked;
 if(d.i!=null){t.ins[+d.i]=el.checked;if(el.checked)t.insNA[+d.i]=false}if(d.n!=null){t.insNA[+d.n]=el.checked;if(el.checked)t.ins[+d.n]=false}if(d.spna!=null)t.spNA[+d.spna]=el.checked;
 store(t,d.k!=null||d.b!=null?i:null);render(true);
 if(d.k!=null||d.b!=null){if(!was&&t.doneAt[i])toast('Step '+(i+1)+' is done.');else if(el.checked&&T.checksDone(t,i)&&!t.photos[i].length){toast('All checked. Now take the step '+(i+1)+' photo.');$('phCard').scrollIntoView({block:'center'})}}});
document.addEventListener('input',e=>{const el=e.target,d=el.dataset,t=cur();if(!t||(d.txt==null&&d.note==null&&d.sp==null&&d.spt==null&&d.g==null))return;
 if(t.finishedAt&&d.txt!=='signName'){locked(t);return render(true)}
 if(d.txt!=null){t[d.txt]=el.value;if(d.txt==='jobNumber'&&!t.jobName){const n=daily().names[el.value.trim()];if(n&&$('t-jobName')){t.jobName=n;$('t-jobName').value=n}}}
 if(d.note!=null)t.notes[+d.note]=el.value;if(d.g!=null)t.g[d.g]=el.value;if(d.sp!=null)t.sp[+d.sp]=el.value;if(d.spt!=null)t.spT[+d.spt]=el.value;store(t);
 const put=(k,r)=>{const x=$(k);if(x){x.textContent=r.txt;x.className='res s-'+r.s}};const j=d.sp!=null?+d.sp:d.spt!=null?+d.spt:-1;if(j>=0)put('sr'+j,T.spread(t,j));if(d.g!=null)put('gr-'+d.g,T.gauge(t,d.g))});
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
render();
})();
