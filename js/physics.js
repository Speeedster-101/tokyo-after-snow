// Custom single-track (bicycle) vehicle model. Units: m, s, kg.
export const CARS={e36:{name:'BMW E36 M3',m:1460,L:2.70,a:1.32,h:.50,power:210e3,drive:8200,grip:1.04,steer:.60,inertia:2100,color:0x1f4fd1},z33:{name:'Nissan 350Z',m:1530,L:2.65,a:1.25,h:.47,power:214e3,drive:9300,grip:1.08,steer:.55,inertia:2500,color:0xe0661b}};
export const GRIP={clear:1,fog:.9,rain:.7,heavyRain:.58,snow:.4,heavySnow:.28};
const G=9.81,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const newState=(x=0,z=34,yaw=0)=>({x,z,yaw,vx:0,vy:0,r:0,steer:0,ax:0,ay:0,gear:'N',rpm:900,slip:0});
export function step(s,c,i,surface,dt){
 const mu=c.grip*surface,b=c.L-c.a,speed=Math.abs(s.vx);
 s.steer+=clamp(i.steer*c.steer/(1+speed/28)-s.steer,-2.5*dt,2.5*dt);
 const Nf=clamp(c.m*(G*b-s.ax*c.h)/c.L,0,c.m*G),Nr=c.m*G-Nf;
 let drive=0,brake=0;
 if(i.throttle){if(s.vx<-.5)brake=1;else drive=Math.min(c.drive,c.power/Math.max(speed,1));}
 if(i.brake){if(s.vx>.5)brake=1;else drive=s.vx>-9?-c.drive*.45:0;}
 const Fr=clamp(drive,-mu*Nr,mu*Nr),dir=clamp(s.vx*2,-1,1),Bf=brake*mu*Nf*.95,Br=(i.hand?mu*Nr*.7:brake*mu*Nr*.8),den=Math.max(speed,3);
 const af=Math.atan2(s.vy+c.a*s.r,den)-s.steer*clamp(s.vx,-1,1),ar=Math.atan2(s.vy-b*s.r,den);
 const capR=Math.sqrt(Math.max((mu*Nr)**2-(Fr*.85)**2,(mu*Nr*.35)**2))*(i.hand?.35:1);
 const Ff=-mu*Nf*Math.sin(1.4*Math.atan(8*af)),Rr=-capR*Math.sin(1.4*Math.atan(9*ar));
 const Fx=Fr-(Bf+Br)*dir-(.42*s.vx*speed+180*dir)-Ff*Math.sin(s.steer),ax=Fx/c.m,ay=(Ff*Math.cos(s.steer)+Rr)/c.m,old=s.vx;
 s.vx+=(ax+s.r*s.vy)*dt;s.vy+=(ay-s.r*s.vx)*dt;s.r+=(c.a*Ff*Math.cos(s.steer)-b*Rr)/c.inertia*dt;
 if(!drive&&Math.hypot(s.vx,s.vy)<.4&&(brake||i.hand||old*s.vx<=0)){s.vx=0;s.vy*=.8;s.r*=.8;}
 s.ax+=(ax-s.ax)*Math.min(1,dt*8);s.ay+=(ay-s.ay)*Math.min(1,dt*8);s.slip=Math.abs(ar);s.yaw+=s.r*dt;
 const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);s.x+=(sn*s.vx+cs*s.vy)*dt;s.z+=(cs*s.vx-sn*s.vy)*dt;
 const k=Math.abs(s.vx)*3.6,tops=[55,95,140,190,400],g=tops.findIndex(t=>k<t);
 s.gear=s.vx<-.3?'R':k<1&&!drive?'N':g+1;s.rpm=900+6300*clamp(k/(s.vx<0?40:tops[g]===400?260:tops[g]),0,1);
}
export function collide(s,boxes){
 for(const off of [1.25,-1.25]){const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw),px=s.x+sn*off,pz=s.z+cs*off,R=.95;
  for(const q of boxes){let nx=px-clamp(px,q[0],q[1]),nz=pz-clamp(pz,q[2],q[3]),d=Math.hypot(nx,nz);if(d>=R)continue;
   if(d<1e-6){nx=px-(q[0]+q[1])/2;nz=pz-(q[2]+q[3])/2;d=Math.hypot(nx,nz)||1;nx/=d;nz/=d;d=0;}else{nx/=d;nz/=d;}
   s.x+=nx*(R-d);s.z+=nz*(R-d);let wx=sn*s.vx+cs*s.vy,wz=cs*s.vx-sn*s.vy,vn=wx*nx+wz*nz;
   if(vn<0){wx-=1.25*vn*nx;wz-=1.25*vn*nz;s.vx=wx*sn+wz*cs;s.vy=wx*cs-wz*sn;s.r*=.7;}
  }
 }
}