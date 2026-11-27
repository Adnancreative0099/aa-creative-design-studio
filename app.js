'use strict';
/* AA Creative Studio – Business Manager. All data stays in this browser (IndexedDB). */
const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const loc=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const today=()=>loc(new Date());

/* ---------- Storage (IndexedDB) ---------- */
const STORES=['clients','leads','orders','money','portfolio','templates','settings'];
let db;
const openDB=()=>new Promise((res,rej)=>{const r=indexedDB.open('aa-studio',1);
  r.onupgradeneeded=()=>STORES.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));
  r.onsuccess=()=>{db=r.result;res()};r.onerror=()=>rej(r.error)});
const tx=(s,m,f)=>new Promise((res,rej)=>{const t=db.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)});
const all=s=>tx(s,'readonly',o=>o.getAll());
const put=(s,v)=>tx(s,'readwrite',o=>o.put(v));
const del=(s,id)=>tx(s,'readwrite',o=>o.delete(id));

/* ---------- Constants & state ---------- */
const CS=['New Lead','Contacted','Interested','Negotiation','Won','Lost'];
const LS=['Not contacted','Contacted','Replied','Interested','Not interested'];
const OS=['New','In Progress','Waiting for Client','Revision','Completed','Delivered'];
const CUR=['PKR','USD','AED','GBP'];
const CATS=['Restaurant','Mobile Accessories','Clothing','Beauty Salon','Electronics','Other'];
const PS=['Sample (fictional, not a real client)','Real client project','In progress'];
const S={};let view='home',P='day',Q={},M={t:'first',c:''};
const DEF={id:'main',name:'AA Creative Design Studio',owner:'',phone:'',currency:'PKR',lang:'en',logo:'',lastBackup:0};
const TPL=[
['first','First introduction','Hello {name}, I am from {studio}. We design logos, social media posts and menus for businesses. May I share some samples of our work for {business}?','السلام علیکم {name}، میں {studio} سے بات کر رہا ہوں۔ ہم لوگو، سوشل میڈیا پوسٹس اور مینو ڈیزائن کرتے ہیں۔ کیا میں {business} کے لیے اپنے کام کے کچھ نمونے شیئر کر سکتا ہوں؟','Assalam o Alaikum {name}, main {studio} se baat kar raha hoon. Hum logo, social media posts aur menu design karte hain. Kya main {business} ke liye apne kaam ke kuch samples share kar sakta hoon?'],
['portfolio','Portfolio sharing','Hi {name}, here are some of our design samples. Tell me which style you like and I will prepare something for {business}.','{name}، یہ ہمارے ڈیزائن کے نمونے ہیں۔ بتائیں کون سا انداز پسند ہے، میں {business} کے لیے تیار کر دوں گا۔','{name}, ye hamare design samples hain. Bataein kaunsa style pasand hai, main {business} ke liye tayyar kar dunga.'],
['quote','Price quotation','Hi {name}, the price for your design work is [PRICE] with delivery in [DAYS] days. Shall I confirm the order?','{name}، آپ کے ڈیزائن کا خرچ [PRICE] ہے اور [DAYS] دن میں ڈیلیور ہوگا۔ کیا آرڈر کنفرم کر دوں؟','{name}, aap ke design ka rate [PRICE] hai aur [DAYS] din mein delivery hogi. Kya order confirm kar dun?'],
['f2','Follow-up after 2 days','Hi {name}, just checking in on my earlier message. Would you like to see design ideas for {business}?','{name}، میں نے پہلے پیغام بھیجا تھا۔ کیا آپ {business} کے لیے ڈیزائن آئیڈیاز دیکھنا چاہیں گے؟','{name}, maine pehle message kiya tha. Kya aap {business} ke liye design ideas dekhna chahenge?'],
['f5','Follow-up after 5 days','Hi {name}, a gentle follow-up from {studio}. Happy to answer any questions about designs for {business}. No pressure at all.','{name}، {studio} کی طرف سے ایک یاد دہانی۔ {business} کے ڈیزائن کے بارے میں کوئی سوال ہو تو ضرور پوچھیں۔','{name}, {studio} ki taraf se ek chhoti yaad-dahani. {business} ke design ke bare mein koi sawal ho to zaroor poochein.'],
['confirm','Order confirmation','Hi {name}, your order is confirmed. I will start now and share a draft by [DATE]. Thank you for choosing {studio}!','{name}، آپ کا آرڈر کنفرم ہو گیا ہے۔ میں کام شروع کر رہا ہوں اور [DATE] تک ڈرافٹ بھیجوں گا۔ {studio} کو چننے کا شکریہ!','{name}, aap ka order confirm ho gaya hai. Main kaam shuru kar raha hoon aur [DATE] tak draft bhejunga. {studio} ko chunne ka shukriya!'],
['pay','Payment reminder','Hi {name}, a friendly reminder that the remaining payment of [AMOUNT] for your order is due. Please tell me once it is sent. Thank you!','{name}، آپ کے آرڈر کی باقی رقم [AMOUNT] ادا کرنا باقی ہے۔ ادائیگی کے بعد مجھے بتا دیں۔ شکریہ!','{name}, aap ke order ki baqi raqam [AMOUNT] ada karni baqi hai. Payment ke baad mujhe bata dein. Shukriya!'],
['thanks','Thank-you message','Thank you {name}! It was a pleasure working with {business}. If you need more designs, {studio} is always here.','شکریہ {name}! {business} کے ساتھ کام کر کے خوشی ہوئی۔ مزید ڈیزائن چاہئیں تو {studio} حاضر ہے۔','Shukriya {name}! {business} ke sath kaam kar ke khushi hui. Mazeed design chahiye hon to {studio} hazir hai.']
].map(([id,name,en,ur,rur])=>({id,name,en,ur,rur}));

