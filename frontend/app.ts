
'use strict'
const errorText=(err:unknown)=>err instanceof Error?err.message:tr('Erreur inattendue')
let data:LiveData, rows:Reading[]=[], preview='', demo=false, live=false, online=true, mode='', opened=7, hours=24, historyKey:string|null=null
const values = (k:number)=>rows.map(r=>value(r,k)).filter(num)
const current = ():Observation=>rows.at(-1)||[]
const age = (ob?:Reading|null)=>ob?data.now-ob[0]:Infinity
const standalone=!document.documentElement.dataset.service
const localOnly=document.documentElement.dataset.service==='udp'
const uiLanguage=$('uiLanguage')
uiLanguage.value=language
$('languageCode').textContent=language==='ar'?'ع':language.toUpperCase()
uiLanguage.onchange=()=>{
  localStorage.setItem('consoleLanguage',languageOf(uiLanguage.value))
  location.reload()
}
$('screenSettings').hidden=standalone
for(const metric of Object.values(metrics))metric[0]=tr(metric[0])
for(const climate of Object.values(climates))climate[0]=tr(climate[0])
const originalIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" fill="#316cef">'+document.querySelector<SVGElement>('.original svg')!.innerHTML+'</svg>')
const cmmIcon=$('favicon').href
let demoNight=false, autoScene='fair', fridayPreview:boolean|null=null
const nightName:Record<string,string>={fair:tr('Crépuscule'),clear:tr('Ciel étoilé'),cloudy:tr('Nuit nuageuse'),night:tr('Aurores boréales')}
const fixedScene=(id?:string|null)=>id?({sun:'fair',clouds:'cloudy',aurora:'night'} as Record<string,string>)[id]||id:''
const isFriday=()=>massyDay.format(date(data.now))==='Fri'
const speedNow=(r:Observation)=>km(!demo&&age(data.station.wind)<15?data.station.wind?.[1]??r[2]:r[2])

function udpReport(s:Station){
  const packet=s.last_udp
  if(packet&&data.now-packet.at<180){
    if(s.config.ip&&s.config.ip!==packet.ip) return tr('Un signal Tempest arrive de')+' '+packet.ip+'. '+tr('Vérifiez l’adresse du hub.')
    return tr('Signal reçu de')+' '+packet.ip+' '+tr('à')+' '+clock(packet.at)+'. '+tr('En attente d’un relevé complet.')
  }
  return tr('Aucun signal UDP reçu. Vérifiez que le serveur est sur le même réseau que le hub et que le port UDP 50222 est disponible.')
}

// Données fictives isolées du cache de la sonde.
function simulate(scene:string,t:number):Reading[]{
  const wet=['rain','storm','hail','snow'].includes(scene)
  const wind=({breezy:14,storm:11,clear:1.6,fog:.25,night:.75} as Record<string,number>)[scene]??3.5
  const sun=demoNight?0:({clear:1, fair:.64, breezy:.57, cloudy:.18, fog:.08, night:0} as Record<string,number>)[scene]??.11
  return Array.from({length:288},(_,i)=>{
    const x=(i-287)/287, f=Math.sin(x*6.28), glow=sun*Math.max(0,Math.cos(x*6.28)+.11*Math.sin(x*36))
    const speed=wind*(1+.37*Math.sin(x*47)+.25*Math.sin(x*200))
    const rain=wet&&i>262 ? (scene==='storm'?1.8:scene==='snow'?.08:.36)*(1+.63*Math.cos(x*220)) :
      i>=40&&i<113 ? .021*(1+.72*Math.sin(i*.39)) : i>=142&&i<160 ? .05 : 0
    return [t+300*(i-287),speed*.43,speed,speed*1.72,225+35*Math.sin(28*x),3,
      (scene==='storm'?990:scene==='clear'?1027:1014.2)+3.1*f+Math.sin(22*x)+.45*Math.sin(49*x)+.2*Math.sin(83*x),
      (scene==='snow'?-1.4:demoNight?12.7:wet?15.6:22.4)+4.2*(Math.cos(x*6.28)-1)+f,
      Math.min(100,(wet?87:scene==='fog'?98:scene==='clear'?31:56)-10*f),Math.round(85600*glow),8.6*glow,940*glow,
      rain,rain?(scene==='hail'?2:1):0,scene==='storm'?8:0,scene==='storm'&&i>281?1:0,2.64+.03*f,5]
  })
}

function weather(state:string,dark:boolean,cfg:Config,r:Observation){
  const scene=['unknown','waiting'].includes(state)?(dark?'night':'fair'):state
  autoScene=picture(scene,dark)
  const fixed=fixedScene(cfg.scene)
  const id=!demo&&[...field('scene').options].some(o=>o.value===fixed&&fixed!=='auto')?fixed:autoScene
  const friday=(demo?fridayPreview:null)??(!cfg.hide_friday&&isFriday())
  landscape.show(id,friday,speedNow(r),r[11],r[12],imageFor(cfg,id,true))
  $('friday').checked=friday
  if(mode===state&&$('hero').dataset.time===(dark?'night':'day')) return
  mode=state
  $('hero').className=state
  $('hero').dataset.time=dark?'night':'day'
  const only=['clear','night'].includes(state)
  $('sky').innerHTML=(dark?icon('moon'):['fair','clear'].includes(state)?'<b class="disk"></b>':'')+
    (only?'':'<b class="fluff"></b>')+
    (['rain','storm','hail','snow','fog','breezy'].includes(state)?icon(climates[state][1]):'')
}

