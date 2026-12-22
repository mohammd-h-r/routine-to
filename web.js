const KEY='routine-to';
const valid=d=>d&&['tasks','reminders','money'].every(k=>Array.isArray(d[k]));
function download(name,data,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('routine-to',2);
 r.onupgradeneeded=()=>{const d=r.result;for(const n of['kv','files'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n)};
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(st,m,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction(st,m),q=f(t.objectStore(st));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
const toURL=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)});
const toBlob=u=>{const[h,b]=u.split(','),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:h.slice(5,h.indexOf(';'))})};
const allFiles=async()=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('files'),s=t.objectStore('files'),k=s.getAllKeys(),v=s.getAll();t.oncomplete=()=>ok(k.result.map((id,i)=>[id,v.result[i]]));t.onerror=()=>no(t.error)})};
window.api={
 load:async()=>{
  let d=null;try{d=await tx('kv','readonly',s=>s.get('db'))}catch{}
  if(valid(d))return d;
  const s=localStorage.getItem(KEY);if(!s)return null;
  try{d=JSON.parse(s);if(valid(d))return d}catch{}
  localStorage.setItem(KEY+'-broken-'+Date.now(),s);return null},
 save:async d=>{try{await tx('kv','readwrite',s=>s.put(d,'db'))}catch{localStorage.setItem(KEY,JSON.stringify(d))}},
 export:async d=>{const __files={};for(const[id,b]of await allFiles())__files[id]=await toURL(b);
  download('routine-backup.json',JSON.stringify({...d,__files}),'application/json');return false},
 import:()=>new Promise(done=>{const f=document.createElement('input');f.type='file';f.accept='.json,application/json';
  f.onchange=async()=>{try{const d=JSON.parse(await f.files[0].text());done(valid(d)?d:false)}catch{done(false)}};f.click()}),
 restoreFiles:async fs=>{await tx('files','readwrite',s=>s.clear());for(const[id,u]of Object.entries(fs))await tx('files','readwrite',s=>s.put(toBlob(u),id))},
 addFile:async f=>{let b=f;
  if(f.type.startsWith('image/')){try{const m=await createImageBitmap(f),k=Math.min(1,1280/Math.max(m.width,m.height)),c=document.createElement('canvas');
   c.width=Math.round(m.width*k);c.height=Math.round(m.height*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.82))||f}catch{}}
  if(b.size>15e6)throw new Error('big');
  const id=crypto.randomUUID();await tx('files','readwrite',s=>s.put(b,id));return{id,name:f.name,type:b.type||f.type,size:b.size}},
 getFile:id=>tx('files','readonly',s=>s.get(id)),
 delFile:id=>tx('files','readwrite',s=>s.delete(id)).catch(()=>{}),
 wipe:()=>{localStorage.clear();const r=indexedDB.deleteDatabase('routine-to');r.onsuccess=r.onblocked=r.onerror=()=>location.reload()},
 alert:text=>setTimeout(()=>alert('یادآور: '+text))
};
function toCalendar(r){
 const t=r.when.replace(/[-:]/g,'')+'00',title=r.title.replace(/([\\;,])/g,'\\$1');
 const stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
 download('reminder.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RoutineTo//FA','BEGIN:VEVENT','UID:'+r.id,'DTSTAMP:'+stamp,'DTSTART:'+t,'DURATION:PT15M','SUMMARY:'+title,'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar');
}
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
