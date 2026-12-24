import * as T from './three.module.min.js'
export const fleet=[
 {name:'Furia GT',type:'Superdeportivo',mass:1380,top:82,acc:14,grip:1.03,brake:31,color:'#ff562d',desc:'Domina las rectas. Frena antes de entrar en las curvas.'},
 {name:'Trueno V8',type:'Stock car',mass:1580,top:77,acc:16,grip:.91,brake:28,color:'#529bff',desc:'Mucho par al salir de la curva. Ideal para derrapes largos.'},
 {name:'Lince RS',type:'Rally',mass:1190,top:69,acc:18,grip:1.22,brake:36,color:'#f8c75f',desc:'Ágil en las curvas y con mejor agarre sobre nieve.'},
 {name:'Titán X',type:'Camioneta Baja',mass:2180,top:71,acc:15,grip:.96,brake:25,color:'#b2ea39',desc:'Resiste mejor los choques y absorbe los saltos con su suspensión.'}
]
export const tracks=[
 {name:'Costa Rossa',tag:'Riviera italiana',bg:'sea.webp',pts:[[0,0,0],[0,3,-190],[-95,7,-330],[-260,2,-310],[-365,0,-390],[-530,14,-320],[-485,18,-150],[-560,7,5],[-400,1,130],[-245,10,65],[-105,4,158],[0,0,105]]},
 {name:'Óvalo Neon',tag:'Circuito urbano',bg:'city.webp',pts:[[0,0,0],[0,0,-235],[-40,2,-335],[-142,4,-379],[-252,2,-340],[-290,0,-235],[-290,0,0],[-250,2,102],[-145,4,145],[-40,2,102]]},
 {name:'Sierra Blanca',tag:'Paso andino',bg:'mountain.webp',pts:[[0,3,0],[-12,6,-153],[-146,15,-249],[-95,21,-380],[-232,17,-420],[-375,8,-310],[-534,5,-380],[-606,0,-227],[-465,6,-136],[-314,16,-175],[-268,20,-50],[-390,13,65],[-240,2,146],[-65,0,115]]}
]
export let L,curve,points
export const wrap=d=>(d%L+L)%L,clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export function setTrack(id){
 curve=new T.CatmullRomCurve3(tracks[id].pts.map(p=>new T.Vector3(...p)),true)
 curve.arcLengthDivisions=3000;L=Math.round(curve.getLength());points=curve.getSpacedPoints(L)
}
setTrack(0)
export function point(d,x=0,y=0){
 let s=wrap(d),i=Math.floor(s),a=points[i],b=points[i+1],p=a.clone().lerp(b,s-i)
 p.x-=(b.z-a.z)*x;p.z+=(b.x-a.x)*x;p.y+=y;return p
}
export function bend(d){
 let a=point(d-10),b=point(d),c=point(d+10)
 return ((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))/1000
}
export const modes=['Caos','Clásica','Contrarreloj']
export const powers=['Turbo','Escudo','Pulso']
const approach=(v,t,k,dt)=>v+(t-v)*(1-Math.exp(-k*dt))
export class Race{
 constructor(laps,diff,id=0,track=0,mode=0){
 setTrack(track);this.track=track;this.mode=mode
 this.laps=laps;this.diff=diff;this.time=-3;this.times=[];this.last=0;this.nitro=100;this.steer=0;this.hit=0
 this.cars=Array.from({length:mode===2?1:6},(_,i)=>({d:i*8,x:i%2?-2.5:2.5,v:0,i,id:(id+i)%4,spec:fleet[(id+i)%4],vx:0,stun:0,impact:0,height:0,vy:0,roll:0,pitch:0,spring:0,travel:0,rollSpeed:0,pitchSpeed:0,yaw:0}))
 this.me=this.cars[0];this.trail=[];this.power=-1;this.shield=this.pulse=this.turbo=this.notice=this.cool=0;this.text=''
 this.items=mode?[]:Array.from({length:7},(_,i)=>({d:L*(i+.55)/7,x:[2.5,-3,0,4,-4,2,-1][i],kind:i%3,lap:-1}))
 this.ramps=mode?[]:[{d:L*.236,x:-2},{d:L*.62,x:3}]
 }
 get rank(){return 1+this.cars.slice(1).filter(c=>c.d>this.me.d).length}
 say(t){this.text=t;this.notice=1.4}
 use(){
 if(this.power<0||this.time<0||this.done)return
 if(this.power===0){this.turbo=3.4;this.nitro=100;this.say('TURBO')}
 if(this.power===1){this.shield=7;this.say('ESCUDO')}
 if(this.power===2){
 this.pulse=.75;let hits=0
 for(let c of this.cars.slice(1)){
 let gap=wrap(c.d-this.me.d+L/2)-L/2
 if(Math.abs(gap)<125){hits++;c.stun=2;c.v*=.48;c.vx=Math.sign(c.x||1)*6}
 }
 this.say(hits?'PULSO × '+hits:'FUERA DE ALCANCE')
 }
 this.power=-1
 }
 step(dt,k){
 if(this.done)return
 this.time+=dt
 if(this.time<0)return
 let p=this.me,s=p.spec,turn=+!!k.right-+!!k.left,curve=bend(p.d+5),air=p.height>0
 for(let key of ['hit','pulse','shield','turbo','notice','cool'])this[key]=Math.max(0,this[key]-dt)
 this.boost=!!((this.turbo>0||k.boost&&this.nitro>0)&&p.v>6&&!k.stop)
 let grip=s.grip*(this.track===2?(p.id===2?.99:.83):1)
 this.steer=approach(this.steer,turn,grip*9*1380/s.mass,dt)
 this.drift=!!(k.drift&&p.v>12&&!air&&(Math.abs(this.steer)>.12||Math.abs(p.vx)>3))
 let slide=this.drift?.42:1
 let longitudinal=k.stop?-s.brake*grip:this.boost?23:k.gas?s.acc*(1-(p.v/s.top)**2):-2.9-p.v*p.v*.001
 if(!this.boost&&p.v>s.top)longitudinal=Math.min(longitudinal,-9)
 if(k.drift)longitudinal-=this.drift?9:18
 p.v=clamp(p.v+dt*(air?-.7:longitudinal),0,s.top+19)
 let oldX=p.vx,centrifugal=curve*p.v*p.v
 let target=this.steer*Math.min(p.v*.62,12.5)*grip
 let traction=air?0:clamp((target-p.vx)*6*grip*slide,-42*grip*slide,42*grip*slide)
 p.vx=clamp(p.vx+(traction-centrifugal*.54)*dt,-18,18)
 if(p.v<5)p.vx*=Math.min(1,p.v/5)
 p.x+=p.vx*dt
 let sideG=clamp((p.vx-oldX)/dt+centrifugal*.34,-42,42)
 // Damped suspension, lateral load transfer and pitch under braking.
 const omega=[17,14,16,10][p.id]
 p.rollSpeed+=dt*((-sideG*(p.id===3?.0025:.00155)-p.roll)*omega**2-1.45*omega*p.rollSpeed)
 p.roll+=dt*p.rollSpeed
 p.pitchSpeed+=dt*((clamp(longitudinal*.0014,-.05,.035)-p.pitch)*omega**2-1.45*omega*p.pitchSpeed)
 p.pitch+=dt*p.pitchSpeed
 let bump=(Math.sin(p.d*.51)+Math.sin(p.d*.86))*.012*Math.min(1,p.v/45)
 p.spring+=dt*((bump-p.travel)*omega**2-1.15*omega*p.spring)
 p.travel+=dt*p.spring
 p.yaw=approach(p.yaw,clamp(this.steer*(this.drift?.55:.13)+p.vx*.009,-.68,.68)*Math.min(1,p.v/12),7,dt)
 this.skid=this.drift||(!air&&Math.abs(p.vx-target)>9&&p.v>24)
 this.nitro=clamp(this.nitro+dt*(this.turbo?0:this.boost?-26:k.boost?0:this.drift?17:4),0,100)
 if(Math.abs(p.x)>6.65){
 let sign=Math.sign(p.x);p.x=sign*6.62
 if(!this.cool&&!this.shield){
 p.v*=1-clamp((.06+Math.abs(p.vx)*.012)*1450/s.mass,.05,.28);this.hit=.24;this.cool=.35
 }
 p.vx=-sign*Math.max(2,Math.abs(p.vx)*.52);p.yaw=-sign*.17
 }
 if(this.skid&&(!this.trail.length||p.d-this.trail.at(-1).d>.6))this.trail.push({d:p.d,x:p.x})
 while(this.trail.length&&this.trail[0].d<p.d-16)this.trail.shift()
 let oldD=p.d
 p.d+=Math.sqrt(Math.max(0,p.v*p.v-p.vx*p.vx*.42))*dt
 if(p.v>0&&p.d===oldD)p.d+=p.v*.35*dt
 for(let item of this.items){
 let lap=Math.floor(p.d/L)
 if(item.lap!==lap&&Math.abs(wrap(p.d)-item.d)<1.2&&Math.abs(p.x-item.x)<2.05&&this.power<0){
 this.power=item.kind;item.lap=lap;this.say(powers[item.kind].toUpperCase()+'  +')
 }}
 for(let jump of this.ramps)if(wrap(oldD)<jump.d&&wrap(p.d)>=jump.d&&Math.abs(p.x-jump.x)<2.5&&p.v>18){p.vy=Math.min(7,p.v*.116);this.say('¡SALTO!')}
 p.vy-=dt*14;p.height+=p.vy*dt
 if(p.height<=0){if(p.vy< -2){p.spring=p.vy*(p.id===3?.31:.45);p.pitchSpeed=-.75;this.nitro=Math.min(100,this.nitro+15)}p.height=p.vy=0}
 for(let c of this.cars.slice(1)){
 c.stun=Math.max(0,c.stun-dt);c.impact=Math.max(0,c.impact-dt)
 let limit=(46+c.i*3.4+this.diff*8+(this.track===1?4:0))*(1-Math.min(.36,Math.abs(bend(c.d+30))*16))
 c.v+=clamp((c.stun?20:limit)-c.v,-16*dt,(9+c.i*.65)*dt)
 let lane=(c.i%2?-3:3)+1.45*Math.sin(c.d*.021+c.i)
 c.vx=approach(c.vx,clamp((lane-c.x)*2,-4,4),3,dt)
 c.x=clamp(c.x+c.vx*dt,-6.6,6.6);c.d+=c.v*dt
 let gap=wrap(c.d-p.d+L/2)-L/2,dx=p.x-c.x
 if(Math.abs(gap)<4.2&&Math.abs(dx)<2.15&&p.height<1&&!c.impact){
 let sign=dx>=0?1:-1,ratio=c.spec.mass/(s.mass+c.spec.mass)
 if(this.shield){c.v*=.6;c.stun=1.3;c.vx=-sign*9}
 else{
 let impulse=Math.max(0,(p.v-c.v)*Math.sign(gap))*1.25
 p.v=clamp(p.v-impulse*ratio*Math.sign(gap),0,s.top+19)
 c.v=clamp(c.v+impulse*(1-ratio)*Math.sign(gap),0,95)
 p.vx=sign*ratio*10;c.vx=-sign*(1-ratio)*10;this.hit=.17
 }
 c.x=clamp(p.x-sign*2.2,-6.6,6.6);p.x=clamp(c.x+sign*2.2,-6.6,6.6);c.impact=.5
 }
 }
 if(p.d>=(this.times.length+1)*L){this.times.push(this.time-this.last);this.last=this.time;this.done=this.times.length===this.laps}
 }
}
