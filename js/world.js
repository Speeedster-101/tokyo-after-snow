import * as T from 'three';
export const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.8,...o});
export function box(p,w,h,d,m,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const rnd=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})();
export function buildCity(scene){
 const boxes=[],road=mat(0x25272d),walk=mat(0x77767a),roof=mat(0x44464e),white=mat(0xdddddd),pole=mat(0x30333a,{metalness:.7}),conc=mat(0x8a8d91),lit=[],lamps=[],lights=[];
 const glow=c=>{const m=mat(0x222222,{emissive:c});lit.push(m);return m;};
 const fronts=['#c9c2b4','#8f6f60','#5d6b7a','#a9a9ad'].map(base=>{const paint=(x,night)=>{x.fillStyle=night?'#000':base;x.fillRect(0,0,128,256);for(let r=0;r<12;r++)for(let c=0;c<6;c++){const on=rnd()<.4;x.fillStyle=night?(on?'#ffd99a':'#000'):'#27384d';x.fillRect(5+c*21,6+r*21,14,13);}};const m=mat(0xffffff,{map:tex(128,256,x=>paint(x,0)),emissive:0xffffff,emissiveMap:tex(128,256,x=>paint(x,1))});lit.push(m);return m;});
 const signs=['ラーメン','カラオケ','喫茶店','渋谷電気','薬局','寿司','コンビニ','ホテル'].map((s,i)=>{const col=['#ff3d7f','#39e6ff','#ffd23f','#8cff66'][i%4];const t=tex(256,64,x=>{x.fillStyle='#10101c';x.fillRect(0,0,256,64);x.fillStyle=col;x.font='bold 40px sans-serif';x.textAlign='center';x.fillText(s,128,46);});return new T.MeshBasicMaterial({map:t});});
 const shop=glow(0xffc680);
 for(let bx=-200;bx<=200;bx+=80)for(let bz=-200;bz<=200;bz+=80){box(scene,64,.12,64,walk,bx,.06,bz);for(const dx of[-14,14])for(const dz of[-14,14]){const w=23,h=14+rnd()*34,x=bx+dx,z=bz+dz,f=fronts[rnd()*4|0];box(scene,w,h,w,[f,f,roof,roof,f,f],x,h/2,z);box(scene,w+.3,3,w+.3,shop,x,1.6,z);box(scene,w+1.6,.3,w+1.6,roof,x,3.4,z);box(scene,5,2,4,conc,x+4,h+1,z-3);const sx=Math.sign(dx),sz=Math.sign(dz);box(scene,.3,2.6,11,signs[rnd()*8|0],x+sx*(w/2+.4),5,z);box(scene,11,2.6,.3,signs[rnd()*8|0],x,5+rnd()*7,z+sz*(w/2+.4));boxes.push([x-w/2-.3,x+w/2+.3,z-w/2-.3,z+w/2+.3]);}}
 for(let x=-240;x<=240;x+=80)for(let z=-240;z<=240;z+=8)if(Math.abs(((z+240)%80)-40)<29){box(scene,.2,.02,3.5,white,x,.01,z);box(scene,3.5,.02,.2,white,z,.01,x);}
 const signal=[0xff2a2a,0x2aff7a].map(c=>mat(0x111111,{emissive:c}));
 for(let x=-160;x<=160;x+=80)for(let z=-160;z<=160;z+=80){for(let k=-6;k<=6;k+=2)for(const e of[-11,11]){box(scene,1,.03,3.5,white,x+k,.015,z+e);box(scene,3.5,.03,1,white,x+e,.015,z+k);}[[9,9,0],[-9,-9,0]].forEach(([dx,dz])=>{box(scene,.25,6,.25,pole,x+dx,3,z+dz);box(scene,.5,.5,.5,signal[0],x+dx,6.2,z+dz);box(scene,.5,.5,.5,signal[1],x+dx,5.6,z+dz);boxes.push([x+dx-.15,x+dx+.15,z+dz-.15,z+dz+.15]);});}
 for(let k=-6;k<=6;k+=1.7)for(const s of[1,-1])box(scene,3,.03,.7,white,k,.02,k*s).rotation.y=s*Math.PI/4;
 const lamp=glow(0xffe2b0);for(let x=-240;x<=240;x+=80)for(let z=-220;z<=220;z+=40){box(scene,.2,7,.2,pole,x+8.8,3.5,z);box(scene,1.6,.25,.5,lamp,x+8.1,7,z);lamps.push([x+8,6.7,z]);boxes.push([x+8.65,x+8.95,z-.15,z+.15]);}
 box(scene,44,1,9,conc,0,7,-40);for(const z of[-44.4,-35.6])box(scene,44,1.1,.25,pole,0,8,z);for(const x of[-10,10]){box(scene,1.4,7,3,conc,x,3.5,-40);boxes.push([x-.7,x+.7,-41.5,-38.5]);}
 for(const x of[71.5,88.5]){box(scene,1,6,56,conc,x,3,-120);boxes.push([x-.5,x+.5,-148,-92]);}box(scene,18,1,56,conc,80,6.5,-120);for(let z=-142;z<-95;z+=9)box(scene,4,.15,1,glow(0xffaa44),80,5.9,z);
 for(const s of[-1,1]){box(scene,2,3,520,conc,s*257,1.5,0);box(scene,520,3,2,conc,0,1.5,s*257);boxes.push([s*257-1,s*257+1,-260,260],[-260,260,s*257-1,s*257+1]);}
 for(let i=0;i<6;i++){const l=new T.PointLight(0xffd9a0,0,28,1.5);scene.add(l);lights.push(l);}return{boxes,lit,lamps,lights,road,walk,roof,signal};
}