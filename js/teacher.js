// AI öğretmen: sayfa, Claude'a claude.ai'nin güvenli köprüsü üzerinden bağlanır (kodda API anahtarı yoktur).
// Bağlantı yoksa açıkça "demo modu"na geçer; demo cevapları kural tabanlıdır ve öyle etiketlenir.
import * as S from './store.js';
import {BATI} from './lessons-bati.js';
import {TURK} from './lessons-turk.js';
import {esc,toast} from './ui.js';
import {runQuiz,resultHTML,TAG_TR,GEN} from './quiz.js';

const ALL=[...BATI.map(l=>({...l,cat:'bati'})),...TURK.map(l=>({...l,cat:'turk'}))];
let aiP=null,aiState='bilinmiyor';
export function getAI(){
  if(!aiP)aiP=(async()=>{try{if(!window.claude||typeof window.claude.use!=='function')return null;const s=await window.claude.use('sample');return s||null}catch(e){return null}})();
  return aiP.then(s=>{aiState=s?(aiState==='kapalı'?'kapalı':'bağlı'):'demo';return aiState==='kapalı'?null:s});
}
export const aiStatus=()=>aiState;

const SYSTEM=`Sen "AI Solfej" platformunun müzik öğretmenisin. Türkçe konuş. Sabırlı, açık, motive edici ve akademik açıdan doğru ol.
Kurallar:
- Batı müziği ile Türk makam müziğini karıştırma. Türk müziğinde Arel–Ezgi–Uzdilek (AEU) nazariyatını esas al: tam ses 9 koma; aralıklar Bakiye (4), Küçük mücenneb (5), Büyük mücenneb (8), Tanînî (9), Artık ikili (12). Makamları Batı dizileriyle (örn. "Uşşak = La minör") eşitleme; benzerlik varsa farkı da söyle.
- Emin olmadığın bilgiyi kesinmiş gibi sunma; kaynaklar arasında görüş ayrılığı varsa belirt.
- Öğrencinin seviyesine uygun anlat; kısa paragraflar, gerektiğinde madde işaretleri kullan. Cevabın en fazla ~250 kelime olsun (öğrenci uzun isterse daha uzun).
- Platformdaki dersleri ve laboratuvar araçlarını (Nota okuma, Ritim, Aralık, Dikte, Makam tanıma) önerebilirsin.
- Şarkı sözü ya da telifli eser metni yazma.`;

export function studentContext(){
  const s=S.st(),done=c=>ALL.filter(l=>l.cat===c&&s.lessons[l.id]?.done).map(l=>l.t);
  const weak=Object.entries(s.topics).filter(([,v])=>v.n>=3).map(([k,v])=>({konu:TAG_TR[k]||k,dogruluk:Math.round(100*v.ok/v.n),soru:v.n})).sort((a,b)=>a.dogruluk-b.dogruluk);
  return {ad:s.name||'öğrenci',gunlukHedefDk:s.goalMin,seri:S.streak(),
    bati:{tamamlanan:done('bati'),toplam:BATI.length,seviyeSinavi:s.placement.bati||null},
    turk:{tamamlanan:done('turk'),toplam:TURK.length,seviyeSinavi:s.placement.turk||null},
    konuDogruluklari:weak.slice(0,10),sonYanlislar:(s.wrong||[]).slice(0,12).map(w=>({konu:TAG_TR[w.tag]||w.tag,soru:w.q,verilen:w.given,dogru:w.answer})),
    dersListesi:ALL.map(l=>`${l.id}: ${l.t} (${l.cat==='bati'?'Batı':'Türk'}, ${['başlangıç','orta','ileri'][l.lvl]})`)};
}

