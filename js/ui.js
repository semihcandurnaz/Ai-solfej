// Küçük arayüz yardımcıları
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const rand=n=>Math.floor(Math.random()*n);
export const pick=a=>a[rand(a.length)];
export const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export const h=(sel,root=document)=>root.querySelector(sel);
export const hh=(sel,root=document)=>[...root.querySelectorAll(sel)];

// Her svg için tek ResizeObserver; yeniden çağrıldığında çizim fonksiyonu değişir
const RO=new ResizeObserver(es=>es.forEach(e=>{const f=e.target._draw;if(f)try{f()}catch(err){console.error(err)}}));
export function watch(svg,draw){svg._draw=draw;RO.observe(svg);requestAnimationFrame(()=>{try{draw()}catch(e){console.error(e)}})}

export function ring(p,size=96,stroke=10,col='var(--purple)',label=''){
  const r=(size-stroke)/2,c=2*Math.PI*r,v=Math.max(0,Math.min(100,p));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="%${Math.round(v)}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${stroke}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c*v/100} ${c}" transform="rotate(-90 ${size/2} ${size/2})"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="font-size:${size/4.6}px;font-weight:700;fill:var(--ink)">${label||Math.round(v)+'%'}</text></svg>`;
}
export const fmtMin=s=>{const m=Math.round(s/60);return m<60?`${m} dk`:`${Math.floor(m/60)} sa ${m%60} dk`};
export const fmtDate=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'short'});
export const fmtTime=t=>new Date(t).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

let toastT;
export function toast(msg){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.appendChild(el)}
  el.textContent=msg;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2600)}

// segment kontrol
export function segHTML(id,opts,val){return `<div class="seg" id="${id}" role="group">${opts.map(([v,l])=>`<button data-v="${v}" aria-pressed="${String(v)===String(val)}">${l}</button>`).join('')}</div>`}
export function bindSeg(root,id,fn){const el=root.querySelector('#'+id);if(!el)return;el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;el.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)})}
export const segVal=(root,id)=>root.querySelector('#'+id+' [aria-pressed=true]')?.dataset.v;
