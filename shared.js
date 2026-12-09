/* ============================================================
   ExamSuite — Shared Data Library
   All tools read/write through these helpers.
   Data lives in localStorage under 'examsuite.v1'
   ============================================================ */

const SUITE_KEY = 'examsuite.v1';

/* ----------------------------------------------------------------
   SCHOOL SECRET TOKEN
   The admin sets a secret token (like a password for the database).
   All Firebase paths are scoped under sha256(token).slice(0,16)
   so only devices that know the token can read/write data.
   Anyone who stumbles on the Firebase URL sees nothing useful.
   ---------------------------------------------------------------- */
const TOKEN_KEY = 'examsuite.schooltoken';

function getSchoolToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch(e) { return ''; }
}
function setSchoolToken(token) {
  try { localStorage.setItem(TOKEN_KEY, token); } catch(e) {}
}
function getFirebasePath() {
  const token = getSchoolToken();
  if (!token) return 'examdata_public';  /* fallback — admin should set token */
  /* Scope to a hash of the token — only token-holders can find this path */
  return 'schools/' + sha256Hex('examsuite_scope|' + token).slice(0, 20);
}
const SUITE_VERSION = 1;

/* ---------- tiny utilities ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function uid(p='id'){ return p+'_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4); }
function esc(v){ return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function clamp(n,min,max){ n=Number(n); if(!isFinite(n))n=min; return Math.min(max,Math.max(min,Math.round(n))); }
function todayISO(){ const d=new Date(),off=d.getTimezoneOffset(); return new Date(d.getTime()-off*60000).toISOString().slice(0,10); }
function naturalCompare(a,b){ return String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'}); }
function debounce(fn,wait){ let t; return(...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args),wait); }; }
function download(filename,content,mime){
  const blob=content instanceof Blob?content:new Blob([content],{type:mime||'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},1200);
}
let _toastTimer=null;
function toast(msg,kind=''){
  let el=document.getElementById('toast');
  if(!el){el=document.createElement('div');el.id='toast';el.style.cssText='position:fixed;left:50%;bottom:24px;transform:translate(-50%,16px);z-index:9999;background:#172033;color:#fff;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:600;box-shadow:0 12px 30px -10px rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;max-width:90vw;text-align:center';document.body.appendChild(el);}
  el.textContent=msg;
  el.style.background=kind==='error'?'#912018':'#172033';
  el.style.opacity='1';el.style.transform='translate(-50%,0)';
  clearTimeout(_toastTimer);_toastTimer=setTimeout(()=>{el.style.opacity='0';el.style.transform='translate(-50%,16px)';},2800);
}

/* ---------- BS/AD calendar (Bikram Sambat) ---------- */
const BS_DATA={2060:'313132323130302930293030',2061:'313231323130303029293031',2062:'313131323131293029302931',2063:'313132313131302930293030',2064:'313132323130302930293030',2065:'313231323130303029293031',2066:'313131323131293030292931',2067:'313132313131302930293030',2068:'313132323130302930293030',2069:'313231323130303029293031',2070:'313131323131293030293030',2071:'313132313131302930293030',2072:'313231323130302930293030',2073:'313231323130303029293031',2074:'313131323131302930293030',2075:'313132313131302930293030',2076:'313231323130303029293030',2077:'313231323130303029302931',2078:'313131323131302930293030',2079:'313132313131302930293030',2080:'313231323130303029293030',2081:'313231323130303029302931',2082:'313132313131302930293030',2083:'313132313131302930293030',2084:'313132313130303029303030',2085:'313231323031303029303030',2086:'303231323130303029303030',2087:'313132313131302930303030',2088:'303132323031303029303030',2089:'303231323130303029303030',2090:'303231323130303029303030',2091:'313132313131303029303030',2092:'303132323130303029303030',2093:'303231323130303029303030',2094:'313132313130303029303030',2095:'313132313131302930303030',2096:'303132323130302930293030',2097:'313231323130303029303030',2098:'313132313131293029302931'};
const BS_MIN=2060,BS_MAX=2098;
const BS_ANCHOR=Date.UTC(2003,3,14);
const BS_MONTHS=['Baisakh','Jestha','Ashadh','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
const WEEKDAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function bsMonthLens(y){const t=BS_DATA[y];return t?Array.from({length:12},(_,i)=>Number(t.slice(i*2,i*2+2))):null;}
function isoToMs(iso){const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(iso||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN;}
function msToIso(ms){return new Date(ms).toISOString().slice(0,10);}
function bsToAd(y,m,d){const l=bsMonthLens(y);if(!l||m<1||m>12||d<1||d>l[m-1])return null;let days=0;for(let yy=BS_MIN;yy<y;yy++)days+=bsMonthLens(yy).reduce((a,b)=>a+b,0);for(let i=0;i<m-1;i++)days+=l[i];return msToIso(BS_ANCHOR+(days+d-1)*86400000);}
function adToBs(iso){let n=Math.round((isoToMs(iso)-BS_ANCHOR)/86400000);if(!(n>=0))return null;for(let y=BS_MIN;y<=BS_MAX;y++){const l=bsMonthLens(y),total=l.reduce((a,b)=>a+b,0);if(n<total){let m=0;while(n>=l[m]){n-=l[m];m++;}return{y,m:m+1,d:n+1};}n-=total;}return null;}
function parseDateText(text,cal){const t=String(text||'').trim();let m=t.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/),y,mo,d;if(m){y=+m[1];mo=+m[2];d=+m[3];}else{m=t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);if(!m)return null;d=+m[1];mo=+m[2];y=+m[3];}if(cal==='bs')return bsToAd(y,mo,d);const iso=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const ms=isoToMs(iso);return Number.isNaN(ms)||msToIso(ms)!==iso?null:iso;}
function calMode(){return getSuiteState()?.settings?.calendar==='ad'?'ad':'bs';}
function dateToInput(iso,cal){cal=cal||calMode();if(!iso)return'';if(cal==='bs'){const b=adToBs(iso);if(b)return`${b.y}-${String(b.m).padStart(2,'0')}-${String(b.d).padStart(2,'0')}`;}return iso;}
function fmtDate(iso,cal){cal=cal||calMode();if(!iso)return'';if(cal==='bs'){const b=adToBs(iso);if(b)return`${b.d} ${BS_MONTHS[b.m-1]} ${b.y} BS`;}const d=new Date(iso+'T00:00:00');return isNaN(d.getTime())?iso:d.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});}
function fmtDM(iso){if(calMode()==='bs'){const b=adToBs(iso);if(b)return`${b.d} ${BS_MONTHS[b.m-1].slice(0,3)}`;}return new Date(iso+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short'});}
function weekdayOf(iso){return WEEKDAYS[new Date(isoToMs(iso)).getUTCDay()];}

/* ---------- State management ---------- */
function emptyData(){
  return {
    version: SUITE_VERSION,
    school:{ name:'Shree Janata Secondary School Gauridanda', address:'Bardibas-3, Mahottari', logo:'', examTitle:'Second Terminal Examination 2083' },
    settings:{ calendar:'bs' },
    classes:[],      /* [{id,name,color}] */
    sections:[],     /* [{id,classId,name,count,students:[{id,roll,name}]}] */
    rooms:[],        /* [{id,name,block,enabled,columns,capacities,door}] */
    blocks:[],       /* [{id,name,color}] */
    teachers:[],     /* [{id,name}] */
    routine:{        /* {title,time,dates:[],holidays:[{date,label}],sign,gap,abbr:{},footnote:''} */
      title:'Second Terminal Examination 2083',time:'12:00 P.M. TO 03:00 P.M.',
      dates:[],holidays:[],sign:'',gap:8,abbr:{},footnote:''
    },
    exams:[],        /* [{id,classId,sectionId?,date,subject}] */
    plan:null,       /* seating plan */
    invig:{ extraRooms:[],note:'',duty:'',days:{} },
    dayLog:{},       /* {date:{by,rooms:{roomId:{secId:n}}}} */
    copyLog:{},      /* {date:{counted:{secId:n},dist:{classId:[{teacher,subject,count}]}}} */
    absentLog:{},    /* {date:{secId:[rolls]}} */
    questions:{},    /* {classId:{sectionId?:{date:fileInfo}}} */
    users:[],         /* [{id,name,username,role,passwordHash}] — admin-managed */
    cloudinary:{     /* {cloudName:'', uploadPreset:'', apiKey:''} — admin-configured */
      cloudName: '',
      uploadPreset: '',
      apiKey: '',
      enabled: false
    }
  };
}

function getSuiteState(){
  try{ const r=localStorage.getItem(SUITE_KEY); return r?JSON.parse(r):null; }catch(e){return null;}
}
function getSuiteData(){
  const raw=getSuiteState();
  if(!raw||!Array.isArray(raw.classes))return emptyData();
  /* backfill missing keys */
  const d=emptyData();
  Object.keys(d).forEach(k=>{ if(raw[k]===undefined)raw[k]=d[k]; });
  if(!Array.isArray(raw.blocks))raw.blocks=[];
  if(!raw.questions)raw.questions={};
  if(!Array.isArray(raw.users))raw.users=[];
  if(!raw.absentLog)raw.absentLog={};
  if(!raw.school.logo)raw.school.logo='';
  if(!raw.school.examTitle)raw.school.examTitle=raw.routine?.title||d.school.examTitle;
  return raw;
}
function saveSuiteData(data){
  /* Always write to localStorage first (instant, works offline) */
  try{ localStorage.setItem(SUITE_KEY,JSON.stringify(data)); }
  catch(e){ toast('Auto-save unavailable','error'); }

  /* If Firebase is ready, also sync to cloud so all devices share data */
  if(isFirebaseReady() && window.__fbDB){
    /* Strip large base64 blobs (logo, signature) before cloud sync to save bandwidth.
       They stay in localStorage only. */
    try{
      const slim = JSON.parse(JSON.stringify(data));
      if(slim.school){
        if(slim.school.logo && slim.school.logo.startsWith('data:'))    slim.school.logo='__local__';
        if(slim.routine && slim.routine.sign && slim.routine.sign.startsWith('data:')) slim.routine.sign='__local__';
      }
      /* Write under /examdata (single school, single exam set) */
      window.__fbDB.ref(getFirebasePath() + '/examdata').set(slim).catch(err=>{
        console.warn('Firebase sync failed:',err);
      });
    }catch(err){ console.warn('Firebase slim copy error:',err); }
  }
}

/* Load data from Firebase and merge into localStorage.
   Call this once on page load when Firebase is available. */
function syncFromFirebase(onComplete){
  if(!isFirebaseReady() || !window.__fbDB){ if(onComplete) onComplete(false); return; }
  window.__fbDB.ref(getFirebasePath() + '/examdata').once('value', snap=>{
    const remote = snap.val();
    if(!remote || !Array.isArray(remote.classes)){ if(onComplete) onComplete(false); return; }

    /* Merge: restore local-only blobs back into remote data */
    const local = getSuiteState();
    if(local){
      /* Keep local base64 blobs (they don't sync to Firebase) */
      if(local.school?.logo && local.school.logo.startsWith('data:') && remote.school)
        remote.school.logo = local.school.logo;
      if(local.routine?.sign && local.routine.sign.startsWith('data:') && remote.routine)
        remote.routine.sign = local.routine.sign;
      /* Keep local firebase/cloudinary config (admin-only, stays local) */
      if(local.firebase) remote.firebase = local.firebase;
      if(local.cloudinary) remote.cloudinary = local.cloudinary;
    }

    /* Write merged data to localStorage */
    try{ localStorage.setItem(SUITE_KEY, JSON.stringify(remote)); }
    catch(e){ console.warn('localStorage write failed during sync'); }

    if(onComplete) onComplete(true);
  }, err=>{
    console.warn('Firebase read failed:', err);
    if(onComplete) onComplete(false);
  });
}

/* Subscribe to real-time updates from Firebase.
   When admin updates data on their device, all other devices get it instantly. */
function subscribeToDataChanges(onChange){
  if(!isFirebaseReady() || !window.__fbDB) return;
  window.__fbDB.ref(getFirebasePath() + '/examdata').on('value', snap=>{
    const remote = snap.val();
    if(!remote || !Array.isArray(remote.classes)) return;

    /* Merge local blobs */
    const local = getSuiteState();
    if(local){
      if(local.school?.logo && local.school.logo.startsWith('data:') && remote.school)
        remote.school.logo = local.school.logo;
      if(local.routine?.sign && local.routine.sign.startsWith('data:') && remote.routine)
        remote.routine.sign = local.routine.sign;
      if(local.firebase)   remote.firebase   = local.firebase;
      if(local.cloudinary) remote.cloudinary = local.cloudinary;
    }

    try{ localStorage.setItem(SUITE_KEY, JSON.stringify(remote)); }
    catch(e){}

    if(onChange) onChange(remote);
  });
}

/* ---------- Helpers ---------- */
function classLabel(data,classId){ return (data.classes.find(c=>c.id===classId)||{}).name||'?'; }
function classColor(data,classId){ return (data.classes.find(c=>c.id===classId)||{}).color||'#667085'; }
function sectionsByClass(data,classId){ return data.sections.filter(s=>s.classId===classId); }
function sortedSections(data){
  const ord=new Map(data.classes.map((c,i)=>[c.id,i]));
  return data.sections.slice().sort((a,b)=>{const ca=ord.get(a.classId)??99,cb=ord.get(b.classId)??99;return ca!==cb?ca-cb:naturalCompare(a.name,b.name);});
}
function allStudents(data){
  const out=[];
  for(const sec of data.sections)
    for(const st of sec.students)
      out.push({...st,sectionId:sec.id,sectionName:sec.name,classId:sec.classId,className:classLabel(data,sec.classId),classColor:classColor(data,sec.classId)});
  return out;
}

/* Subject for class on a date (non-T subject) */
function subjectFor(data,classId,date){ return (data.exams||[]).find(e=>e.classId===classId&&e.date===date&&!e.sectionId)?.subject||''; }

/* Build columns for routine (T/G split) */
function buildColumnDefs(data){
  const cols=[];
  for(const cls of data.classes){
    const secs=data.sections.filter(s=>s.classId===cls.id);
    const tech=secs.find(s=>s.name.trim().toUpperCase()==='T');
    if(tech&&secs.length>1){
      cols.push({classId:cls.id,label:cls.name+'G',sectionId:null,isTG:'G'});
      cols.push({classId:cls.id,label:cls.name+'T',sectionId:tech.id,isTG:'T'});
    }else cols.push({classId:cls.id,label:cls.name,sectionId:null,isTG:null});
  }
  return cols;
}
function getColSubject(data,col,date){
  if(col.sectionId){const ex=(data.exams||[]).find(e=>e.classId===col.classId&&e.date===date&&e.sectionId===col.sectionId);return ex?ex.subject||'':(getColSubject(data,{...col,sectionId:null},date));}
  const ex=(data.exams||[]).find(e=>e.classId===col.classId&&e.date===date&&!e.sectionId);
  return ex?ex.subject||'':(data.exams||[]).find(e=>e.classId===col.classId&&e.date===date)?.subject||'';
}

/* Auth helpers */
function sha256Hex(str){
  const rotr=(x,n)=>(x>>>n)|(x<<(32-n)),frac=x=>((x-Math.floor(x))*4294967296)|0;
  const K=[],H=[];
  for(let n=2,i=0;i<64;n++){let p=true;for(let d=2;d*d<=n;d++)if(n%d===0){p=false;break;}if(p){if(i<8)H[i]=frac(Math.pow(n,1/2));K[i]=frac(Math.pow(n,1/3));i++;}}
  const bytes=Array.from(new TextEncoder().encode(str));const bitLen=bytes.length*8;bytes.push(0x80);
  while(bytes.length%64!==56)bytes.push(0);for(let i=7;i>=0;i--)bytes.push(i>3?0:(bitLen>>>(i*8))&255);
  let h=H.slice();
  for(let o=0;o<bytes.length;o+=64){
    const w=new Array(64);for(let i=0;i<16;i++)w[i]=(bytes[o+i*4]<<24)|(bytes[o+i*4+1]<<16)|(bytes[o+i*4+2]<<8)|bytes[o+i*4+3];
    for(let i=16;i<64;i++){const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3),s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)|0;}
    let[a,b,c,d,e,f,g,hh]=h;
    for(let i=0;i<64;i++){const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g),t1=(hh+S1+ch+K[i]+w[i])|0,S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)|0;hh=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;}
    h=[h[0]+a,h[1]+b,h[2]+c,h[3]+d,h[4]+e,h[5]+f,h[6]+g,h[7]+hh].map(x=>x|0);
  }
  return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
