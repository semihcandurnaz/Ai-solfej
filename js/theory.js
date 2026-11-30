// Müzik teorisi çekirdeği: nota yazımı, diziler, aralıklar, akorlar, donanımlar,
// Türk müziği perdeleri (AEU, 53 koma), cinsler, makamlar ve usuller.

export const LET = ['C','D','E','F','G','A','B'];
export const TR = ['Do','Re','Mi','Fa','Sol','La','Si'];
const NAT = [0,2,4,5,7,9,11];
const ACC_TXT = {'-2':'𝄫','-1':'♭','0':'','1':'♯','2':'𝄪'};

// Nota: {l:0..6 (Do..Si), a:-2..2, o:oktav}
export function parse(s){
  const m=/^([A-G])(##|#|bb|b|n)?(-?\d)$/.exec(s.trim());
  if(!m) throw new Error('Nota çözülemedi: '+s);
  const a={'#':1,'##':2,'b':-1,'bb':-2,'n':0}[m[2]]??0;
  return {l:LET.indexOf(m[1]),a,o:+m[3]};
}
export const step=n=>n.l+7*n.o;
export const midi=n=>12*(n.o+1)+NAT[n.l]+n.a;
export const freq=m=>440*2**((m-69)/12);
export const nameTR=n=>TR[n.l]+ACC_TXT[n.a];
export const nameOct=n=>nameTR(n)+n.o;
export const eq=(x,y)=>x.l===y.l&&x.a===y.a&&x.o===y.o;
export const fromStep=(s,a=0)=>({l:((s%7)+7)%7,a,o:Math.floor(s/7)});

// Belirli bir harf uzaklığında ve yarım ses uzaklığında nota yaz
export function spell(root,letters,semis){
  const s=step(root)+letters, n=fromStep(s,0);
  n.a=midi(root)+semis-midi(n);
  return n;
}

// Diziler
export const SCALES={
  major:{tr:'majör',p:[2,2,1,2,2,2,1]},
  minor:{tr:'doğal minör',p:[2,1,2,2,1,2,2]},
  harmonic:{tr:'armonik minör',p:[2,1,2,2,1,3,1]},
  melodic:{tr:'melodik minör (çıkış)',p:[2,1,2,2,2,2,1]},
  ionian:{tr:'İyon',p:[2,2,1,2,2,2,1]},dorian:{tr:'Dor',p:[2,1,2,2,2,1,2]},phrygian:{tr:'Frig',p:[1,2,2,2,1,2,2]},
  lydian:{tr:'Lidya',p:[2,2,2,1,2,2,1]},mixolydian:{tr:'Miksolidya',p:[2,2,1,2,2,1,2]},aeolian:{tr:'Eol',p:[2,1,2,2,1,2,2]},locrian:{tr:'Lokriyen',p:[1,2,2,1,2,2,2]},
  chromatic:{tr:'kromatik',p:[1,1,1,1,1,1,1,1,1,1,1,1]}
};
export function scale(root,type){
  const r=typeof root==='string'?parse(root):root,p=SCALES[type].p;
  if(type==='chromatic'){ // çıkışta diyezli yazım
    const SP=[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1],[6,0]],m0=midi(r);
    return Array.from({length:13},(_,i)=>{const m=m0+i,[l,a]=SP[((m%12)+12)%12];return{l,a,o:Math.floor(m/12)-1}})}
  const out=[r];let semis=0;
  p.forEach((x,i)=>{semis+=x;out.push(spell(r,i+1,semis))});
  return out;
}

// Aralıklar
const REF={1:0,2:2,3:4,4:5,5:7,6:9,7:11,8:12};
const PERF=new Set([1,4,5,8]);
export const SUF={1:"1'li",2:"2'li",3:"3'lü",4:"4'lü",5:"5'li",6:"6'lı",7:"7'li",8:"8'li"};
export function interval(a,b){
  let num=step(b)-step(a)+1, semis=midi(b)-midi(a);
  let comp=0; while(num>8){num-=7;semis-=12;comp++}
  const d=semis-REF[num];let q;
  if(PERF.has(num)) q=d===0?'tam':d===1?'artık':d===-1?'eksik':d>1?'çift artık':'çift eksik';
  else q=d===0?'büyük':d===-1?'küçük':d===1?'artık':d===-2?'eksik':'?';
  return {num,q,semis:midi(b)-midi(a),name:`${q} ${SUF[num]}${num===8&&q==='tam'?' (oktav)':''}${comp?' + '+comp+' oktav':''}`};
}
// yarım ses sayısından en yaygın aralık adı
export const IV_BY_SEMIS=[
  {s:0,n:"tam 1'li (eşses)",num:1},{s:1,n:"küçük 2'li",num:2},{s:2,n:"büyük 2'li",num:2},{s:3,n:"küçük 3'lü",num:3},{s:4,n:"büyük 3'lü",num:3},
  {s:5,n:"tam 4'lü",num:4},{s:6,n:"artık 4'lü (triton)",num:4},{s:7,n:"tam 5'li",num:5},{s:8,n:"küçük 6'lı",num:6},{s:9,n:"büyük 6'lı",num:6},
  {s:10,n:"küçük 7'li",num:7},{s:11,n:"büyük 7'li",num:7},{s:12,n:"tam 8'li (oktav)",num:8}];
