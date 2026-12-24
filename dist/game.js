import {Race,L,setTrack,modes,fleet,tracks,powers} from './physics.js'
import {draw,ready,resize} from './view.js'
const $=id=>document.getElementById(id),txt=(id,s)=>$(id).textContent=s
let auto=false,raf,r,mode='home',keys={},view=0,quality=1,laps=3,diff=0,sound=true,best=0,prev=0
const motor=new Audio('engine.mp3');motor.loop=true;motor.preservesPitch=false
let id=0,track=0,eventId=0
const fx=[0,1,2].map(i=>new Audio('fx'+i+'.mp3'));fx[1].loop=true
fx.forEach((a,i)=>a.volume=[.25,.12,.22][i])
function hush(){motor.pause();fx.forEach(a=>a.pause())}
function effect(i){if(sound){fx[i].currentTime=0;fx[i].play().catch(()=>{})}}
function key(){return 'veloce2-'+track+'-'+eventId}
try{[id,track,eventId,laps,diff,quality,auto,sound,view]=JSON.parse(localStorage.velocePrefs2)}catch{}
const fmt=t=>new Date(t*1000).toISOString().slice(14,23)
function update(){
 setTrack(track)
 best=0
 try{best=+localStorage[key()]||0;localStorage.velocePrefs2=JSON.stringify([id,track,eventId,laps,diff,quality,auto,sound,view])}catch{}
 let s=fleet[id]
 $('home').style.setProperty('--accent',s.color)
 $('hero').src='car'+id+'-2.webp';$('hero').alt=s.name
 txt('name',s.name.toUpperCase());txt('type',s.type);txt('number','0'+(id+1)+' · 04');txt('desc',s.desc)
 $('spec').innerHTML=[['Velocidad',Math.round(s.top*3.6)+' km/h',s.top/85],['Aceleración',s.acc+' m/s²',s.acc/19],['Agarre',Math.round(s.grip*80)+'/100',s.grip*.8],['Peso',s.mass+' kg',s.mass/2300]].map(([n,v,k])=>'<div><div class="stat">'+n+'<b>'+v+'</b></div><div class="gauge" style="--value:'+k*100+'%"></div></div>').join('')
 $('choices').innerHTML=fleet.map((a,i)=>'<button aria-pressed="'+(i===id)+'" class="'+(i===id?'picked':'')+'"><img alt="" src="car'+i+'-2.webp">'+a.name+'</button>').join('')
 Array.from($('choices').children).forEach((b,i)=>b.onclick=()=>{id=i;update()})
 txt('summary',(L/1000).toFixed(2).replace('.',',')+' KM  ·  '+laps+(laps===1?' VUELTA':' VUELTAS')+(eventId===2?'  ·  SOLO':'  ·  6 PILOTOS'))
 const icon=path=>'<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
 $('track').innerHTML=icon('M4 21V4c6-5 10 5 16 0v11c-6 5-10-5-16 0')+tracks[track].name
 $('event').innerHTML=icon('M14 2L4 14h7l-1 8 10-12h-7z')+modes[eventId]
 $('use').hidden=eventId!==0
 txt('best',best?fmt(best):'--:--.---')
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="'+(sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>'
 motor.muted=!sound;fx.forEach(a=>a.muted=!sound);resize(quality)
}
update()
$('sound').onclick=()=>{sound=!sound;update()}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function dialog(title,html,actions){
 $('panel').hidden=false;$('box').innerHTML='<small><em>VELOCE / '+tracks[track].name.toUpperCase()+'</em></small><h2>'+title+'</h2>'+html
 for(let [i,[name,fn]] of actions.entries()){let b=document.createElement('button');b.textContent=name;b.onclick=fn;if(!i)b.className='primary';$('box').append(b)}
}
function close(){$('panel').hidden=true}
$('track').onclick=()=>{
 dialog('CIRCUITO','<div id="trackList">'+tracks.map((t,i)=>'<button class="'+(i===track?'selected':'')+'" style="background-image:linear-gradient(90deg,#070917e6,transparent),url('+t.bg+')">'+t.name+'<small>'+t.tag+'</small></button>').join('')+'</div>',[['VOLVER',close]])
 Array.from($('trackList').children).forEach((b,i)=>b.onclick=()=>{track=i;update();close()})
}
$('event').onclick=()=>{
 dialog('MODO DE JUEGO','<div id="events">'+modes.map((m,i)=>'<button class="'+(i===eventId?'selected':'')+'">'+m.toUpperCase()+'</button><p>'+['Salta por rampas y recoge poderes. Pulsa E para activar turbo, escudo o un pulso que frena a los rivales a menos de 125 m.','Compite contra cinco pilotos. Aprovecha el nitro y los derrapes sin objetos en pista.','Corre a solas y supera tu mejor vuelta en este circuito.'][i]+'</p>').join('')+'</div>',[['VOLVER',close]])
 document.querySelectorAll('#events button').forEach((b,i)=>b.onclick=()=>{eventId=i;update();close()})
}
$('help').onclick=()=>dialog('CONTROLES','<p>W / ↑ &nbsp; Acelerar<br>S / ↓ &nbsp; Frenar<br>A y D / ← → &nbsp; Girar<br>Espacio o Shift &nbsp; Nitro<br>F &nbsp; Freno de mano para derrapar<br>E &nbsp; Usar objeto en Caos<br>C &nbsp; Cámara<br>P o Esc &nbsp; Pausa</p><p>En móvil, usa ▲ para acelerar, ▼ para frenar, DERR. para derrapar y OBJ. para activar poderes. Puedes activar la aceleración automática en Ajustes.</p><p>Derrapa para recargar nitro. Suelta el freno de mano al salir de la curva.</p>',[['ENTENDIDO',close]])
$('settings').onclick=()=>{
 let html=[['Vueltas',['1','3','5'],(laps-1)/2],['Rivales',['Fácil','Normal','Experto'],diff+1],['Gráficos',['Rendimiento','Ultra'],quality],['Cámara',['Cercana','Lejana','Frontal'],view],['Aceleración',['Manual','Automática'],+auto]].map(([label,options,index])=>'<label class="row">'+label+'<select>'+options.map((x,i)=>'<option '+(i===index?'selected':'')+'>'+x+'</option>').join('')+'</select></label>').join('')
 dialog('AJUSTES',html,[['GUARDAR',()=>{let [l,d,q,c,a]=Array.from(document.querySelectorAll('select'),s=>s.selectedIndex);laps=1+l*2;diff=d-1;quality=q;view=c;auto=!!a;update();close()}],['Cancelar',close]])
}
function home(){mode='home';close();$('hud').hidden=true;$('home').hidden=false;hush();update()}
function play(){motor.play().catch(()=>{});mode='race';close();prev=performance.now();raf=requestAnimationFrame(loop)}
async function start(){
 if(mode==='loading')return
 mode='loading';close();txt('go','CARGANDO…');keys={};motor.volume=.12;motor.play().catch(()=>{})
 try{await ready}catch{hush();dialog('ERROR DE CARGA','<p>Recarga para recuperar las imágenes del circuito.</p>',[['RECARGAR',()=>location.reload()]]);return}
 txt('go','▶  INICIAR CARRERA');r=new Race(laps,diff,id,track,eventId);$('home').hidden=true;$('hud').hidden=false;resize(quality);play()
}
$('go').onclick=start
function pause(){
 if(mode==='pause')return play()
 if(mode!=='race')return
 cancelAnimationFrame(raf);hush();keys={};mode='pause'
 dialog('PAUSA','<p>WASD o flechas para conducir. Espacio para nitro, F para derrapar y E para usar el objeto.</p>',[['CONTINUAR',play],['Sonido · '+(sound?'Activado':'Desactivado'),()=>{sound=!sound;motor.muted=!sound;fx.forEach(a=>a.muted=!sound);mode='race';pause()}],['Reiniciar carrera',start],['Menú principal',home]])
}
$('pause').onclick=pause
$('cam').onclick=()=>view=(view+1)%3
function finish(){
 mode='finish';hush()
 let t=Math.min(...r.times),record=!best||t<best
 if(record){best=t;try{localStorage[key()]=t}catch{}}
 dialog(eventId===2?'CONTRARRELOJ':r.rank===1?'¡VICTORIA!':'META · '+r.rank+'º DE 6','<p>Tiempo total &nbsp; '+fmt(r.time)+'<br>'+r.times.map((x,i)=>'Vuelta '+(i+1)+' &nbsp; '+fmt(x)+(x===t?' &nbsp; ★':'')).join('<br>')+'</p>'+(record?'<em>NUEVO RÉCORD DE VUELTA</em>':''),[['VOLVER A CORRER',start],['Menú principal',home]])
}
function loop(now){
 if(mode!=='race')return
 let hit=r.hit,boost=r.boost;let dt=Math.max(0,Math.min(.32,(now-prev)/1000));prev=now
 while(dt>0){let s=Math.min(dt,1/120);r.step(s,auto?{...keys,gas:true}:keys);dt-=s}
 let v=r.me.v,gear=Math.min(6,1+Math.floor(v/14))
 motor.playbackRate=.55+gear*.09+(v-(gear-1)*14)*.043;motor.volume=.12+v*.003
 if(!hit&&r.hit)effect(0)
 if(!boost&&r.boost)effect(2)
 if(r.skid&&sound&&fx[1].paused)fx[1].play().catch(()=>{})
 if(!r.skid)fx[1].pause()
 motor.playbackRate*=[1,.77,1.16,.67][id]
 txt('notice',r.notice?r.text:r.drift?'DERRAPE':'')
 txt('power',r.shield?'ESCUDO '+Math.ceil(r.shield)+' s':r.power>=0?powers[r.power].toUpperCase()+' · '+(matchMedia('(pointer:coarse)').matches?'OBJ.':'E'):'')
 r.brake=keys.stop;draw(r,view)
 txt('pos',r.rank+' / '+r.cars.length);txt('lap',Math.min(laps,r.times.length+1)+' / '+laps);txt('clock',fmt(Math.max(0,r.time)))
 txt('counter',r.time<0?Math.ceil(-r.time):r.time<.8?'¡YA!':'')
 txt('v',Math.round(v*3.6));txt('gear','M'+gear);$('bar').value=r.nitro
 if(r.done)finish();else raf=requestAnimationFrame(loop)
}
$('use').onpointerdown=()=>r.use()
const codes={KeyF:'drift',ArrowUp:'gas',KeyW:'gas',ArrowDown:'stop',KeyS:'stop',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'boost',ShiftLeft:'boost',ShiftRight:'boost'}
onkeydown=e=>{
 if(mode==='home'){if(e.code==='Escape')close();if($('panel').hidden&&['ArrowRight','ArrowLeft'].includes(e.code)){id=(id+(e.code==='ArrowRight'?1:3))%4;update()}return}
 if(codes[e.code]){e.preventDefault();keys[codes[e.code]]=true}
 if(e.repeat)return
 if(['Escape','KeyP'].includes(e.code))pause()
 if(e.code==='KeyE'&&mode==='race')r.use()
 if(e.code==='KeyC')$('cam').click()
}
onkeyup=e=>{keys[codes[e.code]]=false}
for(let id of new Set(Object.values(codes))){
 let el=$(id)
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);el.classList.add('on');keys[id]=true}
 el.onlostpointercapture=()=>{keys[id]=false;el.classList.remove('on')}
}
onblur=()=>{if(mode==='race')pause()}
onresize=()=>{resize(quality);if(mode==='pause'||mode==='finish')draw(r,view)}