async function load(){
  for(const s of STORES.filter(x=>x!=='settings'))S[s]=await all(s);
  S.cfg={...DEF,...((await all('settings'))[0]||{})};
  if(!S.templates.length){for(const t of TPL)await put('templates',t);S.templates=await all('templates')}
  M.l=M.l||S.cfg.lang;
}

/* ---------- Helpers & automatic calculations ---------- */
const fmt=(n,c)=>c+' '+Number(n||0).toLocaleString();
const sum=(a,f)=>a.reduce((p,x)=>(p[x.currency]=(p[x.currency]||0)+f(x),p),{});
const show=o=>Object.entries(o).filter(([,v])=>v).map(([c,v])=>fmt(v,c)).join(' · ')||'0';
const bal=o=>Math.max(0,(o.price||0)-(o.advance||0));
const openO=o=>!['Completed','Delivered'].includes(o.status);
const cname=id=>(S.clients.find(c=>c.id===id)||{}).business||'Deleted client';
const due=r=>r.followup&&r.followup<=today()&&!['Won','Lost','Not interested'].includes(r.status);
const dupe=r=>S.leads.some(x=>x.id!==r.id&&((x.business||'').toLowerCase()===(r.business||'').toLowerCase()||(r.url&&x.url===r.url)));
const pending=()=>{const p=sum(S.orders,o=>bal(o)),q=sum(S.money.filter(x=>x.type==='Pending'),x=>x.amount);for(const c in q)p[c]=(p[c]||0)+q[c];return p};
const net=(a,b)=>Object.fromEntries(CUR.map(c=>[c,(a[c]||0)-(b[c]||0)]));
const range=p=>{const t=today();if(p==='day')return[t,t];if(p==='week'){const d=new Date();d.setDate(d.getDate()-6);return[loc(d),t]}return[t.slice(0,8)+'01',t.slice(0,7)+'-31']};
const period=p=>{const[a,b]=range(p),f=t=>S.money.filter(x=>x.type===t&&x.date>=a&&x.date<=b);return{rec:sum(f('Received'),x=>x.amount),exp:sum(f('Expense'),x=>x.amount),pen:sum(f('Pending'),x=>x.amount)}};
const tasks=()=>[
  ...S.leads.filter(due).map(r=>({t:'Follow up lead: '+r.business,d:r.followup,f:1,r})),
  ...S.clients.filter(due).map(r=>({t:'Follow up client: '+r.business,d:r.followup,f:1,r})),
  ...S.orders.filter(o=>openO(o)&&o.deadline&&o.deadline<=today()).map(o=>({t:`Order deadline: ${o.service} (${cname(o.clientId)})`,d:o.deadline}))
].sort((a,b)=>a.d.localeCompare(b.d));
const daily=()=>{const t=today(),n=a=>a.filter(x=>loc(new Date(x.createdAt))===t).length;
  return `Daily summary – ${t}\nNew clients: ${n(S.clients)}\nNew leads: ${n(S.leads)}\nNew orders: ${n(S.orders)}\nPayments received: ${show(sum(S.money.filter(x=>x.type==='Received'&&x.date===t),x=>x.amount))}\nTasks due: ${tasks().length}`};
