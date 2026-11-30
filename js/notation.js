// SVG nota yazım motoru: sol/fa anahtarı, donanım, ölçü işareti, süreler, noktalı nota,
// sus işaretleri, akor, ek çizgiler, değiştirme işaretleri ve koma sapması gösterimi.
import {step,keyAcc,beats,nameTR} from './theory.js';

const ACC={'-2':'𝄫','-1':'♭','0':'♮','1':'♯','2':'𝄪'};
const SHARP_STEPS=[38,35,39,36,33,37,34],FLAT_STEPS=[34,37,33,36,32,35,31]; // sol anahtarı konumları

export function staff(svg,o={}){
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return null;
  const clef=o.clef||'treble',base=clef==='bass'?18:30,items=o.notes||[];
  const g=Math.max(9,Math.min(o.gap||16,H/(o.labels?13:11))),bottomY=(o.labels?H*.47:H*.54)+2*g,mid=bottomY-2*g;
  const yOf=s=>bottomY-(s-base)*g/2;
  const ink='var(--ink)';let h='';
  for(let i=0;i<5;i++){const y=bottomY-i*g;h+=`<line x1="2" x2="${W-2}" y1="${y}" y2="${y}" stroke="var(--staff)" stroke-width="1.1"/>`}
  // anahtar
  if(clef==='treble')h+=`<text x="4" y="${yOf(base+2)+g*1.55}" class="mus" style="font-size:${g*6.4}px" fill="${ink}">𝄞</text>`;
  else h+=`<text x="6" y="${yOf(base+6)+g*1.9}" class="mus" style="font-size:${g*3.9}px" fill="${ink}">𝄢</text>`;
  let x=g*4.4;
  // donanım
  const k=o.key||0,off=clef==='bass'?-14:0;
  (k>0?SHARP_STEPS.slice(0,k):FLAT_STEPS.slice(0,-k)).forEach(s=>{h+=`<text x="${x}" y="${yOf(s+off)+g*(k>0?.62:.45)}" style="font-size:${g*2}px" fill="${ink}">${k>0?'♯':'♭'}</text>`;x+=g*1.05});
  if(k)x+=g*.4;
  if(o.time){h+=`<text x="${x+g*.9}" y="${mid-g*.05}" text-anchor="middle" class="tsig" style="font-size:${g*2.3}px">${o.time[0]}</text><text x="${x+g*.9}" y="${mid+g*1.95}" text-anchor="middle" class="tsig" style="font-size:${g*2.3}px">${o.time[1]}</text>`;x+=g*2.6}
  x+=g*.8;
  // otomatik ölçü çizgisi
  let seq=items;
  if(o.time&&o.autoBars!==false&&!items.some(n=>n.bar)){const barLen=o.time[0]*4/o.time[1];let acc=0;seq=[];items.forEach((n,i)=>{seq.push(n);acc+=beats(n);if(Math.abs(acc-barLen)<1e-6&&i<items.length-1){seq.push({bar:true});acc=0}else if(acc>barLen)acc-=barLen})}
  // genişlik dağıtımı
  const wOf=n=>n.bar?.9:(1+.45*Math.sqrt(beats(n)))*(n.koma||n.p&&n.showAcc?1.25:1);
  const units=seq.reduce((a,n)=>a+wOf(n),0),avail=W-x-g*1.4,u=Math.min(avail/Math.max(units,1),g*(o.maxUnit||6));
  const used=units*u,startX=o.center?x+(avail-used)/2:x;x=startX;
  const ka=keyAcc(k);let mem={};const xs=[];let idx=0,lowest=bottomY;
  const geo={yOf,base,g,bottomY,mid,xs,stepFromY:y=>Math.round((bottomY-y)/(g/2))+base};
  for(const n of seq){
    const w=wOf(n)*u;
    if(n.bar){h+=`<line x1="${x+w/2}" x2="${x+w/2}" y1="${mid-2*g}" y2="${bottomY}" stroke="var(--staff)" stroke-width="1.3"/>`;mem={};x+=w;continue}
    const i=idx++,cx=x+w*.5,col=(o.hl&&o.hl[i])||n.col||ink;xs.push(cx);
    let s=`<g data-i="${i}" ${o.click?'style="cursor:pointer"':''}><rect x="${x}" y="${mid-4.5*g}" width="${w}" height="${9*g}" fill="transparent"/>`;
    if(o.hl&&o.hl[i])s+=`<rect x="${cx-Math.min(w,g*4)/2}" y="${mid-3.6*g}" width="${Math.min(w,g*4)}" height="${7.2*g}" rx="${g*.6}" fill="${col}" fill-opacity=".12"/>`;
    if(n.rest){s+=rest(n.d,cx,mid,g,col,yOf,base)}
    else{
      const ps=n.chord||[n.p],sts=ps.map(step),rx=g*.62,ry=g*.44,hollow=n.d==='w'||n.d==='h';
      const avg=sts.reduce((a,b)=>a+b,0)/sts.length,up=avg<base+4;
      sts.forEach((st,j)=>{const y=yOf(st);lowest=Math.max(lowest,y);
        for(let l=base-2;l>=st;l-=2)s+=`<line x1="${cx-rx*1.7}" x2="${cx+rx*1.7}" y1="${yOf(l)}" y2="${yOf(l)}" stroke="var(--staff)" stroke-width="1.2"/>`;
        for(let l=base+10;l<=st;l+=2)s+=`<line x1="${cx-rx*1.7}" x2="${cx+rx*1.7}" y1="${yOf(l)}" y2="${yOf(l)}" stroke="var(--staff)" stroke-width="1.2"/>`;
        s+=`<ellipse cx="${cx}" cy="${y}" rx="${n.d==='w'?rx*1.1:rx}" ry="${ry}" transform="rotate(-20 ${cx} ${y})" fill="${hollow?'var(--card)':col}" stroke="${col}" stroke-width="${hollow?g*.16:1}"/>`;
        const p=ps[j];
        if(n.koma){s+=`<text x="${cx-rx-g*1.55}" y="${y+g*.55}" style="font-size:${g*1.8}px" fill="${col}">${n.koma<0?'♭':'♯'}</text><text x="${cx-rx-g*.5}" y="${y-g*.45}" style="font-size:12px;font-weight:700;fill:var(--accent)">${Math.abs(n.koma)}</text>`}
        else{const want=mem[st]??ka[p.l]??0;if(p.a!==want||n.showAcc){s+=`<text x="${cx-rx-g*1.45}" y="${y+g*.55}" style="font-size:${g*1.8}px" fill="${col}">${ACC[p.a]}</text>`}mem[st]=p.a}
        if(n.dot){const dy=(st-base)%2===0?-g/2:0;s+=`<circle cx="${cx+rx+g*.55}" cy="${y+dy}" r="${g*.17}" fill="${col}"/>`}
      });
      if(n.d!=='w'){const top=Math.max(...sts),bot=Math.min(...sts),sx=up?cx+rx*.93:cx-rx*.93,y0=up?yOf(bot):yOf(top),y1=up?yOf(top)-g*3.3:yOf(bot)+g*3.3;
        s+=`<line x1="${sx}" x2="${sx}" y1="${y0}" y2="${y1}" stroke="${col}" stroke-width="${g*.11}"/>`;
        const fl=n.d==='e'?1:n.d==='s'?2:0;for(let f=0;f<fl;f++){const fy=y1+(up?1:-1)*f*g*.8,dir=up?1:-1;s+=`<path d="M${sx} ${fy} C${sx+g*.2} ${fy+dir*g*.9} ${sx+g*1.3} ${fy+dir*g*1.2} ${sx+g*.85} ${fy+dir*g*2.5}" fill="none" stroke="${col}" stroke-width="${g*.16}"/>`}
        if(!up)lowest=Math.max(lowest,y1)}
    }
    const lab=o.labels&&o.labels(n,i);
    if(lab){const need=String(lab).length*7.2,crowd=need>w*.96,skip=crowd&&w<need*.5&&i%2===1;
      if(!skip)s+=`<text x="${cx}" y="${'LABY'}" ${crowd&&i%2===1?'dy="17"':''} text-anchor="middle" class="nlab" style="fill:${o.hl&&o.hl[i]?col:'var(--ink)'}">${lab}</text>`}
    h+=s+'</g>';x+=w;
  }
  if(o.end)h+=`<line x1="${W-6}" x2="${W-6}" y1="${mid-2*g}" y2="${bottomY}" stroke="var(--ink)" stroke-width="${g*.25}"/><line x1="${W-11}" x2="${W-11}" y1="${mid-2*g}" y2="${bottomY}" stroke="var(--staff)"/>`;
  const labY=Math.min(H-22,Math.max(bottomY+g*3.2,lowest+g*1.9));
  svg.innerHTML=h.replaceAll('"LABY"',`"${labY}"`);
  return geo;
}

