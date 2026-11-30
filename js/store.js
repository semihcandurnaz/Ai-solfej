// Kalıcı kullanıcı verisi (tarayıcıda localStorage). Depolama kapalıysa bellekte çalışır.
const KEY='aisolfej-v1';
const blank=()=>({name:'',goalMin:15,created:Date.now(),days:{},lessons:{},topics:{},exams:[],history:[],lab:{},last:null,placement:{},plan:null,chat:[]});
let S=blank(),persist=true,dirty=false;
try{const raw=localStorage.getItem(KEY);if(raw)S={...blank(),...JSON.parse(raw)}}catch(e){persist=false}
export const canPersist=()=>persist;
export const st=()=>S;
export function save(){dirty=true}
setInterval(flush,2000);
export function flush(){if(!dirty||!persist)return;dirty=false;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){persist=false}}
addEventListener('pagehide',flush);addEventListener('visibilitychange',()=>document.visibilityState==='hidden'&&flush());

export const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const today=()=>S.days[dayKey()]||(S.days[dayKey()]={sec:0,ans:0,ok:0});
const lastDays=n=>Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(n-1-i));return dayKey(d)});
export const week=()=>lastDays(7).map(k=>({k,...(S.days[k]||{sec:0,ans:0,ok:0})}));
export const span=n=>lastDays(n).map(k=>({k,...(S.days[k]||{sec:0,ans:0,ok:0})}));
const active=d=>d&&(d.sec>=60||d.ans>0);
export function streak(){let n=0;const d=new Date();if(!active(S.days[dayKey(d)]))d.setDate(d.getDate()-1);
  while(active(S.days[dayKey(d)])){n++;d.setDate(d.getDate()-1)}return n}

// aktif çalışma süresi: sekme görünür ve son 90 sn içinde etkileşim varsa
let lastAct=Date.now();
['pointerdown','keydown'].forEach(e=>addEventListener(e,()=>lastAct=Date.now(),{passive:true}));
setInterval(()=>{if(document.visibilityState==='visible'&&Date.now()-lastAct<90000){today().sec+=5;save()}},5000);

export function answer(tag,ok,detail){const t=today();t.ans++;if(ok)t.ok++;const tp=S.topics[tag]||(S.topics[tag]={n:0,ok:0});tp.n++;if(ok)tp.ok++;
  if(!ok&&detail){S.wrong=S.wrong||[];S.wrong.unshift({at:Date.now(),tag,...detail});S.wrong.length=Math.min(S.wrong.length,40)}save()}
export function log(kind,title,detail=''){S.history.unshift({at:Date.now(),kind,title,detail});S.history.length=Math.min(S.history.length,200);save()}
export function lessonResult(id,title,pct,passed){const L=S.lessons[id]||(S.lessons[id]={done:false,best:0,attempts:0});L.attempts++;L.best=Math.max(L.best,pct);L.at=Date.now();
  if(passed&&!L.done){L.done=true;S.last={id,title,at:Date.now()}}save()}
export function visitLesson(id){const L=S.lessons[id]||(S.lessons[id]={done:false,best:0,attempts:0});L.seen=Date.now();S.cur=id;save()}
export function labStat(tool,ok){const L=S.lab[tool]||(S.lab[tool]={n:0,ok:0,streak:0,best:0,level:1});L.n++;if(ok){L.ok++;L.streak++;L.best=Math.max(L.best,L.streak)}else L.streak=0;save();return L}
export function addExam(e){S.exams.unshift({at:Date.now(),...e});S.exams.length=Math.min(S.exams.length,50);save()}
export function reset(){S=blank();dirty=true;flush()}
