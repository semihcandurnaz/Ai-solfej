// Web Audio ses motoru: piyano, ney benzeri üflemeli ton, vurmalı (düm/tek), metronom.
// Her yeni çalma isteği stopAll() ile öncekini susturur; böylece sesler üst üste binmez.

let ac=null,bus=null,timers=[];
const resetHooks=new Set();

export function ctx(){
  try{
    if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C()}
    if(ac.state==='suspended')ac.resume();
    if(!bus){bus=ac.createGain();bus.gain.value=.85;bus.connect(ac.destination)}
  }catch(e){return null}
  return ac;
}
export const audioOK=()=>!!(window.AudioContext||window.webkitAudioContext);
export const now=()=>ac?ac.currentTime:0;
export function later(fn,ms){const id=setTimeout(fn,ms);timers.push(id);return id}
export function onStop(fn){resetHooks.add(fn);return()=>resetHooks.delete(fn)}
export function clearHooks(){resetHooks.clear()}

export function stopAll(){
  timers.forEach(clearTimeout);timers=[];
  metro.stop(true);
  resetHooks.forEach(f=>{try{f()}catch(e){}});
  const c=ctx();if(!c)return;
  if(bus){const b=bus,t=c.currentTime;b.gain.cancelScheduledValues(t);b.gain.setValueAtTime(b.gain.value,t);b.gain.linearRampToValueAtTime(0,t+.03);setTimeout(()=>{try{b.disconnect()}catch(e){}},200)}
  bus=c.createGain();bus.gain.value=.85;bus.connect(c.destination);
}

const TIMBRE={
  piano:{p:[[1,.55,'triangle'],[2,.22,'sine'],[3,.08,'sine'],[4,.04,'sine']],a:.008,decay:true},
  ney:{p:[[1,.46,'sine'],[2,.12,'sine'],[3,.05,'sine']],a:.07,decay:false,breath:true},
  soft:{p:[[1,.5,'sine'],[2,.06,'sine']],a:.02,decay:false}
};
export function tone(f,t=0,d=.8,kind='piano',vol=1){
  const c=ctx();if(!c||!f)return;const T=c.currentTime+t+.02,tb=TIMBRE[kind]||TIMBRE.piano;
  const g=c.createGain();g.connect(bus);g.gain.setValueAtTime(0,T);
  if(tb.decay){g.gain.linearRampToValueAtTime(.5*vol,T+tb.a);g.gain.exponentialRampToValueAtTime(.12*vol,T+Math.max(.15,d*.85));g.gain.linearRampToValueAtTime(0,T+d+.08)}
  else{g.gain.linearRampToValueAtTime(.45*vol,T+tb.a);g.gain.setValueAtTime(.45*vol,T+Math.max(tb.a,d-.08));g.gain.linearRampToValueAtTime(0,T+d+.05)}
  for(const[h,a,w]of tb.p){const o=c.createOscillator(),og=c.createGain();o.type=w;o.frequency.value=f*h;og.gain.value=a;
    if(tb.breath&&h===1){const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=5;lg.gain.value=f*.004;lfo.connect(lg);lg.connect(o.frequency);lfo.start(T+.25);lfo.stop(T+d+.15)}
    o.connect(og);og.connect(g);o.start(T);o.stop(T+d+.15)}
  if(tb.breath){const n=noise(c,d+.1),bp=c.createBiquadFilter(),ng=c.createGain();bp.type='bandpass';bp.frequency.value=f*2;bp.Q.value=2;ng.gain.setValueAtTime(0,T);ng.gain.linearRampToValueAtTime(.025*vol,T+.05);ng.gain.linearRampToValueAtTime(0,T+d);n.connect(bp);bp.connect(ng);ng.connect(bus);n.start(T);n.stop(T+d+.1)}
}
export function chordTone(fs,t=0,d=1.2,kind='piano'){fs.forEach(f=>tone(f,t,d,kind,.7))}

