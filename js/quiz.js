// Soru üreteçleri ve sınav motoru
import * as T from './theory.js';
import {tone,chordTone,drum,stopAll,playSeq} from './audio.js';
import {staff,komaStrip} from './notation.js';
import * as S from './store.js';
import {h,esc,shuffle,pick,rand,watch} from './ui.js';

const nameOpts=(correct,pool,n=4)=>[correct,...shuffle([...new Set(pool.filter(x=>x!==correct))]).slice(0,n-1)];
const NOTE_NAMES=T.TR;
const playMakamUpDown=(m,base,d=.42)=>{const o=T.PERDE[m.p[0]][0],seq=[0,1,2,3,4,5,6,7,6,5,4,3,2,1,0];seq.forEach((j,n)=>tone(T.komaFreq(T.PERDE[m.p[j]][0]-o+base),n*d,d*.94,'ney'))};
export const playPhrase=(id,bpm=110,on)=>{const ph=T.makamPhrase(id);playSeq(ph.map(x=>({f:T.komaFreq(T.PERDE[x.perde][0]),b:x.b,kind:'ney',on})),bpm,{kind:'ney'});return ph};
export function playUsul(id,cycles=2,bpm=150,on){const u=T.USUL[id],b=60/bpm;let t=0;for(let c=0;c<cycles;c++)u.v.forEach(([k,z],i)=>{drum(k,t);if(on)setTimeout(()=>on(i,c),t*1000);t+=z*b});return t}

