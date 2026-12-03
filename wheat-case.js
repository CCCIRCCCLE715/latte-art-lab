// Input only: every ribbon is deposited and transported by the normal solver.
export const WHEAT_CASE_DURATION=6.75;
export function wheatCase(t){
  if(t>=WHEAT_CASE_DURATION)return null;
  if(t>=5.25)return {point:[.5,.15+(.78-.15)*(t-5.25)/1.5],flow:.75,height:1,stage:'抬高收尾'};
  if(t>=5)return {point:[.5,.15],flow:.32,height:.5,stage:'收拢摆幅'};
  const retreat=Math.max(0,(t-2)/3);
  const y=t<2?.36+.08*t/2:.44-.29*retreat;
  const amplitude=t<2?.045:.042-.014*retreat;
  const phase=t<2?t*3:6+(t-2)*2;
  return {point:[.5+amplitude*Math.sin(phase*Math.PI*2),y],flow:t<2?.75:.32,height:.5,stage:t<2?'中流量，摆动铺底':'中低流量，边摆边退'};
}
