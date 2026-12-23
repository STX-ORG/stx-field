/* STX Field: Build a Turnout. Steps, pictures, saved data and photos.
 * Loaded by turnout/index.html and by the Daily Report (daily/index.html), which adds the
 * turnout pages to its PDF. Everything hangs off window.STXT so it can't clash with either app.
 * Saved data: localStorage "stx-turnout-v1"; photos: IndexedDB "stx-turnout" (backup.html picks both up). */
(function(){
"use strict";
const KEY='stx-turnout-v1',DB_NAME='stx-turnout',STORE='photos';
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dayOf=d=>{d=d?new Date(d):new Date();return isNaN(d)?'':d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};

/* ---------- measurements ---------- */
function parse(v){v=String(v==null?'':v).trim().replace(/["\u201c\u201d]/g,'').replace(/\u2019/g,"'");if(!v)return null;let ft=0;const m=v.match(/^(\d+(?:\.\d+)?)\s*'\s*-?\s*(.*)$/);if(m){ft=+m[1];v=m[2].trim();if(!v)return ft*12}
 v=v.replace(/-/g,' ');let n=0;for(const x of v.split(/\s+/)){if(/^\d+\/\d+$/.test(x)){const[a,b]=x.split('/');if(+b===0)return null;n+=a/b}else if(/^\d*\.?\d+$/.test(x))n+=+x;else return null}return ft*12+n}
function frac(x){const s=x<0?'-':'';x=Math.abs(x);let w=Math.floor(x),r=Math.round((x-w)*16);if(r===16){w++;r=0}let f='';if(r){let n=r,d=16;while(n%2===0){n/=2;d/=2}f=n+'/'+d}return s+(w&&f?w+' '+f:w?String(w):f||'0')}
const ftin=x=>{const f=Math.floor(x/12);return f+"' "+frac(x-f*12)+'"'};

/* ---------- rail, frog, size ---------- */
// Width of the rail base in inches. Used for the fiddle measured to the gauge side lip.
const RAILS=[['115','115 lb',5.5],['119','119 lb',5.5],['132','132 lb',6],['136','136 lb',6],['141','141 lb',6],['other','Other',0]];
const railBase=r=>{const x=RAILS.find(a=>a[0]===r);return x?x[2]:0};
const railName=r=>{const x=RAILS.find(a=>a[0]===r);return x?(x[0]==='other'?'your':x[1]):'your'};
const FROGS={SMSG:'Self-guarded (SMSG)',RBM:'Rail bound manganese (RBM)'};
const HANDS={r:'Right hand',l:'Left hand'};
const LEADS={10:"78'-9\"",8:"68'-0\""};
const STAND={s:'Straight side',d:'Diverging side'},BENT={pre:'Pre-bent',field:'Bend on site'};
const BEND=['Get the bend location (vertex) and the amount of bend from the turnout blueprint. Confirm you have the right rail and the bend direction suits the hand.',
 'Measure from the PS and mark the vertex on the head and base of the rail. Have a second person check the mark.',
 'Support the rail level and set the rail bender centered on the mark, per the bender manufacturer\'s instructions. Keep everyone clear while it is under pressure.',
 'Bend the rail cold, a little at a time. Release the pressure and measure after each push, because the rail springs back.',
 'Pull a string line along the straight part of the rail and past the vertex. Measure from the string to the rail and compare with the blueprint.',
 'Check that the rail has no twist, kink or cracks and still sits flat on its base. Do not use a rail that is cracked.'];

/* ---------- the 12 steps ---------- */
function buildSteps(t){const B=railBase(t.rail),R=railName(t.rail);return [
 {t:'Review the turnout blueprint and check the turnout box',k:[
  'Review the turnout manufacturer\'s blueprint: size, hand, rail section, tie layout and construction details.',
  'Check everything in the turnout box against the blueprint\'s material list. Confirm all components are there before starting.',
  'Write down anything missing, damaged or wrong and get it resolved before building.',
  'Confirm the tie lengths with the serving railroad and check the ties on site against them.',
  'Look at the job blueprints and determine which side the switch stand goes on. Record it below.',
  'Confirm whether the diverging stock rail came pre-bent or has to be bent on site. Record it below.'],picks:1,note:'The serving railroad determines tie lengths. The manufacturer\'s turnout blueprint determines construction and tie layout.'},
 {t:'Lay out the ties and mark PS and the frog point',img:'01',k:[
  'Confirm on the blueprint where tie spacing is measured from: the PS, or the first tie 4 1/2" back from the PS. Make sure the whole crew measures from the same point.',
  'String-line the tie ends on the straight side; line every switch tie flush to it.',
  'Set the two head block ties at the PS, then the rest in order. Tie layout and spacing come from the manufacturer\'s blueprint; tie lengths come from the serving railroad.',
  'Paint-number each tie to the drawing and square every tie to the string line.'],note:'Confirm the tie spacing starting point before setting any ties. Blueprints differ, and the wrong starting point means moving ties later.'},
 {t:'Place the plates',fig:1,k:[
  'Set the line-side plates to the fiddle on every tie. The fiddle is always 18 1/2", from the field side lip of the tie plate to the end of the tie.',
  (B?'With '+R+' rail, measure from the end of the tie to the gauge side lip of the #1 plates: 18 1/2" + '+frac(B)+'" = '+frac(18.5+B)+'".':'Measure from the end of the tie to the gauge side lip of the #1 plates: 18 1/2" plus the width of your rail base.')+' This keeps the ties uniform and straight on the straight side.',
  'Set gauge, slide and heel plates in the switch; turnout plates through the closure and frog.',
  'Check plate spacing and cant against the drawing before any rail goes down.',
  'Fiddle check done: every tie measured. Where a fiddle was off more than 1/2" either way, the spikes were pulled and the plate was reset to the fiddle.'],note:'Plate types and locations come from the turnout blueprint.'},
 {t:'Build the line side complete',img:'03',k:[
  'Plan the line-side rails before setting any: the full-length stock rail first, then a cut rail, then another full-length rail to reach the end of the ties. Without the cut rail, a joint lands at the frog or too close to the guard rails. Confirm the cut length before cutting.',
  'Set the line-side rails in that order, as one continuous line to the end of the ties.',
  'Line it to the string line or offsets.',
  'Tape from the PS and paint the PS, heel of points, 1/2" point of frog, guard rail centers and heel of frog.',
  'Re-mark the tie spacing on top of the rail, measuring from the same starting point used in step 2. Paint marks on the ground are not as precise.',
  'Adjust every tie to its mark on the rail, then spike down. Brace the field side through the switch.',
  'Hook plates: the hook always goes against the field side of the rail, and the spikes follow the hook. The rail holder on the gauge side faces the rail; the other two anchor spikes are turned away from the rail.',
  'Check it is straight, holding the fiddle at every tie and square to the ties. Everything after is gauged from it.'],note:'Use the same hook and spike rule on every hook plate in the turnout, including the later steps. If the railroad\'s spiking standard is different, follow the railroad.'},
 {t:'Set the line-side heel block and the diverging point',heel:1,img:'04',k:[
  'Before bolting anything, check that you have the right heel block for that side and that it is right side up. The block gets wider going from the PS toward the PF (point of frog).',
  'Put the heel assembly together with the diverging point, against the line-side stock rail, with the heel at the heel mark, 16\'-6" from the PS. It is then ready for the curved closure rail in step 7.',
  'Check that the heel block gives the heel spread the drawing calls for (6 1/4" at the heel; 62 3/4" stock rail spread).'],note:'IMPORTANT: the right block, on the right side, right side up. Usually the solid portion with the letters faces up, but it depends on the manufacturer, so confirm on the blueprint. Check the other heel block the same way when it goes in at step 8.'},
 {t:'Set the straight closure and the frog',img:'05',cut:1,k:[
  'Set the straight closure rail from the heel toward the frog, gauged 4\' 8 1/2" off the line side at every tie. Leave it long, at least 17" past the center heel mark toward the PS. The rail usually comes already drilled, but those holes rarely line up perfectly, so you need the overhang to cut them off and redrill.',
  'Square across from the 1/2" point of frog mark on the line-side rail to locate the frog point.',
  'Set the frog on its plates, lined with the straight closure and at gauge off the line side.',
  'Join the straight closure to the frog; spike the closure and fasten the frog.',
  'With the straight closure spiked down, square across from the center heel mark on the line-side rail and mark your rail cut. Use 36" and 67", or 60" each way: measure between the two marks and divide by 2 to get the middle.',
  'Cut the straight closure at the mark, which takes the factory bolt holes off. Then mark and redrill the bolt holes to fit the heel block. It is then ready for the bent stock rail in step 8.']},
 {t:'Spike the curved closure to offsets',img:'06',k:[
  'Run the curved closure rail from the heel block on the line-side stock rail to the frog.',
  'Confirm how the offsets are measured before spiking. They are usually gauge to gauge: from the gauge side of the line-side rail to the gauge side of the curved closure. To check, measure gauge to gauge at the heel block and see if it matches the heel spread on the blueprint (6 1/4" on this drawing).',
  'At each station, measure the drawing\'s offset from the line-side rail the same way and spike the curved closure to it.',
  'Sight the curve for kinks or flat spots, then spike every tie and join it to the frog.'],note:'Use the offset distances on the turnout drawing.'},
 {t:'Set the diverging stock rail and rail',img:'07',bend:1,k:[
  'Set the bent stock rail with its vertex where the drawing shows; confirm the bend suits the hand.',
  'Set its spread from the line-side stock rail to the stock rail spread table; fasten and brace it.',
  'Set the other heel block between the straight closure and the bent stock rail, right side up, per the blueprint.',
  'Run the diverging outside rail on to the frog heel, gauged 4\' 8 1/2" off the curved closure at every tie.',
  'Joint or weld it and spike every tie.'],note:'Record the spreads on the Spreads tab.',link:1},
 {t:'Install the switch points',img:'08',sq:1,k:[
  'Set the straight point on the slide plates; the diverging point went in with the heel assembly in step 5. Both tips are at the PS and each fits tight along its full planed length.',
  'Fasten the straight point to its heel block and closure rail, and check that the diverging point heel is tight.',
  'Check that the points are square: from the point (PS) mark on the line-side rail, measure 36" toward the frog, then 67" diagonally to the gauge side of the other rail. Both point tips should line up straight across. Or use 60" each way: measure between the two marks and divide by 2 to get the middle. This is only a check, because points bolted to the heel blocks cannot move. If they are off, go back to the heel blocks and the rail cut in step 6.',
  'Install rods, No. 1 first. Throw by hand; each point seats tight both ways.',
  'Open the point next to the line-side stock rail, close the turnout-side point and re-check every spread.']},
 {t:'Install the guard rails at the frog',img:'09',k:[
  'Center each guard rail opposite the frog point per the drawing, one each side.',
  'Set the flangeway to 1 7/8" and secure with plates, clamps or braces.',
  'Check guard check and guard face gauges on the Inspection tab.']},
 {t:'Build the back of the frog and connect the turnout',img:'10',back:1,k:[
  'Before starting, check the turnout alignment and make sure it is still straight.',
  'With the frog spiked down, set and spike the straight side behind the frog first.',
  'Mark the offsets on top of the straight rail. Use the blueprint offsets, or make your own: start where the spread is 12" gauge to gauge, then add 6" every 5\' on a No. 10 or every 4\' on a No. 8.',
  'Set the diverging rail to the offsets and spike it, then gauge the outside diverging rail 4\' 8 1/2" off it.',
  'Join to the approach rails at the PS and to the main and diverging rails past the frog heel (full joints or welds).',
  'Install rail anchors per the anchor pattern.',
  'Drive all remaining spikes or fasteners before surfacing.']},
 {t:'Set the switch stand',stand:1,k:[
  'Mount the stand on the head block ties, on the side shown on the job blueprints, and connect it to the No. 1 rod.',
  'Adjust the connecting rod so each point closes fully (about 4 3/4" throw at the No. 1 rod; use the drawing).',
  'Throw the switch several times: the lever latches both ways with the points tight.']}
];}
// What the picture for each step should show.
const SHOTS=['the turnout box and material laid out','the ties laid out, looking from the PS','the plates set, with a tape on a fiddle','the finished line side, looking down the rail','the heel block, right side up with the letters showing','the frog and straight closure','the curved closure, looking down it from the front','the bent stock rail in place','the points closed tight against the stock rail','the guard rails, with a tape in the flangeway','the turnout, looking back from behind the frog','the stand latched, with the target showing'];
const GUARD_STEP=9;

/* ---------- spreads and gauges ---------- */
const SP=[['4 1/8" ahead of PS (back)',56.5],['At PS',56.625],['2\'-0"',57.375],['4\'-0"',58.125],['6\'-0"',58.875],['8\'-0"',59.625],['10\'-0"',60.375],['12\'-0"',61.125],['14\'-0"',61.8125],['16\'-0"',62.5625],['16\'-6" (heel spread)',62.75]];
const FRA={1:[54.125,53.25],2:[54.25,53.125],3:[54.375,53.125],5:[54.5,53]};
const INS=['Gauge 4\' 8 1/2" at the PS, through the switch, closure and frog','Both points seat tight in both positions','Stand latches and locks both ways; target shows correctly','Heel spread and throw match the drawing','Lead from PS to 1/2" point of frog matches the drawing','Lead curve middle ordinates in tolerance; no kinks','Flangeways at the frog and any guard rails 1 7/8" and clear','Guard check and guard face gauges within limits','Cross level zero; no low spots in switch or frog','All plates fastened; joint bolts tight or welds complete','Rail anchors installed per pattern','Ballast dressed; slide plates clean and lubricated; rods clear','Clearances to stand, signals and structures confirmed'];
const INS_GUARD=INS.indexOf('Guard check and guard face gauges within limits');
const TOLS=[['0.0625','\u00b1 1/16"'],['0.125','\u00b1 1/8"'],['0.1875','\u00b1 3/16"'],['0.25','\u00b1 1/4"']];
const CLASSES={1:'Class 1',2:'Class 2',3:'Class 3 and 4',5:'Class 5'};

/* ---------- pictures ---------- */
let S=null;
function splitFig(p){const m=p?'Point (PS) mark':'Center heel mark';
 return `<h3>Another way: 60" each way, split the middle</h3><div class="pic"><svg viewBox='0 0 640 400' role='img' aria-label='From the ${m.toLowerCase()} on the line-side rail, measure 60 inches diagonally each way to the other rail. Halfway between the two marks is straight across.'><g font-family='-apple-system,Segoe UI,Roboto,Arial,sans-serif' font-weight='600' font-size='19' fill='#1f2a33'><path d='M30 72H610V94H30zM30 294H610V316H30z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M30 94H610M30 294H610' stroke='#1e7a3c' stroke-width='5'/><text x='30' y='54'>&#8592; To PS</text><text x='610' y='54' text-anchor='end'>To frog &#8594;</text><path d='M320 94V294' stroke='#1f2a33' stroke-width='2' stroke-dasharray='7 6'/><path d='M249 294L320 94L391 294' stroke='#c81e1e' stroke-width='4' fill='none'/><path d='M249 334H391M249 302v40M391 302v40M320 326v16' stroke='#c81e1e' stroke-width='3' fill='none'/><circle cx='320' cy='94' r='7' fill='#1f2a33'/><circle cx='249' cy='294' r='7' fill='#c81e1e'/><circle cx='391' cy='294' r='7' fill='#c81e1e'/><circle cx='320' cy='294' r='9' fill='#c49a36' stroke='#7d5c10' stroke-width='2'/><g fill='#c81e1e' font-size='22'><text x='266' y='204' text-anchor='end'>60"</text><text x='374' y='204'>60"</text></g><text x='298' y='122' text-anchor='end'>${m}</text><text x='610' y='122' text-anchor='end'>Line-side rail</text><text x='610' y='282' text-anchor='end'>Other rail</text><text x='320' y='364' text-anchor='middle' fill='#c81e1e'>Distance between marks &#247; 2</text><text x='320' y='388' text-anchor='middle'>= the middle, straight across</text><path d='M242 48h28' stroke='#1e7a3c' stroke-width='5'/><text x='278' y='54'>= gauge side</text></g></svg><p>Measure how far apart the two marks are and divide by 2. The middle mark is straight across. At 56 1/2" gauge the marks are about 40 3/8" apart.</p></div>`}
function squareFig(p){const m=p?'Point (PS) mark':'Center heel mark';
 return `<h3>${p?'Check that the points are square':'Square the heel for your rail cut'}: 36" and 67"</h3><div class="pic"><svg viewBox='0 0 640 365' role='img' aria-label='From the ${m.toLowerCase()} on the line-side rail, measure 36 inches toward the frog, then 67 inches diagonally to the other rail. That spot is straight across from the mark.'><g font-family='-apple-system,Segoe UI,Roboto,Arial,sans-serif' font-weight='600' font-size='19' fill='#1f2a33'><path d='M30 72H610V94H30zM30 294H610V316H30z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M30 94H610M30 294H610' stroke='#1e7a3c' stroke-width='5'/><text x='30' y='24'>&#8592; To PS</text><text x='610' y='24' text-anchor='end'>To frog &#8594;</text><path d='M230 94V294' stroke='#1f2a33' stroke-width='2' stroke-dasharray='7 6'/><path d='M230 52H357M230 44v50M357 44v50' stroke='#c81e1e' stroke-width='3' fill='none'/><path d='M357 94L230 294' stroke='#c81e1e' stroke-width='4'/><circle cx='230' cy='94' r='7' fill='#1f2a33'/><circle cx='357' cy='94' r='7' fill='#c81e1e'/><circle cx='230' cy='294' r='9' fill='#c49a36' stroke='#7d5c10' stroke-width='2'/><g fill='#c81e1e' font-size='22'><text x='293' y='42' text-anchor='middle'>36"</text><text x='312' y='204'>67"</text></g><text x='218' y='122' text-anchor='end'>${m}</text><text x='218' y='204' text-anchor='end'>Gauge 56 1/2"</text><text x='610' y='122' text-anchor='end'>Line-side rail</text><text x='610' y='282' text-anchor='end'>Other rail</text><text x='230' y='344' text-anchor='middle'>Straight across</text><path d='M420 338h36' stroke='#1e7a3c' stroke-width='5'/><text x='466' y='344'>= gauge side</text></g></svg><p>Measure on the gauge sides. 67" only works where the rails are at 56 1/2" gauge, so check the gauge there first.</p></div>`}
function backFrog(){const n=S.size,d=n==='8'?4:5,M=[170,350,530],yb=x=>134+(x-170)*42/180;
 return `<h3>Make your own offsets, No. ${n}</h3><div class="pic"><svg viewBox='0 0 640 335' role='img' aria-label='Offsets behind the frog, gauge to gauge: 12 inches at the first mark, 18 inches ${d} feet down, 24 inches ${2*d} feet down.'><g font-family='-apple-system,Segoe UI,Roboto,Arial,sans-serif' font-weight='600' font-size='19' fill='#1f2a33'><path d='M60 50H610V70H60z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M60 ${yb(60)-20}L610 ${yb(610)-20}V${yb(610)}L60 ${yb(60)}z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M60 50H610M60 ${yb(60)}L610 ${yb(610)}' stroke='#1e7a3c' stroke-width='5' fill='none'/><text x='30' y='32'>&#8592; Frog</text><text x='610' y='32' text-anchor='end'>Straight side: set this first</text><text x='30' y='156'>Diverging</text><text x='30' y='178'>side</text>${M.map((x,i)=>`<path d='M${x} 50V${yb(x)}M${x-8} 50h16M${x-8} ${yb(x)}h16' stroke='#c81e1e' stroke-width='3'/><path d='M${x} ${yb(x)+6}V288' stroke='#c81e1e' stroke-width='2' stroke-dasharray='5 5'/><text x='${x+10}' y='${[97,112,128][i]}' fill='#c81e1e' font-size='22'>${12+6*i}"</text>`).join('')}<path d='M170 280H530M170 272v16M350 272v16M530 272v16' stroke='#c81e1e' stroke-width='3'/><g fill='#c81e1e' font-size='22' text-anchor='middle'><text x='260' y='270'>${d}'</text><text x='440' y='270'>${d}'</text></g><path d='M170 314h36' stroke='#1e7a3c' stroke-width='5'/><text x='216' y='320'>= gauge side. Measure gauge to gauge.</text></g></svg><p>A No. ${n} moves away 1' every ${n}', which is 6" every ${d}'. Keep adding 6" every ${d}' for more marks. Right hand shown; left hand mirrors it. Not to scale.</p></div>`}
function picture(s,i){
 const L=S.hand==='l',side=S.stand==='d'?'d':'s',c=s.img==='01'?'#c81e1e':'#a3a3a3';
 const [y,h,ty,vy,vh]=L?(side==='s'?[252,270,505,66,469]:[144,270,180,66,394]):(side==='s'?[10,269,36,0,429]:[118,269,350,66,363]);
 const ties=(S.size==='8'?[86,119]:[92,120]).map(x=>`<rect x="${x}" y="${y}" width="14" height="${h}" fill="#c49a36" fill-opacity=".28" stroke="#7d5c10" stroke-width="2"/>`).join('');
 const a=L?378:154,b=L?369:163,ln=(c,w,y)=>`<path d="M87 ${a}L383 ${y}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
 const pt=s.img==='04'?ln('#ff8400',7,b)+`<text x="150" y="${L?345:202}" font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-weight="600" font-size="28" fill="#7d5c10" stroke="#fff" stroke-width="7" paint-order="stroke">DIVERGING POINT</text>`:['08','09'].includes(s.img)?ln('#fff',11,b)+ln('#99ccff',2.5,a)+ln('#ffc680',2.5,b):['05','06','07'].includes(s.img)?ln('#ffc680',2.5,b):'';
 const Y=y=>L?532-y:y,sg=(c,w,x1,y1,x2,y2)=>`<path d="M${x1} ${Y(y1)}L${x2} ${Y(y2)}" stroke="${c}" stroke-width="${w}" fill="none"/>`,n8=S.size==='8';
 const gd=n8?[1033,283,1495,341]:[1217,289,1683,335],gs=n8?[1030,169,1498,169]:[1216,169,1684,169],go=[gd[0],gd[1]-60,gd[2],gd[3]-60];
 const gr=s.img==='09'?sg('#fff',11,87,243,383,243)+sg('#f59a9a',2.5,87,243,383,252)+sg('#ffc680',2.5,87,243,383,243)+sg('#14a02e',7,...gs)+sg('#14a02e',7,...gd):s.img==='10'?(S.frog==='SMSG'?sg('#fff',5,...gs)+(n8?sg('#a3a3a3',3,1310,164,1310,175):sg('#a3a3a3',3,1503,164,1503,175)):'')+sg('#fff',5,...go)+(n8?sg('#8ae6ee',2.5,1130,243,1202,243)+sg('#a8a8a8',2.5,1202,243,1250,243)+sg('#a3a3a3',3,1310,252,1310,264):sg('#8ae6ee',2.5,1290,243,1396,243)+sg('#a8a8a8',2.5,1396,243,1430,243)+sg('#a3a3a3',3,1503,251,1503,263))+(S.frog==='SMSG'?'':sg('#90d4a0',2.5,...gd)):'';
 return `<div class="pan"><svg viewBox="0 ${vy} 2181 ${vh}" role="img" aria-label="Step ${i+1} picture from the turnout drawing, with two long head block ties at the PS"><svg x="0" y="66" width="2181" height="363" viewBox="0 66 2181 363"><image href="img/n${S.size}${S.hand}_s${s.img==='09'?'08':s.img}.png" width="2181" height="429"/></svg>${pt}${gr}<rect x="90" y="${L?398:76}" width="46" height="${L?28:30}" fill="#fff"/>${ties}<g font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif" font-weight="600" font-size="28"><text x="78" y="${L?448:102}" text-anchor="end" fill="${c}">PS</text><text x="146" y="${ty}" fill="#7d5c10">HEAD BLOCKS</text></g></svg></div><p>Swipe the picture to see the whole turnout. Full color = this step. Faded = already built. Head block ties are shown long on the ${side==='d'?'diverging':'straight'} side${S.stand?', where the stand goes':' as an example. Record the stand side in step 1'}. Not to scale; use the blueprint.</p>`}
function fiddleFig(){const B=railBase(S.rail),R=railName(S.rail),b=B?frac(B)+'"':'base',g=B?frac(18.5+B)+'"':'18 1/2" + rail base';return `<h3>How to measure the fiddle</h3><div class="pic"><svg viewBox='0 0 640 420' role='img' aria-label='Side view of the end of a tie. The fiddle is 18 1/2 inches from the end of the tie to the field side lip of the tie plate.'><g font-family='-apple-system,Segoe UI,Roboto,Arial,sans-serif' font-weight='600' font-size='20' fill='#1f2a33'><rect x='30' y='189' width='580' height='86' fill='#d9c3a5' stroke='#8a6d47' stroke-width='2'/><path d='M326 177v-9l36-12q5-2 5-10v-46q0-6-6-8l-10-3v-24q0-7 8-7h30q8 0 8 7v24l-10 3q-6 2-6 8v46q0 8 5 10l36 12v9z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M270 189v-12h44v-11h12v11h96v-11h12v11h44v12z' fill='#c49a36' stroke='#7d5c10' stroke-width='2'/><path d='M30 189V386M326 166V338M422 166V386' stroke='#c81e1e' stroke-width='2' stroke-dasharray='6 5' fill='none'/><path d='M30 322H422M30 372H422M30 314v16M326 314v16M422 314v16M30 364v16M422 364v16' stroke='#c81e1e' stroke-width='3' fill='none'/><path d='M262 138L316 164M486 138L432 164' stroke='#1f2a33' stroke-width='2' fill='none'/><text x='30' y='30'>FIELD SIDE</text><text x='610' y='30' text-anchor='end'>GAUGE SIDE</text><text x='258' y='132' text-anchor='end'>Field side lip</text><text x='490' y='132'>Gauge side lip</text><text x='30' y='178'>End of tie</text><text x='374' y='34' text-anchor='middle'>${R} rail</text><text x='520' y='240' text-anchor='middle'>Tie</text><g fill='#c81e1e' font-size='22'><text x='178' y='312' text-anchor='middle'>Fiddle 18 1/2"</text><text x='374' y='312' text-anchor='middle'>${b}</text><text x='226' y='362' text-anchor='middle'>${B?'18 1/2" + '+b+' = '+g:g}</text></g><text x='226' y='406' text-anchor='middle' font-size='18'>Measure to the gauge side lip</text></g></svg><p>Good fiddle: 18" to 19" to the field side lip${B?", or "+frac(18+B)+'" to '+frac(19+B)+'" to the gauge side lip':""}. Outside that, pull the spikes and reset the plate. Rail is shown for reference; not to scale.</p></div>`}
const HEEL=`<h3>Heel block: right side up</h3><div class="pic"><svg viewBox='0 0 640 450' role='img' aria-label='Top: heel block seen from above, between the stock rail and the diverging point, narrower at the PS end and wider at the PF end. Bottom: end view, right side up with the solid side and letters on top, next to a block upside down.'><g font-family='-apple-system,Segoe UI,Roboto,Arial,sans-serif' font-weight='600' font-size='19' fill='#1f2a33'><text x='30' y='26'>&#8592; To PS</text><text x='320' y='26' text-anchor='middle'>LOOKING DOWN</text><text x='610' y='26' text-anchor='end'>To PF &#8594;</text><path d='M30 44H610V88H30z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M30 138L610 198V242L30 182z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M150 88H490V185.6L150 150.4z' fill='#c49a36' stroke='#7d5c10' stroke-width='2'/><path d='M320 168V212' stroke='#1f2a33' stroke-width='3'/><path d='M175 40V203M225 40V208M415 40V228M465 40V233' stroke='#1f2a33' stroke-width='2' stroke-dasharray='5 4'/><text x='320' y='73' text-anchor='middle'>Line-side stock rail</text><text x='320' y='133' text-anchor='middle' fill='#0C2340'>LETTERS UP</text><text x='34' y='230'>Diverging point</text><text x='606' y='266' text-anchor='end'>Curved closure rail</text><g fill='#c81e1e'><text x='126' y='121' text-anchor='end'>Narrower</text><text x='514' y='143'>Wider</text></g><path d='M138 90V147M130 90h16M130 148h16M502 90V185M494 90h16M494 186h16' stroke='#c81e1e' stroke-width='3'/><path d='M30 286H610' stroke='#dde2e6' stroke-width='2'/><text x='320' y='314' text-anchor='middle'>LOOKING AT THE END</text><path d='M95 340h130v68h-24v-28h-82v28h-24z' fill='#c49a36' stroke='#7d5c10' stroke-width='2'/><path d='M120 340v-5h12v5M142 340v-5h12v5M164 340v-5h12v5M186 340v-5h12v5' fill='#7d5c10'/><path d='M415 340h24v28h82v-28h24v68h-130z' fill='#cfd8df' stroke='#5b6670' stroke-width='2'/><path d='M410 335L550 413M550 335L410 413' stroke='#c81e1e' stroke-width='5'/><text x='160' y='437' text-anchor='middle' fill='#1e7a3c'>RIGHT: solid side, letters up</text><text x='480' y='437' text-anchor='middle' fill='#c81e1e'>WRONG: upside down</text></g></svg><p>Typical block, not to scale. Shape, bolts and letters vary by manufacturer, so confirm on the blueprint. The other side mirrors this.</p></div>`;
function stepFigures(t,s,i){S=t;return {top:s.img?'<div class="pic">'+picture(s,i)+'</div>':'',bottom:(s.fig?fiddleFig():'')+(s.heel?HEEL:'')+(s.cut?squareFig(0)+splitFig(0):'')+(s.sq?squareFig(1)+splitFig(1):'')+(s.back?backFrog():'')}}

/* ---------- saved data ---------- */
function load(){let d=null;try{d=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!d||typeof d!=='object')d={};if(!d.turnouts||typeof d.turnouts!=='object')d.turnouts={};if(!Array.isArray(d.order))d.order=Object.keys(d.turnouts);
 d.order=d.order.filter(id=>d.turnouts[id]);d.settings=d.settings||{};d.order.forEach(id=>fill(d.turnouts[id]));return d}
function save(d){try{localStorage.setItem(KEY,JSON.stringify(d));return true}catch(e){return false}}
function blank(p){const now=new Date().toISOString();return fill(Object.assign({id:uid(),createdAt:now,updatedAt:now},p||{}))}
function arr(a,n,v){a=Array.isArray(a)?a:[];const o=[];for(let i=0;i<n;i++)o.push(a[i]==null?v:a[i]);return o}
// Fills in anything missing, so a turnout saved by an older version still opens.
function fill(t){
 for(const[k,v]of Object.entries({jobName:'',jobNumber:'',name:'',foreman:'',size:'10',hand:'r',rail:'',railOther:'',frog:'',stand:'',bend:'',tol:'0.125',cls:'1',step:0,finishedAt:'',signName:'',signature:'',customerSentAt:'',officeSentAt:''}))if(t[k]==null)t[k]=v;
 const st=buildSteps(t);t.done=st.map((s,i)=>arr(t.done&&t.done[i],s.k.length,false));
 t.doneAt=arr(t.doneAt,st.length,'');t.notes=arr(t.notes,st.length,'');t.photos=st.map((s,i)=>Array.isArray(t.photos&&t.photos[i])?t.photos[i]:[]);
 t.bd=arr(t.bd,BEND.length,false);t.sp=arr(t.sp,SP.length,'');t.spT=arr(t.spT,SP.length,'');t.spNA=arr(t.spNA,SP.length,false);
 if(t.spSrc!=='sheet'&&t.spSrc!=='mine')t.spSrc='';
 t.g=Object.assign({gGauge:'',gCheck:'',gFace:'',gFlange:''},t.g);t.ins=arr(t.ins,INS.length,false);t.insNA=arr(t.insNA,INS.length,false);
 return t}
// The spread sheet we have is for 132 lb rail and matches 136 (same base and head). Other rail uses the blueprint's numbers.
const spreadSrc=t=>t.spSrc||(t.rail==='132'||t.rail==='136'?'sheet':'mine');
const railLabel=t=>t.rail==='other'?(String(t.railOther||'').trim()||'Other rail'):(t.rail?railName(t.rail):'Rail not picked');
const title=t=>'No. '+t.size+' '+(t.hand==='l'?'left hand':'right hand');
const label=t=>(String(t.name||'').trim()?String(t.name).trim()+' \u00b7 ':'')+title(t);
const guarded=t=>t.frog!=='SMSG';
const stepNA=(t,i)=>i===GUARD_STEP&&t.frog==='SMSG';
function stepChecks(t,i){let n=t.done[i].filter(Boolean).length,of=t.done[i].length;
 if(i===7&&t.bend==='field'){n+=t.bd.filter(Boolean).length;of+=t.bd.length}
 if(i===0){of+=2;n+=(t.stand?1:0)+(t.bend?1:0)}
 return {n,of}}
const checksDone=(t,i)=>{const c=stepChecks(t,i);return c.n===c.of};
const stepDone=(t,i)=>!stepNA(t,i)&&checksDone(t,i)&&t.photos[i].length>0;
// Stamps the moment each step is finished (all boxes checked and a photo added). The daily report goes by this.
function restamp(t){t.done.forEach((_,i)=>{if(stepDone(t,i)){if(!t.doneAt[i])t.doneAt[i]=new Date().toISOString()}else t.doneAt[i]=''})}
const stepsTotal=t=>t.done.filter((_,i)=>!stepNA(t,i)).length;
const stepsFinished=t=>t.done.filter((_,i)=>stepDone(t,i)).length;
const finishedOn=(t,day)=>t.done.map((_,i)=>i).filter(i=>t.doneAt[i]&&dayOf(t.doneAt[i])===day);
function current(t){const i=t.done.findIndex((_,k)=>!stepNA(t,k)&&!stepDone(t,k));return i}

/* ---------- pass / fail ---------- */
function spread(t,i){if(t.spNA[i])return{s:'na',txt:'N/A'};const tgt=spreadSrc(t)==='sheet'?SP[i][1]:parse(t.spT[i]),m=parse(t.sp[i]);
 if(tgt==null)return{s:'todo',txt:t.sp[i]?'Needs a target':'',tgt};if(!String(t.sp[i]).trim())return{s:'todo',txt:'',tgt};if(m==null)return{s:'bad',txt:"Can't read",tgt};
 const o=m-tgt,ok=Math.abs(o)<=+t.tol+1e-9,f=frac(o).replace('-','');return{s:ok?'ok':'bad',tgt,m,txt:(f==='0'?'On':(o>0?'+':'-')+f+'"')+(ok?'':' out')}}
const GAUGES=[['gGauge','Track gauge',"4' 8 1/2"],['gCheck','Guard check gauge',"4' 6 5/8"],['gFace','Guard face gauge',"4' 4 7/8"],['gFlange','Flangeway at guard rail','1 7/8']];
function gauge(t,id){if(id!=='gGauge'&&!guarded(t))return{s:'na',txt:'N/A, self-guarded frog'};const v=t.g[id];if(!String(v||'').trim())return{s:'todo',txt:''};const m=parse(v);if(m==null)return{s:'bad',txt:"Can't read"};
 const[chk,face]=FRA[t.cls]||FRA[1],off=(o,d)=>Math.abs(o)<1/64?'On design':(o>0?'+':'')+frac(o)+'" from '+d;
 if(id==='gGauge')return{s:Math.abs(m-56.5)<=.125+1e-9?'ok':'bad',txt:off(m-56.5,'4\' 8 1/2"')};
 if(id==='gCheck')return m>=chk-1e-9?{s:'ok',txt:'Meets FRA minimum '+ftin(chk)}:{s:'bad',txt:'Below FRA minimum '+ftin(chk)};
 if(id==='gFace')return m<=face+1e-9?{s:'ok',txt:'Meets FRA maximum '+ftin(face)}:{s:'bad',txt:'Above FRA maximum '+ftin(face)};
 return{s:Math.abs(m-1.875)<=.125+1e-9?'ok':'bad',txt:off(m-1.875,'1 7/8"')}}
const insNA=(t,j)=>!!t.insNA[j]||(j===INS_GUARD&&!guarded(t));
// Everything that keeps the final report from being made. Empty list = ready.
function blockers(t){const out=[];
 if(!t.rail)out.push({tab:'info',txt:'Pick the rail size'});if(!t.frog)out.push({tab:'info',txt:'Pick the frog type'});
 buildSteps(t).forEach((s,i)=>{if(stepNA(t,i)||stepDone(t,i))return;const c=stepChecks(t,i),miss=[];if(c.n<c.of)miss.push(c.of-c.n+(c.of-c.n===1?' item':' items')+' left');if(!t.photos[i].length)miss.push('needs a photo');out.push({tab:'build',step:i,txt:'Step '+(i+1)+': '+miss.join(', ')})});
 let todo=0,bad=0;SP.forEach((_,i)=>{const r=spread(t,i);if(r.s==='todo')todo++;if(r.s==='bad')bad++});
 if(bad)out.push({tab:'spreads',txt:bad+(bad===1?' spread is':' spreads are')+' out of tolerance'});if(todo)out.push({tab:'spreads',txt:todo+(todo===1?' spread':' spreads')+' not measured'});
 GAUGES.forEach(([id,n])=>{const r=gauge(t,id);if(r.s==='bad')out.push({tab:'inspect',txt:n+' is out'});if(r.s==='todo')out.push({tab:'inspect',txt:n+' not measured'})});
 const left=INS.filter((_,j)=>!t.ins[j]&&!insNA(t,j)).length;if(left)out.push({tab:'inspect',txt:left+(left===1?' inspection item':' inspection items')+' not checked'});
 return out}

/* ---------- photos ---------- */
let dbp=null;
function openDb(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onsuccess=()=>res(r.result);r.onerror=()=>{dbp=null;rej(r.error||new Error('idb'))}});return dbp}
const idb=(mode,run)=>openDb().then(db=>new Promise((res,rej)=>{const tx=db.transaction(STORE,mode),q=run(tx.objectStore(STORE));tx.oncomplete=()=>res(q?q.result:undefined);tx.onerror=tx.onabort=()=>rej(tx.error||new Error('idb'))}));
const putPhoto=(id,b)=>idb('readwrite',s=>s.put(b,id));
const getPhoto=id=>idb('readonly',s=>s.get(id));
const deletePhoto=id=>idb('readwrite',s=>s.delete(id)).catch(()=>{});
const toDataUrl=b=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(String(f.result||''));f.onerror=()=>rej(f.error);f.readAsDataURL(b)});
function toBlob(u){const i=u.indexOf(','),bin=atob(u.slice(i+1)),a=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)a[k]=bin.charCodeAt(k);return new Blob([a],{type:(u.slice(0,i).match(/data:(.*?);/)||[])[1]||'image/jpeg'})}