function hashPassword(username,password){ return sha256Hex(`examsuite|${username.toLowerCase()}|${password}`); }

/* Check if logged-in session for a tool is valid */
const SESSION_KEY='examsuite.session';
function getSession(){try{const r=sessionStorage.getItem(SESSION_KEY);return r?JSON.parse(r):null;}catch(e){return null;}}
function setSession(user){try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(user));}catch(e){}}
function clearSession(){try{sessionStorage.removeItem(SESSION_KEY);}catch(e){}}
function requireRole(allowedRoles){
  const sess=getSession();
  if(!sess)return null;
  /* Support both single role and roles[] array */
  const sessRoles=Array.isArray(sess.roles)?sess.roles:[sess.role];
  if(!allowedRoles.some(r=>sessRoles.includes(r)))return null;
  return sess;
}

/* Common print helper */
function runPrint(html,orient,title){
  const root=document.getElementById('printRoot')||document.createElement('div');
  root.id='printRoot';
  root.innerHTML=html;
  if(!document.getElementById('printRoot'))document.body.appendChild(root);
  let ps=document.getElementById('__printSize');
  if(!ps){ps=document.createElement('style');ps.id='__printSize';document.head.appendChild(ps);}
  ps.textContent=`@page{size:A4 ${orient==='landscape'?'landscape':'portrait'};margin:0}`;
  const old=document.title;document.title=title||'Print';
  setTimeout(()=>{window.print();setTimeout(()=>{document.title=old;},800);},120);
}

