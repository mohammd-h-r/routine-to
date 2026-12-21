const KEY='routine-to';
const valid=d=>d&&['tasks','reminders','money'].every(k=>Array.isArray(d[k]));
function download(name,text,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('routine-to',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('kv',m),q=f(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
window.api={
 load:async()=>{
  let d=null;try{d=await tx('readonly',s=>s.get('db'))}catch{}
  if(valid(d))return d;
  const s=localStorage.getItem(KEY);if(!s)return null;
  try{d=JSON.parse(s);if(valid(d))return d}catch{}
  localStorage.setItem(KEY+'-broken-'+Date.now(),s);return null},
 save:async d=>{try{await tx('readwrite',s=>s.put(d,'db'))}catch{localStorage.setItem(KEY,JSON.stringify(d))}},
 export:async d=>{download('routine-backup.json',JSON.stringify(d),'application/json');return false},
 import:()=>new Promise(done=>{const f=document.createElement('input');f.type='file';f.accept='.json,application/json';
  f.onchange=async()=>{try{const d=JSON.parse(await f.files[0].text());done(valid(d)?d:false)}catch{done(false)}};f.click()}),
 alert:text=>setTimeout(()=>alert('یادآور: '+text))
};
function toCalendar(r){
 const t=r.when.replace(/[-:]/g,'')+'00',title=r.title.replace(/([\\;,])/g,'\\$1');
 const stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 download('reminder.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RoutineTo//FA','BEGIN:VEVENT','UID:'+r.id,'DTSTAMP:'+stamp,'DTSTART:'+t,'DURATION:PT15M','SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar');
}
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
