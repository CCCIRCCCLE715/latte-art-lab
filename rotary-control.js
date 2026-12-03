// A metal dial with discrete settings, advanced one stop per activation.
export function bindDialClick(dial,input,format,stops){
  const name=dial.getAttribute('aria-label');
  const sync=()=>{
    const index=stops.indexOf(Number(input.value)),label=format(Number(input.value));
    dial.style.setProperty('--dial-angle',(-135+index/(stops.length-1)*270)+'deg');
    dial.querySelector('output').textContent=label;
    dial.setAttribute('aria-label',`${name}：${label}，点击切换`);
  };
  const change=index=>{input.value=stops[index];input.dispatchEvent(new Event('input',{bubbles:true}));};
  input.addEventListener('input',sync);sync();
  dial.addEventListener('click',()=>change((stops.indexOf(Number(input.value))+1)%stops.length));
  dial.addEventListener('keydown',event=>{
    const direction={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[event.key];
    if(direction!==undefined||event.key==='Home'||event.key==='End'){
      event.preventDefault();
      const index=stops.indexOf(Number(input.value));
      change(event.key==='Home'?0:event.key==='End'?stops.length-1:Math.max(0,Math.min(stops.length-1,index+direction)));
    }
  });
}