/* School header HTML for printed pages */
function schoolHeader(data,extraHtml=''){
  const logo=data.school.logo;
  return `<table style="width:100%;border-collapse:collapse;margin-bottom:3mm">
    <tr>
      ${logo?`<td style="width:16mm;text-align:center;vertical-align:middle;padding-right:2mm"><img src="${logo}" style="max-height:14mm;max-width:14mm;object-fit:contain"></td>`:''}
      <td style="vertical-align:top">
        <div style="font-size:14pt;font-weight:900;line-height:1.1">${esc(data.school.name||'School')}</div>
        ${data.school.address?`<div style="font-size:8pt;font-weight:600">${esc(data.school.address)}</div>`:''}
        <div style="font-size:8pt;font-weight:700">${esc(data.school.examTitle||data.school.name||'')}</div>
        ${extraHtml}
      </td>
    </tr>
  </table>`;
}

/* CSV helpers */
function csvEsc(v){const s=String(v??'');if(/[",\r\n]/.test(s))return'"'+s.replace(/"/g,'""')+'"';return s;}
function toCSV(rows){return'\uFEFF'+rows.map(r=>r.map(csvEsc).join(',')).join('\r\n');}

/* Colour palette */
const PALETTE=['#2563eb','#d97706','#db2777','#7c3aed','#0891b2','#16a34a','#ea580c','#4f46e5','#0f766e','#be123c'];

/* BS abbreviated subject defaults */
const ABBR_DEFAULT={'mathematics':'C.Math','maths':'C.Math','math':'C.Math','optional maths':'O.Math','optional mathematics':'O.Math','english':'Eng','nepali':'Nep','science':'Sci','social studies':'Soc','social':'Soc','economics':'Eco','computer':'Comp','account':'Acc','accounts':'Acc','accountancy':'Acc','optional':'Opt','health':'HPE','environment':'Env','agriculture':'Agri'};
function abKey(t){return String(t||'').toLowerCase().replace(/\./g,'').replace(/\s+/g,' ').trim();}
function shortSubject(text,abbr){
  const map={...ABBR_DEFAULT,...(abbr||{})};
  return String(text||'').split(/\s*\/\s*/).map(p=>{const t=p.trim();if(!t)return'';const h=map[abKey(t)];return h||(t===t.toUpperCase()&&t.length>4?t[0]+t.slice(1).toLowerCase():t);}).filter(Boolean).join('/');
}

/* Make students from section config */
function makeStudents(sec,previous=[]){
  const total=clamp(sec.count,0,999);
  const names=new Map();(previous||[]).forEach(s=>names.set(s.roll,s.name||''));
  const out=[];const seen=new Map();
  for(let i=0;i<total;i++){
    const num=String(Number(sec.start||1)+i).padStart(clamp(sec.pad,1,6),'0');
    let roll=String(sec.prefix||'')+num;if(!roll)roll=num;
    const sc=(seen.get(roll)||0)+1;seen.set(roll,sc);const sfx=sc>1?'-'+sc:'';
    out.push({id:sec.id+':'+roll+sfx,roll:roll+sfx,name:names.get(roll)||''});
  }
  return out;
}

/* Exam date helpers */
function examDateSet(data,classIds){
  const s=new Set();
  (data.exams||[]).forEach(e=>{if(!classIds||classIds.has(e.classId))s.add(e.date);});
  return Array.from(s).sort();
}
function sectionsOnDate(data,date){
  return sortedSections(data).filter(sec=>(data.exams||[]).some(e=>e.classId===sec.classId&&e.date===date));
}
function allExamDates(data){ return examDateSet(data,null); }

/* ============================================================
   PROJECT SAVE / LOAD SYSTEM
   ============================================================
   Each "project file" is a JSON with:
     { app:'ExamSuite', kind:'...', version:1, examTitle:'...', savedAt:'...', data:{...} }

   Kinds:
     'full'       — full project (everything)
     'school'     — school details + settings
     'students'   — classes + sections (with students)
     'rooms'      — rooms + blocks
     'teachers'   — teachers + invig settings
     'routine'    — routine meta + exams (dates/subjects)
     'plan'       — seating plan only
     'duties'     — invigilator day assignments
     'records'    — dayLog + copyLog + absentLog
   ============================================================ */

function fileStamp(){
  const d=new Date(),p=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes());
}
function safeName(t){ return String(t||'Exam').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').trim().slice(0,80)||'Exam'; }

/* ---------- Build individual part payloads ---------- */
function buildProjectParts(data){
  const stamp=new Date().toISOString();
  const title=data.school?.examTitle||data.routine?.title||'Exam';
  const wrap=(kind,payload)=>JSON.stringify({app:'ExamSuite',kind,version:SUITE_VERSION,examTitle:title,savedAt:stamp,data:payload},null,2);

  /* Strip sign (large base64) from routine for separate storage */
  const {sign,...routineMeta}=data.routine||{};

  /* Exams: store with class names for portability */
  const classNameMap=new Map((data.classes||[]).map(c=>[c.id,c.name]));
  const examsPortable=(data.exams||[]).map(e=>({
    className:classNameMap.get(e.classId)||'',
    sectionId:e.sectionId||null,
    date:e.date, subject:e.subject||''
  })).filter(e=>e.className);

  return [
    { name:'school-settings.json',   text:wrap('school',   {school:data.school,settings:data.settings}) },
    { name:'students.json',          text:wrap('students', {classes:data.classes,sections:data.sections}) },
    { name:'rooms.json',             text:wrap('rooms',    {rooms:data.rooms,blocks:data.blocks}) },
    { name:'teachers.json',          text:wrap('teachers', {teachers:data.teachers,extraRooms:data.invig?.extraRooms||[],note:data.invig?.note||'',duty:data.invig?.duty||''}) },
    { name:'routine.json',           text:wrap('routine',  {routine:routineMeta,exams:examsPortable}) },
    { name:'signature.json',         text:wrap('signature',{sign:sign||''}) },
    { name:'seating-plan.json',      text:wrap('plan',     {plan:data.plan}) },
    { name:'invig-duties.json',      text:wrap('duties',   {days:data.invig?.days||{}}) },
    { name:'exam-records.json',      text:wrap('records',  {dayLog:data.dayLog||{},copyLog:data.copyLog||{},absentLog:data.absentLog||{}}) },
    { name:'full-project.json',      text:JSON.stringify({app:'ExamSuite',kind:'full',version:SUITE_VERSION,examTitle:title,savedAt:stamp,data},null,2) }
  ];
}

/* ---------- Save full project (single JSON) ---------- */
function saveFullProject(data){
  const title=safeName(data.school?.examTitle||data.routine?.title||'Exam');
  const json=JSON.stringify({app:'ExamSuite',kind:'full',version:SUITE_VERSION,examTitle:title,savedAt:new Date().toISOString(),data},null,2);
  download('ExamSuite_'+title+'_'+fileStamp()+'.json',json,'application/json');
  toast('Full project saved');
}

/* ---------- Save project as separate part files (ZIP) ---------- */
function crc32tab(){
  const t=new Uint32Array(256);
  for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}
  return t;
}
const _crc32tab=crc32tab();
function crc32bytes(u8){
  let crc=0xFFFFFFFF;
  for(let i=0;i<u8.length;i++)crc=_crc32tab[(crc^u8[i])&255]^(crc>>>8);
  return(crc^0xFFFFFFFF)>>>0;
}
function makeZip(entries){
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  const now=new Date();
  const dTime=((now.getHours()&31)<<11)|((now.getMinutes()&63)<<5)|((Math.floor(now.getSeconds()/2))&31);
  const dDate=(((now.getFullYear()-1980)&127)<<9)|(((now.getMonth()+1)&15)<<5)|(now.getDate()&31);
  for(const e of entries){
    const name=enc.encode(e.name),data=e.data,crc=crc32bytes(data);
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);
    lh.setUint16(10,dTime,true);lh.setUint16(12,dDate,true);lh.setUint32(14,crc,true);
    lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);lh.setUint16(28,0,true);
    parts.push(new Uint8Array(lh.buffer),name,data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);
    ch.setUint16(12,dTime,true);ch.setUint16(14,dDate,true);ch.setUint32(16,crc,true);
    ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);
    ch.setUint16(30,0,true);ch.setUint16(32,0,true);ch.setUint16(34,0,true);ch.setUint16(36,0,true);ch.setUint32(38,0,true);ch.setUint32(42,off,true);
    central.push(new Uint8Array(ch.buffer),name);
    off+=30+name.length+data.length;
  }
  const cSize=central.reduce((n,a)=>n+a.length,0);
  const eocd=new DataView(new ArrayBuffer(22));
  eocd.setUint32(0,0x06054b50,true);eocd.setUint16(4,0,true);eocd.setUint16(6,0,true);
  eocd.setUint16(8,entries.length,true);eocd.setUint16(10,entries.length,true);
  eocd.setUint32(12,cSize,true);eocd.setUint32(16,off,true);eocd.setUint16(20,0,true);
  return new Blob([...parts,...central,new Uint8Array(eocd.buffer)],{type:'application/zip'});
}

