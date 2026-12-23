if(!crypto.randomUUID)crypto.randomUUID=()=>([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const $=s=>document.querySelector(s);
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const at=(s,n=0)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return d};
const today=()=>iso(new Date());
const FMT={},fa=(s,o={dateStyle:'full'})=>{const k=JSON.stringify(o);return(FMT[k]=FMT[k]||new Intl.DateTimeFormat('fa-IR-u-ca-persian',o)).format(at(s))};
const NF=new Intl.NumberFormat('fa-IR'),num=n=>NF.format(n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>s.replace(/ي/g,'ی').replace(/ك/g,'ک');
const latin=s=>s.replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٬\s]/g,'');
const PR={urgent:'فوری',important:'مهم',normal:'عادی'},RANK={urgent:0,important:1,normal:2};
const PRESETS=['مطالعه ۳۰ دقیقه','مرور درس‌ها','حل تمرین','یادگیری زبان','مطالعه کتاب','پیاده‌روی','تمرین قدرتی','دویدن','کشش و نرمش','یوگا','نوشیدن ۸ لیوان آب','خواب کافی','مصرف دارو یا مکمل','مراقبت از پوست','تمیزکاری خانه','خرید خانه','آشپزی','شستن لباس','بررسی ایمیل','برنامه‌ریزی فردا','جلسه','تماس مهم','پرداخت قبوض','مرور مالی هفته'];
let locked=false,pm=0,pd=today(),fm=0,cp=null,pv='board',pc='',cm=0;
let db={tasks:[],reminders:[],money:[],projects:[],period:{cycles:[],days:{}},notes:[],habits:[],sessions:[],pet:{name:'پیک'},settings:{theme:'auto',accent:'#2563eb'}},page='امروز',day=today(),shown=today(),flt={q:'',p:'',s:'',all:false};
const save=()=>api.save(db).catch(()=>alert('ذخیره انجام نشد. از فضای دیسک مطمئن شوید.'));
const occurs=(t,d)=>t.date===d||(d>t.date&&(t.repeat==='daily'||(t.repeat==='weekly'&&at(d).getDay()===at(t.date).getDay())));
const tasks=d=>db.tasks.filter(t=>occurs(t,d)).sort((a,b)=>(RANK[a.priority]-RANK[b.priority])||(a.time||'99').localeCompare(b.time||'99'));
const prog=(t,d)=>t.done.includes(d)?100:t.subs.length?Math.round(100*t.subs.filter(s=>s.done.includes(d)).length/t.subs.length):0;
const btn=(act,id,label,dd='')=>`<button data-act="${act}" data-id="${id}" data-d="${dd}">${label}</button>`;
const card=(t,b)=>`<section class="card"><h2>${t}</h2>${b||'<p>هنوز چیزی ثبت نشده است.</p>'}</section>`;
const opts=(l,v)=>l.map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${t}</option>`).join('');
const PRO=[['normal','عادی'],['important','مهم'],['urgent','فوری']];
function taskRows(d,all){
 const f=page==='پلنر'?flt:{},q=norm(f.q||'');
 const l=(all&&f.all?[...db.tasks].sort((a,b)=>b.date.localeCompare(a.date)):tasks(d)).filter(t=>{const dd=f.all?t.date:d,ok=t.done.includes(dd);return(!q||norm(t.title).includes(q))&&(!f.p||t.priority===f.p)&&(!f.s||(f.s==='done')===ok)});
 return l.map(t=>{const dd=f.all?t.date:d,ok=t.done.includes(dd),p=prog(t,dd);
  return `<div class="task ${ok?'done':''}">${t.cover?`<img class="cover" data-img="${t.cover}" alt="کاور">`:''}<div class="row">${btn('done',t.id,ok?'✓':'○',dd)}<span>${esc(t.title)} <em class="pr ${t.priority}">${PR[t.priority]}</em>${t.repeat?' 🔁':''}${t.projectId?` <small>📁 ${esc(db.projects.find(p=>p.id===t.projectId)?.title||'')}</small>`:''}${f.all?'<br><small>'+fa(t.date,{dateStyle:'medium'})+'</small>':''}</span><small>${t.time||''}</small>${btn('del-tasks',t.id,'حذف')}</div>
