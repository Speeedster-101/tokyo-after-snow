import * as T from 'three';
import {CARS,GRIP,newState,step,collide} from './physics.js';
import {buildCity} from './world.js';
import {buildCar} from './cars.js';
const $=s=>document.querySelector(s),scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.1,700);
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});ren.setPixelRatio(Math.min(devicePixelRatio,1.5));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;document.body.prepend(ren.domElement);
const city=buildCity(scene),hemi=new T.HemisphereLight(0xcfe0ff,0x333340,1),sun=new T.DirectionalLight(0xffffff,2);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:200});scene.add(hemi,sun,sun.target);
scene.fog=new T.FogExp2(0x88aacc,.004);scene.background=new T.Color();
const TIMES={morning:[0xf2c9b0,0xffd2a8,1.6,.8,.25],afternoon:[0x8fbbe8,0xffffff,2.4,1.1,.05],sunset:[0xd9785a,0xff8a4a,1.5,.6,.6],night:[0x0a1024,0x8fa8ff,.25,.3,1.3]};
const opts={mode:['free','winter','night'],car:['e36','z33'],weather:Object.keys(GRIP),time:Object.keys(TIMES),graphics:['medium','low','high']};
const names={free:'Free roam',winter:'Winter driving',night:'Night driving',e36:CARS.e36.name,z33:CARS.z33.name,heavyRain:'Heavy rain',heavySnow:'Heavy snow'};
const sel={};for(const[k,v]of Object.entries(opts)){const l=document.createElement('label'),s=document.createElement('select');l.append(k[0].toUpperCase()+k.slice(1),s);for(const o of v)s.add(new Option(names[o]||o[0].toUpperCase()+o.slice(1),o));$('#opts').append(l);sel[k]=s;s.onchange=()=>{if(k==='mode'){if(s.value==='winter')sel.weather.value='snow';if(s.value==='night')sel.time.value='night';}apply();};}
let car,state=newState(),paused=true,camMode=0,snowCover=0;
const N=5000,pos=new Float32Array(N*3).map((_,i)=>i%3===1?Math.random()*30:Math.random()*60-30),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));
const pm=new T.PointsMaterial({color:0xffffff,size:.14,transparent:true,opacity:.85}),parts=new T.Points(pg,pm);parts.frustumCulled=false;scene.add(parts);let carId;
function apply(){
 const w=sel.weather.value,t=TIMES[sel.time.value],q=sel.graphics.value;
 if(carId!==sel.car.value){carId=sel.car.value;if(car)scene.remove(car.g);car=buildCar(carId,CARS[carId].color);scene.add(car.g);state=newState();}
 const wet=w.toLowerCase().includes('rain'),snow=w.toLowerCase().includes('snow'),dull=w==='clear'?0:.45;
 scene.background.set(t[0]).lerp(new T.Color(sel.time.value==='night'?0x141a28:0x9aa3ad),dull);scene.fog.color.copy(scene.background);
 scene.fog.density={clear:.002,fog:.028,snow:.008,heavySnow:.018,rain:.007,heavyRain:.013}[w]??.004;
 sun.color.set(t[1]);sun.intensity=t[2]*(1-dull);hemi.intensity=t[3];city.lit.forEach(m=>m.emissiveIntensity=t[4]);
 city.road.roughness=wet?.12:.85;city.road.metalness=wet?.55:0;car.beam.intensity=sel.time.value==='night'||w!=='clear'?60:0;
 parts.visible=wet||snow;pm.size=wet?.06:.14;pm.color.set(wet?0x9fc4ff:0xffffff);
 pg.setDrawRange(0,Math.floor((w.startsWith('heavy')?N:N/3)*{low:.35,medium:.7,high:1}[q]));
 ren.setPixelRatio(q==='low'?.75:q==='medium'?1:Math.min(devicePixelRatio,2));ren.shadowMap.enabled=sun.castShadow=q!=='low';
 const sz=q==='high'?2048:1024;if(sun.shadow.mapSize.x!==sz){sun.shadow.mapSize.set(sz,sz);sun.shadow.map?.dispose();sun.shadow.map=null;}
 scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true);});resize();
}
function resize(){ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}addEventListener('resize',resize);
const keys={};function pause(p){paused=p;$('#menu').hidden=!p;$('#go').textContent=p?'RESUME DRIVE':'START DRIVING';for(const k in keys)keys[k]=false;}
$('#go').onclick=()=>{$('#go').blur();pause(false);};$('#pause').onclick=()=>pause(!paused);
addEventListener('keydown',e=>{if(e.code==='Escape'){pause(!paused);return;}if(paused)return;if(['KeyW','KeyA','KeyS','KeyD','Space','KeyC','KeyR'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==='KeyC')camMode=(camMode+1)%3;if(e.code==='KeyR')state=newState(state.x,state.z,state.yaw);});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
apply();const clock=new T.Clock(),want=new T.Vector3();let acc=0,roll=0,pitch=0,tick=0;
ren.setAnimationLoop(()=>{
 const dt=Math.min(clock.getDelta(),.05),w=sel.weather.value,c=CARS[carId];
 if(!paused){
  const input={throttle:keys.KeyW,brake:keys.KeyS,hand:keys.Space,steer:(keys.KeyD?1:0)-(keys.KeyA?1:0)};
  for(acc+=dt;acc>=1/240;acc-=1/240){step(state,c,input,GRIP[w],1/240);collide(state,city.boxes);}
  const snow=w.toLowerCase().includes('snow');snowCover=Math.max(0,Math.min(1,snowCover+dt*(snow?(w==='heavySnow'?.08:.04):-.05)));
  [city.road,city.walk,city.roof].forEach((m,i)=>m.color.lerp(new T.Color(0xdfe7f2),snowCover*[.45,.85,.9][i]));
  if(parts.visible){const fall=wetRain(w)?28:3;for(let i=0;i<N;i++){let y=pos[i*3+1]-fall*dt;if(y<0)y+=30;pos[i*3+1]=y;}pg.attributes.position.needsUpdate=true;}
  car.wheels.forEach(o=>{o.spin.rotation.x+=state.vx/.34*dt;if(o.front)o.pivot.rotation.y=state.steer;});
  roll+=(state.ay*.006-roll)*Math.min(1,dt*7);pitch+=(-state.ax*.005-pitch)*Math.min(1,dt*7);car.body.rotation.set(pitch,0,roll);
  car.tail.emissiveIntensity=keys.KeyS||keys.Space?3:.6;tick+=dt;city.signal[0].emissiveIntensity=tick%12<6?2:.05;city.signal[1].emissiveIntensity=tick%12<6?.05:2;
 }
 const{x,z,yaw}=state,fx=Math.sin(yaw),fz=Math.cos(yaw);car.g.position.set(x,0,z);car.g.rotation.y=yaw;car.body.visible=camMode!==1;
 const at=(f,l,y)=>want.set(x+fx*f+fz*l,y,z+fz*f-fx*l);
 if(camMode===0){cam.position.lerp(at(-8,0,3.4),1-Math.exp(-dt*7));cam.lookAt(x+fx*3,1,z+fz*3);}
 else{cam.position.copy(camMode===1?at(.35,0,1.22):at(1.4,0,1.4));cam.lookAt(x+fx*20,1,z+fz*20);}
 parts.position.set(x,0,z);sun.position.set(x+30,60,z+20);sun.target.position.set(x,0,z);
 const near=city.lamps.map(p=>[(p[0]-x)**2+(p[2]-z)**2,p]).sort((a,b)=>a[0]-b[0]);city.lights.forEach((l,i)=>{l.position.set(...near[i][1]);l.intensity=sel.time.value==='night'?50:0;});
 $('#speed').textContent=String(Math.round(Math.hypot(state.vx,state.vy)*3.6)).padStart(3,'0');$('#gear').textContent=state.gear;$('#rpm i').style.width=state.rpm/80+'%';$('#info').textContent=`${Math.round(state.rpm)} RPM · ${names[w]||w} · ${sel.time.value} · GRIP ${Math.round(GRIP[w]*100)}%`;
 $('#hud').hidden=paused;ren.render(scene,cam);
});
function wetRain(w){return w.toLowerCase().includes('rain');}
