import './main.js';
const $=id=>document.getElementById(id);
const app=document.createElement('div');app.className='phone-game';
app.innerHTML=`<nav class="phone-header"><button class="metal-button" id="phone-help" aria-label="玩法说明"><span>‹</span></button><h1>羽叶</h1><button class="done" id="phone-done"><i class="metal-button"><span>✓</span></i>完成</button></nav><div id="cup-slot"></div><div class="pour-status"><i></i><span id="phone-status">准备好了</span></div><div class="phone-bottom"><button id="high-mode" aria-pressed="false"><i class="button-light" aria-hidden="true"></i><strong>High</strong></button><button id="hold-pour" aria-pressed="false"><i class="button-light" aria-hidden="true"></i><span>可可笔</span></button><button id="phone-reset" class="reset-control" aria-label="重试"><i class="button-light" aria-hidden="true"></i><span>重试</span></button></div><p class="phone-instruction">长按杯面注奶 · 轻移铺花 · High 牵动纹路</p>`;
document.body.prepend(app);$('cup-slot').append(document.querySelector('.cup-area'));
$('phone-help').onclick=()=>$('help').click();$('phone-done').onclick=()=>$('finish').click();let resetLightTimer;
$('phone-reset').onclick=()=>{$('reset').click();selectTool('milk');syncPour();$('phone-reset').classList.add('activated');clearTimeout(resetLightTimer);resetLightTimer=setTimeout(()=>$('phone-reset').classList.remove('activated'),400);};
const high=$('high-mode'),cocoa=$('hold-pour');
function selectTool(tool){window.latte.selectTool(tool);$('flow').value=100;$('height').value=0;syncPour();}
high.onclick=()=>selectTool(window.latte.state.tool==='fine'?'milk':'fine');
cocoa.onclick=()=>selectTool(window.latte.state.tool==='cocoa'?'milk':'cocoa');
function syncPour(){
  const state=window.latte.state,pouring=state.flow>0;
  high.setAttribute('aria-pressed',state.tool==='fine');
  cocoa.setAttribute('aria-pressed',state.tool==='cocoa');
  high.disabled=cocoa.disabled=state.finished;
  app.classList.toggle('pouring',pouring);
  document.querySelector('.phone-instruction').textContent=state.tool==='cocoa'?'点按画点 · 拖动画线 · 再点可可笔恢复注奶':'长按杯面注奶 · 轻移铺花 · High 牵动纹路';
  $('phone-status').textContent=state.finished?'已完成':state.paused?'已暂停':state.tool==='cocoa'?(pouring?'描绘中':'可可笔已就绪'):state.used>=180?'牛奶已用完':pouring?'注奶中':state.used>0?'停流中':'准备好了';
}
selectTool('milk');
setInterval(syncPour,120);