function rest(d,cx,mid,g,col,yOf,base){
  if(d==='w')return `<rect x="${cx-g*.6}" y="${yOf(base+6)}" width="${g*1.2}" height="${g*.5}" fill="${col}"/>`;
  if(d==='h')return `<rect x="${cx-g*.6}" y="${yOf(base+4)-g*.5}" width="${g*1.2}" height="${g*.5}" fill="${col}"/>`;
  if(d==='q')return `<path d="M${cx-g*.35} ${mid-g*1.5} L${cx+g*.35} ${mid-g*.6} L${cx-g*.25} ${mid+g*.1} L${cx+g*.35} ${mid+g*.9} Q${cx-g*.6} ${mid+g*.6} ${cx-g*.1} ${mid+g*1.6}" fill="none" stroke="${col}" stroke-width="${g*.3}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return `<circle cx="${cx-g*.3}" cy="${mid-g*.45}" r="${g*.28}" fill="${col}"/><path d="M${cx-g*.3} ${mid-g*.25} Q${cx+g*.1} ${mid-g*.2} ${cx+g*.45} ${mid-g*.75} L${cx-g*.1} ${mid+g*1.2}" fill="none" stroke="${col}" stroke-width="${g*.16}"/>`;
}

// Piyano klavyesi
export function keyboard(svg,o={}){
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return null;
  const from=o.from??48,to=o.to??72,wk=[],bk=[];
  for(let m=from;m<=to;m++)([1,3,6,8,10].includes(m%12)?bk:wk).push(m);
  const kw=(W-4)/wk.length,kh=Math.min(H-(o.top||8)-4,kw*5.4),y0=o.top||Math.max(4,(H-kh)/2),pos={};let h='';
  const NM=['Do','','Re','','Mi','Fa','','Sol','','La','','Si'];
  wk.forEach((m,i)=>{const x=2+i*kw,c=o.hl&&o.hl[m];pos[m]=x+kw/2;
    h+=`<g data-m="${m}" style="cursor:pointer"><rect x="${x+1}" y="${y0}" width="${kw-2}" height="${kh}" rx="${Math.min(8,kw*.15)}" fill="${c||'var(--key)'}" stroke="var(--line)"/>`;
    if(o.names&&kw>22)h+=`<text x="${x+kw/2}" y="${y0+kh-10}" text-anchor="middle" style="font-size:${kw<34?11:13}px;fill:${c?'#fff':'var(--mute)'};font-weight:600">${NM[m%12]}</text>`;
    h+='</g>'});
  bk.forEach(m=>{const i=wk.indexOf(m-1),x=2+(i+1)*kw-kw*.31,c=o.hl&&o.hl[m];pos[m]=x+kw*.31;
    h+=`<g data-m="${m}" style="cursor:pointer"><rect x="${x}" y="${y0}" width="${kw*.62}" height="${kh*.6}" rx="${Math.min(5,kw*.1)}" fill="${c||'var(--keyb)'}"/></g>`});
  if(o.arc&&pos[o.arc[0]]!=null&&pos[o.arc[1]]!=null){const a=pos[o.arc[0]],b=pos[o.arc[1]];h+=`<path d="M${a} ${y0-3} Q${(a+b)/2} ${y0-30} ${b} ${y0-3}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>${o.arcLabel?`<text x="${(a+b)/2}" y="${y0-22}" text-anchor="middle" class="halo" style="font-size:13px;font-weight:700">${o.arcLabel}</text>`:''}`}
  svg.innerHTML=h;return {pos};
}

