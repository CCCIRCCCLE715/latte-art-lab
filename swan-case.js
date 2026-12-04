// Contact positions, flow and height only; the normal fluid solver makes the image.
export const SWAN_POUR_DURATION=8.90;
export const SWAN_CASE_DURATION=9.90;
const line=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const bezier=(a,b,c,d,t)=>a.map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i]);
export function swanCase(t){
 if(t>=SWAN_CASE_DURATION)return null;
 if(t>=SWAN_POUR_DURATION)return {point:[.77,.27],flow:0,height:1,rotation:Math.PI*(t-SWAN_POUR_DURATION),stage:'转动杯沿，看看天鹅'};
 if(t<3)return {point:[.5+.045*Math.sin(t*Math.PI*6),.36+.08*t/3],flow:.75,height:.5,stage:'左右摆动，铺开底纹'};
 if(t<5){const k=(t-3)/2;const point=bezier([.5,.44],[.45,.34],[.39,.23],[.38,.13],k);point[0]+=(.038-.012*k)*Math.sin((t-3)*Math.PI*7);return {point,flow:.32,height:.5,stage:'斜向后退，铺出翅膀'};}
 if(t<5.9)return {point:bezier([.38,.13],[.43,.23],[.51,.40],[.55,.53],(t-5)/.9),flow:.75,height:1,stage:'抬高沿翼缘牵回，收拢羽尖'};
 if(t<6.4)return {point:bezier([.55,.53],[.65,.52],[.67,.45],[.60,.42],(t-5.9)/.5),flow:.12,height:1,stage:'沿内侧收回，分开翅膀与底纹'};
 if(t<6.55)return {point:[.60,.42],flow:.12,height:0,stage:'低位聚拢身体'};
 if(t<7.85)return {point:bezier([.60,.42],[.72,.37],[.51,.16],[.65,.23],(t-6.55)/1.3),flow:.12,height:0,stage:'小流量拉出弯颈'};
 if(t<8.40)return {point:[.65,.23],flow:.12,height:0,stage:'定点聚奶，放出头部'};
 return {point:line([.65,.23],[.77,.27],(t-8.40)/.50),flow:.12,height:1,stage:'抬高，轻轻收出嘴尖'};
}