<div class="bar"><i style="width:${p}%"></i></div><small>${num(p)}٪ پیشرفت</small>
${t.subs.map(s=>{const so=s.done.includes(dd);return `<div class="row sub ${so?'done':''}">${btn('sub',t.id+'|'+s.id,so?'✓':'○',dd)}<span>${esc(s.title)}</span>${btn('delsub',t.id+'|'+s.id,'✕')}</div>`}).join('')}
<form data-f="sub" data-id="${t.id}"><input name="sub" placeholder="زیرکار جدید" required><button>+</button></form>${details(t,dd)}</div>`}).join('')||'<p>کاری پیدا نشد.</p>'}
const remRows=up=>[...db.reminders].filter(r=>!up||!r.fired).sort((a,b)=>a.when.localeCompare(b.when)).slice(0,up?5:999).map(r=>`<div class="row ${r.fired?'done':''}"><span>${esc(r.title)}<br><small>${fa(r.when.slice(0,10),{dateStyle:'medium'})} ${r.when.slice(11)}</small></span>${btn('ics',r.id,'افزودن به تقویم')}${btn('del-reminders',r.id,'حذف')}</div>`).join('');
const dates=(sel,from=-60)=>`<select name="date" aria-label="تاریخ">${Array.from({length:430},(_,i)=>iso(at(today(),i+from))).map(d=>`<option value="${d}" ${d===sel?'selected':''}>${fa(d,{weekday:'short',year:'numeric',month:'long',day:'numeric'})}</option>`).join('')}</select>`;
const month=d=>fa(d,{year:'numeric',month:'long'});
const sum=(a,k)=>a.filter(m=>m.kind===k).reduce((s,m)=>s+m.amount,0);
const stat=(a,b)=>`<div class="card stat">${a}<b>${b}</b></div>`;
const taskForm=`<form data-f="tasks"><input name="title" placeholder="عنوان کار" required><select name="priority" aria-label="اولویت">${opts(PRO)}</select><input type="time" name="time" aria-label="ساعت"><select name="repeat" aria-label="تکرار"><option value="">بدون تکرار</option><option value="daily">هر روز</option><option value="weekly">هر هفته</option></select><label><input type="checkbox" name="remind"> یادآوری سر ساعت</label><button class="main">افزودن کار</button></form>`;
const views={
'امروز':()=>{const t=tasks(today()),n=today(),ok=t.filter(x=>x.done.includes(n)).length,pc=t.length?Math.round(t.reduce((s,x)=>s+prog(x,n),0)/t.length):0;
 return `<p>${fa(n)}</p><div class="grid">${stat('کارهای انجام‌شده',num(ok)+' از '+num(t.length))}${stat('پیشرفت امروز',num(pc)+'٪')}${stat('فوری‌های مانده',num(t.filter(x=>x.priority==='urgent'&&!x.done.includes(n)).length))}${stat('خرج امروز (تومان)',num(sum(db.money.filter(x=>x.date===n),'out')))}</div>`+
 card('افزودن سریع',`<form data-f="quick"><input name="title" placeholder="کار تازه…" required><select name="priority" aria-label="اولویت">${opts(PRO)}</select><button class="main">افزودن</button></form>`)+card('کارهای امروز',taskRows(n))+card('یادآورهای پیش‌رو',remRows(true))},
'پلنر':()=>card('کارهای آماده',`<input id="pq" type="search" placeholder="جستجوی کار آماده…" aria-label="جستجو"><p id="chips">${PRESETS.map((p,i)=>`<button data-act="preset" data-id="${i}">${p}</button>`).join(' ')}</p><small>با انتخاب هر مورد، به روز نمایش‌داده‌شده اضافه می‌شود.</small>`)+card('کار دلخواه',taskForm)+
 `<p>${btn('prev','','روز قبل')} ${btn('today','','امروز')} ${btn('next','','روز بعد')} ${btn('move','','انتقال کارهای مانده‌ی قبل به امروز')}</p>`+
 card(fa(day),`<div class="flt"><input data-flt="q" type="search" placeholder="جستجو در کارها…" value="${esc(flt.q)}"><select data-flt="p" aria-label="اولویت"><option value="">همه‌ی اولویت‌ها</option>${opts(PRO,flt.p)}</select><select data-flt="s" aria-label="وضعیت"><option value="">همه</option>${opts([['todo','انجام‌نشده'],['done','انجام‌شده']],flt.s)}</select><label><input type="checkbox" data-flt="all" ${flt.all?'checked':''}> همه‌ی روزها</label></div><div id="list">${taskRows(day,true)}</div>`),
'پروژه‌ها':()=>projectsView(),
'تمرکز':()=>focusView(),
'عادت‌ها':()=>habitsView(),
'عادت ماهیانه':()=>periodView(),
'یادآورها':()=>card('یادآور جدید',`<form data-f="reminders"><input name="title" placeholder="چه چیزی یادآوری شود؟" required>${dates(today(),0)}<input type="time" name="time" required aria-label="ساعت"><button class="main">افزودن یادآور</button></form>`)+card('یادآورها',remRows()),
'دخل و خرج':()=>financeView(),
'یادداشت‌های من':()=>notesView(),
'تنظیمات':()=>card('ظاهر',`<p>حالت نمایش</p><p>${[['auto','خودکار'],['light','روشن'],['dark','تاریک']].map(([k,l])=>`<button data-act="theme" data-id="${k}" class="${db.settings.theme===k?'main':''}">${l}</button>`).join(' ')}</p><p>رنگ اصلی</p><p>${['#2563eb','#7c3aed','#db2777','#ea580c','#059669','#0891b2'].map(c=>`<button data-act="accent" data-id="${c}" aria-label="${c}" style="background:${c};width:44px;border:${db.settings.accent===c?'3px solid var(--text)':'0'}"></button>`).join(' ')}</p>`)+settingsExtra(),
'پشتیبان‌گیری':()=>card('پشتیبان‌گیری و بازیابی',`<p>فایل پشتیبان را جایی بیرون از این دستگاه هم نگه دارید. بازیابی، اطلاعات فعلی را جایگزین می‌کند.</p><p>${btn('export','','ذخیره‌ی پشتیبان')} ${btn('import','','بازیابی از فایل')}</p>`)};
function render(){if(locked)return;if(page==='عادت ماهیانه'&&!db.settings.period)page='امروز';
 $('nav').innerHTML='<h2>روتین تو</h2>'+Object.keys(views).filter(p=>p!=='عادت ماهیانه'||db.settings.period).map(p=>`<button data-page="${p}" class="${p===page?'on':''}">${p}</button>`).join('');
 applyTheme();if(!db.settings.onboarded){$('nav').innerHTML='<h2>روتین تو</h2>';$('main').innerHTML=welcome();layoutMasonry();return}setTimeout(()=>$('nav .on')?.scrollIntoView({inline:'center',block:'nearest'}));
 $('main').innerHTML=`<h1>${page}</h1><div class="masonry">`+views[page]()+'</div>';layoutMasonry();hydrate();
}
function addTask(v,date){
 db.tasks.push({id:crypto.randomUUID(),title:v.title,time:v.time||'',repeat:v.repeat||'',priority:v.priority||'normal',date,done:[],subs:[],projectId:v.projectId||'',cat:v.cat||'',status:'todo',files:[],logs:[],cover:'',fin:{}});
 if(v.remind){const w=date+'T'+v.time;if(v.time&&new Date(w)>new Date())db.reminders.push({id:crypto.randomUUID(),title:v.title,when:w,fired:false});else alert('کار ثبت شد، اما برای یادآوری باید ساعتِ آینده وارد کنید.')}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {page:p,act,id}=b.dataset;
 if(p){page=p;day=today();return render()}
 if(!act)return;
 const d=b.dataset.d||(page==='پلنر'?day:today());
 if(act==='done'){const t=db.tasks.find(x=>x.id===id);t.done=t.done.includes(d)?t.done.filter(x=>x!==d):[...t.done,d];t.fin=t.fin||{};if(t.done.includes(d))t.fin[d]=new Date().toISOString();else delete t.fin[d];if(t.projectId)t.status=t.done.length?'done':(t.status==='done'?'todo':t.status)}
 else if(act==='sub'||act==='delsub'){const[ti,si]=id.split('|'),t=db.tasks.find(x=>x.id===ti);
  if(act==='sub'){const s=t.subs.find(x=>x.id===si);s.done=s.done.includes(d)?s.done.filter(x=>x!==d):[...s.done,d]}else t.subs=t.subs.filter(x=>x.id!==si)}
 else if(act==='openp'){cp=id;pv='board';pc='';cm=0}
 else if(act==='backp')cp=null;
 else if(act==='pv')pv=id;
 else if(act==='pcat')pc=id;
 else if(act==='cm')cm=id==='0'?0:cm+Number(id);
 else if(act==='delcat'){const p=db.projects.find(x=>x.id===cp);p.cats=p.cats.filter(x=>x.id!==id);db.tasks.forEach(t=>{if(t.cat===id)t.cat=''});if(pc===id)pc=''}
 else if(act==='mv'){const[ti,s]=id.split('|'),t=db.tasks.find(x=>x.id===ti);t.status=s;t.done=s==='done'?[t.date]:[];t.fin=t.fin||{};if(s==='done')t.fin[t.date]=new Date().toISOString();else delete t.fin[t.date]}
 else if(act==='pdone'){const t=db.tasks.find(x=>x.id===id);t.status=t.status==='done'?'todo':'done';t.done=t.status==='done'?[t.date]:[];t.fin=t.fin||{};if(t.status==='done')t.fin[t.date]=new Date().toISOString();else delete t.fin[t.date]}
 else if(act==='rmcover'){const p=db.projects.find(x=>x.id===id);api.delFile(p.cover);urls.delete(p.cover);p.cover=''}
 else if(act==='period')db.settings.period=!db.settings.period
 else if(act==='pstart'){if(db.period.cycles.some(c=>!c.end))return alert('یک دوره‌ی بازِ بدون پایان دارید. ابتدا پایانش را ثبت کنید.');db.period.cycles.push({id:crypto.randomUUID(),start:today(),end:''})}
 else if(act==='pend'){const o=db.period.cycles.filter(c=>!c.end).sort((x,y)=>x.start.localeCompare(y.start)).pop();if(!o)return alert('دوره‌ی بازی برای پایان دادن نیست.');o.end=today()<o.start?o.start:today()}
 else if(act==='delcycle')db.period.cycles=db.period.cycles.filter(c=>c.id!==id)
 else if(act==='delperiod'){if(!confirm('همه‌ی اطلاعات عادت ماهیانه حذف شود؟'))return;db.period={cycles:[],days:{}}}
 else if(act==='pm')pm=id==='0'?0:pm+Number(id)
 else if(act==='forgot'){if(confirm('همه‌ی اطلاعات این برنامه روی این دستگاه پاک و قفل برداشته می‌شود. ادامه می‌دهید؟')&&confirm('مطمئنید؟ بدون فایل پشتیبان قابل بازگشت نیست.'))api.wipe();return}
 else if(act==='fm')fm=id==='0'?0:fm+Number(id);
 else if(act==='pin'){const n=db.notes.find(x=>x.id===id);n.pin=!n.pin}
 else if(act==='ncolor'){const[ni,c]=id.split('|'),n=db.notes.find(x=>x.id===ni);n.color=c}
 else if(act==='ptoggle'){if(!pomo.run){const s=rem();pomo.end=Date.now()+s*1000;pomo.run=true}else{pomo.left=rem();pomo.run=false}}
 else if(act==='prst'){pomo.run=false;pomo.left=0}
 else if(act==='pskip'){pomo.mode=pomo.mode==='focus'?'break':'focus';pomo.run=false;pomo.left=0}
 else if(act==='hab'){const h=db.habits.find(x=>x.id===id);h.days=h.days.includes(d)?h.days.filter(x=>x!==d):[...h.days,d]}
 else if(act==='preset')addTask({title:PRESETS[id]},day);
 else if(act==='cover'){const[ti,fi]=id.split('|'),t=db.tasks.find(x=>x.id===ti);t.cover=t.cover===fi?'':fi}
 else if(act==='delfile'){const[ti,fi]=id.split('|'),t=db.tasks.find(x=>x.id===ti);if(!confirm('پیوست حذف شود؟'))return;t.files=t.files.filter(x=>x.id!==fi);if(t.cover===fi)t.cover='';api.delFile(fi);urls.delete(fi)}
 else if(act==='dellog'){const[ti,li]=id.split('|'),t=db.tasks.find(x=>x.id===ti);t.logs=t.logs.filter(x=>x.id!==li)}
 else if(act==='dl'){const f=db.tasks.flatMap(t=>t.files).find(x=>x.id===id),bl=await api.getFile(id);if(bl)download(f.name,bl,f.type);return}
 else if(act==='ics')return toCalendar(db.reminders.find(x=>x.id===id));
 else if(act.startsWith('del-')){if(!confirm(act==='del-projects'?'پروژه با همه‌ی کارهایش حذف شود؟':act==='del-habits'?'عادت با همه‌ی سابقه‌اش حذف شود؟':act==='del-notes'?'یادداشت حذف شود؟':act==='del-tasks'?'حذف شود؟ (کار تکرارشونده برای همه‌ی روزها حذف می‌شود)':'حذف شود؟'))return;const k=act.slice(4);if(k==='projects'){const p=db.projects.find(x=>x.id===id);if(p?.cover)api.delFile(p.cover);db.tasks.filter(x=>x.projectId===id).forEach(t=>t.files.forEach(f=>api.delFile(f.id)));db.tasks=db.tasks.filter(x=>x.projectId!==id);cp=null}if(k==='tasks')(db.tasks.find(x=>x.id===id)?.files||[]).forEach(f=>{api.delFile(f.id);urls.delete(f.id)});db[k]=db[k].filter(x=>x.id!==id)}
 else if(act==='theme')db.settings.theme=id;
 else if(act==='accent')db.settings.accent=id;
 else if(act==='prev')day=iso(at(day,-1));
 else if(act==='next')day=iso(at(day,1));
 else if(act==='today')day=today();
 else if(act==='move'){db.tasks.forEach(t=>{if(!t.repeat&&!t.projectId&&t.date<today()&&!t.done.length)t.date=today()});day=today()}
 else if(act==='export'){if(await api.export(db))alert('پشتیبان ذخیره شد.');return}
 else if(act==='import'){const n=await api.import();if(n===false)return alert('این فایل پشتیبان معتبر نیست.');if(!n||!confirm('اطلاعات فعلی جایگزین شود؟'))return;await api.restoreFiles(n.__files||{});delete n.__files;urls.clear();db=fix(n);db.settings.onboarded=true}
 save();render();
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,k=f.dataset.f,v=Object.fromEntries(new FormData(f)),id=crypto.randomUUID();
 if(k==='tasks')addTask(v,day);
 if(k==='quick')addTask(v,today());
 if(k==='sub')db.tasks.find(x=>x.id===f.dataset.id).subs.push({id,title:v.sub,done:[]});
 if(k==='log')db.tasks.find(x=>x.id===f.dataset.id).logs.push({id,at:new Date().toISOString(),text:v.log});
 if(k==='project'){db.projects.push({id,title:v.title,cover:'',cats:[]});cp=id;pv='board';pc='';cm=0}
 if(k==='cat')db.projects.find(x=>x.id===cp).cats.push({id,name:v.name});
 if(k==='ptask')addTask({title:v.title,priority:v.priority,cat:v.cat,projectId:cp},v.date);
 if(k==='habit')db.habits.push({id,title:v.title,days:[]});
 if(k==='pet')db.pet.name=v.name;
 if(k==='note'){if(!(v.title.trim()||v.body.trim()))return alert('عنوان یا متن را بنویسید.');const t=new Date().toISOString();db.notes.push({id,title:v.title,body:v.body,color:'',pin:false,created:t,updated:t})}
 if(k==='welcome'){db.settings.period=!!v.period;db.settings.onboarded=true}
 if(k==='pcycle'){if(v.end&&v.end<v.start)return alert('پایان نمی‌تواند قبل از شروع باشد.');db.period.cycles.push({id,start:v.start,end:v.end})}
 if(k==='pday'){const sym=new FormData(f).getAll('sym'),x={pain:v.pain,mood:v.mood,flow:v.flow,sym,note:v.note.trim()};pd=v.date;
  if(x.pain==='0'&&!x.mood&&!x.flow&&!sym.length&&!x.note)delete db.period.days[v.date];else db.period.days[v.date]=x;toast('ثبت شد')}
 if(k==='reminders'){const when=v.date+'T'+v.time;if(new Date(when)<=new Date())return alert('زمان یادآور باید در آینده باشد.');db.reminders.push({id,title:v.title,when,fired:false})}
 if(k==='money'){const amount=Number(latin(v.amount));if(!(amount>0))return alert('مبلغ را به صورت عدد وارد کنید.');{const[kind,cat]=v.cat.split(':');db.money.push({id,title:v.title.trim()||cat,kind,cat,date:v.date,amount})}}
 save();render();
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='pq')document.querySelectorAll('#chips button').forEach(b=>b.hidden=!norm(b.textContent).includes(norm(t.value.trim())));
 else if(t.dataset.flt){flt[t.dataset.flt]=t.type==='checkbox'?t.checked:t.value;$('#list').innerHTML=taskRows(day,true);hydrate()}});
setInterval(()=>{
 let hit=false;
 db.reminders.forEach(r=>{if(!r.fired&&new Date(r.when)<=new Date()){r.fired=hit=true;api.alert(locked?'یک یادآور دارید':r.title)}});
 const newDay=shown!==today();if(newDay)shown=day=today();
 if(hit)save();
 if((hit||newDay)&&!$('main :is(input,textarea):focus')&&(page==='امروز'||newDay))render();
},5000);
api.load().then(d=>{if(d)db=fix(d);if(lockCfg())showLock();else render()});
function fix(d){d.period=d.period||{cycles:[],days:{}};d.notes=d.notes||[];d.projects=d.projects||[];d.habits=d.habits||[];d.sessions=d.sessions||[];d.pet=d.pet||{name:'پیک'};d.settings={theme:'auto',accent:'#2563eb',...(d.settings||{})};d.tasks.forEach(t=>{t.priority=t.priority||(t.high?'important':'normal');t.subs=t.subs||[];t.files=t.files||[];t.logs=t.logs||[];t.cover=t.cover||'';t.projectId=t.projectId||'';t.cat=t.cat||'';t.status=t.status||(t.done.length?'done':'todo');t.fin=t.fin||{}});return d}
function applyTheme(){const s=db.settings,r=document.documentElement;r.dataset.theme=s.theme;r.style.setProperty('--accent',s.accent);r.style.setProperty('--a2',mix(s.accent,'#a855f7',.55));document.querySelector('meta[name=theme-color]')?.setAttribute('content',s.accent)}
function mix(h,t,p){const c=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),u=c(h),v=c(t);return '#'+u.map((n,i)=>Math.round(n*p+v[i]*(1-p)).toString(16).padStart(2,'0')).join('')}

const opened=new Set(),urls=new Map();
const KB=n=>num(Math.max(1,Math.round(n/1024)))+' کیلوبایت';
function details(t,dd){return `<details data-t="${t.id}" ${opened.has(t.id)?'open':''}><summary>جزئیات: ${num(t.files.length)} پیوست، ${num(t.logs.length)} گزارش</summary>
<p>⏱ تمرکز: ${num(db.sessions.filter(s=>s.task===t.id).reduce((n,s)=>n+s.min,0))} دقیقه${t.fin?.[dd]?' · زمان انجام: '+new Date(t.fin[dd]).toLocaleString('fa-IR-u-ca-persian',{dateStyle:'medium',timeStyle:'short'}):''}</p>
<p><label class="btn">+ افزودن پیوست یا عکس<input type="file" multiple hidden data-att="${t.id}"></label></p>
<div class="files">${t.files.map(f=>f.type.startsWith('image/')?`<figure><img data-img="${f.id}" alt="${esc(f.name)}">${btn('cover',t.id+'|'+f.id,t.cover===f.id?'برداشتن کاور':'کاور')}${btn('delfile',t.id+'|'+f.id,'حذف')}</figure>`:`<div class="row"><span>${esc(f.name)}<br><small>${KB(f.size)}</small></span>${btn('dl',f.id,'دانلود')}${btn('delfile',t.id+'|'+f.id,'حذف')}</div>`).join('')}</div>
<form data-f="log" data-id="${t.id}"><input name="log" placeholder="گزارش این کار…" required><button>ثبت گزارش</button></form>
${t.logs.map(l=>`<div class="row"><span>${esc(l.text)}<br><small>${new Date(l.at).toLocaleString('fa-IR-u-ca-persian',{dateStyle:'medium',timeStyle:'short'})}</small></span>${btn('dellog',t.id+'|'+l.id,'✕')}</div>`).join('')}</details>`}
async function hydrate(){for(const el of document.querySelectorAll('img[data-img]')){const id=el.dataset.img;let u=urls.get(id);
 if(!u){try{const b=await api.getFile(id);if(!b)continue;u=URL.createObjectURL(b);urls.set(id,u)}catch{continue}}el.src=u}}
document.addEventListener('toggle',e=>{const t=e.target.dataset?.t;if(t)e.target.open?opened.add(t):opened.delete(t)},true);
document.addEventListener('change',async e=>{const i=e.target,t=i.dataset.att&&db.tasks.find(x=>x.id===i.dataset.att);if(!t)return;
 for(const f of i.files){try{t.files.push(await api.addFile(f))}catch{alert('فایل «'+f.name+'» اضافه نشد. حداکثر حجم ۱۵ مگابایت است یا حافظه‌ی دستگاه کافی نیست.')}}
 opened.add(t.id);await save();render()});

const jf=new Intl.DateTimeFormat('en-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'});
const jd=d=>{const o={};jf.formatToParts(d).forEach(x=>o[x.type]=x.value);return +o.day};
function monthStart(off){let s=at(today(),-(jd(at(today()))-1));
 for(let i=0;i<Math.abs(off);i++){const x=off>0?at(iso(s),32):at(iso(s),-1);s=at(iso(x),-(jd(x)-1))}return iso(s)}
const wide=(t,b)=>card(t,b).replace('class="card"','class="card wide"');
const COLS=[['todo','انجام‌نشده'],['doing','در حال انجام'],['done','انجام‌شده']];
function projectsView(){
 const p=db.projects.find(x=>x.id===cp);
 if(!p)return card('پروژه‌ی جدید',`<form data-f="project"><input name="title" placeholder="نام پروژه" required><button class="main">ساخت پروژه</button></form>`)+
  db.projects.map(p=>{const t=db.tasks.filter(x=>x.projectId===p.id),n=t.filter(x=>x.status==='done').length;
   return `<section class="card">${p.cover?`<img class="cover" data-img="${p.cover}" alt="">`:''}<h2>${esc(p.title)}</h2><div class="bar"><i style="width:${t.length?Math.round(100*n/t.length):0}%"></i></div><small>${num(n)} از ${num(t.length)} کار انجام شده</small><p>${btn('openp',p.id,'باز کردن')}</p></section>`}).join('');
 const all=db.tasks.filter(t=>t.projectId===p.id),l=all.filter(t=>!pc||t.cat===pc),cn=id=>p.cats.find(c=>c.id===id)?.name||'بدون دسته';
 const tag=t=>`<em class="pr ${t.priority}">${PR[t.priority]}</em>`;
 let body;
 if(pv==='board')body=`<div class="board">${COLS.map(([s,n],i)=>{const r=l.filter(t=>t.status===s);return `<div class="col"><h3>${n} (${num(r.length)})</h3>${r.map(t=>`<div class="bc"><b>${esc(t.title)}</b> ${tag(t)}<br><small>${esc(cn(t.cat))} · ${fa(t.date,{dateStyle:'medium'})}</small><div>${i>0?btn('mv',t.id+'|'+COLS[i-1][0],'→ '+COLS[i-1][1]):''}${i<2?btn('mv',t.id+'|'+COLS[i+1][0],'← '+COLS[i+1][1]):''}${btn('del-tasks',t.id,'حذف')}</div></div>`).join('')||'<small>خالی</small>'}</div>`}).join('')}</div>`;
 else if(pv==='list')body=[{id:'',name:'بدون دسته'},...p.cats].map(c=>{const r=l.filter(t=>t.cat===c.id).sort((x,y)=>x.date.localeCompare(y.date));
  return r.length?`<h3>${esc(c.name)}</h3>`+r.map(t=>{const ok=t.status==='done';return `<div class="row ${ok?'done':''}">${btn('pdone',t.id,ok?'✓':'○')}<span>${esc(t.title)} ${tag(t)}<br><small>${fa(t.date,{dateStyle:'medium'})}</small></span>${btn('del-tasks',t.id,'حذف')}</div>`}).join(''):''}).join('')||'<p>کاری ثبت نشده است.</p>';
 else{const first=monthStart(cm);let n=1;while(jd(at(first,n))!==1)n++;
  const days=Array.from({length:n},(_,k)=>iso(at(first,k)));
  body=`<p>${btn('cm','-1','ماه قبل')} <b>${fa(first,{year:'numeric',month:'long'})}</b> ${btn('cm','1','ماه بعد')} ${btn('cm','0','این ماه')}</p><div class="cal">${'ش ی د س چ پ ج'.split(' ').map(x=>`<b class="wd">${x}</b>`).join('')}${'<i></i>'.repeat((at(first).getDay()+1)%7)}${days.map(d=>{const ts=l.filter(t=>t.date===d);return `<div class="cd ${d===today()?'tod':''}"><span>${num(jd(at(d)))}</span>${ts.slice(0,3).map(t=>`<small class="ct ${t.status}">${esc(t.title)}</small>`).join('')}${ts.length>3?`<small>+${num(ts.length-3)}</small>`:''}</div>`}).join('')}</div>`}
 return `<p>${btn('backp','','→ همه‌ی پروژه‌ها')}</p>`+
 card(esc(p.title),`${p.cover?`<img class="cover" data-img="${p.cover}" alt="">`:''}<label class="btn">${p.cover?'تغییر کاور':'افزودن کاور'}<input type="file" accept="image/*" hidden data-cover="${p.id}"></label> ${p.cover?btn('rmcover',p.id,'برداشتن کاور'):''} ${btn('del-projects',p.id,'حذف پروژه')}`)+
 `<p>${[['board','برد ستونی'],['list','فهرست'],['cal','تقویم']].map(([k,t])=>btn('pv',k,t).replace('<button','<button class="'+(pv===k?'main':'')+'"')).join(' ')}</p>`+wide(pc?esc(cn(pc)):'همه‌ی کارها',body)+
 card('کار تازه برای پروژه',`<form data-f="ptask"><input name="title" placeholder="عنوان کار" required><select name="cat" aria-label="دسته"><option value="">بدون دسته</option>${p.cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><select name="priority" aria-label="اولویت">${opts(PRO)}</select>${dates(today(),-30)}<button class="main">افزودن</button></form>`)+
 card('دسته‌بندی‌ها',`<p>${btn('pcat','','همه').replace('<button','<button class="'+(pc?'':'main')+'"')} ${p.cats.map(c=>btn('pcat',c.id,esc(c.name)).replace('<button','<button class="'+(pc===c.id?'main':'')+'"')+btn('delcat',c.id,'✕')).join(' ')}</p><form data-f="cat"><input name="name" placeholder="دسته‌ی جدید (مثلاً طراحی)" required><button>افزودن دسته</button></form>`);
}
document.addEventListener('change',async e=>{const i=e.target,p=i.dataset.cover&&db.projects.find(x=>x.id===i.dataset.cover);if(!p||!i.files[0])return;
 try{const f=await api.addFile(i.files[0]);if(p.cover){api.delFile(p.cover);urls.delete(p.cover)}p.cover=f.id}catch{alert('عکس اضافه نشد. حداکثر حجم ۱۵ مگابایت است.')}
 await save();render()});

const STAGES=[[0,'تخم'],[3,'نوزاد'],[10,'جوان'],[25,'بالغ'],[50,'افسانه‌ای']];
const stage=n=>STAGES.reduce((s,[t],i)=>n>=t?i:s,0);
let pomo={mode:'focus',run:false,end:0,left:0,task:''};
const dur=()=>(pomo.mode==='focus'?db.settings.focus||25:db.settings.brk||5)*60;
const rem=()=>pomo.run?Math.max(0,Math.round((pomo.end-Date.now())/1000)):(pomo.left||dur());
const fmt=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':').replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]);
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');document.body.append(e)}e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,8000)}
function beep(){try{const c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);g.gain.value=.15;o.frequency.value=880;o.start();o.stop(c.currentTime+.4)}catch{}navigator.vibrate?.([300,100,300])}
function finish(){
 if(pomo.mode==='focus'){db.sessions.push({id:crypto.randomUUID(),task:pomo.task,at:new Date(pomo.end).toISOString(),min:db.settings.focus||25});save();toast('پومودورو کامل شد! '+db.pet.name+' بزرگ‌تر شد 🎉');pomo.mode='break'}
 else{toast('استراحت تمام شد. آماده‌ی دور بعدی؟');pomo.mode='focus'}
 pomo.run=false;pomo.left=0;beep();if(page==='تمرکز')render()}
setInterval(()=>{if(pomo.run&&rem()<=0)finish();const c=$('#clock');if(c)c.textContent=fmt(rem());document.title=pomo.run?fmt(rem())+' · روتین تو':'روتین تو'},1000);
document.addEventListener('change',e=>{const t=e.target;
 if(t.id==='ptsel')pomo.task=t.value;
 if(t.dataset.opt){db.settings[t.dataset.opt]=+t.value;if(!pomo.run)pomo.left=0;save();render()}});
function petSvg(st,size){
 const body=st===0?`<ellipse cx="60" cy="68" rx="34" ry="42" fill="#fff3d6" stroke="#e2c791" stroke-width="3"/><circle cx="48" cy="58" r="6" fill="#f3d9a4"/><circle cx="72" cy="80" r="7" fill="#f3d9a4"/><circle cx="64" cy="50" r="4" fill="#f3d9a4"/>`:(()=>{
  const rx=30+st*3,ry=26+st*3,cy=108-ry,top=cy-ry;
  return `${st>=3?`<ellipse cx="${60-rx-2}" cy="${cy+4}" rx="8" ry="12" style="fill:var(--a2)"/><ellipse cx="${60+rx+2}" cy="${cy+4}" rx="8" ry="12" style="fill:var(--a2)"/>`:''}<circle cx="40" cy="${top+8}" r="9" style="fill:var(--accent)"/><circle cx="80" cy="${top+8}" r="9" style="fill:var(--accent)"/><ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" style="fill:var(--accent)"/><ellipse cx="60" cy="${cy+ry*.35}" rx="${rx*.6}" ry="${ry*.5}" fill="#fff" opacity=".25"/><circle cx="49" cy="${cy-4}" r="4.5" fill="#17203a" class="blink"/><circle cx="71" cy="${cy-4}" r="4.5" fill="#17203a" class="blink"/><circle cx="40" cy="${cy+6}" r="5" fill="#ff9db5" opacity=".75"/><circle cx="80" cy="${cy+6}" r="5" fill="#ff9db5" opacity=".75"/><path d="M54 ${cy+6} q6 7 12 0" stroke="#17203a" fill="none" stroke-width="2.5" stroke-linecap="round"/>${st>=2?`<path d="M60 ${top} q-2 -14 12 -16 q2 14 -12 16" fill="#22c55e"/>`:''}${st>=4?`<polygon points="46,${top} 50,${top-14} 56,${top-4} 60,${top-18} 64,${top-4} 70,${top-14} 74,${top}" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>`:''}`})();
 return `<svg class="pet ${pomo.run?'run':''}" viewBox="0 0 120 120" width="${size}" role="img" aria-label="${esc(db.pet.name)}"><ellipse cx="60" cy="112" rx="30" ry="4" fill="#000" opacity=".15"/>${body}</svg>`}