function saveProjectFolder(data){
  const title=safeName(data.school?.examTitle||data.routine?.title||'Exam');
  const parts=buildProjectParts(data);
  const enc=new TextEncoder();
  const folder=title+'/';
  const entries=parts.map(p=>({name:folder+p.name,data:enc.encode(p.text)}));
  entries.unshift({name:folder+'manifest.json',data:enc.encode(JSON.stringify({app:'ExamSuite',examTitle:title,savedAt:new Date().toISOString(),files:parts.map(p=>p.name)},null,2))});
  /* Try File System Access API first, fall back to ZIP */
  if(window.showDirectoryPicker){
    window.showDirectoryPicker({mode:'readwrite'}).then(async root=>{
      const dir=await root.getDirectoryHandle(title,{create:true});
      for(const p of [{name:'manifest.json',text:entries[0].data},...parts]){
        const fh=await dir.getFileHandle(p.name,{create:true});
        const w=await fh.createWritable();
        await w.write(p.text||new TextDecoder().decode(p.data));
        await w.close();
      }
      toast('Saved '+parts.length+' files in folder "'+title+'"');
    }).catch(err=>{ if(err?.name==='AbortError')return; fallbackZip(); });
  } else { fallbackZip(); }
  function fallbackZip(){
    download(title+'.zip',makeZip(entries),'application/zip');
    toast('Downloaded "'+title+'.zip" — unzip to get one JSON per category');
  }
}

