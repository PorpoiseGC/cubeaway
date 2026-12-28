// Fit a pinhole camera and unknown heights to points picked in the Laser Bear side photo (2400x1800).
const W=2400,H=1800;

const U={f:2600,cx:260,cy:190,cz:0,yaw:0,pitch:.42,roll:0, f2:3000,cx2:300,cy2:-350,cz2:-450,yaw2:.9,pitch2:-.6,roll2:3.14, f3:3200,cx3:0,cy3:450,cz3:20,yaw3:0,pitch3:1.5,roll3:0, d:150,yb:1.5,seam:24.5,px0:64,pzf:62,pzr:-62,zs:-6,sx:65,zsp:6,yf:32,ypost:42,ypeg:48,h:55,ysp:92,yr:89,pt:86,px:64,pz:12};
const K=Object.keys(U);
const A=[
 ['screw1',u=>[u.sx,u.yf+2,u.zs+44.6],[930,1175],4],['screw3',u=>[u.sx,u.yf+2,u.zs],[1420,1170],4],['screw5',u=>[u.sx,u.yf+2,u.zs-44.6],[1921,1175],4],['hole4',u=>[u.sx,u.yf,u.zs-22.3],[1666,1185],5],
 ['base bottom front',u=>[73.5,u.yb,u.d/2-1.5],[535,1530],14],['base bottom rear',u=>[73.5,u.yb,-u.d/2+1.5],[2125,1500],25],
 ['rim front',u=>[74.7,u.seam,u.d/2-1],[505,1335],9],['rim rear',u=>[74.7,u.seam,-u.d/2+2],[2160,1318],25],
 ['post front',u=>[u.px0,u.ypost,u.pzf],[645,1062],8],['peg rear',u=>[u.px0,u.ypeg,u.pzr],[2112,1000],8],['post rear',u=>[u.px0,u.ypost,u.pzr],[2100,1080],8],
 ['shield corner',u=>[59.4,u.h,-61],[2035,958],30],['spindle',u=>[0,u.ysp,u.zsp],[1247,188],5],
 ['pcb tl',u=>[u.px,u.pt,u.pz+10.5],[1130,672],5],['pcb bl',u=>[u.px,u.pt-51,u.pz+10.5],[1118,1138],5],['pcb tr',u=>[u.px,u.pt,u.pz-10.5],[1403,672],5],['pcb br',u=>[u.px,u.pt-51,u.pz-10.5],[1390,1138],5],
 ['hub left',u=>[0,u.yr,u.zsp+15.6],[1088,235],10],['hub right',u=>[0,u.yr,u.zsp-15.6],[1408,232],10]].map(p=>[...p,0]);
const B=[
 ['top near',u=>[74.6,110,-u.d/2+.4],[658,1298],6],['top right',u=>[74.6,110,u.d/2-.4],[1310,965],6],['bottom right',u=>[74.8,1,u.d/2-.4],[1321,470],8],['bottom near',u=>[74.8,1,-u.d/2+.4],[645,772],10],
 ['bottom far',u=>[-74.5,.5,u.d/2-.5],[778,130],8],['bottom left',u=>[-74.5,.5,-u.d/2+.5],[128,415],14],['seam near',u=>[74.8,u.seam,-u.d/2+.4],[660,902],6],['seam right',u=>[74.8,u.seam,u.d/2-.4],[1320,583],6],
 ['scr far',u=>[-u.px0,1,u.pzf],[763,170],5],['scr left',u=>[-u.px0,1,u.pzr],[197,420],5],['scr right',u=>[u.px0,1,u.pzf],[1232,457],5],['scr near',u=>[u.px0,1,u.pzr],[656,729],5]].map(p=>[...p,1]);
const C=[
 ['o peg rl',u=>[-u.px0,u.ypeg,u.pzr],[368,165],4],['o peg rr',u=>[u.px0,u.ypeg,u.pzr],[1373,165],4],['o peg fl',u=>[-u.px0,u.ypeg,u.pzf],[366,1192],4],['o peg fr',u=>[u.px0,u.ypeg,u.pzf],[1370,1195],4],
 ...[295,470,647,822,990].map((y,i)=>['o screw'+(5-i),u=>[u.sx,u.yf+2,u.zs+(i-2)*22.3],[1367,y],3]),['o left back',u=>[-u.sx,u.yf+4,u.zs-44.6],[370,295],5],['o left front',u=>[-u.sx,u.yf+4,u.zs+44.6],[373,987],8],
 ['o hub',u=>[0,u.ysp,u.zsp],[872,748],3],['o rim fl',u=>[-74.7,u.seam,u.d/2-.5],[318,1270],7],['o rim fr',u=>[74.7,u.seam,u.d/2-.5],[1425,1272],7]].map(p=>[...p,2]);
