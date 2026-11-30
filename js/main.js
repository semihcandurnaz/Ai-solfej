// AI Solfej – uygulama kabuğu, yönlendirme ve sayfalar
import * as S from './store.js';
import {BATI} from './lessons-bati.js';
import {TURK} from './lessons-turk.js';
import {stopAll,clearHooks,audioOK} from './audio.js';
import {renderExample} from './examples.js';
import {runQuiz,resultHTML,TAG_TR} from './quiz.js';
import {renderLab,TOOLS,preset} from './lab.js';
import {renderTeacher,lessonHelp,getAI,aiStatus} from './teacher.js';
import {esc,ring,fmtMin,fmtDate,fmtTime,toast,shuffle,pick,segHTML,bindSeg} from './ui.js';

const CAT={bati:{n:'Batı müziği',list:BATI},turk:{n:'Türk müziği',list:TURK}};
const ALL=[...BATI.map(l=>(l.cat='bati',l)),...TURK.map(l=>(l.cat='turk',l))];
const LV=['Başlangıç','Orta','İleri'];
const byId=id=>ALL.find(l=>l.id===id);
const specLesson=new WeakMap();ALL.forEach(l=>l.quiz.forEach(q=>specLesson.set(q,l)));
const lessonOf=spec=>specLesson.get(spec)||null;
const isDone=l=>!!S.st().lessons[l.id]?.done;
const catPct=c=>Math.round(100*CAT[c].list.filter(isDone).length/CAT[c].list.length);
function levelOf(c){const L=CAT[c].list;for(let v=0;v<3;v++){const ls=L.filter(l=>l.lvl===v);if(ls.some(l=>!isDone(l)))return v}return 3}
const levelName=v=>v>=3?'Tamamlandı':LV[v];
function nextLesson(cat){const s=S.st(),cur=s.cur&&byId(s.cur);if(cur&&!isDone(cur)&&(!cat||cur.cat===cat))return cur;
  const pool=cat?CAT[cat].list:ALL;const pl=cat&&s.placement[cat];const start=pl?pl.level:0;return pool.find(l=>!isDone(l)&&l.lvl>=start)||pool.find(l=>!isDone(l))||null}

