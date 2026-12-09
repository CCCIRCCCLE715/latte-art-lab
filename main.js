const unlimitedMilk=false;
import {angleDelta,cupPoint,remoteLanding,rotateMask} from './cup-rotation.js';
import {bindPourInput} from './pressure-input.js';
import {CoffeeFluid,MILK_FLOW_SCALE} from './fluid.js';
import {heightProfile} from './pour-height.js';
import {wheatCase,WHEAT_CASE_DURATION} from './wheat-case.js';
import {WheatAssist,centerHeartPoint} from './wheat-assist.js';
import {TouchFinishGesture} from './touch-finish.js';
import {wheatPour,WHEAT_POUR_DURATION,wheatFill} from './wheat-pour.js';
import {swanCase,SWAN_CASE_DURATION} from './swan-case.js';
const cases={wheatPour:{sample:wheatPour,duration:WHEAT_POUR_DURATION,level:1},wheat:{sample:wheatCase,duration:WHEAT_CASE_DURATION,level:1},swan:{sample:swanCase,duration:SWAN_CASE_DURATION,level:2}};
let demoKind='wheat',practiceLevel=null,phoneSequence=false;
import {LEVELS,LevelProgress,referenceMask,referenceMarkup} from './levels.js';
import {foamMask,matchPattern} from './matching.js';
const $=id=>document.getElementById(id),canvas=$('fluid');
function savedProgress(){try{return JSON.parse(localStorage.getItem('latte-level-progress')||'{}')||{};}catch(error){console.warn('无法读取关卡进度',error);return {};}}
const progress=new LevelProgress(savedProgress());
let lastResult=null;
function saveProgress(){try{localStorage.setItem('latte-level-progress',JSON.stringify(progress.snapshot()));}catch(error){console.warn('关卡进度仅保留在当前页面',error);}}
function levelChanged(){window.dispatchEvent(new Event('latte-level-change'));}