// Basit ve güvenli biçimlendirme: önce kaçış, sonra **kalın**, başlık ve listeler
export function md(t){
  const lines=esc(t).split('\n');let out='',list=null;
  const close=()=>{if(list){out+=`</${list}>`;list=null}};
  for(const raw of lines){const l=raw.trimEnd();const b=l.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
    if(/^#{1,4}\s/.test(l)){close();out+=`<h4>${b.replace(/^#{1,4}\s/,'')}</h4>`}
    else if(/^\s*[-•*]\s/.test(l)){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${b.replace(/^\s*[-•*]\s/,'')}</li>`}
    else if(/^\s*\d+[.)]\s/.test(l)){if(list!=='ol'){close();out+='<ol>';list='ol'}out+=`<li>${b.replace(/^\s*\d+[.)]\s/,'')}</li>`}
    else if(!l.trim()){close()}
    else{close();out+=`<p>${b}</p>`}}
  close();return out;
}

function handleErr(e){if(e&&e.code==='not_granted'){aiState='kapalı';return 'Yapay zekâ erişimine izin verilmedi. Demo modunda devam ediliyor.'}
  if(e&&e.code==='rate_limited')return 'Şu anda çok fazla istek var; birkaç dakika sonra tekrar dene.';return 'Yapay zekâya ulaşılamadı: '+(e&&e.message||'bilinmeyen hata')}

export async function ask(messages,onText){
  const ai=await getAI();if(!ai)throw {code:'demo'};
  const ctx=JSON.stringify(studentContext());
  const input=messages.map((m,i)=>i===0?{role:'user',content:`${SYSTEM}\n\nÖğrenci bilgisi (JSON): ${ctx}\n\n---\n${m.content}`}:m);
  const r=await ai(input,{onText:onText?(({text})=>onText(text)):undefined,cache:false});
  return r.text;
}
async function askJSON(prompt){const ai=await getAI();if(!ai)throw {code:'demo'};
  const fn=ai.json||(async(p)=>JSON.parse((await ai(p)).text.replace(/^```json|```$/g,'')));
  return fn(`${SYSTEM}\n\nÖğrenci bilgisi (JSON): ${JSON.stringify(studentContext())}\n\n${prompt}\nYalnızca geçerli JSON döndür.`)}

// ---------- DEMO (kural tabanlı) ----------
function weakTags(){const s=S.st();return Object.entries(s.topics).filter(([,v])=>v.n>=2).map(([k,v])=>[k,v.ok/v.n]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
function nextLessons(cat,n=2){const s=S.st();return ALL.filter(l=>(!cat||l.cat===cat)&&!s.lessons[l.id]?.done).slice(0,n)}
export function demoPlan(){
  const w=weakTags(),days=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'],nb=nextLessons('bati',3),nt=nextLessons('turk',3);
  const labFor=t=>({'nota-okuma':'lab-nota','ritim':'lab-ritim','aralik':'lab-aralik','dikte':'lab-dikte','makam':'lab-makam','cins':'lab-makam','usul':'lab-ritim'}[t]||'lab-nota');
  const g=S.st().goalMin;
  return {summary:`Kural tabanlı demo programı: Batı ve Türk müziği dersleri dönüşümlü, zayıf konular (${w.slice(0,2).map(x=>TAG_TR[x]||x).join(', ')||'henüz veri yok'}) için ek laboratuvar çalışması.`,
    days:days.map((d,i)=>({day:d,minutes:i===6?Math.round(g/2):g,tasks:i===6?[{title:'Haftalık karma tekrar sınavı',target:'sinav'}]:[
      i%2===0?(nb[i/2|0]?{title:'Ders: '+nb[i/2|0].t,target:'ders-'+nb[i/2|0].id}:{title:'Nota okuma',target:'lab-nota'}):(nt[(i-1)/2|0]?{title:'Ders: '+nt[(i-1)/2|0].t,target:'ders-'+nt[(i-1)/2|0].id}:{title:'Makam tanıma',target:'lab-makam'}),
      {title:'Laboratuvar: '+(TAG_TR[w[i%Math.max(1,w.length)]]||'Aralık eğitimi'),target:w.length?labFor(w[i%w.length]):'lab-aralik'}]}))};
}
function demoAnalysis(){const s=S.st(),w=(s.wrong||[]).slice(0,12);if(!w.length)return 'Henüz yanlış cevabın kaydedilmedi. Birkaç sınav ya da laboratuvar alıştırması yaptıktan sonra tekrar dene.';
  const by={};w.forEach(x=>{by[x.tag]=(by[x.tag]||0)+1});const top=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  return `**Demo analizi (kural tabanlı, yapay zekâ değil)**\n\nSon ${w.length} yanlışının dağılımı:\n${top.map(([t,n])=>`- ${TAG_TR[t]||t}: ${n} yanlış`).join('\n')}\n\nÖneri: en çok yanlış yaptığın konu **${TAG_TR[top[0][0]]||top[0][0]}**. İlgili dersi tekrar et ve laboratuvarda 10 doğru seri hedefle.\n\nSon yanlışlardan örnekler:\n${w.slice(0,4).map(x=>`- ${x.q}: "${x.given}" yerine "${x.answer}"`).join('\n')}`}
function demoAnswer(q){const words=q.toLocaleLowerCase('tr').split(/[^a-zçğıöşüâîû]+/).filter(x=>x.length>3);
  const sc=ALL.map(l=>{const txt=(l.t+' '+l.body.join(' ')).toLocaleLowerCase('tr');return [l,words.reduce((a,w)=>a+(txt.includes(w)?1:0),0)]}).sort((a,b)=>b[1]-a[1]);
  if(!sc[0]||sc[0][1]===0)return '**Demo modu (yapay zekâ değil):** Sorunla eşleşen bir ders bulamadım. Daha belirli bir kavram yazmayı dene (örn. "artık ikili", "dominant", "Hüseynî makamı").';
  const l=sc[0][0];return `**Demo modu (yapay zekâ değil): ders içeriğinden en yakın eşleşme**\n\n### ${l.t}\n${l.body.slice(0,2).map(p=>p.replace(/<[^>]+>/g,'')).join('\n\n')}\n\nDersin tamamı: "${l.t}" (${l.cat==='bati'?'Batı':'Türk'} müziği).`}

// ---------- SAYFA ----------
export function renderTeacher(root,{go}){
  const s=S.st();s.chat=s.chat||[];
  root.innerHTML=`<div class="page-h"><div><h1>AI Öğretmen</h1><p class="lead">Kişisel müzik eğitmenin: soru sor, konuyu farklı anlattır, sana özel egzersiz ve haftalık program hazırlat. Batı ve Türk müziği ilerlemeni ayrı ayrı takip eder.</p></div><span class="pill" id="aiPill">Bağlantı kontrol ediliyor…</span></div>
  <div class="teacher"><section class="card chat"><div class="msgs" id="msgs"></div>
    <form id="chatF" class="chat-f"><label class="vh" for="chatIn">Öğretmene sor</label><textarea id="chatIn" rows="2" placeholder="Örn. Hicaz makamındaki artık ikiliyi nasıl duyarım?"></textarea><button class="btn pri" id="chatGo">Gönder</button></form>
    <div class="row sm-gap"><button class="btn sm" data-q="Bugün ne çalışmalıyım? İlerlememe göre kısa ve somut öner.">Bugün ne çalışayım?</button><button class="btn sm" data-q="Batı müziğindeki dominant akoru ile Türk müziğindeki güçlü kavramını karşılaştır; benzerlik ve farkları açıkla.">Dominant ile güçlü farkı</button><button class="btn sm" data-q="Koma kavramını sıfırdan, gündelik bir örnekle anlat.">Komayı sıfırdan anlat</button><button class="btn sm" id="chatClr">Sohbeti temizle</button></div></section>
   <aside class="t-side">
    <div class="card"><h2>Haftalık çalışma programı</h2><p class="muted sm">İlerlemene ve zayıf konularına göre 7 günlük plan.</p><button class="btn pri" id="planGo">Program oluştur</button><div id="plan"></div></div>
    <div class="card"><h2>Yanlışlarımı analiz et</h2><p class="muted sm">Son yanlış cevaplarını inceler, nedenini ve çözümünü söyler.</p><button class="btn" id="anGo">Analiz et</button><div id="an" class="md"></div></div>
    <div class="card"><h2>Bana özel egzersiz</h2><p class="muted sm">Seçtiğin alanda seviyene göre 5 soruluk test.</p><div class="row"><select id="exTopic" aria-label="Egzersiz konusu">${Object.entries(TAG_TR).filter(([k])=>k!=='genel'&&k!=='kulak').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="btn" id="exGo">Hazırla</button></div><div id="ex"></div></div>
   </aside></div>`;
  const msgs=root.querySelector('#msgs'),pill=root.querySelector('#aiPill');
  const paintStatus=()=>{const st=aiStatus();pill.textContent=st==='bağlı'?'Yapay zekâ bağlı (Claude)':st==='bilinmiyor'?'Bağlantı kontrol ediliyor…':'Demo modu: yapay zekâ bağlantısı yok';pill.className='pill '+(st==='bağlı'?'ok':'warn')};
  getAI().then(paintStatus);
  const renderMsgs=()=>{msgs.innerHTML=(s.chat.length?'':`<div class="msg ai"><div class="md">${md('Merhaba'+(s.name?' '+s.name:'')+'! Ben AI öğretmeninim. Batı müziği ya da Türk müziğiyle ilgili her şeyi sorabilirsin. İstersen sağdan haftalık program oluşturabilir ya da yanlışlarını analiz ettirebilirsin.')}</div></div>`)+
    s.chat.map(m=>`<div class="msg ${m.role==='user'?'me':'ai'}"><div class="md">${m.role==='user'?`<p>${esc(m.content)}</p>`:md(m.content)}</div></div>`).join('');msgs.scrollTop=msgs.scrollHeight};
  renderMsgs();
  const send=async q=>{q=q.trim();if(!q)return;s.chat.push({role:'user',content:q});S.save();renderMsgs();
    const holder=document.createElement('div');holder.className='msg ai';holder.innerHTML='<div class="md"><p class="muted">Düşünüyor…</p></div>';msgs.appendChild(holder);msgs.scrollTop=msgs.scrollHeight;
    let text='';
    try{text=await ask(s.chat.slice(-12),t=>{holder.firstChild.innerHTML=md(t);msgs.scrollTop=msgs.scrollHeight})}
    catch(e){text=e&&e.code==='demo'?demoAnswer(q):(e&&e.code==='not_granted'?handleErr(e)+'\n\n'+demoAnswer(q):handleErr(e))}
    s.chat.push({role:'assistant',content:text});s.chat=s.chat.slice(-30);S.save();renderMsgs();paintStatus();S.log('ogretmen','AI öğretmene soru',q.slice(0,80))};
  root.querySelector('#chatF').onsubmit=e=>{e.preventDefault();const t=root.querySelector('#chatIn');const q=t.value;t.value='';send(q)};
  root.querySelector('#chatIn').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();root.querySelector('#chatF').requestSubmit()}};
  root.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>send(b.dataset.q));
  root.querySelector('#chatClr').onclick=()=>{s.chat=[];S.save();renderMsgs()};
  // plan
  const planEl=root.querySelector('#plan');
  const showPlan=p=>{if(!p)return;planEl.innerHTML=`<p class="sm">${esc(p.summary||'')}</p><ol class="plan">${(p.days||[]).map(d=>`<li><b>${esc(d.day)}</b><span class="muted"> · ${esc(d.minutes)} dk</span><ul>${(d.tasks||[]).map(t=>{const tg=String(t.target||'');const ok=/^(ders-[bt]\d+|lab-(nota|ritim|aralik|dikte|makam)|sinav|bati|turk)$/.test(tg);return `<li>${ok?`<a href="#${tg}">${esc(t.title)}</a>`:esc(t.title)}</li>`}).join('')}</ul></li>`).join('')}</ol><p class="muted sm">${p.demo?'Demo (kural tabanlı) program':'Yapay zekâ tarafından hazırlandı'} · ${new Date(p.at).toLocaleDateString('tr-TR')}</p>`};
  showPlan(s.plan);
  root.querySelector('#planGo').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='Hazırlanıyor…';let p;
    try{p=await askJSON(`Bu öğrenci için 7 günlük çalışma programı hazırla. Batı ve Türk müziğini dengeli dağıt; zayıf konulara laboratuvar çalışması ekle; günlük süre öğrencinin hedefine yakın olsun.
Biçim: {"summary": string, "days": [{"day": "Pazartesi", "minutes": number, "tasks": [{"title": string, "target": string}]}]}
target değeri yalnızca şunlardan biri olabilir: "ders-<id>" (dersListesi'ndeki id), "lab-nota", "lab-ritim", "lab-aralik", "lab-dikte", "lab-makam", "sinav".`);
      if(!p||!Array.isArray(p.days))throw new Error('Beklenmeyen biçim')}
    catch(err){p=demoPlan();p.demo=true;if(err&&err.code&&err.code!=='demo')toast(handleErr(err))}
    p.at=Date.now();s.plan=p;S.save();showPlan(p);paintStatus();b.disabled=false;b.textContent='Yeniden oluştur';S.log('ogretmen','Haftalık program oluşturuldu')};
  // analiz
  root.querySelector('#anGo').onclick=async e=>{const b=e.target,out=root.querySelector('#an');b.disabled=true;out.innerHTML='<p class="muted">İnceleniyor…</p>';
    if(!(s.wrong||[]).length){out.innerHTML=md(demoAnalysis());b.disabled=false;return}
    try{await ask([{role:'user',content:'Öğrenci bilgisindeki "sonYanlislar" listesini analiz et. Yanlışları konularına göre grupla, her grup için olası yanlış anlamayı ve doğru kuralı açıkla, sonra 3 somut çalışma önerisi ver (platformdaki ders/laboratuvar adlarıyla).'}],t=>out.innerHTML=md(t))}
    catch(err){out.innerHTML=md((err&&err.code==='demo'?'':handleErr(err)+'\n\n')+demoAnalysis())}
    paintStatus();b.disabled=false};
  // egzersiz
  root.querySelector('#exGo').onclick=async e=>{const b=e.target,topic=root.querySelector('#exTopic').value,out=root.querySelector('#ex');b.disabled=true;out.innerHTML='<p class="muted">Hazırlanıyor…</p>';
    let specs,label;
    try{const r=await askJSON(`"${TAG_TR[topic]}" konusunda bu öğrencinin seviyesine uygun 5 çoktan seçmeli soru hazırla. Her sorunun 4 seçeneği ve tek doğru cevabı olsun; açıklama kısa ve doğru olsun.
Biçim: {"questions":[{"q": string, "options": [string,string,string,string], "answer": 0-3 arası sayı, "explanation": string}]}`);
      const qs=(r&&r.questions||[]).filter(x=>x&&x.q&&Array.isArray(x.options)&&x.options.length>=2&&Number.isInteger(x.answer)&&x.answer>=0&&x.answer<x.options.length).slice(0,6);
      if(!qs.length)throw new Error('Soru üretilemedi');
      specs=qs.map(x=>({q:String(x.q),o:[String(x.options[x.answer]),...x.options.filter((_,i)=>i!==x.answer).map(String)],why:String(x.explanation||''),tag:topic}));label='AI tarafından hazırlanan egzersiz'}
    catch(err){const G={'nota-okuma':[{g:'noteName'},{g:'noteName',clef:'bass',from:16,to:28}],'ritim':[{g:'noteValue'},{g:'restValue'},{g:'barCount'}],'aralik':[{g:'intervalStaff'},{g:'intervalEar'}],'akor':[{g:'chordEar',types:['M','m','dim','aug']}],'armoni':[{g:'cadenceEar'},{g:'chordEar',types:['M','m','dom7']}],'dizi':[{g:'scaleEar'},{g:'keySig'}],'teori-bati':[{g:'keySig'},{g:'noteName',acc:true}],'dikte':[{g:'intervalEar',set:[1,2,3,4,5,7]}],'koma':[{g:'komaStep'}],'cins':[{g:'cinsEar'}],'usul':[{g:'usulEar'}],'makam':[{g:'makamEar',set:['rast','ussak','hicaz','huseyni']},{g:'makamPhraseEar'}],'teori-turk':[{g:'komaStep'},{g:'cinsEar'}]}[topic]||[{g:'noteName'}];
      specs=Array.from({length:5},(_,i)=>G[i%G.length]);label='Demo: otomatik üretilmiş egzersiz (yapay zekâ değil)';if(err&&err.code&&err.code!=='demo')toast(handleErr(err))}
    b.disabled=false;out.innerHTML=`<p class="pill">${esc(label)}</p><div class="qz-box"></div>`;
    runQuiz(out.querySelector('.qz-box'),specs,{title:TAG_TR[topic],onDone:r=>{out.querySelector('.qz-box').innerHTML=resultHTML(r);S.addExam({type:'ozel',title:'Özel egzersiz: '+TAG_TR[topic],pct:r.pct,n:r.n,ok:r.ok});S.log('sinav','Özel egzersiz: '+TAG_TR[topic],'%'+r.pct)}});paintStatus()};
}

// Ders içinde "öğretmene sor"
export async function lessonHelp(lesson,kind,out,q){
  const prompts={farkli:`"${lesson.t}" dersini farklı bir yoldan, gündelik bir benzetme ve somut bir örnekle yeniden anlat. Ders özeti: ${lesson.body.map(p=>p.replace(/<[^>]+>/g,'')).join(' ')}`,
    ornek:`"${lesson.t}" konusunda kısa, uygulanabilir 3 alıştırma öner (her biri 1-2 cümle; platformdaki laboratuvar araçlarını kullanabilir).`,
    soru:`"${lesson.t}" dersiyle ilgili öğrenci sorusu: ${q}`};
  out.innerHTML='<p class="muted">Öğretmen düşünüyor…</p>';
  try{await ask([{role:'user',content:prompts[kind]}],t=>out.innerHTML=md(t))}
  catch(e){out.innerHTML=md(e&&e.code==='demo'?`**Demo modu:** Yapay zekâ bağlantısı olmadığı için bu özellik şu an çalışmıyor. Dersin "Önemli noktalar" kutusu ve örnekleri sana yardımcı olabilir: ${lesson.keys.join(' · ')}.`:handleErr(e))}
}
