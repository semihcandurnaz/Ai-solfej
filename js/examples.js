// Derslerdeki sesli/görsel örnek kartları
import * as T from './theory.js';
import {tone,chordTone,drum,stopAll,playSeq,later,onStop,click} from './audio.js';
import {staff,keyboard,komaStrip} from './notation.js';
import {esc,watch} from './ui.js';
import {playUsul} from './quiz.js';

const fOf=n=>T.freq(T.midi(n));
const durOf=b=>b>=4?['w',false]:b>=3?['h',true]:b>=2?['h',false]:b>=1.5?['q',true]:b>=1?['q',false]:['e',false];
export const perdeNote=(name,b=4)=>{const [k,s,a]=T.PERDE[name],[d,dot]=durOf(b);return{p:T.fromStep(28+s,0),koma:a||0,d,dot,perde:name,k}};
const seqItems=ns=>ns.filter(n=>!n.bar).map(n=>({f:n.rest?0:n.chord?0:fOf(n.p),fs:n.chord?n.chord.map(fOf):null,b:T.beats(n)}));

const wide=(n,cls='')=>`<div class="scroll"><div class="fig ${cls}" style="min-width:${Math.max(0,n*44+120)}px"><svg class="st"></svg></div></div>`;
function card(cap,body,btns=''){return `<figure class="ex"><div class="ex-body">${body}</div>${btns?`<div class="row ex-btns">${btns}</div>`:''}${cap?`<figcaption>${cap}</figcaption>`:''}</figure>`}

export function renderExample(ex){
  const el=document.createElement('div');el.className='ex-wrap';
  const R=RENDER[ex.k];if(!R){el.innerHTML='';return el}
  R(el,ex);return el;
}

