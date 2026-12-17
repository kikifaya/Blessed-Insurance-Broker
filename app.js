// Blessed Insurance Broker — app logic, data stored in Supabase.
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pd=s=>{if(!s||!/^\d{4}-\d\d-\d\d/.test(s))return null;const[y,m,d]=s.slice(0,10).split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const days=s=>{const d=pd(s);return d?Math.round((d-today())/864e5):null};
const fmtD=s=>{const d=pd(s);return d?d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—'};
const money=n=>{if(n==null||n===''||isNaN(+n))return '—';const v=Math.round(+n*100)/100,c=Math.abs(v%1)>0.004;return 'SCR '+v.toLocaleString('en-GB',{minimumFractionDigits:c?2:0,maximumFractionDigits:c?2:0})};
const addMonths=(s,m)=>{const d=pd(s);if(!d)return '';const day=d.getDate();d.setMonth(d.getMonth()+(+m||12));if(d.getDate()!==day)d.setDate(0);return ymd(d)};
const slug=s=>String(s||'').replace(/[^A-Za-z0-9_\-.~:@+]/g,'-').slice(0,120)||'p';
const TYPES=['Motor','Household','Fire','Marine hull','Special perils','Public liability','GPA','GMI','Multi risk','Ordinary life'];
const INS=['Sacos','H. Savy','MUA'];
const isLife=p=>/life/i.test(p.type||'');

// ---------- Supabase ----------
const CFG=window.BLESSED_CONFIG||{};
const configured=CFG.url&&CFG.anonKey&&!/YOUR-/.test(CFG.url+CFG.anonKey);
const sb=configured&&window.supabase?window.supabase.createClient(CFG.url,CFG.anonKey):null;

const toRow=p=>({id:p.id,name:p.name,mobile:p.mobile||null,type:p.type||null,insurer:p.insurer||null,policy_no:p.policyNo||null,insured:p.insured||null,issue_date:p.issueDate||null,months:+p.months||12,sum_insured:p.sumInsured??null,premium:p.premium??null,comment:p.comment||null,expiry:p.expiry||null,status:p.status||'',aware:!!p.aware,renewed_from:p.renewedFrom||null,updated_at:new Date().toISOString()});
const fromRow=r=>({id:r.id,name:r.name||'',mobile:r.mobile||'',type:r.type||'',insurer:r.insurer||'',policyNo:r.policy_no||'',insured:r.insured||'',issueDate:r.issue_date||'',months:r.months||12,sumInsured:r.sum_insured==null?null:+r.sum_insured,premium:r.premium==null?null:+r.premium,comment:r.comment||'',expiry:r.expiry||'',status:r.status||'',aware:!!r.aware,renewedFrom:r.renewed_from||''});
const claimFrom=r=>({id:r.id,client:r.client||'',insurer:r.insurer||'',what:r.what||'',date:r.claim_date||'',amount:r.amount==null?null:+r.amount,status:r.status||'pending'});
async function run(q){const{data,error}=await q;if(error)throw error;return data}
async function fetchAll(table){let out=[],from=0;for(;;){const data=await run(sb.from(table).select('*').range(from,from+999));out=out.concat(data);if(data.length<1000)break;from+=1000}return out}
const savePolicy=p=>run(sb.from('policies').upsert(toRow(p)));

// ---------- sample data (ids start with "sample-" so they can be removed in one go) ----------
const SAMPLE_CLAIM='00000000-0000-4000-8000-0000000000a1';
function sampleRows(){
  const t=today(),off=n=>{const d=new Date(t);d.setDate(d.getDate()+n);return ymd(d)};
  const back=(s,m)=>{const d=pd(s);d.setMonth(d.getMonth()-m);return ymd(d)};
  const thisMonth=off(-Math.min(3,t.getDate()-1));
  const mk=(id,o,expIn)=>{const expiry=o.expiry||off(expIn);return {id:'sample-'+id,months:12,status:'',aware:false,renewedFrom:'',issueDate:o.issueDate||back(expiry,o.months||12),expiry,...o}};
  return [
    mk('bernard',{name:'Bernard Laporte',mobile:'2634567',type:'Marine hull',insurer:'MUA Seychelles',policyNo:'MH-1093',insured:'Fishing vessel Bon Espoir',sumInsured:1200000,premium:18000},-16),
    mk('marie-claire',{name:'Marie-Claire Hoareau',mobile:'2511154',type:'Motor',insurer:'SACOS Insurance',policyNo:'MPV-25-PRA-P00048130',insured:'Toyota Vitz, S 12345',sumInsured:180000,premium:4250,aware:true},-3),
    mk('jean-paul',{name:'Jean-Paul Pillay',mobile:'2723145',type:'Household',insurer:'H Savy Insurance (HSI)',policyNo:'HH-2041',insured:'House at Anse Royale',sumInsured:1500000,premium:6400},9),
    mk('kevin',{name:'Kevin Morel',mobile:'2515588',type:'Ordinary life',insurer:'SACOS Life Assurance',policyNo:'OL-5521',insured:'Life cover, 10-year plan',sumInsured:500000,premium:12000,months:12},12),
    mk('island-build',{name:'Island Build Contractors (Pty) Ltd',mobile:'4321987',type:'Contractor all risk',insurer:'SACOS Insurance',policyNo:'CAR-26-0187',insured:'Warehouse build at Providence',sumInsured:3200000,premium:7500},18),
    mk('annick',{name:'Annick Finesse',mobile:'2604898',type:'Motor',insurer:'SACOS Insurance',policyNo:'MPV-26-PRA-P00051204',insured:'Kia Picanto, S 22871',sumInsured:120000,premium:2950,issueDate:thisMonth,expiry:addMonths(thisMonth,12)}),
    mk('carambol-old',{name:'Carambol Restaurant',mobile:'2501222',type:'Multi risk',insurer:'SACOS Insurance',policyNo:'MRP-25-PRA-P00015175',insured:'Restaurant and contents, Beau Vallon',sumInsured:900000,premium:5600,status:'renewed',issueDate:back(thisMonth,12),expiry:thisMonth}),
    mk('carambol',{name:'Carambol Restaurant',mobile:'2501222',type:'Multi risk',insurer:'SACOS Insurance',policyNo:'MRP-26-PRA-P00015175',insured:'Restaurant and contents, Beau Vallon',sumInsured:950000,premium:6000,renewedFrom:'sample-carambol-old',issueDate:thisMonth,expiry:addMonths(thisMonth,12)}),
    mk('eddy',{name:'Eddy Dugasse',mobile:'2573525',type:'Motor',insurer:'SACOS Insurance',policyNo:'MPV-25-PRA-P00048024',insured:'Hyundai Grand i10, S 30115',sumInsured:160000,premium:3215},120),
    mk('natacia',{name:'Natacia Ernesta',mobile:'2520464',type:'Household',insurer:'SACOS Insurance',policyNo:'OHH-21-PRA-P00010064',insured:'House at Mont Fleuri',sumInsured:1960000,premium:4360},200),
    mk('morel-bliss',{name:'Morel Bliss',mobile:'2511154',type:'Special perils',insurer:'SACOS Insurance',policyNo:'FFA-20-PRA-P0001897',insured:'Shop building, Victoria',sumInsured:1650000,premium:4287},75),
    mk('simon',{name:'Simon Payet',mobile:'2714700',type:'Marine hull',insurer:'H Savy Insurance (HSI)',policyNo:'MAH-25-PRA-P00048024',insured:'Charter boat Unreel',sumInsured:1000000,premium:2900,comment:'Reunion - La Digue'},260)
  ]}
async function addSamples(){
  const rows=sampleRows().map(toRow),t=today();const acc=new Date(t);acc.setDate(acc.getDate()-30);
  await run(sb.from('policies').upsert(rows));
  await run(sb.from('claims').upsert({id:SAMPLE_CLAIM,client:'Marie-Claire Hoareau',insurer:'SACOS Insurance',what:'Accident',claim_date:ymd(acc),amount:23500,status:'pending'}));
  if(settings.name==null)await run(sb.from('settings').upsert({id:'main',name:'Ferra'}));
  try{await addSamplesExtra()}catch(_){}}
async function removeSamples(){
  await run(sb.from('policies').delete().like('id','sample-%'));
  await run(sb.from('claims').delete().eq('id',SAMPLE_CLAIM));
  try{await run(sb.from('travel').delete().like('id','sample-%'))}catch(_){}
  try{await run(sb.from('installments').delete().like('id','sample-%'))}catch(_){}}
const patchPolicy=(id,o)=>run(sb.from('policies').update({...o,updated_at:new Date().toISOString()}).eq('id',id));

let session=null,P=[],CL=[],loaded=false,failed='',settings={},view='today',sel=null,todaySel=null,form=null,showN=150,tf='',loadT=null;
let F={q:'',st:'all',type:'',ins:'',sort:'exp'};

async function loadAll(){
  try{const opt=tb=>fetchAll(tb).then(r=>{missing.delete(tb);return r}).catch(e=>{if(/relation|does not exist|schema cache|Could not find|permission denied/i.test(e?.message||'')){missing.add(tb);return []}throw e});
    const[p,c,s,tr,ins,dc,ci]=await Promise.all([fetchAll('policies'),fetchAll('claims'),run(sb.from('settings').select('*').eq('id','main').maybeSingle()),opt('travel'),opt('installments'),opt('documents'),opt('clients')]);
    P=p.map(fromRow);CL=c.map(claimFrom);TR=tr.map(trFrom);IN=ins.map(inFrom);DOCS=dc.map(docFrom);CI=Object.fromEntries(ci.map(r=>[r.id,ciFrom(r)]));settings=s||{};loaded=true;failed=''}
  catch(e){failed=e?.message||'Could not reach the database.'}
  refresh()}
const reload=()=>{clearTimeout(loadT);loadT=setTimeout(loadAll,250)};

// ---------- helpers ----------
function state(p){if(p.status==='renewed')return 'renewed';if(p.status==='not_renewing')return 'lost';const n=days(p.expiry);if(n==null)return 'none';if(n<0)return 'expired';if(n<=30)return 'soon';return 'ok'}
function bucket(p){const n=days(p.expiry);if(isLife(p))return 'life';if(n<0)return 'over';if(n<=7)return 'week';return 'later'}
const BC={over:['Overdue','var(--red)'],week:['This week','var(--org)'],later:['Later','var(--yel)'],life:['Life','var(--pur)']};
function chipTxt(p){const s=state(p),n=days(p.expiry);
  if(s==='renewed')return['#9a9a9a','Renewed'];if(s==='lost')return['#9a9a9a','Not renewing'];
  if(s==='expired')return['var(--red)',n===-1?'Expired yesterday':'Expired '+(-n)+' days ago'];
  if(s==='soon'){if(isLife(p))return['var(--pur)',n===0?'Matures today':'Matures in '+n+' day'+(n===1?'':'s')];return[n<=7?'var(--org)':'var(--yel)',n===0?'Ends today':n===1?'1 day left':n+' days left']}
  if(s==='none')return['#9a9a9a','No expiry date'];return['var(--grn)','In force']}
const chipH=p=>{const[c,t]=chipTxt(p);return `<span class="pill" style="--c:${c}"><i></i>${esc(t)}</span>`};
const chase=()=>P.filter(p=>{const s=state(p),n=days(p.expiry);return (s==='expired'&&n>=-60)||s==='soon'}).sort((a,b)=>a.expiry<b.expiry?-1:1);
const pendingClaims=()=>CL.filter(c=>c.status!=='settled').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)};
const phone=m=>{let d=String(m||'').replace(/\D/g,'');if(d.length===7)d='248'+d;return d};
const reminder=p=>{const n=days(p.expiry);return `Hello ${p.name}, this is Blessed Insurance Broker. Your ${p.type||''} policy with ${p.insurer||'the insurer'}${p.policyNo?' (no. '+p.policyNo+')':''} ${n<0?'expired':'expires'} on ${fmtD(p.expiry)}. Shall we renew it for you? Thank you.`};
const greetName=()=>settings.name==null?'Ferra':settings.name;
const errText=e=>/row-level security|JWT|permission/i.test(e?.message||'')?'You are not signed in any more. Sign in again.':'Could not save. Check your connection and try again.';

// ---------- views ----------
function detail(p){
  if(!p)return `<div class="det empty"><h3>Pick a policy</h3><p class="muted small">Its details, reminder and renewal buttons show here.</p></div>`;
  const wa=phone(p.mobile),n=days(p.expiry),[tc]=chipTxt(p);
  return `<div class="det">
   <button class="back" data-act="back" style="margin-bottom:12px">← Back to list</button>
   <h2>${esc(p.name)}</h2>
   <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 15px"><span class="spark dk" aria-hidden="true">✦</span><span class="pill" style="--c:${tc}"><i></i>${esc(p.type||'—')}</span><span class="pill">${esc(chipTxt(p)[1])}</span>${p.aware?'<span class="pill" style="background:var(--ink);color:#fff">Client aware</span>':''}</div>
   <p class="muted" style="margin:0 0 6px">Details</p>
   <div class="kv"><span>Policy no.</span><span>${esc(p.policyNo||'—')}</span></div>
   <div class="kv"><span>Insurance company</span><span>${esc(p.insurer||'—')}</span></div>
   <div class="kv"><span>${n!=null&&n<0?'Expired':'Expires'}</span><span>${fmtD(p.expiry)}</span></div>
   <div class="kv"><span>Issued</span><span>${fmtD(p.issueDate)} · ${esc(p.months||12)} months</span></div>
   <div class="kv"><span>Premium</span><span>${money(p.premium)}</span></div>
   <div class="kv"><span>Sum insured</span><span>${money(p.sumInsured)}</span></div>
   <div class="kv"><span>Phone</span><span>${esc(p.mobile||'—')}</span></div>
   ${p.insured?`<div class="kv"><span>What is insured</span><span>${esc(p.insured)}</span></div>`:''}
   ${p.comment?`<div class="kv"><span>Comment</span><span>${esc(p.comment)}</span></div>`:''}
   ${(()=>{const pl=planFor(p);return pl?`<div class="kv"><span>Instalments</span><span>${pl.parts.filter(x=>x.paid).length} of ${pl.parts.length} paid · ${money(pl.owed)} owed${pl.late.length?' · <b style="color:var(--red)">late</b>':''}</span></div>`:''})()}
   ${docsBlock('policy',p.id)}
   <div class="acts">
    ${wa?`<a class="dark" href="https://wa.me/${wa}?text=${encodeURIComponent(reminder(p))}" target="_blank" rel="noopener">◯ WhatsApp</a>`:''}
    <button data-act="copy" data-id="${esc(p.id)}">⧉ Copy reminder</button>
    <button data-act="renew" data-id="${esc(p.id)}">Renew</button>
    <button data-act="lost" data-id="${esc(p.id)}">${p.status==='not_renewing'?'Undo not renewing':'Not renewing'}</button>
    <button data-act="aware" data-id="${esc(p.id)}">${p.aware?'Not aware yet':'Client aware'}</button>
    ${planFor(p)?`<button data-act="openplan" data-id="${esc(p.id)}">Instalments</button>`:''}
    <button data-act="client" data-id="${esc(p.id)}">Open client</button>
    <button data-act="edit" data-id="${esc(p.id)}">Edit</button>
    <button data-act="del" data-id="${esc(p.id)}" style="color:var(--red)">Delete</button>
   </div>
   <p class="small muted" id="copyBox" hidden style="margin-top:12px;user-select:all"></p>
  </div>`}

