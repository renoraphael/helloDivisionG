/* v731: the Division G map and the District 87 maps share one frame (2000 x 808), traced from the owner's province map.
   Geo to frame: x=(lon-95.13)*43.53, y=(7.35-lat)*44.0. */
const D87_COL={ID:'#C9574A',MY:'#4E5FA8',BN:'#D4A03A',TL:'#2E9C8C',M:'#4C80C2',J:'#E08A4B',G:'#2E9C8C',K:'#C9A23A'};
const D87_FULL={x:0,y:0,w:2000,h:808};
const D87_G={x:560,y:130,w:880,h:678};
/* [lon west, lon east, lat north, lat south] of each island group, for the Area Director's island view */
const D87_ISLAND_BOX={'East Java':[110.7,115.1,-6.2,-9.0],'Bali':[114.3,115.8,-7.9,-9.0],'Kalimantan':[108.6,119.2,4.5,-4.4],'Sulawesi':[118.6,125.5,2.1,-6.0]};
const d87State={view:'g',mode:'country',vb:D87_G,fine:false};
let d87Geo=null;
const d87Data=()=>{if(!d87Geo){const el=document.getElementById('hdg-d87-geo');if(el)d87Geo=JSON.parse(el.textContent);}return d87Geo;};
const d87Frame=(lat,lon)=>({x:(lon-95.13)*43.53,y:(7.35-lat)*44});
function d87IslandView(region){
  const b=D87_ISLAND_BOX[region];if(!b)return D87_G;
  const a=d87Frame(b[2],b[0]),z=d87Frame(b[3],b[1]);
  /* the traced coast is about 2 km per pixel, so a small island is shown with its neighbours rather than blown up */
  let w=Math.max((z.x-a.x)*1.24,260),h=(z.y-a.y)*1.24;
  const cx=(a.x+z.x)/2,cy=(a.y+z.y)/2,aspect=D87_G.w/D87_G.h;
  if(w/h<aspect)w=h*aspect;else h=w/aspect;
  return {x:cx-w/2,y:cy-h/2,w,h};
}
/* Pins are projected from each city's latitude and longitude onto the frame that is on screen. */
const DMAP_CITIES=[
  {key:'tarakan',label:'Tarakan',region:'Kalimantan',lat:3.31,lon:117.58,dir:'r',re:/tarakan|bulungan|tanjung selor|nunukan/},
  {key:'samarinda',label:'Samarinda',region:'Kalimantan',lat:-0.50,lon:117.15,dir:'r',re:/samarinda|kutai|bontang/},
  {key:'balikpapan',label:'Balikpapan',region:'Kalimantan',lat:-1.24,lon:116.83,dir:'r',re:/balikpapan|penajam/},
  {key:'banjarmasin',label:'Banjarmasin',region:'Kalimantan',lat:-3.32,lon:114.59,dir:'b',re:/banjarmasin|banjarbaru|kalimantan selatan/},
  {key:'pontianak',label:'Pontianak',region:'Kalimantan',lat:-0.03,lon:109.33,dir:'r',re:/pontianak|kalimantan barat/},
  {key:'palangkaraya',label:'Palangka Raya',region:'Kalimantan',lat:-2.21,lon:113.92,dir:'r',re:/palangka|kalimantan tengah/},
  {key:'makassar',label:'Makassar',region:'Sulawesi',lat:-5.15,lon:119.41,dir:'l',re:/makassar|panakkukang|toddopuli|gowa/},
  {key:'manado',label:'Manado',region:'Sulawesi',lat:1.47,lon:124.84,dir:'b',re:/manado/},
  {key:'palu',label:'Palu',region:'Sulawesi',lat:-0.90,lon:119.87,dir:'l',re:/\bpalu\b/},
  {key:'kendari',label:'Kendari',region:'Sulawesi',lat:-3.97,lon:122.51,dir:'r',re:/kendari/},
  {key:'surabaya',label:'Surabaya',region:'East Java',lat:-7.28,lon:112.75,dir:'t',re:/surabaya|sidoarjo|gresik|madura|bangkalan/},
  {key:'malang',label:'Malang',region:'East Java',lat:-7.98,lon:112.63,dir:'l',re:/malang|batu\b/},
  {key:'kediri',label:'Kediri',region:'East Java',lat:-7.82,lon:112.01,dir:'l',re:/kediri|blitar|tulungagung/},
  {key:'jember',label:'Jember',region:'East Java',lat:-8.17,lon:113.70,dir:'b',re:/jember|banyuwangi|lumajang|probolinggo/},
  {key:'madiun',label:'Madiun',region:'East Java',lat:-7.63,lon:111.52,dir:'t',re:/madiun|ngawi|ponorogo|pacitan/},
  {key:'bali',label:'Bali',region:'Bali',lat:-8.58,lon:115.20,dir:'b',re:/bali|denpasar|sanur|jimbaran|ubud|canggu|berawa|badung|kuta|gianyar|tabanan|singaraja|nusa dua|seminyak/},
  {key:'dili',label:'Dili',region:'Timor-Leste',lat:-8.56,lon:125.57,dir:'r',re:/\bdili\b|timor-leste|timor leste|oecusse/},
  {key:'kupang',label:'Kupang',region:'Nusa Tenggara',lat:-10.17,lon:123.61,dir:'r',re:/kupang/}
];
/* Only used when an Area Director looks at Bali: one pin per town. */
const DMAP_BALI=[
  {key:'ubud',label:'Ubud',region:'Bali',lat:-8.51,lon:115.26,dir:'r',re:/ubud|gianyar/},
  {key:'canggu',label:'Canggu',region:'Bali',lat:-8.65,lon:115.14,dir:'l',re:/canggu|berawa|seminyak|kuta/},
  {key:'sanur',label:'Sanur',region:'Bali',lat:-8.69,lon:115.26,dir:'r',re:/sanur/},
  {key:'denpasar',label:'Denpasar',region:'Bali',lat:-8.65,lon:115.22,dir:'t',re:/denpasar/},
  {key:'jimbaran',label:'Jimbaran',region:'Bali',lat:-8.79,lon:115.16,dir:'b',re:/jimbaran|nusa dua/}
];
const DMAP_REGION_FALLBACK={'East Java':{lat:-7.6,lon:112.6},'Bali':{lat:-8.5,lon:115.2},'Kalimantan':{lat:0.5,lon:114.5},'Sulawesi':{lat:-2.2,lon:120.4}};
function dmapXY(lat,lon){
  const f=d87Frame(lat,lon),v=d87State.vb;
  return {x:(f.x-v.x)/v.w*100,y:(f.y-v.y)/v.h*100};
}
function dmapPlace(c){
  const base=divisionMapPlace(c);
  if(base.region==='Online')return base;
  const p=divisionMapProfile(c);
  const hay=`${c.city||''} ${c.island||''} ${p.publicLocation||''} ${p.locationTitle||''} ${p.locationAddress||''}`.toLowerCase();
  const hit=(d87State.fine?DMAP_BALI.concat(DMAP_CITIES):DMAP_CITIES).find(x=>x.re.test(hay));
  if(hit)return {...hit,...dmapXY(hit.lat,hit.lon),exact:true};
  if(base.region==='Other')return base;
  const fb=DMAP_REGION_FALLBACK[base.region];
  if(fb)return {key:base.key,label:base.label,region:base.region,dir:'r',lat:fb.lat,lon:fb.lon,...dmapXY(fb.lat,fb.lon),exact:false};
  return {key:'other',label:'Other / Unmapped',region:'Other'};
}