const monthly=()=>{const m=today().slice(0,7),p=period('month'),n=a=>a.filter(x=>loc(new Date(x.createdAt)).startsWith(m)).length;
  return `Monthly report – ${m}\nNew clients: ${n(S.clients)}\nNew leads: ${n(S.leads)}\nNew orders: ${n(S.orders)}\nCompleted/delivered orders (all time): ${S.orders.filter(o=>!openO(o)).length}\nReceived: ${show(p.rec)}\nExpenses: ${show(p.exp)}\nNet earnings: ${show(net(p.rec,p.exp))}\nPending payments: ${show(pending())}`};
const fill=(t,c)=>(t||'').replace(/{name}/g,c?(c.contact||c.business):'[Name]').replace(/{business}/g,c?c.business:'[Business]').replace(/{studio}/g,S.cfg.name);
const wa=c=>c&&c.whatsapp?c.whatsapp.replace(/\D/g,''):'';

/* ---------- Entity definitions ---------- */
const F={
clients:{one:'client',plural:'Clients',filters:['status','country','category'],
  empty:'No clients yet. Tap “+ Add” to save your first client.',
  fields:()=>[['business','Business name','text',1],['contact','Contact person'],['facebook','Facebook page URL','url'],['messenger','Messenger link','url'],['country','Country'],['category','Business category'],['email','Email','email'],['whatsapp','WhatsApp number (with country code)','tel'],['source','Lead source'],['status','Status','select',0,CS],['followup','Follow-up date','date'],['notes','Notes','textarea']],
  name:r=>r.business,tags:r=>[r.status],sub:r=>[r.contact,r.country,r.category,r.followup&&'Follow-up '+r.followup],
  links:r=>`<button class="btn sm gold" data-act=msg data-id=${r.id}>Message</button>`+(r.facebook?`<a class="btn sm ghost" target=_blank rel=noopener href="${esc(r.facebook)}">Facebook</a>`:'')},
leads:{one:'lead',plural:'Leads',filters:['status','country','category'],
  empty:'No leads yet. Add businesses you found yourself, with their public page link.',
  fields:()=>[['business','Business name','text',1],['country','Country'],['category','Business category'],['url','Source URL','url'],['discovered','Date discovered','date'],['status','Contact status','select',0,LS],['followup','Follow-up date','date'],['notes','Notes','textarea']],
  name:r=>r.business,tags:r=>[r.status,...(dupe(r)?['⚠ Duplicate']:[])],sub:r=>[r.country,r.category,r.discovered&&'Found '+r.discovered,r.followup&&'Follow-up '+r.followup],
  links:r=>r.url?`<a class="btn sm ghost" target=_blank rel=noopener href="${esc(r.url)}">Open source</a>`:''},
orders:{one:'order',plural:'Orders',filters:['status','currency'],
  empty:'No orders yet. Add a client first, then create an order.',
  def:()=>({currency:S.cfg.currency}),
  fields:()=>[['clientId','Client','select',1,S.clients.map(c=>[c.id,c.business])],['service','Service name','text',1],['price','Agreed price','number',1],['advance','Advance payment','number'],['currency','Currency','select',0,CUR],['deadline','Deadline','date'],['status','Status','select',0,OS],['notes','Order notes','textarea']],
  check:o=>o.price<=0?'Agreed price must be greater than 0':o.advance>o.price?'Advance cannot be more than the agreed price':'',
  name:r=>r.service,tags:r=>[r.status],sub:r=>[cname(r.clientId),'Price '+fmt(r.price,r.currency),'Advance '+fmt(r.advance,r.currency),'Balance '+fmt(bal(r),r.currency),r.deadline&&'Due '+r.deadline]},
money:{one:'transaction',plural:'Transactions',filters:['type','currency'],
  empty:'No transactions yet. Record a received payment or an expense.',
  def:()=>({currency:S.cfg.currency,date:today()}),
  fields:()=>[['type','Type','select',0,['Received','Pending','Expense']],['amount','Amount','number',1],['currency','Currency','select',0,CUR],['date','Date','date',1],['note','Note']],
  check:o=>o.amount<=0?'Amount must be greater than 0':'',
  name:r=>fmt(r.amount,r.currency),tags:r=>[r.type],sub:r=>[r.date,r.note]},
portfolio:{one:'design',plural:'Portfolio',img:1,filters:['category','status'],
  empty:'No designs yet. Add images of your work.',
  fields:()=>[['image','Design image','file'],['title','Title','text',1],['category','Category','select',0,CATS],['description','Description','textarea'],['status','Project status','select',0,PS]],
  check:o=>o.image?'':'Please choose an image',
  name:r=>r.title,tags:r=>[r.category,r.status.startsWith('Sample')?'SAMPLE':r.status],sub:r=>[r.description]},
cfg:{one:'business profile',fields:()=>[['name','Business name','text',1],['owner','Owner name'],['phone','Phone','tel'],['currency','Default currency','select',0,CUR],['lang','Message language','select',0,[['en','English'],['ur','Urdu'],['rur','Roman Urdu']]],['logo','Logo (replaces the AA placeholder)','file']]}
};
F.leads.def=()=>({discovered:today()});
F.portfolio.def=()=>({});
F.clients.def=()=>({});