const ICON={panel:'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10',bati:'M9 18V5l12-2v13M9 9l12-2M6 21a3 3 0 100-6 3 3 0 000 6zm12-2a3 3 0 100-6 3 3 0 000 6z',turk:'M12 3c3 4 3 14 0 18M12 3c-3 4-3 14 0 18M4 12h16M5 7h14M5 17h14',
  lab:'M9 3h6M10 3v6L4 19a2 2 0 002 3h12a2 2 0 002-3l-6-10V3M7 14h10',sinav:'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9',ogretmen:'M4 5h16v11H8l-4 4V5zM8 9h8M8 12h5',ilerleme:'M4 20V10M10 20V4M16 20v-7M22 20H2'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const NAV=[['panel','Panel'],['bati','Batı müziği'],['turk','Türk müziği'],['lab','Solfej laboratuvarı'],['sinav','Sınavlar'],['ogretmen','AI öğretmen'],['ilerleme','İlerleme']];

document.getElementById('app').innerHTML=`<aside class="side"><a class="brand" href="#panel"><span class="logo">𝄞</span><span>AI Solfej<small>müzik eğitim platformu</small></span></a>
  <nav class="nav" aria-label="Ana menü">${NAV.map(([k,t])=>`<a href="#${k}" data-v="${k}">${ic(k)}<span>${t}</span></a>`).join('')}</nav>
  <div class="side-foot"><div class="sf-row"><span>Bugün</span><b id="sfMin">0 dk</b></div><div class="pbar"><i id="sfBar"></i></div><div class="sf-row"><span>Seri</span><b id="sfStreak">0 gün</b></div></div><p class="credit">Yapımcı: <b>Semih Can Durnaz</b></p></aside>
  <main id="main" tabindex="-1"></main>`;
const main=document.getElementById('main');
function side(){const t=S.today(),g=S.st().goalMin;document.getElementById('sfMin').textContent=`${Math.round(t.sec/60)} / ${g} dk`;document.getElementById('sfBar').style.width=Math.min(100,100*t.sec/60/g)+'%';document.getElementById('sfStreak').textContent=S.streak()+' gün'}
setInterval(side,15000);

// ---------------- PANEL ----------------
function panel(){
  const s=S.st(),t=S.today(),g=s.goalMin,mins=t.sec/60,done=ALL.filter(isDone).length,wk=S.week(),maxW=Math.max(g,...wk.map(d=>d.sec/60));
  const nl=nextLesson(),last=s.last&&byId(s.last.id),DN=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const tx=todayExercise();
  main.innerHTML=`<div class="hello"><div><p class="muted">${new Date().toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Merhaba${s.name?', '+esc(s.name):''}, bugün müzik öğrenmeye hazır mısın?</h1></div>
     ${nl?`<a class="btn pri lg" href="#ders-${nl.id}">Öğrenmeye devam et<span class="sub-l">${esc(nl.t)}</span></a>`:'<a class="btn pri lg" href="#sinav">Kendini sına</a>'}</div>
   ${s.name?'':`<form class="card name-card" id="nameF"><label for="nameIn"><b>Sana nasıl hitap edelim?</b> <span class="muted">Adın yalnızca bu tarayıcıda saklanır.</span></label><div class="row"><input id="nameIn" maxlength="30" autocomplete="given-name" placeholder="Adın"><button class="btn pri">Kaydet</button></div></form>`}
   <div class="dash">
    <section class="card d-goal"><h2>Günlük hedef</h2><div class="goal">${ring(100*mins/g,118,12,'var(--purple)',`${Math.round(mins)}/${g}`)}<div><p class="big-n">${mins>=g?'Hedef tamam!':`${Math.max(0,Math.ceil(g-mins))} dk kaldı`}</p><p class="muted sm">Aktif çalışma süresi otomatik ölçülür.</p>${'<div class="row"><span class="setl">Hedef (dk)</span>'+segHTML('goalSeg',[[10,'10'],[15,'15'],[20,'20'],[30,'30']],g)+'</div>'}</div></div></section>
    <section class="card d-streak"><h2>Çalışma serisi</h2><p class="big-n">${S.streak()} <span>gün</span></p><div class="days">${wk.map(d=>{const dt=new Date(d.k+'T12:00');const on=d.sec>=60||d.ans>0;return `<span class="${on?'on':''}" title="${d.k}"><i></i>${DN[dt.getDay()]}</span>`}).join('')}</div></section>
    <section class="card d-prog"><h2>Genel ilerleme</h2><div class="goal">${ring(100*done/ALL.length,118,12,'var(--navy2)')}<div><p class="big-n">${done} <span>/ ${ALL.length} ders</span></p><p class="muted sm">Sınav başarı ortalaması: <b>${examAvg()}</b></p></div></div></section>
    <section class="card d-last"><h2>Son tamamlanan ders</h2>${last?`<p class="big-t">${esc(last.t)}</p><p class="muted sm">${CAT[last.cat].n} · ${LV[last.lvl]} · ${fmtDate(s.last.at)} · en iyi %${s.lessons[last.id].best}</p><a class="btn sm" href="#ders-${last.id}">Tekrar et</a>`:'<p class="muted">Henüz tamamlanmış ders yok. Bir dersin mini sınavında %60 ve üzeri alınca ders tamamlanır.</p>'}</section>
    ${['bati','turk'].map(c=>{const v=levelOf(c);return `<section class="card d-lvl"><div class="lvl-h"><h2>${CAT[c].n}</h2><span class="pill">${levelName(v)}</span></div>
      ${[0,1,2].map(l=>{const ls=CAT[c].list.filter(x=>x.lvl===l),d=ls.filter(isDone).length;return `<div class="lv-row"><span>${LV[l]}</span><div class="pbar"><i style="width:${100*d/ls.length}%"></i></div><b>${d}/${ls.length}</b></div>`}).join('')}
      <a class="btn sm" href="#${c}">Derslere git</a></section>`}).join('')}
    <section class="card d-today"><h2>Bugünün egzersizi</h2><p class="big-t">${esc(tx.t)}</p><p class="muted sm">${esc(tx.d)}</p><a class="btn pri" href="#lab-${tx.tool}" id="txGo">Başla</a></section>
    <section class="card d-week"><h2>Bu hafta</h2><div class="wbars">${wk.map(d=>{const m=d.sec/60,dt=new Date(d.k+'T12:00');return `<div class="wb"><span class="wv">${Math.round(m)}</span><i style="height:${Math.max(2,100*m/maxW)}%" class="${m>=g?'ok':''}"></i><span>${DN[dt.getDay()]}</span></div>`}).join('')}</div><p class="muted sm">dakika · mor çubuk: günlük hedefe ulaşılan gün</p></section>
   </div>`;
  bindSeg(main,'goalSeg',v=>{s.goalMin=+v;S.save();panel();side()});
  const nf=main.querySelector('#nameF');if(nf)nf.onsubmit=e=>{e.preventDefault();const v=main.querySelector('#nameIn').value.trim();if(v){s.name=v;S.save();panel()}};
  main.querySelector('#txGo').onclick=()=>Object.assign(preset,tx.preset||{});
}
function examAvg(){const e=S.st().exams;return e.length?'%'+Math.round(e.reduce((a,x)=>a+x.pct,0)/e.length):'henüz sınav yok'}
function todayExercise(){const s=S.st(),w=Object.entries(s.topics).filter(([,v])=>v.n>=4).map(([k,v])=>[k,v.ok/v.n]).sort((a,b)=>a[1]-b[1])[0];
  const map={'nota-okuma':'nota','ritim':'ritim','aralik':'aralik','dikte':'dikte','makam':'makam','cins':'makam','usul':'ritim','akor':'aralik','dizi':'aralik'};
  if(w&&w[1]<.8&&map[w[0]]){const tool=map[w[0]],T=TOOLS.find(x=>x.id===tool);return{tool,t:T.t+': zayıf noktanı güçlendir',d:`${TAG_TR[w[0]]} konusunda doğruluk oranın %${Math.round(100*w[1])}. Bugün bu araçta 10 doğru seri hedefle.`}}
  const d=new Date(),i=(d.getFullYear()*372+d.getMonth()*31+d.getDate())%TOOLS.length,T=TOOLS[i];
  const goals={nota:'Üst üste 10 doğru yaparak bir üst seviyeye çık.',ritim:'Üç farklı ritim kalıbını %80 isabetle tekrar et.',aralik:'Başlangıç setinde 15 aralık tanı.',dikte:'Dört notalık 3 dikteyi hatasız yaz.',makam:'Rast, Uşşak ve Hicaz\'ı dizilerinden 10 kez ayırt et.'};
  return{tool:T.id,t:T.t,d:goals[T.id]}}

// ---------------- MODÜL SAYFASI ----------------
function modul(c){
  const C=CAT[c],s=S.st(),pl=s.placement[c],nl=nextLesson(c);
  main.innerHTML=`<div class="page-h"><div><h1>${C.n}</h1><p class="lead">${c==='bati'?'Nota okumadan armoniye, porte ve tonal sistem üzerine kurulu eğitim yolu.':'Arel–Ezgi–Uzdilek nazariyatına göre perde, koma, cins, makam ve usul eğitimi. Batı teorisiyle karıştırılmadan ele alınır.'}</p></div>
    <div class="mod-ring">${ring(catPct(c),92,10,c==='bati'?'var(--navy2)':'var(--purple)')}<div><b>${C.list.filter(isDone).length}/${C.list.length}</b><span class="muted sm">ders tamamlandı</span></div></div></div>
   ${pl?`<div class="note-bar">Seviye belirleme sınavına göre önerilen başlangıç: <b>${esc(LV[pl.level]||'İleri tamamlandı')}</b> (${fmtDate(pl.at)}). <a href="#sinav">Yeniden gir</a></div>`:`<div class="note-bar">Nereden başlayacağını bilmiyor musun? <a href="#sinav">Seviye belirleme sınavına</a> gir.</div>`}
   ${[0,1,2].map(v=>`<section class="lvl-sec"><h2>${LV[v]}</h2><div class="lessons">${C.list.filter(l=>l.lvl===v).map(l=>{const L=s.lessons[l.id];const st=L?.done?'done':L?'started':'';
     return `<a class="lcard ${st} ${nl&&nl.id===l.id?'next':''}" href="#ders-${l.id}"><span class="ln">${C.list.indexOf(l)+1}</span><span class="lt"><b>${esc(l.t)}</b><small>${esc(l.sum)}</small></span><span class="ls">${L?.done?`✓ %${L.best}`:L?.attempts?`%${L.best}`:nl&&nl.id===l.id?'Sıradaki':''}</span></a>`}).join('')}</div></section>`).join('')}`;
}

// ---------------- DERS ----------------
function ders(id){
  const l=byId(id);if(!l){main.innerHTML='<p>Ders bulunamadı. <a href="#panel">Panele dön</a></p>';return}
  S.visitLesson(id);const C=CAT[l.cat],idx=C.list.indexOf(l),prev=C.list[idx-1],next=C.list[idx+1],L=S.st().lessons[id];
  main.innerHTML=`<div class="crumb"><a href="#${l.cat}">${C.n}</a><span>›</span><span>${LV[l.lvl]}</span><span>›</span><span>Ders ${idx+1}/${C.list.length}</span></div>
   <div class="page-h"><div><h1>${esc(l.t)}</h1><p class="lead">${esc(l.sum)}</p></div>${L?.done?`<span class="pill ok">Tamamlandı · en iyi %${L.best}</span>`:''}</div>
   <div class="lesson">
    <article class="card prose">${l.body.map(p=>`<p>${p}</p>`).join('')}</article>
    <aside class="card keys"><h2>Önemli noktalar</h2><ul>${l.keys.map(k=>`<li>${esc(k)}</li>`).join('')}</ul></aside>
   </div>
   <section class="card"><h2>Dinle ve dene</h2><div class="exs" id="exs"></div></section>
   <section class="card ask"><h2>Öğretmene sor</h2><div class="row"><button class="btn" data-k="farkli">Bu konuyu farklı anlat</button><button class="btn" data-k="ornek">Bana alıştırma öner</button></div>
    <form class="row ask-f" id="askF"><label class="vh" for="askIn">Bu dersle ilgili soru</label><input id="askIn" placeholder="Bu dersle ilgili sorunu yaz"><button class="btn pri">Sor</button></form><div class="md" id="askOut"></div><p class="muted sm" id="aiNote"></p></section>
   <section class="card quizc" id="quizc"><div class="qz-intro"><div><h2>Mini sınav</h2><p class="muted">${l.quiz.length} soru · geçmek için %60. Geçince ders tamamlanır.</p></div><button class="btn pri" id="qStart">Mini sınavı başlat</button></div><div id="qBox"></div></section>
   <nav class="pn">${prev?`<a class="btn" href="#ders-${prev.id}">← ${esc(prev.t)}</a>`:'<span></span>'}${next?`<a class="btn" href="#ders-${next.id}">${esc(next.t)} →</a>`:`<a class="btn" href="#${l.cat}">Tüm dersler</a>`}</nav>`;
  const exs=main.querySelector('#exs');l.ex.forEach(x=>exs.appendChild(renderExample(x)));
  const out=main.querySelector('#askOut');
  main.querySelectorAll('.ask [data-k]').forEach(b=>b.onclick=()=>lessonHelp(l,b.dataset.k,out));
  main.querySelector('#askF').onsubmit=e=>{e.preventDefault();const q=main.querySelector('#askIn').value.trim();if(q)lessonHelp(l,'soru',out,q)};
  getAI().then(()=>{const n=main.querySelector('#aiNote');if(n)n.textContent=aiStatus()==='bağlı'?'Cevaplar Claude tarafından üretilir; önemli bilgileri ders içeriğiyle karşılaştır.':'Demo modu: yapay zekâ bağlantısı yok, bu bölüm sınırlı çalışır.'});
  const start=()=>{const box=main.querySelector('#qBox');main.querySelector('.qz-intro').hidden=true;
    runQuiz(box,shuffle(l.quiz),{title:l.t,lessonOf,onDone:r=>{const pass=r.pct>=60;S.lessonResult(l.id,l.t,r.pct,pass);S.addExam({type:'ders',title:l.t,pct:r.pct,n:r.n,ok:r.ok,cat:l.cat});S.log('ders',(pass?'Ders tamamlandı: ':'Mini sınav: ')+l.t,'%'+r.pct);side();
      box.innerHTML=resultHTML(r,{again:`<div class="row"><button class="btn" id="qAgain">Tekrar çöz</button>${pass&&next?`<a class="btn pri" href="#ders-${next.id}">Sonraki ders: ${esc(next.t)}</a>`:''}</div>`});
      box.querySelector('#qAgain').onclick=start;box.scrollIntoView({behavior:'smooth',block:'start'})}})};
  main.querySelector('#qStart').onclick=start;
}

// ---------------- SINAVLAR ----------------
function sinav(){
  const s=S.st();
  main.innerHTML=`<div class="page-h"><div><h1>Sınavlar</h1><p class="lead">Seviyeni belirle, öğrendiklerini karışık sorularla tekrar et, kulağını test et. Her sınavdan sonra eksik konular ve tekrar etmen gereken dersler gösterilir.</p></div></div>
   <div class="exam-grid" id="eg">
    ${[['bati','Batı müziği seviye belirleme','15 soru · başlangıç, orta ve ileri konulardan'],['turk','Türk müziği seviye belirleme','15 soru · perde, cins, makam, usul'],['karma','Karma tekrar sınavı','10 soru · tamamladığın derslerden ve zayıf konularından'],['kulak','Kulak (işitme) sınavı','8 soru · aralık, akor, dizi, kadans, makam, usul']].map(([k,t,d])=>`<button class="ecard" data-e="${k}"><b>${t}</b><span>${d}</span>${k==='bati'||k==='turk'?s.placement[k]?`<em>Son sonuç: ${esc(LV[s.placement[k].level]||'İleri tamam')}</em>`:'':''}</button>`).join('')}
   </div><section class="card" id="exBox" hidden></section>
   <section class="card"><h2>Sınav geçmişi</h2>${s.exams.length?`<div class="scroll"><table><thead><tr><th>Tarih</th><th>Sınav</th><th class="n">Doğru</th><th class="n">Başarı</th></tr></thead><tbody>${s.exams.slice(0,15).map(e=>`<tr><td>${fmtTime(e.at)}</td><td>${esc(e.title)}</td><td class="n">${e.ok}/${e.n}</td><td class="n"><b class="${e.pct>=60?'ok-t':'bad-t'}">%${e.pct}</b></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Henüz sınav çözmedin.</p>'}</section>`;
  main.querySelector('#eg').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;startExam(b.dataset.e)};
}
function buildExam(kind){
  const s=S.st(),statics=l=>l.quiz.filter(q=>!q.g),gens=l=>l.quiz.filter(q=>q.g);
  if(kind==='bati'||kind==='turk'){const out=[];for(let v=0;v<3;v++){const ls=CAT[kind].list.filter(l=>l.lvl===v);
      const st=shuffle(ls.flatMap(statics)).slice(0,4),gn=shuffle(ls.flatMap(gens)).slice(0,1);out.push(...shuffle([...st,...gn]).slice(0,5).map(q=>(q._lvl=v,q)))}return out}
  if(kind==='kulak')return [{g:'intervalEar',set:[2,3,4,5,7,12]},{g:'chordEar',types:['M','m','dim']},{g:'scaleEar'},{g:'cadenceEar'},{g:'makamEar',set:['rast','ussak','hicaz','kurdi']},{g:'cinsEar'},{g:'usulEar'},{g:'intervalEar',set:[1,6,8,9,10,11]}];
  const done=ALL.filter(isDone),pool=(done.length?done:ALL.filter(l=>l.lvl===0)),weak=Object.entries(s.topics).filter(([,v])=>v.n>=2&&v.ok/v.n<.7).map(([k])=>k);
  const all=pool.flatMap(l=>l.quiz),pri=all.filter(q=>weak.includes(q.tag)||(q.g&&(lessonOf(q)?.tags||[]).some(t=>weak.includes(t))));
  return shuffle([...shuffle(pri).slice(0,5),...shuffle(all)]).filter((q,i,a)=>a.indexOf(q)===i).slice(0,10);
}
function startExam(kind){
  const box=main.querySelector('#exBox'),T={bati:'Batı müziği seviye belirleme',turk:'Türk müziği seviye belirleme',karma:'Karma tekrar sınavı',kulak:'Kulak sınavı'}[kind];
  box.hidden=false;const specs=buildExam(kind);box.innerHTML=`<h2>${T}</h2><div id="exQ"></div>`;box.scrollIntoView({behavior:'smooth',block:'start'});
  runQuiz(box.querySelector('#exQ'),specs,{title:T,lessonOf,onDone:r=>{
    let extra='';
    if(kind==='bati'||kind==='turk'){const per=[0,1,2].map(v=>{const it=r.items.filter((x,i)=>specs[i]._lvl===v);return it.length?it.filter(x=>x.ok).length/it.length:1});
      let lv=per.findIndex(p=>p<.7);if(lv<0)lv=3;S.st().placement[kind]={level:lv,at:Date.now(),per:per.map(p=>Math.round(100*p))};S.save();
      extra=`<div class="note-bar">Seviye sonuçları: ${per.map((p,i)=>`${LV[i]} %${Math.round(100*p)}`).join(' · ')}. Önerilen başlangıç: <b>${esc(LV[lv]||'İleri seviye tamamlandı, serbest tekrar')}</b>. <a href="#${kind}">${CAT[kind].n} derslerine git</a></div>`}
    S.addExam({type:kind,title:T,pct:r.pct,n:r.n,ok:r.ok});S.log('sinav',T,'%'+r.pct);side();
    box.innerHTML=`<h2>${T}</h2>`+resultHTML(r,{again:extra+'<div class="row"><button class="btn" id="exAgain">Yeniden gir</button></div>'});box.querySelector('#exAgain').onclick=()=>startExam(kind)}});
}

// ---------------- İLERLEME ----------------
function ilerleme(){
  const s=S.st(),done=ALL.filter(isDone).length,tot=Object.values(s.days).reduce((a,d)=>a+d.sec,0),wk=S.week().reduce((a,d)=>a+d.sec,0),sp=S.span(14),mx=Math.max(s.goalMin,...sp.map(d=>d.sec/60));
  const ans=Object.values(s.days).reduce((a,d)=>a+d.ans,0),ok=Object.values(s.days).reduce((a,d)=>a+d.ok,0);
  const topics=Object.entries(s.topics).filter(([,v])=>v.n>=3).map(([k,v])=>({k,p:Math.round(100*v.ok/v.n),n:v.n})).sort((a,b)=>b.p-a.p);
  main.innerHTML=`<div class="page-h"><div><h1>Gelişim paneli</h1><p class="lead">Tüm çalışmaların bu tarayıcıda kaydedilir${S.canPersist()?'':' (bu tarayıcıda kalıcı depolama kapalı: sayfa kapanınca veriler silinir)'}.</p></div></div>
   <div class="tiles">${[[done+' / '+ALL.length,'tamamlanan ders'],[fmtMin(S.today().sec),'bugün'],[fmtMin(wk),'bu hafta'],[fmtMin(tot),'toplam çalışma'],[examAvg(),'sınav başarı ortalaması'],[ans?'%'+Math.round(100*ok/ans):'—',`cevap doğruluğu (${ans} cevap)`],[S.streak()+' gün','çalışma serisi']].map(([v,l])=>`<div class="tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
   <section class="card"><h2>Son 14 gün (dakika)</h2><div class="wbars w14">${sp.map(d=>{const m=d.sec/60;return `<div class="wb"><span class="wv">${Math.round(m)||''}</span><i style="height:${Math.max(2,100*m/mx)}%" class="${m>=s.goalMin?'ok':''}"></i><span>${d.k.slice(8)}</span></div>`}).join('')}</div></section>
   <div class="grid2">${['bati','turk'].map(c=>`<section class="card"><h2>${CAT[c].n} ilerlemesi</h2><div class="goal">${ring(catPct(c),96,10,c==='bati'?'var(--navy2)':'var(--purple)')}<div class="grow">${[0,1,2].map(v=>{const ls=CAT[c].list.filter(l=>l.lvl===v),d=ls.filter(isDone).length;return `<div class="lv-row"><span>${LV[v]}</span><div class="pbar"><i style="width:${100*d/ls.length}%"></i></div><b>${d}/${ls.length}</b></div>`}).join('')}</div></div></section>`).join('')}</div>
   <section class="card"><h2>Güçlü ve zayıf konular</h2>${topics.length?`<div class="topics">${topics.map(t=>`<div class="tp"><span>${esc(TAG_TR[t.k]||t.k)}</span><div class="pbar"><i style="width:${t.p}%" class="${t.p>=80?'ok':t.p<60?'bad':''}"></i></div><b>%${t.p}</b><small>${t.n} soru</small></div>`).join('')}</div><p class="muted sm">En az 3 soru cevaplanan konular gösterilir. Yeşil: güçlü (%80+), kırmızı: zayıf (%60 altı).</p>`:'<p class="muted">Konu analizi için birkaç sınav ya da laboratuvar alıştırması yap.</p>'}</section>
   <section class="card"><h2>Öğrenme geçmişi</h2>${s.history.length?`<ul class="hist">${s.history.slice(0,25).map(x=>`<li><span class="muted">${fmtTime(x.at)}</span><b>${esc(x.title)}</b>${x.detail?`<span class="pill">${esc(x.detail)}</span>`:''}</li>`).join('')}</ul>`:'<p class="muted">Henüz kayıt yok.</p>'}</section>
   <section class="card"><h2>Ayarlar</h2><form class="row" id="setF"><label for="setName">Adın</label><input id="setName" value="${esc(s.name)}" maxlength="30"><button class="btn">Kaydet</button></form>
    <div class="row" style="margin-top:12px"><button class="btn danger" id="rst">İlerlemeyi sıfırla</button><span id="rstC" hidden class="row"><span>Tüm ilerleme silinecek. Emin misin?</span><button class="btn danger" id="rstY">Evet, sil</button><button class="btn" id="rstN">Vazgeç</button></span></div></section>`;
  main.querySelector('#setF').onsubmit=e=>{e.preventDefault();s.name=main.querySelector('#setName').value.trim();S.save();toast('Kaydedildi')};
  main.querySelector('#rst').onclick=()=>main.querySelector('#rstC').hidden=false;main.querySelector('#rstN').onclick=()=>main.querySelector('#rstC').hidden=true;
  main.querySelector('#rstY').onclick=()=>{S.reset();location.hash='#panel';location.reload()};
}

// ---------------- YÖNLENDİRME ----------------
function route(){
  stopAll();clearHooks();
  const h=location.hash.slice(1)||'panel';let v=h;
  try{
    if(h.startsWith('ders-')){v=byId(h.slice(5))?.cat||'bati';ders(h.slice(5))}
    else if(h.startsWith('lab')){v='lab';renderLab(main,h.slice(4)||'nota')}
    else if(h==='bati'||h==='turk')modul(h);
    else if(h==='sinav')sinav();
    else if(h==='ogretmen')renderTeacher(main,{});
    else if(h==='ilerleme')ilerleme();
    else{v='panel';panel()}
  }catch(e){console.error(e);main.innerHTML=`<div class="card"><h2>Bir hata oluştu</h2><p>${esc(e.message)}</p><a class="btn" href="#panel">Panele dön</a></div>`}
  document.querySelectorAll('.nav a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(!main.querySelector('.foot'))main.insertAdjacentHTML('beforeend','<footer class="foot">AI Solfej · Yapımcı: <b>Semih Can Durnaz</b></footer>');
  side();window.scrollTo(0,0);
  if(!audioOK())toast('Bu tarayıcı Web Audio desteklemiyor; sesler çalmayabilir.');
}
addEventListener('hashchange',route);
route();
getAI();
