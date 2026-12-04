const referenceBase=(import.meta.env?.BASE_URL??'/')+'references/';
export const LEVELS=[
  {id:'heart',name:'爱心',difficulty:'入门',hint:'贴近液面聚拢奶泡，轻摆出两侧圆弧，再调高高度，沿中线收尾。',image:'heart-generated-v1.png',crop:[.089,.089,.78,.78]},
  {id:'wheat',name:'麦穗',difficulty:'进阶',hint:'左右小幅摆动并缓慢后退，铺出层叠叶片，最后沿中线收出叶柄。',image:'wheat-generated-v1.png',crop:[.094,.095,.788,.788]},
  {id:'swan',name:'白天鹅',difficulty:'挑战',hint:'中高度摆动铺底，沿内侧退拉翅膀。抬高沿羽尖收向靠杯心的翼根，小流量整理身体边界。低位拉弯颈，定点聚成头部，抬高收出尖嘴。',tutorial:'https://www.xiaohongshu.com/discovery/item/689bc3d0000000001d0093f8?source=webshare&xsec_token=ABIbkdCqTgdJYgulAXd0b5EC8zPKf8Ubo9aaQZR9tmu_A=&xsec_source=pc_share',image:'swan-fluid-v4.png',mask:'swan-fluid-v4-mask.json',crop:[0,0,1,1]}
];
export const PASS_SCORE=70;
export function referenceMarkup(level){
  if(level.id==='swan')return `<span class="reference-cup reference-simulation" role="img" aria-label="白天鹅拉花参考图"><img src="${referenceBase+level.image}" alt=""></span>`;
  return `<span class="reference-cup" role="img" aria-label="${level.name}拉花参考图"><img class="reference-art" src="${referenceBase+level.image}" alt=""></span>`;
}
const maskCache=new Map();
export async function referenceMask(level,size=64){
  const key=level.id+size;if(maskCache.has(key))return maskCache.get(key);
  if(level.mask){
    const response=await fetch(referenceBase+level.mask);if(!response.ok)throw new Error('参考轮廓加载失败');
    const source=await response.json();
    const mask=Uint8Array.from({length:size*size},(_,i)=>source.data[Math.floor(Math.floor(i/size)*source.size/size)*source.size+Math.floor((i%size)*source.size/size)]);
    maskCache.set(key,mask);return mask;
  }
  const image=new Image();image.src=referenceBase+level.image;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),[x,y,w,h]=level.crop;
  ctx.drawImage(image,x*image.naturalWidth,y*image.naturalHeight,w*image.naturalWidth,h*image.naturalHeight,0,0,size,size);
  const rgba=ctx.getImageData(0,0,size,size).data;
  const mask=Uint8Array.from({length:size*size},(_,i)=>{
    const r=rgba[i*4],g=rgba[i*4+1],b=rgba[i*4+2];
    return Math.hypot((i%size+.5)/size-.5,(Math.floor(i/size)+.5)/size-.5)<.465&&g>145&&b/r>.75?1:0;
  });
  // Ignore isolated specular highlights, keeping the connected milk pattern.
  const seen=new Uint8Array(mask.length);
  for(let i=0;i<mask.length;i++)if(mask[i]&&!seen[i]){
    const pixels=[i];seen[i]=1;
    for(let j=0;j<pixels.length;j++){
      const at=pixels[j],px=at%size,py=Math.floor(at/size);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const nx=px+dx,ny=py+dy,n=ny*size+nx;
        if(nx>=0&&nx<size&&ny>=0&&ny<size&&mask[n]&&!seen[n]){seen[n]=1;pixels.push(n);}
      }
    }
    if(pixels.length<4)for(const at of pixels)mask[at]=0;
  }
  maskCache.set(key,mask);return mask;
}
export class LevelProgress {
  constructor(saved={}){
    this.best=LEVELS.map((_,i)=>Number.isFinite(saved.best?.[i])?Math.max(0,Math.min(100,saved.best[i])):0);
    this.current=Number.isInteger(saved.current)?Math.max(0,Math.min(this.unlocked,saved.current)):0;
  }
  get unlocked(){let i=0;while(i<LEVELS.length-1&&this.best[i]>=PASS_SCORE)i++;return i;}
  select(index){if(!Number.isInteger(index)||index<0||index>this.unlocked)return false;this.current=index;return true;}
  record(score){this.best[this.current]=Math.max(this.best[this.current],score);return score>=PASS_SCORE;}
  next(){return this.best[this.current]>=PASS_SCORE&&this.current<LEVELS.length-1?this.select(this.current+1):false;}
  snapshot(){return {best:[...this.best],current:this.current};}
}
