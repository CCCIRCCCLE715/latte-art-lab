export function angleDelta(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}

// Screen y points down; the fluid texture y points up.
export function cupPoint(x,y,cx,cy,diameter,angle){
  const dx=(x-cx)/diameter,dy=(y-cy)/diameter,c=Math.cos(angle),s=Math.sin(angle);
  return [.5+dx*c+dy*s,.5+dx*s-dy*c];
}

export function rotateMask(mask,size,angle){
  const rotated=new Uint8Array(mask.length),c=Math.cos(angle),s=Math.sin(angle),mid=(size-1)/2;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=x-mid,dy=y-mid,sx=Math.round(mid+dx*c+dy*s),sy=Math.round(mid-dx*s+dy*c);
    if(sx>=0&&sx<size&&sy>=0&&sy<size)rotated[y*size+x]=mask[sy*size+sx];
  }
  return rotated;
}

// Screen-relative landing point, with a gradual cushion near the liquid edge.
export function remoteLanding(x,y){
 // Keep small texture strokes unchanged; ease into the middle-third side boundaries.
 const rawX=x*.0046,freeWidth=.12,buffer=1/6-freeWidth;
 const dx=Math.abs(rawX)<=freeWidth?rawX:Math.sign(rawX)*(freeWidth+buffer*(1-Math.exp(-(Math.abs(rawX)-freeWidth)/buffer)));
 const dy=.25-Math.max(0,y)*.0071,radius=Math.hypot(dx,dy);
 const softened=radius<=.36?radius:.36+.11*(1-Math.exp(-(radius-.36)/.11));
 const scale=radius>0?softened/radius:1;
 return [.5+dx*scale,.5+dy*scale];
}