function focusView(){
 const n=db.sessions.length,st=stage(n),nx=STAGES[st+1],td=today(),mn=ss=>ss.reduce((s,x)=>s+x.min,0),own=x=>iso(new Date(x.at));
 const wk=new Set(Array.from({length:7},(_,i)=>iso(at(td,-i)))),per={};
 db.sessions.forEach(s=>{if(s.task)per[s.task]=(per[s.task]||0)+s.min});
 const rows=Object.entries(per).map(([id,m])=>[db.tasks.find(t=>t.id===id),m]).filter(x=>x[0]).sort((x,y)=>y[1]-x[1]).slice(0,8);
 const todo=tasks(td).filter(t=>!t.done.includes(td));
 return card('تایمر پومودورو',`<div id="clock" role="timer">${fmt(rem())}</div><p style="text-align:center">${pomo.mode==='focus'?'زمان تمرکز':'زمان استراحت'}</p><p><select id="ptsel" aria-label="کار مرتبط"><option value="">بدون کار مشخص</option>${todo.map(t=>`<option value="${t.id}" ${pomo.task===t.id?'selected':''}>${esc(t.title)}</option>`).join('')}</select></p><p>${btn('ptoggle','',pomo.run?'مکث':'شروع').replace('<button','<button class="main"')} ${btn('prst','','از نو')} ${btn('pskip','',pomo.mode==='focus'?'رفتن به استراحت':'رفتن به تمرکز')}</p><p>مدت تمرکز <select data-opt="focus" aria-label="مدت تمرکز">${opts([15,25,35,50].map(x=>[x,num(x)+' دقیقه']),db.settings.focus||25)}</select> استراحت <select data-opt="brk" aria-label="مدت استراحت">${opts([5,10,15].map(x=>[x,num(x)+' دقیقه']),db.settings.brk||5)}</select></p><small>تایمر فقط وقتی برنامه باز است و صفحه خاموش نشده، مطمئن کار می‌کند.</small>`)+
 card('حیوان من',`<div class="petbox">${petSvg(st,150+Math.min(n,60)*2)}<h2>${esc(db.pet.name)} · ${STAGES[st][1]}</h2><p>${num(n)} پومودورو${nx?` · تا «${nx[1]}» ${num(nx[0]-n)} پومودورو مانده`:' · به بالاترین مرحله رسیده است'}</p><div class="bar"><i style="width:${nx?Math.round(100*(n-STAGES[st][0])/(nx[0]-STAGES[st][0])):100}%"></i></div><form data-f="pet"><input name="name" value="${esc(db.pet.name)}" required aria-label="نام حیوان"><button>تغییر نام</button></form></div>`)+
 card('گزارش زمان',`<p>امروز <b>${num(mn(db.sessions.filter(s=>own(s)===td)))}</b> دقیقه · ۷ روز اخیر <b>${num(mn(db.sessions.filter(s=>wk.has(own(s)))))}</b> دقیقه · کل <b>${num(mn(db.sessions))}</b> دقیقه</p>${rows.map(([t,m])=>`<div class="row"><span>${esc(t.title)}</span><b>${num(m)} دقیقه</b></div>`).join('')||'<small>هنوز برای هیچ کاری تمرکز ثبت نشده است.</small>'}`)}
