// Contact positions, flow and height only; the normal fluid solver makes the image.
export const SWAN_POUR_DURATION=6.66;
export const SWAN_CASE_DURATION=7.66;
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const bezier=(a,b,c,d,t)=>a.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);
export function swanCase(t){
 if(t>=SWAN_CASE_DURATION)return null;
 if(t>=SWAN_POUR_DURATION)return {point:[.70,.23],flow:0,height:1,rotation:Math.PI*(t-SWAN_POUR_DURATION),stage:'转动杯沿，看看天鹅'};
 if(t<2)return {point:[.5+.045*Math.sin(t*Math.PI*6),.36+.08*t/2],flow:.75,height:.5,stage:'左右摆动，铺开底纹'};
 if(t<4){const k=(t-2)/2;return {point:[.5-.12*k+(.035-.012*k)*Math.sin((t-2)*Math.PI*5),.44-.24*k],flow:.32,height:.5,stage:'斜向后退，铺出翅膀'};}
 if(t<4.8)return {point:line([.38,.20],[.53,.43],(t-4)/.8),flow:.75,height:1,stage:'抬高，收出翅膀边线'};
 if(t<4.95)return {point:[.53,.43],flow:.12,height:0,stage:'低位聚拢身体'};
 if(t<6.25)return {point:bezier([.53,.43],[.72,.37],[.51,.16],[.65,.23],(t-4.95)/1.3),flow:.12,height:0,stage:'小流量拉出弯颈'};
 if(t<6.41)return {point:[.65,.23],flow:.32,height:0,stage:'停留放出头部'};
 return {point:line([.65,.23],[.70,.23],(t-6.41)/.25),flow:.75,height:1,stage:'抬高，轻轻收出嘴尖'};
}