/* ---------- UI helpers ---------- */
function toast(m,bad){const t=$('#toast');t.textContent=m;t.className='show'+(bad?' bad':'');clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='',2400)}
async function copy(t){try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast('Copied')}
const img=(f,logo)=>new Promise((res,rej)=>{const r=new FileReader();r.onerror=rej;r.onload=()=>{const i=new Image();i.onerror=()=>rej(new Error('Not a valid image'));i.onload=()=>{const m=logo?256:900,s=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);res(c.toDataURL(logo?'image/png':'image/jpeg',.82))};i.src=r.result};r.readAsDataURL(f)});
function modal(title,body,onsub,ok='Save'){const d=$('#m');
  d.innerHTML=`<form><h3>${title}</h3>${body}<p class=err id=err></p><div class=row><button type=button class="btn ghost" data-act=close>Cancel</button><button class=btn>${ok}</button></div></form>`;
  $('form',d).onsubmit=async e=>{e.preventDefault();try{const r=await onsub(new FormData(e.target));if(r)$('#err').textContent=r;else d.close()}catch(x){$('#err').textContent='Error: '+x.message}};
  d.showModal()}

function form(s,rec){
  const f=F[s];
  if(s==='orders'&&!S.clients.length){toast('Add a client first',1);return go('clients')}
  const r=rec||{},d=f.def?f.def():{};
  const inp=([k,l,t='text',req,o])=>{const v=r[k]??d[k]??'';let h;
    if(t==='select')h=`<select name=${k}>${o.map(x=>{x=Array.isArray(x)?x:[x,x];return `<option value="${esc(x[0])}" ${x[0]==v?'selected':''}>${esc(x[1])}</option>`}).join('')}</select>`;
    else if(t==='textarea')h=`<textarea name=${k} rows=3>${esc(v)}</textarea>`;
    else if(t==='file')h=`<input type=file name=${k} accept="image/*">${v?`<img class=prev src="${esc(v)}" alt="">`:''}`;
    else h=`<input name=${k} type=${t} value="${esc(v)}" ${t==='number'?'min=0 step=any inputmode=decimal':''}>`;
    return `<label>${l}${req?' *':''}${h}</label>`};
  modal((rec?'Edit ':'Add ')+f.one,f.fields().map(inp).join(''),async fd=>{
    const o={...(rec||{id:s==='cfg'?'main':uid(),createdAt:Date.now()})};
    for(const[k,l,t,req]of f.fields()){let v;
      if(t==='file'){const fl=fd.get(k);v=fl&&fl.size?await img(fl,k==='logo'):(r[k]||'')}
      else{v=String(fd.get(k)??'').trim();
        if(t==='number'){v=v===''?0:Number(v);if(!isFinite(v)||v<0)return l+' must be 0 or more'}
        else if(v&&t==='email'&&!/^\S+@\S+\.\S+$/.test(v))return 'Enter a valid email address'
        else if(v&&t==='url'&&!/^https?:\/\/\S+$/i.test(v))return l+' must start with http:// or https://'
        else if(v&&t==='tel'&&v.replace(/\D/g,'').length<7)return 'Enter a valid phone number'}
      if(req&&v===''&&t!=='file')return l+' is required';
      o[k]=v}
    const e=f.check&&f.check(o);if(e)return e;
    if(s==='leads'&&dupe(o)&&!confirm('This looks like a duplicate lead. Save anyway?'))return 'Not saved (possible duplicate)';
    await put(s==='cfg'?'settings':s,o);
    if(s==='cfg'){S.cfg=o;M.l=o.lang}else S[s]=await all(s);
    toast('Saved');render()});
}
async function rm(s,id){const r=S[s].find(x=>x.id===id);
  if(!confirm(`Delete "${F[s].name(r)}"? This cannot be undone.`))return;
  await del(s,id);S[s]=await all(s);toast('Deleted');render()}

