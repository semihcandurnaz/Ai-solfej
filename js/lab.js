// İnteraktif Solfej Laboratuvarı: nota okuma, ritim, aralık, dikte, makam tanıma
import * as T from './theory.js';
import {tone,chordTone,click,stopAll,later,onStop,metro,ctx,now,playSeq} from './audio.js';
import {staff,keyboard,komaStrip} from './notation.js';
import * as S from './store.js';
import {esc,pick,rand,shuffle,watch,toast,segHTML,bindSeg,segVal} from './ui.js';
import {playPhrase} from './quiz.js';
import {perdeNote} from './examples.js';

const fOf=n=>T.freq(T.midi(n));
const statHTML=L=>`<div class="stats"><div class="stat"><b>${L.n?Math.round(100*L.ok/L.n):0}%</b>doğru</div><div class="stat"><b>${L.n}</b>soru</div><div class="stat"><b>${L.streak}</b>seri</div><div class="stat"><b>${L.best}</b>en iyi</div></div>`;
const labL=tool=>S.st().lab[tool]||{n:0,ok:0,streak:0,best:0,level:1};
const fb=(el,t,c)=>{el.textContent=t;el.className='fb'+(c?' '+c:'')};
export const preset={};

export const TOOLS=[
  {id:'nota',t:'Nota okuma',d:'Portedeki notayı tanı; seviye otomatik artar'},
  {id:'ritim',t:'Ritim',d:'Metronomla dinle, kalıbı tekrar et, isabetini gör'},
  {id:'aralik',t:'Aralık eğitimi',d:'Aralıkları duyarak ve görerek öğren'},
  {id:'dikte',t:'Dikte',d:'Duyduğun ezgiyi notaya dök'},
  {id:'makam',t:'Makam tanıma',d:'Diziyi ya da örnek ezgiyi dinle, makamı bul'}];

export function renderLab(root,tool){
  const cur=TOOLS.find(t=>t.id===tool)||TOOLS[0];
  root.innerHTML=`<div class="page-h"><div><h1>Solfej Laboratuvarı</h1><p class="lead">Teoriyi pratiğe dök. Her araç sonuçlarını ilerleme paneline kaydeder.</p></div></div>
   <nav class="tabs" aria-label="Laboratuvar araçları">${TOOLS.map(t=>`<a href="#lab-${t.id}" ${t.id===cur.id?'aria-current="page"':''}>${t.t}</a>`).join('')}</nav><div id="labBody"></div>`;
  ({nota,ritim,aralik,dikte,makam})[cur.id](root.querySelector('#labBody'));
}