function habitsView(){
 const td=today(),l7=Array.from({length:7},(_,i)=>iso(at(td,-i)));
 return card('عادت جدید',`<form data-f="habit"><input name="title" placeholder="مثلاً نوشیدن آب" required><button class="main">افزودن عادت</button></form>`)+db.habits.map(h=>{
  const s=new Set(h.days);let d=s.has(td)?td:iso(at(td,-1)),cur=0;while(s.has(d)){cur++;d=iso(at(d,-1))}
  let best=0,run=0,prev=null;[...s].sort().forEach(x=>{run=prev&&iso(at(prev,1))===x?run+1:1;best=Math.max(best,run);prev=x});
  return card(esc(h.title),`<p>🔥 ${num(cur)} روز پشت‌سرهم · بهترین: ${num(best)} روز</p><p class="dots">${l7.map(x=>`<button class="dot ${s.has(x)?'on':''}" data-act="hab" data-id="${h.id}" data-d="${x}" aria-label="${fa(x,{dateStyle:'medium'})}">${num(jd(at(x)))}</button>`).join('')}</p><small>امروز سمت راست است. روی هر روز بزنید تا ثبت یا برداشته شود.</small><p>${btn('del-habits',h.id,'حذف عادت')}</p>`)}).join('')}

const CO=['خوراک','حمل‌ونقل','قبوض','خرید','سلامت','آموزش','تفریح','سایر'],CI=['حقوق','فروش','هدیه','سایر'];
const CC={'خوراک':'#ea580c','حمل‌ونقل':'#2563eb','قبوض':'#7c3aed','خرید':'#db2777','سلامت':'#059669','آموزش':'#0891b2','تفریح':'#ca8a04','سایر':'#64748b'};
function financeView(){
 const f=monthStart(fm),e=monthStart(fm+1),inM=(x,y)=>db.money.filter(m=>m.date>=x&&m.date<y),ms=inM(f,e),inc=sum(ms,'in'),out=sum(ms,'out');
 let n=1;while(jd(at(f,n))!==1)n++;
 const daily=Array.from({length:n},(_,i)=>sum(ms.filter(m=>m.date===iso(at(f,i))),'out')),mx=Math.max(1,...daily);
 const by={};ms.filter(m=>m.kind==='out').forEach(m=>{const c=m.cat||'سایر';by[c]=(by[c]||0)+m.amount});
 const six=[-5,-4,-3,-2,-1,0].map(k=>{const x=inM(monthStart(fm+k),monthStart(fm+k+1));return{l:fa(monthStart(fm+k),{month:'long'}),i:sum(x,'in'),o:sum(x,'out')}}),m6=Math.max(1,...six.flatMap(x=>[x.i,x.o]));
 return `<p>${btn('fm','-1','ماه قبل')} <b>${fa(f,{year:'numeric',month:'long'})}</b> ${btn('fm','1','ماه بعد')} ${btn('fm','0','این ماه')}</p><div class="grid">${stat('درآمد (تومان)',num(inc))}${stat('خرج',num(out))}${stat('تراز',num(inc-out))}${stat('میانگین خرج روزانه',num(Math.round(out/n)))}</div>`+
 card('ثبت تراکنش',`<form data-f="money"><select name="cat" aria-label="دسته"><optgroup label="خرج">${CO.map(c=>`<option value="out:${c}">${c}</option>`).join('')}</optgroup><optgroup label="درآمد">${CI.map(c=>`<option value="in:${c}">${c}</option>`).join('')}</optgroup></select><input name="amount" inputmode="numeric" placeholder="مبلغ (تومان)" required><input name="title" placeholder="بابت (اختیاری)">${dates(today())}<button class="main">ثبت</button></form>`)+
 card('خرج بر اساس دسته',Object.entries(by).sort((x,y)=>y[1]-x[1]).map(([c,v])=>`<div class="row"><span>${esc(c)}</span><b>${num(v)}</b><small>${num(Math.round(100*v/out))}٪</small></div><div class="bar"><i style="width:${100*v/out}%;background:${CC[c]||'#64748b'}"></i></div>`).join(''))+
 wide('خرج روزانه',`<svg class="chart" viewBox="0 0 ${n*10} 100" role="img" aria-label="نمودار خرج روزانه این ماه"><g transform="translate(${n*10},0) scale(-1,1)"><line x1="0" y1="95" x2="${n*10}" y2="95" stroke="var(--line)"/>${daily.map((v,i)=>`<rect x="${i*10+1}" y="${95-v/mx*90}" width="8" height="${v/mx*90}" rx="2" style="fill:var(--accent)"><title>${num(i+1)}: ${num(v)}</title></rect>`).join('')}</g></svg><div class="axis"><span>${num(1)}</span><span>${num(n)}</span></div>`)+
 wide('درآمد و خرج ۶ ماه اخیر',`<svg class="chart" viewBox="0 0 300 100" role="img" aria-label="مقایسه‌ی درآمد و خرج شش ماه"><g transform="translate(300,0) scale(-1,1)"><line x1="0" y1="95" x2="300" y2="95" stroke="var(--line)"/>${six.map((s,g)=>`<rect x="${g*50+7}" y="${95-s.i/m6*90}" width="17" height="${s.i/m6*90}" rx="3" fill="#059669"><title>${s.l} درآمد: ${num(s.i)}</title></rect><rect x="${g*50+26}" y="${95-s.o/m6*90}" width="17" height="${s.o/m6*90}" rx="3" fill="#dc2626"><title>${s.l} خرج: ${num(s.o)}</title></rect>`).join('')}</g></svg><div class="m6">${six.map(s=>`<span>${s.l}</span>`).join('')}</div><p class="lg"><i style="background:#059669"></i>درآمد <i style="background:#dc2626"></i>خرج</p>`)+
 card('تراکنش‌های این ماه',[...ms].sort((x,y)=>y.date.localeCompare(x.date)).map(m=>`<div class="row"><span>${esc(m.title)}<br><small>${esc(m.cat||'سایر')} · ${fa(m.date,{dateStyle:'medium'})}</small></span><b class="${m.kind==='in'?'inc':'exp'}">${m.kind==='in'?'+':'−'}${num(m.amount)}</b>${btn('del-money',m.id,'حذف')}</div>`).join(''))}
