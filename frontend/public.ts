'use strict'
// Les écrans distants suivent l'heure de la mosquée, même avec une horloge système décalée.
// Le calcul solaire garde un calendrier grégorien indépendant de la langue.
const calendar=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'numeric',year:'numeric'})
function displayFormats(){
  const paris=(options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(locale(),{timeZone:'Europe/Paris',...options})
  return {fullDay:paris({weekday:'long',day:'numeric',month:'long',year:'numeric'}),
          hoursMinutes:paris({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
}
let formats=displayFormats()
const hhmm=(s:number)=>formats.hoursMinutes.format(date(s))
const put=(id:string,t:string)=>{if($(id).textContent!==t)$(id).textContent=t}
let packet:Partial<PublicData>={}, received=0, connected=false, fetching=false, previous=''
function display(){
  const elapsed=(performance.now()-received)/1000
  const now=packet.now?packet.now+elapsed:Date.now()/1000
  const d=date(now), [day,month,year]=calendar.format(d).split('/').map(Number)
  const [rise,set]=sunlight(new Date(year,month-1,day,12),packet.lat??48.722524,packet.lon??2.262371)
  const dark=rise==null||set==null||now<rise||now>=set
  document.body.classList.toggle('dark',dark)
  put('today',formats.fullDay.format(d))
  put('bigTime',hhmm(now))
  put('rise',rise?hhmm(rise):'—')
  put('set',set?hhmm(set):'—')
  $('track').style.setProperty('--progress',dark||rise==null||set==null?'0%':(now-rise)/(set-rise)*100+'%')
  const obs=packet.obs, delay=obs?now-obs[0]:Infinity
  const grace=Math.max(180,(obs?.[17]||1)*150)
  const live=connected&&elapsed<25&&delay<=grace
  const r:Observation=obs&&delay<=Math.max(900,2*grace)?obs:[]
  const valid=!!r.length
  const key=[language,packet.now,connected,live,valid,dark,day,now-(packet.wind?.[0]??0)<15,now-(packet.flash?.[0]??0)<600].join('|')
  if(key===previous)return
  previous=key
  const city=packet.name?.trim()||tr('Station météo')
  if(packet.now){
    document.title=tr('Météo')+' · '+city
    const logo=packet.logo||'cmm', custom=imageFor(packet,'logo')
    const url=logo==='custom'?custom:logo==='cmm'?'cmm-blanc.png':''
    const img=$('identityLogo')
    img.hidden=!url
    img.classList.toggle('uploaded',logo==='custom')
    if(url&&img.getAttribute('src')!==url){img.src=url;img.alt=city}
    $('identityText').hidden=logo!=='tempest'
    const fav=logo==='custom'?custom:logo==='cmm'?'cmm.png':'data:,'
    if($('favicon').getAttribute('href')!==fav)$('favicon').href=fav
  }
  put('city',city)
  const wind=valid&&packet.wind&&now-packet.wind[0]<15?packet.wind:null
  const speed=km(wind?.[1]??r[2])
  const strike=valid&&packet.strike&&now-(packet.flash?.[0]??0)<600?packet.flash:null
  const state=conditions(r,dark,speed,!!strike,!!packet.rain&&elapsed<60)
  const sky=['unknown','waiting'].includes(state)?dark?'night':'fair':state
  const id=picture(sky,dark)
  landscape.show(id,!packet.hide_friday&&massyDay.format(d)==='Fri',speed,r[11],r[12],imageFor(packet,id,true))
  $('banner').classList.toggle('noData',!valid)
  put('number',num(r[7])?fmt(r[7],1):'—')
  $('temperature').hidden=!valid
  put('summary',!valid?tr('Météo locale'):tr(climates[state]?.[0]||'Ciel indéterminé'))
  const felt=derived(r).felt
  put('apparent',valid?(num(felt)?tr('Ressenti')+' '+unit(felt,'°C',1):''):
    !connected?tr('Reconnexion en cours…'):obs?tr('Dernières mesures trop anciennes'):tr('En attente des premières mesures'))
  $('reception').classList.toggle('live',live)
  const last=obs?hhmm(obs[0]):''
  put('last',live?tr('En direct · Relevé à')+' '+last:obs?tr('Signal interrompu · Dernier relevé à')+' '+last:
    connected?tr('Station en attente'):tr('Station indisponible'))
  drawCards(r,valid?packet:{},wind,strike,state,!live)
}
const sequence:Language[]=['fr','ar','en']
let rotationTimer:number|undefined
function changeLanguage(next:Language){
  if(next===language)return
  const update=()=>{
    translateMarkup(next)
    formats=displayFormats()
    renderGrid()
    display()
  }
  if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return update()
  if(document.startViewTransition){
    document.startViewTransition(update)
  }else{
    update()
    document.querySelector('main')!.animate([{opacity:.25},{opacity:1}],{duration:420,easing:'ease-out'})
  }
}
function syncLanguage(result:PublicData){
  const seconds=result.screen_rotation_seconds
  // Les nouveaux relevés arrivent toutes les trois secondes, indépendamment du diaporama.
  if(seconds&&seconds===packet.screen_rotation_seconds)return
  clearInterval(rotationTimer)
  if(!seconds)return changeLanguage(languageOf(result.screen_language))
  let index=0
  changeLanguage(sequence[index])
  rotationTimer=window.setInterval(()=>{
    index=(index+1)%sequence.length
    changeLanguage(sequence[index])
  },seconds*1000)
}
async function requestWeather(){
  if(fetching)return
  fetching=true
  const abort=new AbortController(), timeout=setTimeout(()=>abort.abort(),7000)
  try{
    const response=await fetch('/meteo.json',{signal:abort.signal,cache:'no-store',credentials:'omit'})
    if(!response.ok)throw Error()
    const result:PublicData=await response.json()
    if(!num(result.now))throw Error()
    // Un écran allumé en permanence doit aussi recevoir le nouveau code après une mise à jour.
    if(packet.version&&result.version&&result.version!==packet.version){
      location.reload()
      return
    }
    syncLanguage(result)
    packet=result;received=performance.now();connected=true
  }catch{connected=false}
  finally{clearTimeout(timeout);fetching=false;display()}
}
display()
requestWeather()
setInterval(display,1000)
setInterval(requestWeather,3000)
window.addEventListener('online',requestWeather)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestWeather()})
