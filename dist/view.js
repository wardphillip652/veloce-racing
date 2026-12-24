import * as T from './three.module.min.js'
import {L,tracks,point,bend,wrap,clamp} from './physics.js'
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d',{alpha:false}),mini=document.getElementById('map').getContext('2d')
const camera=new T.PerspectiveCamera(60,1,.1,800),matrix=new T.Matrix4()
const img=url=>{let i=new Image();i.src=url;return i},skies=tracks.map(t=>img(t.bg)),stands=img('stands.webp'),cliff=img('cliff.webp')
const rnd=i=>Math.abs(Math.sin(i*245.88)*12345.54)%1
function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
let cars=[],rock=[],grain=surface(500,500),g=grain.getContext('2d')
for(let i=0;i<65000;i++){
 g.fillStyle=i%2?'#ffffff12':'#00000030';g.fillRect(Math.random()*500,Math.random()*500,1+Math.random()*3,1)
}
let noise=ctx.createPattern(grain,'repeat')
cars=Array.from({length:4},(_,i)=>[0,1,2].map(j=>img('car'+i+'-'+j+'.webp')))
export const ready=Promise.all([...cars.flat(),...skies,stands,cliff].map(a=>a.decode())).then(()=>{
 for(let i=0;i<2;i++){let s=surface(1024,512),c=s.getContext('2d');if(i){c.translate(1024,0);c.scale(-1,1)}c.drawImage(cliff,0,0,1024,512);rock.push(s)}
})
let W,H
export function resize(quality){
 let ratio=Math.min(devicePixelRatio,quality?2:1,(quality?2304:1152)/innerWidth)
 W=canvas.width=Math.round(innerWidth*ratio);H=canvas.height=Math.round(innerHeight*ratio)
}
function poly(fill,...points){ctx.fillStyle=fill;ctx.beginPath();for(let [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fill()}
function gradient(x,y,X,Y,...colors){let a=ctx.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
function project(d,x=0,y=0){
 let q=point(d,x,y).applyMatrix4(matrix)
 return [(1+q.x)*W*.5,(1-q.y)*H*.5,q.z]
}
function row(d){
 let a=project(d),b=project(d,1),u=project(d,0,1),s=a[1]-u[1]
 return {d,s,z:a[2],at:(x,h=0)=>[a[0]+(b[0]-a[0])*x,a[1]+(b[1]-a[1])*x-h*s]}
}
function drawCar(c,d,r){
 let player=!c.i
 if(player&&r.view===2)return
 let [x,y,z]=project(d,c.x),unit=y-project(d,c.x,1)[1],w=unit*[2.53,2.48,2.29,2.56][c.id]
 if(z>1||w<1||w>W*1.3)return
 let yaw=player?c.yaw:clamp((c.x-r.me.x)*-.035+c.vx*.03,-.3,.3)
 let frame=Math.abs(yaw)>.345?2:Math.abs(yaw)>.07?1:0,body=cars[c.id][frame]
 let height=[.55,.64,.76,.82][c.id],width=height*body.width/body.height
 ctx.save();ctx.translate(x,y);ctx.scale(w,w)
 let shadow=ctx.createRadialGradient(0,0,0,0,0,.74)
 shadow.addColorStop(0,'#000e');shadow.addColorStop(.55,'#000b');shadow.addColorStop(1,'#0000')
 ctx.save();ctx.scale(1,.23);ctx.fillStyle=shadow;ctx.fillRect(-.8,-.9,1.6,1.7);ctx.restore()
 if(player&&r.skid){
 for(let i=0;i<22;i++){
 let f=(r.time*2.7+i*.31)%1,side=i%2?1:-1
 ctx.fillStyle='rgba(215,223,232,'+(.19*(1-f))+')';ctx.beginPath();ctx.arc(side*(.4+f*.23)-c.vx*.033*f,.02+f*(rnd(i)-.34)*.54,.04+f*.14,0,7);ctx.fill()
 }}
 ctx.translate(0,-c.height*unit/w)
 ctx.rotate(c.roll)
 ctx.translate(0,-.013*Math.abs(c.roll*8))
 ctx.save()
 if(yaw<0)ctx.scale(-1,1)
 ctx.drawImage(body,-width/2,-height-c.pitch-c.travel*.35,width,height+c.pitch+c.travel*.35)
 ctx.restore()
 let mid=-Math.sign(yaw)*[0,.05,.27][frame]
 for(let side of [-1,1]){
 if(player&&(r.boost||r.brake)){
 ctx.save();ctx.translate(mid+side*(r.boost?[.21,.29,.04,.26][c.id]:.34),r.boost?-.115:-height*.42);ctx.scale(1,r.boost?2.8:.5)
 let l=ctx.createRadialGradient(0,0,0,0,0,.18)
 l.addColorStop(0,'white');l.addColorStop(.23,r.boost?'#5aeaff':'#ff2200');l.addColorStop(1,r.boost?'#006aff00':'#ff150000');ctx.fillStyle=l;ctx.fillRect(-.18,-.18,.36,.36);ctx.restore()
 }}
 if(player&&r.hit)for(let n=0;n<21;n++){
 let v=rnd(n),k=(1-r.hit*4)*v
 ctx.strokeStyle=n%2?'#fff6bc':'#ff922f';ctx.lineWidth=.006;ctx.beginPath();ctx.moveTo((n%2?1:-1)*(.44+k*.45),k*.46-.17);ctx.lineTo((n%2?1:-1)*(.47+k*.5),k*.54-.14);ctx.stroke()
 }
 if(player&&(r.shield||r.pulse)){
 let radius=r.pulse?.8+(.75-r.pulse)*5:.74
 ctx.beginPath();ctx.ellipse(0,-height*.38,radius,r.pulse?radius*.38:.62,0,0,Math.PI*2);ctx.lineWidth=.013;ctx.strokeStyle='#83f3ff';ctx.stroke();ctx.fillStyle='#74daff29';ctx.fill()
 }
 ctx.restore()
}
function special(r,a,b,d,step){
 const inRow=v=>wrap(v-d)<step
 for(let j of r.ramps)if(inRow(j.d)){
 let x=j.x
 poly('#161f29',a.at(x-2.5),a.at(x+2.5),b.at(x+2.5,.95),b.at(x-2.5,.95))
 for(let n=-2;n<=2;n++)poly('#ff752a',a.at(x+n-.38),a.at(x+n+.38),b.at(x+n,.84))
 }
 for(let item of r.items)if(inRow(item.d)&&item.lap!==Math.floor(r.me.d/L)){
 let [x,y]=a.at(item.x,1.35+.23*Math.sin(r.time*4)),s=a.s
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 ctx.fillStyle=['#ff6330','#00bedc','#9d43fa'][item.kind];ctx.strokeStyle='#fff';ctx.lineWidth=.065;ctx.beginPath();ctx.moveTo(0,-1.18);ctx.lineTo(1.18,0);ctx.lineTo(0,1.18);ctx.lineTo(-1.18,0);ctx.closePath();ctx.fill();ctx.stroke()
 ctx.textAlign='center';ctx.fillStyle='white';ctx.font='1.34px race';ctx.fillText(['T','E','P'][item.kind],0,.46)
 ctx.restore()
 }
}
function map(r){
 let m=mini;m.clearRect(0,0,400,300)
 m.beginPath()
 for(let i=0;i<=L;i+=10){let p=point(i);m.lineTo([338,274,344][r.track]+p.x*.48,204+p.z*.43)}
 m.closePath();m.lineWidth=16;m.strokeStyle='#080912aa';m.stroke();m.lineWidth=7;m.strokeStyle='white';m.stroke()
 for(let c of [...r.cars].reverse()){let p=point(c.d);m.fillStyle=c.i?'#ffffff':'#ff4720';m.lineWidth=3;m.strokeStyle='#111';m.beginPath();m.arc([338,274,344][r.track]+p.x*.48,204+p.z*.43,c.i?8:13,0,7);m.fill();m.stroke()}
}
export function draw(r,view){
 r.view=view;let sea=skies[r.track]
 let p=r.me,D=p.d,dist=[7.4,10.8,0][view],height=[3.25,4.7,1.35][view],aspect=W/H
 let f=Math.min(H*(1.06-p.v*.0018-(r.boost?.085:0)),W*1.24)
 camera.aspect=aspect;camera.fov=2*Math.atan(.5*H/f)*180/Math.PI;camera.updateProjectionMatrix()
 camera.position.copy(point(D-dist,p.x-p.vx*.048,height+p.height*.39+p.pitch*1.7+p.travel*.48))
 camera.lookAt(point(D+14,p.x+p.vx*.08,height+p.height*.36-(dist+14)*.139*H/f))
 camera.rotateZ(-r.steer*.022+(r.hit?Math.sin(r.time*177)*.015:0))
 camera.updateMatrixWorld();matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 let skyW=Math.max(2.1*W,2.25*H),skyH=skyW/3
 let yaw=Math.atan2(matrix.elements[8],matrix.elements[0])
 let offset=clamp(.66+.15*Math.sin(yaw),.5*W/skyW,1-.5*W/skyW)
 ctx.fillStyle='#476a88';ctx.fillRect(0,0,W,H)
 let sx=W*.5-offset*skyW,sy=H*.37-skyH*.68
 if(r.track){
 ctx.drawImage(sea,sx,-H*.37,skyW,H*1.09)
 ctx.fillStyle=gradient(0,H*.365,0,H,r.track===1?'#262039':'#d8e4ef',r.track===1?'#090a18':'#8a9eae')
 ctx.fillRect(0,H*.365,W,H*.64)
 }else{
 ctx.drawImage(sea,sx,sy,skyW,skyH)
 if(sy+skyH<H){
 ctx.save();ctx.translate(0,sy+skyH-1);ctx.scale(1,-1)
 ctx.drawImage(sea,0,.8*sea.height,sea.width,.2*sea.height,sx,-H*.48,skyW,H*.48);ctx.restore()
 }
 }
 let road=gradient(0,0,W,H*.35,'#252530','#4e464d','#706167','#423b44','#302e39')
 let reflection=gradient(W*.25,0,W*.8,0,'#fd975200','#ffbf7a1c','#ffd69242','#ffad6618','#ff9d5600')
 if(r.track===1){road=gradient(0,0,W,0,'#171726','#47415e','#272639');reflection=gradient(0,0,W,0,'#ff207744','#7342ff11','#22ccff33')}
 if(r.track===2){road=gradient(0,0,W,0,'#8996ad','#545863','#8592a4');reflection='#bad9ff17'}
 let near=D-dist,step=L/500,base=Math.floor(near/step),far=row((base+82)*step)
 let drivers=r.cars.map(c=>[c,D+wrap(c.d-D+12)-12]).sort((a,b)=>b[1]-a[1])
 for(let i=base+81;i>=base;i--){
 let d=Math.max(near+.34,i*step),a=row(d),b=far;far=a
 if(a.s>H*5||b.z>1||b.s<=0||a.z>1||a.s<=0)continue
 const strip=(l,h,color,y=0,Y=y)=>poly(color,a.at(l,y),a.at(h,Y),b.at(h,Y),b.at(l,y))
 ctx.globalAlpha=clamp(1-(d-D-130)/150,.01,1)
 if(r.track){
 let floor=r.track===1?'#292634':'#c8d9e7'
 strip(-23,-8.35,floor);strip(8.35,23,floor)
 }else strip(-10,-8.39,'#574637')
 strip(-8.45,8.45,road);strip(-8,8,reflection)
 if(d-D<65)strip(-8,8,noise)
 for(let t of [-5,0,5])for(let side of [-1,1])strip(t+side*.8,t+side*1.21,'#1809180c')
 if(i%5===0)strip(-8,8,'#18071809')
 for(let side of [-1,1]){
 strip(side*7.6,side*8.3,i%2?['#d63722','#c336ed','#2a99d0'][r.track]:'#efe6d6')
 strip(side*7.25,side*7.41,'#fff6e1')
 if(i%3===0)strip(side*2.57,side*2.71,'#fff3d0dc')
 strip(side*8.4,side*8.4,'#3b3940',0,.67)
 strip(side*8.4,side*8.4,'#bba39a',.63,.78)
 strip(side*8.4,side*8.4,'#514955',.78,.92)
 strip(side*8.4,side*8.4,'#fbd1a3',.92,.97)
 if(i%2===0){
 let [x,y]=a.at(side*8.5,1.1);ctx.fillStyle='#302e35';ctx.fillRect(x,y,a.s*.17,a.s*1.1);ctx.fillStyle='#ff5724';ctx.fillRect(x,y,a.s*.18,a.s*.24)
 }
 }
 if(i%500===0&&i*step>near+.34){
 for(let k=-16;k<16;k++)for(let j=0;j<3;j++)if((k+j)%2===0)poly('#fff',...[ [k,j],[k+1,j],[k+1,j+1],[k,j+1] ].map(([x,y])=>project(d+y*.5,x*.5,.02)))
 }
 if(i%3===0&&a.s<W*.3&&d>near+1){
 if(r.track===1){
 for(let side of [-1,1]){
 let [x,y]=a.at(12*side)
 ctx.drawImage(stands,x-(side<0?43:2)*a.s,y-8*a.s,45*a.s,9.85*a.s)
 }
 }else if(r.track===2){
 for(let side of [-1,1]){
 let [x,y]=a.at(side*(11+rnd(i)*6)),sz=a.s*(5+rnd(i)*10)
 for(let k=0;k<4;k++){
 let h=y-sz*(1-k*.17),w=sz*(.12+.024*k)
 poly('#263e48',[x,h],[x-w,h+sz*.46],[x+w,h+sz*.46])
 poly('#dae7ef',[x,h],[x-w*.76,h+sz*.34],[x+w*.74,h+sz*.33])
 }
 }
 }else{
 let [x,y]=a.at(-16,0),sz=a.s*(9+rnd(i)*9)
 ctx.drawImage(rock[Math.abs(i)%2],x-sz*1.6,y-sz*.88,sz*1.6+a.s*6,sz)
 }
 }
 if(!r.mode)special(r,a,b,i*step,step)
 let curve=bend(d+6)
 if(i%3===0&&Math.abs(curve)>.009){
 let sign=Math.sign(curve),[x,y]=a.at(-sign*8.6,1.55),s=a.s
 ctx.save();ctx.translate(x,y);ctx.scale(sign*s,s)
 ctx.fillStyle='#191b20';ctx.fillRect(-.68,-.65,1.36,1.3)
 poly('#ffbe4d',[-.44,-.55],[.03,-.55],[.54,0],[.03,.55],[-.44,.55],[.04,0]);ctx.restore()
 }else if(i%7===0){
 let [x,y]=a.at(8.7),s=a.s
 ctx.fillStyle='#302c33';ctx.fillRect(x,y-6*s,.1*s,6*s)
 ctx.fillStyle=i%14?'#f6471e':'#1b202b';ctx.fillRect(x-s*1.05,y-6*s,s*1.05,s*3.6)
 ctx.save();ctx.translate(x-.4*s,y-5.81*s);ctx.rotate(1.57);ctx.fillStyle='white';ctx.font=(.63*s)+'px race';ctx.fillText('VELOCE',0,0);ctx.restore()
 }
 if(i%500===0&&i*step>D+3){
 let [x,y]=a.at(0),s=a.s;ctx.fillStyle='#161922'
 for(let side of [-1,1])ctx.fillRect(x+side*8*s-.23*s,y-7*s,.46*s,7*s)
 ctx.fillRect(x-8.3*s,y-7.4*s,16.6*s,1.85*s);ctx.fillStyle='#ff4c22';ctx.fillRect(x-8.3*s,y-5.65*s,16.6*s,.12*s)
 ctx.textAlign='center';ctx.font=1.58*s+'px race';ctx.fillStyle='white';ctx.fillText('VELOCE   /   '+tracks[r.track].name.toUpperCase(),x,y-5.95*s);ctx.textAlign='left'
 }
 for(let [c,z] of drivers)if(z>=i*step&&z<(i+1)*step&&z>near+2&&z>D-1.8)drawCar(c,z,r)
 }
 ctx.globalAlpha=1
 for(let n=1;n<r.trail.length;n++){
 let a=r.trail[n-1],b=r.trail[n]
 if(b.d-a.d>1.7||a.d<near+1)continue
 for(let side of [-.89,.89])poly('#0b0a1166',project(a.d,a.x+side-.12),project(a.d,a.x+side+.12),project(b.d,b.x+side+.12),project(b.d,b.x+side-.12))
 }
 if(r.track===2){
 ctx.fillStyle='#ffffff9c'
 for(let i=1;i<98;i++)ctx.fillRect(W*((rnd(i)+r.time*.014)%1),H*((rnd(i+21)+r.time*(.17+rnd(i)*.29))%1),2,3)
 }
 if(r.boost){
 for(let j=0;j<44;j++){
 let t=j*7.93,s=(r.time*2+rnd(j))%1
 ctx.strokeStyle='#dcfaff70';ctx.lineWidth=1.8;ctx.beginPath()
 for(let k of [s+.68,s+.89])ctx.lineTo(W*(.5+.56*k*Math.cos(t)),H*(.42+.55*k*Math.sin(t)))
 ctx.stroke()
 }}
 if(r.hit){ctx.fillStyle='#ff480025';ctx.fillRect(0,0,W,H)}
 map(r)
}