let fluid;
try {fluid=new CoffeeFluid(canvas);} catch(error){$('error').hidden=false;$('error').textContent=error.message;throw error;}
let tool='milk',mode='levels',used=0,elapsed=0,started=false,finished=false,paused=false,demoTime=null,activePointer=null,lastTime=0,toastTimer;
let latchedPour=false,pressFlow=0,buttonFlow=0;
let simulationRemainder=0,sequencePrevious=[.5,.36];
const wheatAssist=new WheatAssist();
const touchFinish=new TouchFinishGesture();
const urlParams=new URLSearchParams(location.search);
const remoteMode=urlParams.get('remote')==='1';
const wheatAssistEnabled=urlParams.get('assist')==='wheat';
const heartCenterEnabled=urlParams.get('assist')==='heart'||(remoteMode&&urlParams.get('assist')!=='off'&&!wheatAssistEnabled);
if(remoteMode){if(wheatAssistEnabled){if(progress.unlocked>=1)progress.select(1);else practiceLevel=1;}else{practiceLevel=null;progress.select(0);}}
let wasPourActive=false,wasAssisted=false,lastStepPoint=[.5,.5];
let cupAngle=0,rotationPointer=null,lastRotationAngle=0;
const cupArea=document.querySelector('.cup-area');
const pointer={active:false,point:[.5,.5],previous:[.5,.5],delta:[0,0]};
const tips={cocoa:'按住杯面画线或点一下，添上咖啡色的小装饰。',milk:'在同一个位置稍作停留，奶泡会向外撑开。移动越慢，花瓣越饱满。',fine:'抬高后划过奶泡，牵动已有的纹路。',needle:'针尖只带动已有的奶泡，不加牛奶。穿过白色边缘，试着勾出一片花瓣。'};
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2400);}
function setTool(value){tool=value;canvas.setAttribute('aria-label',tool==='cocoa'?'咖啡液面，点按画咖啡色圆点，按住拖动画线；空格绘制':'咖啡液面，按住并拖动倒奶；键盘方向键移动，空格倒奶');document.querySelectorAll('[data-tool]').forEach(b=>{const active=b.dataset.tool===tool;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);});$('tool-tip').textContent=tips[tool];$('cursor').classList.toggle('needle',tool==='needle');}
function stop(){touchFinish.reset();latchedPour=false;pressFlow=0;buttonFlow=0;pointer.active=false;activePointer=null;$('cursor').classList.remove('pouring');}
function reset(){phoneSequence=false;stop();wheatAssist.reset();touchFinish.reset();wasPourActive=false;wasAssisted=false;lastStepPoint=[.5,.5];cupAngle=0;fluid.pourDirection=[0,1];cupArea.style.transform='rotate(0rad)';setTool('milk');lastResult=null;fluid.reset();used=0;elapsed=0;started=false;finished=false;demoTime=null;paused=false;if(practiceLevel!==null){const first=cases[demoKind].sample(0);$('flow').value=first.flow*100;$('height').value=first.height*100;for(const id of ['flow','height'])$(id).dispatchEvent(new Event('input',{bubbles:true}));}$('result').close();$('milk-used').textContent='0';$('milk-fill').style.transform='scaleX(0)';$('status').textContent='咖啡已就绪';$('timer').textContent=mode==='challenge'?'45.0 秒 · 第一滴开始计时':'慢慢来，不计时';$('demo').textContent='看一次手法 ▷';$('finish').disabled=false;$('live-dot').classList.remove('pouring');updateLevel();levelChanged();}
function cupGeometry(){const rect=canvas.parentElement.getBoundingClientRect();return {cx:(rect.left+rect.right)/2,cy:(rect.top+rect.bottom)/2,diameter:canvas.offsetWidth*(.74+.26*Math.pow(fluid.fill,.75))};}
function place(event){const {cx,cy,diameter}=cupGeometry();pointer.point=cupPoint(event.clientX,event.clientY,cx,cy,diameter,cupAngle);showCursor();}
// Capture only the ceramic rim; pouring continues to use the liquid surface.
cupArea.addEventListener('pointerdown',event=>{
  if(rotationPointer!==null||activePointer!==null||event.button!==0)return;
  const {cx,cy,diameter}=cupGeometry(),distance=Math.hypot(event.clientX-cx,event.clientY-cy);
  if(distance<diameter/2+5||distance>cupArea.offsetWidth*.48)return;
  event.preventDefault();event.stopImmediatePropagation();stop();demoTime=null;
  rotationPointer=event.pointerId;lastRotationAngle=Math.atan2(event.clientY-cy,event.clientX-cx);
  cupArea.setPointerCapture(event.pointerId);cupArea.classList.add('rotating');$('cursor').style.opacity='0';
},true);
cupArea.addEventListener('pointermove',event=>{
  if(event.pointerId!==rotationPointer)return;
  event.preventDefault();event.stopImmediatePropagation();const {cx,cy}=cupGeometry();
  const angle=Math.atan2(event.clientY-cy,event.clientX-cx);cupAngle+=angleDelta(lastRotationAngle,angle);lastRotationAngle=angle;
  cupArea.style.transform=`rotate(${cupAngle}rad)`;
  fluid.pourDirection=[-Math.sin(cupAngle),Math.cos(cupAngle)];
},true);
function endRotation(event){if(event.pointerId!==rotationPointer)return;event.stopImmediatePropagation();rotationPointer=null;cupArea.classList.remove('rotating');if(cupArea.hasPointerCapture(event.pointerId))cupArea.releasePointerCapture(event.pointerId);}
for(const type of ['pointerup','pointercancel','lostpointercapture'])cupArea.addEventListener(type,endRotation,true);