// Le fichier autonome et les simulations n'ont pas le récapitulatif du serveur.
function localStats(r:Observation,alt?:Sample):Stats{
  const previous=rows.find(row=>age(row)<=10800&&num(row[6]))
  const plots:Stats['plots']={6:[],9:[],12:Array(48).fill(0)}
  for(const row of rows)plots[12][47-Math.min(47,Math.max(0,Math.floor(age(row)/1800)))]+=row[12]||0
  for(const k of [6,9] as const){
    const a=values(k),step=Math.ceil(a.length/20)
    plots[k]=a.filter((_,i)=>(a.length-1-i)%step===0)
  }
  return {plots,rain24:sum(values(12)),strikes24:sum(values(15)),pressure:num(r[6])?r[6]/(1-(alt||0)/44330)**5.255:null,
    trend:num(r[0])&&num(r[6])&&previous&&num(previous[6])&&previous[0]<r[0]?r[6]-previous[6]:null}
}
function render(changed:boolean){
  const r=current(), cfg=data.station.config, now=date(data.now)
  const [rise,set]=sunlight(now,cfg.lat??cloud?.device.lat??48.722524,cfg.lon??cloud?.device.lon??2.262371)
  const dark=demo?demoNight:rise!=null&&set!=null?data.now<rise||data.now>=set:r[9]===0&&r[11]===0
  const state=demo?preview||'fair':conditions(r,dark,speedNow(r),age(data.station.strike)<600,age(data.station.rain)<60)
  weather(state,dark,cfg,r)
  const logo=cfg.logo||'cmm', custom=imageFor(cfg,'logo')
  const fav=logo==='tempest'?originalIcon:logo==='custom'?custom:logo==='none'?'data:,':cmmIcon
  if($('favicon').getAttribute('href')!==fav)$('favicon').href=fav
  document.body.classList.toggle('tempest',logo==='tempest')
  const brand=document.querySelector<HTMLElement>('.brand')!
  brand.hidden=logo==='none'
  brand.classList.toggle('uploaded',logo==='custom')
  const img=brand.querySelector<HTMLImageElement>('.cmm')!, src=logo==='custom'?custom:cmmIcon
  if(img.getAttribute('src')!==src)img.src=src
  img.alt=cfg.name||tr('Station météo')
  document.title=tr('Météo')+' · '+img.alt
  if(data.public_port)$('project').href='http://'+location.hostname+':'+data.public_port+'/'
  $('start').hidden=!!r.length
  $('temp').hidden=document.querySelector<HTMLElement>('.summary')!.hidden=!r.length
  $('mode').className=demo?'demo':live?'live':''
  $('status').textContent=demo?tr('Mode démo'):live?tr('En direct'):r.length?tr('Hors ligne'):tr('En attente')
  $('message').textContent=demo?(standalone&&!cloud?tr('Données simulées. Connectez votre station Tempest pour voir les relevés.'):''):
    receiverError(data.station.error)||(live?'':r.length?tr('Sonde hors ligne. Dernier relevé le')+' '+stamp(r[0]):
    cloud?tr('Récupération des relevés Tempest…'):standalone?tr('Connectez votre compte Tempest pour lire les mesures à distance.'):udpReport(data.station))
  $('notice').hidden=!$('message').textContent
  $('place').textContent=cfg.name||cloud?.device.name||tr('Mosquée de Massy')
  $('date').textContent=now.toLocaleDateString(locale(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'   •   '+clock(data.now)
  setHTML($('degrees'),fmt(r[7],1))
  $('condition').textContent=(dark&&state!=='night'&&nightName[state])||climates[state]?.[0]||(state==='waiting'?tr('En attente'):tr('Ciel indéterminé'))
  $('condition').title=demo?tr('Simulation'):tr('Estimation locale selon les capteurs')
  $('feels').textContent=tr('Ressenti')+' '+unit(derived(r).felt,'°C',1)
  $('feels').hidden=!num(derived(r).felt)
  $('sunHours').hidden=false
  $('rise').textContent=rise==null?'—':clock(rise)
  $('set').textContent=set==null?'—':clock(set)
  const stats=!demo&&data.stats||localStats(r,cfg.alt)
  drawCards(r,stats,!demo&&age(data.station.wind)<15?data.station.wind:null,
    !demo&&age(data.station.strike)<600?data.station.strike:null,mode,!demo&&!live)
  $('power').innerHTML=icon('battery')+tr('Batterie')+' '+unit(r[16]??(!demo?data.station.device?.voltage:null),'V',2)
  $('updated').textContent=demo?tr('Données simulées'):num(r[0])?tr('Dernier relevé à')+' '+clock(r[0]):tr('Pas encore de relevé')
  if(!$('station').hidden) diagnostics()
  if($('detail').open) detail(opened)
  if(changed&&!$('historique').hidden) chart()
}

function details(id:string,labels:Record<string,string|number|null|undefined>){
  $(id).replaceChildren()
  for (const [label,text] of Object.entries(labels)){
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=tr(label)
    dd.textContent=String(text??'—')
    $(id).append(dt,dd)
  }
}
function elapsedSeconds(seconds:number){
  return new Intl.RelativeTimeFormat(locale(),{style:'short'}).format(-seconds,'second')
}
function diagnostics(){
  $('openScreen').hidden=!data.public_port
  if(data.public_port)$('openScreen').href='http://'+location.hostname+':'+data.public_port+'/'
  const {ip,serial,hub,station:s}=data, dev=s.device||{}, h=s.hub_status||{}, st=dev.sensor_status
  const flags=[tr('Foudre'),tr('Bruit électrique'),tr('Perturbation'),tr('Pression'),tr('Température'),tr('Humidité'),tr('Vent'),tr('Pluie'),tr('Lumière / UV')]
  $('udpPanel').hidden=!!cloud||standalone
  if(!$('udpPanel').hidden){
    const packet=s.last_udp
    $('udpState').textContent=receiverError(s.error)||(!packet?tr('En écoute · aucun paquet Tempest depuis le démarrage.'):
      packet.kind+' · '+packet.ip+' · '+elapsedSeconds(Math.max(0,data.now-packet.at))+' · '+
      (s.config.ip&&packet.ip!==s.config.ip?tr('adresse écartée par le filtre IP'):
       data.now-packet.at>180?tr('signal ancien'):s.last_observation&&data.now-s.last_observation<180?tr('mesures reçues'):tr('en attente d’un nouveau relevé complet')))
    $('udpPanel').classList.toggle('receiving',!!s.last_observation&&data.now-s.last_observation<180)
    setHTML($('udpCounts'),[[tr('Paquets Tempest'),s.packets],[tr('Écartés par IP'),s.filtered],[tr('Relevés complets'),s.observations]].map(([label,n])=>'<span>'+label+'<strong>'+fmt(n)+'</strong></span>').join(''))
  }
  details('connection',cloud||standalone?{'Source':tr('Compte Tempest'),'Station':cloud?.device.name,'Identifiant de sonde':cloud?.device.id,
    'État':live?tr('En direct'):cloud?tr('En attente'):tr('Non connecté'),'Dernier relevé':stamp(data.obs?.[0])}:
    {'Réception UDP':live?tr('En direct'):data.obs?tr('Hors ligne'):tr('En attente'),'Adresse du hub':ip||s.config.ip||tr('Automatique'),
    'Dernier paquet UDP':s.last_udp?stamp(s.last_udp.at)+' · '+s.last_udp.ip:tr('Aucun'),
    'Port UDP':50222,'Hub':hub||h.serial_number,'Wi-Fi du hub':unit(h.rssi,'dBm'),'Micrologiciel du hub':h.firmware_revision,'Dernier relevé':stamp(data.obs?.[0])})
  details('device',{'Numéro de série':serial||'—','Batterie':unit(data.obs?.[16]??dev.voltage,'V',2),
    'Signal de la sonde':unit(dev.rssi,'dBm'),'Micrologiciel':dev.firmware_revision,
    'État des capteurs':num(st)?flags.filter((_,i)=>st&(1<<i)).join(', ')||tr('Normal'):'—',
    'Intervalle des relevés':unit(data.obs?.[17],'min'),'Échantillonnage du vent':unit(data.obs?.[5],'s')})
  details('events',{'Début de pluie':stamp(s.rain?.[0]),'Dernier éclair':stamp(s.strike?.[0]),'Distance':unit(s.strike?.[1],'km'),'Énergie brute':s.strike?.[2],
    'Vent instantané':s.wind?`${unit(km(s.wind[1]),'km/h',1)} · ${compass(s.wind[2])} · ${clock(s.wind[0])}`:null})
}
function detail(k:number){
  opened=k
  const r=current(),[name,,u,d]=metrics[k],alt=data.station.config.alt
  const a=values(k), measure=(v:unknown)=>unit(v,u,d)
  const extra:Record<number,Record<string,Sample|string|undefined>>={
    2:{'Vent moyen':measure(km(r[2])),'Direction moyenne':compass(r[4]),'Rafales':measure(km(r[3])),'Accalmie':measure(km(r[1])),'Échantillonnage':unit(r[5],'s')},
    6:{'Au niveau de la mer':alt==null?tr('Altitude à renseigner'):num(r[6])?measure(r[6]/(1-alt/44330)**5.255):'—'},
    7:{'Ressenti':measure(derived(r).felt),'Point de rosée':measure(derived(r).dew)},
    8:{'Point de rosée':unit(derived(r).dew,'°C',1)},
    12:{'Type':mode==='snow'?tr('Neige simulée'):[tr('Aucune'),tr('Pluie'),tr('Grêle'),tr('Pluie et grêle')][r[13]??-1],'Sur le dernier relevé':measure(r[12]),'Cumul sur 24 h':measure(sum(a))},
    15:{'Impacts sur 24 h':sum(a),'Sur le dernier relevé':r[15],'Distance moyenne des impacts':unit(value(r,14),'km')}
  }
  $('detailTitle').textContent=name
  $('readout').textContent=k===7?measure(r[k]):$('v'+k).textContent
  const stats=a.length&&!([12,15].includes(k))?{'Minimum sur 24 h':measure(Math.min(...a)),'Maximum sur 24 h':measure(Math.max(...a))}:{}
  details('extra',{...(k===7?{}:{'Niveau':$('l'+k).textContent}),...extra[k],...stats,'Dernier relevé':stamp(r[0])})
  const notes:Record<number,string>={7:tr('Le ressenti est estimé à partir du vent, de la température et de l’humidité. L’état du ciel est une estimation locale.'),
    8:tr('Repères visuels pour l’humidité relative extérieure. La plage modérée va de 40 à 64 %.'),
    12:tr('Le chiffre indique le cumul des dernières 24 h. L’animation montre le dernier intervalle de mesure.'),
    15:tr('Le compteur cumule les impacts sur 24 h. L’éclair s’anime si le dernier relevé indique un impact ou si un événement de foudre vient d’arriver.'),
    6:tr('Pression mesurée à la station. Le cadran utilise la pression estimée au niveau de la mer si l’altitude est renseignée, sinon la pression locale. Basse sous 1 005 hPa, haute à partir de 1 020 hPa. La tendance compare les mesures disponibles sur les trois dernières heures.'),
    2:tr('La boussole indique la provenance du vent. La vitesse instantanée est utilisée si elle est récente.'),
    11:tr('Le point indique la puissance sur une échelle de 0 à 1 200 W/m².')}
  $('note').textContent=(demo?tr('Simulation météo.')+' ':'')+(notes[k]||tr('Les statistiques couvrent uniquement les relevés disponibles.'))
}

// Historique local, sans interpolation des périodes de déconnexion.
$('metric').innerHTML=Object.entries(metrics).map(([k,[name]])=>`<option value="${k}">${name}</option>`).join('')
$('metric').value='7'
function readingCount(count:number,span:number){
  if(language==='ar')return 'عدد القراءات '+fmt(count)+' · '+tr(span+' h')
  if(language==='en')return fmt(count)+' reading'+(count===1?'':'s')+' in '+span+' h'
  return fmt(count)+' relevé'+(count===1?'':'s')+' sur '+span+' h'
}
function chart(){
  const k=+$('metric').value,[,,u,d]=metrics[k], t=data.now-hours*3600
  const samples=rows.filter(r=>r[0]>=t&&num(value(r,k))), a=samples.map(r=>value(r,k)).filter(num)
  const lo=Math.min(...a), hi=Math.max(...a), span=hi-lo||1
  const stats=k===4?[[tr('Dernière direction'),a.at(-1)]]:[[tr('Minimum'),lo],[tr('Moyenne'),(sum(a)??0)/a.length],[tr('Maximum'),hi]]
  $('stats').innerHTML=a.length?stats.map(([label,v])=>
    `<span>${label}<strong>${unit(v,u,d)}</strong></span>`).join(''):''
  $('csv').disabled=!a.length
  $('count').textContent=(demo?tr('Simulation')+' · ':'')+readingCount(a.length,hours)
  if(!a.length){$('plot').textContent=tr('Aucune mesure disponible pour cette période.');return}
  const x=(r:Reading)=>Math.min(1000,(r[0]-t)*1000/(hours*3600)), y=(v:number)=>hi===lo?115:220-210*(v-lo)/span
  const line=samples.map((r,i)=>(!i||r[0]-samples[i-1][0]>90*(r[17]||1)?'M':'L')+x(r)+' '+y(a[i])).join('')
  $('plot').innerHTML=`<svg viewBox="0 0 1000 230" preserveAspectRatio="none">
    ${list(5,i=>`<path d="M0 ${10+52.5*i}h1000" stroke="var(--line)" stroke-dasharray="4 4"/>`)}
    <path d="${line}" fill="none" stroke="var(--blue)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    ${samples.map((r,i)=>`<circle cx="${x(r)}" cy="${y(a[i])}" r="${a.length<70?4:1.6}" fill="var(--blue)"/>`).join('')}</svg>
    <div>${list(5,i=>`<span>${clock(t+i*hours*900)}</span>`)}</div><output hidden></output>`
  const out=$('plot').querySelector<HTMLElement>('output')!!
  $('plot').onpointermove=e=>{
    const f=(e.clientX-$('plot').getBoundingClientRect().left)/$('plot').clientWidth
    const nearest=samples.reduce((p,r)=>Math.abs(x(r)-f*1000)<Math.abs(x(p)-f*1000)?r:p)
    out.hidden=false
    out.style.left=Math.max(15,Math.min(85,x(nearest)/10))+'%'
    out.textContent=clock(nearest[0])+' · '+unit(value(nearest,k),u,d)
  }
  $('plot').onpointerleave=()=>out.hidden=true
  $('csv').onclick=()=>{
    const csv=[tr('Horodatage')+';'+metrics[k][0]+' ('+tr(u)+')',...samples.map((r,i)=>stamp(r[0])+';'+a[i].toFixed(d).replace('.',language==='fr'?',':'.'))]
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(['\uFEFF'+csv.join('\r\n')],{type:'text/csv'}))
    link.download=`Tempest-${demo?'demo-':''}${k}-${hours}h.csv`
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
}
$('metric').onchange=chart
all('.chartHead .period button').forEach(b=>b.onclick=()=>{
  all('.chartHead .period button').forEach(el=>el.classList.toggle('active',el===b))
  hours=Number(b.dataset.hours||24);chart()
})
for (const k of [...cards,7]) $(k===7?'temp':'c'+k).onclick=()=>{detail(k);$('detail').showModal()}
$('more').onclick=()=>{$('metric').value=String(opened);$('detail').close()}
function navigate(){
  const page=['#station','#historique'].includes(location.hash)?location.hash:'#accueil'
  all<HTMLAnchorElement>('nav a').forEach(a=>a.classList.toggle('active',a.hash===page))
  all('main section').forEach(s=>s.hidden='#'+s.id!==page)
  if(data) render(true)
  window.scrollTo(0,0)
}
window.onhashchange=navigate
navigate()
function theme(dark:boolean){
  document.body.classList.toggle('dark',dark)
  $('theme').innerHTML=icon(dark?'sun':'moon')
  $('theme').title=dark?tr('Mode clair'):tr('Mode sombre')
  $('theme').ariaLabel=$('theme').title
  localStorage.theme=dark?'dark':'light'
}
theme(localStorage.theme==='dark')
$('theme').onclick=()=>theme(localStorage.theme!=='dark')

// Accès direct au compte du propriétaire. Le jeton ne passe jamais par le serveur local.
const epoch=()=>Math.floor(Date.now()/1000)
let cloud:RemoteSession|null=null, devices:RemoteDevice[]=[]
async function tempest(token:string,path:string,params:Record<string,number>={}):Promise<RemoteReply>{
  const url=new URL('https://swd.weatherflow.com/swd/rest/'+path)
  url.searchParams.set('token',token)
  for(const [key,n] of Object.entries(params))url.searchParams.set(key,String(n))
  let res
  try{
    res=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)})
  }catch{throw Error(tr('Tempest est inaccessible. Vérifiez la connexion Internet.'))}
  const reply=await res.json().catch(()=>null)
  const code=reply?.status?.status_code
  if([401,403].includes(res.status)||[401,403].includes(code)) throw Error(tr('Jeton refusé par Tempest. Vérifiez votre jeton personnel.'))
  if(!res.ok||!reply||code>0) throw Error(tr('Tempest ne peut pas fournir les données demandées. Vérifiez le compte et la station.'))
  return reply
}
function merge(c:RemoteSession,samples?:Reading[]){
  const result=new Map<number,Reading>()
  for(const r of c.rows.concat(samples||[])){
    if(Array.isArray(r)&&r.length>=18&&r[0]>epoch()-86400&&r[0]<=epoch()+120&&r.slice(0,18).every(v=>v==null||num(v))) result.set(r[0],r.slice(0,18) as Reading)
  }
  c.rows=[...result.values()].sort((a,b)=>a[0]-b[0])
}
async function synchronize(c:RemoteSession){
  if(c!==cloud||c.busy)return
  c.busy=true
  try{
    const end=epoch(), start=c.rows.at(-1)?.[0]??end-86400
    const reply=await tempest(c.token,'observations/device/'+c.device.id,{time_start:Math.min(start,end-180),time_end:end})
    merge(c,reply.obs)
    c.station.error=c.rows.length?'':tr('Ce compte ne contient aucun relevé récent de cette sonde. Vérifiez le hub dans Tempest.')
  }catch(err){c.station.error=errorText(err)}
  finally{c.busy=false;if(c===cloud)refresh()}
}
function subscribe(c:RemoteSession){
  const ws=c.socket=new WebSocket('wss://ws.weatherflow.com/swd/data?token='+encodeURIComponent(c.token))
  ws.onopen=()=>['listen_start','listen_rapid_start'].forEach((type,i)=>ws.send(JSON.stringify({type,device_id:c.device.id,id:'massy'+i})))
  ws.onmessage=e=>{
    if(c!==cloud)return
    let msg:Message
    try{msg=JSON.parse(e.data)}catch{return}
    if(msg.device_id!==c.device.id)return
    if(msg.type==='obs_st'){merge(c,msg.obs);c.station.error=''}
    else if(msg.type==='rapid_wind')c.station.wind=msg.ob
    else if(msg.type==='evt_strike')c.station.strike=msg.evt
    else if(msg.type==='evt_precip')c.station.rain=msg.evt||[epoch()]
    else return
    refresh()
  }
  ws.onclose=()=>{if(c===cloud)c.retry=setTimeout(()=>subscribe(c),60000)}
}
function useAccount(account:Account|null){
  const previous=cloud
  cloud=null
  if(previous){clearTimeout(previous.retry);clearInterval(previous.timer);previous.socket?.close()}
  sessionStorage.removeItem('tempestAccount')
  if(!account)return
  sessionStorage.tempestAccount=JSON.stringify(account)
  const c:RemoteSession={...account,rows:[],station:{device:{firmware_revision:account.device.version}}}
  cloud=c
  synchronize(c)
  c.timer=setInterval(()=>synchronize(c),60000)
  subscribe(c)
}
async function findStations(){
  const token=$('token').value.trim()
  if(!token) throw Error(tr('Collez votre jeton personnel Tempest.'))
  $('found').textContent=tr('Recherche en cours…')
  $('find').disabled=true
  try{
    const {stations}=await tempest(token,'stations')
    if(token!==$('token').value.trim()||!$('admin').open)return
    devices=(stations||[]).flatMap(s=>(s.devices||[]).filter(d=>
      (d.device_type==='ST'||d.serial_number?.startsWith('ST-'))&&Number.isInteger(d.device_id)
    ).map(d=>({name:s.name||s.public_name||tr('Station')+' '+s.station_id,id:d.device_id,serial:d.serial_number,
      lat:s.latitude,lon:s.longitude,version:d.firmware_revision,hub:s.devices?.find(x=>x.device_type==='HB')?.serial_number})))
    if(!devices.length)throw Error(tr('Aucune sonde Tempest ST associée à ce compte.'))
    $('devices').replaceChildren(...devices.map(d=>new Option(d.name+' · '+d.serial,String(d.id))))
    if(devices.length>1)$('devices').selectedIndex=-1
    $('pick').hidden=false
    $('found').textContent=devices.length===1?tr('Station trouvée. Enregistrez pour vous connecter.'):tr('Choisissez la station à afficher.')
  }finally{$('find').disabled=false;if(!devices.length)$('found').textContent=''}
}