let nbuf=null;
function noise(c,d){if(!nbuf||nbuf.sampleRate!==c.sampleRate){nbuf=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const x=nbuf.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
  const s=c.createBufferSource();s.buffer=nbuf;s.loop=true;return s}

export function click(t=0,accent=false){
  const c=ctx();if(!c)return;const T=c.currentTime+t+.02,o=c.createOscillator(),g=c.createGain();
  o.frequency.value=accent?1700:1100;g.gain.setValueAtTime(accent?.45:.3,T);g.gain.exponentialRampToValueAtTime(.001,T+.05);o.connect(g);g.connect(bus);o.start(T);o.stop(T+.06);
}
// Vurmalı: D düm (pes, dolgun), T tek (tiz, kuru), K ke (hafif tek)
export function drum(kind,t=0){
  const c=ctx();if(!c)return;const T=c.currentTime+t+.02;
  if(kind==='D'){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,T);o.frequency.exponentialRampToValueAtTime(55,T+.25);g.gain.setValueAtTime(.9,T);g.gain.exponentialRampToValueAtTime(.001,T+.45);o.connect(g);g.connect(bus);o.start(T);o.stop(T+.5)}
  const n=noise(c,.2),f=c.createBiquadFilter(),ng=c.createGain();f.type=kind==='D'?'lowpass':'bandpass';f.frequency.value=kind==='D'?400:kind==='T'?2600:3400;f.Q.value=kind==='D'?.7:1.4;
  const v=kind==='D'?.25:kind==='T'?.6:.32;ng.gain.setValueAtTime(v,T);ng.gain.exponentialRampToValueAtTime(.001,T+(kind==='D'?.2:.09));n.connect(f);f.connect(ng);ng.connect(bus);n.start(T);n.stop(T+.25);
  if(kind!=='D'){const o=c.createOscillator(),g=c.createGain();o.frequency.value=kind==='T'?520:620;g.gain.setValueAtTime(kind==='T'?.25:.12,T);g.gain.exponentialRampToValueAtTime(.001,T+.06);o.connect(g);g.connect(bus);o.start(T);o.stop(T+.08)}
}

// Sıralı çalma: [{f, b (vuruş), kind, onStart}] , bpm
export function playSeq(items,bpm=80,{kind='piano',countIn=0,clickAlong=false,beatsPerBar=4}={}){
  const b=60/bpm;let t=0;
  for(let i=0;i<countIn;i++)click(i*b,i%beatsPerBar===0);t=countIn*b;
  const start=t;
  items.forEach((it,i)=>{
    if(it.f||it.fs){it.fs?chordTone(it.fs,t,it.b*b*.95,it.kind||kind):tone(it.f,t,it.b*b*.92,it.kind||kind)}
    if(it.on)later(()=>it.on(i),t*1000);
    t+=it.b*b;
  });
  if(clickAlong){const total=(t-start)/b;for(let k=0;k<total;k++)click(start+k*b,k%beatsPerBar===0)}
  return t;
}

// Metronom (ileri planlamalı zamanlayıcı)
export const metro={
  on:false,bpm:80,bar:4,beat:0,next:0,id:null,cb:null,
  start(bpm,bar,cb){const c=ctx();if(!c)return;this.stop(true);this.on=true;this.bpm=bpm;this.bar=bar;this.beat=0;this.cb=cb;this.next=c.currentTime+.08;this.tick()},
  tick(){if(!this.on)return;const c=ctx();
    while(this.next<c.currentTime+.12){const acc=this.beat%this.bar===0,t=this.next-c.currentTime-.02;click(Math.max(0,t),acc);const bn=this.beat;
      if(this.cb)setTimeout(()=>this.on&&this.cb(bn%this.bar,bn),Math.max(0,t*1000));this.beat++;this.next+=60/this.bpm}
    this.id=setTimeout(()=>this.tick(),25)},
  stop(silent){this.on=false;clearTimeout(this.id);if(!silent&&this.cb)this.cb(-1,-1)}
};
