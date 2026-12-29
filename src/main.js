import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101c2a);
scene.fog = new THREE.FogExp2(0x101c2a, .007);
const camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, .1, 900);
const renderer = new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
$('game').appendChild(renderer.domElement);

const mat=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={road:mat(0x252e39,.95),snow:mat(0xcbd7df,1),side:mat(0x626c77),glass:new THREE.MeshPhysicalMaterial({color:0x172b3b,roughness:.2,metalness:.25}),rubber:mat(0x101318),rim:mat(0x9eabb5,.25,.85),lamp:new THREE.MeshBasicMaterial({color:0xffd08a})};
const box=(p,w,h,d,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};
const cars={e36:{name:'BMW E36 M3',mass:1380,power:205,grip:1,steer:.48,width:1.7,length:4.43,color:0x263f55},z:{name:'NISSAN 350Z',mass:1540,power:225,grip:1.06,steer:.44,width:1.81,length:4.31,color:0x7b3038}};
let world,body,root,wheels=[],active='e36',weather='snow',time='night',quality='medium',mode='winter';
let playing=false,paused=false,camMode=0,elapsed=0,snow=null,rain=null;
const keys={},clock=new THREE.Clock();
function makeCar(kind){
 const s=cars[kind],g=new THREE.Group(),paint=mat(s.color,.27,.7),dark=mat(0x101820,.35,.3);
 box(g,s.width,.48,s.length*.94,paint,0,.62,0);
 box(g,s.width*.94,.22,s.length*.31,paint,0,.92,-s.length*.3);
 box(g,s.width*.9,.2,s.length*.2,paint,0,.9,s.length*.34);
 box(g,s.width*.75,.62,s.length*.39,paint,0,1.18,.02);
 const wind=box(g,s.width*.7,.46,.035,M.glass,0,1.22,-.19);wind.rotation.x=-.22;
 const rear=box(g,s.width*.68,.42,.035,M.glass,0,1.22,.22);rear.rotation.x=.3;
 box(g,s.width*.98,.16,.13,dark,0,.52,-s.length*.47);
 box(g,s.width*.98,.16,.13,dark,0,.52,s.length*.47);
 box(g,.5,.2,.04,dark,0,.72,-s.length*.49);
 for(const x of [-.65,.65]){
  box(g,.28,.11,.04,new THREE.MeshBasicMaterial({color:0xeaf4ff}),x,.83,-s.length*.48);
  box(g,.26,.1,.04,new THREE.MeshBasicMaterial({color:0xff334d}),x,.84,s.length*.48);
 }
 wheels=[];
 for(const x of [-s.width*.51,s.width*.51])for(const z of [-1.18,1.18]){
  const pivot=new THREE.Group();pivot.position.set(x,.4,z);g.add(pivot);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.22,24),M.rubber);tire.rotation.z=Math.PI/2;pivot.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,.23,12),M.rim);rim.rotation.z=Math.PI/2;pivot.add(rim);
  wheels.push({pivot,tire,rim,front:z<0});
 }
 g.userData.lights=[];
 for(const x of [-.62,.62]){const l=new THREE.PointLight(0xd9efff,0,14,2);l.position.set(x,.8,-s.length*.49);g.add(l);g.userData.lights.push(l)}
 scene.add(g);return g;
}
function city(){
 box(scene,500,.3,500,M.side,0,-.25,0);
 for(let n=-4;n<=4;n++){
  box(scene,20,.08,500,M.road,n*48,-.07,0);
  box(scene,500,.08,20,M.road,0,-.07,n*48);
 }
 const palette=[0x263747,0x35414c,0x202d3b,0x49494b,0x29343e].map(c=>mat(c,.84,.1));
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
  if(Math.abs(x)<1&&Math.abs(z)<1)continue;
  const bx=x*48+(x%2?5:-5),bz=z*48+(z%2?5:-5),w=15+Math.abs((x*7+z*3)%8),d=15+Math.abs((z*5+x*2)%8),h=12+Math.abs((x*17+z*13)%54);
  box(scene,w,h,d,palette[Math.abs(x*3+z*7)%5],bx,h/2,bz);
  for(let y=2;y<h-1;y+=2.5)for(let xx=-w/2+1;xx<w/2-1;xx+=2.2){
   const lit=(Math.round(xx*10)+y+x+z)%4!==0;
   box(scene,.9,1.1,.025,new THREE.MeshBasicMaterial({color:lit?0xffc982:0x172532}),bx+xx,y,bz-d/2-.02);
  }
  if((x+z)%2===0)box(scene,1.5,Math.min(7,h*.2),.08,new THREE.MeshBasicMaterial({color:[0x37bde8,0xe65a79,0xffb74d][Math.abs(x+z)%3]}),bx+w*.35,h*.58,bz-d/2-.2);
 }
 box(scene,18,.7,220,mat(0x56616c),-95,8,-35);
 for(let z=-135;z<80;z+=18)box(scene,1,8,1.2,mat(0x454e58),-95,4,z);
 for(let x=-190;x<=190;x+=48)for(let z=-190;z<=190;z+=48){
  box(scene,.12,6,.12,mat(0x3b4650),x+13,3,z+13);
  box(scene,1.5,.12,.28,M.lamp,x+13.5,5.9,z+13);
 }
 for(let i=-5;i<=5;i++)box(scene,1.1,.02,13,mat(0xe3e9ec),i*1.6,.02,0);
}
function setTime(t){
 time=t;
 const cfg={morning:[0x9eabb5,1.6,2.1,0xffe1bc],afternoon:[0x8da5b5,1.8,2.5,0xfff0d7],sunset:[0x5b4652,.9,1.8,0xffa16e],night:[0x101c2a,.35,.45,0x9ab9dc]}[t];
 scene.background.setHex(cfg[0]);scene.fog.color.setHex(cfg[0]);
 scene.children.filter(o=>o.isHemisphereLight||o.isDirectionalLight).forEach(o=>scene.remove(o));
 scene.add(new THREE.HemisphereLight(0xc6d9eb,0x34404b,cfg[1]));
 const sun=new THREE.DirectionalLight(cfg[3],cfg[2]);sun.position.set(-70,110,55);sun.castShadow=quality!=='low';sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 renderer.toneMappingExposure=t==='night'?1.25:1.08;
 root?.userData.lights?.forEach(l=>l.intensity=t==='night'?2.5:0);
}
function setWeather(w){
 weather=w;scene.fog.density=w==='fog'?.014:w==='heavy-snow'?.012:w==='heavy-rain'?.009:.006;
 M.road.color.set(w.includes('rain')?0x151e28:0x252e39);M.road.roughness=w.includes('rain')?.22:.94;
 if(snow)scene.remove(snow);if(rain)scene.remove(rain);snow=rain=null;
 const snowy=w.includes('snow'),wet=w.includes('rain'),count=quality==='low'?350:quality==='high'?1800:900;
 if(snowy||wet){const a=new Float32Array(count*3);for(let i=0;i<count;i++){a[i*3]=(Math.random()-.5)*150;a[i*3+1]=Math.random()*40;a[i*3+2]=(Math.random()-.5)*150}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(a,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:snowy?0xeaf4ff:0x9bb7c9,size:snowy?.13:.07,transparent:true,opacity:.8}));
 scene.add(pts);if(snowy)snow=pts;else rain=pts;
 }
 $('weather-label').textContent=w.replace('-',' ').toUpperCase();
}
function setQuality(q){quality=q;renderer.setPixelRatio(Math.min(devicePixelRatio,q==='low'?1:q==='medium'?1.35:1.7));renderer.shadowMap.enabled=q!=='low';setWeather(weather)}
async function initPhysics(){
 await RAPIER.init();world=new RAPIER.World({x:0,y:-9.81,z:0});
 const floor=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
 world.createCollider(RAPIER.ColliderDesc.cuboid(250,.15,250).setTranslation(0,-.2,0),floor);
 // Solid building footprints keep the player on the streets instead of driving through blocks.
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++){
  if(Math.abs(x)<1&&Math.abs(z)<1)continue;
  const bx=x*48+(x%2?5:-5),bz=z*48+(z%2?5:-5);
  const w=15+Math.abs((x*7+z*3)%8),d=15+Math.abs((z*5+x*2)%8),h=12+Math.abs((x*17+z*13)%54);
  const wall=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(bx,h/2,bz));
  world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2),wall);
 }
}
function spawn(kind){
 if(body){world.removeRigidBody(body);scene.remove(root)}
 active=kind;root=makeCar(kind);const s=cars[kind];
 body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,1.2,0).setLinearDamping(.1).setAngularDamping(1.5).setCanSleep(false));
 world.createCollider(RAPIER.ColliderDesc.cuboid(s.width*.49,.42,s.length*.47).setMass(s.mass),body);
 $('hud-car').textContent=s.name;setTime(time);
}
function reset(){if(!body)return;body.setTranslation({x:0,y:1.2,z:0},true);body.setRotation({x:0,y:0,z:0,w:1},true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);toast('VEHICLE RESET')}
function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1500)}
function cameraUpdate(dt,forward,q){
 const p=root.position;let target,offset;
 if(camMode===1){offset=new THREE.Vector3(0,1.35,-.08).applyQuaternion(q);camera.position.lerp(p.clone().add(offset),.2);camera.quaternion.slerp(q,.2);return}
 if(camMode===2){offset=new THREE.Vector3(0,1.05,-1.65).applyQuaternion(q);camera.position.lerp(p.clone().add(offset),.2);camera.lookAt(p.clone().add(forward.clone().multiplyScalar(18)));return}
 target=p.clone().add(forward.clone().multiplyScalar(-8)).add(new THREE.Vector3(0,3.2,0));camera.position.lerp(target,.09);camera.lookAt(p.clone().add(new THREE.Vector3(0,1,0)));
}
function drive(dt){
 if(!playing||paused||!body)return;
 const s=cars[active],p=body.translation(),r=body.rotation(),q=new THREE.Quaternion(r.x,r.y,r.z,r.w);
 const f=new THREE.Vector3(0,0,-1).applyQuaternion(q),right=new THREE.Vector3(1,0,0).applyQuaternion(q),v=body.linvel(),vel=new THREE.Vector3(v.x,v.y,v.z);
 const speed=vel.dot(f),side=vel.dot(right),th=keys.KeyW?1:0,br=keys.KeyS?1:0,hand=keys.Space?1:0,steer=(keys.KeyA?1:0)-(keys.KeyD?1:0);
 const grip=s.grip*(weather==='snow'?.48:weather==='heavy-snow'?.34:weather==='rain'?.76:weather==='heavy-rain'?.61:weather==='fog'?.9:1);
 const angle=steer*s.steer*THREE.MathUtils.clamp(1-Math.abs(speed)/48,.18,1);
 const yaw=Math.tan(angle)*(speed/2.7)*.82,ang=body.angvel();body.setAngvel({x:ang.x,y:yaw,z:ang.z},true);
 const force=f.clone().multiplyScalar(th*s.power*25*Math.max(.22,1-Math.abs(speed)/70));
 if(br)force.add(f.clone().multiplyScalar(-Math.sign(speed||1)*s.mass*13));
 force.add(right.clone().multiplyScalar(-side*s.mass*(hand?1:3.7)*grip));
 if(hand&&Math.abs(speed)>5)body.applyTorqueImpulse({x:0,y:steer*.04*speed,z:0},true);
 body.applyForce({x:force.x,y:0,z:force.z},true);
 const spin=speed*dt/.36;wheels.forEach(w=>{if(w.front)w.pivot.rotation.y=angle;w.tire.rotation.x+=spin;w.rim.rotation.x+=spin});
 const kmh=Math.abs(speed)*3.6;let gear=1;while(gear<6&&kmh>[34,68,105,150,195][gear-1])gear++;
 const rpm=Math.round(850+Math.min(6500,kmh*38/(gear*.72)));
 $('speed').textContent=String(Math.round(kmh)).padStart(3,'0');$('gear').textContent=speed<-.5?'R':gear;$('rpm').textContent=Math.min(7200,rpm);$('rpm-fill').style.width=Math.min(100,rpm/7200*100)+'%';
 root.position.lerp(new THREE.Vector3(p.x,p.y,p.z),.9);root.quaternion.slerp(q,.9);cameraUpdate(dt,f,q);
}
function startGame(){
 const chosen=document.querySelector('.car-choice.active')?.dataset.car||'e36';
 mode=$('mode').value;weather=$('weather').value;time=$('timeofday').value;quality=$('quality').value;
 spawn(chosen);setWeather(weather);setTime(time);setQuality(quality);playing=true;paused=false;
 $('menu').classList.add('hidden');$('pause').classList.add('hidden');$('hud').classList.remove('hidden');
 $('hud-mode').textContent=mode.replace('-',' ').toUpperCase();reset();if(mode==='winter')setWeather('snow');if(mode==='night')setTime('night');toast(cars[active].name+' · READY');
}
function pause(){if(!playing)return;paused=!paused;$('pause').classList.toggle('hidden',!paused)}
function garage(){playing=false;paused=false;$('pause').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden')}
document.querySelectorAll('.car-choice').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.car-choice').forEach(x=>x.classList.remove('active'));b.classList.add('active')}));
$('start').addEventListener('click',startGame);$('resume').addEventListener('click',pause);$('pause-btn').addEventListener('click',pause);$('back-menu').addEventListener('click',garage);
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'){e.preventDefault();pause()}if(e.code==='KeyC'&&playing&&!paused){camMode=(camMode+1)%3;toast(['CHASE CAMERA','COCKPIT CAMERA','HOOD CAMERA'][camMode])}if(e.code==='KeyR'&&playing&&!paused)reset()});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);elapsed+=dt;
 if(world){world.timestep=1/60;drive(dt);world.step()}
 const p=root?.position||new THREE.Vector3();
 for(const pts of [snow,rain])if(pts){const a=pts.geometry.attributes.position;for(let i=0;i<a.count;i++){a.array[i*3+1]-=dt*(pts===snow?3.5:18);if(a.array[i*3+1]<0){a.array[i*3+1]=35+Math.random()*8;a.array[i*3]=p.x+(Math.random()-.5)*130;a.array[i*3+2]=p.z+(Math.random()-.5)*130}}a.needsUpdate=true;pts.position.set(p.x,0,p.z)}
 if(!playing){camera.position.lerp(new THREE.Vector3(42,25,48),.008);camera.lookAt(0,0,0)}
 renderer.render(scene,camera);
}
async function init(){
 try{await initPhysics();city();setTime('night');setWeather('snow');spawn('e36');camera.position.set(42,25,48);camera.lookAt(0,0,0);$('loading').classList.add('hidden');$('menu').classList.remove('hidden');animate()}
 catch(err){console.error(err);$('loading').classList.add('hidden');$('error').textContent='Unable to initialise game: '+err.message+'. Try a current Chrome/Edge browser with WebGL enabled.';$('error').classList.remove('hidden')}
}
init();
