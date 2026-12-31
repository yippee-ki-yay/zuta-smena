// The racecourse at Careva ćuprija in four parts. Each part draws the pieces
// of track that lie nearest to its own origin.
import {lerp} from './kit.mjs'
import {level,quad} from './brdo-kit.mjs'
export const PARTS=[[-2756,2700],[-2526,2710],[-2526,2460],[-2756,2460]]
// Centre lines from OpenStreetMap: the gallop track and the trotting oval.
const GALLOP=[[-2418.2,2659.3],[-2415.6,2707.8],[-2415.2,2736.4],[-2418,2749.3],[-2424.2,2764],[-2432.9,2777.5],[-2449.1,2794],[-2469.7,2807.3],[-2485.5,2813.3],[-2504.4,2816.7],[-2529.7,2814.9],[-2549,2808.5],[-2574.7,2796.9],[-2806.2,2687.5],[-2824.9,2676.8],[-2842.2,2661.3],[-2855.7,2642.5],[-2864.2,2622.6],[-2867.3,2599.3],[-2865.3,2577.3],[-2858.7,2557],[-2847.9,2539.3],[-2837,2526.5],[-2677.8,2388.3],[-2659.9,2374.3],[-2641.7,2361.4],[-2623.3,2352.8],[-2606,2347.2],[-2588.2,2344.2],[-2569.4,2343.6],[-2548.4,2346.3],[-2531.2,2350.6],[-2514.5,2357.1],[-2498.2,2366.4],[-2483.5,2376.8],[-2469.9,2389.5],[-2458.4,2403],[-2448.6,2419.5],[-2440.6,2436.4],[-2435.5,2451.2],[-2432.4,2463.2]]
const TROT=[[-2849.3,2638.9],[-2853.5,2629.9],[-2858.8,2610.8],[-2860,2591.1],[-2857.1,2571.6],[-2850.2,2553],[-2839.5,2536.4],[-2825.7,2522.3],[-2809.1,2511.3],[-2790.7,2504.1],[-2771.2,2500.8],[-2751.4,2501.7],[-2732.2,2506.6],[-2723.1,2510.5],[-2474.8,2627.1],[-2458.1,2637.7],[-2444,2651.5],[-2433,2668],[-2425.8,2686.4],[-2422.5,2705.9],[-2423.3,2725.6],[-2428.3,2744.7],[-2437.1,2762.4],[-2449.4,2777.9],[-2464.7,2790.5],[-2482.3,2799.6],[-2501.3,2804.9],[-2521.1,2806.1],[-2540.7,2803.2],[-2559.3,2796.3],[-2807.5,2679.8],[-2824.2,2669.2],[-2838.4,2655.3]]
// Even steps along a closed line, with the direction at each point.
function steps(line,step){
  const out=[]
  line.forEach((a,i)=>{const b=line[(i+1)%line.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(d/step));for(let k=0;k<n;k++)out.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])})
  return out.map((p,i)=>{const a=out[(i+out.length-1)%out.length],b=out[(i+1)%out.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);return [...p,(b[1]-a[1])/d,(a[0]-b[0])/d]})
}
const mine=(site,x,z)=>PARTS.reduce((s,p)=>Math.max(Math.abs(p[0]-x),Math.abs(p[1]-z))<Math.max(Math.abs(s[0]-x),Math.abs(s[1]-z))?p:s)===site
export default function staza(m,site){
  const P=([x,z,a,b],o,h=0)=>{const u=x+a*o-site[0],v=z+b*o-site[1];return [u,level(m,site,u,v)+h,v]}
  const run=(line,step,fn)=>{const s=steps(line,step);s.forEach((p,i)=>{const q=s[(i+1)%s.length];if(mine(site,(p[0]+q[0])/2,(p[1]+q[1])/2))fn(p,q,i)})}
  // The outward side of each line has the positive sign.
  const out=line=>{const [x,z,a,b]=steps(line,9)[0];return (x+a+2640)**2+(z+b-2600)**2>(x+2640)**2+(z-2600)**2?1:-1}
  const g=out(GALLOP),t=out(TROT),strip=(col,p,q,a,b,h)=>quad(m,col,P(p,a,h),P(q,a,h),P(q,b,h),P(p,b,h),[0,1,0])
  // Two passes meet in the south straight; the trotting oval stays on the inside.
  run(GALLOP,m.near?9:26,(p,q,i)=>{m.finish('asphalt',()=>{strip(i%2?0xb79a70:0xb29469,p,q,-g*3.4,0,.08);strip(i%2?0xb29469:0xb79a70,p,q,0,g*5.6,.08)})})
  // The mapped oval is 28 m wide and lies inside its line.
  const band=m.near?[-27.8,-21,-14,-7,.3]:[-27.8,-14,.3]
  run(TROT,m.near?7:26,(p,q,i)=>m.finish('asphalt',()=>band.slice(1).forEach((o,k)=>strip((i+k)%2?0xcbbfa5:0xc7bba0,p,q,t*band[k],t*o,.17))))
  // White rails.
  const rail=(line,o,s)=>run(line,m.near?6:26,(p,q)=>{m.rod(0xf2f2ee,P(p,o,1.1),P(q,o,1.1),.06,m.near?5:3);if(m.near){m.rod(0xe9e9e4,P(p,o,-.2),P(p,o,1.1),.045,4);m.rod(0xf2f2ee,P(p,o,.55),P(q,o,.55),.035,4)}})
  rail(GALLOP,g*6,1);rail(TROT,-t*28.4,1)
}