export const GEN={
  highLow(){const a=55+rand(12),d=Math.random()<.2?0:(2+rand(6))*(Math.random()<.5?-1:1),b=a+d;
    return{q:'İki ses çalacak. İkinci ses birinciye göre nasıl?',o:[d>0?'Daha tiz (ince)':d<0?'Daha pes (kalın)':'Aynı',...['Daha tiz (ince)','Daha pes (kalın)','Aynı'].filter(x=>x!==(d>0?'Daha tiz (ince)':d<0?'Daha pes (kalın)':'Aynı'))],
      why:d>0?'İkinci ses daha yukarıdaydı.':d<0?'İkinci ses daha aşağıdaydı.':'İki ses aynıydı.',tag:'kulak',play:()=>{tone(T.freq(a),0,.8);tone(T.freq(b),1,.8)},autoplay:true}},
  noteName({clef='treble',from=28,to=40,acc=false}={}){
    const s=from+rand(to-from+1),a=acc?pick([-1,0,1]):0,n=T.fromStep(s,a),nm=T.nameTR(n);
    const pool=acc?T.TR.flatMap(x=>[x,x+'♯',x+'♭']):NOTE_NAMES;
    return{q:'Bu notanın adı ne?',o:nameOpts(nm,pool),why:`Bu ${T.nameOct(n)}.`,tag:'nota-okuma',
      draw:(svg,ans)=>staff(svg,{clef,notes:[{p:n,d:'w'}],hl:ans?{0:'var(--ok)'}:null,labels:ans?()=>nm:null,center:true,maxUnit:3}),play:()=>tone(T.freq(T.midi(n)),0,1)}},
  noteValue(){const v=pick([['w',4,'birlik'],['h',2,'ikilik'],['q',1,'dörtlük'],['e',.5,'sekizlik'],['h',3,'noktalı ikilik',true],['q',1.5,'noktalı dörtlük',true]]);
    const o=nameOpts(fmtB(v[1]),['4','2','1','½','3','1,5','¼']);
    return{q:'Bu nota kaç dörtlük sürer?',o,why:`${v[2]} nota = ${fmtB(v[1])} dörtlük.`,tag:'ritim',
      draw:(svg,ans)=>staff(svg,{notes:[{p:T.parse('B4'),d:v[0],dot:!!v[3]}],center:true,maxUnit:3,labels:ans?()=>v[2]:null,hl:ans?{0:'var(--ok)'}:null})}},
  restValue(){const v=pick([['w',4,'birlik sus'],['h',2,'ikilik sus'],['q',1,'dörtlük sus'],['e',.5,'sekizlik sus']]);
    return{q:'Bu sus işareti kaç dörtlük susmayı gösterir?',o:nameOpts(fmtB(v[1]),['4','2','1','½']),why:`${v[2]} = ${fmtB(v[1])} dörtlük.`,tag:'ritim',
      draw:(svg,ans)=>staff(svg,{notes:[{rest:true,d:v[0]}],center:true,maxUnit:3,labels:ans?()=>v[2]:null})}},
  barCount(){const pats=[['q q h',4],['h. q',4],['q q q',3],['h q',3],['q e e q q',4],['e e q',2],['w',4],['q. e h',4],['q r:q q',3]];
    const [p,b]=pick(pats),seq=T.parseSeq(p.split(' ').map(x=>x.startsWith('r:')?x:'B4'+x).join(' '));
    return{q:'Bu ölçüde toplam kaç dörtlük vuruş var?',o:nameOpts(String(b),['2','3','4','5','6']),why:`Süreleri topla: ${b} dörtlük.`,tag:'ritim',
      draw:svg=>staff(svg,{notes:seq,center:true,maxUnit:4})}},
  scaleEar(){const types=['major','minor','harmonic'],t=pick(types),r=T.parse(pick(['C4','D4','F4','G4','A3','E4']));
    const sc=T.scale(r,t),L={major:'Majör',minor:'Doğal minör',harmonic:'Armonik minör'};
    return{q:'Hangi dizi çaldı?',o:[L[t],...types.filter(x=>x!==t).map(x=>L[x])],why:t==='major'?'3. derece büyük 3\'lü: majör.':t==='minor'?'Küçük 3\'lü ve 7. derece doğal: doğal minör.':'7. derece yükseltilmiş, 6–7 arası artık ikili: armonik minör.',tag:'dizi',
      play:()=>sc.forEach((n,i)=>tone(T.freq(T.midi(n)),i*.38,.36)),autoplay:true}},
  keySig({max=4}={}){let e;do{e=pick(T.KEYS.filter(k=>Math.abs(k.k)<=max))}while(!e);
    const nm=T.keyName(e.M),pool=T.KEYS.filter(k=>Math.abs(k.k)<=Math.max(max,3)).map(k=>T.keyName(k.M));
    return{q:'Bu donanım hangi majör tonaliteye aittir?',o:nameOpts(nm,pool),why:`${Math.abs(e.k)||'Hiç'} ${e.k>0?'diyez':e.k<0?'bemol':'değiştirme işareti yok'}: ${nm} (relatifi ${T.keyName(e.m,true)}).`,tag:'teori-bati',
      draw:svg=>staff(svg,{key:e.k,notes:[]})}},
  intervalStaff({set=[2,3,4,5,7,9,12]}={}){const s=pick(set),r=T.fromStep(28+rand(5)),u=T.intervalUp(r,s),iv=T.IV_BY_SEMIS[s].n;
    return{q:'Portedeki iki nota arasındaki aralık nedir?',o:nameOpts(iv,set.map(x=>T.IV_BY_SEMIS[x].n)),why:`${T.nameTR(r)} – ${T.nameTR(u)}: ${s} yarım ses, ${iv}.`,tag:'aralik',
      draw:(svg,ans)=>staff(svg,{notes:[{p:r,d:'w'},{p:u,d:'w'}],center:true,maxUnit:3.5,labels:ans?n=>T.nameTR(n.p):null}),play:()=>{tone(T.freq(T.midi(r)),0,.8);tone(T.freq(T.midi(u)),.85,.9)}}},
  intervalEar({set=[2,4,5,7,12],harm=false}={}){const s=pick(set),m=55+rand(10),iv=T.IV_BY_SEMIS[s].n;
    return{q:'Duyduğun aralık hangisi?',o:nameOpts(iv,set.map(x=>T.IV_BY_SEMIS[x].n)),why:`${s} yarım ses: ${iv}.`,tag:'aralik',
      play:()=>{tone(T.freq(m),0,.9);tone(T.freq(m+s),harm?0:.95,.9)},autoplay:true}},
  chordEar({types=['M','m']}={}){const t=pick(types),r=T.fromStep(21+rand(5)),c=T.chord(r,t),fs=c.map(n=>T.freq(T.midi(n)));
    return{q:'Hangi akor türünü duydun?',o:[T.CHORDS[t].tr,...types.filter(x=>x!==t).map(x=>T.CHORDS[x].tr)],why:`${T.nameTR(r)} ${T.CHORDS[t].tr}: ${c.map(T.nameTR).join('–')}.`,tag:'akor',
      play:()=>{fs.forEach((f,i)=>tone(f,i*.35,.5));chordTone(fs,fs.length*.35+.1,1.4)},autoplay:true}},
  cadenceEar(){const P={tam:[['C4','M',0],['F3','M',2],['G3','M',1],['C4','M',0]],plagal:[['C4','M',0],['G3','M',1],['F3','M',2],['C4','M',0]],yarim:[['C4','M',0],['F3','M',2],['C4','M',0],['G3','M',1]],aldatici:[['C4','M',0],['F3','M',2],['G3','M',1],['A3','m',0]]};
    const L={tam:'Tam kadans (V–I)',plagal:'Plagal kadans (IV–I)',yarim:'Yarım kadans (…–V)',aldatici:'Aldatıcı kadans (V–vi)'},k=pick(Object.keys(P));
    return{q:'Dört akor çalacak. Son iki akor hangi kadansı oluşturuyor?',o:[L[k],...Object.keys(L).filter(x=>x!==k).map(x=>L[x])],why:L[k]+'.',tag:'armoni',
      play:()=>P[k].forEach(([r,t,i],j)=>chordTone(T.chord(r,t,i).map(n=>T.freq(T.midi(n))),j*1.05,1)),autoplay:true}},
  komaStep(){const m=T.MAKAM[pick(T.MAKAM_IDS)],i=rand(7),a=m.p[i],b=m.p[i+1],k=T.PERDE[b][0]-T.PERDE[a][0];
    const O=[4,5,8,9,12].map(x=>x+' koma');return{q:`${m.n} dizisinde ${a} ile ${b} perdeleri arası kaç komadır?`,o:nameOpts(k+' koma',O),why:`${a} – ${b}: ${k} koma (${T.AEU_IV[k].n}, ${T.AEU_IV[k].s}).`,tag:'koma',
      play:()=>{tone(T.komaFreq(T.PERDE[a][0]),0,.9,'ney');tone(T.komaFreq(T.PERDE[b][0]),1,.9,'ney')}}},
  cinsEar({set=['rast4','ussak4','hicaz4','kurdi4']}={}){const id=pick(set),c=T.CINS[id],ps=[9];c.k.forEach(k=>ps.push(ps[ps.length-1]+k));
    return{q:'Dügâh\'tan başlayan dörtlü çıkıp inecek. Hangisi?',o:[c.n,...set.filter(x=>x!==id).map(x=>T.CINS[x].n)].slice(0,4),why:`${c.n}: ${c.k.map(k=>T.AEU_IV[k].s).join(' ')} (${c.k.join(' + ')} koma).`,tag:'cins',
      draw:(svg,ans)=>ans?komaStrip(svg,c.k):komaStrip(svg,[1],{dim:true}),play:()=>[0,1,2,3,2,1,0].forEach((j,n)=>tone(T.komaFreq(ps[j]),n*.48,.46,'ney')),autoplay:true}},
  usulEar({set=['nimsofyan','semai','sofyan','turkaksagi']}={}){const id=pick(set),u=T.USUL[id];
    return{q:'Hangi usul çalıyor? (iki devir)',o:[u.n,...set.filter(x=>x!==id).map(x=>T.USUL[x].n)].slice(0,4),why:`${u.n} (${u.z} zaman): ${u.v.map(([k,z])=>T.VURUS_TR[k]+(z>1?' ('+z+')':'')).join(' – ')}.`,tag:'usul',
      play:()=>playUsul(id,2,u.z>=5?190:120),autoplay:true}},
  makamEar({set=['rast','ussak','hicaz']}={}){const id=pick(set),m=T.MAKAM[id];
    return{q:'Hangi makamın dizisi çalıyor? (hepsi aynı perdeden başlar)',o:[m.n,...set.filter(x=>x!==id).map(x=>T.MAKAM[x].n)].slice(0,4),why:`${m.n}: ${m.yapi}.`,tag:'makam',
      draw:(svg,ans)=>ans?komaStrip(svg,T.makamSteps(m),{names:m.p}):komaStrip(svg,[1],{dim:true}),play:()=>playMakamUpDown(m,9),autoplay:true}},
  makamPhraseEar({set=['rast','ussak','hicaz','huseyni']}={}){const id=pick(set),m=T.MAKAM[id];
    return{q:'Örnek ezgi hangi makamda? (kurallara göre üretilmiş ezgi)',o:[m.n,...set.filter(x=>x!==id).map(x=>T.MAKAM[x].n)].slice(0,4),why:`${m.n}: durak ${m.p[0]}, güçlü ${m.guclu}, seyir ${m.seyir.toLowerCase()}.`,tag:'makam',
      play:()=>playPhrase(id),autoplay:true}}
};
function fmtB(b){return b===.5?'½':b===.25?'¼':b===1.5?'1,5':String(b)}