function updateLevel(){
  fluid.fill=unlimitedMilk?wheatFill(used):used/180;
  const scale=.74+.26*Math.pow(fluid.fill,.75);
  canvas.style.transform=`scale(${scale})`;
  canvas.parentElement.style.setProperty('--liquid-fill',fluid.fill);
}
function showCursor(point=pointer.point){const scale=.74+.26*Math.pow(fluid.fill,.75);$('cursor').style.left=(50+(point[0]-.5)*100*scale)+'%';$('cursor').style.top=(50+(.5-point[1])*100*scale)+'%';$('cursor').style.opacity='1';}
function inCup(){return Math.hypot(pointer.point[0]-.5,pointer.point[1]-.5)<.475;}
bindPourInput(canvas,{
  start(e,pressure){if(finished||paused)return false;demoTime=null;$('demo').textContent='看一次手法 ▷';place(e);if(!inCup())return false;activePointer=e.pointerId;pointer.active=true;pressFlow=pressure;pointer.previous=[...pointer.point];canvas.focus({preventScroll:true});$('cursor').classList.add('pouring');if(tool==='cocoa'){if(!started){started=true;elapsed=0;}fluid.step(1/120,{active:true,tool,flow:pressure*Number($('flow').value)/100,height:0,point:pointer.point,delta:[0,0]});fluid.render();}},
  move(e,pressure){if(e)place(e);pressFlow=pressure;},
  end(){pointer.active=false;pressFlow=0;activePointer=null;$('cursor').classList.remove('pouring');}
});
canvas.addEventListener('pointermove',e=>{if(activePointer===null&&e.pointerType==='mouse')place(e);});
canvas.addEventListener('pointerleave',()=>{if(!pointer.active)$('cursor').style.opacity='0';});
window.addEventListener('blur',()=>{stop();if(started&&!finished){paused=true;$('status').textContent='已暂停 · 点击杯面继续';}});
canvas.addEventListener('focus',()=>{if(paused&&!$('result').open&&!$('help-dialog').open)paused=false;});
canvas.addEventListener('pointerdown',()=>{if(paused&&!$('help-dialog').open&&!$('result').open){paused=false;toast('已继续');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();lastTime=0;}});
window.addEventListener('keydown',e=>{if(e.target.matches('input,button')||document.querySelector('dialog[open]'))return;if(['1','2','3'].includes(e.key))setTool({1:'milk',2:'fine',3:'needle'}[e.key]);if(document.activeElement!==canvas||finished)return;if(e.key===' '){e.preventDefault();if(!pointer.active){pointer.previous=[...pointer.point];pointer.active=true;pressFlow=1;}}if(e.key.startsWith('Arrow')){e.preventDefault();pointer.point[0]+=e.key==='ArrowLeft'?-.012:e.key==='ArrowRight'?.012:0;pointer.point[1]+=e.key==='ArrowDown'?-.012:e.key==='ArrowUp'?.012:0;pointer.point=pointer.point.map(v=>Math.max(.04,Math.min(.96,v)));showCursor();}});
window.addEventListener('keyup',e=>{if(e.key===' ')stop();});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$('flow').oninput=()=>{$('flow-value').textContent=+$('flow').value<40?'轻柔':+$('flow').value>75?'饱满':'适中';};
$('height').oninput=()=>{$('height-value').textContent=['低','中','高'][Math.round(+$('height').value/50)];};
for(const m of ['free','challenge'])$(m).onclick=()=>{mode=m;for(const name of ['free','challenge']){$(name).classList.toggle('selected',name===m);$(name).setAttribute('aria-pressed',name===m);}reset();};
$('reset').onclick=reset;$('result-again').onclick=reset;
$('help').onclick=()=>{stop();paused=true;$('help-dialog').showModal();};
$('help-dialog').addEventListener('close',()=>{paused=false;lastTime=0;});
document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelector('.close-help').onclick=()=>$('help-dialog').close();
async function complete(){
  if(finished)return;
  stop();demoTime=null;paused=true;$('finish').disabled=true;
  const level=LEVELS[practiceLevel??progress.current];
  let target;
  try{target=await referenceMask(level);}catch(error){paused=false;$('finish').disabled=false;toast('参考图未能加载，请稍后再试');console.error(error);return;}
  finished=true;fluid.render();
  const score=matchPattern(rotateMask(foamMask(fluid.readMilk(),fluid.d),64,cupAngle),target);
  const practice=practiceLevel!==null,passed=practice?score>=70:progress.record(score),allDone=!practice&&passed&&progress.current===LEVELS.length-1;
  lastResult={score,passed,practice,levelIndex:practiceLevel??progress.current};if(!practice)saveProgress();
  $('match-score').textContent=score.toFixed(1)+'%';
  $('match-label').textContent=practice?'图案匹配度 · 手法练习':'图案匹配度 · 70% 通关';
  $('result').dataset.passed=passed;
  $('result-title').textContent=practice?'手法练习完成':allDone?'三关全部完成':passed?level.name+' · 已通关':'再练一杯';
  $('result-description').textContent=practice?'对照参考看看形状和纹路。手法练习不计入通关成绩。':passed?(allDone?'爱心、麦穗和白天鹅，都留下了你的作品。':'已达到 70%，下一关已解锁。'):'匹配度达到 70% 即可通关，试着对照参考图调整轮廓。';
  $('result-reference').innerHTML=referenceMarkup(level);
  $('result-artwork').src=orientedArtwork().toDataURL('image/png');
  $('result-next').hidden=!passed||practice;$('result-next').textContent=progress.current===LEVELS.length-1?'再挑战爱心':'下一关 · '+LEVELS[progress.current+1].name;
  $('result').showModal();$('status').textContent=passed?'已通关':'本次未通关';$('finish').disabled=true;$('demo').textContent='看一次手法 ▷';levelChanged();
}
function selectLevel(index){if(!progress.select(index))return false;practiceLevel=null;saveProgress();reset();return true;}
function nextLevel(){if(!lastResult?.passed||lastResult.levelIndex!==progress.current)return false;return selectLevel(progress.current===LEVELS.length-1?0:progress.current+1);}
$('result-next').onclick=nextLevel;
$('finish').onclick=complete;
function orientedArtwork(){const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;const context=out.getContext('2d');context.translate(out.width/2,out.height/2);context.rotate(cupAngle);context.drawImage(canvas,-out.width/2,-out.height/2);return out;}
function save(){fluid.render();const out=document.createElement('canvas');out.width=1200;out.height=1400;const c=out.getContext('2d');c.fillStyle='#f4f0e8';c.fillRect(0,0,1200,1400);c.fillStyle='#364c3b';c.textAlign='center';c.font='30px "PingFang SC",sans-serif';c.fillText('一 杯 之 间',600,120);c.font='12px sans-serif';c.fillText('THE LITTLE LATTE LAB',600,150);c.shadowColor='#39352235';c.shadowBlur=45;c.shadowOffsetY=20;c.fillStyle='#fdfbf3';c.beginPath();c.arc(600,710,465,0,Math.PI*2);c.fill();c.shadowColor='transparent';c.save();c.beginPath();c.arc(600,710,420,0,Math.PI*2);c.clip();c.drawImage(orientedArtwork(),180,290,840,840);c.restore();c.fillStyle='#7c856d';c.font='18px "PingFang SC",sans-serif';c.fillText('一点点耐心，一杯自己的作品。',600,1240);c.font='12px sans-serif';c.fillText('MADE BY YOU · '+new Date().toLocaleDateString('zh-CN'),600,1280);out.toBlob(blob=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='一杯之间-我的拉花.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('这一杯已保存为图片');},'image/png');}
$('save').onclick=save;$('result-save').onclick=save;
function startExample(kind){
  demoKind=kind;practiceLevel=cases[kind].level;mode='free';
  $('free').classList.add('selected');$('challenge').classList.remove('selected');
  $('free').setAttribute('aria-pressed','true');$('challenge').setAttribute('aria-pressed','false');
  reset();const first=cases[kind].sample(0);setTool('milk');
  $('flow').value=first.flow*100;$('height').value=first.height*100;
  for(const id of ['flow','height'])$(id).dispatchEvent(new Event('input',{bubbles:true}));
  pointer.point=[...first.point];pointer.previous=[...pointer.point];demoTime=0;
  $('demo').textContent='停止手法展示 □';levelChanged();
}
$('demo').onclick=()=>{if(demoTime!==null){demoTime=null;stop();$('demo').textContent='看一次手法 ▷';return;}startExample(demoKind);};
function frame(time){requestAnimationFrame(frame);if(document.hidden){lastTime=0;simulationRemainder=0;return;}const rawDt=lastTime?(time-lastTime)/1000:1/60;lastTime=time;if(paused||finished||rotationPointer!==null){simulationRemainder=0;return;}
  // Transport the foam at a fixed frequency: 120 Hz displays must not resample
  // its fine coffee ribbons twice as often as 60 Hz displays.
  if(mode==='challenge'&&started)elapsed+=rawDt;
  simulationRemainder+=Math.min(rawDt,1/30);
  if(simulationRemainder+1e-8<1/60)return;
  const steps=1,dt=1/60;simulationRemainder=Math.min(Math.max(0,simulationRemainder-dt),dt);
  let flow=latchedPour?buttonFlow:pointer.active?pressFlow:0,height=+$('height').value/100,cutTaper=1;
  const sequenceTime=phoneSequence?demoTime:null;
  if(demoTime!==null){
    const sample=cases[demoKind].sample(demoTime);demoTime+=dt;
    if(sample){pointer.point=sample.point;pointer.active=sample.flow>0;flow=1;height=sample.height;cutTaper=sample.cutTaper??1;
      if(sample.rotation!==undefined){cupAngle=sample.rotation;cupArea.style.transform=`rotate(${cupAngle}rad)`;fluid.pourDirection=[-Math.sin(cupAngle),Math.cos(cupAngle)];}
      if(sample.flow>0&&Number($('flow').value)!==sample.flow*100){$('flow').value=sample.flow*100;$('flow').dispatchEvent(new Event('input',{bubbles:true}));}
      if(Number($('height').value)!==height*100){$('height').value=height*100;$('height').dispatchEvent(new Event('input',{bubbles:true}));}
    }else{if(demoKind==='swan'){cupAngle=Math.PI;cupArea.style.transform='rotate(180deg)';fluid.pourDirection=[0,-1];}demoTime=null;flow=0;stop();$('demo').textContent='看一次手法 ▷';$('status').textContent='试着亲手拉一杯';}
    showCursor();
  }
  flow*=Number($('flow').value)/100;
  if(!unlimitedMilk&&used>=180)latchedPour=false;
  const active=(latchedPour||pointer.active)&&(flow>0||tool==='needle')&&inCup()&&(unlimitedMilk||tool==='needle'||tool==='cocoa'||used<180);
  const levelId=LEVELS[practiceLevel??progress.current].id;
  if(active&&!started){started=true;elapsed=0;}
  $('live-dot').classList.toggle('pouring',active);
  if(mode==='challenge'&&started){$('timer').textContent=Math.max(0,45-elapsed).toFixed(1)+' 秒';if(elapsed>=45){complete();return;}}
  // Low-flow detail strokes and remote 30Hz motion need smooth 60Hz contact velocity.
  const start=pointer.previous,follow=active&&demoTime===null?(remoteMode?1-Math.exp(-dt/.032):tool==='milk'&&height===0&&flow<=.12?1-Math.exp(-dt/.045):1):1;
  const contact=pointer.point.map((v,i)=>start[i]+(v-start[i])*follow),delta=contact.map((v,i)=>(v-start[i])/steps);
  pointer.previous=contact;
  let lastGuided=null;
  for(let step=1;step<=steps;step++){
    if(sequenceTime!==null){
      const sample=wheatPour(sequenceTime+(step-1)/60),point=sample?.point??pointer.previous;
      const movement=point.map((v,i)=>v-sequencePrevious[i]);
      if(sample)fluid.pourDirection=sample.direction;
      if(active&&(tool==='milk'||tool==='fine'))used=Math.min(180,used+(1/60)*(sample?.simulationRate??1)*(3*heightProfile(height,tool).cut+18*MILK_FLOW_SCALE*heightProfile(height,tool).surface)*flow);
      fluid.step((sample?.simulationRate??1)/60,{active:!!sample,point,delta:movement,flow:sample?.flow??0,height:sample?.height??1,tool:'milk',cutTaper:sample?.cutTaper??1});
      sequencePrevious=[...point];
    }else{
      const rawPoint=start.map((v,i)=>v+delta[i]*step);
      const autoFinish=remoteMode?{triggered:false,height,flow}:touchFinish.update(1/60,{active,demo:demoTime!==null,tool,height,flow,delta,pourDirection:fluid.pourDirection,used});
      const guided=wheatAssist.step(1/60,{enabled:wheatAssistEnabled,levelId,active,demo:demoTime!==null,tool,point:rawPoint,flow:autoFinish.flow,height:autoFinish.height});
      lastGuided=guided;
      const heartCentered=!guided.assisted&&heartCenterEnabled&&levelId==='heart'&&active&&demoTime===null&&tool==='milk'&&heightProfile(guided.height,tool).cut===0;
      const stepPoint=heartCentered?centerHeartPoint(guided.point):guided.point;
      const guidedStep=guided.assisted||heartCentered;
      const stepDelta=guidedStep
        ?(!wasPourActive||!wasAssisted?[0,0]:[stepPoint[0]-lastStepPoint[0],stepPoint[1]-lastStepPoint[1]])
        :(!wasPourActive||wasAssisted?[0,0]:delta);
      const isRemoteHigh=remoteMode&&active&&tool==='milk'&&heightProfile(guided.height,tool).cut>0;
      const forwardDelta=stepDelta[0]*fluid.pourDirection[0]+stepDelta[1]*fluid.pourDirection[1];
      const isRemoteHighReturn=isRemoteHigh&&forwardDelta<-1e-4;
      const finalDelta=isRemoteHigh?[Math.max(0,forwardDelta)*fluid.pourDirection[0],Math.max(0,forwardDelta)*fluid.pourDirection[1]]:stepDelta;
      const stepActive=active&&!isRemoteHighReturn;
      if(stepActive&&(tool==='milk'||tool==='fine'))used=Math.min(180,used+(1/60)*(3*heightProfile(guided.height,tool).cut+18*MILK_FLOW_SCALE*heightProfile(guided.height,tool).surface)*guided.flow);
      fluid.step(1/60,{active:stepActive,point:stepPoint,delta:finalDelta,flow:guided.flow,height:guided.height,tool,cutTaper,highPull:demoTime===null?1.6:1,textureCarry:unlimitedMilk&&!phoneSequence});
      lastStepPoint=stepPoint;
      wasPourActive=active;
      wasAssisted=guidedStep;
    }
  }
  if(active){$('milk-used').textContent=Math.round(used);$('milk-fill').style.transform=`scaleX(${used/180})`;$('status').textContent=touchFinish.active?'高位收尾中':lastGuided?.assisted?'麦穗矫正 · '+lastGuided.stage:tool==='cocoa'?'可可笔描绘中':tool==='needle'?'针尖正在牵动奶泡':'奶泡正在铺开';}
  else if(started&&demoTime===null)$('status').textContent=used>=180?'牛奶用完了 · 可以用拉花针收尾':wheatAssistEnabled&&levelId==='wheat'&&wheatAssist.readyToFinish?'麦穗主体已完成 · 可抬高自由收尾':'松一口气，看看这一杯';
  updateLevel();if(active)showCursor(lastStepPoint);
  fluid.render();
}
function setToolIfNeeded(value){if(tool!==value)setTool(value);}
reset();requestAnimationFrame(frame);
// Read-only runtime observations used for checking the numerical simulation.
window.latte={startExample,stopExample:()=>{demoTime=null;stop();},selectLevel,nextLevel,pause:()=>{stop();paused=true;},resume:()=>{paused=false;lastTime=0;},selectTool:value=>{demoTime=null;stop();setTool(value);},hold:(active,pressure=1)=>{if(finished)return;if(active&&!unlimitedMilk&&used>=180)return;paused=false;latchedPour=active;buttonFlow=active?pressure:0;pointer.active=false;pointer.previous=[...pointer.point];},pressure:(value)=>{buttonFlow=value;},metrics:()=>fluid.metrics(),artworkMask:()=>rotateMask(foamMask(fluid.readMilk(),fluid.d),64,cupAngle),get state(){return {phoneSequence,point:[...pointer.point],height:Number($('height').value)/100,cupAngle,rotating:rotationPointer!==null,practice:practiceLevel!==null,levelIndex:practiceLevel??progress.current,unlocked:progress.unlocked,bestScores:[...progress.best],result:lastResult,tool,mode,used,elapsed,finished,paused,latchedPour,fill:used/180,flow:(latchedPour?buttonFlow:pointer.active?pressFlow:0)*Number($('flow').value)/100,flowLimit:Number($('flow').value)/100,demo:demoTime!==null,demoTime,demoStage:demoTime!==null?cases[demoKind].sample(Math.min(demoTime,cases[demoKind].duration-.001)).stage:null,assistEnabled:wheatAssistEnabled,assistActive:wheatAssist.active,assistStage:wheatAssist.stage,assistTime:wheatAssist.time,assistDone:wheatAssist.done,assistReadyToFinish:wheatAssistEnabled&&LEVELS[practiceLevel??progress.current].id==='wheat'&&wheatAssist.readyToFinish,autoFinishActive:touchFinish.active};}};

window.latte.remotePosition=(x,y)=>{
  const [screenX,screenY]=remoteLanding(x,y);
  pointer.point=cupPoint(screenX,screenY,.5,.5,1,cupAngle);
  if(!wasAssisted)showCursor();
};
window.latte.remoteControls=(flow,height)=>{
  for(const [id,value] of [['flow',flow],['height',height]])if(Number($(id).value)!==value){$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}));}
};