const pts=[...A,...B,...C];
function proj(u,p){let x=p[0]-u.cx,y=p[1]-u.cy,z=p[2]-u.cz; // look toward -x
 // cam axes: forward f, right r, up
 const cyw=Math.cos(u.yaw),syw=Math.sin(u.yaw),cp=Math.cos(u.pitch),sp=Math.sin(u.pitch);
 const F=[-cyw*cp,-sp,-syw*cp],R0=[syw,0,-cyw],Up0=[R0[1]*F[2]-R0[2]*F[1],R0[2]*F[0]-R0[0]*F[2],R0[0]*F[1]-R0[1]*F[0]];
 const c=Math.cos(u.roll),s=Math.sin(u.roll),R=R0.map((v,i)=>v*c+Up0[i]*s),Q=Up0.map((v,i)=>v*c-R0[i]*s);
 const d=F[0]*x+F[1]*y+F[2]*z;return [W/2+u.f*(R[0]*x+R[2]*z+R[1]*y)/d,H/2-u.f*(Q[0]*x+Q[1]*y+Q[2]*z)/d];}
const proj3=(c,p)=>{let x=p[0]-c.cx,y=p[1]-c.cy,z=p[2]-c.cz;const a=c.yaw,b=c.pitch-1.5,r=c.roll;let X=x+a*y,Z=z+b*y,D=-(y-a*x-b*z);const co=Math.cos(r),si=Math.sin(r);return[900+c.f*(X*co-Z*si)/D,900+c.f*(X*si+Z*co)/D]};
const prior={f:[2400,1500],f2:[4000,3000],yb:[1.2,.8],px:[64,0.4],pt:[86,30],sx:[65,1.5],h:[50,20],f3:[4500,2500]};const cam2=u=>({f:u.f2,cx:u.cx2,cy:u.cy2,cz:u.cz2,yaw:u.yaw2,pitch:u.pitch2,roll:u.roll2});const cam3=u=>({f:u.f3,cx:u.cx3,cy:u.cy3,cz:u.cz3,yaw:u.yaw3,pitch:u.pitch3,roll:u.roll3});const pr=(u,m,k)=>k===2?proj3(cam3(u),m(u)):k?proj(cam2(u),m(u)).map((v,i)=>v-(i?H:W)/2+(i?700:725)):proj(u,m(u));
const res=v=>{const u=Object.fromEntries(K.map((k,i)=>[k,v[i]]));const r=[];for(const [,m,q,s,k] of pts){const p=pr(u,m,k);r.push((p[0]-q[0])/s,(p[1]-q[1])/s)}for(const k in prior)r.push((u[k]-prior[k][0])/prior[k][1]);return r};
const cost=r=>r.reduce((s,x)=>s+x*x,0);
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let j=i+1;j<n;j++){const m=A[j][i]/A[i][i];for(let k=i;k<n;k++)A[j][k]-=m*A[i][k];b[j]-=m*b[i]}}for(let i=n-1;i>=0;i--){for(let k=i+1;k<n;k++)b[i]-=A[i][k]*b[k];b[i]/=A[i][i]}return b}
function fit(v){let l=1,r=res(v),c=cost(r);for(let it=0;it<400;it++){const J=v.map((x,i)=>{const h=Math.max(1e-5,Math.abs(x)*1e-6),w=[...v];w[i]+=h;const q=res(w);return q.map((a,k)=>(a-r[k])/h)});const n=v.length,A=J.map((a,i)=>J.map((b,j)=>a.reduce((s,x,k)=>s+x*b[k],0)*(i===j?1+l:1))),g=J.map(a=>-a.reduce((s,x,k)=>s+x*r[k],0));const d=solve(A,g),w=v.map((x,i)=>x+d[i]),q=res(w),cc=cost(q);if(cc<c){const done=c-cc<1e-9;v=w;r=q;c=cc;l=Math.max(l/4,1e-9);if(done)break}else{l*=5;if(l>1e12)break}}return[v,c]}
let best=[null,1e99];
for(const f of[2300,3500])for(const p of[.3,.5])for(const f2 of[2500,4500])for(const y2 of[.75,1.0])for(const pt of[.5,.7]){const d=f/7.2*1.05,D2=f2/5,y=-Math.atan2(1,1)*0-y2; // camera 2 sits at +x,-y,-z
 const u={...U,f,pitch:p,cx:60+d*Math.cos(p),cy:50+d*Math.sin(p),f2,yaw2:y,pitch2:-pt,cx2:D2*Math.cos(pt)*Math.cos(y),cy2:55-D2*Math.sin(pt),cz2:D2*Math.cos(pt)*Math.sin(y),roll2:Math.PI};
 const o=fit(K.map(k=>u[k]));if(o[1]<best[1])best=o}