export function makeQ(spec){if(spec.g)return{...GEN[spec.g](spec),gen:spec.g};return{...spec,o:spec.o.slice()}}

// Sınav çalıştırıcı: kapsayıcı içine soru soru çizer, sonuçta onDone({pct,items})
export function runQuiz(root,specs,{title='Mini sınav',onDone,lessonOf}={}){
  const qs=specs.map(s=>{const q=makeQ(s);const c=q.o[0];q.opts=shuffle(q.o);q.correct=q.opts.indexOf(c);q.spec=s;return q});
  let i=0;const res=[];
  const draw=()=>{
    stopAll();
    if(i>=qs.length)return finish();
    const q=qs[i];
    root.innerHTML=`<div class="qz">
      <div class="qz-top"><span class="pill">${esc(title)}</span><span class="muted">Soru ${i+1} / ${qs.length}</span><div class="pbar"><i style="width:${100*i/qs.length}%"></i></div></div>
      <p class="qz-q">${esc(q.q)}</p>
      ${q.draw?'<div class="fig qz-fig"><svg></svg></div>':''}
      ${q.play?`<div class="row"><button class="btn" data-act="play">${q.autoplay?'Tekrar dinle':'Sesini dinle'}</button></div>`:''}
      <div class="answers">${q.opts.map((o,k)=>`<button class="ans" data-k="${k}">${esc(o)}</button>`).join('')}</div>
      <div class="fb" aria-live="polite"></div>
      <div class="row qz-next" hidden><button class="btn pri" data-act="next">${i===qs.length-1?'Sonuçları gör':'Sonraki soru'}</button></div></div>`;
    const svg=root.querySelector('svg');if(svg&&q.draw){const d=()=>q.draw(svg,q.answered);watch(svg,d)}
    if(q.autoplay&&q.play)setTimeout(()=>q.play(),250);
  };
  const finish=()=>{const ok=res.filter(r=>r.ok).length,pct=Math.round(100*ok/qs.length);onDone&&onDone({pct,ok,n:qs.length,items:res})};
  root.onclick=e=>{const b=e.target.closest('button');if(!b||!root.contains(b))return;const q=qs[i];if(!q)return;
    if(b.dataset.act==='play'){stopAll();q.play&&q.play();return}
    if(b.dataset.act==='next'){i++;draw();return}
    if(b.dataset.k==null||q.answered)return;
    const k=+b.dataset.k,ok=k===q.correct;q.answered=true;
    root.querySelectorAll('.ans').forEach((x,j)=>{x.disabled=true;if(j===q.correct)x.classList.add('good');else if(j===k)x.classList.add('bad')});
    const fbx=root.querySelector('.fb');fbx.className='fb '+(ok?'ok':'no');fbx.textContent=(ok?'Doğru. ':'Yanlış. Doğru cevap: '+q.opts[q.correct]+'. ')+(q.why||'');
    root.querySelector('.qz-next').hidden=false;root.querySelector('.qz-next button').focus();
    res.push({q:q.q,ok,given:q.opts[k],answer:q.opts[q.correct],why:q.why,tag:q.tag||'genel',lesson:lessonOf?lessonOf(q.spec):null});
    S.answer(q.tag||'genel',ok,{q:q.q,given:q.opts[k],answer:q.opts[q.correct]});
    const svg=root.querySelector('svg');if(svg&&q.draw)q.draw(svg,true);
  };
  draw();
}