/* ---------- Parse a loaded JSON file and return its kind + payload ---------- */
function parseProjectFile(text){
  try{
    const obj=JSON.parse(text);
    if(obj.app!=='ExamSuite'&&obj.app!=='SeatWise')return null; /* accept both apps */
    return obj; /* {app,kind,version,examTitle,savedAt,data} */
  }catch(e){return null;}
}

/* ---------- Apply loaded parts to current data ---------- */
function applyProjectParts(currentData, found, pick, opts){
  /*
    found  = { school, students, rooms, teachers, routine, signature, plan, duties, records, full }
    pick   = { school:bool, students:bool, rooms:bool, teachers:bool, routine:bool, signature:bool, plan:bool, duties:bool, records:bool, full:bool }
    opts   = { newExamTitle:str, shiftDates:bool, newFirstDate:str (ISO AD) }
  */

  if(pick.full && found.full){
    /* Full replace — keep users */
    const users=currentData.users;
    const newData={...emptyData(),...found.full.data};
    newData.users=users;
    return newData;
  }

  /* Deep clone current */
  const d=JSON.parse(JSON.stringify(currentData));

  /* School settings */
  if(pick.school && found.school){
    const s=found.school.data||{};
    if(s.school) Object.assign(d.school, s.school);
    if(s.settings) Object.assign(d.settings, s.settings);
  }

  /* Students */
  if(pick.students && found.students){
    const s=found.students.data||{};
    d.classes=s.classes||[];
    d.sections=s.sections||[];
    d.plan=null; /* seating plan is now invalid */
  }

  /* Rooms + blocks */
  if(pick.rooms && found.rooms){
    const s=found.rooms.data||{};
    d.rooms=s.rooms||[];
    d.blocks=s.blocks||[];
    d.plan=null;
  }

  /* Teachers */
  if(pick.teachers && found.teachers){
    const s=found.teachers.data||{};
    d.teachers=s.teachers||[];
    if(!d.invig) d.invig={};
    d.invig.extraRooms=s.extraRooms||[];
    d.invig.note=s.note||'';
    d.invig.duty=s.duty||'';
  }

  /* Routine (dates + subjects) */
  if(pick.routine && found.routine){
    const s=found.routine.data||{};
    const meta=s.routine||{};
    const examsPortable=s.exams||[];

    /* Date shift: if requested, offset all dates by (newFirstDate - oldFirstDate) */
    let dayOffset=0;
    if(opts.shiftDates && opts.newFirstDate){
      const oldDates=[...( meta.dates||[] ), ...examsPortable.map(e=>e.date)].filter(Boolean).sort();
      if(oldDates.length){
        dayOffset=Math.round((isoToMs(opts.newFirstDate)-isoToMs(oldDates[0]))/86400000);
      }
    }
    const shiftDate=iso=>iso?msToIso(isoToMs(iso)+dayOffset*86400000):iso;

    /* Apply routine meta */
    if(!d.routine) d.routine={dates:[],holidays:[],sign:'',gap:8,abbr:{},footnote:''};
    Object.assign(d.routine,{
      title:meta.title||d.routine.title,
      time:meta.time||d.routine.time,
      gap:meta.gap||d.routine.gap,
      abbr:meta.abbr||d.routine.abbr,
      dates:(meta.dates||[]).map(shiftDate),
      holidays:(meta.holidays||[]).map(h=>({...h,date:shiftDate(h.date)}))
    });

    /* Rebuild exams — map className → classId */
    const classMap=new Map(d.classes.map(c=>[c.name.toLowerCase(),c.id]));
    const newExams=[];
    for(const e of examsPortable){
      const classId=classMap.get((e.className||'').toLowerCase());
      if(!classId) continue;
      /* Find sectionId if stored */
      let sectionId=null;
      if(e.sectionId){
        const sec=d.sections.find(s=>s.id===e.sectionId||s.name===e.sectionId);
        if(sec) sectionId=sec.id;
      }
      newExams.push({id:uid('exam'),classId,sectionId,date:shiftDate(e.date),subject:e.subject||''});
    }
    d.exams=newExams;
  }

  /* Signature only */
  if(pick.signature && found.signature){
    if(!d.routine) d.routine={};
    d.routine.sign=found.signature.data?.sign||'';
  }

  /* Seating plan */
  if(pick.plan && found.plan){
    d.plan=found.plan.data?.plan||null;
  }

  /* Invigilator duties */
  if(pick.duties && found.duties){
    if(!d.invig) d.invig={};
    const rawDays=found.duties.data?.days||{};
    /* shift dates if routine was also shifted */
    let dayOffset=0;
    if(opts.shiftDates && opts.newFirstDate && pick.routine && found.routine){
      const meta=found.routine.data?.routine||{};
      const exP=found.routine.data?.exams||[];
      const oldDates=[...(meta.dates||[]),...exP.map(e=>e.date)].filter(Boolean).sort();
      if(oldDates.length) dayOffset=Math.round((isoToMs(opts.newFirstDate)-isoToMs(oldDates[0]))/86400000);
    }
    const shifted={};
    Object.entries(rawDays).forEach(([date,val])=>{ shifted[msToIso(isoToMs(date)+dayOffset*86400000)]=val; });
    d.invig.days=shifted;
  }

  /* Exam records */
  if(pick.records && found.records){
    d.dayLog=found.records.data?.dayLog||{};
    d.copyLog=found.records.data?.copyLog||{};
    d.absentLog=found.records.data?.absentLog||{};
  }

  /* New exam title */
  if(opts.newExamTitle){
    d.school.examTitle=opts.newExamTitle;
    if(d.routine) d.routine.title=opts.newExamTitle;
  }

  return d;
}

