const $=s=>document.querySelector(s);
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const at=(s,n=0)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return d};
const today=()=>iso(new Date());
const fa=(s,o={dateStyle:'full'})=>at(s).toLocaleDateString('fa-IR-u-ca-persian',o);
const num=n=>n.toLocaleString('fa-IR');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const latin=s=>s.replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[,٬\s]/g,'');
let db={tasks:[],reminders:[],money:[]},page='داشبورد',day=today(),shown=today();
const save=()=>api.save(db).catch(()=>alert('ذخیره انجام نشد. از فضای دیسک مطمئن شوید.'));
const occurs=(t,d)=>t.date===d||(d>t.date&&(t.repeat==='daily'||(t.repeat==='weekly'&&at(d).getDay()===at(t.date).getDay())));
const tasks=d=>db.tasks.filter(t=>occurs(t,d)).sort((a,b)=>(b.high-a.high)||(a.time||'99').localeCompare(b.time||'99'));
const btn=(act,id,label)=>`<button data-act="${act}" data-id="${id}">${label}</button>`;
const card=(t,b)=>`<section class="card"><h2>${t}</h2>${b||'<p>هنوز چیزی ثبت نشده است.</p>'}</section>`;
const taskRows=d=>tasks(d).map(t=>{const ok=t.done.includes(d);return `<div class="row ${ok?'done':''}">${btn('done',t.id,ok?'✓':'○')}<span>${t.high?'❗ ':''}${esc(t.title)}${t.repeat?' (تکرارشونده)':''}</span><small>${t.time||''}</small>${btn('del-tasks',t.id,'حذف')}</div>`}).join('');
const remRows=()=>[...db.reminders].sort((a,b)=>a.when.localeCompare(b.when)).map(r=>`<div class="row ${r.fired?'done':''}"><span>${esc(r.title)}</span><small>${fa(r.when.slice(0,10),{dateStyle:'medium'})} ${r.when.slice(11)}</small>${btn('ics',r.id,'افزودن به تقویم')}${btn('del-reminders',r.id,'حذف')}</div>`).join('');
const dates=(sel,from=-60)=>`<select name="date" aria-label="تاریخ">${Array.from({length:430},(_,i)=>iso(at(today(),i+from))).map(d=>`<option value="${d}" ${d===sel?'selected':''}>${fa(d,{weekday:'short',year:'numeric',month:'long',day:'numeric'})}</option>`).join('')}</select>`;
const month=d=>fa(d,{year:'numeric',month:'long'});
const sum=(a,k)=>a.filter(m=>m.kind===k).reduce((s,m)=>s+m.amount,0);
const stat=(a,b)=>`<div class="card stat">${a}<b>${b}</b></div>`;
const views={
'داشبورد':()=>{const t=tasks(today()),m=db.money.filter(x=>month(x.date)===month(today()));
 return `<p>${fa(today())}</p><div class="grid">${stat('کارهای انجام‌شده',num(t.filter(x=>x.done.includes(today())).length)+' از '+num(t.length))}${stat('خرج امروز (تومان)',num(sum(db.money.filter(x=>x.date===today()),'out')))}${stat('خرج این ماه',num(sum(m,'out')))}${stat('درآمد این ماه',num(sum(m,'in')))}</div>${card('کارهای امروز',taskRows(today()))}${card('یادآورها',remRows())}`},
'پلنر':()=>card('افزودن کار',`<form id="tasks"><input name="title" placeholder="عنوان کار" required><input type="time" name="time" aria-label="ساعت"><select name="repeat" aria-label="تکرار"><option value="">بدون تکرار</option><option value="daily">هر روز</option><option value="weekly">هر هفته</option></select><label><input type="checkbox" name="high"> مهم</label><button class="main">افزودن کار</button></form>`)+
 `<p>${btn('prev','','روز قبل')} ${btn('today','','امروز')} ${btn('next','','روز بعد')} ${btn('move','','انتقال کارهای مانده‌ی قبل به امروز')}</p>`+card(fa(day),taskRows(day)),
'یادآورها':()=>card('یادآور جدید',`<form id="reminders"><input name="title" placeholder="چه چیزی یادآوری شود؟" required>${dates(today(),0)}<input type="time" name="time" required aria-label="ساعت"><button class="main">افزودن یادآور</button></form>`)+card('یادآورها',remRows()),
'دخل و خرج':()=>card('ثبت تراکنش',`<form id="money"><select name="kind" aria-label="نوع"><option value="out">خرج</option><option value="in">درآمد</option></select><input name="amount" inputmode="numeric" placeholder="مبلغ (تومان)" required><input name="title" placeholder="بابت" required>${dates(today())}<button class="main">ثبت</button></form>`)+
 card('تراکنش‌ها',[...db.money].sort((a,b)=>b.date.localeCompare(a.date)).map(m=>`<div class="row"><span>${esc(m.title)}</span><small>${fa(m.date,{dateStyle:'medium'})}</small><b>${m.kind==='in'?'درآمد':'خرج'} ${num(m.amount)}</b>${btn('del-money',m.id,'حذف')}</div>`).join('')),
'پشتیبان‌گیری':()=>card('پشتیبان‌گیری و بازیابی',`<p>فایل پشتیبان را جایی بیرون از این کامپیوتر هم نگه دارید. بازیابی، اطلاعات فعلی را جایگزین می‌کند.</p><p>${btn('export','','ذخیره‌ی پشتیبان')} ${btn('import','','بازیابی از فایل')}</p>`)};
function render(){
 $('nav').innerHTML='<h2>روتین تو</h2>'+Object.keys(views).map(p=>`<button data-page="${p}" class="${p===page?'on':''}">${p}</button>`).join('');
 $('main').innerHTML=`<h1>${page}</h1>`+views[page]();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {page:p,act,id}=b.dataset;
 if(p){page=p;day=today();return render()}
 if(!act)return;
 const d=page==='پلنر'?day:today();
 if(act==='done'){const t=db.tasks.find(x=>x.id===id);t.done=t.done.includes(d)?t.done.filter(x=>x!==d):[...t.done,d]}
 else if(act==='ics')return toCalendar(db.reminders.find(x=>x.id===id));
 else if(act.startsWith('del-')){if(!confirm('حذف شود؟ (کار تکرارشونده برای همه‌ی روزها حذف می‌شود)'))return;const k=act.slice(4);db[k]=db[k].filter(x=>x.id!==id)}
 else if(act==='prev')day=iso(at(day,-1));
 else if(act==='next')day=iso(at(day,1));
 else if(act==='today')day=today();
 else if(act==='move'){db.tasks.forEach(t=>{if(!t.repeat&&t.date<today()&&!t.done.length)t.date=today()});day=today()}
 else if(act==='export'){if(await api.export(db))alert('پشتیبان ذخیره شد.');return}
 else if(act==='import'){const n=await api.import();if(n===false)return alert('این فایل پشتیبان معتبر نیست.');if(!n||!confirm('اطلاعات فعلی جایگزین شود؟'))return;db=n}
 save();render();
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),id=crypto.randomUUID();
 if(f.id==='tasks')db.tasks.push({id,title:v.title,time:v.time,repeat:v.repeat,high:!!v.high,date:day,done:[]});
 if(f.id==='reminders'){const when=v.date+'T'+v.time;if(new Date(when)<=new Date())return alert('زمان یادآور باید در آینده باشد.');db.reminders.push({id,title:v.title,when,fired:false})}
 if(f.id==='money'){const amount=Number(latin(v.amount));if(!(amount>0))return alert('مبلغ را به صورت عدد وارد کنید.');db.money.push({id,title:v.title,kind:v.kind,date:v.date,amount})}
 save();render();
});
setInterval(()=>{
 let hit=false;
 db.reminders.forEach(r=>{if(!r.fired&&new Date(r.when)<=new Date()){r.fired=hit=true;api.alert(r.title)}});
 const newDay=shown!==today();if(newDay)shown=day=today();
 if(hit)save();
 if((hit||newDay)&&!$('main input:focus')&&(page==='داشبورد'||newDay))render();
},5000);
api.load().then(d=>{if(d)db=d;render()});