export function intervalUp(root,s){const iv=IV_BY_SEMIS[s];return spell(root,iv.num-1,s)}

// Akorlar
export const CHORDS={
  M:{tr:'majör',iv:[[2,4],[4,7]]},m:{tr:'minör',iv:[[2,3],[4,7]]},dim:{tr:'eksik',iv:[[2,3],[4,6]]},aug:{tr:'artık',iv:[[2,4],[4,8]]},
  dom7:{tr:'dominant 7',iv:[[2,4],[4,7],[6,10]]},maj7:{tr:'majör 7',iv:[[2,4],[4,7],[6,11]]},m7:{tr:'minör 7',iv:[[2,3],[4,7],[6,10]]},hdim7:{tr:'yarım eksik 7',iv:[[2,3],[4,6],[6,10]]}
};
export function chord(root,type,inv=0){
  const r=typeof root==='string'?parse(root):root;
  let ns=[r,...CHORDS[type].iv.map(([l,s])=>spell(r,l,s))];
  for(let i=0;i<inv;i++){const n=ns.shift();ns.push({...n,o:n.o+1})}
  return ns;
}
export const INV_TR=['kök durum','1. çevrim','2. çevrim','3. çevrim'];

// Donanımlar: + diyez, - bemol
export const KEYS=[
  {k:0,M:'C',m:'A'},{k:1,M:'G',m:'E'},{k:2,M:'D',m:'B'},{k:3,M:'A',m:'F#'},{k:4,M:'E',m:'C#'},{k:5,M:'B',m:'G#'},{k:6,M:'F#',m:'D#'},{k:7,M:'C#',m:'A#'},
  {k:-1,M:'F',m:'D'},{k:-2,M:'Bb',m:'G'},{k:-3,M:'Eb',m:'C'},{k:-4,M:'Ab',m:'F'},{k:-5,M:'Db',m:'Bb'},{k:-6,M:'Gb',m:'Eb'},{k:-7,M:'Cb',m:'Ab'}];
export const SHARP_ORDER=[3,0,4,1,5,2,6]; // Fa Do Sol Re La Mi Si
export const FLAT_ORDER=[6,2,5,1,4,0,3];  // Si Mi La Re Sol Do Fa
export function keyAcc(k){const m={};if(k>0)SHARP_ORDER.slice(0,k).forEach(l=>m[l]=1);if(k<0)FLAT_ORDER.slice(0,-k).forEach(l=>m[l]=-1);return m}
export const keyName=(s,minor)=>{const n=parse(s+'4');return nameTR(n)+(minor?' minör':' majör')};