// AEU aralık şeridi (koma)
export const AEU_COL={4:'var(--tq)',5:'var(--tq)',8:'var(--purple)',9:'var(--navy2)',12:'var(--accent)'};
export function komaStrip(svg,ks,o={}){
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const tot=ks.reduce((a,b)=>a+b,0),sc=(W-4)/tot,hh=Math.min(42,H-30),y=Math.max(4,(H-hh-(o.names?22:0))/2);let h='',x=2;
  ks.forEach((k,i)=>{const bw=k*sc,c=o.dim?'var(--soft)':AEU_COL[k]||'var(--purple)';h+=`<rect x="${x+1.5}" y="${y}" width="${bw-3}" height="${hh}" rx="8" fill="${c}"/>`;
    if(!o.dim){const L={4:'B',5:'S',8:'K',9:'T',12:'A'}[k]||k;h+=`<text x="${x+bw/2}" y="${y+hh/2+5}" text-anchor="middle" style="font-size:13px;font-weight:700;fill:#fff">${bw>38?L+' '+k:L}</text>`}
    x+=bw});
  if(o.dim){h=`<rect x="2" y="${y}" width="${W-4}" height="${hh}" rx="8" fill="var(--soft)"/>`;}
  if(o.dim)h+=`<text x="${W/2}" y="${y+hh/2+5}" text-anchor="middle" style="font-size:14px;font-weight:600;fill:var(--mute)">${o.dimText||'Dinle ve tahmin et'}</text>`;
  if(o.names&&!o.dim){let xx=2;o.names.forEach((nm,i)=>{const lab=i===0||i===o.names.length-1||W>560;if(lab)h+=`<text x="${Math.min(W-4,Math.max(4,xx))}" y="${y+hh+18}" text-anchor="${i===0?'start':i===o.names.length-1?'end':'middle'}" style="font-size:12px;fill:${o.mark&&o.mark.includes(nm)?'var(--accent)':'var(--mute)'};font-weight:${o.mark&&o.mark.includes(nm)?700:400}">${nm}</text>`;xx+=(ks[i]||0)*sc})}
  svg.innerHTML=h;
}
