export function heightProfile(height,tool='milk'){
  const index=tool==='cocoa'?0:Math.round(Math.max(0,Math.min(1,height))*2);
  const h=[0,.4,1][index];
  const cut=tool==='fine'||index===2?1:0;
  return {height:h,cut,surface:1-cut,texture:index===1?1:0};
}
