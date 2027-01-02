'use strict'
// Chaque panorama utilise le même repère. Même sur mobile, les pas suivent l’allée.
const landscape = (() => {
  const canvas=document.getElementById('weather') as HTMLCanvasElement, ctx=canvas.getContext('2d')!
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const {sin,cos,PI}=Math, tau=2*PI
  const hash=(n:number)=>Math.abs(sin(n*47.23+1)*5972.14)%1
  const images:Record<string,[string,number]>={
    fair:['massy',0], cloudy:['couvert',0], night:['aurores',0],
    'fair-night':['hiver',3], 'cloudy-night':['saisons',3]
  }
  for(const period of ['', '-night']){
    const series=period?'soir':'jour', season=period?'hiver':'saisons'
    ;['rain','storm','snow','fog'].forEach((k,i)=>images[k+period]=[series,i])
    ;['breezy','hail','clear'].forEach((k,i)=>images[k+period]=[season,i])
  }
  function paint(el:HTMLElement,scene:string,photo=''){
    el.style.backgroundImage=photo?'url("'+photo+'")':''
    el.style.backgroundSize=photo?'cover':''
    if(photo){el.dataset.sky='custom';el.style.backgroundPosition='center';return}
    const [image,row]=images[scene]||images.fair
    el.dataset.sky=image
    el.style.backgroundPosition='center '+row*100/3+'%'
  }
  // Nuages en volume, calculés une seule fois.
  function cloud(seed:number){
    const c=document.createElement('canvas'), p=c.getContext('2d')!
    c.width=320;c.height=110
    for(let i=0;i<130;i++){
      const x=hash(i+seed)*226+45, cone=1-Math.abs(x-160)/140
      const y=77-hash(i*4+seed)*cone*39, r=8+hash(i*3+seed)*28
      const g=p.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,'#ffffffaa');g.addColorStop(.65,'#eff7ff5a');g.addColorStop(1,'#c6daff00')
      p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
    }
    return c
  }
  const clouds=[cloud(5),cloud(233)]
  function ellipse(x:number,y:number,rx:number,ry:number,color:string){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.fill()
  }
  function line(x:number,y:number,a:number,b:number,w:number,color:string){
    ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=color
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
  }
  function halo(x:number,y:number,r:number,color:string){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  // Petites silhouettes de dos puis de trois quarts à mesure que le chemin tourne.
  const outfits=['#fbecd3','#356584','#bf8265','#f4f4eb','#355660','#4a9297','#debd99','#f1e7d4','#6e5984']
  function walkers(t:number,wet:boolean,ground:number){
    const crowd=outfits.map((color,i)=>({color,i,u:(t/35+[.02,.04,.16,.28,.31,.52,.65,.68,.87][i])%1}))
    for(const {color,i,u} of crowd.sort((a,b)=>b.u-a.u)){
      const side=[-1,1,0,1,-1,0,-1,1,0][i], turn=Math.min(1,u*2.7)
      const x=395+side*22*(1-turn)+64*(1-u)**10+346*u**1.65
      const y=ground+91*(1-u)**5+9*(1-u)+side*3*turn
      const h=(24+65*(1-u)**4)*(i===3?.74:1)
      const gait=t*(5.6+hash(i)) + i*3, step=sin(gait), lift=Math.abs(cos(gait))
      const robe=i%3!==1, scarf=i===2||i===8
      ctx.save();ctx.translate(x,y);ctx.scale(h/64,h/64)
      ctx.globalAlpha=Math.min(1,(1-u)*30)
      ellipse(-5,1,16,2,'#19233455')
      for(const sign of [-1,1]){
        const stride=step*sign, foot=sign*(4-2*turn)+stride*8*turn, heel=-1-Math.max(0,stride)*4
        line(sign*3,-23,foot,heel-2,5,'#233047')
        line(foot-1,heel,foot+3,heel,2.7,'#151c2d')
      }
      ctx.translate(step*(1-turn),lift*1.35)
      for(const sign of [-1,1]){
        const arm=sign*(9-4*turn)-sign*step*(3+turn*5)
        line(sign*6,-46,arm,-26,4.6,color)
        ellipse(arm,-25,2.1,2.6,'#a46b50')
      }
      const shade=ctx.createLinearGradient(-10,0,10,0)
      shade.addColorStop(0,'#11192e');shade.addColorStop(.33,color);shade.addColorStop(.82,color);shade.addColorStop(1,'#ffdea6')
      ctx.fillStyle=shade
      ctx.beginPath();ctx.moveTo(-7,-47);ctx.quadraticCurveTo(0,-54,7,-47)
      ctx.lineTo(9,robe?-7:-27);ctx.quadraticCurveTo(0,robe?-4:-25,-9,robe?-7:-27);ctx.fill()
      if(robe)line(-3,-34,-4,-10,1.3,'#21284033')
      ellipse(turn,-55,5.4,6.6,'#996247')
      ellipse(turn-1,-57,5.5,5.4,i%3===0?'#ffe9cc':'#202436')
      if(scarf){ellipse(0,-53,6.6,10,color);ellipse(-1,-47,8,7,color)}
      if(wet){
        line(2,-41,2,-69,1.2,'#283047')
        ctx.beginPath();ctx.arc(2,-59,18,PI,tau);ctx.fillStyle=['#30648c','#a54448','#d3a454'][i%3];ctx.fill()
        ellipse(2,-68,7.5,8.5,'#ffffff22')
      }
      ctx.restore()
    }
  }
  let key='',scene='fair',kind='fair',night=false,friday=false,frame=0,last=0,visible=false,wind=0,solar=0,rain=0
  function draw(t:number){
    const snow=kind==='snow', hail=kind==='hail', storm=kind==='storm', wet=storm||kind==='rain'||hail
    const base=images[scene][0], ground=({jour:280,soir:290,hiver:287,saisons:287} as Record<string,number>)[base]||277
    ctx.clearRect(0,0,1086,362)
    if(!night&&['clear','fair'].includes(kind)){
      const x=kind==='fair'?550:543, y=kind==='fair'?148:90
      ctx.save();ctx.translate(x,y);ctx.rotate(.048*t);ctx.globalCompositeOperation='lighter'
      const strength=.3+.65*solar+.1*sin(t*2.1)
      halo(0,0,55+68*strength,'#ffd56a88')
      for(let i=0;i<22;i++){
        ctx.rotate(tau/22)
        const r=(60+hash(i)*129)*strength
        const g=ctx.createLinearGradient(0,0,r,0)
        g.addColorStop(0,'#fff3bc8a');g.addColorStop(1,'#ffd68800')
        ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r,-i%5*2-2);ctx.lineTo(r,i%4*3+2);ctx.fill()
      }
      ctx.restore()
    }
    if(!['night','clear','snow'].includes(kind)){
      ctx.save()
      ctx.clip(new Path2D('M315 0H1070L938 171 835 156 815 72 791 43 754 68 747 155 603 196 511 193 420 150Z'))
      const speed=6+wind*.44
      for(let i=0;i<6;i++){
        const w=i%2?264:180,x=210+(t*speed*(1+i%3*.35)+i*174)%1020-w
        ctx.globalAlpha=(night?.14:.47)*Math.min(1,Math.max(0,(x-200)/140),Math.max(0,(1040-x)/145))
        ctx.drawImage(clouds[i%2],x,12+hash(i)*103,w,w*.28)
      }
      ctx.restore()
    }
    if(kind==='fog'){
      for(let i=0;i<8;i++){
        ctx.globalAlpha=night?.14:.34
        ctx.drawImage(clouds[i%2],(t*11+i*203)%1700-610,143+hash(i)*110,680,109)
      }
      ctx.globalAlpha=1
    }
    if(night&&!wet&&!snow&&kind!=='fog'){
      for(let i=0;i<46;i++){
        const x=380+hash(i)*580,y=hash(i+35)*140
        if(x>738&&x<830)continue
        const a=Math.max(0,sin(t*(1+hash(i))+i*3))
        ellipse(x,y,.23+a,.23+a,'#fffbea')
        if(a>.8)halo(x,y,6,'#c9eeffa0')
      }
      for(let i=0;i<12;i++)
        halo(230+hash(i)*769+6*sin(i+t),300+hash(i+3)*49+6*cos(i+t),3+3*sin(t+i*4),'#ffe595')
    }
    if(friday)walkers(t,wet,ground)
    if(wet||snow){
      for(let i=0;i<(snow?110:100+rain*110);i++){
        const size=.6+hash(i+3)*1.3
        const y=(hash(i)*410+t*(snow?32:405)*size)%410-24
        const x=(hash(i+9)*1180+1300+(snow?sin(t+3*i)*16:-y*(.26+wind*.002)))%1180-47
        if(snow||hail)ellipse(x,y,size,size,'#ffffffd0')
        else line(x,y,x-4*size,y+14*size,.6*size,'#d7f0ff95')
      }
      if(wet) for(let i=0;i<26;i++){
        const a=(hash(i)+t*1.4)%1,x=330+hash(i+8)*174,y=ground+31+hash(i+19)*50
        ctx.globalAlpha=(1-a)*.64;ctx.beginPath();ctx.ellipse(x,y,12*a,3*a,0,0,tau)
        ctx.lineWidth=.85;ctx.strokeStyle='#edfbff';ctx.stroke()
      }
      ctx.globalAlpha=1
    }
    if(storm){
      const a=t%8
      if(a<.68){
        ctx.globalAlpha=(1-a/.68)**2
        halo(582,76,290,'#c5c6ffce')
        ctx.save();ctx.translate(600,0);ctx.shadowBlur=8;ctx.shadowColor='#cabfff'
        ctx.strokeStyle='#fafaff';ctx.lineWidth=1.7
        ctx.stroke(new Path2D('M0 0 -29 34 -24 42 -69 73 -51 71 -74 111 -70 109 -108 184 M-69 73 -87 78 -102 96 -137 104 M-74 111 -53 132 -52 146 -39 161'))
        ctx.restore();ctx.globalAlpha=1
      }
    }
    if(kind==='breezy')for(let i=0;i<28;i++){
      const x=(hash(i)*1146+t*(48+wind*3)*(.6+hash(i+8)))%1146-30
      ctx.save();ctx.translate(x,hash(i+3)*328+27*sin(t*2+i+x*.012));ctx.rotate(t*2+3*i)
      ctx.scale(.6+hash(i),cos(t*3+i));ctx.fillStyle=['#ed8e2d','#b75019','#f9b029'][i%3]
      ctx.fill(new Path2D('M-7 0Q-2 -6 7 0Q0 6 -7 0'));ctx.restore()
    }
  }
  function loop(ms:number){
    if(ms-last>38){draw(ms/1000);last=ms}
    frame=requestAnimationFrame(loop)
  }
  function sync(){
    cancelAnimationFrame(frame)
    if(!key||!visible||document.hidden)return
    draw(4)
    if(!reduced.matches)frame=requestAnimationFrame(loop)
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas)
  reduced.onchange=sync
  document.addEventListener('visibilitychange',sync)
  new ResizeObserver(()=>{
    canvas.width=Math.min(2172,Math.round(canvas.clientWidth*devicePixelRatio))
    canvas.height=canvas.width/3
    ctx.setTransform(canvas.width/1086,0,0,canvas.height/362,0,0)
    sync()
  }).observe(canvas)
  return {paint,show(id:string,jumua:boolean,speed:Sample,radiation:Sample|undefined,wetness:Sample|undefined,photo=''){
    wind=Math.min(100,speed||0);solar=Math.min(1,(radiation||0)/900);rain=Math.min(1,(wetness||0)*2)
    if(key===id+jumua+photo)return
    scene=id;kind=id.split('-')[0];night=id.includes('night');friday=jumua;key=id+jumua+photo
    paint(canvas.parentElement!,id,photo)
    sync()
  }}
})()