const NC=['','#fff3bf','#d3f9d8','#d0ebff','#ffd8e8','#e5dbff'];
function notesView(){
 const l=[...db.notes].sort((x,y)=>(y.pin-x.pin)||y.updated.localeCompare(x.updated));
 return card('یادداشت جدید',`<form data-f="note"><input name="title" placeholder="عنوان" aria-label="عنوان"><textarea name="body" rows="3" placeholder="متن یادداشت…" aria-label="متن"></textarea><button class="main">ذخیره</button></form>`)+
 `<p><input id="nq" type="search" placeholder="جستجو در یادداشت‌ها…" aria-label="جستجو"></p>`+
 l.map(n=>`<section class="card note" data-text="${esc(norm(n.title+' '+n.body))}" ${n.color?`style="background:${n.color};color:#17203a"`:''}><input data-note="title" data-id="${n.id}" value="${esc(n.title)}" placeholder="عنوان" aria-label="عنوان"><textarea data-note="body" data-id="${n.id}" rows="5" aria-label="متن">${esc(n.body)}</textarea><small>${new Date(n.updated).toLocaleDateString('fa-IR-u-ca-persian',{dateStyle:'medium'})}</small><div class="nb">${btn('pin',n.id,n.pin?'برداشتن سنجاق':'📌 سنجاق')}${NC.map(c=>`<button class="sw" data-act="ncolor" data-id="${n.id}|${c}" aria-label="رنگ یادداشت" style="background:${c||'#fff'}"></button>`).join('')}${btn('del-notes',n.id,'حذف')}</div></section>`).join('')}
