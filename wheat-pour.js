import {wheatCase} from './wheat-case.js';
const POUR_PACE=1.3,FINISH_START=5.25*POUR_PACE;
const LAYER_FLOW=[1.08,.58,1.16,.70,.94,.54,1.20,.65,1.06,.56,1.14,.78,1,1];
export const WHEAT_POUR_DURATION=FINISH_START+.55;
// This pour adds about 48 ml before the finishing lift.
export const wheatFill=used=>Math.min(1,used/48);
export function wheatPour(t){
 if(t>=WHEAT_POUR_DURATION)return null;
 const clock=t;
 t=Math.min(t/POUR_PACE,5.25);
 let sample;
 if(clock<FINISH_START){
  sample=wheatCase(t);
  const cycle=t<2?t*3:6+(t-2)*2;
  const layer=Math.floor(cycle),blend=(1-Math.cos((cycle-layer)*Math.PI))/2;
  const volume=LAYER_FLOW[layer]+(LAYER_FLOW[layer+1]-LAYER_FLOW[layer])*blend;
  sample.flow*=(t<2?1.14:1)*volume;
 }else{
  const progress=(clock-FINISH_START)/(WHEAT_POUR_DURATION-FINISH_START);
  sample={point:[.5,.15+.73*progress],flow:.75,height:1,cutTaper:.08+.72*Math.sqrt(1-progress),stage:'抬高提拉收尾'};
 }
 // Alter the pouring gesture, never stretch the rendered cup or milk image.
 const side=sample.point[0]-.5;
 const sideBias=Math.tanh(side/.018);
 if(clock<FINISH_START)sample.flow=Math.min(1,sample.flow*(1-.26*sideBias));
 const bend=.018*Math.sin(Math.PI*(sample.point[1]-.15)/.73);
 const finishOffset=clock<FINISH_START?0:.040*Math.sin(Math.PI*(clock-FINISH_START)/(WHEAT_POUR_DURATION-FINISH_START));
 const x=side*(.80-.40*sideBias)+bend+finishOffset+.003;
 const y=(sample.point[1]-.5),angle=.20;
 return {...sample,simulationRate:clock<FINISH_START?1/POUR_PACE:1,point:[.5+x*Math.cos(angle)-y*Math.sin(angle),.5+x*Math.sin(angle)+y*Math.cos(angle)],direction:[-Math.sin(angle),Math.cos(angle)]};
}