// Nota dizgesi: "C4q D4q E4h | r:q [C4 E4 G4]h. Bb3e"
// süre: w h q e s, nokta: .
export const DUR={w:4,h:2,q:1,e:.5,s:.25};
export function parseSeq(str){
  const out=[];
  const re=/\[([^\]]+)\](w|h|q|e|s)(\.?)|r:(w|h|q|e|s)(\.?)|([A-G](?:##|#|bb|b|n)?-?\d)(w|h|q|e|s)(\.?)|(\|)/g;let m;
  while((m=re.exec(str))){
    if(m[1]) out.push({chord:m[1].trim().split(/\s+/).map(parse),d:m[2],dot:!!m[3]});
    else if(m[4]) out.push({rest:true,d:m[4],dot:!!m[5]});
    else if(m[6]) out.push({p:parse(m[6]),d:m[7],dot:!!m[8]});
    else if(m[9]) out.push({bar:true});
  }
  return out;
}
export const beats=n=>DUR[n.d]*(n.dot?1.5:1);

// ---------------- TÜRK MÜZİĞİ (Arel–Ezgi–Uzdilek) ----------------
// Koma: oktavın 1/53'ü. Perde konumu Rast (yazılı Sol4) = 0 koma kabul edilerek verilmiştir.
// [koma, dizekteki yazılı nota adımı (Do4=0), yazılı notadan koma sapması]
export const PERDE={
  'Irak':[-5,3,4],'Rast':[0,4,0],'Dügâh':[9,5,0],'Kürdî':[13,6,-5],'Dik kürdî':[14,6,-4],'Segâh':[17,6,-1],'Bûselik':[18,6,0],
  'Çargâh':[22,7,0],'Nîm hicaz':[26,7,4],'Hicaz':[27,7,5],'Nevâ':[31,8,0],'Bayatî':[35,9,-5],'Hüseynî':[40,9,0],'Acem':[44,10,0],
  'Eviç':[48,10,4],'Gerdaniye':[53,11,0],'Muhayyer':[62,12,0]};
export const KOMA_BASE=440*2**(-9/53); // Rast; Dügâh = 440 Hz
export const komaFreq=k=>KOMA_BASE*2**(k/53);
export const komaEq=k=>KOMA_BASE*2**(Math.round(k*1200/53/100)/12); // piyanodaki en yakın ses
export const komaCents=k=>k*1200/53;

export const AEU_IV={
  4:{s:'B',n:'Bakiye'},5:{s:'S',n:'Küçük mücenneb'},8:{s:'K',n:'Büyük mücenneb'},9:{s:'T',n:'Tanînî'},12:{s:'A',n:'Artık ikili'}};

export const CINS={
  'cargah4':{n:'Çârgâh dörtlüsü',k:[9,9,4]},'buselik4':{n:'Bûselik dörtlüsü',k:[9,4,9]},'kurdi4':{n:'Kürdî dörtlüsü',k:[4,9,9]},
  'rast4':{n:'Rast dörtlüsü',k:[9,8,5]},'ussak4':{n:'Uşşak dörtlüsü',k:[8,5,9]},'hicaz4':{n:'Hicaz dörtlüsü',k:[5,12,5]},
  'cargah5':{n:'Çârgâh beşlisi',k:[9,9,4,9]},'buselik5':{n:'Bûselik beşlisi',k:[9,4,9,9]},'kurdi5':{n:'Kürdî beşlisi',k:[4,9,9,9]},
  'rast5':{n:'Rast beşlisi',k:[9,8,5,9]},'huseyni5':{n:'Hüseynî beşlisi',k:[8,5,9,9]},'hicaz5':{n:'Hicaz beşlisi',k:[5,12,5,9]}};

export const MAKAM={
  rast:{n:'Rast',p:['Rast','Dügâh','Segâh','Çargâh','Nevâ','Hüseynî','Eviç','Gerdaniye'],yeden:'Irak',guclu:'Nevâ',seyir:'Çıkıcı',
    yapi:'Rast perdesinde Rast beşlisi + Nevâ perdesinde Rast dörtlüsü',
    ozel:'Seyre durak civarından başlanır; güçlü Nevâ\'da yarım karar yapılır. İnici nağmelerde Eviç yerine çoğunlukla Acem perdesi kullanılır. Karakteri parlak ve ağırbaşlıdır.'},
  ussak:{n:'Uşşak',p:['Dügâh','Segâh','Çargâh','Nevâ','Hüseynî','Acem','Gerdaniye','Muhayyer'],yeden:'Rast',guclu:'Nevâ',seyir:'Çıkıcı',
    yapi:'Dügâh perdesinde Uşşak dörtlüsü + Nevâ perdesinde Bûselik beşlisi',
    ozel:'Seyre durak civarından başlanır, Nevâ\'da yarım karar yapılır ve Rast yedeniyle Dügâh\'ta karar verilir. Aynı diziyi inici-çıkıcı kullanan makam Bayâtî\'dir.'},
  hicaz:{n:'Hicaz',p:['Dügâh','Dik kürdî','Nîm hicaz','Nevâ','Hüseynî','Eviç','Gerdaniye','Muhayyer'],yeden:'Rast',guclu:'Nevâ',seyir:'Kaynaklarda çoğunlukla inici-çıkıcı',
    yapi:'Dügâh perdesinde Hicaz dörtlüsü + Nevâ perdesinde Rast beşlisi',
    ozel:'Hicaz dörtlüsündeki artık ikili (12 koma) makama tanıdık rengini verir. Seyir içinde Nevâ üzerinde Uşşak ya da Bûselik gibi çeşniler de duyulabilir.'},
  huseyni:{n:'Hüseynî',p:['Dügâh','Segâh','Çargâh','Nevâ','Hüseynî','Eviç','Gerdaniye','Muhayyer'],yeden:'Rast',guclu:'Hüseynî',seyir:'İnici-çıkıcı',
    yapi:'Dügâh perdesinde Hüseynî beşlisi + Hüseynî perdesinde Uşşak dörtlüsü',
    ozel:'Seyre güçlü Hüseynî perdesi civarından başlanır. İnici nağmelerde Eviç yerine Acem kullanılarak Hüseynî üzerinde Kürdî dörtlüsü duyulabilir. Halk müziğinde de çok yaygındır.'},
  nihavend:{n:'Nihâvend',p:['Rast','Dügâh','Kürdî','Çargâh','Nevâ','Bayatî','Acem','Gerdaniye'],yeden:'Irak',guclu:'Nevâ',seyir:'Genel olarak inici-çıkıcı (çıkıcı ya da inici kullanımlar da vardır)',
    yapi:'Rast perdesinde Bûselik beşlisi + Nevâ perdesinde Kürdî dörtlüsü (Hicaz dörtlüsü de kullanılır)',
    ozel:'Nevâ\'da çoğunlukla Kürdî, bazen Hicaz çeşnisiyle yarım karar yapılır. Batı müziği açısından sol minöre karşılık gelir.'},
  kurdi:{n:'Kürdî',p:['Dügâh','Kürdî','Çargâh','Nevâ','Hüseynî','Acem','Gerdaniye','Muhayyer'],yeden:'Rast',guclu:'Nevâ',seyir:'Çıkıcı (inici-çıkıcı kullanım da görülür)',
    yapi:'Dügâh perdesinde Kürdî dörtlüsü + Nevâ perdesinde Bûselik beşlisi',
    ozel:'Seyre durak civarından başlanır. Dügâh ile Kürdî arasındaki küçük aralık (bakiye, 4 koma) makamın karakterini belirler.'}
};
export const MAKAM_IDS=Object.keys(MAKAM);
export const makamSteps=m=>m.p.slice(1).map((x,i)=>PERDE[x][0]-PERDE[m.p[i]][0]);

// Usuller: D = düm, T = tek, K = ke; sayılar zaman (birim) uzunluğu
export const USUL={
  nimsofyan:{n:'Nîm Sofyan',z:2,mertebe:'2/4',v:[['D',1],['T',1]]},
  semai:{n:'Semâî',z:3,mertebe:'3/4',v:[['D',1],['T',1],['T',1]]},
  sofyan:{n:'Sofyan',z:4,mertebe:'4/4',v:[['D',2],['T',1],['K',1]]},
  turkaksagi:{n:'Türk Aksağı',z:5,mertebe:'5/8',v:[['D',2],['T',2],['T',1]]},
  yuruksemai:{n:'Yürük Semâî',z:6,mertebe:'6/8',v:[['D',1],['T',1],['T',1],['D',1],['T',2]]},
  duyek:{n:'Düyek',z:8,mertebe:'8/8',v:[['D',1],['T',2],['T',1],['D',2],['T',2]]},
  aksak:{n:'Aksak',z:9,mertebe:'9/8',v:[['D',2],['T',1],['K',1],['D',2],['T',2],['T',1]]}
};
export const USUL_IDS=Object.keys(USUL);
export const VURUS_TR={D:'Düm',T:'Tek',K:'Ke'};

// Makam karakterine uygun, kurallı olarak üretilmiş kısa örnek ezgi (gerçek eser değildir)
export function makamPhrase(id,rnd=Math.random){
  const m=MAKAM[id],P=m.p,g=P.indexOf(m.guclu),y=-1; // -1 = yeden
  const pick=a=>a[Math.floor(rnd()*a.length)];
  let ph;
  if(m.seyir.startsWith('Çıkıcı')){
    ph=[[0,1],[1,1],[2,1],pick([[1,1],[3,1]]),[2,1],[3,1],[g,2],[g-1,1],[g,1],[g-1,1],[g-2,1],[1,1],[y,1],[0,3]];
  }else{
    ph=[[g,1],[g+1,1],[g,1],[g-1,1],[g,2],[g-1,1],[g-2,1],[g-3<0?0:g-3,1],[1,1],[2,1],[1,1],[y,1],[0,3]];
  }
  return ph.map(([i,b])=>({perde:i===-1?m.yeden:P[Math.max(0,Math.min(P.length-1,i))],b}));
}
