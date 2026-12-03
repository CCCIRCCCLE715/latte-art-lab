import {CoffeeFluid} from './fluid.js';
const canvas=document.querySelector('canvas'),fluid=new CoffeeFluid(canvas);
const high=document.querySelector('#high'),flow=document.querySelector('#flow'),status=document.querySelector('#status');
let active=false,point=[.5,.41],previous=[...point],tool='milk',demo=null,last=0,elapsed=0;
function stop(){active=false;demo=null;status.textContent='中下方铺奶，缓推至杯心；High 收尾';}
function locate(event){const r=canvas.getBoundingClientRect();point=[(event.clientX-r.left)/r.width,1-(event.clientY-r.top)/r.height];}
canvas.onpointerdown=e=>{demo=null;locate(e);previous=[...point];active=true;canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(active)locate(e);};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=stop;
high.onclick=()=>{stop();tool=tool==='milk'?'fine':'milk';high.setAttribute('aria-pressed',String(tool==='fine'));};
flow.oninput=()=>document.querySelector('output').value=flow.value+'%';
document.querySelector('#reset').onclick=()=>{stop();fluid.reset();elapsed=0;};
const push=document.querySelector('#push');
document.querySelector('#hold').onclick=()=>{fluid.reset();tool='milk';high.setAttribute('aria-pressed','false');point=[.5,.34];previous=[...point];demo={time:0,duration:2.3,origin:[...point],distance:0};active=true;elapsed=0;};
push.onclick=()=>{tool='milk';high.setAttribute('aria-pressed','false');previous=[...point];demo={time:0,duration:2.2,origin:[...point],distance:.14};active=true;};
function frame(now){requestAnimationFrame(frame);const dt=last?Math.min((now-last)/1000,.033):1/60;last=now;if(document.hidden){stop();return;}if(demo){demo.time=Math.min(demo.duration,demo.time+dt);point=[demo.origin[0],demo.origin[1]+demo.distance*demo.time/demo.duration];}
const wet=active&&Math.hypot(point[0]-.5,point[1]-.5)<.48;if(wet){elapsed+=dt;status.textContent=`${tool==='fine'?'高位收线':'正在注奶'} · ${elapsed.toFixed(1)} 秒`;}fluid.step(dt,{active:wet,point,delta:point.map((v,i)=>v-previous[i]),flow:Number(flow.value)/100,height:0,tool});previous=[...point];fluid.render();push.disabled=fluid.surfaceMilkMl<8;if(demo&&demo.time>=demo.duration)stop();}requestAnimationFrame(frame);
window.flowStudy={fluid,stop};