function renderToday(){
  const m=$('#main'),all=chase(),t=today(),h=new Date().getHours();
  const list=tf?all.filter(p=>bucket(p)===tf):all;
  const exp=all.filter(p=>state(p)==='expired'),soon=all.filter(p=>state(p)==='soon');
  const worth=soon.reduce((s,p)=>s+(+p.premium||0),0),pc=pendingClaims();
  if(!todaySel||!list.find(p=>p.id===todaySel))todaySel=list[0]?.id;
  const sp=P.find(p=>p.id===todaySel);
  const mon=t.getMonth(),yr=t.getFullYear(),inMon=s=>{const d=pd(s);return d&&d.getMonth()===mon&&d.getFullYear()===yr};
  const issued=P.filter(p=>inMon(p.issueDate)),expMon=P.filter(p=>inMon(p.expiry));
  const ren=expMon.filter(p=>p.status==='renewed').length,left=expMon.filter(p=>!['renewed','not_renewing'].includes(p.status)).length,tot=Math.max(ren+left,1);
  const clients=new Set(P.map(p=>p.name.trim().toLowerCase()).filter(Boolean)).size;
  const cnt={};P.forEach(p=>{if(!['renewed','not_renewing'].includes(p.status)&&p.expiry)cnt[p.expiry]=(cnt[p.expiry]||0)+1});
  const st=new Date(t);st.setDate(t.getDate()-7);st.setDate(st.getDate()-((st.getDay()+6)%7));
  const en=new Date(st);en.setDate(st.getDate()+34);
  let cal='MTWTFSS'.split('').map(d=>`<span>${d}</span>`).join('');
  for(let i=0;i<35;i++){const d=new Date(st);d.setDate(st.getDate()+i);const k=ymd(d),c=cnt[k]||0,past=d<t,now=+d===+t;
    cal+=`<button class="dot ${past?'past':''} ${c?'has':''} ${now?'now':''}" ${c?`data-day="${k}"`:''} aria-label="${d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}${c?', '+c+' ending':''}">${c||''}</button>`}
  const dueCal=Object.entries(cnt).filter(([k])=>{const d=pd(k);return d>=t&&d<=en}).reduce((s,[,v])=>s+v,0);
  const counts={over:0,week:0,later:0,life:0};all.forEach(p=>counts[bucket(p)]++);
  const monName=t.toLocaleDateString('en-GB',{month:'long'});
  const emptyBoard=!P.length?`<div class="det empty" style="grid-column:1/-1"><h3>No policies yet</h3><p class="muted">Import her Excel database once, or add policies one by one. Renewals to chase then show up here every morning.</p><button class="dark" data-go="import">Import from Excel</button> <button data-go="new">Add a policy</button> <button data-act="samples">Try with sample data</button></div>`:'';
  m.innerHTML=`<div class="hero" data-depth="5"><h1>${h<12?'Good morning':h<17?'Good afternoon':'Good evening'}${greetName()?',<br>'+esc(greetName()):''}</h1>
   <p class="lead">${!loaded?'Opening your policies…':all.length?`You have ${all.length} renewal${all.length>1?'s':''} to chase today.`:P.length?'Nothing to chase today.':'Let\'s bring her policies in.'}</p>
   <p class="sub">${P.length?`${exp.length} polic${exp.length===1?'y has':'ies have'} expired without being renewed. ${soon.length} polic${soon.length===1?'y ends':'ies end'} in the next 30 days, worth ${money(worth)} in renewal premium.${pc.length?` ${pc.length} claim${pc.length>1?'s are':' is'} still pending.`:''}`:'Import her Excel sheet, or add the first policy.'}</p>
   <button class="newpol" data-go="new">＋ New policy</button>${backupNote()}</div>
  <div class="dash">
   <div class="col" data-depth="12">
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>Renewal diary</h3><b>${dueCal} due</b></div>
     <div class="cal" style="margin-top:12px">${cal}</div>
     <p class="muted" style="margin:14px 0 0;font-size:12px">${st.toLocaleDateString('en-GB',{day:'numeric',month:'long'})} to ${en.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}. Tap a dark dot to see what ends that day.</p></div>
    <div class="card"><h3>This month</h3>
     <div class="kv" style="margin-top:12px;border-top:0"><span>Policies in force</span><span>${P.filter(p=>days(p.expiry)>=0&&p.status!=='not_renewing').length}</span></div>
     <div class="kv big"><span>Premium written</span><span>${money(issued.reduce((s,p)=>s+(+p.premium||0),0))}</span></div>
     <div class="kv"><span>New policies</span><span>${issued.filter(p=>!p.renewedFrom).length}</span></div>
     <div class="kv"><span>Renewals written</span><span>${issued.filter(p=>p.renewedFrom).length}</span></div>
     <div class="kv"><span>Clients</span><span>${clients}</span></div></div>
   </div>
   <div class="card mid" data-depth="8"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px"><h2 style="display:flex;align-items:center;gap:12px"><span aria-hidden="true" style="font-size:20px">▦</span>Today, ${t.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</h2>
     <div style="display:flex;gap:8px;flex-wrap:wrap">${Object.entries(BC).map(([k,[l,c]])=>`<button class="pill" data-tf="${k}" style="--c:${c};${tf===k?'background:var(--ink);color:#fff':''}"><i></i>${l}&nbsp; ${counts[k]}</button>`).join('')}</div></div>
    <div class="board">${emptyBoard||`<div class="pcards">${list.slice(0,12).map(p=>`<button class="pc ${p.id===todaySel?'sel':''}" data-tsel="${esc(p.id)}"><b>${esc(p.name)}</b><span class="muted">${esc(p.type||'')} with ${esc(p.insurer||'—')}</span><span class="foot">${p.id===todaySel?'<span class="spark" aria-hidden="true">✦</span>':''}${chipH(p)}<span class="pill ${p.id===todaySel?'line':''}">${fmtD(p.expiry)}</span></span></button>`).join('')||'<p class="muted" style="grid-column:1/-1">All caught up in this group.</p>'}
     ${list.length>12?`<button class="pc" data-go="policies" data-st="soonexp" style="justify-content:center;align-items:center;text-align:center"><b>+${list.length-12} more</b><span class="muted">See them in Policies</span></button>`:''}</div>
     <div>${detail(sp)}</div>`}</div></div>
   <div class="col" data-depth="18">
    <div class="card"><h3>Renewals in ${monName}</h3>
     <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px"><div><span class="muted small">Renewed</span><br><b style="font-size:13px">${ren} (${Math.round(ren/tot*100)}%)</b></div><div><span class="muted small">Still to renew</span><br><b style="font-size:13px">${left} (${Math.round(left/tot*100)}%)</b></div></div>
     <div class="bars"><div class="bar"><i style="height:${ren?ren/tot*100:0}%"></i></div><div class="bar"><i style="height:${left?left/tot*100:0}%"></i></div></div></div>
    <div class="card claim"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>Open claims</h3><button class="lnk" style="font-size:12px" data-v="claims">All</button></div>
     ${pc.slice(0,3).map(c=>`<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:start"><button class="lnk" data-v="claims">${esc(c.client)}</button><span class="pill" style="--c:var(--yel)"><i></i>Pending</span></div><p class="muted" style="margin:6px 0 0;font-size:12px">${esc([c.insurer,c.what&&(c.what+(c.date?' on '+fmtD(c.date):'')),c.amount?money(c.amount):''].filter(Boolean).join(', '))}</p></div>`).join('')||'<p class="muted small" style="margin:14px 0 0">No open claims.</p>'}</div>
   </div></div>`}

function filtered(){const q=F.q.trim().toLowerCase();
  let r=P.filter(p=>{const s=state(p);
    if(F.st==='expired'&&s!=='expired')return false;if(F.st==='soon'&&s!=='soon')return false;if(F.st==='soonexp'&&!chase().includes(p))return false;
    if(F.st==='ok'&&!(s==='ok'||s==='soon'))return false;if(F.st==='lost'&&s!=='lost')return false;if(F.st==='renewed'&&s!=='renewed')return false;
    if(F.st.startsWith('day:')&&p.expiry!==F.st.slice(4))return false;
    if(F.type&&p.type!==F.type)return false;if(F.ins&&p.insurer!==F.ins)return false;
    return !q||[p.name,p.mobile,p.policyNo,p.comment,p.insured].some(v=>String(v||'').toLowerCase().includes(q))});
  r.sort(F.sort==='exp'?(a,b)=>String(a.expiry||'9').localeCompare(String(b.expiry||'9')):F.sort==='issue'?(a,b)=>String(b.issueDate||'').localeCompare(String(a.issueDate||'')):(a,b)=>String(a.name).localeCompare(String(b.name)));
  return r}
function renderPolicies(){
  const m=$('#main');
  if(m.dataset.view!=='policies'){m.dataset.view='policies';
    m.innerHTML=`<div class="totals" id="tots"></div>
    <div class="tools-wrap"><div class="tools"><input id="q" type="search" placeholder="Search name, phone, policy no. or comment" aria-label="Search"><select id="ft" aria-label="Type"></select><select id="fi" aria-label="Insurance company"></select><select id="fs" aria-label="Sort"><option value="exp">Sort by expiry</option><option value="issue">Newest issued</option><option value="name">Name A–Z</option></select><button class="dark" data-go="new">＋ New policy</button><button data-go="import">Import Excel</button><button data-act="export">Export Excel</button></div>
    <div class="tools" id="chips"></div></div>
    <div class="pol" id="pol"><div class="list" id="plist"></div><div class="sticky" id="pdet"></div></div>`;
    $('#q').value=F.q;$('#fs').value=F.sort;
    $('#q').oninput=e=>{F.q=e.target.value;showN=150;paint()};
    $('#ft').onchange=e=>{F.type=e.target.value;paint()};$('#fi').onchange=e=>{F.ins=e.target.value;paint()};$('#fs').onchange=e=>{F.sort=e.target.value;paint()}}
  const opt=(arr,v,all)=>`<option value="">${all}</option>`+[...new Set(arr.filter(Boolean))].sort().map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
  $('#ft').innerHTML=opt(P.map(p=>p.type),F.type,'All types');$('#fi').innerHTML=opt(P.map(p=>p.insurer),F.ins,'All companies');
  paint()}
function paint(){
  const r=filtered();
  $('#tots').innerHTML=`<div class="tot"><span class="small muted">Policies</span><b>${P.length}</b></div><div class="tot"><span class="small muted">Total sum insured</span><b>${money(P.reduce((s,p)=>s+(+p.sumInsured||0),0))}</b></div><div class="tot"><span class="small muted">Total premium</span><b>${money(P.reduce((s,p)=>s+(+p.premium||0),0))}</b></div><div class="tot"><span class="small muted">Showing</span><b>${r.length}</b></div>`;
  const C=[['all','All'],['soonexp','To chase'],['expired','Expired'],['soon','Next 30 days'],['ok','In force'],['lost','Not renewing'],['renewed','Renewed']];
  if(F.st.startsWith('day:'))C.push([F.st,'Ending '+fmtD(F.st.slice(4))]);
  $('#chips').innerHTML=C.map(([k,l])=>`<button class="fchip ${F.st===k?'on':''}" data-st="${esc(k)}">${esc(l)}</button>`).join('');
  $('#plist').innerHTML=`<div class="row head"><span>Client</span><span class="c2">Type</span><span class="c3">Premium</span><span>Expiry</span></div>`+
   (r.slice(0,showN).map(p=>`<button class="row ${p.id===sel?'sel':''}" data-sel="${esc(p.id)}"><span><b style="font-weight:500">${esc(p.name)}</b><br><span class="small muted">${esc(p.policyNo||p.mobile||'')}</span></span><span class="c2">${esc(p.type||'—')}<br><span class="small muted">${esc(p.insurer||'')}</span></span><span class="num c3">${money(p.premium)}</span><span style="text-align:right">${chipH(p)}<br><span class="small muted num">${fmtD(p.expiry)}</span></span></button>`).join('')||`<p class="empty muted">${P.length?'No policies match.':loaded?'No policies yet. Import her Excel sheet or add one.':'Loading…'}</p>`)+
   (r.length>showN?`<button data-more style="margin:10px">Show ${Math.min(150,r.length-showN)} more</button>`:'');
  $('#pdet').innerHTML=detail(P.find(p=>p.id===sel));
  $('#pol').classList.toggle('open',!!sel)}

let cq='',csel=null;
const ckey=n=>String(n||'').trim().toLowerCase();
function clientList(){const g={};P.forEach(p=>{const k=ckey(p.name);if(!k)return;const c=g[k]=g[k]||{key:k,name:p.name,phones:[],ps:[]};c.ps.push(p);if(p.mobile&&!c.phones.includes(p.mobile))c.phones.push(p.mobile)});
  return Object.values(g).map(c=>{const live=c.ps.filter(p=>!['renewed','not_renewing'].includes(p.status));
    c.premium=live.reduce((s,p)=>s+(+p.premium||0),0);c.expired=live.filter(p=>state(p)==='expired').length;c.soon=live.filter(p=>state(p)==='soon').length;
    c.plans=plans().filter(x=>ckey(x.client)===c.key);c.late=c.plans.some(x=>x.late.length);c.owed=c.plans.reduce((s,x)=>s+x.owed,0);
    c.next=live.filter(p=>days(p.expiry)>=0).sort((a,b)=>a.expiry<b.expiry?-1:1)[0];return c}).sort((a,b)=>String(a.name).localeCompare(String(b.name)))}
function renderClients(){const m=$('#main');
  if(m.dataset.view!=='clients'){m.dataset.view='clients';
    m.innerHTML=`<div class="tools-wrap"><div class="tools"><input id="cq" type="search" placeholder="Search a client by name, phone or policy no." aria-label="Search clients"><span class="small muted" id="ccount"></span></div></div>
    <div class="pol" id="cpol"><div class="list" id="clist"></div><div class="sticky" id="cdet"></div></div>`;
    $('#cq').value=cq;$('#cq').oninput=e=>{cq=e.target.value;paintClients()}}
  paintClients()}
function paintClients(){
  const all=clientList(),q=cq.trim().toLowerCase(),qd=q.replace(/\D/g,'');
  const r=all.filter(c=>!q||c.key.includes(q)||(qd.length>=3&&c.phones.some(x=>String(x).replace(/\D/g,'').includes(qd)))||c.ps.some(p=>String(p.policyNo).toLowerCase().includes(q))||[CI[c.key]?.email,CI[c.key]?.idNo].some(v=>q&&String(v||'').toLowerCase().includes(q)));
  $('#ccount').textContent=q?`${r.length} of ${all.length} clients`:`${all.length} clients`;
  $('#clist').innerHTML=`<div class="row head"><span>Client</span><span class="c2">Policies</span><span class="c3">Premium</span><span></span></div>`+(r.map(c=>`<button class="row ${c.key===csel?'sel':''}" data-csel="${esc(c.key)}"><span><b style="font-weight:500">${esc(c.name)}</b><br><span class="small muted">${esc(c.phones.join(' · '))}</span></span><span class="c2">${c.ps.length} polic${c.ps.length>1?'ies':'y'}</span><span class="num c3">${money(c.premium)}</span><span style="text-align:right">${c.expired?`<span class="pill" style="--c:var(--red)"><i></i>${c.expired} expired</span>`:c.late?`<span class="pill" style="--c:var(--red)"><i></i>Instalment late</span>`:c.soon?`<span class="pill" style="--c:var(--yel)"><i></i>Renewal soon</span>`:c.next?`<span class="small muted">Next ${fmtShort(c.next.expiry)}</span>`:''}</span></button>`).join('')||`<p class="empty muted">${all.length?'No client matches that search.':'No clients yet. They appear here when you add policies.'}</p>`);
  const cc=all.find(c=>c.key===csel);$('#cdet').innerHTML=clientCard(cc);if(cc&&cedit===cc.key)wireClientForm(cc);
  $('#cpol').classList.toggle('open',!!csel)}
function clientCard(c){
  if(!c)return `<div class="det empty"><h3>Pick a client</h3><p class="muted small">Their policies, instalments, claims and trips show here.</p></div>`;
  const since=c.ps.map(p=>p.issueDate).filter(Boolean).sort()[0],wa=phone(c.phones[0]);
  const cl=CL.filter(x=>ckey(x.client)===c.key),tr=TR.filter(t=>t.pax.some(x=>ckey(x.name)===c.key));
  const sec=(t,body)=>`<p class="muted" style="margin:14px 0 4px">${t}</p>${body}`;
  const pol=c.ps.slice().sort((a,b)=>String(b.expiry).localeCompare(String(a.expiry))).map(p=>`<button class="citem" data-copen="${esc(p.id)}"><span><b>${esc(p.type||'Policy')}</b> · ${esc(p.insurer||'—')}<br><span class="small muted">${esc(p.policyNo||'')} · ${money(p.premium)}</span></span>${chipH(p)}</button>`).join('');
  const ins=c.plans.map(x=>`<button class="citem" data-cplan="${esc(x.id)}"><span><b>${x.parts.filter(y=>y.paid).length} of ${x.parts.length} paid</b><br><span class="small muted">${esc(x.policyNo||'')}${x.insurer?' · '+esc(x.insurer):''}</span></span><span style="text-align:right">${planChip(x)}<br><span class="small muted num">${money(x.owed)} owed</span></span></button>`).join('');
  const cls=cl.map(x=>`<button class="citem" data-cclaim="1"><span><b>${esc(x.what||'Claim')}</b><br><span class="small muted">${esc(x.insurer||'')}${x.date?' · '+fmtD(x.date):''}</span></span><span style="text-align:right"><span class="pill" style="--c:${x.status==='settled'?'var(--grn)':'var(--yel)'}"><i></i>${x.status==='settled'?'Settled':'Pending'}</span><br><span class="small muted num">${money(x.amount)}</span></span></button>`).join('');
  const trs=tr.map(t=>`<button class="citem" data-ctrip="${esc(t.id)}"><span><b>${esc(t.countries||'Trip')}</b><br><span class="small muted">${fmtShort(t.depart)} → ${fmtShort(t.ret)}</span></span>${tripChip(t)}</button>`).join('');
  return `<div class="det">
   <button class="back" data-act="back" style="margin-bottom:12px">← Back to clients</button>
   <h2>${esc(c.name)}</h2>
   <p class="muted" style="margin:4px 0 10px">${esc(c.phones.join(' · ')||'No phone number')}${since?' · client since '+pd(since).toLocaleDateString('en-GB',{month:'short',year:'numeric'}):''}</p>
   <div style="display:flex;flex-wrap:wrap;gap:6px">${c.expired?`<span class="pill" style="--c:var(--red)"><i></i>${c.expired} expired</span>`:''}${c.soon?`<span class="pill" style="--c:var(--yel)"><i></i>${c.soon} renewal${c.soon>1?'s':''} soon</span>`:''}${c.late?`<span class="pill" style="--c:var(--red)"><i></i>Instalment late</span>`:''}${!c.expired&&!c.soon&&!c.late?`<span class="pill" style="--c:var(--grn)"><i></i>All up to date</span>`:''}</div>
   <div class="kv" style="margin-top:12px"><span>Premium per year</span><span>${money(c.premium)}</span></div>
   ${c.owed?`<div class="kv"><span>Still owed on instalments</span><span style="${c.late?'color:var(--red)':''}">${money(c.owed)}</span></div>`:''}
   ${clientInfoBlock(c)}
   ${sec(`Policies (${c.ps.length})`,pol)}
   ${ins?sec('Instalments',ins):''}
   ${cls?sec('Claims',cls):''}
   ${trs?sec('Travel',trs):''}
   ${docsBlock('client',c.key,[...c.ps.flatMap(p=>DOCS.filter(d=>d.kind==='policy'&&d.ref===p.id).map(d=>({d,src:(p.type||'Policy')+' policy'}))),...c.plans.flatMap(x=>DOCS.filter(d=>d.kind==='plan'&&d.ref===x.id).map(d=>({d,src:'Instalment agreement'}))),...tr.flatMap(t=>DOCS.filter(d=>d.kind==='trip'&&d.ref===t.id).map(d=>({d,src:'Travel form'})))])}
   <div class="acts">${wa?`<a class="dark" href="https://wa.me/${wa}" target="_blank" rel="noopener">◯ WhatsApp</a>`:''}<button data-act="newforclient" data-ckey="${esc(c.key)}">＋ New policy for this client</button><button data-act="clientpol" data-ckey="${esc(c.key)}">Open in Policies</button></div>
  </div>`}

function renderClaims(){
  const rows=CL.slice().sort((a,b)=>(a.status==='settled')-(b.status==='settled')||String(b.date).localeCompare(String(a.date)));
  $('#main').innerHTML=`<div class="page"><div class="card" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><h2>Claims</h2><p class="muted" style="margin:6px 0 0">${pendingClaims().length} pending, ${CL.length-pendingClaims().length} settled.</p></div><button class="dark" data-act="newclaim">＋ New claim</button></div>
   <div class="list">${rows.map(c=>`<div class="row" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1.4fr) auto auto"><span><b style="font-weight:500">${esc(c.client)}</b><br><span class="small muted">${esc(c.insurer||'')}</span></span><span class="c2">${esc(c.what||'')}<br><span class="small muted">${fmtD(c.date)}</span></span><span class="num c3">${money(c.amount)}</span><span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="pill" data-act="claimst" data-cid="${esc(c.id)}" style="--c:${c.status==='settled'?'var(--grn)':'var(--yel)'}"><i></i>${c.status==='settled'?'Settled':'Pending'}</button><button class="pill" data-act="claimdel" data-cid="${esc(c.id)}" style="color:var(--red)">Delete</button></span></div>`).join('')||'<p class="empty muted">No claims yet.</p>'}</div></div>`}
function renderClaimForm(){
  $('#main').innerHTML=`<div class="card solid page" style="max-width:760px"><h2>New claim</h2>
  <form class="form" id="cf" novalidate style="margin-top:18px">
   <label>Client *<input id="c_client" list="dl_c" placeholder="Marie-Claire Hoareau"></label>
   <label>Insurance company<input id="c_ins" list="dl_i" placeholder="SACOS Insurance"></label>
   <label>What happened<input id="c_what" placeholder="Accident"></label>
   <label>Date<input id="c_date" type="date" value="${ymd(today())}"></label>
   <label>Amount claimed (SCR)<input id="c_amt" inputmode="decimal" placeholder="23500"></label>
   <p class="err full" id="cerr"></p>
   <div class="full" style="display:flex;gap:8px"><button class="dark" type="submit">Save claim</button><button type="button" data-v="claims">Cancel</button></div></form>
   <datalist id="dl_c">${[...new Set(P.map(p=>p.name))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="dl_i">${[...new Set([...INS,...P.map(x=>x.insurer)].filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`;
  $('#cf').onsubmit=async e=>{e.preventDefault();const client=$('#c_client').value.trim();if(!client){$('#cerr').textContent='Enter the client\'s name.';return}
    const a=String($('#c_amt').value).replace(/[^0-9.]/g,'');
    try{await run(sb.from('claims').insert({client,insurer:$('#c_ins').value.trim()||null,what:$('#c_what').value.trim()||null,claim_date:$('#c_date').value||null,amount:a?+a:null,status:'pending'}));toast('Claim saved');await loadAll();go('claims')}catch(err){$('#cerr').textContent=errText(err)}}}

function renderReports(){
  const t=today(),months=[];for(let i=11;i>=0;i--){const d=new Date(t.getFullYear(),t.getMonth()-i,1);months.push([d.getFullYear()+'-'+pad(d.getMonth()+1),d.toLocaleDateString('en-GB',{month:'short',year:'2-digit'})])}
  const byM=Object.fromEntries(months.map(([k])=>[k,0]));P.forEach(p=>{const k=String(p.issueDate||'').slice(0,7);if(k in byM)byM[k]+=+p.premium||0});
  const grp=f=>{const g={};P.forEach(p=>{const k=p[f]||'Other';g[k]=(g[k]||0)+(+p.premium||0)});return Object.entries(g).sort((a,b)=>b[1]-a[1])};
  const bars=arr=>{const mx=Math.max(1,...arr.map(x=>x[1]));return arr.map(([l,v])=>`<div class="hbar"><span>${esc(l)}</span><div><i style="width:${v/mx*100}%"></i></div><span class="num">${money(v)}</span></div>`).join('')||'<p class="muted">No policies yet.</p>'};
  $('#main').innerHTML=`<div class="page" style="display:grid;gap:18px"><div class="card"><h2>Premium written, last 12 months</h2><div style="margin-top:12px">${bars(months.map(([k,l])=>[l,byM[k]]))}</div></div>
   <div class="card"><h2>Premium by type</h2><div style="margin-top:12px">${bars(grp('type'))}</div></div>
   <div class="card"><h2>Premium by company</h2><div style="margin-top:12px">${bars(grp('insurer'))}</div></div></div>`}

function planFor(p){if(!p)return null;const PL=plans();return PL.find(x=>x.id==='plan-'+p.id)||(p.policyNo?PL.find(x=>x.policyNo===p.policyNo&&x.client.toLowerCase()===String(p.name).toLowerCase()):null)||null}
function renderForm(){
  const f=form,p=f.p||{},ed=f.mode==='edit',hasPlan=ed?planFor(p):null;
  $('#main').innerHTML=`<div class="card solid page" style="max-width:920px"><h2>${ed?'Edit policy':f.mode==='renew'?'Renew policy':'New policy'}</h2>
  <p class="muted" style="margin:4px 0 14px">${f.mode==='renew'?'The old policy will be marked renewed. Check the premium and policy number.':'The expiry date fills itself in from the issue date and the number of months.'}</p>
  <form class="form" id="pf" novalidate>
   <label>Name of insured *<input id="f_name" list="dl_pc2" value="${esc(p.name)}" placeholder="Marie-Helene Marie" autocomplete="off"></label>
   <label>Mobile number<input id="f_mobile" value="${esc(p.mobile)}" inputmode="tel" placeholder="2515588"></label>
   <label>Type of insurance<input id="f_type" list="dl_t" value="${esc(p.type)}" placeholder="Motor"></label>
   <label>Insurance company<input id="f_ins" list="dl_i" value="${esc(p.insurer)}" placeholder="Sacos"></label>
   <label>Policy number<input id="f_pol" value="${esc(p.policyNo)}" placeholder="MPV-25-PRA-P00047557"></label>
   <label>What is insured<input id="f_what" value="${esc(p.insured)}" placeholder="Fishing vessel Bon Espoir"></label>
   <label>Issue date *<input id="f_iss" type="date" value="${esc(p.issueDate)}"></label>
   <label>Months<select id="f_mon">${[12,6,3,1].map(n=>`<option ${+(p.months||12)===n?'selected':''}>${n}</option>`).join('')}</select></label>
   <label>Sum insured (SCR)<input id="f_sum" inputmode="decimal" value="${esc(p.sumInsured??'')}" placeholder="1500000"></label>
   <label>Premium incl. taxes (SCR)<input id="f_prem" inputmode="decimal" value="${esc(p.premium??'')}" placeholder="3467"></label>
   <label>Expiry date<input id="f_exp" type="date" value="${esc(p.expiry)}"></label>
   <label>Comment<input id="f_com" value="${esc(p.comment)}" placeholder="S46720"></label>
   <div class="full"><p class="fl">How is it paid?</p>
    ${hasPlan?`<div class="paynote"><span>Paid with instalments · ${hasPlan.parts.filter(x=>x.paid).length} of ${hasPlan.parts.length} paid · ${money(hasPlan.owed)} still owed</span><button type="button" data-act="openplan" data-id="${esc(p.id)}">Open instalments</button></div>`
    :`<div class="seg" role="radiogroup" aria-label="How is it paid"><button type="button" class="segb on" data-pay="full" role="radio" aria-checked="true">Paid in full</button><button type="button" class="segb" data-pay="inst" role="radio" aria-checked="false">With instalments</button></div>`}
   </div>
   <div class="full instbox" id="instbox" hidden>
    <div class="form">
     <label>No. of instalments agreed<select id="j_n">${[2,3,4,5,6,7,8,9,10,11,12].map(n=>`<option ${n===5?'selected':''}>${n}</option>`).join('')}</select></label>
     <label>One instalment every<select id="j_ev"><option value="1">1 month</option><option value="2">2 months</option><option value="3">3 months</option></select></label>
     <label>First instalment due *<input id="j_first" type="date"></label>
     <label>Date signed<input id="j_sign" type="date" value="${ymd(today())}"></label>
     <label class="full">Contact person<input id="j_con" placeholder="Jeffrey"></label>
     <div class="full"><p class="fl">Instalments</p><div class="ihead"><span>#</span><span>Due date</span><span>Amount due (SCR)</span><span>Date received</span><span>Receipt no.</span></div><div id="irows"></div><p class="small" id="isum" style="margin:6px 0 0"></p></div>
    </div>
   </div>
   <p class="err full" id="ferr"></p>
   <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="dark" type="submit" id="fsave">Save policy</button><button type="button" data-act="cancel">Cancel</button></div>
  </form><datalist id="dl_t">${[...new Set([...TYPES,...P.map(x=>x.type)].filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="dl_i">${[...new Set([...INS,...P.map(x=>x.insurer)].filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><datalist id="dl_pc2">${[...new Set(P.map(x=>x.name).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>`;
  let inst=false,R=[],firstTouched=false;
  const num=v=>{const s=String(v).replace(/[^0-9.]/g,'');return s?+s:0};
  const sum=()=>{const s=Math.round(R.reduce((a,x)=>a+(+x.amount||0),0)*100)/100,t=num($('#f_prem').value);$('#isum').innerHTML=R.length?`Total of instalments: <b>${money(s)}</b>${t&&Math.abs(s-t)>0.009?` <span style="color:var(--red)">· differs from the premium by ${money(Math.abs(s-t))}</span>`:''}`:'<span class="muted">Enter the premium and the issue date to work out the instalments.</span>'};
  const draw=()=>{$('#irows').innerHTML=R.map((x,i)=>`<div class="irow" data-i="${i}"><span class="pn">${i+1}</span><input type="date" data-f="due" aria-label="Due date ${i+1}" value="${esc(x.due)}"><input inputmode="decimal" data-f="amount" aria-label="Amount due ${i+1}" value="${x.amount?esc(x.amount):''}"><input type="date" data-f="received" aria-label="Date received ${i+1}" value="${esc(x.received)}"><input data-f="receipt" aria-label="Receipt number ${i+1}" placeholder="Receipt no." value="${esc(x.receipt)}"></div>`).join('');sum()};
  const gen=()=>{if(!inst)return;const t=num($('#f_prem').value),n=+$('#j_n').value,ev=+$('#j_ev').value,fd=$('#j_first').value;if(!t||!fd){R=[];return draw()}
    const base=Math.floor(t/n),old=R;R=[];for(let i=0;i<n;i++)R.push({due:i?addMonths(fd,ev*i):fd,amount:i===n-1?Math.round((t-base*(n-1))*100)/100:base,received:old[i]?.received||'',receipt:old[i]?.receipt||''});draw()};
  const auto=()=>{const v=addMonths($('#f_iss').value,$('#f_mon').value);if(v)$('#f_exp').value=v;if(!firstTouched&&$('#j_first')){$('#j_first').value=$('#f_iss').value;gen()}};
  $('#f_iss').oninput=auto;$('#f_mon').onchange=auto;
  $('#f_name').addEventListener('change',()=>{if(ed)return;const ex=P.filter(x=>x.name.toLowerCase()===$('#f_name').value.trim().toLowerCase()).sort((a,b)=>String(b.issueDate).localeCompare(String(a.issueDate)))[0];if(ex&&!$('#f_mobile').value)$('#f_mobile').value=ex.mobile});
  document.querySelectorAll('.segb').forEach(b=>b.onclick=()=>{inst=b.dataset.pay==='inst';document.querySelectorAll('.segb').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)});$('#instbox').hidden=!inst;$('#fsave').textContent=inst?'Save policy and instalments':'Save policy';if(inst){if(!$('#j_first').value)$('#j_first').value=$('#f_iss').value;gen()}});
  ['f_prem','j_first'].forEach(id=>$('#'+id).addEventListener('input',()=>{if(id==='j_first')firstTouched=true;gen()}));
  ['j_n','j_ev'].forEach(id=>$('#'+id).addEventListener('change',gen));
  $('#irows').addEventListener('input',e=>{const r=e.target.closest('.irow');if(!r)return;const x=R[+r.dataset.i],k=e.target.dataset.f;x[k]=k==='amount'?num(e.target.value):e.target.value;sum()});
  $('#pf').addEventListener('input',()=>$('#ferr').textContent='');
  $('#pf').onsubmit=async e=>{e.preventDefault();const err=m=>{$('#ferr').textContent=m};
    const n=s=>{const v=String(s).replace(/[^0-9.]/g,'');return v?+v:null};
    const o={name:$('#f_name').value.trim(),mobile:$('#f_mobile').value.trim(),type:$('#f_type').value.trim(),insurer:$('#f_ins').value.trim(),policyNo:$('#f_pol').value.trim(),insured:$('#f_what').value.trim(),issueDate:$('#f_iss').value,months:+$('#f_mon').value,sumInsured:n($('#f_sum').value),premium:n($('#f_prem').value),expiry:$('#f_exp').value||addMonths($('#f_iss').value,$('#f_mon').value),comment:$('#f_com').value.trim(),status:ed?(p.status||''):'',aware:ed?!!p.aware:false,renewedFrom:ed?p.renewedFrom:f.mode==='renew'?p.id:''};
    if(!o.name)return err('Enter the name of the insured.');
    if(!o.issueDate&&!o.expiry)return err('Enter the issue date or the expiry date.');
    if(inst){if(!o.premium)return err('Enter the premium so the instalments can be worked out.');
      if(!R.length)return err('Enter the first instalment due date.');
      if(R.some(x=>!x.due||!(+x.amount>0)))return err('Every instalment needs a due date and an amount.')}
    $('#fsave').disabled=true;
    try{o.id=ed?p.id:slug(o.policyNo||o.name)+'_'+(o.issueDate||o.expiry);
      if(!ed&&P.some(x=>x.id===o.id))o.id+='-'+Date.now().toString(36);
      await savePolicy(o);
      if(f.mode==='renew')await patchPolicy(p.id,{status:'renewed'})}
    catch(e2){$('#fsave').disabled=false;return err(errText(e2))}
    let planErr='';
    if(inst){const plan='plan-'+o.id,nn=R.length,ev=+$('#j_ev').value,now=new Date().toISOString();
      const common={client:o.name,mobile:o.mobile||null,policy_no:o.policyNo||null,insurer:o.insurer||null,period_from:o.issueDate||null,period_to:o.expiry||null,total_premium:o.premium,contact_name:$('#j_con').value.trim()||null,signed_date:$('#j_sign').value||null};
      const rows=R.map((x,i)=>({id:plan+'-'+(i+1),plan_id:plan,...common,part:i+1,parts:nn,amount:+x.amount,due_date:x.due,paid:!!x.received,paid_date:x.received||null,receipt_no:x.receipt||null,cover_from:x.due,cover_to:R[i+1]?.due?dayBefore(R[i+1].due):(o.expiry||dayBefore(addMonths(x.due,ev))),updated_at:now}));
      try{await run(sb.from('installments').upsert(rows));insel=plan}catch(e3){planErr=/column|schema cache|relation|does not exist/i.test(e3?.message||'')?'The policy was saved, but the instalments were not: run update-travel-installments.sql in Supabase, then add them in Installments.':'The policy was saved, but the instalments were not. Add them in Installments.'}}
    sel=o.id;todaySel=null;const back=f.back||'policies';form=null;
    toast(planErr?'Policy saved, instalments not saved':ed?'Policy updated':inst?'Policy and instalments saved':'Policy saved');await loadAll();go(back);if(planErr)setTimeout(()=>alertBox(planErr),50)}}
function alertBox(msg){const m=$('#main'),d=document.createElement('div');d.className='warn';d.style.margin='0 0 14px';d.textContent=msg;m.prepend(d)}

let imp=null;
function renderImport(){
  $('#main').innerHTML=`<div class="card solid page" style="max-width:860px"><h2>Import from Excel</h2>
   <p class="muted" style="margin:6px 0 14px">Choose the Blessed Insurance database file (.xlsx). The sheet with the "Name of Insured" heading is read: name, mobile, type, company, policy number, issue date, months, sum insured, premium, comment, expiry date and the Aware / Not Renew notes. Importing again updates the same policies instead of doubling them.</p>
   <input type="file" id="xf" accept=".xlsx,.xls,.xlsm,.csv">
   <div id="ires" style="margin-top:18px"></div></div>`;
  $('#xf').onchange=async e=>{const file=e.target.files[0];if(!file)return;const out=$('#ires');
    if(!window.XLSX){out.innerHTML='<p class="err">The Excel reader did not load. Check the internet connection and reopen the page.</p>';return}
    out.innerHTML='<p class="muted">Reading…</p>';
    try{imp=parseBook(XLSX.read(await file.arrayBuffer(),{type:'array'}))}catch(err){imp=null}
    if(!imp||!imp.rows.length){out.innerHTML='<p class="err">No policies found. Make sure the sheet has a "Name of Insured" heading.</p>';return}
    out.innerHTML=`<p><b>${imp.rows.length} policies</b> found on the sheet "${esc(imp.sheet)}". First few:</p><div class="list">${imp.rows.slice(0,5).map(p=>`<div class="row"><span>${esc(p.name)}</span><span class="c2">${esc(p.type)} · ${esc(p.insurer)}</span><span class="num c3">${money(p.premium)}</span><span class="small">${fmtD(p.expiry)}</span></div>`).join('')}</div>
     <p class="small muted">${imp.noDate?imp.noDate+' rows have no dates and will show as "No expiry date".':''}</p><button class="dark" id="goImp">Import ${imp.rows.length} policies</button> <span id="prog" class="small muted"></span>`;
    $('#goImp').onclick=runImport}}
function parseBook(wb){
  const num=v=>{if(typeof v==='number')return v;const s=String(v??'').replace(/[^0-9.\-]/g,'');return s&&!isNaN(+s)?+s:null};
  const dt=v=>{if(typeof v==='number'&&v>20000){const c=XLSX.SSF.parse_date_code(v);return c?c.y+'-'+pad(c.m)+'-'+pad(c.d):''}
    const m=String(v??'').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);if(!m)return '';let y=+m[3];if(y<100)y+=2000;return y+'-'+pad(+m[2])+'-'+pad(+m[1])};
  for(const sn of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});
    const hi=rows.findIndex(r=>r.some(c=>/name\s*of\s*insured/i.test(String(c))));if(hi<0)continue;
    const h=rows[hi].map(c=>String(c).toLowerCase().replace(/\s+/g,' ').trim()),col=re=>h.findIndex(c=>re.test(c));
    const C={name:col(/name of insured/),mob:col(/mobile/),type:col(/type/),ins:col(/^compa|company|insurer/),pol:col(/policy/),iss:col(/issue date/),mon:col(/issue mon|month/),sum:col(/sum/),prem:col(/prem/),com:col(/comment/),exp:col(/expir/)};
    const get=(r,i)=>i<0?'':r[i];const money2=(r,i)=>{if(i<0)return null;const a=num(r[i]);return a!=null&&String(r[i]).trim()!=='R'?a:num(r[i+1])};
    const seen={},out=[];let noDate=0;
    rows.slice(hi+1).forEach(r=>{const name=String(get(r,C.name)).trim();if(!name)return;
      const iss=dt(get(r,C.iss)),mon=num(get(r,C.mon))||12;let exp=dt(get(r,C.exp));if(!exp&&iss)exp=addMonths(iss,mon);if(!iss&&!exp)noDate++;
      const note=C.exp>=0?String(r[C.exp+1]??'')+' '+String(r[C.exp+2]??''):'';
      const p={name,mobile:String(get(r,C.mob)).trim(),type:String(get(r,C.type)).trim(),insurer:String(get(r,C.ins)).trim(),policyNo:String(get(r,C.pol)).trim(),issueDate:iss,months:mon,sumInsured:money2(r,C.sum),premium:money2(r,C.prem),comment:String(get(r,C.com)).trim(),expiry:exp,status:/not\s*renew/i.test(note)?'not_renewing':'',aware:/aware/i.test(note)};
      let id=slug(p.policyNo||p.name)+'_'+(iss||exp||'nodate');if(seen[id])id+='-'+(++seen[id]);else seen[id]=1;p.id=id;out.push(p)});
    return {sheet:sn,rows:out,noDate}}
  return null}
async function runImport(){
  const b=$('#goImp');b.disabled=true;let done=0,bad=0;
  const rows=imp.rows.map(p=>{const old=P.find(x=>x.id===p.id);if(old){if(old.status==='renewed')p.status='renewed';if(old.insured)p.insured=old.insured;if(old.renewedFrom)p.renewedFrom=old.renewedFrom}return toRow(p)});
  for(let i=0;i<rows.length;i+=200){const chunk=rows.slice(i,i+200);
    try{await run(sb.from('policies').upsert(chunk))}catch(e){bad+=chunk.length}
    done+=chunk.length;$('#prog').textContent=`Saved ${done} of ${rows.length}…`}
  $('#prog').textContent=bad?`Done, but ${bad} could not be saved. Try importing again.`:`All ${done} policies imported.`;
  toast('Import finished');b.disabled=false;loadAll()}

function renderSettings(){
  $('#main').innerHTML=`<div class="card solid page" style="max-width:680px"><h2>Settings</h2>
   <form class="form" id="sf" style="margin-top:18px"><label class="full">Name for the greeting<input id="s_name" value="${esc(greetName())}" placeholder="Ferra"></label>
   <div class="full"><button class="dark" type="submit">Save</button> <button type="button" data-go="import">Import from Excel</button></div></form>
   <p class="muted" style="margin-top:20px">${P.length} policies, ${CL.length} claims, ${TR.length} travel forms and ${plans().length} installment plans are stored. Signed in as ${esc(session?.user?.email||'')}.</p>
   <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><h3>Backup</h3>
   <p class="muted" style="margin:6px 0 10px">Downloads everything as one Excel file: policies, clients, instalments, claims and travel. The Policies sheet can be imported back in with Import from Excel. ${settings.last_backup?'Last backup: '+fmtD(settings.last_backup)+'.':'No backup made yet.'}</p>
   <button class="dark" data-act="export">Download backup</button></div>
   <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><h3>Sample data</h3>
   <p class="muted" style="margin:6px 0 10px">Adds example policies, a claim, travel forms and installment plans so you can see how everything works. Their dates move with today, so there is always something to chase. Remove them before importing her real data.</p>
   <button data-act="samples">Add sample data</button> <button data-act="unsamples" style="color:var(--red)">Remove sample data</button></div>
   <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><button data-act="logout">Sign out</button></div></div>`;
  $('#sf').onsubmit=async e=>{e.preventDefault();try{await run(sb.from('settings').upsert({id:'main',name:$('#s_name').value.trim()}));settings={name:$('#s_name').value.trim()};toast('Saved')}catch(err){toast(errText(err))}}}

function renderLogin(msg){
  $('#main').innerHTML=`<div class="card solid login"><img src="img/logo.jpg" alt=""><h2 style="margin-top:12px">Blessed Insurance Broker</h2><p class="muted" style="margin:6px 0 0">Sign in to see the policies.</p>
   <form class="form" id="lf" novalidate><label>Email<input id="l_email" type="email" autocomplete="username"></label><label>Password<input id="l_pw" type="password" autocomplete="current-password"></label><p class="err" id="lerr">${esc(msg||'')}</p><button class="dark" type="submit">Sign in</button></form></div>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();const email=$('#l_email').value.trim(),password=$('#l_pw').value;
    if(!email||!password){$('#lerr').textContent='Enter your email and password.';return}
    $('#lerr').textContent='Signing in…';
    const{error}=await sb.auth.signInWithPassword({email,password});
    if(error)$('#lerr').textContent=/invalid/i.test(error.message)?'That email or password is wrong.':error.message}}

function renderSetup(){
  $('#main').innerHTML=`<div class="card solid login" style="text-align:left"><h2>Connect Supabase</h2><p class="muted">Open <b>js/config.js</b> and paste your Supabase project URL and anon key, then reload this page. The README explains each step.</p></div>`}

// ---------- travel, installments, renewals, calendar ----------
let TR=[],IN=[],missing=new Set(),trsel=null,trf='up',trq='',insel=null,inf='owing',rsel=null,rf=90,calM=null,calDay=null,trform=null;
const trFrom=r=>({id:r.id,countries:r.countries||'',plan:r.travel_plan||'',airline:r.airline||'',flight:r.flight_no||'',depart:r.depart||'',ret:r.return_date||'',policyNo:r.policy_no||'',amount:r.amount==null?null:+r.amount,phone:r.phone||'',insurer:r.insurer||'',pax:Array.isArray(r.passengers)?r.passengers:[],notes:r.notes||'',formDate:r.form_date||'',officer:r.officer||''});
const trTo=t=>({id:t.id,client:t.pax.find(x=>x.name)?.name||null,countries:t.countries||null,travel_plan:t.plan||null,airline:t.airline||null,flight_no:t.flight||null,depart:t.depart||null,return_date:t.ret||null,policy_no:t.policyNo||null,amount:t.amount??null,phone:t.phone||null,insurer:t.insurer||null,passengers:t.pax.map(x=>({name:x.name||'',passport:x.passport||'',dob:x.dob||'',phone:x.phone||''})),notes:t.notes||null,form_date:t.formDate||null,officer:t.officer||null,updated_at:new Date().toISOString()});
const inFrom=r=>({id:r.id,planId:r.plan_id||r.id,client:r.client||'',mobile:r.mobile||'',policyNo:r.policy_no||'',part:r.part||1,parts:r.parts||1,amount:r.amount==null?0:+r.amount,due:r.due_date||'',paid:!!r.paid,paidDate:r.paid_date||'',receipt:r.receipt_no||'',coverFrom:r.cover_from||'',coverTo:r.cover_to||'',insurer:r.insurer||'',debtor:r.debtor_code||'',nin:r.nin||'',perFrom:r.period_from||'',perTo:r.period_to||'',agreed:r.total_premium==null?null:+r.total_premium,loading:r.loading||'',contact:r.contact_name||'',signed:r.signed_date||''});
const fmtShort=s=>{const d=pd(s);return d?d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'—'};
const fmtSlash=s=>{const d=pd(s);return d?pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear():''};
const PAYC='#2f7de1';
function sure(t,msg){if(t.dataset.sure==='1')return true;const o=t.textContent;t.dataset.sure='1';t.textContent=msg||'Tap again to delete';setTimeout(()=>{if(t.isConnected){t.dataset.sure='';t.textContent=o}},4000);return false}
const needSql=()=>`<div class="card solid page" style="max-width:640px"><h2>One more step in Supabase</h2><p class="muted" style="margin:8px 0 0">This page needs its new table. In Supabase open <b>SQL Editor</b>, click <b>New query</b>, paste everything from <b>update-travel-installments.sql</b> and click <b>Run</b>. Then reload this page.</p></div>`;

const tripName=t=>{const n=t.pax.filter(x=>x.name).map(x=>x.name);return n.length?n[0]+(n.length>1?' + '+(n.length-1):''):'No passenger name'};
function tripState(t){const d=days(t.depart),r=days(t.ret);
  if(d==null)return['up','#9a9a9a','No travel date'];
  if(d>0)return['up',d<=7?'var(--org)':'var(--yel)',d===1?'Leaves tomorrow':'Leaves in '+d+' days'];
  if(r==null||r>=0)return['away','var(--pur)',d===0?'Leaves today':r==null?'Travelling':r===0?'Back today':'Travelling, back in '+r+' day'+(r===1?'':'s')];
  return['back','var(--grn)','Back home']}
const tripChip=t=>{const[,c,l]=tripState(t);return `<span class="pill" style="--c:${c}"><i></i>${esc(l)}</span>`};
const soonTrips=()=>TR.filter(t=>{const d=days(t.depart);return d!=null&&d>=0&&d<=7});

function renderTravel(){const m=$('#main');
  if(missing.has('travel')){m.dataset.view='';m.innerHTML=needSql();return}
  if(m.dataset.view!=='travel'){m.dataset.view='travel';
    m.innerHTML=`<div class="totals" id="ttots"></div>
    <div class="tools-wrap"><div class="tools"><input id="tq" type="search" placeholder="Search name, passport, country or policy no." aria-label="Search trips"><button class="dark" data-act="newtrip">＋ New travel form</button></div><div class="tools" id="tchips"></div></div>
    <div class="pol" id="tpol"><div class="list" id="tlist"></div><div class="sticky" id="tdet"></div></div>`;
    $('#tq').value=trq;$('#tq').oninput=e=>{trq=e.target.value;paintTravel()}}
  paintTravel()}
function paintTravel(){
  const q=trq.trim().toLowerCase(),yr=String(today().getFullYear());
  const r=TR.filter(t=>{if(trf!=='all'&&tripState(t)[0]!==trf)return false;
    return !q||[t.countries,t.policyNo,t.phone,t.flight,t.airline,...t.pax.flatMap(x=>[x.name,x.passport])].some(v=>String(v||'').toLowerCase().includes(q))})
   .sort((a,b)=>trf==='back'||trf==='all'?String(b.depart).localeCompare(String(a.depart)):String(a.depart||'9').localeCompare(String(b.depart||'9')));
  const cnt=k=>TR.filter(t=>tripState(t)[0]===k).length,thisYr=TR.filter(t=>String(t.formDate||t.depart).startsWith(yr));
  $('#ttots').innerHTML=`<div class="tot"><span class="small muted">Leaving in 7 days</span><b>${soonTrips().length}</b></div><div class="tot"><span class="small muted">Travelling now</span><b>${cnt('away')}</b></div><div class="tot"><span class="small muted">Travel forms this year</span><b>${thisYr.length}</b></div><div class="tot"><span class="small muted">Paid this year</span><b>${money(thisYr.reduce((s,t)=>s+(+t.amount||0),0))}</b></div>`;
  $('#tchips').innerHTML=[['up','Upcoming'],['away','Travelling'],['back','Back home'],['all','All']].map(([k,l])=>`<button class="fchip ${trf===k?'on':''}" data-trf="${k}">${l} ${k==='all'?TR.length:cnt(k)}</button>`).join('');
  $('#tlist').innerHTML=`<div class="row head"><span>Passengers</span><span class="c2">Flight</span><span class="c3">Paid</span><span>Travel dates</span></div>`+(r.map(t=>`<button class="row ${t.id===trsel?'sel':''}" data-trip="${esc(t.id)}"><span><b style="font-weight:500">${esc(tripName(t))}</b><br><span class="small muted">${esc(t.countries||'—')}</span></span><span class="c2">${esc([t.airline,t.flight].filter(Boolean).join(' ')||'—')}<br><span class="small muted">${esc(t.insurer||'')}</span></span><span class="num c3">${money(t.amount)}</span><span style="text-align:right">${tripChip(t)}<br><span class="small muted num">${fmtShort(t.depart)} → ${fmtShort(t.ret)}</span></span></button>`).join('')||`<p class="empty muted">${TR.length?'No trips here.':'No travel forms yet. Tap New travel form to fill one in.'}</p>`);
  $('#tdet').innerHTML=tripDetail(TR.find(t=>t.id===trsel));
  $('#tpol').classList.toggle('open',!!trsel)}
function tripDetail(t){
  if(!t)return `<div class="det empty"><h3>Pick a trip</h3><p class="muted small">The full travel form, passengers and the print button show here.</p></div>`;
  const wa=phone(t.phone),msg=`Hello, this is Blessed Insurance Broker. Your travel insurance to ${t.countries||'your destination'} is ready${t.policyNo?' (policy no. '+t.policyNo+')':''}, covering ${fmtD(t.depart)} to ${fmtD(t.ret)}. Have a safe trip!`;
  const kv=(k,v)=>`<div class="kv"><span>${k}</span><span>${esc(v||'—')}</span></div>`;
  return `<div class="det">
   <button class="back" data-act="back" style="margin-bottom:12px">← Back to list</button>
   <h2>${esc(tripName(t))}</h2>
   <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 15px"><span class="spark dk" aria-hidden="true">✈</span>${tripChip(t)}<span class="pill">${esc(t.countries||'—')}</span></div>
   <p class="muted" style="margin:0 0 6px">Travel details</p>
   ${kv('Countries to be visited',t.countries)}${kv('Travel plan',t.plan)}${kv('Airline',t.airline)}${kv('Flight number',t.flight)}${kv('Leaving Seychelles',t.depart?fmtD(t.depart):'')}${kv('Returning Seychelles',t.ret?fmtD(t.ret):'')}${kv('Policy number',t.policyNo)}${kv('Insurance company',t.insurer)}<div class="kv"><span>Amount paid</span><span>${money(t.amount)}</span></div>${kv('Contact phone',t.phone)}
   <p class="muted" style="margin:14px 0 6px">Passengers (${t.pax.length})</p>
   <div class="scroll"><table class="ptab"><thead><tr><th>#</th><th>Full name</th><th>Passport</th><th>Date of birth</th><th>Contact</th></tr></thead><tbody>${t.pax.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.name)}</td><td>${esc(x.passport)}</td><td class="num">${x.dob?esc(fmtSlash(x.dob)):''}</td><td>${esc(x.phone)}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">No passengers</td></tr>'}</tbody></table></div>
   ${t.notes?kv('Special notes',t.notes):''}${kv('Date of form',t.formDate?fmtD(t.formDate):'')}${kv('Authorised officer',t.officer)}
   ${docsBlock('trip',t.id)}
   <div class="acts">
    ${wa?`<a class="dark" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">◯ WhatsApp</a>`:''}
    <button data-act="printtrip" data-tid="${esc(t.id)}">⎙ Print form</button>
    <button data-act="edittrip" data-tid="${esc(t.id)}">Edit</button>
    <button data-act="deltrip" data-tid="${esc(t.id)}" style="color:var(--red)">Delete</button>
   </div></div>`}
function paxRow(x,i){x=x||{};return `<div class="paxrow"><span class="pn">${i+1}</span><input aria-label="Full name" placeholder="Full name" value="${esc(x.name)}"><input aria-label="Passport number" placeholder="Passport no." value="${esc(x.passport)}"><input aria-label="Date of birth" type="date" value="${esc(x.dob)}"><input aria-label="Contact number" inputmode="tel" placeholder="Contact no." value="${esc(x.phone)}"><button type="button" class="rmx" data-act="rmpax" aria-label="Remove passenger">✕</button></div>`}
function updPax(){const rows=[...document.querySelectorAll('#pax .paxrow')];rows.forEach((r,i)=>r.querySelector('.pn').textContent=i+1);const b=$('#addpax');if(b)b.hidden=rows.length>=10}
function renderTripForm(){const t=trform.t,ed=trform.mode==='edit';
  const dl=(id,arr)=>`<datalist id="${id}">${[...new Set(arr.filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  $('#main').innerHTML=`<div class="card solid page" style="max-width:920px"><h2>${ed?'Edit travel form':'Travel insurance application form'}</h2>
  <p class="muted" style="margin:6px 0 16px">The same as her paper form. Up to 10 passengers.</p>
  <form class="form" id="tf" novalidate>
   <label class="full">Country / countries to be visited *<input id="t_c" value="${esc(t.countries)}" placeholder="South Africa"></label>
   <label>Travel plan<input id="t_plan" list="dl_plan" value="${esc(t.plan)}" placeholder="Africa"></label>
   <label>Insurance company<input id="t_ins" list="dl_ti" value="${esc(t.insurer)}" placeholder="H Savy Insurance (HSI)"></label>
   <label>Airline<input id="t_air" list="dl_air" value="${esc(t.airline)}" placeholder="Air Seychelles"></label>
   <label>Flight number<input id="t_fl" value="${esc(t.flight)}" placeholder="HM 61"></label>
   <label>Date leaving Seychelles *<input id="t_dep" type="date" value="${esc(t.depart)}"></label>
   <label>Date returning Seychelles<input id="t_ret" type="date" value="${esc(t.ret)}"></label>
   <label>Policy number<input id="t_pol" value="${esc(t.policyNo)}" placeholder="HSI/096/1/002388/2026"></label>
   <label>Amount paid (SCR)<input id="t_amt" inputmode="decimal" value="${esc(t.amount??'')}" placeholder="501.42"></label>
   <label class="full">Contact phone number<input id="t_ph" inputmode="tel" value="${esc(t.phone)}" placeholder="2515207"></label>
   <div class="full"><p class="fl">Passenger details *</p><div class="paxhead"><span>#</span><span>Full name</span><span>Passport no.</span><span>Date of birth</span><span>Contact no.</span><span></span></div><div id="pax">${(t.pax.length?t.pax:[{}]).map(paxRow).join('')}</div><button type="button" data-act="addpax" id="addpax">＋ Add passenger</button></div>
   <label class="full">Special notes / remarks<input id="t_notes" value="${esc(t.notes)}" placeholder="Done at HSI"></label>
   <label>Date<input id="t_date" type="date" value="${esc(t.formDate)}"></label>
   <label>Authorised officer<input id="t_off" value="${esc(t.officer)}"></label>
   <p class="err full" id="terr"></p>
   <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="dark" type="submit">Save travel form</button><button type="button" data-v="travel">Cancel</button></div>
  </form>
  ${dl('dl_ti',['H Savy Insurance (HSI)','SACOS Insurance','MUA Seychelles',...TR.map(x=>x.insurer),...P.map(x=>x.insurer)])}
  ${dl('dl_air',['Air Seychelles','Emirates','Qatar Airways','Ethiopian Airlines','Turkish Airlines','Kenya Airways','Air France',...TR.map(x=>x.airline)])}
  ${dl('dl_plan',['Africa','Europe','Asia','Worldwide','Worldwide excluding USA and Canada',...TR.map(x=>x.plan)])}</div>`;
  updPax();
  $('#tf').addEventListener('input',()=>$('#terr').textContent='');
  $('#tf').onsubmit=async e=>{e.preventDefault();
    const pax=[...document.querySelectorAll('#pax .paxrow')].map(r=>{const v=[...r.querySelectorAll('input')].map(i=>i.value.trim());return{name:v[0],passport:v[1],dob:v[2],phone:v[3]}}).filter(x=>x.name||x.passport||x.dob||x.phone);
    const a=String($('#t_amt').value).replace(/[^0-9.]/g,'');
    const o={id:ed?t.id:'trip-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),countries:$('#t_c').value.trim(),plan:$('#t_plan').value.trim(),insurer:$('#t_ins').value.trim(),airline:$('#t_air').value.trim(),flight:$('#t_fl').value.trim(),depart:$('#t_dep').value,ret:$('#t_ret').value,policyNo:$('#t_pol').value.trim(),amount:a?+a:null,phone:$('#t_ph').value.trim(),pax,notes:$('#t_notes').value.trim(),formDate:$('#t_date').value,officer:$('#t_off').value.trim()};
    if(!o.countries){$('#terr').textContent='Enter the country or countries to be visited.';return}
    if(!o.depart){$('#terr').textContent='Enter the date leaving Seychelles.';return}
    if(o.ret&&o.ret<o.depart){$('#terr').textContent='The return date is before the date leaving.';return}
    if(!pax.some(x=>x.name)){$('#terr').textContent='Enter at least one passenger\'s full name.';return}
    if(!o.phone)o.phone=pax.find(x=>x.phone)?.phone||'';
    try{await run(sb.from('travel').upsert(trTo(o)));trsel=o.id;trf=tripState(o)[0];trform=null;toast(ed?'Travel form updated':'Travel form saved');await loadAll();go('travel')}catch(err){$('#terr').textContent=/travel/.test(err?.message||'')&&/exist|schema/.test(err?.message||'')?'Run update-travel-installments.sql in Supabase first.':errText(err)}}}
function printTrip(t){let el=$('#printArea');if(!el){el=document.createElement('div');el.id='printArea';document.body.appendChild(el)}
  const logo=document.querySelector('.rlogo img')?.src||'';
  const row=(k,v)=>`<tr><th>${k}</th><td>${esc(v||'')}</td></tr>`,pax=Array.from({length:10},(_,i)=>t.pax[i]||{});
  el.innerHTML=`<div class="pf"><h1>BLESSED INSURANCE BROKER</h1><p class="pf-tag">Your Insurance Partner</p>${logo?`<img src="${logo}" alt="">`:''}
  <h2>TRAVEL INSURANCE APPLICATION FORM</h2><table class="pf-t">${row('Country/Countries to be Visited',t.countries)}${row('Travel Plan',t.plan)}${row('Airline',t.airline)}${row('Flight Number',t.flight)}${row('Date Leaving Seychelles',fmtSlash(t.depart))}${row('Date Returning Seychelles',fmtSlash(t.ret))}${row('Policy Number',t.policyNo)}${row('Amount Paid',t.amount!=null?'SCR '+(+t.amount).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2}):'')}${row('Contact Phone Number',t.phone)}</table>
  <h2>Passenger Details (Up to 10 Passengers)</h2><table class="pf-p"><thead><tr><th>#</th><th>Full Name</th><th>Passport Number</th><th>Date of Birth</th><th>Contact Number</th></tr></thead><tbody>${pax.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.name||'')}</td><td>${esc(x.passport||'')}</td><td>${esc(fmtSlash(x.dob))}</td><td>${esc(x.phone||'')}</td></tr>`).join('')}</tbody></table>
  <p class="pf-l">Special Notes / Remarks: <span>${esc(t.notes||'')}</span></p><p class="pf-l">Date: <span>${esc(fmtSlash(t.formDate))}</span></p><p class="pf-l">Authorized Officer: <span>${esc(t.officer||'')}</span></p></div>`;
  setTimeout(()=>window.print(),80)}

function plans(){const g={};IN.forEach(i=>{(g[i.planId]=g[i.planId]||{id:i.planId,client:i.client,mobile:i.mobile,policyNo:i.policyNo,insurer:i.insurer,debtor:i.debtor,nin:i.nin,perFrom:i.perFrom,perTo:i.perTo,agreed:i.agreed,loading:i.loading,contact:i.contact,signed:i.signed,parts:[]}).parts.push(i)});
  return Object.values(g).map(p=>{p.parts.sort((a,b)=>a.part-b.part);p.total=p.parts.reduce((s,x)=>s+x.amount,0);p.paidAmt=p.parts.filter(x=>x.paid).reduce((s,x)=>s+x.amount,0);p.owed=Math.round((p.total-p.paidAmt)*100)/100;p.next=p.parts.find(x=>!x.paid);p.late=p.parts.filter(x=>!x.paid&&days(x.due)<0);return p})}
function planChip(p){if(!p.next)return `<span class="pill" style="--c:var(--grn)"><i></i>Paid off</span>`;const n=days(p.next.due);
  if(n!=null&&n<0)return `<span class="pill" style="--c:var(--red)"><i></i>${-n} day${n===-1?'':'s'} late</span>`;
  return `<span class="pill" style="--c:${PAYC}"><i></i>${n===0?'Due today':n==null?'No due date':'Due in '+n+' day'+(n===1?'':'s')}</span>`}
const lateParts=()=>IN.filter(x=>!x.paid&&days(x.due)<0);
function renderInstallments(){const m=$('#main');m.dataset.view='';
  if(missing.has('installments')){m.innerHTML=needSql();return}
  const PL=plans(),owing=PL.filter(p=>p.next),late=PL.filter(p=>p.late.length);
  const soonAmt=IN.filter(x=>!x.paid&&days(x.due)>=0&&days(x.due)<=30).reduce((s,x)=>s+x.amount,0),lateAmt=lateParts().reduce((s,x)=>s+x.amount,0);
  const list=PL.filter(p=>inf==='all'||(inf==='owing'&&p.next)||(inf==='late'&&p.late.length)||(inf==='done'&&!p.next))
    .sort((a,b)=>(b.late.length>0)-(a.late.length>0)||String(a.next?.due||'9').localeCompare(String(b.next?.due||'9'))||a.client.localeCompare(b.client));
  const sp=PL.find(p=>p.id===insel);
  m.innerHTML=`<div class="totals"><div class="tot"><span class="small muted">Still owed</span><b>${money(owing.reduce((s,p)=>s+p.owed,0))}</b></div><div class="tot"><span class="small muted">Late payments</span><b style="${lateAmt?'color:var(--red)':''}">${money(lateAmt)}</b></div><div class="tot"><span class="small muted">Due in next 30 days</span><b>${money(soonAmt)}</b></div><div class="tot"><span class="small muted">Clients owing</span><b>${new Set(owing.map(p=>p.client.toLowerCase())).size}</b></div></div>
  <div class="tools-wrap"><div class="tools"><button class="dark" data-act="newplan">＋ New instalment agreement</button>${[['owing','Owing',owing.length],['late','Late',late.length],['done','Paid off',PL.length-owing.length],['all','All',PL.length]].map(([k,l,n])=>`<button class="fchip ${inf===k?'on':''}" data-inf="${k}">${l} ${n}</button>`).join('')}</div></div>
  <div class="pol ${sp?'open':''}"><div class="list"><div class="row head"><span>Client</span><span class="c2">Paid</span><span class="c3">Still owed</span><span>Next payment</span></div>${list.map(p=>`<button class="row ${p.id===insel?'sel':''}" data-plan="${esc(p.id)}"><span><b style="font-weight:500">${esc(p.client)}</b><br><span class="small muted">${esc(p.policyNo||p.mobile||'')}</span></span><span class="c2">${p.parts.filter(x=>x.paid).length} of ${p.parts.length} paid<span class="prog"><i style="width:${p.total?Math.round(p.paidAmt/p.total*100):0}%"></i></span></span><span class="num c3">${money(p.owed)}</span><span style="text-align:right">${planChip(p)}<br><span class="small muted num">${p.next?money(p.next.amount)+' · '+fmtShort(p.next.due):'All paid'}</span></span></button>`).join('')||`<p class="empty muted">${PL.length?'Nothing here.':'No instalment agreements yet. Tap New instalment agreement when a client pays in parts.'}</p>`}</div><div class="sticky">${planDetail(sp)}</div></div>`}
const dayBefore=s=>{const d=pd(s);if(!d)return '';d.setDate(d.getDate()-1);return ymd(d)};
const dmy=s=>{const d=pd(s);return d?pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2):''};
const dm=s=>{const d=pd(s);return d?pad(d.getDate())+'/'+pad(d.getMonth()+1):''};
let payOpen=null,plform=null;
function planDetail(p){
  if(!p)return `<div class="det empty"><h3>Pick a client</h3><p class="muted small">The instalment agreement, each payment and a WhatsApp reminder show here.</p></div>`;
  const wa=phone(p.mobile),n=p.next,late=p.late.length>0;
  const msg=n?`Hello ${p.client}, this is Blessed Insurance Broker. A reminder that instalment ${n.part} of ${p.parts.length} for your ${p.insurer?p.insurer+' ':''}insurance policy${p.policyNo?' '+p.policyNo:''}, ${money(n.amount)}, ${days(n.due)<0?'was due':'is due'} on ${fmtD(n.due)}.${days(n.due)<0?' Please note the cover lapses if the instalment is not received.':''} Still owed in total: ${money(p.owed)}. Thank you.`:'';
  const kv=(k,v)=>`<div class="kv"><span>${k}</span><span>${esc(v||'—')}</span></div>`;
  const po=p.parts.find(x=>x.id===payOpen);
  return `<div class="det">
   <button class="back" data-act="back" style="margin-bottom:12px">← Back to list</button>
   <h2>${esc(p.client)}</h2>
   <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 15px"><span class="spark dk" aria-hidden="true">✦</span>${planChip(p)}${p.insurer?`<span class="pill">${esc(p.insurer)}</span>`:''}</div>
   ${late?`<p class="warn">Instalment ${p.late[0].part} was due ${fmtD(p.late[0].due)} and has not been received. Under the agreement, the cover lapses automatically when an instalment is late.</p>`:''}
   <p class="muted" style="margin:0 0 6px">Instalment agreement</p>
   ${kv('Policy no.',p.policyNo)}${kv('Period of insurance',p.perFrom?fmtD(p.perFrom)+' to '+fmtD(p.perTo):'')}
   <div class="kv"><span>Total premium incl. taxes</span><span>${money(p.agreed??p.total)}</span></div>
   ${kv('Instalments agreed',String(p.parts.length))}${kv('Contact',[p.contact,p.mobile].filter(Boolean).join(' · '))}${kv('Date signed',p.signed?fmtD(p.signed):'')}
   <div class="kv"><span>Paid so far</span><span>${money(p.paidAmt)}</span></div>
   <div class="kv big"><span>Still owed</span><span>${money(p.owed)}</span></div>
   <p class="muted" style="margin:14px 0 6px">Instalments</p>
   <div class="scroll"><table class="ptab itab"><thead><tr><th>#</th><th>Due date</th><th>Amount due</th><th>Temporary cover</th><th>Received</th><th></th></tr></thead><tbody>
   ${p.parts.map(x=>{const lt=!x.paid&&days(x.due)<0;return `<tr class="${x.paid?'done':''}"><td>${x.part}</td><td class="num" style="${lt?'color:var(--red);font-weight:600':''}">${esc(fmtSlash(x.due))}</td><td class="num">${money(x.amount)}</td><td class="num">${x.coverFrom?esc(dm(x.coverFrom)+'–'+dmy(x.coverTo)):'—'}</td><td class="num">${x.paid?esc(fmtSlash(x.paidDate)||'Yes')+(x.receipt?`<br><span class="small muted">${esc(x.receipt)}</span>`:''):'—'}</td><td>${x.paid?`<button class="pill" data-act="partunpay" data-pid="${esc(x.id)}" style="--c:var(--grn)"><i></i>Paid</button>`:`<button class="pill todo" data-act="partpay" data-pid="${esc(x.id)}" style="--c:${lt?'var(--red)':PAYC}"><i></i>Mark paid</button>`}</td></tr>`}).join('')}
   </tbody></table></div>
   ${po?`<div class="paybox"><b class="full">Instalment ${po.part} received · ${money(po.amount)}</b><label>Date received<input id="pr_date" type="date" value="${ymd(today())}"></label><label>Receipt no.<input id="pr_no" placeholder="SRP494080"></label><p class="err full" id="prerr"></p><div class="full" style="display:flex;gap:8px"><button class="dark" data-act="partsave" data-pid="${esc(po.id)}">Save payment</button><button data-act="partcancel">Cancel</button></div></div>`:''}
   ${docsBlock('plan',p.id)}
   <div class="acts">${wa&&n?`<a class="dark" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">◯ WhatsApp reminder</a>`:''}<button data-act="editplan" data-plid="${esc(p.id)}">Edit</button><button data-act="delplan" data-plid="${esc(p.id)}" style="color:var(--red)">Delete</button></div></div>`}
function renderPlanForm(){
  const ed=plform?.p||null,p=ed||{},key=x=>x.name+' · '+(x.policyNo||x.type||'');
  let R=ed?ed.parts.map(x=>({due:x.due,amount:x.amount,received:x.paid?(x.paidDate||ymd(today())):'',receipt:x.receipt})):[];
  const dl=(id,arr)=>`<datalist id="${id}">${[...new Set(arr.filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  $('#main').innerHTML=`<div class="card solid page" style="max-width:920px"><h2>${ed?'Edit instalment agreement':'Instalment agreement'}</h2><p class="muted" style="margin:6px 0 16px">The same as the instalment agreement form. Pick the policy and the instalments are worked out for you; you can change any amount or date.</p>
  <form class="form" id="planf" novalidate>
   ${ed?'':`<label class="full">Find the policy<input id="i_pol" list="dl_pp" placeholder="Type a client name or policy number to fill in the details"></label>`}
   <label>Policy no. *<input id="i_no" value="${esc(p.policyNo)}" placeholder="FFA-21-PRA-P5936"></label>
   <label>Name of insured *<input id="i_cl" list="dl_pc" value="${esc(p.client)}"></label>
   <label class="full">Insurance company<input id="i_ins" list="dl_ii" value="${esc(p.insurer||'')}" placeholder="SACOS, H Savy, MUA…"></label>
   <label>Period of insurance from<input id="i_pf" type="date" value="${esc(p.perFrom)}"></label>
   <label>to<input id="i_pt" type="date" value="${esc(p.perTo)}"></label>
   <label>Total premium due incl. taxes (SCR) *<input id="i_tot" inputmode="decimal" value="${esc(p.agreed??p.total??'')}" placeholder="16625.47"></label>
   <label>No. of instalments agreed<select id="i_n">${[2,3,4,5,6,7,8,9,10,11,12].map(n=>`<option ${n===(ed?ed.parts.length:5)?'selected':''}>${n}</option>`).join('')}</select></label>
   <label>First instalment due *<input id="i_first" type="date" value="${esc(ed?ed.parts[0]?.due:'')}"></label>
   <label>One instalment every<select id="i_ev"><option value="1">1 month</option><option value="2">2 months</option><option value="3">3 months</option></select></label>
   <label>Contact person<input id="i_con" value="${esc(p.contact)}" placeholder="Jeffrey"></label>
   <label>Contact phone<input id="i_mob" inputmode="tel" value="${esc(p.mobile)}" placeholder="2594564"></label>
   <label>Date signed<input id="i_sign" type="date" value="${esc(ed?p.signed:ymd(today()))}"></label>
   <div class="full"><p class="fl">Instalments</p><div class="ihead"><span>#</span><span>Due date</span><span>Amount due (SCR)</span><span>Date received</span><span>Receipt no.</span></div><div id="irows"></div><p class="small" id="isum" style="margin:6px 0 0"></p></div>
   <p class="err full" id="ierr"></p>
   <div class="full" style="display:flex;gap:8px"><button class="dark" type="submit">Save agreement</button><button type="button" data-v="installments">Cancel</button></div></form>
   ${dl('dl_pp',P.filter(x=>x.status!=='renewed').map(key))}${dl('dl_pc',P.map(x=>x.name))}${dl('dl_ii',['SACOS Insurance','H Savy Insurance (HSI)','MUA Seychelles',...P.map(x=>x.insurer)])}</div>`;
  const num=v=>{const s=String(v).replace(/[^0-9.]/g,'');return s?+s:0};
  const tot=()=>num($('#i_tot').value);
  const drawRows=()=>{$('#irows').innerHTML=R.map((x,i)=>`<div class="irow" data-i="${i}"><span class="pn">${i+1}</span><input type="date" data-f="due" aria-label="Due date ${i+1}" value="${esc(x.due)}"><input inputmode="decimal" data-f="amount" aria-label="Amount due ${i+1}" value="${x.amount?esc(x.amount):''}"><input type="date" data-f="received" aria-label="Date received ${i+1}" value="${esc(x.received)}"><input data-f="receipt" aria-label="Receipt number ${i+1}" placeholder="Receipt no." value="${esc(x.receipt)}"></div>`).join('');sum()};
  const sum=()=>{const s=Math.round(R.reduce((a,x)=>a+(+x.amount||0),0)*100)/100,t=tot();$('#isum').innerHTML=R.length?`Total of instalments: <b>${money(s)}</b>${t&&Math.abs(s-t)>0.009?` <span style="color:var(--red)">· differs from the total premium by ${money(Math.abs(s-t))}</span>`:''}`:'<span class="muted">Enter the total premium and the first due date to work out the instalments.</span>'};
  const gen=()=>{const t=tot(),n=+$('#i_n').value,ev=+$('#i_ev').value,f=$('#i_first').value;if(!t||!f){R=[];return drawRows()}
    const base=Math.floor(t/n),old=R;R=[];for(let i=0;i<n;i++)R.push({due:i?addMonths(f,ev*i):f,amount:i===n-1?Math.round((t-base*(n-1))*100)/100:base,received:old[i]?.received||'',receipt:old[i]?.receipt||''});drawRows()};
  drawRows();
  ['i_tot','i_n','i_ev','i_first'].forEach(id=>$('#'+id).addEventListener(id==='i_n'||id==='i_ev'?'change':'input',gen));
  $('#irows').addEventListener('input',e=>{const r=e.target.closest('.irow');if(!r)return;const x=R[+r.dataset.i];const f=e.target.dataset.f;x[f]=f==='amount'?num(e.target.value):e.target.value;sum()});
  $('#i_pf').addEventListener('change',()=>{if(!$('#i_first').value&&$('#i_pf').value){$('#i_first').value=$('#i_pf').value;gen()}});
  if(!ed)$('#i_pol').oninput=e=>{const x=P.find(x=>key(x)===e.target.value);if(!x)return;$('#i_cl').value=x.name;$('#i_mob').value=x.mobile;$('#i_no').value=x.policyNo;$('#i_ins').value=x.insurer;$('#i_pf').value=x.issueDate;$('#i_pt').value=x.expiry;if(x.premium)$('#i_tot').value=x.premium;if(!$('#i_first').value)$('#i_first').value=x.issueDate;gen()};
  $('#planf').addEventListener('input',()=>$('#ierr').textContent='');
  $('#planf').onsubmit=async e=>{e.preventDefault();const err=m=>$('#ierr').textContent=m;
    const client=$('#i_cl').value.trim(),t=tot(),ev=+$('#i_ev').value,pt=$('#i_pt').value;
    if(!client)return err('Enter the name of the insured.');
    if(!$('#i_no').value.trim())return err('Enter the policy number.');
    if(!t)return err('Enter the total premium.');
    if(!R.length)return err('Enter the first instalment due date.');
    if(R.some(x=>!x.due||!(+x.amount>0)))return err('Every instalment needs a due date and an amount.');
    const plan=ed?ed.id:'plan-'+Date.now().toString(36),n=R.length,now=new Date().toISOString();
    const common={client,mobile:$('#i_mob').value.trim()||null,policy_no:$('#i_no').value.trim()||null,insurer:$('#i_ins').value.trim()||null,period_from:$('#i_pf').value||null,period_to:pt||null,total_premium:t,contact_name:$('#i_con').value.trim()||null,signed_date:$('#i_sign').value||null};
    const rows=R.map((x,i)=>({id:plan+'-'+(i+1),plan_id:plan,...common,part:i+1,parts:n,amount:+x.amount,due_date:x.due,paid:!!x.received,paid_date:x.received||null,receipt_no:x.receipt||null,cover_from:x.due,cover_to:R[i+1]?.due?dayBefore(R[i+1].due):(pt||dayBefore(addMonths(x.due,ev))),updated_at:now}));
    try{await run(sb.from('installments').upsert(rows));if(ed)await run(sb.from('installments').delete().eq('plan_id',plan).gt('part',n));
      insel=plan;inf='all';plform=null;toast(ed?'Agreement updated':'Agreement saved');await loadAll();go('installments')}
    catch(e2){err(/column|schema cache/i.test(e2?.message||'')?'Run the latest update-travel-installments.sql in Supabase first, then try again.':errText(e2))}}}

function renderRenewals(){const m=$('#main');m.dataset.view='';const t=today();
  const list=P.filter(p=>{if(['renewed','not_renewing'].includes(p.status)||!p.expiry)return false;const n=days(p.expiry);return n>=-90&&n<=rf}).sort((a,b)=>a.expiry<b.expiry?-1:1);
  const groups=[];list.forEach(p=>{const n=days(p.expiry),k=n<0?'over':p.expiry.slice(0,7);let g=groups.find(x=>x.k===k);if(!g){g={k,label:n<0?'Expired, not renewed yet':pd(p.expiry).toLocaleDateString('en-GB',{month:'long',year:'numeric'}),ps:[]};groups.push(g)}g.ps.push(p)});
  const sp=P.find(p=>p.id===rsel),n30=list.filter(p=>days(p.expiry)>=0&&days(p.expiry)<=30),over=list.filter(p=>days(p.expiry)<0);
  const thisM=ymd(t).slice(0,7),renM=P.filter(p=>p.renewedFrom&&String(p.issueDate).startsWith(thisM)).length;
  m.innerHTML=`<div class="totals"><div class="tot"><span class="small muted">Expired, not renewed</span><b style="${over.length?'color:var(--red)':''}">${over.length}</b></div><div class="tot"><span class="small muted">Due in 30 days</span><b>${n30.length}</b></div><div class="tot"><span class="small muted">Premium due in 30 days</span><b>${money(n30.reduce((s,p)=>s+(+p.premium||0),0))}</b></div><div class="tot"><span class="small muted">Renewed this month</span><b>${renM}</b></div></div>
  <div class="tools-wrap"><div class="tools">${[[30,'Next 30 days'],[90,'Next 3 months'],[365,'Next 12 months']].map(([k,l])=>`<button class="fchip ${rf===k?'on':''}" data-rf="${k}">${l}</button>`).join('')}</div></div>
  <div class="pol ${sp?'open':''}"><div class="list">${groups.map(g=>`<div class="ghead"><span>${esc(g.label)}</span><span class="num">${g.ps.length} · ${money(g.ps.reduce((s,p)=>s+(+p.premium||0),0))}</span></div>`+g.ps.map(p=>`<button class="row ${p.id===rsel?'sel':''}" data-rsel="${esc(p.id)}"><span><b style="font-weight:500">${esc(p.name)}</b><br><span class="small muted">${esc(p.policyNo||p.mobile||'')}</span></span><span class="c2">${esc(p.type||'—')}<br><span class="small muted">${esc(p.insurer||'')}</span></span><span class="num c3">${money(p.premium)}</span><span style="text-align:right">${chipH(p)}<br><span class="small muted num">${fmtD(p.expiry)}</span></span></button>`).join('')).join('')||`<p class="empty muted">${P.length?'No renewals in this period.':'No policies yet.'}</p>`}</div><div class="sticky">${detail(sp)}</div></div>`}

function calEvents(){const ev={},add=(d,e)=>{if(d)(ev[d.slice(0,10)]=ev[d.slice(0,10)]||[]).push(e)};
  P.forEach(p=>{if(!['renewed','not_renewing'].includes(p.status))add(p.expiry,{k:'pol',id:p.id,c:state(p)==='expired'?'var(--red)':isLife(p)?'var(--pur)':'var(--yel)',t:p.name,s:(isLife(p)?'Life policy matures · ':'Policy ends · ')+(p.type||'')+(p.insurer?' with '+p.insurer:'')})});
  IN.forEach(x=>{if(!x.paid)add(x.due,{k:'plan',id:x.planId,c:days(x.due)<0?'var(--red)':PAYC,t:x.client,s:`Payment ${x.part} of ${x.parts} · ${money(x.amount)}`})});
  TR.forEach(t=>{add(t.depart,{k:'trip',id:t.id,c:'var(--pur)',t:tripName(t),s:'Leaves for '+(t.countries||'a trip')+(t.flight?' · '+t.flight:'')});add(t.ret,{k:'trip',id:t.id,c:'var(--pur)',t:tripName(t),s:'Back from '+(t.countries||'a trip')})});
  return ev}
function renderCalendar(){const m=$('#main');m.dataset.view='';const t=today(),tk=ymd(t);
  if(!calM)calM=new Date(t.getFullYear(),t.getMonth(),1);if(!calDay)calDay=tk;
  const ev=calEvents(),y=calM.getFullYear(),mo=calM.getMonth(),st=new Date(y,mo,1);st.setDate(1-((st.getDay()+6)%7));
  let cells='';for(let i=0;i<42;i++){const d=new Date(st);d.setDate(st.getDate()+i);if(i>=35&&d.getMonth()!==mo)break;const k=ymd(d),e=ev[k]||[];
    cells+=`<button class="cday ${d.getMonth()!==mo?'out':''} ${k===tk?'now':''} ${k===calDay?'pick':''}" data-cday="${k}" aria-label="${d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}${e.length?', '+e.length+' item'+(e.length>1?'s':''):''}"><span class="cn">${d.getDate()}</span>${e.slice(0,3).map(x=>`<span class="ce" style="--c:${x.c}"><i></i><em>${esc(x.t)}</em></span>`).join('')}${e.length>3?`<span class="cmore">+${e.length-3} more</span>`:''}</button>`}
  const de=ev[calDay]||[],inMonth=Object.entries(ev).filter(([k])=>k.startsWith(y+'-'+pad(mo+1))).reduce((s,[,v])=>s+v.length,0);
  m.innerHTML=`<div class="calwrap"><div class="card"><div class="calhead"><h2>${calM.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2><div style="display:flex;gap:6px"><button data-calnav="-1" aria-label="Previous month">‹</button><button data-calnav="0">Today</button><button data-calnav="1" aria-label="Next month">›</button></div></div>
   <div class="legend"><span class="pill" style="--c:var(--yel)"><i></i>Policy ends</span><span class="pill" style="--c:var(--red)"><i></i>Expired or late</span><span class="pill" style="--c:${PAYC}"><i></i>Payment due</span><span class="pill" style="--c:var(--pur)"><i></i>Travel or life policy</span></div>
   <div class="cgrid">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(d=>`<span class="cw">${d}</span>`).join('')}${cells}</div></div>
   <div class="card solid sticky"><h3>${pd(calDay).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</h3>${de.map(x=>`<button class="calev" data-calgo="${x.k}:${esc(x.id)}"><i class="cdot" style="--c:${x.c}"></i><span><b>${esc(x.t)}</b><br><span class="small muted">${esc(x.s)}</span></span><span class="muted" aria-hidden="true">›</span></button>`).join('')||'<p class="muted" style="margin:10px 0 0">Nothing on this day.</p>'}<p class="small muted" style="margin:14px 0 0">${inMonth} thing${inMonth===1?'':'s'} in ${calM.toLocaleDateString('en-GB',{month:'long'})}.</p></div></div>`}

async function addSamplesExtra(){const t=today(),off=n=>{const d=new Date(t);d.setDate(d.getDate()+n);return ymd(d)};
  const trips=[
   {id:'sample-trip-1',countries:'South Africa',plan:'Africa',airline:'Air Seychelles',flight:'HM 61',depart:off(5),ret:off(12),policyNo:'HSI/096/1/002401/2026',amount:501.42,phone:'2515207',insurer:'H Savy Insurance (HSI)',pax:[{name:'Daniel Hoareau',passport:'SA0451122',dob:'1988-03-14',phone:'2515207'}],notes:'Done at HSI',formDate:off(-2),officer:'Ferra'},
   {id:'sample-trip-2',countries:'France, Italy',plan:'Europe',airline:'Emirates',flight:'EK 708',depart:off(-3),ret:off(11),policyNo:'HSI/096/1/002377/2026',amount:1840,phone:'2581144',insurer:'H Savy Insurance (HSI)',pax:[{name:'Lisa Marie',passport:'SA0398120',dob:'1979-07-02',phone:'2581144'},{name:'Joel Marie',passport:'SA0398121',dob:'1977-11-20',phone:'2581145'},{name:'Emma Marie',passport:'SA0412290',dob:'2012-05-09',phone:''}],notes:'Family trip',formDate:off(-20),officer:'Ferra'},
   {id:'sample-trip-3',countries:'United Arab Emirates',plan:'Asia',airline:'Emirates',flight:'EK 706',depart:off(-40),ret:off(-30),policyNo:'HSI/096/1/002190/2026',amount:420,phone:'2733301',insurer:'H Savy Insurance (HSI)',pax:[{name:'Ricky Bonne',passport:'SA0377001',dob:'1990-01-30',phone:'2733301'}],notes:'',formDate:off(-45),officer:'Ferra'}];
  await run(sb.from('travel').upsert(trips.map(trTo)));
  const plan=(id,client,mobile,pol,debt,amts,first,paidN,contact,ins)=>{const per=off(first),pt=dayBefore(addMonths(per,12)),tot=Math.round(amts.reduce((a,b)=>a+b,0)*100)/100;return amts.map((a,i)=>({id:'sample-'+id+'-'+(i+1),plan_id:'sample-'+id,client,mobile,policy_no:pol,insurer:ins,debtor_code:debt,nin:'',period_from:per,period_to:pt,total_premium:tot,loading:'',contact_name:contact,signed_date:per,part:i+1,parts:amts.length,amount:a,due_date:off(first+30*i),paid:i<paidN,paid_date:i<paidN?off(first+30*i):null,receipt_no:i<paidN?'SRP'+(494080+i*17+id.length):null,cover_from:off(first+30*i),cover_to:i<amts.length-1?off(first+30*i+29):pt}))};
  await run(sb.from('installments').upsert([...plan('plan-1','Bernard Laporte','2634567','MH-1093','LAPORTEB/PL',[3600,3600,3600,3600,3600],-75,2,'','MUA Seychelles'),...plan('plan-2','Jean-Paul Pillay','2723145','HH-2041','PILLAYJP/PL',[1600,1600,1600,1600],-40,2,'Marie','H Savy Insurance (HSI)'),...plan('plan-3','Eddy Dugasse','2573525','MPV-25-PRA-P00048024','DUGASSEE/PL',[1072,1072,1071.15],-70,3,'','SACOS Insurance')]))}

// ---------- documents, client details, Excel backup ----------
let DOCS=[],CI={},cedit=null;
const docFrom=r=>({id:r.id,kind:r.kind,ref:r.ref_id,name:r.name||'file',path:r.path,size:+r.size||0,mime:r.mime||'',at:r.uploaded_at||''});
const ciFrom=r=>({id:r.id,email:r.email||'',address:r.address||'',idNo:r.id_number||'',dob:r.dob||'',notes:r.notes||''});
const fsize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const safeName=s=>String(s||'file').normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(-80)||'file';
const docLabel={policy:'Policy',trip:'Travel form',plan:'Instalment agreement',client:'Client'};
function docRow(d,src){const pdf=/pdf/i.test(d.mime)||/\.pdf$/i.test(d.name),img=/^image\//.test(d.mime);
  return `<div class="doc"><button class="docname" data-act="docopen" data-did="${esc(d.id)}"><span class="dic" aria-hidden="true">${pdf?'PDF':img?'IMG':'DOC'}</span><span><b>${esc(d.name)}</b><br><span class="small muted">${src?esc(src)+' · ':''}${fsize(d.size)}${d.at?' · '+fmtShort(String(d.at).slice(0,10)):''}</span></span></button><button class="rmx" data-act="docdel" data-did="${esc(d.id)}" aria-label="Delete ${esc(d.name)}">✕</button></div>`}
function docsBlock(kind,ref,extra){
  const head=`<p class="muted" style="margin:14px 0 4px">Documents</p>`;
  if(missing.has('documents'))return head+`<p class="small muted" style="margin:0">To attach files, run <b>update-documents-clients.sql</b> in Supabase first.</p>`;
  const own=DOCS.filter(d=>d.kind===kind&&d.ref===ref).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const more=(extra||[]).sort((a,b)=>String(b.d.at).localeCompare(String(a.d.at)));
  return head+own.map(d=>docRow(d)).join('')+more.map(x=>docRow(x.d,x.src)).join('')+(own.length||more.length?'':'<p class="small muted" style="margin:0 0 4px">No documents yet. Attach a photo, scan or PDF.</p>')+
   `<label class="attach"><input type="file" data-upkind="${kind}" data-upref="${esc(ref)}" accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx" multiple hidden>＋ Attach file</label>`}
async function uploadDocs(input){const files=[...input.files],kind=input.dataset.upkind,ref=input.dataset.upref;input.value='';if(!files.length)return;let ok=0;
  for(const f of files){
    if(f.size>20*1048576){toast(f.name+' is over 20 MB');continue}
    const path=`${kind}/${safeName(ref)}/${Date.now().toString(36)}-${safeName(f.name)}`;toast('Uploading '+f.name+'…');
    try{const{error}=await sb.storage.from('documents').upload(path,f,{contentType:f.type||'application/octet-stream',upsert:false});if(error)throw error;
      try{await run(sb.from('documents').insert({kind,ref_id:ref,name:f.name,path,size:f.size,mime:f.type||null}))}catch(e2){await sb.storage.from('documents').remove([path]);throw e2}
      ok++}
    catch(e){toast(/bucket|not found|relation|does not exist|schema cache/i.test(e?.message||'')?'Run update-documents-clients.sql in Supabase first.':'Could not upload '+f.name)}}
  if(ok){toast(ok===1?'File attached':ok+' files attached');await loadAll()}}
document.addEventListener('change',e=>{if(e.target.dataset?.upkind)uploadDocs(e.target)});
async function openDoc(d){const w=window.open('','_blank');
  try{const{data,error}=await sb.storage.from('documents').createSignedUrl(d.path,300);if(error)throw error;if(w)w.location.href=data.signedUrl;else location.href=data.signedUrl}
  catch(e){if(w)w.close();toast('Could not open the file. Try again.')}}

function clientInfoBlock(c){const ci=CI[c.key]||{},kv=(k,v)=>v?`<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`:'';
  if(cedit===c.key)return `<form class="cform" id="cif" novalidate><p class="muted" style="margin:14px 0 6px">Client details</p>
    <label>Email<input id="ci_email" type="email" value="${esc(ci.email)}" placeholder="name@example.com"></label>
    <label>Address<input id="ci_addr" value="${esc(ci.address)}" placeholder="Anse Royale, Mahé"></label>
    <label>ID number (NIN / passport)<input id="ci_id" value="${esc(ci.idNo)}"></label>
    <label>Date of birth<input id="ci_dob" type="date" value="${esc(ci.dob)}"></label>
    <label class="full">Notes<textarea id="ci_notes" rows="2">${esc(ci.notes)}</textarea></label>
    <p class="err full" id="cierr"></p>
    <div class="full" style="display:flex;gap:8px"><button class="dark" type="submit">Save details</button><button type="button" data-act="cieditx">Cancel</button></div></form>`;
  const has=ci.email||ci.address||ci.idNo||ci.dob||ci.notes;
  return `<div class="cihead"><p class="muted" style="margin:14px 0 4px">Client details</p><button class="lnk small" data-act="ciedit" data-ckey="${esc(c.key)}">${has?'Edit':'Add details'}</button></div>`+
   (has?kv('Email',ci.email)+kv('Address',ci.address)+kv('ID number',ci.idNo)+kv('Date of birth',ci.dob?fmtD(ci.dob):'')+kv('Notes',ci.notes):`<p class="small muted" style="margin:0">No email, address or ID number yet.</p>`)}
function wireClientForm(c){const f=$('#cif');if(!f)return;$('#ci_email').focus();
  f.onsubmit=async e=>{e.preventDefault();const em=$('#ci_email').value.trim();
    if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){$('#cierr').textContent='That email address doesn\'t look right.';return}
    try{await run(sb.from('clients').upsert({id:c.key,name:c.name,email:em||null,address:$('#ci_addr').value.trim()||null,id_number:$('#ci_id').value.trim()||null,dob:$('#ci_dob').value||null,notes:$('#ci_notes').value.trim()||null,updated_at:new Date().toISOString()}));
      cedit=null;toast('Client details saved');await loadAll()}
    catch(err){$('#cierr').textContent=/relation|does not exist|schema cache/i.test(err?.message||'')?'Run update-documents-clients.sql in Supabase first.':errText(err)}}}

const xDate=s=>{const d=pd(s);return d||''};
function exportExcel(btn){
  if(!window.XLSX)return toast('The Excel tool did not load. Check the internet connection and reload.');
  const wb=XLSX.utils.book_new(),add=(name,rows,cols)=>{const ws=XLSX.utils.json_to_sheet(rows.length?rows:[Object.fromEntries(cols.map(c=>[c,'']))],{header:cols,dateNF:'dd/mm/yyyy'});ws['!cols']=cols.map(c=>({wch:Math.max(12,Math.min(40,c.length+4))}));XLSX.utils.book_append_sheet(wb,ws,name)};
  const pc=['Name of insured','Mobile number','Type of insurance','Company','Policy number','What is insured','Issue date','Issue months','Sum insured','Premium paid','Comment','Expiry date','Status','Client aware'];
  add('Policies',P.slice().sort((a,b)=>String(a.expiry).localeCompare(String(b.expiry))).map(p=>({'Name of insured':p.name,'Mobile number':p.mobile,'Type of insurance':p.type,'Company':p.insurer,'Policy number':p.policyNo,'What is insured':p.insured,'Issue date':xDate(p.issueDate),'Issue months':p.months,'Sum insured':p.sumInsured,'Premium paid':p.premium,'Comment':p.comment,'Expiry date':xDate(p.expiry),'Status':p.status==='not_renewing'?'Not renewing':chipTxt(p)[1],'Client aware':p.aware?'Aware':''})),pc);
  const cc=['Name','Phone','Email','Address','ID number','Date of birth','Policies','Premium per year','Owed on instalments','Notes'];
  add('Clients',clientList().map(c=>{const ci=CI[c.key]||{};return{'Name':c.name,'Phone':c.phones.join(', '),'Email':ci.email||'','Address':ci.address||'','ID number':ci.idNo||'','Date of birth':xDate(ci.dob),'Policies':c.ps.length,'Premium per year':c.premium,'Owed on instalments':c.owed,'Notes':ci.notes||''}}),cc);
  const ic=['Client','Policy no.','Company','Instalment','Of','Due date','Amount due','Paid','Date received','Receipt no.','Cover from','Cover to','Total premium','Period from','Period to','Contact','Phone','Date signed'];
  add('Instalments',IN.slice().sort((a,b)=>a.client.localeCompare(b.client)||String(a.planId).localeCompare(String(b.planId))||a.part-b.part).map(x=>({'Client':x.client,'Policy no.':x.policyNo,'Company':x.insurer,'Instalment':x.part,'Of':x.parts,'Due date':xDate(x.due),'Amount due':x.amount,'Paid':x.paid?'Yes':'No','Date received':xDate(x.paidDate),'Receipt no.':x.receipt,'Cover from':xDate(x.coverFrom),'Cover to':xDate(x.coverTo),'Total premium':x.agreed,'Period from':xDate(x.perFrom),'Period to':xDate(x.perTo),'Contact':x.contact,'Phone':x.mobile,'Date signed':xDate(x.signed)})),ic);
  const lc=['Client','Company','What happened','Date','Amount claimed','Status'];
  add('Claims',CL.map(c=>({'Client':c.client,'Company':c.insurer,'What happened':c.what,'Date':xDate(c.date),'Amount claimed':c.amount,'Status':c.status==='settled'?'Settled':'Pending'})),lc);
  const tc=['Policy number','Countries','Travel plan','Airline','Flight number','Leaving Seychelles','Returning Seychelles','Amount paid','Contact phone','Company','Passenger','Full name','Passport number','Date of birth','Passenger contact','Notes','Date of form','Authorised officer'];
  add('Travel',TR.flatMap(t=>(t.pax.length?t.pax:[{}]).map((x,i)=>({'Policy number':t.policyNo,'Countries':t.countries,'Travel plan':t.plan,'Airline':t.airline,'Flight number':t.flight,'Leaving Seychelles':xDate(t.depart),'Returning Seychelles':xDate(t.ret),'Amount paid':i?'':t.amount,'Contact phone':t.phone,'Company':t.insurer,'Passenger':i+1,'Full name':x.name||'','Passport number':x.passport||'','Date of birth':xDate(x.dob),'Passenger contact':x.phone||'','Notes':t.notes,'Date of form':xDate(t.formDate),'Authorised officer':t.officer}))),tc);
  try{XLSX.writeFile(wb,`Blessed backup ${ymd(today())}.xlsx`,{cellDates:true})}catch(e){return toast('Could not create the Excel file.')}
  toast('Backup downloaded');settings={...settings,last_backup:ymd(today())};
  run(sb.from('settings').upsert({id:'main',last_backup:ymd(today())})).catch(()=>{});
  if(view==='today')renderToday();else if(view==='settings')renderSettings()}
function backupNote(){if(!P.length)return '';const lb=settings.last_backup,d=lb?-days(lb):null;
  if(d!=null&&d<7)return '';
  return `<div class="bnote"><span><b>${d==null?'No backup yet.':'Last backup '+d+' days ago.'}</b> Download a copy of everything as an Excel file, just in case.</span><button data-act="export">Download backup</button></div>`}

// ---------- routing ----------
const FORMS=['form','import','settings','claimform','tripform','planform'];
const ROUTES=['today','clients','policies','claims','calendar','travel','installments','renewal','reports'];
function badges(){const set=(id,n)=>{const b=$(id);if(b){b.textContent=n||'';b.dataset.n=n}};set('#bToday',chase().length);set('#bClaims',pendingClaims().length);set('#bTravel',soonTrips().length);set('#bInst',lateParts().length)}
function render(){
  if(!sb){document.body.classList.add('locked');return renderSetup()}
  if(!session){document.body.classList.add('locked');return renderLogin()}
  document.body.classList.remove('locked');
  badges();
  document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('on',b.dataset.v===view||(view==='claimform'&&b.dataset.v==='claims')||(view==='tripform'&&b.dataset.v==='travel')||(view==='planform'&&b.dataset.v==='installments')));moveHl();
  const m=$('#main');
  if(failed&&!P.length){m.dataset.view='';m.innerHTML=`<div class="card empty"><h2>Your policies can't be reached right now</h2><p class="muted">${esc(failed)}</p><p class="muted">Check the internet connection, and that the database script was run in your Supabase project.</p><button data-act="retry">Try again</button></div>`;return}
  if(view==='policies')return renderPolicies();
  if(view==='travel')return renderTravel();
  if(view==='clients')return renderClients();
  m.dataset.view='';
  ({today:renderToday,clients:renderClients,claims:renderClaims,claimform:renderClaimForm,calendar:renderCalendar,installments:renderInstallments,planform:renderPlanForm,tripform:renderTripForm,renewal:renderRenewals,reports:renderReports,form:renderForm,import:renderImport,settings:renderSettings}[view]||renderToday)()}
const refresh=()=>{if(session&&FORMS.includes(view))return badges();render()};
function go(v){view=v;const mm=$('#main');mm.classList.remove('enter');void mm.offsetWidth;mm.classList.add('enter');clearTimeout(go.t);go.t=setTimeout(()=>mm.classList.remove('enter'),1100);if(ROUTES.includes(v))try{history.replaceState(null,'','#'+v)}catch(_){}
  $('#main').dataset.view='';render();scrollTo(0,0)}
function openForm(mode,p,back){form={mode,p:p?{...p}:{},back:back||(FORMS.includes(view)?'today':view)};if(mode==='renew'){form.p={...p,issueDate:p.expiry,expiry:addMonths(p.expiry,p.months||12),premium:null}}if(mode==='new')form.p={months:12,issueDate:ymd(today()),expiry:addMonths(ymd(today()),12)};go('form')}

document.addEventListener('click',async e=>{
  const t=e.target.closest('button,[data-go]');if(!t||!session)return;
  if(t.dataset.v)return go(t.dataset.v);
  if(t.dataset.go==='new')return openForm('new');
  if(t.dataset.go){if(t.dataset.st)F.st=t.dataset.st;return go(t.dataset.go)}
  if(t.dataset.tf){tf=tf===t.dataset.tf?'':t.dataset.tf;todaySel=null;return renderToday()}
  if(t.dataset.tsel){todaySel=t.dataset.tsel;renderToday();$('.det')?.classList.add('in');return}
  if(t.dataset.sel){sel=t.dataset.sel;paint();$('#pdet .det')?.classList.add('in');if(innerWidth<900)scrollTo(0,0);return}
  if(t.dataset.st){F.st=t.dataset.st;showN=150;return paint()}
  if(t.dataset.day){F.st='day:'+t.dataset.day;F.q='';sel=null;return go('policies')}
  if(t.dataset.client!=null){F.q=t.dataset.client;F.st='all';sel=null;return go('policies')}
  if(t.dataset.csel){csel=t.dataset.csel;cedit=null;paintClients();$('#cdet .det')?.classList.add('in');if(innerWidth<900)scrollTo(0,0);return}
  if(t.dataset.copen){F.q='';F.st='all';sel=t.dataset.copen;return go('policies')}
  if(t.dataset.cplan){insel=t.dataset.cplan;inf='all';payOpen=null;return go('installments')}
  if(t.dataset.ctrip){trsel=t.dataset.ctrip;const tr=TR.find(x=>x.id===trsel);if(tr)trf=tripState(tr)[0];return go('travel')}
  if(t.dataset.cclaim)return go('claims');
  if(t.hasAttribute('data-more')){showN+=150;return paint()}
  if(t.dataset.trip){trsel=t.dataset.trip;paintTravel();$('#tdet .det')?.classList.add('in');if(innerWidth<900)scrollTo(0,0);return}
  if(t.dataset.trf){trf=t.dataset.trf;return paintTravel()}
  if(t.dataset.plan){insel=t.dataset.plan;payOpen=null;renderInstallments();$('.pol .det')?.classList.add('in');if(innerWidth<900)scrollTo(0,0);return}
  if(t.dataset.inf){inf=t.dataset.inf;insel=null;return renderInstallments()}
  if(t.dataset.rsel){rsel=t.dataset.rsel;renderRenewals();$('.pol .det')?.classList.add('in');if(innerWidth<900)scrollTo(0,0);return}
  if(t.dataset.rf){rf=+t.dataset.rf;return renderRenewals()}
  if(t.dataset.calnav!=null){const n=+t.dataset.calnav,td=today();calM=n?new Date(calM.getFullYear(),calM.getMonth()+n,1):new Date(td.getFullYear(),td.getMonth(),1);if(!n)calDay=ymd(td);return renderCalendar()}
  if(t.dataset.cday){calDay=t.dataset.cday;return renderCalendar()}
  if(t.dataset.calgo){const i=t.dataset.calgo.indexOf(':'),k=t.dataset.calgo.slice(0,i),id=t.dataset.calgo.slice(i+1);
    if(k==='pol'){F.q='';F.st='all';sel=id;return go('policies')}
    if(k==='trip'){trsel=id;const tr=TR.find(x=>x.id===id);if(tr)trf=tripState(tr)[0];return go('travel')}
    if(k==='plan'){insel=id;inf='all';return go('installments')}}
  const a=t.dataset.act;if(!a)return;
  if(a==='retry')return loadAll();
  if(a==='logout'){await sb.auth.signOut();return}
  if(a==='back'&&view==='clients'){csel=null;return paintClients()}
  if(a==='newforclient'||a==='clientpol'){const c=clientList().find(x=>x.key===t.dataset.ckey);if(!c)return;
    if(a==='clientpol'){F.q=c.name;F.st='all';sel=null;return go('policies')}
    openForm('new');form.p.name=c.name;form.p.mobile=c.phones[0]||'';form.back='clients';return renderForm()}
  if(a==='back'){if(view==='renewal'){rsel=null;return renderRenewals()}if(view==='travel'){trsel=null;return paintTravel()}if(view==='installments'){insel=null;return renderInstallments()}if(view==='today')return;sel=null;return paint()}
  if(a==='newtrip'){trform={mode:'new',t:{countries:'',plan:'',airline:'',flight:'',depart:'',ret:'',policyNo:'',amount:null,phone:'',insurer:'',pax:[],notes:'',formDate:ymd(today()),officer:greetName()||''}};return go('tripform')}
  if(a==='edittrip'||a==='printtrip'||a==='deltrip'){const tr=TR.find(x=>x.id===t.dataset.tid);if(!tr)return;
    if(a==='edittrip'){trform={mode:'edit',t:JSON.parse(JSON.stringify(tr))};return go('tripform')}
    if(a==='printtrip')return printTrip(tr);
    if(!sure(t))return;
    try{await run(sb.from('travel').delete().eq('id',tr.id));trsel=null;toast('Travel form deleted');loadAll()}catch(err){toast(errText(err))}return}
  if(a==='addpax'){const n=document.querySelectorAll('#pax .paxrow').length;if(n<10)$('#pax').insertAdjacentHTML('beforeend',paxRow({},n));updPax();document.querySelector('#pax .paxrow:last-child input')?.focus();return}
  if(a==='rmpax'){const row=t.closest('.paxrow');if(document.querySelectorAll('#pax .paxrow').length>1)row.remove();else row.querySelectorAll('input').forEach(i=>i.value='');updPax();return}
  if(a==='newplan'){plform=null;return go('planform')}
  if(a==='editplan'){const pl=plans().find(x=>x.id===t.dataset.plid);if(!pl)return;plform={p:pl};return go('planform')}
  if(a==='partpay'){payOpen=t.dataset.pid;renderInstallments();$('#pr_no')?.focus();return}
  if(a==='partcancel'){payOpen=null;return renderInstallments()}
  if(a==='partsave'){const x=IN.find(i=>i.id===t.dataset.pid);if(!x)return;const dt=$('#pr_date').value;if(!dt){$('#prerr').textContent='Enter the date received.';return}t.disabled=true;
    try{await run(sb.from('installments').update({paid:true,paid_date:dt,receipt_no:$('#pr_no').value.trim()||null,updated_at:new Date().toISOString()}).eq('id',x.id));payOpen=null;toast('Instalment marked paid');await loadAll()}catch(err){$('#prerr').textContent=/column|schema cache/i.test(err?.message||'')?'Run the latest update-travel-installments.sql in Supabase first.':errText(err);t.disabled=false}return}
  if(a==='partunpay'){const x=IN.find(i=>i.id===t.dataset.pid);if(!x)return;if(!sure(t,'Tap again to undo'))return;
    try{await run(sb.from('installments').update({paid:false,paid_date:null,receipt_no:null,updated_at:new Date().toISOString()}).eq('id',x.id));toast('Marked as not paid');await loadAll()}catch(err){toast(errText(err))}return}
  if(a==='delplan'){if(!sure(t))return;try{await run(sb.from('installments').delete().eq('plan_id',t.dataset.plid));insel=null;toast('Plan deleted');loadAll()}catch(err){toast(errText(err))}return}
  if(a==='cancel'){const b=form?.back||'policies';form=null;return go(b)}
  if(a==='newclaim')return go('claimform');
  if(a==='export')return exportExcel(t);
  if(a==='ciedit'){cedit=t.dataset.ckey;return paintClients()}
  if(a==='cieditx'){cedit=null;return paintClients()}
  if(a==='docopen'){const d=DOCS.find(x=>x.id===t.dataset.did);if(d)openDoc(d);return}
  if(a==='docdel'){const d=DOCS.find(x=>x.id===t.dataset.did);if(!d)return;if(!sure(t,'Tap again'))return;
    try{await sb.storage.from('documents').remove([d.path]);await run(sb.from('documents').delete().eq('id',d.id));toast('File deleted');await loadAll()}catch(err){toast(errText(err))}return}
  if(a==='samples'||a==='unsamples'){
    if(a==='unsamples'&&t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Tap again to remove';setTimeout(()=>{if(t.isConnected){t.dataset.sure='';t.textContent='Remove sample data'}},4000);return}
    t.disabled=true;
    try{if(a==='samples'){await addSamples();toast('Sample data added');todaySel=null;await loadAll();go('today')}else{await removeSamples();toast('Sample data removed');sel=null;todaySel=null;await loadAll();if(view==='settings')renderSettings()}}
    catch(err){toast(errText(err));t.disabled=false}return}
  if(a==='claimst'||a==='claimdel'){const c=CL.find(x=>x.id===t.dataset.cid);if(!c)return;
    try{if(a==='claimst')await run(sb.from('claims').update({status:c.status==='settled'?'pending':'settled',updated_at:new Date().toISOString()}).eq('id',c.id));
      else{if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Tap again';setTimeout(()=>{if(t.isConnected){t.dataset.sure='';t.textContent='Delete'}},4000);return}await run(sb.from('claims').delete().eq('id',c.id));toast('Claim deleted')}
      loadAll()}catch(err){toast(errText(err))}return}
  const p=P.find(x=>x.id===t.dataset.id);if(!p)return;
  if(a==='copy'){const txt=reminder(p);try{await navigator.clipboard.writeText(txt);toast('Reminder copied')}catch(_){const b=t.closest('.det')?.querySelector('#copyBox');if(b){b.hidden=false;b.textContent=txt}}return}
  if(a==='renew')return openForm('renew',p);
  if(a==='edit')return openForm('edit',p);
  if(a==='client'){F.q=p.name;F.st='all';sel=p.id;return go('policies')}
  if(a==='openplan'){const pl=planFor(p);if(pl){insel=pl.id;inf='all';payOpen=null;form=null;go('installments')}return}
  try{
    if(a==='aware')await patchPolicy(p.id,{aware:!p.aware});
    if(a==='lost')await patchPolicy(p.id,{status:p.status==='not_renewing'?'':'not_renewing'});
    if(a==='del'){if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Tap again to delete';setTimeout(()=>{if(t.isConnected){t.dataset.sure='';t.textContent='Delete'}},4000);return}
      await run(sb.from('policies').delete().eq('id',p.id));sel=null;todaySel=null;toast('Policy deleted')}
    loadAll()
  }catch(err){toast(errText(err))}
});

// ---------- start ----------
// ---------- motion: menu highlight and depth tilt ----------
function moveHl(){const on=document.querySelector('.nav.on'),hl=document.querySelector('.orn .hl');if(!hl)return;
  if(!on){hl.style.opacity='0';return}hl.style.opacity='1';hl.style.width=on.offsetWidth+'px';hl.style.height=on.offsetHeight+'px';hl.style.transform='translate('+on.offsetLeft+'px,'+on.offsetTop+'px)'}
addEventListener('resize',moveHl);
if(matchMedia('(pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  let raf=0,mx=0,my=0;
  addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;if(!raf)raf=requestAnimationFrame(()=>{raf=0;
    if(view!=='today'||$('#main').classList.contains('enter'))return;
    document.querySelectorAll('[data-depth]').forEach(el=>{const d=+el.dataset.depth;el.style.transform=`translate3d(${(-mx*d).toFixed(1)}px,${(-my*d).toFixed(1)}px,0) rotateX(${(my*-2.2).toFixed(2)}deg) rotateY(${(mx*2.2).toFixed(2)}deg)`})})});
  document.addEventListener('pointerleave',()=>document.querySelectorAll('[data-depth]').forEach(el=>el.style.transform=''));
}
const hsh=location.hash.slice(1);if(ROUTES.includes(hsh))view=hsh;
if(!sb){render()}else{
  let channel=null;
  sb.auth.onAuthStateChange((_ev,s)=>{const was=!!session;session=s;
    if(s&&!was)setTimeout(()=>{go(view);loadAll();
      if(!channel)channel=sb.channel('blessed').on('postgres_changes',{event:'*',schema:'public',table:'policies'},reload).on('postgres_changes',{event:'*',schema:'public',table:'claims'},reload).on('postgres_changes',{event:'*',schema:'public',table:'travel'},reload).on('postgres_changes',{event:'*',schema:'public',table:'installments'},reload).on('postgres_changes',{event:'*',schema:'public',table:'documents'},reload).on('postgres_changes',{event:'*',schema:'public',table:'clients'},reload).subscribe()},0);
    if(!s){P=[];CL=[];TR=[];IN=[];DOCS=[];CI={};loaded=false;if(channel){sb.removeChannel(channel);channel=null}render()}});
  sb.auth.getSession().then(({data})=>{if(!data.session)render()});
}
})();
