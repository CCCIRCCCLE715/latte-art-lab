import './phone-receiver.css';
const room=new URLSearchParams(location.search).get('room')||'localmotion2026';
const panel=document.createElement('section');panel.className='remote-panel';panel.innerHTML='<p id="remote-status">正在连接奶杯…</p><button id="remote-reset" type="button">重试</button>';
document.querySelector('.phone-game').append(panel);document.body.classList.add('phone-receiver');

const canvas=document.getElementById('fluid');canvas.style.pointerEvents='none';let received=0,wasPouring=false,lastState='';
const status=document.getElementById('remote-status'),ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/motion?room=${room}&role=receive`);
function stop(){window.latte.hold(false);wasPouring=false;}
function feedback(){if(ws.readyState!==1)return;const s=window.latte.state;const message={type:'cup-state',remaining:Math.max(0,180-s.used),pouring:s.latchedPour&&!s.paused&&!s.finished,flow:s.flowLimit*100,height:s.height*100};const serial=JSON.stringify(message);if(serial!==lastState){ws.send(serial);lastState=serial;}}
ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.type==='presence'){status.textContent=d.send?'奶杯已连接':'等待另一台手机打开奶杯';if(!d.send)stop();else{lastState='';feedback();}return;}if(d.type==='cup-retry'){document.getElementById('remote-reset').click();return;}if(d.type!=='motion')return;
 received=performance.now();if(d.tracking){const tool=d.tool||'milk';if(window.latte.state.tool!==tool){window.latte.selectTool(tool);wasPouring=false;}window.latte.remotePosition(d.x,d.y);window.latte.remoteControls(d.flow,d.height);}
 const pouring=d.tracking&&d.pouring&&!document.hidden&&!window.latte.state.finished&&!document.querySelector('dialog[open]');
 if(pouring!==wasPouring){window.latte.hold(pouring);wasPouring=pouring;}status.textContent=d.tracking?'移动奶杯调整落点 · 在奶杯端控制倒奶':'等待奶杯授权并校准';feedback();};
ws.onclose=()=>{stop();status.textContent='连接断开，请刷新页面';};ws.onerror=()=>{status.textContent='无法连接，请检查 WiFi 和证书';};
setInterval(()=>{if(performance.now()-received>600){stop();if(received)status.textContent='奶杯数据已暂停';}feedback();},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();feedback();}});
document.getElementById('remote-reset').onclick=()=>{stop();document.getElementById('phone-reset').click();received=0;if(ws.readyState===1)ws.send(JSON.stringify({type:'cup-reset'}));feedback();};