/* ---------- Descriptive labels for each kind ---------- */
const PART_LABELS={
  full:      'Everything — full project (replaces all data)',
  school:    'School details & settings',
  students:  'Students, classes & sections',
  rooms:     'Rooms & building blocks',
  teachers:  'Teachers & invigilator settings',
  routine:   'Exam routine (dates & subjects)',
  signature: 'Principal signature image',
  plan:      'Seating plan',
  duties:    'Invigilator room duties',
  records:   'Room counts, copy tallies & absent logs'
};

/* ============================================================
   TOOL-LEVEL PROJECT SAVE/LOAD WIDGET
   Call initProjectWidget(data, onDataChanged) from any tool.
   Injects two buttons into an element with id="projWidget".
   ============================================================ */
function initProjectWidget(getData, onDataChanged) {
  /* Inject a small toolbar into any element with id="projWidget" */
  const wrap = document.getElementById('projWidget');
  if (!wrap) return;
  wrap.innerHTML = `
    <button class="btn" id="pwSave" title="Save full project as JSON">💾 Save project</button>
    <button class="btn" id="pwSaveParts" title="Save individual part files">📦 Save parts</button>
    <button class="btn" id="pwLoad" title="Load project or parts">📂 Load / New exam</button>`;
  document.getElementById('pwSave').addEventListener('click', () => saveFullProject(getData()));
  document.getElementById('pwSaveParts').addEventListener('click', () => saveProjectFolder(getData()));
  document.getElementById('pwLoad').addEventListener('click', () => toolLoadModal(getData, onDataChanged));
}