const u=Object.fromEntries(K.map((k,i)=>[k,best[0][i]]));console.log('cost',best[1].toFixed(1),Object.entries(u).map(([k,v])=>k+'='+v.toFixed(2)).join(' '));
for(const [n,m,q,,k] of pts){const p=pr(u,m,k);console.log(n.padEnd(18),q.join(','),'err',(p[0]-q[0]).toFixed(1),(p[1]-q[1]).toFixed(1))}
// height of a pixel given known x and z-from-pixel: solve y,z for plane x

export const over=(px,py,y)=>{let x=0,z=0;for(let i=0;i<30;i++){const p=proj3(cam3(u),[x,y,z]),a=proj3(cam3(u),[x+1,y,z]),b=proj3(cam3(u),[x,y,z+1]);x+=(px-p[0])/(a[0]-p[0]);z+=(py-p[1])/(b[1]-p[1])}return[x,z]};
export const at=(x,px)=>{let y=60,z=0;for(let i=0;i<60;i++){const p=proj(u,[x,y,z]),a=proj(u,[x,y+.01,z]),b=proj(u,[x,y,z+.01]);const J=[[(a[0]-p[0])*100,(b[0]-p[0])*100],[(a[1]-p[1])*100,(b[1]-p[1])*100]],e=[px[0]-p[0],px[1]-p[1]],D=J[0][0]*J[1][1]-J[0][1]*J[1][0];y+=(e[0]*J[1][1]-e[1]*J[0][1])/D;z+=(e[1]*J[0][0]-e[0]*J[1][0])/D}return[y,z]};
const q=(n,x,...p)=>console.log(n.padEnd(34),'x',x,p.map(a=>{const r=at(x,a);return 'y '+r[0].toFixed(1)+' z '+r[1].toFixed(1)}).join('   '));
q('shield top fold line',59.4,[900,1000],[1700,985],[2030,960]);q('flange fold',59.4,[1530,1128],[1900,1132]);q('flange edge',71,[1000,1230],[1700,1222]);
q('chassis plate top/bottom',57.8,[1560,850],[1560,985],[1860,850],[1860,972]);q('tray outer wall bottom',58.6,[900,840],[1700,842]);q('tray outer wall top',58.6,[950,668],[1700,665]);
q('arm outer top/mid/low',69.5,[815,790],[815,910],[815,1050]);q('switch board near edge',45,[1950,790],[2130,790]);q('switch bracket bottom',45,[2000,880]);q('lever top',38,[2100,590]);q('mount top',41,[960,600],[1690,600]);
q('motor tub top edge',50,[1300,560]);q('cover edge',30,[1200,470],[1800,395]);q('tray rear block top/bottom',50,[2010,480],[2000,660]);q('front board top/bottom',0,[700,75]);
const o=(n,px,py,y)=>console.log(n.padEnd(28),over(px,py,y).map(v=>v.toFixed(1)).join(', '));
o('hub',872,748,100);o('mount BL',553,995,85);o('mount FR',1208,978,85);o('mount R back',1208,452,85);o('mount back',690,215,85);o('tray right edge',1345,300,88);o('tray front',900,1105,88);o('arm tip',1420,1080,87);o('switch board l',1087,265,66);o('switch board r',1237,100,66);o('dc board tl',421,77,68);o('dc board br',560,440,68);o('fan box l',287,445,95);o('fan box r',412,888,95);o('power knob',395,360,95);