// Sonuç ekranı
export function resultHTML(r,{lessons=[],pass=60,again=''}={}){
  const wrong=r.items.filter(x=>!x.ok),tags=[...new Set(wrong.map(x=>x.tag))],ls=[...new Map(wrong.filter(x=>x.lesson).map(x=>[x.lesson.id,x.lesson])).values()];
  const TAGS=TAG_TR;
  return `<div class="result">
    <div class="res-head"><div class="ring-big" style="--p:${r.pct}"><b>%${r.pct}</b></div>
      <div><h2>${r.pct>=pass?'Tebrikler, başarılı!':'Biraz daha çalışalım'}</h2><p class="muted">${r.ok} doğru, ${r.n-r.ok} yanlış · geçme sınırı %${pass}</p>${again}</div></div>
    ${tags.length?`<h3>Eksik konular</h3><div class="chips">${tags.map(t=>`<span class="chip warn">${esc(TAGS[t]||t)}</span>`).join('')}</div>`:'<p class="ok-t">Tüm soruları doğru yanıtladın.</p>'}
    ${ls.length?`<h3>Tekrar edilmesi önerilen dersler</h3><div class="chips">${ls.map(l=>`<a class="chip link" href="#ders-${l.id}">${esc(l.t)}</a>`).join('')}</div>`:''}
    <h3>Soru soru</h3><ol class="rev">${r.items.map(x=>`<li class="${x.ok?'ok':'no'}"><b>${esc(x.q)}</b><span>${x.ok?'✓ '+esc(x.answer):'✗ Senin cevabın: '+esc(x.given)+' · Doğru: '+esc(x.answer)}</span>${x.why?`<small>${esc(x.why)}</small>`:''}</li>`).join('')}</ol></div>`;
}
export const TAG_TR={'teori-bati':'Batı müziği teorisi','nota-okuma':'Nota okuma','ritim':'Ritim ve süreler','dizi':'Diziler ve tonalite','aralik':'Aralıklar','akor':'Akorlar','armoni':'Armoni ve kadanslar','dikte':'Dikte','kulak':'Kulak eğitimi','teori-turk':'Türk müziği temelleri','koma':'Koma ve perdeler','cins':'Dörtlü ve beşliler','usul':'Usuller','makam':'Makamlar','genel':'Genel'};
