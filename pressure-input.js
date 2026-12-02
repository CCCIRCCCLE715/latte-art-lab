// Pointer Events uses 0.5 for an active device without pressure hardware.
// A varying touch value establishes pressure support; pens report it directly.
export class PourPressure {
  constructor(){this.touchPressure=false;this.touchForce=false;}
  pointer(event){
    if(event.pointerType==='mouse')return 1;
    const p=Math.max(0,Math.min(1,event.pressure));
    if(event.pointerType==='pen')return p;
    if(p>0&&p!==.5)this.touchPressure=true;
    return this.touchPressure?p:1;
  }
  force(touch){
    const p=touch.force;
    if(p>0&&p<1&&p!==.5)this.touchForce=true;
    return this.touchForce?Math.max(0,Math.min(1,p)):null;
  }
}

export function bindPourInput(element,{start,move,end}){
  const pressure=new PourPressure();
  let pointerId=null,touchId=null;
  const release=()=>{if(pointerId===null)return;pointerId=null;touchId=null;end();};
  element.addEventListener('pointerdown',event=>{
    if(pointerId!==null||event.button!==0)return;
    if(start(event,pressure.pointer(event))===false)return;
    event.preventDefault();pointerId=event.pointerId;
    element.setPointerCapture(pointerId);
  });
  element.addEventListener('pointermove',event=>{
    if(event.pointerId===pointerId)move(event,pressure.pointer(event));
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(type,event=>{if(event.pointerId===pointerId)release();});
  // Older pressure-capable Safari devices expose force on Touch instead.
  element.addEventListener('touchstart',event=>{
    if(pointerId===null||touchId!==null)return;
    const touch=event.changedTouches[0];touchId=touch.identifier;
    const value=pressure.force(touch);if(value!==null)move(null,value);
  },{passive:true});
  const updateForce=event=>{
    if(pointerId===null)return;
    const touch=[...event.changedTouches].find(t=>t.identifier===touchId);
    if(!touch)return;
    const value=pressure.force(touch);if(value!==null)move(null,value);
  };
  element.addEventListener('touchforcechange',updateForce,{passive:true});
  element.addEventListener('touchmove',updateForce,{passive:true});
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});
}
