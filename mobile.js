import './main.js';
import {LEVELS,referenceMarkup} from './levels.js';
const $=id=>document.getElementById(id);
const app=document.createElement('div');app.className='phone-game';
app.innerHTML=`<nav class="phone-header"><button class="reference-thumb" id="phone-help" aria-label="放大本关参考图"><span id="level-thumbnail"></span><span class="reference-label">参考图</span></button><button id="level-picker" aria-label="选择关卡"><h1 id="level-name">爱心</h1><small id="level-number">第 1 / 3 关⌄</small></button><button class="done" id="phone-done"><i class="metal-button"><span>✓</span></i>完成</button></nav><div id="cup-slot"><svg class="rotate-hint" viewBox="0 0 100 100" aria-hidden="true"><path d="M8.3 27 A46 46 0 0 0 8.3 73"/><path class="rotate-arrowhead" d="M8.3 27 L8.5 31 L4.8 29 Z M8.3 73 L8.5 69 L4.8 71 Z"/></svg></div><div class="pour-status"><i></i><span id="phone-status">准备好了</span></div><div class="phone-bottom"><button id="high-mode" aria-pressed="false"><i class="button-light" aria-hidden="true"></i><strong>High</strong></button><button id="hold-pour" aria-pressed="false"><i class="button-light" aria-hidden="true"></i><span>可可笔</span></button><button id="phone-reset" class="reset-control" aria-label="重试"><i class="button-light" aria-hidden="true"></i><span>重试</span></button></div><p class="phone-instruction">长按杯面注奶 · 轻移铺花 · High 牵动纹路</p>`;
document.body.prepend(app);$('cup-slot').append(document.querySelector('.cup-area'));
$('phone-help').onclick=()=>openDialog('reference-dialog');$('phone-done').onclick=()=>$('finish').click();let resetLightTimer;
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
  $('phone-status').textContent=state.finished?(state.result?.passed?'已通关':'再练一杯'):state.paused?'已暂停':state.tool==='cocoa'?(pouring?'描绘中':'可可笔已就绪'):state.used>=180?'牛奶已用完':pouring?'注奶中':state.used>0?'停流中':'准备好了';
}
selectTool('milk');
setInterval(syncPour,120);

const dialogs=document.createElement('div');
dialogs.innerHTML=`<dialog id="reference-dialog" aria-labelledby="reference-title"><button class="close" aria-label="关闭参考图">×</button><p class="eyebrow">本关参考</p><h2 id="reference-title"></h2><div id="reference-large" class="reference-large"></div><p id="reference-hint"></p><button id="reference-close" class="primary">开始练习</button><button id="reference-help" class="text-button">查看玩法</button></dialog><dialog id="level-dialog" aria-labelledby="levels-title"><button class="close" aria-label="关闭关卡选择">×</button><p class="eyebrow">从第一杯开始</p><h2 id="levels-title">拉花练习</h2><p class="level-rule">匹配度达到 70%，解锁下一关。</p><div id="level-list"></div></dialog>`;
document.body.append(dialogs);
function openDialog(id){window.latte.pause();$(id).showModal();}
for(const dialog of dialogs.querySelectorAll('dialog')){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))window.latte.resume();});
}
$('level-picker').onclick=()=>openDialog('level-dialog');
$('reference-close').onclick=()=>$('reference-dialog').close();
$('reference-help').onclick=()=>{$('reference-dialog').close();$('help').click();};
function renderLevel(){
  const state=window.latte.state,level=LEVELS[state.levelIndex];
  $('level-name').textContent=level.name;
  $('level-number').textContent=`第 ${state.levelIndex+1} / ${LEVELS.length} 关⌄`;
  $('level-thumbnail').innerHTML=$('reference-large').innerHTML=referenceMarkup(level);
  $('reference-title').textContent=level.name;
  $('reference-hint').textContent=level.hint;
  $('level-list').innerHTML=LEVELS.map((item,index)=>`<button class="level-card" data-level="${index}" ${index>state.unlocked?'disabled':''} aria-current="${index===state.levelIndex?'step':'false'}">${referenceMarkup(item)}<span class="level-copy"><strong>${index+1}. ${item.name}</strong><small>${item.difficulty} · ${index>state.unlocked?'通过上一关后解锁':state.bestScores[index]>0?'最佳 '+state.bestScores[index].toFixed(1)+'%':'尚未完成'}</small></span><b aria-hidden="true">${index>state.unlocked?'⌑':state.bestScores[index]>=70?'✓':'›'}</b></button>`).join('');
  $('level-list').querySelectorAll('button').forEach(button=>button.onclick=()=>{window.latte.selectLevel(Number(button.dataset.level));$('level-dialog').close();});
}
window.addEventListener('latte-level-change',renderLevel);
renderLevel();
