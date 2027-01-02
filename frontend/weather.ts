'use strict'
const $ = <K extends string>(id:K) => document.getElementById(id) as PageElement<K>
const all = <T extends HTMLElement=HTMLElement>(selector:string) => document.querySelectorAll<T>(selector)
function imageFor(cfg:{media?:MediaMap},id:string,fallback=false){
  const media=cfg.media||{}
  const name=media[id]?id:fallback?'all':id
  const v=media[name]
  if(typeof v==='number')return '/images/'+name+'-'+v+'.webp'
  return typeof v==='string'&&v.startsWith('data:image/webp;base64,')?v:''
}
const paths:Record<string,string> = {
  monitor:'M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM12 17v4M7 21h10',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  chart:'M3 3v18h18 M6 15l5-6 4 3 6-7',
  antenna:'M10 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0 M7.8 5.8a6 6 0 0 0 0 8.4 M16.2 5.8a6 6 0 0 1 0 8.4 M5 3a10 10 0 0 0 0 14 M19 3a10 10 0 0 1 0 14 M12 12 9 22m3-10 3 10',
  settings:'M9.6 3.8 10.3 2h3.4l.7 1.8 2.2 1.3 2-.3 1.8 3-1.3 1.5v2.5l1.3 1.6-1.8 3-2-.3-2.2 1.3-.7 1.8h-3.4l-.7-1.8-2.2-1.3-2 .3-1.8-3 1.3-1.6V9.3L3.6 7.8l1.8-3 2 .3Z M9 10.6a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  moon:'M20.8 13.7A9 9 0 0 1 10.3 3.2a9 9 0 1 0 10.5 10.5Z',
  down:'M6 9l6 6 6-6', expand:'M6 18 18 6 M7 6h11v11', x:'M6 6l12 12M6 18 18 6',
  pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  wind:'M2 8h9a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M4 16h10a3 3 0 1 1-3 3',
  drop:'M12 2C10 6 4.5 10.6 4.5 15a7.5 7.5 0 0 0 15 0C19.5 10.6 14 6 12 2Z M8.5 15a3.5 3.5 0 0 0 2.5 3.2',
  gauge:'M4 19a10 10 0 1 1 16 0H4Z M11 15l5-6m-4-3v1M6.5 9l1 1M5 14h1m12 0h1',
  sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  sunrise:'M6 17a6 6 0 0 1 12 0M2 17h20M4 21h16M2 12l1 .5m1-5L5.5 9M22 12l-1 .5m-1-5L18.5 9M12 8V2m-3 3 3-3 3 3',
  sunset:'M6 17a6 6 0 0 1 12 0M2 17h20M4 21h16M2 12l1 .5m1-5L5.5 9M22 12l-1 .5m-1-5L18.5 9M12 2v6m-3-3 3 3 3-3',
  cloud:'M6 18a5 5 0 0 1-.4-10A7 7 0 0 1 19 10a4 4 0 0 1-1 8z',
  rain:'M5 15a4.5 4.5 0 0 1 1-8.8A6 6 0 0 1 17.5 8a3.8 3.8 0 0 1 1.5 7.3 M9 13l-2 5m6-2-2 5m6-8-2 5',
  rays:'M4 20a8 8 0 0 1 16 0 M2 20h20 M12 3v5M5 5l2 4m12-4-2 4M2 11l2 2m18-2-2 2',
  bulb:'M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8H9ZM10 21h4',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  battery:'M3 6h15q2 0 2 2v8q0 2-2 2H3q-2 0-2-2V8q0-2 2-2M23 10v4M5 10v4m4-4v4m4-4v4m4-4v4',
  download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
  up:'M3 17l6-6 4 4 8-9m-6 0h6v6', flat:'M3 12h18m-5-5 5 5-5 5',
  hail:'M6 15a4 4 0 0 1 0-8 6 6 0 0 1 11.6 1A3.5 3.5 0 0 1 18 15ZM7 19h.5m4.5 2h.5m4.5-2h.5',
  mist:'M3 6h18M5 10h14M2 14h20M6 18h12',
  snow:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10l3-1-1-3M20 14l-3 1 1 3M6 18l1-3-3-1M20 10l-3-1 1-3'
}
const icon = (name:string) => `<svg class="icon ${name}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`
all('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon!))

// Indices du message obs_st, unités converties uniquement à l'affichage.
const metrics:Record<number,[string,string,string,number]> = {
  1:['Accalmie','wind','km/h',1], 2:['Vent','wind','km/h',1], 3:['Rafales','wind','km/h',1],
  4:['Direction du vent','wind','°',0], 6:['Pression','gauge','hPa',1], 7:['Température','sun','°C',1],
  8:['Humidité','drop','%',0], 9:['Luminosité','bulb','lx',0], 10:['Indice UV','sun','',1],
  11:['Rayonnement solaire','rays','W/m²',0], 12:['Précipitations','rain','mm',2],
  14:['Distance des éclairs','bolt','km',0], 15:['Foudre','bolt','impact(s)',0], 16:['Batterie','battery','V',2]
}
const cards:CardId[] = [2,8,6,10,12,11,9,15]
const climates:Record<string,[string,string]> = {
  fair:['Éclaircies','sun'], clear:['Ensoleillé','sun'], cloudy:['Nuageux','cloud'],
  rain:['Pluie','rain'], storm:['Orage','bolt'], hail:['Grêle','hail'], breezy:['Vent fort','wind'],
  fog:['Brume','mist'], snow:['Neige','snow'], night:['Nuit','moon']
}
const list = (n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const num = (v:unknown):v is number => Number.isFinite(v)
const fmt = (n:unknown,d=0)=>num(n)?n.toLocaleString(locale(),{minimumFractionDigits:d,maximumFractionDigits:d}):'—'
const unit = (v:unknown,u:string,d=0)=>num(v)?`${fmt(v,d)} ${tr(u)}`:'—'
const km = (v:unknown)=>num(v)?v*3.6:null
const value = (r:Observation,k:number)=>k<=3?km(r[k]):k===14&&!r[15]?null:r[k]
const date = (t:number)=>new Date(t*1000)
const clock = (t:number)=>date(t).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const stamp = (t?:Sample)=>t?date(t).toLocaleString(locale(),{hourCycle:'h23'}):'—'
const compass = (a?:Sample)=>num(a)?tr(['N','NE','E','SE','S','SO','O','NO'][Math.round(a/45)%8])+' · '+fmt(a)+'°':'—'
const sum = (a:number[])=>a.length?a.reduce((s,n)=>s+n,0):null

const massyDay=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',weekday:'short'})
const picture=(s:string,dark:boolean)=>s==='night'?'night':s+(dark?'-night':'')
// Équations solaires NOAA, heures UTC converties dans le fuseau local.
function sunlight(d:Date,lat:number,lon:number){
  const {PI,sin,cos,acos}=Math, rad=PI/180, start=Date.UTC(d.getFullYear(),0,1)
  const day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())
  const g=2*PI*(day-start)/(Date.UTC(d.getFullYear()+1,0,1)-start)
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
  const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
  const ha=acos((cos(90.833*rad)-sin(lat*rad)*sin(dec))/(cos(lat*rad)*cos(dec)))/rad
  return [-1,1].map(s=>num(ha)?day/1000+60*Math.round(720-4*lon-eq+s*4*ha):null)
}

function conditions(r:Observation,dark:boolean,speed:Sample,strike:boolean,rain:boolean){
  if (!r.length) return 'waiting'
  if ((r[15]??0)>0 || strike) return 'storm'
  if (r[13]===2 || r[13]===3) return 'hail'
  if ((r[12]??0)>0 || r[13]===1 || rain) return 'rain'
  if ((speed??0)>=40 || (r[3]??0)>=17) return 'breezy'
  if ((r[8]??0)>=98 && num(r[11]) && r[11]<110) return 'fog'
  if (dark) return 'night'
  if (!num(r[11])) return 'unknown'
  return r[11]>=600?'clear':r[11]>200?'fair':'cloudy'
}

function derived(r:Observation){
  const t=r[7], hum=r[8], wind=r[2]
  const e=num(t)&&num(hum)?hum*.06105*Math.exp(17.27*t/(237.7+t)):NaN
  const g=Math.log(e/6.105)
  return {felt:num(t)&&num(wind)?t+.33*e-.7*wind-4:NaN, dew:237.7*g/(17.27-g)}
}

// Petits instruments. Les valeurs changent les positions, le rythme et la lumière sans recréer les SVG.
function instrument(k:CardId){
  const colors={2:['#97ffe6','#08b59d'],8:['#83ebff','#147aff'],6:['#d8c8ff','#7a50df'],10:['#ffe77c','#ff831c'],
    12:['#a8e3ff','#61a3fd'],11:['#ffef7a','#ff961e'],9:['#ffed86','#ffb22b'],15:['#cebcff','#8166ec']}
  const fill='url(#paint'+k+')', [light,deep]=colors[k]
  const rays=list(12,i=>`<path transform="rotate(${i*30} 40 40)" d="M40 5v${i%2?5:7}"/>`)
  const face=(x:number,y:number,s=1,mouth='M-4 3Q0 9 4 3')=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#243459">
    <g class="blink">${[-1,1].map(d=>`<ellipse cx="${d*9}" cy="-1" rx="2.8" ry="3.9"/><circle cx="${d*9-.6}" cy="-2.6" r="1.1" fill="#fff"/>`).join('')}</g>
    <path d="${mouth}" stroke="#243459" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    <g fill="#ff8c8f" opacity=".8"><ellipse cx="-13" cy="4" rx="3.6" ry="2.2"/><ellipse cx="13" cy="4" rx="3.6" ry="2.2"/></g></g>`
  const cloud=`<path fill="${fill}" d="M22 51a14 14 0 0 1-1-28 19 19 0 0 1 36 2 13 13 0 1 1 2 26Z"/>
    <path d="M14 37Q13 30 22 28M28 24Q31 15 41 16" stroke="#fff9" stroke-width="4" fill="none" stroke-linecap="round"/>`
  const shine=`<path class="twinkle" fill="${light}" d="M64 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Z"/><circle class="twinkle" cx="11" cy="58" r="2.7" fill="${light}"/>`
  const art={
    2:`<g class="puff"><g transform="translate(-2 2) scale(.86)">${cloud}${face(40,34,1,'M-1 3a2.8 2.8 0 1 1 0 .1')}</g></g>
      <g class="gust" fill="none" stroke="#14c2aa" stroke-width="3.4" stroke-linecap="round">
      <path d="M18 53H60Q72 53 71 43T61 42M25 61H44Q54 61 53 68T44 68M4 54H10"/></g>
      <g class="leaf"><path fill="#8bd55b" d="M53 19Q55 5 74 9Q67 27 53 19"/><path stroke="#44a86b" stroke-width="2" d="M50 22 67 13"/></g>`,
    8:`<defs><clipPath id="dropMask"><path d="M40 5C35 15 15 32 15 47a25 25 0 0 0 50 0C65 32 45 15 40 5Z"/></clipPath></defs>
      <g clip-path="url(#dropMask)"><rect width="80" height="80" fill="#96ddff"/>
      <g class="liquid"><path class="swell" fill="${fill}" d="M0 0q10 -6 20 0t20 0t20 0t20 0t20 0t20 0V80H0Z"/>
      <circle class="bubble" cx="46" cy="19" r="4" fill="#fff8"/><circle class="bubble" cx="37" cy="24" r="2" fill="#fff8"/></g>
      <path d="M24 44Q25 37 31 30" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>${face(40,49,1.08)}${shine}`,
    6:`<circle cx="40" cy="40" r="33" fill="${fill}"/><circle cx="40" cy="40" r="26" fill="#f3edff"/>
      <path d="M21 59a27 27 0 1 1 38 0" fill="none" stroke="${fill}" stroke-width="6" stroke-linecap="round"/>
      ${list(11,i=>`<path transform="rotate(${i*27-135} 40 40)" d="M40 18v4" stroke="#9e8bea" stroke-width="2"/>`)}
      <g class="pointer"><path fill="${fill}" d="M40 12 45 43 40 48 35 43Z"/></g><circle cx="40" cy="40" r="4" fill="white" stroke="#7852da" stroke-width="3"/>${face(40,53,.86)}${shine}`,
    10:`<g class="glow"><circle cx="40" cy="40" r="36" fill="${fill}" opacity=".21"/>
      <g class="sunrays" stroke="var(--sun)" stroke-width="4" stroke-linecap="round">${rays}</g></g>
      <circle cx="40" cy="40" r="23" fill="${fill}"/><ellipse cx="33" cy="26" rx="8" ry="4" fill="#fff6" transform="rotate(-25 33 26)"/>
      ${face(40,42,1.12)}<path class="shades" d="M21 36H59L57 43Q51 52 44 43L42 39H38L36 43Q30 52 23 43Z" fill="#243459"/>`,
    12:`<g class="drizzle" stroke="#3892f8" stroke-linecap="round" stroke-width="4">
      ${list(5,i=>`<path style="--i:${i}" d="M${23+i*10} 45l-4 9"/>`)}</g><g class="drift">${cloud}${face(40,35,1.08)}</g>${shine}`,
    11:`<g transform="translate(5 -4) scale(.87)"><g class="glow"><g class="sunrays" stroke="#ffb332" stroke-width="4" stroke-linecap="round">${rays}</g></g>
      <circle cx="40" cy="40" r="22" fill="${fill}"/>${face(40,39,1)}</g>
      <path d="M11 45H66L74 67H4Z" fill="#6493d9" stroke="#adcdf6" stroke-width="2" stroke-linejoin="round"/>
      <path d="M25 45 21 67M39 45V67M53 45 57 67M8 56H70" fill="none" stroke="#d3e2f9" stroke-width="1.6"/>
      <path class="glint" fill="#fff8" d="M16 46H28L20 66H8Z"/>`,
    9:`<g class="glow"><circle cx="40" cy="36" r="34" fill="${fill}" opacity=".2"/>
      <g transform="translate(0 -5)" stroke="#ffbd31" stroke-width="3" stroke-linecap="round">${rays}</g></g>
      <path d="M31 57C30 48 20 48 20 33a20 20 0 1 1 40 0C60 48 50 48 49 57Z" fill="${fill}"/>
      <path d="M25 32Q27 21 36 19" fill="none" stroke="#fff9" stroke-width="4" stroke-linecap="round"/>
      ${face(40,36,.94)}${shine}
      <path d="M32 59H48M33 65H47M37 70H43" stroke="#8fa3b6" stroke-linecap="round" stroke-width="4"/>`,
    15:`<g class="drift">${cloud}${face(40,32,1.05)}</g><path class="zap" d="M40 43 26 61 38 59 34 77 55 54 43 55 51 43Z" fill="#ffd355" stroke="#ffb731" stroke-linejoin="round"/>`
  }
  return `<svg class="mini" viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="paint${k}" cx="34%" cy="20%" r="83%">
    <stop stop-color="#fff"/><stop offset=".27" stop-color="${light}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs>
    <g class="mascot" style="--delay:-${k*.45}s">${art[k]}</g></svg>`
}
function intensity(k:CardId,n:number,r:Observation,strikes:Sample|undefined,near:boolean,mode:string,pressure?:Sample):[number,string]{
  const wet=num(r[12])?r[12]*60/(r[17]||1):null
  const p=pressure??n
  const level=(x:number,edges:number[],labels:string[])=>labels[edges.filter(e=>x>=e).length]
  switch(k){
    case 2:return [n/60,level(n,[2,12,29,50,75],['Calme','Vent léger','Brise modérée','Vent soutenu','Vent fort','Vent violent'])]
    case 8:return [n/100,level(n,[30,40,65,85],['Très sec','Sec','Modérée','Humide','Très humide'])]
    case 6:return [(p-980)/65,level(p,[1005,1020],['Basse','Intermédiaire','Haute'])]
    case 10:return [n/12,level(n,[3,6,8,11],['Faible','Modéré','Élevé','Très élevé','Extrême'])]
    case 12:return [wet&&wet>0?Math.max(.22,wet/12):0,!num(wet)?'Dernier relevé inconnu':wet<=0?'Temps sec':mode==='snow'?'Neige':r[13]===2?'Grêle':level(wet,[2.5,7.6],['Pluie faible','Pluie modérée','Forte pluie'])]
    case 11:return [n/1000,level(n,[1,200,500,850],['Nul','Faible','Modéré','Fort','Très fort'])]
    case 9:return [Math.sqrt(n/90000),level(n,[1,100,1000,10000,50000],['Obscurité','Pénombre','Lumière faible','Lumière douce','Lumineux','Très lumineux'])]
    case 15:return [near||r[15]?Math.max(.4,(r[15]??0)/4):0,near||r[15]?'Activité récente':strikes?'Accalmie':'Aucun éclair']
  }
}


function animateReading(card:HTMLElement,k:CardId,n:Sample|undefined,strength:number,paused:boolean){
  const strength01=Math.min(1,Math.max(0,strength||0))
  const style=card.style
  card.classList.toggle('empty',!num(n))
  card.classList.toggle('intense',strength01>=.48)
  card.classList.toggle('still',strength01===0||paused)
  style.setProperty('--force',String(strength01))
  style.setProperty('--time',(2.4-1.92*strength01)+'s')
  style.setProperty('--angle',(strength01*270-135)+'deg')
  style.setProperty('--water',(74-strength01*68)+'px')
  style.setProperty('--lift',(1-strength01)*59+'deg')
  if(k===10)style.setProperty('--sun',['#4acb86','#efb327','#ff932f','#ff5959','#a366df'][[3,6,8,11].filter(x=>(n??0)>=x).length])
}

const dial=()=>`<svg viewBox="-60 -60 120 120" class="dial">
  ${list(60,i=>`<path transform="rotate(${i*6})" d="M0 -55v${i%5?4:8}" opacity="${i%5?.4:.9}"/>`)}
  <text y="-33" fill="#ed6961">${tr('N')}</text><text x="37" y="4">${tr('E')}</text><text y="41">${tr('S')}</text><text x="-37" y="4">${tr('O')}</text>
  <g id="needle"><path fill="var(--accent)" d="M0-33 7 0H-7Z"/><path fill="#cad4de" d="M0 33 7 0H-7Z"/><circle r="4" fill="white"/></g></svg>`
const waves=`<svg class="waves" viewBox="0 0 300 58" preserveAspectRatio="none">
  ${[0,1,2].map(i=>`<path d="M0 ${14+9*i}q37 -13 75 0t75 0t75 0t75 0t75 0t75 0t75 0t75 0V80H0Z"/>`).join('')}</svg>`
const uvBar=`<div class="uvBar"><i></i><div><span>0</span><span>3</span><span>6</span><span>8</span><span>11+</span></div></div>`
const arc=`<svg class="arc" viewBox="0 0 260 65">
  <defs><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffbe47" stop-opacity=".46"/><stop offset="1" stop-color="#ffbe47" stop-opacity=".02"/></linearGradient></defs>
  <path d="M4 59Q130 -41 256 59" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.6" fill="url(#gold)"/>
  <g id="solarPoint"><circle r="13" fill="#ffb629" opacity=".18"/><circle r="8" fill="#ffb629" stroke="white" stroke-width="2"/></g></svg>`
const hills=`<svg class="hills" viewBox="0 0 300 70" preserveAspectRatio="none">
  <path opacity=".13" d="M0 21 32 28 51 24 72 35 108 31 130 23 155 32 169 30 205 19 218 22 240 12 249 11 267 19 300 3V70H0Z"/>
  <path opacity=".24" d="M0 36 42 17 74 31 95 27 123 43 159 32 183 38 205 32 240 45 259 36 300 29V70H0Z"/>
  <path opacity=".44" d="M0 28 40 40 65 37 135 57 164 47 178 48 231 29 262 35 300 20V70H0Z"/>
  <path opacity=".55" d="M0 46 61 54 81 53 187 68 232 56 258 52 300 32V70H0Z"/></svg>`
// Même carte sur les deux écrans. Seule la console ouvre une fiche au clic.
const interactive=!!$('cards'), tile=interactive?'button':'article'
const grid=$('cards')||$('observations')
function renderGrid(){
  const illustrations:Partial<Record<CardId,string>>={2:dial(),8:waves,10:uvBar,11:arc,15:hills}
  grid.innerHTML=cards.map(k=>`<${tile} class="card m${k}" id="c${k}">
    <span class="label"><i>${icon(metrics[k][1])}</i>${tr(metrics[k][0])}${interactive?icon('expand'):''}</span>
    ${instrument(k)}<span class="reading" id="v${k}"></span><span class="level" id="l${k}"></span><span class="sub" id="s${k}"></span>
    <span id="viz${k}">${illustrations[k]||''}</span>
    </${tile}>`).join('')
}
renderGrid()
function setHTML(el:HTMLElement,html:string){
  if(el.dataset.last===html)return
  el.dataset.last=html
  el.innerHTML=html
  if(el.matches('.reading,#degrees')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
}
function spark(k:number,points:number[]){
  if(points.length<2)return ''
  const lo=Math.min(...points), span=Math.max(...points)-lo
  let y=25, path=''
  points.forEach((v,i)=>{
    const x=i*288/(points.length-1), next=span?48-(v-lo)/span*39:25
    const mid=x-144/(points.length-1)
    path+=i?`C${mid} ${y} ${mid} ${next} ${x} ${next}`:`M0 ${next}`
    y=next
  })
  return `<svg viewBox="0 0 300 60" preserveAspectRatio="none" class="spark">
    <defs><linearGradient id="g${k}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".27"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs>
    <path d="${path}V61H0Z" fill="url(#g${k})"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5"/>
    <circle cx="288" cy="${y}" r="8" opacity=".2"/><circle cx="288" cy="${y}" r="4"/></svg>`
}
function drawCards(r:Observation,stats:Partial<Stats>,rapid:Reading|null|undefined,strike:Reading|null|undefined,mode:string,paused:boolean){
  const dir=rapid?.[2]??r[4], speed=km(rapid?.[1]??r[2]), uv=r[10]
  const {rain24:rain,strikes24:strikes,trend:delta,pressure,plots}=stats
  const wind=compass(dir)
  const trend=!num(delta)?tr('Tendance indisponible'):Math.abs(delta)<.3?icon('flat')+tr('Stable'):
    delta>0?icon('up')+tr('En hausse'):`<span class="fall">${icon('up')}</span>${tr('En baisse')}`
  const subs:Partial<Record<CardId,string>>={2:`${wind}<span>${tr('Rafale max.')} ${unit(km(r[3]),'km/h',0)}</span>`,8:`${tr('Point de rosée')} ${unit(derived(r).dew,'°C',1)}`,
    6:trend,12:tr('Cumul sur 24 h'),15:tr('Cumul sur 24 h')}
  if(num(strike?.[1]))subs[15]=tr('Dernier éclair à')+' '+unit(strike[1],'km')
  for(const k of cards){
    const [, ,u,d]=metrics[k], n=(k===2?speed:k===12?rain:k===15?strikes:null)??r[k]
    const [strength,label]=num(n)?intensity(k,n,r,strikes,!!strike,mode,pressure):[0,'Indisponible']
    animateReading($('c'+k),k,n,strength,paused)
    const plural=language==='ar'?num(n)&&n%100>=3&&n%100<=10:language==='en'?n!==1:(n??0)>1
    setHTML($('v'+k),`${fmt(n,k===12?1:d)} <em>${tr(k===15?(plural?'impacts':'impact'):u)}</em>`)
    setHTML($('l'+k),tr(label))
    setHTML($('s'+k),num(n)?subs[k]||'':'')
    $('viz'+k).hidden=!num(n)
  }
  $('needle').setAttribute('transform',`rotate(${dir||0})`)
  $('needle').style.opacity=num(dir)?'1':'0'
  $('c8').style.setProperty('--level',((r[8]||0)-92)*.11+'%')
  $('viz8').hidden=!num(r[8])
  $('viz10').hidden=!num(uv)
  $('c10').style.setProperty('--uv',Math.max(0,Math.min(100,(uv??0)/12*100))+'%')
  const x=Math.min(1,Math.max(0,(r[11]??0)/1200))
  $('solarPoint').setAttribute('transform',`translate(${4+252*x},${59-200*x*(1-x)})`)
  $('viz11').hidden=!num(r[11])
  $('c15').classList.toggle('electric',!!r[15]||mode==='storm')
  if(!plots)return
  for(const k of [6,9] as const) setHTML($('viz'+k),spark(k,plots[k]))
  const hist=plots[12]
  const max=Math.max(.01,...hist)
  setHTML($('viz12'),`<span class="bars">${hist.map((v,i)=>`<i style="height:${6+v/max*94}%;animation-delay:${i*12}ms"></i>`).join('')}</span>`)
}
