// Contact positions, flow and height only; the normal fluid solver makes the image.
export const SWAN_POUR_DURATION=8.40;
export const SWAN_CASE_DURATION=9.40;
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const bezier=(a,b,c,d,t)=>a.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);
// Parameterize the neck by distance so a steady flow does not pool at bends.
const neckPoints=Array.from({length:129},(_,i)=>bezier([.60,.42],[.72,.37],[.51,.16],[.65,.23],i/128));
const neckLengths=[0];
for(let i=1;i<neckPoints.length;i++)neckLengths.push(neckLengths[i-1]+Math.hypot(...neckPoints[i].map((v,k)=>v-neckPoints[i-1][k])));
function neckPoint(t){
 const distance=Math.max(0,Math.min(1,t))*neckLengths.at(-1);
 let i=1;while(i<neckLengths.length-1&&neckLengths[i]<distance)i++;
 return line(neckPoints[i-1],neckPoints[i],(distance-neckLengths[i-1])/(neckLengths[i]-neckLengths[i-1]));
}
export function swanCase(t){
 if(t>=SWAN_CASE_DURATION)return null;
 if(t>=SWAN_POUR_DURATION)return {point:[.77,.27],flow:0,height:1,rotation:Math.PI*(t-SWAN_POUR_DURATION),stage:'转动杯沿，看看天鹅'};
 if(t<2.5)return {point:[.5+.045*Math.sin(t*Math.PI*6),.46+.06*t/2.5],flow:.75,height:.5,stage:'左右摆动，铺开底纹'};
 if(t<4.5){const k=(t-2.5)/2;const point=bezier([.5,.52],[.46,.47],[.39,.23],[.38,.13],k);point[0]+=(.038-.012*k)*Math.sin((t-2.5)*Math.PI*7);return {point,flow:.32,height:.5,stage:'斜向后退，铺出翅膀'};}
 if(t<5.4)return {point:bezier([.38,.13],[.445,.23],[.50,.43],[.50,.57],(t-4.5)/.9),flow:.75,height:1,stage:'抬高沿翼缘牵回，收拢羽尖'};
 if(t<5.9)return {point:bezier([.50,.57],[.65,.52],[.67,.45],[.60,.42],(t-5.4)/.5),flow:.12,height:1,stage:'沿内侧收回，分开翅膀与底纹'};
 if(t<7.35)return {point:neckPoint((t-5.9)/1.45),flow:.12,height:0,stage:'小流量拉出弯颈'};
 if(t<7.90)return {point:[.65,.23],flow:.12,height:0,stage:'定点聚奶，放出头部'};
 return {point:line([.65,.23],[.77,.27],(t-7.90)/.50),flow:.12,height:1,stage:'抬高，轻轻收出嘴尖'};
}