document.addEventListener('change',e=>{const t=e.target,n=t.dataset.note&&db.notes.find(x=>x.id===t.dataset.id);if(!n)return;n[t.dataset.note]=t.value;n.updated=new Date().toISOString();save()});
document.addEventListener('input',e=>{if(e.target.id==='nq'){const q=norm(e.target.value.trim());document.querySelectorAll('.note').forEach(c=>c.hidden=!c.dataset.text.includes(q))}});

const LK='routine-to-lock';
const lockCfg=()=>{try{return JSON.parse(localStorage.getItem(LK))}catch{return null}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function hashPin(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
 return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},k,256))}
async function setPin(pin,auto){const salt=b64(crypto.getRandomValues(new Uint8Array(16)));localStorage.setItem(LK,JSON.stringify({salt,hash:await hashPin(pin,salt),auto}))}
const checkPin=async p=>{const c=lockCfg();return !!c&&await hashPin(p,c.salt)===c.hash};
let fails=0,until=0,hiddenAt=0;
function showLock(){locked=true;applyTheme();$('nav').innerHTML='';$('main').innerHTML='';let o=$('#lock');if(!o){o=document.createElement('div');o.id='lock';document.body.append(o)}
 o.innerHTML=`<form id="lockf"><h1>روتین تو</h1><p>رمز را وارد کنید</p><input name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="رمز"><p id="lerr" role="alert"></p><button class="main">باز کردن</button><p><button type="button" data-act="forgot">رمز را فراموش کرده‌ام</button></p></form>`;o.hidden=false;o.querySelector('input').focus()}