function toolLoadModal(getData, onDataChanged) {
  /* Minimal load modal for use inside individual tools */
  const data = getData();
  const found = {};
  const modalBg = document.createElement('div');
  modalBg.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.6);backdrop-filter:blur(3px);display:grid;place-items:center;padding:16px';
  modalBg.innerHTML = `<div style="background:#fff;border-radius:16px;width:min(600px,100%);max-height:92vh;overflow:auto;box-shadow:0 24px 60px rgba(0,0,0,.3);padding:24px;font-family:inherit">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
      <div><h2 style="font-size:17px;font-weight:800;margin:0">Load project or parts</h2>
      <p style="font-size:12px;color:#64748b;margin:4px 0 0">Load a full backup or cherry-pick parts from a previous exam.</p></div>
      <button id="tlClose" style="width:28px;height:28px;border-radius:7px;border:1px solid #e2e8f0;background:#f8fafc;cursor:pointer;font-size:18px;line-height:1;display:grid;place-items:center">×</button>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">
      <label class="btn" style="height:40px;cursor:pointer">📂 Choose JSON file(s)<input type="file" id="tlFiles" accept=".json,application/json" multiple style="display:none"></label>
      <label class="btn" style="height:40px;cursor:pointer">📁 Open exam folder<input type="file" id="tlFolder" webkitdirectory multiple style="display:none"></label>
    </div>
    <div id="tlList" style="font-size:12.5px;color:#64748b;margin-bottom:14px;min-height:28px">No files chosen yet.</div>
    <div class="field" style="margin-bottom:12px"><label style="font-size:11.5px;font-weight:700;color:#374151">New exam title (optional)</label>
      <input type="text" id="tlTitle" placeholder="Leave blank to keep current title" style="width:100%;border:1px solid #d1d5db;border-radius:9px;padding:8px 10px;font-size:12.5px;min-height:36px"></div>
    <div style="margin-bottom:14px">
      <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;cursor:pointer;margin-bottom:7px">
        <input type="checkbox" id="tlShift"> Shift routine dates to a new start date
      </label>
      <input type="text" id="tlNewDate" placeholder="New first exam date (YYYY-MM-DD)" disabled
        style="width:100%;border:1px solid #d1d5db;border-radius:9px;padding:8px 10px;font-size:12.5px;min-height:36px;color:#94a3b8">
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #f1f5f9;padding-top:14px">
      <button id="tlCancel" class="btn">Cancel</button>
      <button id="tlLoad" class="btn primary" disabled>Load selected</button>
    </div>
  </div>`;
  document.body.appendChild(modalBg);

  const close = () => modalBg.remove();
  document.getElementById('tlClose').addEventListener('click', close);
  document.getElementById('tlCancel').addEventListener('click', close);
  modalBg.addEventListener('mousedown', e => { if (e.target === modalBg) close(); });

  document.getElementById('tlShift').addEventListener('change', e => {
    const inp = document.getElementById('tlNewDate');
    inp.disabled = !e.target.checked;
    inp.style.color = e.target.checked ? '#1e293b' : '#94a3b8';
  });

  const readAll = files => {
    let pending = 0;
    Array.from(files).filter(f => /\.json$/i.test(f.name)).forEach(f => {
      pending++;
      const r = new FileReader(); r.onload = () => {
        const obj = parseProjectFile(String(r.result || ''));
        if (obj && obj.kind && PART_LABELS[obj.kind] && !/manifest/i.test(f.name)) found[obj.kind] = obj;
        if (!--pending) paint();
      }; r.readAsText(f);
    });
    if (!pending) paint();
  };
  const paint = () => {
    const keys = Object.keys(PART_LABELS).filter(k => found[k]);
    document.getElementById('tlList').innerHTML = keys.length
      ? '<div style="display:flex;flex-direction:column;gap:5px">' + keys.map(k => `
          <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-size:12.5px">
            <input type="checkbox" class="tlPick" value="${k}" checked style="cursor:pointer;accent-color:#2563eb">
            <b>${PART_LABELS[k]}</b>${found[k].examTitle ? ` <span style="color:#94a3b8;font-size:11px">· ${esc(found[k].examTitle)}</span>` : ''}
          </label>`).join('') + '</div>'
      : '<span style="color:#94a3b8">No ExamSuite JSON files found.</span>';
    document.getElementById('tlLoad').disabled = !keys.length;
  };
  document.getElementById('tlFiles').addEventListener('change', e => readAll(e.target.files));
  document.getElementById('tlFolder').addEventListener('change', e => readAll(e.target.files));

  document.getElementById('tlLoad').addEventListener('click', () => {
    const pick = {};
    document.querySelectorAll('.tlPick').forEach(c => { pick[c.value] = c.checked; });
    const shift = document.getElementById('tlShift').checked;
    const newDate = shift ? parseDateText(document.getElementById('tlNewDate').value, calMode()) : null;
    if (shift && pick.routine && !newDate) { toast('Enter a valid new first exam date', 'error'); return; }
    if (!Object.values(pick).some(Boolean)) { toast('Tick at least one item', 'error'); return; }
    try {
      const current = getData();
      const newData = applyProjectParts(current, found, pick, {
        newExamTitle: document.getElementById('tlTitle').value.trim() || '',
        shiftDates: shift,
        newFirstDate: newDate
      });
      newData.users = current.users;
      saveSuiteData(newData);
      close();
      toast('Parts loaded');
      if (typeof onDataChanged === 'function') onDataChanged(getSuiteData());
    } catch (e) { console.error(e); toast('Could not apply files', 'error'); }
  });
}


/* ============================================================
   THEME MANAGEMENT (call initTheme() in every tool's init)
   ============================================================ */
function getTheme(){
  try{ return localStorage.getItem('examsuite.theme')||'light'; }catch(e){return'light';}
}
function applyTheme(mode){
  document.documentElement.dataset.theme = mode;
  const btn = document.getElementById('themeBtn');
  if(btn) btn.textContent = mode==='dark'?'☀':'☾';
}
function initTheme(){
  applyTheme(getTheme());
}
function toggleTheme(){
  const next = getTheme()==='dark'?'light':'dark';
  try{ localStorage.setItem('examsuite.theme', next); }catch(e){}
  applyTheme(next);
}

/* ============================================================
   FIREBASE REALTIME HELPERS — available to all tools
   ============================================================ */

function getFirebaseCfg() {
  return getSuiteState()?.firebase || {};
}

function isFirebaseReady() {
  return !!(window.__fbDB && window.__fbInitDone);
}

/* Upload a file to Firebase Storage and return download URL */
async function uploadToFirebase(file, path) {
  if (!isFirebaseReady() || !window.__fbStorage) throw new Error('Firebase not ready');
  const ref = window.__fbStorage.ref(path);
  await ref.put(file);
  return await ref.getDownloadURL();
}