// ---------------- NOTA OKUMA ----------------
const RANGES={treble:[[28,32],[30,38],[25,42],[25,42]],bass:[[21,25],[18,26],[14,30],[14,30]]};
function nota(root){
  const L=labL('nota');let level=preset.level||L.level||1,clefSel=preset.clef||'treble',cur=null,ans=false;for(const k in preset)delete preset[k];
  root.innerHTML=`<div class="card tool"><div class="tool-h"><div class="row">${segHTML('nClef',[['treble','Sol anahtarı'],['bass','Fa anahtarı'],['mix','Karışık']],clefSel)}${segHTML('nLvl',[[1,'Sv. 1'],[2,'Sv. 2'],[3,'Sv. 3'],[4,'Sv. 4 ♯♭']],level)}</div><div id="nSt"></div></div>
    <div class="fig big"><svg id="nSvg" role="img" aria-label="Portede nota"></svg></div><div class="answers" id="nAns"></div><div class="fb" id="nFb" aria-live="polite"></div>
    <div class="bar"><div class="row"><button class="btn" id="nPlay">Notayı çal</button><button class="btn" id="nNext">Atla</button></div><p class="muted sm">Seviye 1: beş nota · 2: porte içi · 3: ek çizgiler · 4: değiştirme işaretleri. Üst üste 10 doğruda bir üst seviyeye geçilir.</p></div></div>`;
  const svg=root.querySelector('#nSvg'),A=root.querySelector('#nAns'),F=root.querySelector('#nFb');
  const draw=()=>cur&&staff(svg,{clef:cur.clef,notes:[{p:cur.n,d:'w'}],hl:ans?{0:'var(--ok)'}:null,labels:ans?()=>T.nameOct(cur.n):null,center:true,maxUnit:3});
  const next=()=>{const clef=clefSel==='mix'?pick(['treble','bass']):clefSel,[a,b]=RANGES[clef][level-1];let s,n;
    do{s=a+rand(b-a+1);n=T.fromStep(s,level===4?pick([-1,0,0,1]):0)}while(cur&&T.eq(n,cur.n));
    cur={n,clef};ans=false;fb(F,'');
    const nm=T.nameTR(n);
    const opts=level===4?shuffle([nm,...shuffle(T.TR.flatMap(x=>[x,x+'♯',x+'♭']).filter(x=>x!==nm)).slice(0,5)]):T.TR;
    A.innerHTML=opts.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('');draw()};
  const stats=()=>root.querySelector('#nSt').innerHTML=statHTML(labL('nota'));
  A.onclick=e=>{const b=e.target.closest('button');if(!b||ans||b.disabled)return;const ok=b.dataset.v===T.nameTR(cur.n);
    const st=S.labStat('nota',ok);S.answer('nota-okuma',ok,ok?null:{q:'Nota okuma',given:b.dataset.v,answer:T.nameOct(cur.n)});
    if(ok){ans=true;b.classList.add('good');fb(F,'Doğru: '+T.nameOct(cur.n),'ok');stopAll();tone(fOf(cur.n),0,.9);draw();
      if(st.streak>0&&st.streak%10===0&&level<4){level++;st.level=level;S.save();toast(`Harika! Seviye ${level}'e geçtin.`);root.querySelectorAll('#nLvl button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v===level))}
      const c=cur;setTimeout(()=>{if(cur===c&&ans)next()},1100)}
    else{b.classList.add('bad');b.disabled=true;fb(F,'Tekrar dene. Sol anahtarında çizgiler: Mi Sol Si Re Fa · Fa anahtarında: Sol Si Re Fa La','no')}
    stats()};
  root.querySelector('#nPlay').onclick=()=>{stopAll();tone(fOf(cur.n),0,1)};root.querySelector('#nNext').onclick=next;
  bindSeg(root,'nClef',v=>{clefSel=v;next()});bindSeg(root,'nLvl',v=>{level=+v;const st=S.st().lab.nota;if(st){st.level=level;S.save()}next()});
  watch(svg,draw);next();stats();
}

// ---------------- RİTİM ----------------
function genRhythm(level,time){
  const bar=time[0]*4/time[1],units=level===1?[['w',4],['h',2],['q',1],['r:q',1],['r:h',2]]:level===2?[['h',2],['q',1],['ee',1],['r:q',1],['h.',3],['q',1]]:[['q.e',2],['eqe',2],['ee',1],['q',1],['r:e e',1],['h',2],['q',1]];
  const out=[];
  for(let m=0;m<2;m++){let left=bar,guard=0;while(left>0&&guard++<50){const c=units.filter(([,b])=>b<=left);const [u,b]=pick(c);out.push(u);left-=b}if(m===0)out.push('|')}
  const str=out.map(u=>u==='|'?'|':u==='ee'?'B4e B4e':u==='q.e'?'B4q. B4e':u==='eqe'?'B4e B4q B4e':u==='r:e e'?'r:e B4e':u.startsWith('r:')?u:'B4'+u).join(' ');
  return T.parseSeq(str);
}
function ritim(root){
  let level=1,time=[4,4],bpm=80,notes=genRhythm(1,time),marks=null,taps=[],rec=null;
  root.innerHTML=`<div class="card tool"><div class="tool-h"><div class="row">${segHTML('rLvl',[[1,'Kolay'],[2,'Orta'],[3,'Zor']],1)}${segHTML('rTime',[['4/4','4/4'],['3/4','3/4'],['2/4','2/4']],'4/4')}</div><div id="rSt"></div></div>
    <div class="fig big"><svg id="rSvg" role="img" aria-label="Ritim kalıbı"></svg></div>
    <div class="row"><button class="btn" id="rListen">Dinle</button><button class="btn pri" id="rGo">Tekrar et (ben vuracağım)</button><button class="btn tap" id="rTap" aria-label="Vur">Vur</button><button class="btn" id="rNew">Yeni ritim</button>
    <label class="tempo">Tempo <input type="range" id="rBpm" min="50" max="130" step="5" value="80"><b id="rBv">80</b></label></div>
    <div class="fb" id="rFb" aria-live="polite"></div>
    <p class="muted sm">"Tekrar et"e basınca bir ölçü sayılır; ardından metronom çalmaya devam ederken kalıbı "Vur" düğmesine, ekrana ya da boşluk tuşuna basarak tekrarla.</p></div>
   <div class="grid2">
    <div class="card"><h2>Metronom</h2><div class="metro"><div class="metro-dots" id="mDots"></div><div class="row"><button class="btn pri" id="mGo">Başlat</button><label class="tempo">Tempo <input type="range" id="mBpm" min="40" max="200" step="2" value="90"><b id="mBv">90</b></label>${segHTML('mBar',[[2,'2'],[3,'3'],[4,'4'],[6,'6']],4)}</div></div></div>
    <div class="card"><h2>Kayıttan ritim analizi</h2><p class="muted sm">Bu sayfa güvenlik nedeniyle mikrofona doğrudan erişemez. Bunun yerine kalıbı telefonla el çırparak kaydet ve dosyayı ekle: sayfa vuruşları algılayıp kalıpla karşılaştırır. Kayıt cihazında kalır.</p>
     <input type="file" id="rFile" accept="audio/*" class="vh"><label for="rFile" class="btn">Kayıt dosyası seç</label><div class="fb" id="rFb2" aria-live="polite"></div></div></div>`;
  const svg=root.querySelector('#rSvg'),F=root.querySelector('#rFb');
  const draw=()=>staff(svg,{time,notes,hl:marks});watch(svg,draw);
  const stats=()=>root.querySelector('#rSt').innerHTML=statHTML(labL('ritim'));stats();
  const onsets=()=>{let t=0;const o=[];notes.filter(n=>!n.bar).forEach((n,i)=>{if(!n.rest)o.push({t,i});t+=T.beats(n)});return{o,total:t}};
  const barB=()=>time[0]*4/time[1];
  onStop(()=>{rec=null});
  root.querySelector('#rListen').onclick=()=>{stopAll();marks=null;draw();const b=60/bpm,bar=barB();for(let i=0;i<bar;i++)click(i*b,i===0);const {o,total}=onsets();
    for(let k=0;k<total;k++)click(bar*b+k*b,k%bar===0);o.forEach(x=>tone(T.freq(76),bar*b+x.t*b,.18,'piano'))};
  root.querySelector('#rGo').onclick=()=>{stopAll();marks=null;draw();const c=ctx();if(!c)return;const b=60/bpm,bar=barB(),{o,total}=onsets();
    for(let i=0;i<bar+total;i++)click(i*b,i%bar===0);
    const t0=now()+.02+bar*b;rec={t0,b,exp:o,taps:[]};fb(F,'Bir ölçü dinle… sonra vur!');
    later(()=>fb(F,'Şimdi vur!'),(bar-1)*b*1000);
    later(()=>{if(rec)evaluate(rec.taps.map(x=>(x-rec.t0)/rec.b))},(bar+total)*b*1000+350)};
  function evaluate(tb){const {o}=onsets(),b=60/bpm,tol=Math.min(.22,.3/b*b<.3?.22:.22);let hit=0,errs=[];marks={};const used=new Set();
    o.forEach(x=>{let best=-1,bd=1e9;tb.forEach((t,j)=>{if(used.has(j))return;const d=Math.abs(t-x.t);if(d<bd){bd=d;best=j}});
      const dsec=bd*b;if(best>=0&&dsec<.16){used.add(best);hit++;errs.push((tb[best]-x.t)*b);marks[x.i]='var(--ok)'}else marks[x.i]='var(--bad)'});
    const extra=tb.length-used.size,pct=Math.round(100*hit/o.length),avg=errs.length?Math.round(1000*errs.reduce((a,c)=>a+c,0)/errs.length):0;
    const ok=pct>=80&&extra<=1;S.labStat('ritim',ok);S.answer('ritim',ok,ok?null:{q:'Ritim tekrar etme',given:`%${pct} isabet`,answer:'kalıbın tamamı'});stats();rec=null;draw();
    fb(F,tb.length?`${o.length} vuruştan ${hit} tanesi zamanında (%${pct})${extra>0?`, ${extra} fazla vuruş`:''}. Ortalama ${Math.abs(avg)} ms ${avg>0?'geç':'erken'}. ${ok?'Çok iyi!':'Kırmızı notalara dikkat ederek tekrar dene.'}`:'Hiç vuruş algılanmadı. "Vur" düğmesine, ekrana ya da boşluk tuşuna bas.',ok?'ok':'no')}
  const tap=()=>{if(!rec)return;rec.taps.push(now());const t=root.querySelector('#rTap');t.classList.add('hit');setTimeout(()=>t.classList.remove('hit'),90)};
  root.querySelector('#rTap').addEventListener('pointerdown',e=>{e.preventDefault();tap()});
  svg.parentElement.addEventListener('pointerdown',tap);
  const key=e=>{if(e.code==='Space'&&rec&&document.body.contains(svg)){e.preventDefault();tap()}};document.addEventListener('keydown',key);onStop(()=>{});
  const regen=()=>{stopAll();notes=genRhythm(level,time);marks=null;draw();fb(F,'')};
  root.querySelector('#rNew').onclick=regen;bindSeg(root,'rLvl',v=>{level=+v;regen()});bindSeg(root,'rTime',v=>{time=v.split('/').map(Number);regen()});
  const bi=root.querySelector('#rBpm');bi.oninput=()=>{bpm=+bi.value;root.querySelector('#rBv').textContent=bpm};
  // metronom
  let mbar=4;const dots=root.querySelector('#mDots'),paint=b=>{dots.innerHTML=Array.from({length:mbar},(_,i)=>`<span class="${i===b?'on':''} ${i===0?'acc':''}"></span>`).join('')};paint(-1);
  const mg=root.querySelector('#mGo'),mb=root.querySelector('#mBpm');
  mg.onclick=()=>{if(metro.on){metro.stop();mg.textContent='Başlat';paint(-1)}else{stopAll();metro.start(+mb.value,mbar,(b)=>paint(b));mg.textContent='Durdur'}};
  onStop(()=>{mg.textContent='Başlat';paint(-1)});
  mb.oninput=()=>{root.querySelector('#mBv').textContent=mb.value;if(metro.on)metro.bpm=+mb.value};
  bindSeg(root,'mBar',v=>{mbar=+v;if(metro.on)metro.bar=mbar;paint(-1)});
  // kayıt analizi
  root.querySelector('#rFile').onchange=async e=>{const f=e.target.files[0];const F2=root.querySelector('#rFb2');if(!f)return;fb(F2,'Kayıt inceleniyor…');
    try{const c=ctx();const buf=await c.decodeAudioData(await f.arrayBuffer());const x=buf.getChannelData(0),sr=buf.sampleRate,hop=Math.round(sr*.01),E=[];
      for(let p=0;p+hop<=Math.min(x.length,sr*60);p+=hop){let s=0;for(let i=0;i<hop;i++)s+=x[p+i]**2;E.push(Math.sqrt(s/hop))}
      const flux=E.map((v,i)=>Math.max(0,v-(E[i-1]||0))),mean=flux.reduce((a,b)=>a+b,0)/flux.length,sd=Math.sqrt(flux.reduce((a,b)=>a+(b-mean)**2,0)/flux.length),th=mean+2.2*sd,on=[];
      flux.forEach((v,i)=>{if(v>th&&v>=(flux[i-1]||0)&&v>=(flux[i+1]||0)&&(!on.length||i*.01-on[on.length-1]>.1))on.push(i*.01)});
      if(!on.length){fb(F2,'Vuruş bulunamadı. Daha sessiz ortamda, belirgin el çırparak kaydet.','no');return}
      const b=60/bpm,{o}=onsets(),tb=on.map(t=>(t-on[0])/b+o[0].t);evaluate(tb);fb(F2,`${on.length} vuruş algılandı; sonuç yukarıda ve portede. (Kayıttaki ilk vuruş, kalıbın ilk notasına hizalandı; tempo ${bpm} kabul edildi.)`,'ok')}
    catch(err){fb(F2,'Bu dosya okunamadı. m4a, mp3 ya da wav dene.','no')}e.target.value=''};
}

// ---------------- ARALIK ----------------
function aralik(root){
  let set=[2,4,5,7,12],dir='up',cur=null,ans=false;
  root.innerHTML=`<div class="card tool"><div class="tool-h"><div class="row">${segHTML('iSet',[['b','Başlangıç'],['o','Orta'],['a','Tümü']],'b')}${segHTML('iDir',[['up','Çıkan'],['down','İnen'],['h','Birlikte']],'up')}</div><div id="iSt"></div></div>
    <div class="grid2 tight"><div class="fig"><svg id="iStaff" role="img" aria-label="Aralık portede"></svg></div><div class="fig kb"><svg id="iKb" role="img" aria-label="Aralık klavyede"></svg></div></div>
    <div class="answers wide" id="iAns"></div><div class="fb" id="iFb" aria-live="polite"></div>
    <div class="bar"><div class="row"><button class="btn pri" id="iPlay">Dinle</button><button class="btn" id="iNext">Yeni aralık</button></div></div></div>
   <div class="card"><h2>Aralıkları öğren</h2><p class="muted sm">Her aralığa dokun: önce ardışık, sonra birlikte çalar. Yarım ses sayısıyla birlikte ezberle.</p><div class="iv-grid">${T.IV_BY_SEMIS.slice(1).map(v=>`<button class="ivc" data-s="${v.s}"><b>${esc(v.n)}</b><span>${v.s} yarım ses</span></button>`).join('')}</div></div>`;
  const sv=root.querySelector('#iStaff'),kb=root.querySelector('#iKb'),A=root.querySelector('#iAns'),F=root.querySelector('#iFb');
  const draw=()=>{if(!cur)return;const lo=cur.lo,hi=cur.hi,show=ans;
    staff(sv,{notes:show?[{p:dir==='down'?hi:lo,d:'w'},{p:dir==='down'?lo:hi,d:'w'}]:[{p:dir==='down'?hi:lo,d:'w'}],center:true,maxUnit:3.2,labels:n=>T.nameTR(n.p)});
    const first=dir==='down'?hi:lo,second=dir==='down'?lo:hi,hl={[T.midi(first)]:'var(--purple)'};if(show)hl[T.midi(second)]='var(--accent)';
    keyboard(kb,{from:Math.floor(T.midi(lo)/12)*12,to:Math.floor(T.midi(lo)/12)*12+24,hl,top:34,arc:show?[T.midi(lo),T.midi(hi)]:null,arcLabel:show?cur.s+' yarım ses':''})};
  const play=()=>{stopAll();const a=fOf(cur.lo),b=fOf(cur.hi);if(dir==='h'){tone(a,0,1.2);tone(b,0,1.2)}else if(dir==='up'){tone(a,0,.9);tone(b,.95,.9)}else{tone(b,0,.9);tone(a,.95,.9)}};
  const next=(auto=true)=>{let s;do{s=pick(set)}while(cur&&s===cur.s&&set.length>1);const lo=T.fromStep(26+rand(6));cur={s,lo,hi:T.intervalUp(lo,s)};ans=false;fb(F,'');
    A.innerHTML=set.map(x=>`<button class="ans" data-s="${x}">${esc(T.IV_BY_SEMIS[x].n)}</button>`).join('');draw();if(auto)play()};
  const stats=()=>root.querySelector('#iSt').innerHTML=statHTML(labL('aralik'));stats();
  A.onclick=e=>{const b=e.target.closest('button');if(!b||ans||b.disabled)return;const ok=+b.dataset.s===cur.s;S.labStat('aralik',ok);S.answer('aralik',ok,ok?null:{q:'Aralık tanıma',given:T.IV_BY_SEMIS[+b.dataset.s].n,answer:T.IV_BY_SEMIS[cur.s].n});
    if(ok){ans=true;b.classList.add('good');fb(F,`Doğru: ${T.IV_BY_SEMIS[cur.s].n} (${T.nameTR(cur.lo)}–${T.nameTR(cur.hi)})`,'ok');draw()}else{b.classList.add('bad');b.disabled=true;fb(F,'Olmadı, bir daha dinle.','no')}stats()};
  root.querySelector('#iPlay').onclick=play;root.querySelector('#iNext').onclick=()=>next();
  bindSeg(root,'iSet',v=>{set=v==='b'?[2,4,5,7,12]:v==='o'?[1,2,3,4,5,7,8,9,12]:[1,2,3,4,5,6,7,8,9,10,11,12];next(false)});bindSeg(root,'iDir',v=>{dir=v;next(false)});
  root.querySelector('.iv-grid').onclick=e=>{const b=e.target.closest('button');if(!b)return;stopAll();const s=+b.dataset.s,m=60;tone(T.freq(m),0,.7);tone(T.freq(m+s),.75,.7);chordTone([T.freq(m),T.freq(m+s)],1.6,1)};
  watch(sv,draw);watch(kb,draw);next(false);
}

// ---------------- DİKTE ----------------
function dikte(root){
  let len=4,rng='a',bpm=72,mel=[],inp=[],checked=false,plays=0,hl=-1;
  root.innerHTML=`<div class="card tool"><div class="tool-h"><div class="row">${segHTML('dLen',[[3,'3 nota'],[4,'4 nota'],[6,'6 nota'],[8,'8 nota']],4)}${segHTML('dRng',[['a','Do–Sol, adım'],['b','Do–Do, adım'],['c','Atlamalı']],'a')}</div><div id="dSt"></div></div>
    <p class="muted sm">Ezgi Do majördedir ve Do ile başlar. Dinle, sonra duyduğun notaları sırayla seç ya da klavyeye dokun.</p>
    <div class="row"><button class="btn" id="dTon">Do sesini ver</button><button class="btn pri" id="dPlay">Ezgiyi dinle</button><button class="btn" id="dNew">Yeni dikte</button><span class="muted sm" id="dCnt"></span></div>
    <h3 class="sub">Senin yazdığın</h3><div class="fig"><svg id="dIn" role="img" aria-label="Senin yazdığın notalar"></svg></div>
    <div class="answers" id="dBtns">${['Do','Re','Mi','Fa','Sol','La','Si','Do⁵'].map((x,i)=>`<button class="ans" data-s="${i}">${x}</button>`).join('')}</div>
    <div class="fig kb small"><svg id="dKb" role="img" aria-label="Klavye ile giriş"></svg></div>
    <div class="row"><button class="btn" id="dDel">Son notayı sil</button><button class="btn" id="dClr">Temizle</button><button class="btn pri" id="dChk">Kontrol et</button></div>
    <div class="fb" id="dFb" aria-live="polite"></div><div id="dAnsBox" hidden><h3 class="sub">Doğrusu</h3><div class="fig"><svg id="dOk" role="img" aria-label="Doğru notalar"></svg></div></div></div>`;
  const svIn=root.querySelector('#dIn'),svOk=root.querySelector('#dOk'),kb=root.querySelector('#dKb'),F=root.querySelector('#dFb');
  const gen=()=>{const lo=0,hi=rng==='a'?4:rng==='b'?7:7,mv=rng==='c'?[-4,-3,-2,-1,1,2,3,4]:[-2,-1,-1,1,1,2];mel=[0];
    while(mel.length<len){const p=mel[mel.length-1],t=p+pick(mv);if(t>=lo&&t<=hi&&t!==p)mel.push(t)}inp=[];checked=false;plays=0;hl=-1;upd()};
  const toN=s=>({p:T.fromStep(28+s),d:'q'});
  const drawIn=()=>{const marks={};if(checked)inp.forEach((s,i)=>marks[i]=s===mel[i]?'var(--ok)':'var(--bad)');
    staff(svIn,{notes:inp.length?inp.map(toN):[],labels:n=>T.nameTR(n.p),hl:marks,maxUnit:4.5})};
  const drawOk=()=>{if(!checked)return;staff(svOk,{notes:mel.map(toN),labels:n=>T.nameTR(n.p),hl:hl>=0?{[hl]:'var(--accent)'}:null,maxUnit:4.5})};
  const drawKb=()=>keyboard(kb,{from:60,to:72,names:true});
  const upd=()=>{drawIn();root.querySelector('#dAnsBox').hidden=!checked;drawOk();root.querySelector('#dCnt').textContent=`${inp.length}/${len} nota · ${plays} kez dinlendi`;fb(F,checked?F.textContent:'',checked?F.className.split(' ')[1]:'')};
  const stats=()=>root.querySelector('#dSt').innerHTML=statHTML(labL('dikte'));stats();
  const add=s=>{if(checked||inp.length>=len)return;inp.push(s);stopAll();tone(fOf(T.fromStep(28+s)),0,.6);upd()};
  root.querySelector('#dBtns').onclick=e=>{const b=e.target.closest('button');if(b)add(+b.dataset.s)};
  kb.onclick=e=>{const g=e.target.closest('g[data-m]');if(!g)return;const m=+g.dataset.m,map={60:0,62:1,64:2,65:3,67:4,69:5,71:6,72:7};if(map[m]!=null)add(map[m]);else{stopAll();tone(T.freq(m),0,.6);toast('Bu dikte yalnızca beyaz tuşları kullanır')}};
  root.querySelector('#dTon').onclick=()=>{stopAll();[0,2,4].forEach(s=>tone(fOf(T.fromStep(28+s)),0,1.2));tone(T.freq(60),1.4,1)};
  root.querySelector('#dPlay').onclick=()=>{stopAll();plays++;upd();playSeq(mel.map((s,i)=>({f:fOf(T.fromStep(28+s)),b:1,on:()=>{if(checked){hl=i;drawOk()}}})),bpm);later(()=>{hl=-1;drawOk()},mel.length*60/bpm*1000+100)};
  root.querySelector('#dNew').onclick=()=>{stopAll();gen()};root.querySelector('#dDel').onclick=()=>{if(!checked){inp.pop();upd()}};root.querySelector('#dClr').onclick=()=>{if(!checked){inp=[];upd()}};
  root.querySelector('#dChk').onclick=()=>{if(checked)return;if(inp.length<len){fb(F,`Önce ${len} notanın hepsini gir (${inp.length}/${len}).`,'no');return}
    checked=true;const good=inp.filter((s,i)=>s===mel[i]).length,ok=good===len;S.labStat('dikte',ok);S.answer('dikte',ok,ok?null:{q:'Melodik dikte',given:inp.map(s=>T.TR[s%7]).join(' '),answer:mel.map(s=>T.TR[s%7]).join(' ')});
    fb(F,ok?`Mükemmel, ${len} notanın hepsi doğru!`:`${len} notadan ${good} tanesi doğru. Kırmızı notalar yanlış; doğrusunu dinleyip karşılaştır.`,ok?'ok':'no');upd();stats()};
  bindSeg(root,'dLen',v=>{len=+v;gen()});bindSeg(root,'dRng',v=>{rng=v;gen()});
  watch(svIn,drawIn);watch(svOk,drawOk);watch(kb,drawKb);gen();
}

// ---------------- MAKAM TANIMA ----------------
function makam(root){
  let set=['rast','ussak','hicaz'],mode='dizi',same='1',cur=null,ans=false;
  root.innerHTML=`<div class="card tool"><div class="tool-h"><div class="row">${segHTML('mMode',[['dizi','Dizi'],['ezgi','Örnek ezgi'],['dortlu','İlk dörtlü']],'dizi')}${segHTML('mSame',[['1','Aynı perdeden'],['0','Kendi durağından']],'1')}</div><div id="mSt"></div></div>
    <div class="chips sel" id="mSet">${T.MAKAM_IDS.map(id=>`<button class="chip" data-id="${id}" aria-pressed="${set.includes(id)}">${esc(T.MAKAM[id].n)}</button>`).join('')}</div>
    <div class="fig strip-l"><svg id="mStrip" role="img" aria-label="Aralık şeridi"></svg></div>
    <div class="answers wide" id="mAns"></div><div class="fb" id="mFb" aria-live="polite"></div>
    <div class="bar"><div class="row"><button class="btn pri" id="mPlay">Dinle</button><button class="btn" id="mNext">Yeni soru</button></div><p class="muted sm">Örnek ezgiler makamın seyir kurallarına göre otomatik üretilir; gerçek eser değildir.</p></div>
    <div id="mInfo"></div></div>`;
  const sp=root.querySelector('#mStrip'),A=root.querySelector('#mAns'),F=root.querySelector('#mFb'),I=root.querySelector('#mInfo');
  const drawS=()=>{if(!cur)return;const m=T.MAKAM[cur],ks=mode==='dortlu'?T.makamSteps(m).slice(0,3):T.makamSteps(m);ans?komaStrip(sp,ks,{names:mode==='dortlu'?m.p.slice(0,4):m.p,mark:[m.p[0],m.guclu]}):komaStrip(sp,[1],{dim:true})};
  const play=()=>{stopAll();const m=T.MAKAM[cur],o=T.PERDE[m.p[0]][0],base=same==='1'?9:o;
    if(mode==='ezgi'){const ph=T.makamPhrase(cur);playSeq(ph.map(x=>({f:T.komaFreq(T.PERDE[x.perde][0]-o+base),b:x.b,kind:'ney'})),110,{kind:'ney'})}
    else{const idx=mode==='dortlu'?[0,1,2,3,2,1,0]:[0,1,2,3,4,5,6,7,6,5,4,3,2,1,0];idx.forEach((j,n)=>tone(T.komaFreq(T.PERDE[m.p[j]][0]-o+base),n*.45,.43,'ney'))}};
  const next=(auto=true)=>{if(set.length<2){fb(F,'En az iki makam seç.','no');return}let id;do{id=pick(set)}while(id===cur&&set.length>1);cur=id;ans=false;fb(F,'');I.innerHTML='';
    const opts=mode==='dortlu'?[...new Map(set.map(x=>[cinsOf(x),x])).values()]:set;
    A.innerHTML=(mode==='dortlu'?[...new Set(set.map(cinsOf))].map(c=>`<button class="ans" data-c="${esc(c)}">${esc(c)}</button>`):set.map(x=>`<button class="ans" data-id="${x}">${esc(T.MAKAM[x].n)}</button>`)).join('');drawS();if(auto)play()};
  const cinsOf=id=>{const k=T.makamSteps(T.MAKAM[id]).slice(0,3).join(',');return Object.values(T.CINS).find(c=>c.k.join(',')===k)?.n||'?'};
  const stats=()=>root.querySelector('#mSt').innerHTML=statHTML(labL('makam'));stats();
  A.onclick=e=>{const b=e.target.closest('button');if(!b||ans||b.disabled)return;const m=T.MAKAM[cur];const ok=b.dataset.c?b.dataset.c===cinsOf(cur):b.dataset.id===cur;
    S.labStat('makam',ok);S.answer(mode==='dortlu'?'cins':'makam',ok,ok?null:{q:'Makam tanıma ('+mode+')',given:b.textContent,answer:mode==='dortlu'?cinsOf(cur):m.n});
    if(ok){ans=true;b.classList.add('good');fb(F,'Doğru: '+(mode==='dortlu'?cinsOf(cur)+' ('+m.n+' makamından)':m.n),'ok');drawS();
      I.innerHTML=`<div class="mk-info"><h3>${esc(m.n)} makamı</h3><dl class="kv"><dt>Dizi</dt><dd>${esc(m.yapi)}</dd><dt>Durak</dt><dd>${esc(m.p[0])}</dd><dt>Güçlü</dt><dd>${esc(m.guclu)}</dd><dt>Yeden</dt><dd>${esc(m.yeden)}</dd><dt>Seyir</dt><dd>${esc(m.seyir)}</dd></dl><p>${esc(m.ozel)}</p><div class="fig"><svg id="mNotes"></svg></div></div>`;
      const ns=m.p.map(x=>perdeNote(x)),svg=I.querySelector('#mNotes');watch(svg,()=>staff(svg,{notes:ns,labels:n=>n.perde}))}
    else{b.classList.add('bad');b.disabled=true;fb(F,'Olmadı. İlk dört sese ve aralıkların genişliğine dikkat edip tekrar dinle.','no')}stats()};
  root.querySelector('#mSet').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.id;if(set.includes(id)){if(set.length<=2){toast('En az iki makam seçili olmalı');return}set=set.filter(x=>x!==id)}else set=[...set,id];b.setAttribute('aria-pressed',set.includes(id));next(false)};
  root.querySelector('#mPlay').onclick=play;root.querySelector('#mNext').onclick=()=>next();
  bindSeg(root,'mMode',v=>{mode=v;next(false)});bindSeg(root,'mSame',v=>{same=v});
  watch(sp,drawS);next(false);
}
