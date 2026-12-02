export function foamMask(field,fieldSize,size=64){
  const out=new Uint8Array(size*size),step=fieldSize/size;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let sum=0,count=0;
    for(let j=Math.floor(y*step);j<Math.floor((y+1)*step);j++)for(let i=Math.floor(x*step);i<Math.floor((x+1)*step);i++){
      if(Math.hypot((i+.5)/fieldSize-.5,(j+.5)/fieldSize-.5)>=.49)continue;
      sum+=field[((fieldSize-1-j)*fieldSize+i)*4];count++;
    }
    out[y*size+x]=count&&sum/count>=.5?1:0;
  }
  return out;
}
function bounds(mask,size){
  let mass=0,xsum=0,ysum=0,left=size,right=0,top=size,bottom=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(mask[y*size+x]){mass++;xsum+=x;ysum+=y;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {mass,x:xsum/mass,y:ysum/mass,span:Math.max(right-left+1,bottom-top+1)};
}
// Compare foreground overlap only; empty coffee background never earns points.
// Permit modest shifts, scale changes and rotation, while keeping shape gaps.
export function matchPattern(actual,target,size=64){
  const a=bounds(actual,size),b=bounds(target,size);
  if(a.mass<8||!b.mass)return 0;
  const baseScale=Math.max(.75,Math.min(1.33,b.span/a.span));
  let best=0;
  for(const scale of [baseScale*.94,baseScale,baseScale*1.06])for(const degrees of [-15,-7.5,0,7.5,15]){
    const angle=degrees*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
    for(const dx of [-2,0,2])for(const dy of [-2,0,2]){
      let intersection=0,union=0;
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const px=(x-b.x-dx)/scale,py=(y-b.y-dy)/scale;
        const sx=Math.round(cos*px+sin*py+a.x),sy=Math.round(-sin*px+cos*py+a.y);
        const value=sx>=0&&sx<size&&sy>=0&&sy<size?actual[sy*size+sx]:0,goal=target[y*size+x];
        intersection+=value&&goal?1:0;union+=value||goal?1:0;
      }
      best=Math.max(best,union?intersection/union:0);
    }
  }
  const areaPenalty=Math.min(1,a.mass/(b.mass*.35));
  return Math.floor(best*areaPenalty*1000)/10;
}