const RENDER={
  staff(el,ex){const notes=T.parseSeq(ex.seq);let hl=-1;
    el.innerHTML=card(esc(ex.cap||''),wide(notes.filter(n=>!n.bar).length*.9),'<button class="btn pri" data-a="p">Dinle</button>');
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{clef:ex.clef,key:ex.key,time:ex.time,notes,labels:ex.labels?(n=>n.rest?'':n.chord?'':T.nameTR(n.p)):null,hl:hl>=0?{[hl]:'var(--accent)'}:null,click:true});
    watch(svg,draw);onStop(()=>{if(hl>=0){hl=-1;draw()}});
    el.querySelector('[data-a=p]').onclick=()=>{stopAll();const it=seqItems(notes).map((x,i)=>({...x,on:()=>{hl=i;draw()}}));const t=playSeq(it,ex.bpm||88);later(()=>{hl=-1;draw()},t*1000+100)};
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(!g)return;const n=notes.filter(x=>!x.bar)[+g.dataset.i];if(!n||n.rest)return;stopAll();n.chord?chordTone(n.chord.map(fOf)):tone(fOf(n.p),0,1)};
  },
  rhythm(el,ex){const notes=T.parseSeq(ex.seq);let hl=-1;const bpm=ex.bpm||80;
    el.innerHTML=card(esc(ex.cap||''),wide(notes.length*.8),'<button class="btn pri" data-a="p">Dinle (metronomla)</button>');
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{time:ex.time,notes,hl:hl>=0?{[hl]:'var(--accent)'}:null});
    watch(svg,draw);onStop(()=>{if(hl>=0){hl=-1;draw()}});
    el.querySelector('[data-a=p]').onclick=()=>{stopAll();const it=notes.filter(n=>!n.bar).map((n,i)=>({f:n.rest?0:T.freq(76),b:T.beats(n),on:()=>{hl=i;draw()}}));
      const bar=ex.time?ex.time[0]*4/ex.time[1]:4,b=60/bpm;for(let i=0;i<bar;i++)click(i*b,i===0);
      const t0=bar*b,total=it.reduce((a,x)=>a+x.b,0);for(let k=0;k<total;k++)click(t0+k*b,(k%bar)===0);
      let t=t0;it.forEach(x=>{if(x.f)tone(x.f,t,Math.min(x.b*b*.8,.5),'piano');later(()=>x.on(),t*1000);t+=x.b*b});later(()=>{hl=-1;draw()},t*1000+150)};
  },
  scale(el,ex){const ns=T.scale(ex.root,ex.type).map(p=>({p,d:'q'}));let hl=-1;
    el.innerHTML=card(esc(ex.cap||''),wide(ns.length*.9),'<button class="btn pri" data-a="u">Çıkarak çal</button><button class="btn" data-a="d">İnerek çal</button>');
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{clef:ex.clef,notes:ns,labels:n=>T.nameTR(n.p),hl:hl>=0?{[hl]:'var(--accent)'}:null,click:true});
    watch(svg,draw);onStop(()=>{if(hl>=0){hl=-1;draw()}});
    const run=idx=>{stopAll();idx.forEach((j,i)=>{tone(fOf(ns[j].p),i*.42,.4);later(()=>{hl=j;draw()},i*420)});later(()=>{hl=-1;draw()},idx.length*420+200)};
    el.querySelector('[data-a=u]').onclick=()=>run(ns.map((_,i)=>i));el.querySelector('[data-a=d]').onclick=()=>run(ns.map((_,i)=>ns.length-1-i));
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(g){stopAll();tone(fOf(ns[+g.dataset.i].p),0,.9)}};
  },
  keyboard(el,ex){let hl={};const NM=['Do','Do♯/Re♭','Re','Re♯/Mi♭','Mi','Fa','Fa♯/Sol♭','Sol','Sol♯/La♭','La','La♯/Si♭','Si'];
    el.innerHTML=card(esc(ex.cap||''),'<div class="fig kb"><svg></svg></div><p class="kb-out muted">Bir tuşa dokun</p>');
    const svg=el.querySelector('svg'),out=el.querySelector('.kb-out'),draw=()=>keyboard(svg,{from:ex.from||60,to:ex.to||72,hl,names:true});watch(svg,draw);
    svg.onclick=e=>{const g=e.target.closest('g[data-m]');if(!g)return;const m=+g.dataset.m;stopAll();tone(T.freq(m),0,1);hl={[m]:'var(--purple)'};draw();out.textContent=`${NM[m%12]}${Math.floor(m/12)-1}`;later(()=>{hl={};draw()},700)};
  },
  keysig(el,ex){let k=ex.list[0];
    el.innerHTML=card('',`<div class="fig"><svg></svg></div><p class="ks-out"></p>`,ex.list.map(x=>`<button class="btn" data-k="${x}">${x>0?x+' ♯':(-x)+' ♭'}</button>`).join('')+'<button class="btn pri" data-a="p">Dizisini çal</button>');
    const svg=el.querySelector('svg'),out=el.querySelector('.ks-out');
    const draw=()=>{const e=T.KEYS.find(x=>x.k===k);staff(svg,{key:k,notes:T.scale(e.M+'4','major').map(p=>({p,d:'q'})),labels:n=>T.nameTR(n.p)});
      out.innerHTML=`<b>${esc(T.keyName(e.M))}</b> · relatifi <b>${esc(T.keyName(e.m,true))}</b> · ${Math.abs(k)} ${k>0?'diyez':'bemol'}`;
      el.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',+b.dataset.k===k))};
    watch(svg,draw);
    el.querySelector('.ex-btns').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k){k=+b.dataset.k;draw()}else{stopAll();const e2=T.KEYS.find(x=>x.k===k);T.scale(e2.M+'4','major').forEach((n,i)=>tone(fOf(n),i*.4,.38))}};
  },
  intervals(el,ex){const r=T.parse(ex.root),items=[];ex.list.forEach((s,i)=>{const u=T.intervalUp(r,s);items.push({p:r,d:'h',iv:null},{p:u,d:'h',iv:T.IV_BY_SEMIS[s].n,s});if(i<ex.list.length-1)items.push({bar:true})});
    let hl={};
    el.innerHTML=card('Bir aralığa dokun: önce ardışık, sonra birlikte çalar',wide(ex.list.length*2.3),'<button class="btn pri" data-a="p">Hepsini sırayla çal</button>');
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{notes:items,labels:n=>n.iv?n.iv.replace(' (oktav)','').replace(' (triton)',''):'',hl,click:true});watch(svg,draw);onStop(()=>{hl={};draw()});
    const playOne=(j,t=0)=>{const a=items.filter(x=>!x.bar),lo=a[j*2],hi=a[j*2+1];tone(fOf(lo.p),t,.6);tone(fOf(hi.p),t+.65,.6);chordTone([fOf(lo.p),fOf(hi.p)],t+1.35,.9)};
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(!g)return;const j=Math.floor(+g.dataset.i/2);stopAll();hl={[j*2]:'var(--purple)',[j*2+1]:'var(--purple)'};draw();playOne(j);later(()=>{hl={};draw()},2300)};
    el.querySelector('[data-a=p]').onclick=()=>{stopAll();ex.list.forEach((s,j)=>{playOne(j,j*2.5);later(()=>{hl={[j*2]:'var(--accent)',[j*2+1]:'var(--accent)'};draw()},j*2500)});later(()=>{hl={};draw()},ex.list.length*2500)};
  },
  chords(el,ex,prog){const items=ex.list.map(([r,t,i])=>({chord:T.chord(r,t,i||0),d:prog?'h':'w',name:T.nameTR(T.parse(r))+' '+T.CHORDS[t].tr+(i?` (${T.INV_TR[i]})`:'')}));let hl=-1;
    el.innerHTML=card(esc(ex.cap||''),wide(items.length*1.4),`<button class="btn pri" data-a="p">${prog?'Bağlantıyı çal':'Sırayla çal'}</button>`);
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{notes:items,labels:n=>n.name.replace(' majör',' M').replace(' minör',' m'),hl:hl>=0?{[hl]:'var(--accent)'}:null,click:true});watch(svg,draw);onStop(()=>{if(hl>=0){hl=-1;draw()}});
    const fs=c=>c.chord.map(fOf);
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(!g)return;const c=items[+g.dataset.i];stopAll();c.chord.forEach((n,i)=>tone(fOf(n),i*.25,.5));chordTone(fs(c),c.chord.length*.25+.1,1.3)};
    el.querySelector('[data-a=p]').onclick=()=>{stopAll();const d=prog?1.1:1.5;items.forEach((c,j)=>{chordTone(fs(c),j*d,d*.95);later(()=>{hl=j;draw()},j*d*1000)});later(()=>{hl=-1;draw()},items.length*d*1000)};
  },
  progression(el,ex){RENDER.chords(el,ex,true)},
  makam(el,ex){const m=T.MAKAM[ex.id],ns=m.p.map(x=>perdeNote(x));let hl=-1;
    el.innerHTML=card(`<b>${esc(m.n)}</b> · durak ${esc(m.p[0])} · güçlü ${esc(m.guclu)} · seyir ${esc(m.seyir.toLowerCase())}`,wide(8)+'<div class="fig strip"><svg class="sp"></svg></div>','<button class="btn pri" data-a="u">Komalı çal</button><button class="btn" data-a="ud">Çıkıp inerek</button><button class="btn" data-a="eq">Piyano akordunda</button>');
    const svg=el.querySelector('.st'),sp=el.querySelector('.sp'),draw=()=>staff(svg,{notes:ns,labels:n=>n.perde,hl:hl>=0?{[hl]:'var(--accent)'}:null,click:true});
    watch(svg,draw);watch(sp,()=>komaStrip(sp,T.makamSteps(m),{names:m.p,mark:[m.p[0],m.guclu]}));onStop(()=>{if(hl>=0){hl=-1;draw()}});
    const run=(idx,eq)=>{stopAll();idx.forEach((j,i)=>{tone((eq?T.komaEq:T.komaFreq)(ns[j].k),i*.5,.47,eq?'piano':'ney');later(()=>{hl=j;draw()},i*500)});later(()=>{hl=-1;draw()},idx.length*500+100)};
    const UP=[0,1,2,3,4,5,6,7];
    el.querySelector('[data-a=u]').onclick=()=>run(UP);el.querySelector('[data-a=ud]').onclick=()=>run([...UP,6,5,4,3,2,1,0]);el.querySelector('[data-a=eq]').onclick=()=>run(UP,true);
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(!g)return;const j=+g.dataset.i;stopAll();tone(T.komaFreq(ns[j].k),0,1.1,'ney');hl=j;draw();later(()=>{hl=-1;draw()},1100)};
  },
  phrase(el,ex){const m=T.MAKAM[ex.id];let ph,ns,hl=-1;
    const gen=()=>{ph=T.makamPhrase(ex.id);ns=ph.map(x=>perdeNote(x.perde,x.b))};gen();
    el.innerHTML=card(`<b>${esc(m.n)}</b> için kurallara göre üretilmiş örnek ezgi (gerçek eser değildir) · seyir: ${esc(m.seyir.toLowerCase())}`,wide(14),'<button class="btn pri" data-a="p">Ezgiyi dinle</button><button class="btn" data-a="n">Yeni örnek</button>');
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{notes:ns,labels:n=>n.perde.split(' ').pop().slice(0,6),hl:hl>=0?{[hl]:'var(--accent)'}:null});watch(svg,draw);onStop(()=>{if(hl>=0){hl=-1;draw()}});
    el.querySelector('[data-a=p]').onclick=()=>{stopAll();const t=playSeq(ns.map((n,i)=>({f:T.komaFreq(n.k),b:ph[i].b,kind:'ney',on:()=>{hl=i;draw()}})),110,{kind:'ney'});later(()=>{hl=-1;draw()},t*1000+100)};
    el.querySelector('[data-a=n]').onclick=()=>{stopAll();gen();draw()};
  },
  cins(el,ex){el.innerHTML=card('Dügâh perdesinden başlatılmıştır. Satıra dokun: dörtlü/beşli çıkıp iner.',`<div class="cins-list">${ex.ids.map(id=>{const c=T.CINS[id];return `<button class="cins" data-id="${id}"><span>${esc(c.n)}<small>${c.k.map(k=>T.AEU_IV[k].s).join(' ')} · ${c.k.reduce((a,b)=>a+b,0)} koma</small></span><svg></svg></button>`}).join('')}</div>`);
    el.querySelectorAll('.cins').forEach(b=>{const c=T.CINS[b.dataset.id],svg=b.querySelector('svg');watch(svg,()=>komaStrip(svg,c.k));
      b.onclick=()=>{stopAll();const ps=[9];c.k.forEach(k=>ps.push(ps[ps.length-1]+k));const idx=[...ps.keys(),...[...ps.keys()].reverse().slice(1)];idx.forEach((j,n)=>tone(T.komaFreq(ps[j]),n*.45,.43,'ney'));b.classList.add('on');later(()=>b.classList.remove('on'),idx.length*450)}});
  },
  usul(el,ex){let cur=null,hi=-1,tempo=1;
    el.innerHTML=card('Kutuların genişliği vuruşun kaç zaman sürdüğünü gösterir. Düm: kuvvetli (pes), Tek/Ke: zayıf (tiz).',`<div class="usul-list">${ex.ids.map(id=>{const u=T.USUL[id];return `<div class="usul" data-id="${id}"><div class="usul-h"><b>${esc(u.n)}</b><span class="muted">${u.z} zaman · ${u.mertebe}</span><button class="btn sm" data-id="${id}">Çal (2 devir)</button></div><div class="usul-bar">${u.v.map(([k,z],i)=>`<span class="v v${k}" data-i="${i}" style="flex:${z}">${z>1?{D:'Düüm',T:'Teek',K:'Kee'}[k]:T.VURUS_TR[k]}</span>`).join('')}</div></div>`}).join('')}</div>`,
      '<span class="setl">Tempo</span><div class="seg" data-t><button data-v=".75" aria-pressed="false">Yavaş</button><button data-v="1" aria-pressed="true">Orta</button><button data-v="1.3" aria-pressed="false">Hızlı</button></div>');
    const paint=()=>el.querySelectorAll('.usul').forEach(u=>u.querySelectorAll('.v').forEach(v=>v.classList.toggle('on',u.dataset.id===cur&&+v.dataset.i===hi)));
    onStop(()=>{cur=null;hi=-1;paint()});
    el.querySelector('[data-t]').onclick=e=>{const b=e.target.closest('button');if(!b)return;tempo=+b.dataset.v;el.querySelectorAll('[data-t] button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
    el.querySelectorAll('button[data-id]').forEach(b=>b.onclick=()=>{stopAll();const id=b.dataset.id,u=T.USUL[id];cur=id;const bpm=(u.z>=5?190:120)*tempo,beat=60/bpm;let t=0;
      for(let c=0;c<2;c++)u.v.forEach(([k,z],i)=>{drum(k,t);later(()=>{hi=i;paint()},t*1000);t+=z*beat});later(()=>{cur=null;hi=-1;paint()},t*1000+150)});
  },
  koma(el){let mark=null;
    el.innerHTML=card('Dügâh (La) ile Bûselik (Si) arası bir tam ses: piyanoda 2 yarım ses, AEU\'da 9 koma.','<div class="fig ruler"><svg></svg></div><p class="kb-out muted"></p>','<button class="btn" data-k="13">Dügâh → Kürdî (4)</button><button class="btn" data-k="14">Dügâh → Dik kürdî (5)</button><button class="btn" data-k="17">Dügâh → Segâh (8)</button><button class="btn" data-a="cmp">Segâh, sonra piyanodaki Si</button>');
    const svg=el.querySelector('svg'),out=el.querySelector('.kb-out');
    const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const x0=Math.min(84,W*.18),x1=W-14,w=x1-x0,y1=H*.28,y2=H*.66;let s='';
      s+=`<text x="${x0-10}" y="${y1+5}" text-anchor="end" style="font-size:13px;font-weight:600">Piyano</text><text x="${x0-10}" y="${y2+5}" text-anchor="end" style="font-size:13px;font-weight:600">AEU</text>`;
      [0,.5].forEach(a=>s+=`<rect x="${x0+w*a+2}" y="${y1-13}" width="${w/2-4}" height="26" rx="7" fill="var(--navy2)" fill-opacity="${a?.9:.6}"/><text x="${x0+w*(a+.25)}" y="${y1+5}" text-anchor="middle" style="font-size:12px;font-weight:600;fill:#fff">yarım ses</text>`);
      for(let k=0;k<9;k++)s+=`<rect x="${x0+w*k/9+1.5}" y="${y2-13}" width="${w/9-3}" height="26" rx="5" fill="var(--purple)" fill-opacity="${mark&&k<mark-9?.95:.3}"/>`;
      [[4,'Kürdî'],[5,'Dik kürdî'],[8,'Segâh']].forEach(([k,n],i)=>{const x=x0+w*k/9;s+=`<line x1="${x}" x2="${x}" y1="${y2-20}" y2="${y2+20}" stroke="var(--accent)" stroke-width="2"/><text x="${x}" y="${i===1?y2+36:y2-26}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent)">${n}</text>`});
      s+=`<text x="${x0}" y="${H-4}" style="font-size:12px;fill:var(--mute)">Dügâh (La)</text><text x="${x1}" y="${H-4}" text-anchor="end" style="font-size:12px;fill:var(--mute)">Bûselik (Si)</text>`;svg.innerHTML=s};
    watch(svg,draw);
    el.querySelector('.ex-btns').onclick=e=>{const b=e.target.closest('button');if(!b)return;stopAll();
      if(b.dataset.k){const k=+b.dataset.k;mark=k;draw();tone(T.komaFreq(9),0,.8,'ney');tone(T.komaFreq(k),.9,1.1,'ney');out.textContent=`${k-9} koma = yaklaşık ${Math.round((k-9)*1200/53)} sent`}
      else{mark=17;draw();tone(T.komaFreq(17),0,1.1,'ney');tone(T.komaEq(18),1.3,1.1,'piano');out.textContent='Segâh, piyanodaki Si\'den yaklaşık 15 sent pestir.'}};
  },
  perdeler(el){const names=['Rast','Dügâh','Segâh','Çargâh','Nevâ','Hüseynî','Eviç','Gerdaniye','Muhayyer'],ns=names.map(x=>perdeNote(x));let hl=-1;
    const ara=['Kürdî','Dik kürdî','Bûselik','Nîm hicaz','Hicaz','Bayatî','Acem'];
    el.innerHTML=card('Ana perdeler (Rast\'tan Muhayyer\'e). Notaya dokun.',wide(9),ara.map(x=>`<button class="btn sm" data-p="${esc(x)}">${esc(x)}</button>`).join(''));
    const svg=el.querySelector('svg'),draw=()=>staff(svg,{notes:ns,labels:n=>n.perde,hl:hl>=0?{[hl]:'var(--accent)'}:null,click:true});watch(svg,draw);
    svg.onclick=e=>{const g=e.target.closest('g[data-i]');if(!g)return;const j=+g.dataset.i;stopAll();hl=j;draw();tone(T.komaFreq(ns[j].k),0,1,'ney');later(()=>{hl=-1;draw()},1000)};
    el.querySelector('.ex-btns').onclick=e=>{const b=e.target.closest('button[data-p]');if(!b)return;stopAll();tone(T.komaFreq(T.PERDE[b.dataset.p][0]),0,1,'ney')};
  },
  transpose(el,ex){const m=T.MAKAM[ex.id],ks=T.makamSteps(m),N={0:'Rast',9:'Dügâh',22:'Çargâh',31:'Nevâ'};
    el.innerHTML=card(`${esc(m.n)} dizisi farklı perdelerden: aralıklar aynı kalır, perdeler değişir.`,`<div class="cins-list">${ex.to.map(b=>`<button class="cins" data-b="${b}"><span>${esc(N[b]||b)} perdesinden<small>${b===T.PERDE[m.p[0]][0]?'asıl yeri':'göçürülmüş'}</small></span><svg></svg></button>`).join('')}</div>`);
    el.querySelectorAll('.cins').forEach(b=>{const svg=b.querySelector('svg');watch(svg,()=>komaStrip(svg,ks));
      b.onclick=()=>{stopAll();const base=+b.dataset.b,ps=[base];ks.forEach(k=>ps.push(ps[ps.length-1]+k));ps.forEach((k,i)=>tone(T.komaFreq(k),i*.45,.43,'ney'));b.classList.add('on');later(()=>b.classList.remove('on'),ps.length*450)}});
  }
};