document.addEventListener('submit',async e=>{const f=e.target,k=f.dataset.f,v=Object.fromEntries(new FormData(f)),g=x=>latin(v[x]||'');
 if(f.id==='lockf'){const err=$('#lerr');if(Date.now()<until)return err.textContent='کمی صبر کنید و دوباره تلاش کنید.';
  if(await checkPin(g('pin'))){fails=0;locked=false;$('#lock').hidden=true;render()}
  else{fails++;f.pin.value='';err.textContent='رمز درست نیست.';if(fails>=5){until=Date.now()+Math.min(300,30*(fails-4))*1000;err.textContent='چند بار اشتباه بود؛ کمی صبر کنید.'}}return}
 if(!['pinset','pinchg','pinoff'].includes(k))return;
 const ok=x=>/^\d{4,8}$/.test(g(x))?g('pin')===g('pin2')||(alert('دو رمز یکسان نیست.'),false):(alert('رمز باید ۴ تا ۸ رقم باشد.'),false);
 try{if(k==='pinset'){if(!ok('pin'))return;await setPin(g('pin'),60);alert('قفل فعال شد. رمز را جایی امن یادداشت کنید؛ بازیابی ندارد.')}
  else{if(!await checkPin(g('cur')))return alert('رمز فعلی درست نیست.');
   if(k==='pinoff')localStorage.removeItem(LK);else{if(!ok('pin'))return;await setPin(g('pin'),lockCfg().auto)}}
  render()}catch{alert('عملیات انجام نشد.')}});
document.addEventListener('visibilitychange',()=>{const c=lockCfg();if(!c)return;if(document.hidden)hiddenAt=Date.now();else if(!locked&&Date.now()-hiddenAt>=(c.auto??60)*1000)showLock()});
document.addEventListener('change',e=>{const t=e.target;
 if(t.dataset.lockauto!==undefined){const c=lockCfg();c.auto=+t.value;localStorage.setItem(LK,JSON.stringify(c))}
 if(t.dataset.pd){pd=t.value;render()}});
const pinIn=(n,l)=>`<input name="${n}" type="password" inputmode="numeric" maxlength="8" placeholder="${l}" aria-label="${l}" required autocomplete="off">`;
function settingsExtra(){const c=lockCfg();
 return card('عادت ماهیانه',`<p>${db.settings.period?'فعال است و تب آن بالای صفحه دیده می‌شود.':'غیرفعال است.'}</p><p>${btn('period','',db.settings.period?'غیرفعال کردن':'فعال کردن')}</p>`)+
 card('قفل برنامه',c?`<p>قفل فعال است.</p><p>قفل خودکار بعد از <select data-lockauto aria-label="قفل خودکار">${opts([[0,'بیرون رفتن'],[60,'۱ دقیقه'],[300,'۵ دقیقه']],c.auto??60)}</select></p><form data-f="pinchg">${pinIn('cur','رمز فعلی')}${pinIn('pin','رمز جدید')}${pinIn('pin2','تکرار رمز جدید')}<button>تغییر رمز</button></form><form data-f="pinoff">${pinIn('cur','رمز فعلی')}<button>برداشتن قفل</button></form>`
  :`<p>رمز ۴ تا ۸ رقمی بگذارید. اگر فراموش کنید، فقط با پاک کردن همه‌ی اطلاعات برنامه می‌توانید دوباره وارد شوید؛ پس پشتیبان بگیرید.</p><form data-f="pinset">${pinIn('pin','رمز')}${pinIn('pin2','تکرار رمز')}<button class="main">فعال کردن قفل</button></form>`)}