/* ---------- Views ---------- */
const V={};
const tag=(t,bad)=>`<span class="tag${bad?' bad':''}">${esc(t)}</span>`;
const card=(s,r)=>{const f=F[s];return `<div class=card>${f.img?`<img class=thumb src="${esc(r.image)}" alt="${esc(r.title)}">`:''}<div class=ct><b>${esc(f.name(r))}</b>${f.tags(r).map(t=>tag(t,/Duplicate/.test(t))).join('')}</div><p class=muted>${f.sub(r).filter(Boolean).map(esc).join(' · ')}</p>${r.notes?`<p>${esc(r.notes)}</p>`:''}<div class=row>${f.links?f.links(r):''}<button class="btn sm ghost" data-act=edit data-s=${s} data-id=${r.id}>Edit</button><button class="btn sm danger" data-act=del data-s=${s} data-id=${r.id}>Delete</button></div></div>`};
const fopts=(s,k)=>{const fd=F[s].fields().find(x=>x[0]===k);return fd&&fd[2]==='select'?fd[4].map(x=>Array.isArray(x)?x[0]:x):[...new Set(S[s].map(r=>r[k]).filter(Boolean))].sort()};
const listView=s=>{const f=F[s],q=Q[s]=Q[s]||{q:'',f:{},s:'new'};
  return `<div class=bar><h2>${f.plural}</h2><button class=btn data-act=add data-s=${s}>+ Add</button></div><input id=q type=search placeholder="Search…" value="${esc(q.q)}"><div class=row>${f.filters.map(k=>`<select data-fk=${k}><option value="">${esc((f.fields().find(x=>x[0]===k)||[0,k])[1].replace(/ \(.*/,''))}: all</option>${fopts(s,k).map(o=>`<option ${q.f[k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`).join('')}<select id=so><option value=new ${q.s==='new'?'selected':''}>Newest first</option><option value=az ${q.s==='az'?'selected':''}>A–Z</option></select></div><div id=items></div>`};
function items(s){const f=F[s],q=Q[s],t=q.q.toLowerCase();
  let a=S[s].filter(r=>Object.values(r).some(v=>typeof v==='string'&&!v.startsWith('data:')&&v.toLowerCase().includes(t))||(s==='orders'&&cname(r.clientId).toLowerCase().includes(t)));
  for(const k in q.f)if(q.f[k])a=a.filter(r=>r[k]===q.f[k]);
  a.sort(q.s==='az'?(x,y)=>f.name(x).localeCompare(f.name(y)):(x,y)=>y.createdAt-x.createdAt);
  $('#items').innerHTML=a.length?a.map(r=>card(s,r)).join(''):`<div class=empty>${S[s].length?'Nothing matches your search or filters.':f.empty}</div>`}
['clients','leads','orders'].forEach(s=>V[s]=()=>listView(s));
V.portfolio=()=>`<p class=warn>Sample designs and offers are fictional. They are labelled SAMPLE and must never be presented as real client work or real discounts.</p>`+listView('portfolio');
const taskList=T=>T.length?T.map(t=>`<div class=card><b>${esc(t.t)}</b> ${t.d<today()?tag('Overdue',1):tag('Today')}<p class=muted>${t.d}</p></div>`).join(''):`<div class=empty>No tasks due. Nice and clear.</div>`;
V.home=()=>{const T=tasks(),m=today().slice(0,7),inc=sum(S.money.filter(x=>x.type==='Received'&&x.date.startsWith(m)),x=>x.amount);
  const st=[['Total clients',S.clients.length],['New leads',S.leads.filter(l=>l.status==='Not contacted').length+S.clients.filter(c=>c.status==='New Lead').length],['Interested clients',S.clients.filter(c=>c.status==='Interested').length],['Pending follow-ups',T.filter(t=>t.f).length],['Total orders',S.orders.length],['Completed orders',S.orders.filter(o=>!openO(o)).length]];
  return `<h2>Dashboard</h2>${Date.now()-S.cfg.lastBackup>6048e5?`<div class=warn>⚠ Your data is stored only on this phone. <a href="#settings">Export a backup</a> regularly.</div>`:''}<div class=grid>${st.map(([l,v])=>`<div class=stat><b>${v}</b><span>${l}</span></div>`).join('')}<div class="stat w"><span>Monthly income</span><b>${show(inc)}</b></div><div class="stat w"><span>Pending payments</span><b>${show(pending())}</b></div></div><h3>Today's tasks</h3>${taskList(T)}<h3>Daily activity</h3><pre>${esc(daily())}</pre>`};
V.money=()=>{const p=period(P),n=net(p.rec,p.exp);
  return `<div class=seg>${[['day','Today'],['week','7 days'],['month','This month']].map(([k,l])=>`<button class="btn sm ${P===k?'':'ghost'}" data-act=per data-id=${k}>${l}</button>`).join('')}</div><div class=grid style="margin:10px 0"><div class="stat w"><span>Received</span><b>${show(p.rec)}</b></div><div class="stat w"><span>Expenses</span><b>${show(p.exp)}</b></div><div class="stat w"><span>Net earnings</span><b>${show(n)}</b></div><div class="stat w"><span>Pending entries</span><b>${show(p.pen)}</b></div></div><p class=muted style="font-size:13px">Each currency is kept separate. Nothing is converted without a verified rate. Order balances are counted as pending on the dashboard.</p>`+listView('money')};
V.more=()=>`<h2>More</h2><div class=grid>${[['leads','Lead manager'],['msg','Message center'],['portfolio','Portfolio'],['auto','Automation center'],['settings','Settings']].map(([k,l])=>`<button class="btn ghost" style="min-height:70px" data-go=${k}>${l}</button>`).join('')}</div>`;
const fm=()=>S.clients.find(x=>x.id===M.c);
V.msg=()=>{const t=S.templates.find(x=>x.id===M.t)||S.templates[0],c=fm(),sel=(id,a,v)=>`<select id=${id}>${a.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  return `<h2>Message center</h2><p class=muted>Nothing is sent automatically. Copy a message or open the chat yourself. Replace [BRACKETED] parts before sending.</p><label>Template${sel('mt',S.templates.map(x=>[x.id,x.name]),t.id)}</label><label>Language${sel('ml',[['en','English'],['ur','Urdu'],['rur','Roman Urdu']],M.l)}</label><label>Client${sel('mc',[['','— none —'],...S.clients.map(x=>[x.id,x.business])],M.c)}</label><label>Message (editable)<textarea id=mx rows=9 ${M.l==='ur'?'dir=rtl':''}>${esc(fill(t[M.l],c))}</textarea></label><div class=row><button class=btn data-act=copy>Copy</button>${wa(c)?`<button class="btn gold" data-act=wa>Open WhatsApp</button>`:''}${c&&c.messenger?`<button class="btn gold" data-act=ms>Open Messenger</button>`:''}<button class="btn ghost" data-act=etpl>Edit template</button></div>`};
V.auto=()=>{const T=tasks(),od=T.filter(t=>t.f&&t.d<today()),d=T.filter(t=>t.f).map(t=>{const x=fill((S.templates.find(y=>y.id==='f2')||{})[M.l||'en'],t.r.contact||t.r.business?{business:t.r.business,contact:t.r.contact}:null);return `<div class=card><b>${esc(t.r.business)}</b><pre>${esc(x)}</pre><button class="btn sm" data-act=ctext data-t="${esc(x)}">Copy draft</button></div>`}).join('');
  return `<h2>Automation center</h2><p class=muted>Everything here updates automatically from your data. Reminders appear as badges inside the app only; background notifications are not used.</p><div class=grid><div class=stat><b>${T.length}</b><span>Tasks due</span></div><div class=stat><b>${od.length}</b><span>Overdue follow-ups</span></div></div><h3>Today's reminders</h3>${taskList(T)}<h3>Follow-up drafts</h3>${d||'<div class=empty>No follow-ups due.</div>'}<h3>Daily summary</h3><pre>${esc(daily())}</pre><button class="btn sm" data-act=ctext data-t="${esc(daily())}">Copy</button><h3>Monthly report</h3><pre>${esc(monthly())}</pre><button class="btn sm" data-act=ctext data-t="${esc(monthly())}">Copy</button>`};
V.settings=()=>{const c=S.cfg;return `<h2>Settings</h2><div class=card><b>${esc(c.name)}</b><p class=muted>${esc(c.owner)} ${esc(c.phone)}<br>Currency ${c.currency} · Language ${{en:'English',ur:'Urdu',rur:'Roman Urdu'}[c.lang]}</p><button class="btn sm" data-act=edit data-s=cfg data-id=main>Edit profile & logo</button></div><div class=warn>Your data lives only in this browser on this device. It is not synced to any cloud. Export a backup regularly${c.lastBackup?` (last: ${loc(new Date(c.lastBackup))})`:' (never exported yet)'}.</div><div class=row><button class="btn" data-act=exp>Export all data</button><button class="btn ghost" data-act=imp>Import backup</button><button class="btn danger" data-act=clr>Clear all data</button></div><div class=card><b>About</b><p class=muted>AA Creative Studio – Business Manager v1.0. Works offline once installed. No accounts, passwords, payment details or API keys are stored.</p></div>`};

/* ---------- Render & navigation ---------- */
const N=[['home','Home','⌂'],['clients','Clients','☺'],['orders','Orders','☰'],['money','Money','₨'],['more','More','⋯']],MORE=['leads','msg','portfolio','auto','settings'];
function render(){
  const v=V[view]?view:'home',b=tasks().length,act=MORE.includes(v)?'more':v;
  $('#view').innerHTML=V[v]();if(F[v]&&Q[v])items(v);
  $('#nav').innerHTML=N.map(([k,l,i])=>`<button data-go=${k} class="${k===act?'on':''}"><i>${i}</i>${l}${k==='home'&&b?`<em>${b}</em>`:''}</button>`).join('');
  $('#bn').textContent=S.cfg.name;$('#logo').innerHTML=S.cfg.logo?`<img src="${esc(S.cfg.logo)}" alt="logo">`:'AA';
}
function go(v){if(location.hash.slice(1)===v){view=v;render();scrollTo(0,0)}else location.hash=v}
addEventListener('hashchange',()=>{view=location.hash.slice(1)||'home';render();scrollTo(0,0)});

/* ---------- Backup ---------- */
async function exp(){const d={app:'aa-studio',version:1,exportedAt:new Date().toISOString()};
  S.cfg.lastBackup=Date.now();await put('settings',S.cfg);
  for(const s of STORES)d[s]=await all(s);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download=`aa-studio-backup-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3);toast('Backup downloaded');render()}
async function imp(file){let d;
  try{d=JSON.parse(await file.text());if(d.app!=='aa-studio'||!STORES.every(s=>Array.isArray(d[s])))throw 0}catch{return toast('This is not a valid AA Studio backup file',1)}
  if(!confirm('Replace ALL current data with this backup?'))return;
  for(const s of STORES)await tx(s,'readwrite',o=>{o.clear();d[s].forEach(r=>o.put(r))});
  await load();toast('Backup restored');render()}
async function clr(){
  if(!confirm('Delete ALL data on this device? Export a backup first.')||prompt('Type DELETE to confirm')!=='DELETE')return;
  for(const s of STORES)await tx(s,'readwrite',o=>o.clear());
  await load();toast('All data cleared');render()}

/* ---------- Events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-go],[data-act]');if(!b)return;
  const{go:g,act:a,s,id,t}=b.dataset,c=fm();
  if(g)return go(g);
  if(a==='add')form(s);
  else if(a==='edit')form(s,s==='cfg'?S.cfg:S[s].find(x=>x.id===id));
  else if(a==='del')rm(s,id);
  else if(a==='close')$('#m').close();
  else if(a==='msg'){M.c=id;M.t='first';go('msg')}
  else if(a==='copy')copy($('#mx').value);
  else if(a==='ctext')copy(t);
  else if(a==='wa')window.open('https://wa.me/'+wa(c)+'?text='+encodeURIComponent($('#mx').value),'_blank','noopener');
  else if(a==='ms'){copy($('#mx').value);window.open(c.messenger,'_blank','noopener')}
  else if(a==='etpl'){const tp=S.templates.find(x=>x.id===M.t);
    modal('Edit template',`<label>${esc(tp.name)} (${M.l})<textarea name=x rows=9>${esc(tp[M.l])}</textarea></label><p class=muted>Placeholders: {name} {business} {studio}</p>`,async fd=>{const v=fd.get('x').trim();if(!v)return 'Template cannot be empty';tp[M.l]=v;await put('templates',tp);S.templates=await all('templates');render()})}
  else if(a==='per'){P=id;render()}
  else if(a==='exp')exp();
  else if(a==='imp')$('#imp').click();
  else if(a==='clr')clr();
});
document.addEventListener('input',e=>{if(e.target.id==='q'){Q[view].q=e.target.value;items(view)}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.fk){Q[view].f[t.dataset.fk]=t.value;items(view)}
  else if(t.id==='so'){Q[view].s=t.value;items(view)}
  else if(t.id==='mt'){M.t=t.value;render()}
  else if(t.id==='ml'){M.l=t.value;render()}
  else if(t.id==='mc'){M.c=t.value;render()}
  else if(t.id==='imp'&&t.files[0]){imp(t.files[0]);t.value=''}
});

(async()=>{
  await openDB();await load();
  view=location.hash.slice(1)||'home';render();
  if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js').catch(()=>{});
})().catch(e=>{document.body.insertAdjacentHTML('afterbegin',`<p class=err style="padding:16px">Storage is unavailable in this browser (${esc(e.message)}). Try Chrome and disable private mode.</p>`)});