/* ---------- hand off to another phone ---------- */
async function exportFile(t){const photos={};for(const l of t.photos)for(const p of l){const b=await getPhoto(p.id);if(b)photos[p.id]=await toDataUrl(b)}
 return JSON.stringify({format:'stx-turnout',version:1,savedAt:new Date().toISOString(),turnout:t,photos})}
async function importFile(text){let o=null;try{o=JSON.parse(text)}catch(e){}
 if(!o||o.format!=='stx-turnout'||!o.turnout||!/^[a-z0-9]{6,40}$/i.test(String(o.turnout.id||'')))throw new Error("That isn't a turnout file.");
 const t=fill(o.turnout);if(!FROGS[t.frog])t.frog='';if(!HANDS[t.hand])t.hand='r';if(!LEADS[t.size])t.size='10';
 if(!/^data:image\/png;base64,[A-Za-z0-9+/=]*$/.test(t.signature))t.signature='';
 t.photos=t.photos.map(l=>l.filter(p=>p&&/^[a-z0-9-]{6,40}$/i.test(String(p.id||''))&&/^data:image\/(jpeg|png);base64,/.test(String((o.photos||{})[p.id]||''))).map(p=>({id:String(p.id),takenAt:String(p.takenAt||'')})));
 return {t,photos:o.photos||{}}}

window.STXT={KEY,uid,esc,dayOf,parse,frac,ftin,RAILS,FROGS,HANDS,LEADS,STAND,BENT,BEND,SHOTS,GUARD_STEP,SP,INS,INS_GUARD,TOLS,CLASSES,FRA,GAUGES,
 buildSteps,stepFigures,load,save,blank,fill,spreadSrc,railLabel,railName,title,label,guarded,stepNA,stepChecks,checksDone,stepDone,restamp,stepsTotal,stepsFinished,finishedOn,current,
 spread,gauge,insNA,blockers,putPhoto,getPhoto,deletePhoto,toDataUrl,toBlob,exportFile,importFile};
})();
