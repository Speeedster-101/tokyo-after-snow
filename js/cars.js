import * as T from 'three';
import {mat,box} from './world.js';
const SHAPE={e36:{body:[[-2.2,.35],[-2.22,.95],[-1.45,1],[.8,.98],[2.1,.78],[2.22,.35]],glass:[[-1.45,.98],[-.95,1.39],[.2,1.4],[.95,.97]],roof:[-.4,1.42,1.2]},z33:{body:[[-2.1,.35],[-2.12,.95],[-1.6,1.07],[.6,.95],[1.7,.8],[2.15,.55],[2.15,.35]],glass:[[-1.65,1.04],[-.65,1.32],[0,1.32],[.8,.93]],roof:[-.35,1.34,.75]}};
function extrude(pts,w,m){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:w-.16,bevelSize:.08,bevelThickness:.08,bevelSegments:3});g.translate(0,0,-(w-.16)/2);g.rotateY(-Math.PI/2);const o=new T.Mesh(g,m);o.castShadow=true;return o;}
export function buildCar(id,color){
 const g=new T.Group(),body=new T.Group(),S=SHAPE[id],paint=mat(color,{metalness:.55,roughness:.28}),dark=mat(0x0b0d10,{roughness:.4}),glass=mat(0x17242f,{metalness:.8,roughness:.08}),head=mat(0xffffff,{emissive:0xfff2d0}),tail=mat(0x550000,{emissive:0xff1010}),rim=mat(0xc8ccd2,{metalness:.9,roughness:.25});
 body.add(extrude(S.body,1.76,paint),extrude(S.glass,1.52,glass));box(body,1.45,.07,S.roof[2],paint,0,S.roof[1],S.roof[0]);
 for(const x of[-.62,.62]){if(id==='e36'){for(const o of[-.14,.14])box(body,.22,.16,.08,head,x+o,.66,2.21);box(body,.42,.2,.06,tail,x,.75,-2.28);}else{box(body,.3,.14,.5,head,x,.71,1.82).rotation.x=.3;box(body,.3,.28,.1,tail,x,.8,-2.17);}box(body,.22,.13,.2,paint,x*1.55,1.04,.72);}
 if(id==='e36'){for(const x of[-.15,.15])box(body,.25,.15,.08,dark,x,.66,2.22);box(body,1.5,.05,.2,paint,0,1.03,-2.05);}else box(body,.9,.18,.08,dark,0,.45,2.21);
 for(const x of[-.89,.89])box(body,.02,.62,.03,dark,x,.68,-.3);g.add(body);
 // Smooth painted wheel-arch lips: segmented tube geometry keeps the fender curves round.
 const archMat=mat(color,{metalness:.62,roughness:.3});
 for(const z of[1.35,-1.35])for(const x of[-.91,.91]){
  const pts=[];
  for(let i=0;i<=40;i++){
   const a=Math.PI-(Math.PI*i/40);
   pts.push(new T.Vector3(x,.34+Math.sin(a)*.49,z+Math.cos(a)*.49));
  }
  const curve=new T.CatmullRomCurve3(pts);
  const arch=new T.Mesh(new T.TubeGeometry(curve,64,.055,10,false),archMat);
  arch.castShadow=true;arch.receiveShadow=true;g.add(arch);
 }
 const wheels=[];for(const[z,front]of[[1.35,1],[-1.35,0]])for(const x of[-.84,.84]){const pivot=new T.Group(),spin=new T.Group();pivot.position.set(x,.34,z);const tyre=new T.Mesh(new T.CylinderGeometry(.34,.34,.26,28),dark);tyre.rotation.z=Math.PI/2;tyre.castShadow=true;spin.add(tyre);box(spin,.28,.07,.46,rim,0,0,0);box(spin,.28,.46,.07,rim,0,0,0);box(spin,.29,.16,.16,rim,0,0,0);pivot.add(spin);g.add(pivot);wheels.push({pivot,spin,front});}
 const beam=new T.SpotLight(0xfff0d0,0,60,.5,.5,1);beam.position.set(0,.8,2);beam.target.position.set(0,0,18);g.add(beam,beam.target);return{g,body,wheels,head,tail,beam};
}