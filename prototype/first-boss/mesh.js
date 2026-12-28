'use strict';
const TAU=Math.PI*2, PI=Math.PI, co=Math.cos, sn=Math.sin;
const vec=(a,b)=>a.map((t,i)=>t+b[i]), sub=(a,b)=>a.map((t,i)=>t-b[i]), times=(a,m)=>a.map(t=>t*m);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>times(a,1/(Math.sqrt(dot(a,a))||1)),clip=(x,a,b)=>Math.min(b,Math.max(a,x));
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const tint=(x,y,a)=>'#'+rgb(x).map((v,i)=>('0'+Math.round(255*((1-a)*v+a*rgb(y)[i])).toString(16)).slice(-2)).join('');
const axes=[[1,0,0],[0,1,0],[0,0,1]];

const clamp01=x=>Math.min(1,Math.max(0,x));
const interpolate=(x,y,t)=>x+t*(y-x);
function poles(points,t){
 const n=points.length-1,at=clamp01(t)*n,i=Math.min(n-1,Math.floor(at)),f=at-i;
 let a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(n,i+2)];
 return b.map((v,j)=>v+.5*f*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))))
}
function atelier(make){
 let v=[],t=[],group=0;
 function grid(n,m,sample,color,mat,flip,write){
   const start=v.length/14;
   let solid=typeof color==='string'?rgb(color):null;
   let a,b,c,d;
   for(let j=0;j<=m;j++){
     let y=j/m;
     for(let i=0;i<=n;i++){
       let x=i/n, pt=sample(x,y);
       let p=pt.slice(0,3),N;
       if(pt.length>=6)N=pt.slice(3,6);
       else{
        let du=.0007,dv=.0007;
        let deriv=(u,w)=>sub(sample(clip(u+du*a,0,1),clip(w+dv*b,0,1)),sample(clip(u-du*a,0,1),clip(w-dv*b,0,1)));
        a=1;b=0;let X=deriv(x,clip(y,.0005,.9995));a=0;b=1;
        let Y=deriv(clip(x,.0005,.9995),y);
        N=unit(cross(X,Y))
       }
       if(flip)N=times(N,-1);
       if(dot(N,N)<.01)N=[0,1,0];
       let col=solid||rgb(color(x,y));
       v.push(...p,...N,...col,1,mat,group,pt[6]||0,pt[7]||0);
       if(i&&j){
         let q=start+j*(n+1)+i;
         if(flip)t.push(q,q-1,q-n-2,q,q-n-2,q-n-1);
         else t.push(q,q-n-2,q-1,q,q-n-1,q-n-2)
       }
     }
   }
 }
 function surface(n,m,fn,col,mat=0,flip=false){grid(n,m,fn,col,mat,flip)}
 function e(center,r,col,theta=0,yaw=0,pitch=0,mat=0,n=20){
   const a=sn(theta),b=co(theta),s=sn(yaw),c=co(yaw),h=sn(pitch),f=co(pitch);
   function rot(x,y,z){let u=x*b-y*a,V=x*a+y*b,vv=V*f-z*h,w=V*h+z*f;return [u*c+w*s,vv,w*c-u*s]}
   let rr=typeof r==='number'?[r,r,r]:r;
   grid(n,Math.max(5,Math.round(n/2)),(u,v)=>{
     let lat=(v-.5)*PI,lon=u*TAU,k=co(lat),x=k*co(lon),y=k*sn(lon),z=sn(lat);
     const p=vec(center,rot(x*rr[0],y*rr[1],z*rr[2]));
     let n=unit(rot(x/rr[0],y/rr[1],z/rr[2]));
     return [...p,...n,x,y]
   },col,mat,false)
 }
 function tube(points,col,mat=0,n=10,steps=4){
   let length=(points.length-1)*steps,rows=[],X=null;
   for(let j=0;j<=length;j++){
     let v=j/length,b=poles(points,v),a=poles(points,v-.0003),c=poles(points,v+.0003);
     let tangent=unit(sub(c,a).slice(0,3));
     if(!X)X=unit(cross(tangent,Math.abs(tangent[2])>.85?[1,0,0]:[0,0,1]));
     else X=unit(sub(X,times(tangent,dot(X,tangent))));
     let Y=cross(tangent,X);
     let q=sub(c,a).slice(0,3),slope=(c[3]-a[3])/(Math.sqrt(dot(q,q))||1);
     rows.push({X,Y,tangent,slope,r:Math.max(.00002,b[3]),point:b.slice(0,3)})
   }
   grid(n,length,(u,v)=>{
     let {X,Y,tangent,slope,r,point}=rows[Math.round(v*length)];
     let U=vec(times(X,co(TAU*u)),times(Y,sn(TAU*u)));
     return [...vec(point,times(U,r)),...unit(sub(U,times(tangent,slope)))]
   },col,mat,false);
   for(let i of [0,1]){
     let {X,Y,tangent,point,r}=rows[i*length];
     if(r<.0001)continue;
     grid(n,1,(u,v)=>{
       let dir=vec(times(X,co(TAU*u)),times(Y,sn(TAU*u)));
       return [...vec(point,times(dir,r*v)),...times(tangent,i?1:-1)]
     },typeof col==='string'?col:col(.5,i),mat,false)
   }
 }
 make({e,t:tube,surface,group:i=>{group=i}});
 if(v.length/14>=65535)throw Error('mesh index');
 const lo=[9,9,9],hi=[-9,-9,-9];
 for(let i=0;i<v.length;i+=14)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[i+j]);hi[j]=Math.max(hi[j],v[i+j])}
 let center=times(vec(lo,hi),.5),radius=0;
 for(let i=0;i<v.length;i+=14){
   let d=0;for(let j=0;j<3;j++)d+=(v[i+j]-center[j])**2;
   radius=Math.max(radius,Math.sqrt(d))
 }
 return {v:new Float32Array(v),t:new Uint16Array(t),center,radius,lo,hi}
}