function welcome(){return '<div class="masonry">'+card('به روتین تو خوش آمدید',`<p>برنامه‌ی رایگان و آفلاین برای کارها، پروژه‌ها، تمرکز، عادت‌ها، مالی و یادداشت. اطلاعات فقط روی همین دستگاه می‌ماند.</p><form data-f="welcome"><label><input type="checkbox" name="period"> ردیاب عادت ماهیانه را فعال کن (اختیاری؛ بعداً از تنظیمات قابل تغییر است)</label><button class="main">شروع</button></form><small>پیشنهاد: در تنظیمات قفل رمزدار بگذارید و گاهی پشتیبان بگیرید.</small>`)+'</div>'}
const MOODS=[['','—'],['😊','خوب'],['😐','معمولی'],['😢','غمگین'],['😠','عصبی'],['😴','خسته']],FLOW=[['','—'],['1','کم'],['2','متوسط'],['3','زیاد']],PAIN=[['0','بدون درد'],['1','کم'],['2','متوسط'],['3','شدید']];
const SYMS=['کرامپ شکمی','سردرد','نفخ','کمردرد','خستگی','حساسیت سینه','تهوع','جوش صورت','بی‌خوابی'];
const dd=(x,y)=>Math.round((at(y)-at(x))/864e5);
function periodView(){
 const cs=[...db.period.cycles].sort((x,y)=>x.start.localeCompare(y.start)),td=today(),av=l=>l.length?Math.round(l.reduce((s,x)=>s+x,0)/l.length):0;
 const diffs=cs.slice(1).map((c,i)=>dd(cs[i].start,c.start)).filter(x=>x>=15&&x<=60).slice(-6),lens=cs.filter(c=>c.end).map(c=>dd(c.start,c.end)+1).filter(x=>x>=1&&x<=14).slice(-6);
 const cyc=av(diffs)||28,len=av(lens)||5,last=cs[cs.length-1],days=new Set(),pred=new Set(),next=last&&iso(at(last.start,cyc));
 cs.forEach(c=>{const e=c.end||(td<iso(at(c.start,9))?td:iso(at(c.start,9)));for(let x=c.start;x<=e;x=iso(at(x,1)))days.add(x)});
 if(next)for(let i=0;i<len;i++)pred.add(iso(at(next,i)));
 const first=monthStart(pm);let n=1;while(jd(at(first,n))!==1)n++;
 const cur=db.period.days[pd]||{},pt=p=>PAIN.find(x=>x[0]===p)?.[1]||'';
 const dt=last?dd(td,next):0;
 return card('پیش‌بینی',last?`<p>نوبت بعدی (تقریبی): <b>${fa(next,{dateStyle:'full'})}</b><br>${dt>=0?num(dt)+' روز دیگر':num(-dt)+' روز از پیش‌بینی گذشته'}</p><small>میانگین چرخه ${num(cyc)} روز و طول دوره ${num(len)} روز${diffs.length?'':' (پیش‌فرض؛ با ثبت چند دوره دقیق‌تر می‌شود)'}.</small>`:'<p>هنوز دوره‌ای ثبت نشده است.</p>')+
 card('ثبت دوره',`<p>${btn('pstart','','شروع دوره‌ی امروز')} ${btn('pend','','پایان دوره‌ی امروز')}</p><form data-f="pcycle"><label>شروع ${dates(td,-200).replace('name="date"','name="start"')}</label><label>پایان ${dates('',-200).replace(/<select name="date"[^>]*>/,m=>m.replace('name="date"','name="end"')+'<option value="">هنوز ادامه دارد</option>')}</label><button>ثبت دوره</button></form>`)+
 card('ثبت هر روز',`<form data-f="pday">${dates(pd,-200).replace('<select','<select data-pd="1"')}<label>درد <select name="pain">${opts(PAIN,cur.pain||'0')}</select></label><label>حال <select name="mood">${MOODS.map(([e,t])=>`<option value="${e}" ${cur.mood===e?'selected':''}>${e} ${t}</option>`).join('')}</select></label><label>جریان <select name="flow">${opts(FLOW,cur.flow||'')}</select></label><fieldset><legend>علایم</legend>${SYMS.map(s=>`<label class="chk"><input type="checkbox" name="sym" value="${s}" ${cur.sym?.includes(s)?'checked':''}> ${s}</label>`).join('')}</fieldset><input name="note" placeholder="یادداشت (اختیاری)" value="${esc(cur.note||'')}"><button class="main">ثبت</button></form>`)+
 wide('تقویم',`<p>${btn('pm','-1','ماه قبل')} <b>${fa(first,{year:'numeric',month:'long'})}</b> ${btn('pm','1','ماه بعد')} ${btn('pm','0','این ماه')}</p><div class="cal">${'ش ی د س چ پ ج'.split(' ').map(x=>`<b class="wd">${x}</b>`).join('')}${'<i></i>'.repeat((at(first).getDay()+1)%7)}${Array.from({length:n},(_,k)=>iso(at(first,k))).map(x=>`<div class="cd ${days.has(x)?'per':''} ${pred.has(x)?'pred':''} ${x===td?'tod':''}"><span>${num(jd(at(x)))}</span>${db.period.days[x]?'<i class="ld"></i>':''}</div>`).join('')}</div><small>صورتی: روزهای ثبت‌شده · خط‌چین: پیش‌بینی · نقطه: روز دارای ثبت علایم</small>`)+
 card('ثبت‌های اخیر',Object.entries(db.period.days).sort((x,y)=>y[0].localeCompare(x[0])).slice(0,7).map(([x,v])=>`<div class="row"><span>${fa(x,{dateStyle:'medium'})}<br><small>درد: ${pt(v.pain)} ${v.mood||''} ${(v.sym||[]).join('، ')}${v.note?' · '+esc(v.note):''}</small></span></div>`).join(''))+
 card('دوره‌ها',[...cs].reverse().map(c=>`<div class="row"><span>${fa(c.start,{dateStyle:'medium'})} تا ${c.end?fa(c.end,{dateStyle:'medium'}):'ادامه دارد'}</span>${btn('delcycle',c.id,'حذف')}</div>`).join(''))+
 card('حریم خصوصی',`<small>این بخش فقط برای ثبت شخصی است و روی همین دستگاه می‌ماند. پیش‌بینی‌ها تقریبی‌اند و جایگزین مشاوره‌ی پزشکی نیستند. این اطلاعات داخل فایل پشتیبان هم قرار می‌گیرد.</small><p>${btn('delperiod','','حذف همه‌ی اطلاعات عادت ماهیانه')}</p>`)}

function layoutMasonry(){
 const m=$('.masonry');if(!m)return;
 const items=m._items||(m._items=[...m.children]),n=Math.max(1,Math.floor((m.clientWidth+20)/320));
 m._n=n;while(m.firstChild)m.removeChild(m.firstChild);
 let group=[];
 const flush=()=>{if(!group.length)return;const g=document.createElement('div');g.className='mgroup';
  const cols=Array.from({length:n},()=>{const c=document.createElement('div');c.className='mcol';g.append(c);return c});m.append(g);
  group.forEach(e=>{c=cols.reduce((x,y)=>y.offsetHeight<x.offsetHeight?y:x);c.append(e)});group=[]};
 let c;
 items.forEach(e=>{if(e.matches('.grid,p,.wide')){flush();m.append(e)}else group.push(e)});flush()}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{const m=$('.masonry');if(m&&Math.max(1,Math.floor((m.clientWidth+20)/320))!==m._n)layoutMasonry()},150)});
