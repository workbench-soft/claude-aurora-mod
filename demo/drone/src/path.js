// The flight: a figure of eight. North through the saddle, right round the right summit,
// through the saddle again, left round the left summit, then back out to the home view.
// The camera keeps facing the range, so the heading stays within a quarter turn of north.
const LAP=210,SUMMITS=[[-3.31,3.93,13.69],[1.31,3.63,12.31]];
const HOME=[0,1.7,0,0],OUT=[-.3,1.9,4.5,0],BACK=[-2.5,1.7,1.2,.25];
// Four routes. Each starts at home, heads out the same way and comes back the same way, so one lap joins the next smoothly.
const ROUTES=[
 // The figure of eight round both summits.
 [HOME,OUT,[-.8,2.3,9,0],[-1,2.95,13.4,.05],[-1.3,2.4,16.6,.45],[.8,3,17.7,.5],[3,3.6,17.8,-.2],
  [6.1,2.5,15.2,-.9],[7.9,1.9,11,-1.35],[6.2,1.6,7,-.9],[2.6,1.6,5,-.35],[-.6,1.9,7.5,-.05],[-1,2.95,13,0],[-1.9,2.8,15.9,-.6],
  [-4.9,3.5,15,-1.2],[-7.6,2.3,12.6,-.3],[-8.4,1.9,8.6,.75],[-6,1.7,4.6,.55],BACK],
 // Left round the left summit the other way, back through the saddle, a dive to the lake and a low run up the river.
 [HOME,OUT,[-3.2,1.8,4.4,.35],[-6,1.7,4.6,.55],[-8.4,1.9,8.6,.75],[-7.6,2.3,12.6,-.3],[-4.9,3.5,15,-1.2],[-1.9,2.8,15.9,-.6],
  [-1,2.95,13.2,0],[-1.4,1.5,10.9,.15],[-2.2,.8,9.4,.3],[-.2,.75,9.45,.95],[2.4,.8,9.6,1.2],[4.8,1.3,9.4,.6],[6,1.8,7.4,-.4],
  [3.6,1.7,5,-.6],[.8,2.3,3.6,-.2],[-1.2,2.3,2.4,.1],BACK],
 // Right round the right summit the other way, down through the saddle, then a skim over the lake.
 [HOME,OUT,[2.6,1.6,5,-.35],[6.2,1.6,7,-.9],[7.9,1.9,11,-1.35],[6.1,2.5,15.2,-.9],[3,3.6,17.8,-.2],[.8,3,17.7,.5],
  [-1.3,2.4,16.6,.45],[-1,2.95,13.4,.05],[-2.4,2,11.6,.6],[-3.6,.9,9.9,.9],[-1.6,.7,9.5,.6],[.2,1,8.9,-.1],[.4,1.9,7,-.4],
  [-.6,2.5,5,-.2],[-1.6,2.4,3.4,0],[-2.2,2,2.2,.15],BACK],
 // Out to the right, down into the river valley and west along the water, then up round the left summit and home through the saddle.
 [HOME,OUT,[1.8,1.8,6,.3],[4.6,1.6,7.6,.1],[6.4,1.2,9.2,-.7],[4.6,.85,9.6,-1.25],[2,.75,9.6,-1.3],[-.6,.7,9.4,-1.2],
  [-3,.7,9.8,-.9],[-5.4,1.1,10.6,-.4],[-7.4,2.2,12.4,-.3],[-4.9,3.5,15,-1.2],[-1.9,2.8,15.9,-.6],[-1,2.95,13.2,0],[-.9,2.4,10.5,0],
  [-.8,2.1,7.6,0],[-1.4,1.9,5,.05],[-2,1.8,3,.15],BACK]];
let WAY=ROUTES[0];
const flight=f=>{const n=WAY.length,s=((f%1)+1)%1*n,i=Math.floor(s),t=s-i,p=k=>WAY[((i+k)%n+n)%n];
 const cr=j=>{const a=p(-1)[j],b=p(0)[j],c=p(1)[j],d=p(2)[j];return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t*t*t)};
 return{cam:[cr(0),cr(1),cr(2)],yaw:cr(3)}};
// How far the camera has flown along the route up to f, summed as the shader's `travel` engine does: snow cells to its right as the snow takes them, snow layers forward, the cells alone.
const SUMS=new Map(),STEPS=4000;let flownBase=[0,0,0];
const travel=f=>{let t=SUMS.get(WAY);if(!t){t=[[0,0,0]];let a=flight(0);for(let i=1;i<=STEPS;i++){const b=flight(i/STEPS),dx=b.cam[0]-a.cam[0],dz=b.cam[2]-a.cam[2],c=Math.cos(b.yaw),s=Math.sin(b.yaw),p=t[i-1];
  const r=(dx*c-dz*s)*9,n=(dx*s+dz*c)*6/17;t.push([p[0]+r+n*25.5*b.yaw,p[1]+n,p[2]+r]);a=b}SUMS.set(WAY,t)}
 const x=Math.min(Math.max(f,0),1)*STEPS,i=Math.min(Math.floor(x),STEPS-1),k=x-i;return[0,1,2].map(j=>flownBase[j]+t[i][j]+(t[i+1][j]-t[i][j])*k)};