/* Upload a file to Cloudinary and return secure URL */
async function uploadToCloudinary(file, folder) {
  const d = getSuiteData();
  const cfg = d.cloudinary || {};
  if (!cfg.cloudName || !cfg.uploadPreset) throw new Error('Cloudinary not configured');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', cfg.uploadPreset);
  fd.append('folder', folder || cfg.folder || 'examsuite');
  const res = await fetch(
    'https://api.cloudinary.com/v1_1/' + cfg.cloudName + '/auto/upload',
    { method: 'POST', body: fd }
  );
  if (!res.ok) throw new Error('Cloudinary upload failed: ' + res.status);
  const json = await res.json();
  return json.secure_url;
}

/* Send a notification to Firebase (from invigilator room) */
function sendRoomNotification(roomId, roomName, type, message) {
  if (!isFirebaseReady()) {
    /* Fallback: BroadcastChannel for same-device testing */
    try {
      const bc = new BroadcastChannel('examsuite_notifications');
      bc.postMessage({ roomId, roomName, type, message, ts: Date.now(), id: uid('notif') });
      bc.close();
    } catch(e) {}
    return Promise.resolve();
  }
  const notif = { roomId, roomName, type, message, ts: Date.now(), id: uid('notif'), read: false };
  return window.__fbDB.ref(getFirebasePath() + '/notifications/' + notif.id).set(notif);
}

/* Subscribe to notifications (for coordinator/admin panel) */
function subscribeToNotifications(callback) {
  if (isFirebaseReady()) {
    window.__fbDB.ref(getFirebasePath() + '/notifications').orderByChild('ts').limitToLast(50)
      .on('value', snap => {
        const items = [];
        snap.forEach(child => items.push(child.val()));
        callback(items.reverse());
      });
  } else {
    /* Fallback: BroadcastChannel */
    try {
      const bc = new BroadcastChannel('examsuite_notifications');
      bc.onmessage = e => callback([e.data]);
    } catch(e) {}
  }
}

/* Mark notification as read */
function markNotificationRead(notifId) {
  if (isFirebaseReady()) {
    window.__fbDB.ref('notifications/' + notifId + '/read').set(true);
  }
}

/* Send admin message / broadcast to all rooms */
function sendAdminBroadcast(adminName, message, targetRoomId) {
  const msg = {
    id: uid('msg'),
    from: adminName || 'Admin',
    message,
    targetRoomId: targetRoomId || 'all',
    ts: Date.now(),
    type: 'admin_message',
    read: false
  };
  if (isFirebaseReady()) {
    return window.__fbDB.ref(getFirebasePath() + '/admin_messages/' + msg.id).set(msg);
  } else {
    try {
      const bc = new BroadcastChannel('examsuite_admin_msgs');
      bc.postMessage(msg); bc.close();
    } catch(e) {}
    return Promise.resolve();
  }
}

/* Subscribe to admin messages (for invigilator rooms) */
function subscribeToAdminMessages(roomId, callback) {
  if (isFirebaseReady()) {
    window.__fbDB.ref(getFirebasePath() + '/admin_messages').orderByChild('ts').limitToLast(20)
      .on('value', snap => {
        const items = [];
        snap.forEach(child => {
          const v = child.val();
          if (v.targetRoomId === 'all' || v.targetRoomId === roomId) items.push(v);
        });
        callback(items.reverse());
      });
  } else {
    try {
      const bc = new BroadcastChannel('examsuite_admin_msgs');
      bc.onmessage = e => {
        const v = e.data;
        if (v.targetRoomId === 'all' || v.targetRoomId === roomId) callback([v]);
      };
    } catch(e) {}
  }
}

/* Upload file: tries Firebase Storage first, falls back to Cloudinary, then base64 */
async function uploadFile(file, path) {
  if (isFirebaseReady() && window.__fbStorage) {
    return await uploadToFirebase(file, path);
  }
  const d = getSuiteData();
  if (d.cloudinary?.cloudName && d.cloudinary?.uploadPreset) {
    return await uploadToCloudinary(file, 'examsuite');
  }
  /* Final fallback: base64 inline (stored in localStorage) */
  return new Promise(resolve => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.readAsDataURL(file);
  });
}

/* ============================================================
   FIREBASE INIT — available to ALL tools
   ============================================================ */
function initFirebase(cfg){
  if(!cfg||!cfg.apiKey||!cfg.projectId)return;
  if(window.__fbInitDone)return;
  const urls=[
    'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.0/firebase-database-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.0/firebase-storage-compat.js',
  ];
  let loaded=0;
  urls.forEach(src=>{
    const s=document.createElement('script');
    s.src=src;
    s.onload=()=>{
      loaded++;
      if(loaded===urls.length){
        try{
          if(!firebase.apps.length) firebase.initializeApp(cfg);
          window.__fbInitDone=true;
          window.__fbDB     =firebase.database();
          window.__fbStorage=firebase.storage();
          window.__fbAuth   =firebase.auth();
          console.log('ExamSuite: Firebase initialized ✓');
          /* Fire event so tools can react */
          document.dispatchEvent(new CustomEvent('firebase_ready'));
        }catch(err){ console.error('Firebase init error:',err); }
      }
    };
    s.onerror=()=>{ loaded++; if(loaded===urls.length) console.warn('Some Firebase scripts failed to load'); };
    document.head.appendChild(s);
  });
}

/* Auto-init Firebase from stored config — called by every tool on load */
function autoInitFirebase(onReady){
  const cfg = getFirebaseCfg();
  if(!cfg||!cfg.apiKey){ if(onReady) onReady(false); return; }
  if(window.__fbInitDone){ if(onReady) onReady(true); return; }
  initFirebase(cfg);
  /* Wait for it to be ready */
  const maxWait = 8000, step = 200;
  let elapsed = 0;
  const check = setInterval(()=>{
    elapsed += step;
    if(window.__fbInitDone){
      clearInterval(check);
      if(onReady) onReady(true);
    } else if(elapsed >= maxWait){
      clearInterval(check);
      if(onReady) onReady(false);
    }
  }, step);
}

console.log('ExamSuite shared.js loaded');
