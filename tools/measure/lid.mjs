// Measures the open disc lid from references/raw/wikimedia/Nintendo-GameCube-Console-FL-Open.jpg: node tools/measure/lid.mjs
// First it fits a camera to nine corners of the case we know the size of, then it finds the lid angle that puts two points of the lid where they are in the photo. Last it reads heights off the lid, turned back to shut.
import * as THREE from 'three';
// image points on the 1500 px wide picture (1500 x 1603)
const P=[[[-75,110,76],[130,640]],[[75,110,76],[665,1015]],[[75,110,-76],[1362,690]],[[75,26,76],[666,1437]],[[-75,26,76],[142,1050]],[[75,26,-72],[1357,1108]],[[58,111.5,53],[711,920]],[[-58,111.5,53],[290,628]],[[-58.4,111.5,-41],[718,447]]];
const cx=750,cy=801.5, proj=(q,X)=>{const [f,rx,ry,rz,tx,ty,tz]=q,v=new THREE.Vector3(...X).applyEuler(new THREE.Euler(rx,ry,rz,'XYZ')).add(new THREE.Vector3(tx,ty,tz));return [cx+f*v.x/-v.z,cy-f*v.y/-v.z];};
const err=(q)=>P.reduce((s,[X,p])=>{const a=proj(q,X);return s+(a[0]-p[0])**2+(a[1]-p[1])**2;},0);
function nm(fn,x0,step,it=20000){let n=x0.length,s=[x0,...x0.map((_,i)=>x0.map((v,j)=>v+(i===j?step[i]:0)))].map(x=>[fn(x),x]);for(let k=0;k<it;k++){s.sort((a,b)=>a[0]-b[0]);const c=x0.map((_,j)=>s.slice(0,n).reduce((a,b)=>a+b[1][j],0)/n),w=s[n],mv=t=>{const x=c.map((v,j)=>v+t*(w[1][j]-v));return [fn(x),x];},r=mv(-1);if(r[0]<s[0][0]){const e=mv(-2);s[n]=e[0]<r[0]?e:r;}else if(r[0]<s[n-1][0])s[n]=r;else{const q=mv(0.5);if(q[0]<w[0])s[n]=q;else for(let i=1;i<=n;i++){const x=s[i][1].map((v,j)=>(v+s[0][1][j])/2);s[i]=[fn(x),x];}}}return s.sort((a,b)=>a[0]-b[0])[0];}
let best;for(const f of [2500,4000,7000]){let r=[1e9,[f,0.6,-0.8,0,0,-50,-f/8]];for(let k=0;k<6;k++)r=nm(err,r[1],[f*.1,.1,.1,.1,20,20,f/40],3000);console.log(f,Math.sqrt(r[0]/P.length).toFixed(1),r[1].map(v=>+v.toFixed(3)));if(!best||r[0]<best[0])best=r;}
const lid=(x,y,z,d)=>{const a=-d*Math.PI/180,Y=y-103.8,Z=z+72.3;return [x,103.8+Y*Math.cos(a)-Z*Math.sin(a),-72.3+Y*Math.sin(a)+Z*Math.cos(a)];};
for(const [n,X,p] of [['front left tip',[-47.4,110,53],[560,110]],['right front notch',[57.7,110,42.6],[985,375]]]){let b=[1e9];for(let d=20;d<100;d+=.5){const a=proj(best[1],lid(...X,d)),e=Math.hypot(a[0]-p[0],a[1]-p[1]);if(e<b[0])b=[e,d,a];}console.log(n,b);}
for(const [X,p] of P)console.log(X,p,proj(best[1],X).map(Math.round));
const ap=best[1];console.log(JSON.stringify(ap));
// ---- points on the lid: seen in the picture, on a plane across the console at x, turned back to where they are with the lid shut ----
const D=50.2*Math.PI/180,at=(p,x)=>{const [f,rx,ry,rz,tx,ty,tz]=ap,R=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'XYZ')).invert(),o=new THREE.Vector3(-tx,-ty,-tz).applyQuaternion(R),d=new THREE.Vector3((p[0]-cx)/f,(cy-p[1])/f,-1).applyQuaternion(R),t=(x-o.x)/d.x,Y=o.y+d.y*t-103.8,Z=o.z+d.z*t+72.3;return [x,103.8+Y*Math.cos(D)-Z*Math.sin(D),-72.3+Y*Math.sin(D)+Z*Math.cos(D)].map(v=>+v.toFixed(1));};
for(const [n,p,x] of [['front wall, bottom edge at the left',[550.9,219.8],-44],['label, lower corner',[737.1,302.6],0],['front wall, bottom edge at the right',[827.6,387.9],30],['right wall, bottom edge',[998.3,491.4],52]])console.log(n,at(p,x));