const form=$('form'), field=<K extends string>(k:K)=>form.elements.namedItem(k) as K extends 'scene'|'logo'?HTMLSelectElement:HTMLInputElement
if(localOnly){
  $('source').querySelector<HTMLElement>('[value=cloud]')!.remove()
  document.querySelector<HTMLElement>('#start .settings')!.textContent=tr('Réglages du hub')
}
function tab(id:string){
  all('.tab').forEach(section=>section.hidden=section.id!==id)
  all('[data-tab]').forEach(btn=>btn.classList.toggle('active',btn.dataset.tab===id))
}
all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab!))
field('ip').oninput=()=>{
  field('live_only').disabled=!!field('ip').value.trim()
  if(field('live_only').disabled) field('live_only').checked=true
}
$('source').onchange=()=>{
  $('remote').hidden=$('source').value!=='cloud'
  $('local').hidden=!$('remote').hidden
  $('localFields').hidden=standalone
  $('fileHint').hidden=!standalone
  $('error').textContent=''
}
$('logos').lastElementChild!.replaceWith(document.querySelector<HTMLElement>('.original')!.cloneNode(true))
let staged:Record<string,string|null>={},editorMedia:MediaMap={}
field('logo').onchange=()=>{
  const logo=field('logo').value, img=document.querySelector<HTMLImageElement>('#logos img')!
  document.querySelector<HTMLElement>('#logos .original')!.hidden=logo!=='tempest'
  img.hidden=logo!=='cmm'&&!(logo==='custom'&&editorMedia.logo)
  img.src=logo==='custom'&&editorMedia.logo?imageFor({media:editorMedia},'logo'):cmmIcon
  img.alt=tr('Logo sélectionné')
  $('logos').hidden=img.hidden&&logo!=='tempest'
  $('clearLogo').hidden=!editorMedia.logo
}
function previewPhoto(){
  const slot=$('photoFor').value, common=slot==='all'
  const src=imageFor({media:editorMedia},slot,true)
  landscape.paint(document.querySelector<HTMLElement>('.sample')!,common?autoScene:slot,src)
  $('resetPhoto').hidden=!editorMedia[slot]
  $('photoHint').textContent=editorMedia[slot]?tr('Image personnalisée'):src?tr('Fond commun'):tr('Illustration d’origine')
  $('pending').textContent=Object.keys(staged).length?tr('Clique sur Enregistrer pour appliquer les changements aux écrans.'):''
  for(const opt of $('photoFor').options){
    opt.textContent=(opt.textContent||'').replace(/ ✓$/,'')+(editorMedia[opt.value]?' ✓':'')
  }
}
function stage(slot:string,url:string|null){
  staged[slot]=url;editorMedia[slot]=url
  if(slot==='logo'){
    field('logo').value=url?'custom':'none'
    field('logo').dispatchEvent(new Event('change'))
  }
  previewPhoto()
}
$('importLogo').onclick=()=>$('logoFile').click()
$('importPhoto').onclick=()=>$('photoFile').click()
$('clearLogo').onclick=()=>stage('logo',null)
$('resetPhoto').onclick=()=>stage($('photoFor').value,null)
$('photoFor').onchange=previewPhoto
for(const input of [$('logoFile'),$('photoFile')])input.onchange=async()=>{
  const file=input.files?.[0]
  if(!file)return
  const logo=input===$('logoFile'), slot=logo?'logo':$('photoFor').value
  const submit=form.querySelector<HTMLButtonElement>('.primary')!, session=staged
  input.value='';$('error').textContent='';submit.disabled=true
  try{
    if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>16*1024*1024)
      throw Error(tr('Choisissez une image PNG, JPEG ou WebP de moins de 16 Mo.'))
    const bitmap=await createImageBitmap(file)
    const canvas=document.createElement('canvas'), scale=Math.min(1,(logo?780:2400)/bitmap.width,(logo?480:1400)/bitmap.height)
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
    const result=canvas.toDataURL('image/webp',.9)
    if(!result.startsWith('data:image/webp;'))throw Error(tr('Ce navigateur ne prend pas en charge l’import WebP. Utilisez Chrome ou Edge.'))
    if(result.length>4*1024*1024)throw Error(tr('Image trop lourde après compression.'))
    if(session===staged&&$('admin').open)stage(slot,result)
  }catch(e){$('error').textContent=errorText(e)}
  finally{submit.disabled=false}
}
for(const dark of [false,true]){
  const group=document.createElement('optgroup')
  group.label=dark?tr('Nuit'):tr('Jour')
  for(const [id,[label]] of Object.entries(climates)){
    if(!dark&&id==='night')continue
    group.append(new Option((dark?nightName[id]||label:label)+(dark?' · '+tr('nuit'):' · '+tr('jour')),picture(id,dark)))
  }
  field('scene').append(group);$('photoFor').append(group.cloneNode(true))
}
field('scene').onchange=()=>{
  if(!$('admin').open)return
  $('photoFor').value=field('scene').value==='auto'?'all':field('scene').value
  previewPhoto()
}
$('token').oninput=()=>{
  devices=[];$('pick').hidden=true;$('found').textContent=$('error').textContent=''
}
$('find').onclick=async()=>{
  $('token').dispatchEvent(new Event('input'))
  try{await findStations()}catch(err){$('error').textContent=errorText(err)}
}
const screenLanguage=$('screenLanguage'), screenSeconds=$('screenSeconds')
function showRotation(){
  $('screenRotation').hidden=screenSeconds.disabled=screenLanguage.value!=='auto'
}
screenLanguage.onchange=showRotation
function settings(section='network',preferCloud=false){
  if(!data)return
  const cfg=data.station.config
  for(const k of ['name','ip','lat','lon','alt'] as const) field(k).value=String(cfg[k]??'')
  field('live_only').checked=cfg.live_only||!!cfg.ip
  field('ip').dispatchEvent(new Event('input'))
  staged={};editorMedia={...cfg.media}
  screenLanguage.value=cfg.screen_rotation_seconds?'auto':languageOf(cfg.screen_language)
  screenSeconds.valueAsNumber=cfg.screen_rotation_seconds??5
  showRotation()
  $('walkers').checked=!cfg.hide_friday
  $('photoFor').value='all'
  field('logo').value=cfg.logo||'cmm';field('logo').dispatchEvent(new Event('change'))
  previewPhoto()
  field('scene').value=fixedScene(cfg.scene)||'auto';field('scene').dispatchEvent(new Event('change'))
  $('token').value=cloud?.token||''
  $('token').dispatchEvent(new Event('input'))
  $('source').value=!localOnly&&(cloud||standalone||preferCloud)?'cloud':'udp'
  $('source').dispatchEvent(new Event('change'))
  $('adminKey').hidden=!localOnly||!!data.readonly
  $('readOnly').hidden=!localOnly||!data.readonly
  form.querySelector<HTMLButtonElement>('.primary')!.hidden=localOnly&&!!data.readonly
  $('feedback').textContent=cloud?tr('Revenez au mode local pour vérifier la réception UDP.'):live?tr('Réception des relevés active.'):udpReport(data.station)
  if(cloud)$('found').textContent=tr('Connecté à')+' '+cloud.device.name+' · '+cloud.device.serial
  $('disconnect').hidden=!cloud
  tab(section)
  $('admin').showModal()
}
all('button.settings').forEach(b=>b.onclick=()=>settings(b.classList.contains('place')?'location':'network',b.closest('#start,#notice')!=null))
$('tryDemo').onclick=()=>{demoNight=false;preview='fair';refresh()}
$('disconnect').onclick=()=>{
  useAccount(null);$('admin').close();historyKey=null;preview='sensor';refresh()
}
$('admin').onclose=()=>{$('adminSecret').value=$('token').value='';devices=[]}
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog')!.close())
all<HTMLDialogElement>('dialog').forEach(d=>d.onclick=e=>{
  const {left,right,top,bottom}=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)) d.close()
})
form.addEventListener('invalid',e=>tab(e.target===screenSeconds?'design':'location'),true)
form.onsubmit=async e=>{
  e.preventDefault()
  const ip=field('ip').value.trim()
  const cfg:Config={
    screen_language:languageOf(screenLanguage.value),
    screen_rotation_seconds:screenLanguage.value==='auto'?screenSeconds.valueAsNumber:null,
    name:field('name').value.trim(),ip,live_only:field('live_only').checked||!!ip,
    logo:field('logo').value,scene:field('scene').value
  }
  for(const k of ['lat','lon','alt'] as const) cfg[k]=field(k).value===''?null:field(k).valueAsNumber
  const fail=(id:string,msg:string)=>{tab(id);$('error').textContent=msg}
  if((cfg.lat==null)!==(cfg.lon==null))return fail('location',tr('Renseignez la latitude et la longitude ensemble.'))
  const token=$('token').value.trim(), remote=$('source').value==='cloud'
  const submit=form.querySelector<HTMLButtonElement>('.primary')!
  submit.disabled=true;$('error').textContent=''
  try{
    let account:Account|null=null
    if(remote&&token){
      if(!devices.length&&token!==cloud?.token)await findStations()
      if(!$('admin').open||token!==$('token').value.trim())return
      const device=devices.length?devices[$('devices').selectedIndex]:cloud?.device
      if(!device)return fail('network',tr('Sélectionnez une station.'))
      account={token,device}
    }else if(remote&&!$('network').hidden)return fail('network',tr('Collez votre jeton personnel pour vous connecter à distance.'))
    cfg.hide_friday=!$('walkers').checked
    if(cfg.logo==='custom'&&!editorMedia.logo)return fail('design',tr('Choisissez un fichier de logo.'))
    if(standalone){
      cfg.media=editorMedia
      if(!remote&&!$('network').hidden)return fail('network',tr('Utilisez la page locale pour activer le mode UDP.'))
      localStorage.massyConfig=JSON.stringify(cfg)
    }else{
      cfg.uploads=staged
      const headers:Record<string,string>={'Content-Type':'application/json'}
      if(localOnly)headers['X-Meteo-Admin']=$('adminSecret').value
      const res=await fetch('/api/config',{method:'POST',headers,body:JSON.stringify(cfg)})
      if(res.status===413)return fail('design',tr('Les images sont trop lourdes. Enregistrez-les en plusieurs fois.'))
      if(res.status===401)throw Error(tr('Clé d’administration manquante ou incorrecte.'))
      if(res.status===403)throw Error(tr('Enregistrement refusé. Vérifiez la variable METEO_ADMIN_KEY et l’adresse du serveur.'))
      if(!res.ok)throw Error(res.status===400?tr('Vérifiez les coordonnées et l’adresse IPv4.'):tr('Enregistrement impossible sur le serveur.'))
    }
    if(account?.token!==cloud?.token||account?.device.id!==cloud?.device.id)useAccount(account)
    staged={};editorMedia={};$('admin').close()
    if(account||!$('network').hidden)preview=''
    fridayPreview=null
    historyKey=null;refresh()
  }catch(err){fail('network',errorText(err))}
  finally{submit.disabled=false}
}
function showChoices(){
  all('#periods [data-time]').forEach(b=>b.classList.toggle('active',b.dataset.time===(demoNight?'night':'day')))
  $('choices').innerHTML=Object.entries(climates).filter(([id])=>demoNight||id!=='night').map(([id,[label,path]])=>
    `<button data-scene="${id}" class="${demo&&(preview||'fair')===id?'selected':''}">${icon(demoNight&&['clear','fair'].includes(id)?'moon':path)}${demoNight?nightName[id]||label:label}</button>`).join('')
}
$('mode').onclick=()=>{
  const rect=$('mode').getBoundingClientRect()
  $('sources').style.cssText=`top:${rect.bottom+10}px;left:${Math.max(8,rect.right-292)}px`
  showChoices()
}
all('#periods [data-time]').forEach(b=>b.onclick=()=>{
  demoNight=b.dataset.time==='night'
  if(!demo||preview==='night'&&!demoNight)preview='fair'
  showChoices();refresh()
})
$('friday').onchange=()=>{
  fridayPreview=$('friday').checked
  if(!demo)preview='fair'
  refresh()
}
$('choices').onclick=e=>{
  const id=e.target instanceof Element&&e.target.closest('button')?.dataset.scene
  if(!id)return
  preview=id
  $('sources').hidePopover();refresh()
}
$('connect').onclick=()=>{
  preview='sensor';fridayPreview=null;demoNight=false
  $('sources').hidePopover();refresh()
  if(standalone&&!cloud)settings()
}
let request=0
async function get<K extends 'live'|'history'>(path:K):Promise<K extends 'live'?LiveData:Reading[]>{
  const res=await fetch('/api/'+path,{signal:AbortSignal.timeout(4500)})
  if(!res.ok) throw Error()
  return res.json()
}
async function refresh(){
  const ticket=++request
  try{
    const local:LiveData=standalone?{now:epoch(),station:{config:JSON.parse(localStorage.massyConfig||'null')||{name:'Masjid Massy',ip:'',live_only:false}}}:await get('live')
    const next:LiveData=cloud?{now:epoch(),serial:cloud.device.serial,hub:cloud.device.hub,obs:cloud.rows.at(-1),station:{...cloud.station,config:local.station.config}}:local
    const fake=preview?preview!=='sensor':!cloud&&!next.obs&&!next.station.config.live_only&&!next.ip
    const key=fake?(preview||'fair')+demoNight+Math.floor(next.now/60):next.serial+'-'+next.obs?.[0]+'-'+(cloud?.rows.length??'udp')
    const reload=key!==historyKey
    const readings:Reading[]=!reload?rows:fake?simulate(preview||'fair',next.now):cloud?cloud.rows:next.obs?await get('history'):[]
    if(ticket!==request)return
    const changed=reload||next.now-(rows[0]?.[0]??next.now)>=86400
    online=true;data=next;rows=changed?readings.filter(r=>age(r)<86400):readings;historyKey=key;demo=fake
    live=!!next.obs&&age(next.obs)<=Math.max(180,(next.obs[17]||1)*150)
    render(changed)
    if(location.hash==='#connexion'){
      history.replaceState(null,'','#accueil')
      settings()
    }
  }catch(err){
    if(ticket!==request)return
    online=false;live=false
    $('notice').hidden=false
    $('message').textContent=tr('Serveur local inaccessible. Nouvelle tentative en cours…')
    $('status').textContent=demo?tr('Démo hors ligne'):tr('Hors ligne')
    $('mode').className=''
    console.error(err)
  }
}
if(!localOnly&&sessionStorage.tempestAccount)useAccount(JSON.parse(sessionStorage.tempestAccount))
refresh()
setInterval(refresh,3000)
