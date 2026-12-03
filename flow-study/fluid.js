import {returnTarget} from './return-response.js';
// Stable-fluids passes adapted from Pavel Dobryakov's MIT-licensed WebGL Fluid
// Simulation. See public/LICENSE-WebGL-Fluid.txt. Circular boundaries,
// surface-source transport, bounded MacCormack dye and coffee shading are local.
export const MILK_FLOW_SCALE = .92;
// About one fifth of the visible cup radius, including its ceramic wall.
export const HIGH_INFLUENCE_RADIUS = .12;

export class CoffeeFluid {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', {alpha:false,antialias:false,preserveDrawingBuffer:true});
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('这台设备暂不支持浮点流体运算。请用开启硬件加速的 Chrome、Edge 或 Safari 打开。');
    this.n=160; this.d=640;
    const vertex=`#version 300 es
    precision highp float; out vec2 uv;
    void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
    const common=`#version 300 es
    precision highp float; precision highp sampler2D;
    in vec2 uv; out vec4 frag;
    uniform sampler2D field, velocity, pressure, divergence, original, backward, ageField;
    uniform float dt, decay, radius, amount, source, height, viscosity, jet, fill, advance;
    uniform vec2 point, flowPoint, motion, previousPoint;
    uniform float pourPhase, returnStrength;
    const float R=.496;
    bool inside(vec2 p){return distance(p,vec2(.5))<R;}
    vec2 wall(vec2 p){vec2 q=p-.5;return .5+q*min(1.,.493/max(length(q),.00001));}
    vec4 sampleLinear(sampler2D s,vec2 p){vec2 size=vec2(textureSize(s,0));vec2 q=wall(p)*size-.5;vec2 i=floor(q),f=fract(q);return mix(mix(texture(s,(i+.5)/size),texture(s,(i+vec2(1.5,.5))/size),f.x),mix(texture(s,(i+vec2(.5,1.5))/size),texture(s,(i+1.5)/size),f.x),f.y);}
    vec2 surfaceVelocity(vec2 p){
      vec2 v=sampleLinear(velocity,p).xy;
      vec2 q=p-flowPoint;float r2=dot(q,q);
      vec2 contact=p-point;
      float distance2=dot(contact,contact);
      v+=source*contact/(distance2+radius*radius)*exp(-distance2/.118);
      // A broad discharge carries the body and shoulders together. Keep
      // the inlet's narrow recirculation separate from this bulk transport
      // so it cannot stretch the leading centre into a nose.
      v+=jet*.24*vec2(0.,exp(-distance2/.25));
      vec2 localWake=q-vec2(0.,.045);
      float localSide=localWake.x/.054;
      float fade=clamp((q.y-.02)/.10,0.,1.);
      float gate=1.-fade*fade*(3.-2.*fade);
      float gateSlope=-6.*fade*(1.-fade)/.10;
      float inletEnvelope=exp(-.5*(localSide*localSide+pow(localWake.y/.090,2.)));
      // Differentiate the tapered streamfunction, including its taper.
      // Multiplying velocity by a gate alone compresses the shoulders.
      vec2 inletReturn=vec2(localWake.x*(localWake.y/(.090*.090)*gate-gateSlope),
        (1.-localSide*localSide)*gate);
      v+=jet*.60*returnStrength*inletEnvelope*inletReturn;
      vec2 n=normalize(p-.5+vec2(.00001));
      // Approach the wall gradually instead of pushing the foam hard into it.
      float outward=max(dot(v,n),0.);
      v-=n*outward*.98*smoothstep(.38,.455,length(p-.5));
      v-=n*dot(v,n)*smoothstep(.472,R,length(p-.5));return v;
    }
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float softNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float pressureAt(vec2 p,float c){return inside(p)?texture(pressure,p).r:c;}
    `;
    const shaders={
      copy:`frag=texture(field,uv);`,
      viscous:`vec2 e=1./vec2(textureSize(field,0));vec2 sum=sampleLinear(field,uv+vec2(e.x,0)).xy+sampleLinear(field,uv-vec2(e.x,0)).xy+sampleLinear(field,uv+vec2(0,e.y)).xy+sampleLinear(field,uv-vec2(0,e.y)).xy;float a=dt*viscosity/(e.x*e.x);frag=inside(uv)?vec4((texture(original,uv).xy+a*sum)/(1.+4.*a),0.,1.):vec4(0.);`,
      init:`float cloud=.65*softNoise(uv*4.2+vec2(3.7,8.1))+.25*softNoise(uv*9.3)+.10*softNoise(uv*18.);frag=vec4(0.,0.,cloud,0.);`,
      clear:`frag=vec4(0.);`,
      advectVelocity:`vec2 v=sampleLinear(field,uv-dt*sampleLinear(velocity,uv).xy).xy*exp(-decay*dt);vec2 n=normalize(uv-.5+vec2(.00001));v-=n*dot(v,n)*smoothstep(.46,R,length(uv-.5));frag=inside(uv)?vec4(v,0.,1.):vec4(0.);`,
      settle:`vec2 v=surfaceVelocity(uv)*.90;
      v*=min(1.,.100/max(length(v),.00001))*amount;
      frag=inside(uv)?vec4(v,0.,1.):vec4(0.);`,
      force:`vec2 q=uv-point;float w=exp(-dot(q,q)/(radius*radius*3.));vec2 v=texture(field,uv).xy+motion*w;frag=inside(uv)?vec4(clamp(v,vec2(-.8),vec2(.8)),0.,1.):vec4(0.);`,
      div:`vec2 e=1./vec2(textureSize(velocity,0));vec2 c=texture(velocity,uv).xy;float l=inside(uv-vec2(e.x,0))?texture(velocity,uv-vec2(e.x,0)).x:-c.x;float r=inside(uv+vec2(e.x,0))?texture(velocity,uv+vec2(e.x,0)).x:-c.x;float b=inside(uv-vec2(0,e.y))?texture(velocity,uv-vec2(0,e.y)).y:-c.y;float t=inside(uv+vec2(0,e.y))?texture(velocity,uv+vec2(0,e.y)).y:-c.y;frag=vec4(.5*e.x*(r-l+t-b),0.,0.,1.);`,
      pressure:`vec2 e=1./vec2(textureSize(pressure,0));float c=texture(pressure,uv).r;float l=pressureAt(uv-vec2(e.x,0),c),r=pressureAt(uv+vec2(e.x,0),c),b=pressureAt(uv-vec2(0,e.y),c),t=pressureAt(uv+vec2(0,e.y),c);frag=inside(uv)?vec4((l+r+b+t-texture(divergence,uv).r)*.25,0.,0.,1.):vec4(0.);`,
      project:`vec2 e=1./vec2(textureSize(pressure,0));float c=texture(pressure,uv).r;vec2 v=texture(velocity,uv).xy-.5/e.x*vec2(pressureAt(uv+vec2(e.x,0),c)-pressureAt(uv-vec2(e.x,0),c),pressureAt(uv+vec2(0,e.y),c)-pressureAt(uv-vec2(0,e.y),c));vec2 n=normalize(uv-.5+vec2(.00001));v-=n*dot(v,n)*smoothstep(.478,R,length(uv-.5));frag=inside(uv)?vec4(v,0.,1.):vec4(0.);`,
      transport:`vec2 mid=uv-.5*dt*surfaceVelocity(uv);frag=sampleLinear(field,uv-dt*surfaceVelocity(mid));`,
      transportAge:`vec2 mid=uv-.5*dt*surfaceVelocity(uv);
      vec2 departure=wall(uv-dt*surfaceVelocity(mid));
      vec4 history=sampleLinear(field,departure);
      // Store accumulated material travel, not cursor travel or elapsed time.
      vec2 displacement=uv-departure;
      float traveled=length(displacement);
      history.g=min(.4,history.g+traveled);
      if(traveled>.00001)history.ba=displacement/traveled;
      frag=inside(uv)?history:vec4(0.);`,
      correct:`vec2 mid=uv-.5*dt*surfaceVelocity(uv);vec2 pos=wall(uv-dt*surfaceVelocity(mid));vec2 size=vec2(textureSize(original,0));vec2 p=(floor(pos*size-.5)+.5)/size;vec2 e=1./size;vec4 a=texture(original,p),b=texture(original,p+vec2(e.x,0)),c=texture(original,p+vec2(0,e.y)),d=texture(original,p+e);vec4 lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));frag=clamp(texture(field,uv)+.5*(texture(original,uv)-texture(backward,uv)),lo,hi);if(!inside(uv))frag=vec4(0.);`,
      highForce:`vec2 direction=motion/max(length(motion),.00001);
      vec2 across=vec2(-direction.y,direction.x);
      vec2 q=uv-(point+previousPoint)*.5;
      float along=dot(q,direction),side=dot(q,across);
      // The descending jet entrains the surface locally while its return
      // circulation takes place below the visible foam.
      // The exponential cross-section produces a cusp instead of a round nose.
      float lengthScale=radius*.85;
      float axial=exp(-along*along/(lengthScale*lengthScale));
      float coreWidth=radius*.50;
      float profile=exp(-abs(side)/coreWidth);
      // A narrow descending stream entrains both shoulders toward its wake.
      // Keep its return circulation below the surface, not in a visible
      // counter-vortex at the tip of the finishing stroke.
      float shoulder=-side/radius*.28*(1.-smoothstep(-lengthScale,0.,along));
      vec2 entrained=length(motion)*axial*profile*(direction+across*shoulder);
      vec2 v=texture(field,uv).xy;
      v=mix(v,entrained,1.-exp(-dt*65.));
      frag=inside(uv)?vec4(v,0.,1.):vec4(0.);`,
      confineHigh:`vec2 ab=point-previousPoint;
      float t=clamp(dot(uv-previousPoint,ab)/max(dot(ab,ab),.0000001),0.,1.);
      float distanceToStroke=length(uv-mix(previousPoint,point,t));
      // Confine residual velocity as well as the incoming jet, with a
      // smooth fade to zero outside the finishing stroke.
      float local=1.-smoothstep(radius*.58,radius,distanceToStroke);
      frag=vec4(texture(field,uv).xy*local,0.,1.);`,
      plunge:`vec4 c=texture(field,uv);vec2 ab=point-previousPoint;
      float t=clamp(dot(uv-previousPoint,ab)/max(dot(ab,ab),.0000001),0.,1.);
      vec2 q=uv-mix(previousPoint,point,t);
      // Protect displaced folds from visual fusion, without erasing a line
      // through the foam. Coffee enters through transport of existing liquid.
      c.a=max(c.a,exp(-dot(q,q)/(radius*radius)));
      frag=c;`,
      ageMilk:`vec4 c=texture(field,uv);float foam=texture(original,uv).r;
      // Age travels with the milk, not with the cursor or screen position.
      float age=foam>.015?min(c.r+dt,12.):0.;
      float traveled=foam>.015?c.g:0.;
      if(amount>0.){vec2 ab=point-previousPoint;
        float t=clamp(dot(uv-previousPoint,ab)/max(dot(ab,ab),.0000001),0.,1.);
        float w=1.-smoothstep(.60,1.10,length(uv-mix(previousPoint,point,t))/radius);
        float retained=1.-w*(1.-exp(-amount));
        age*=retained;traveled*=retained;}
      frag=vec4(age,traveled,foam>.015?c.ba:vec2(0.));`,
      softenTint:`vec2 e=1./vec2(textureSize(field,0));vec4 c=texture(field,uv);
      vec4 history=texture(ageField,uv);
      float mature=smoothstep(1.2,3.5,history.r);
      float pushed=smoothstep(.14,.30,history.g);
      vec2 direction=history.ba/max(length(history.ba),.00001);
      // Only the trailing edge of old, displaced foam releases a wake.
      // A fresh pour or stationary milk cannot create an all-round halo.
      float ahead=sampleLinear(field,uv+direction*e*2.).r;
      float behind=sampleLinear(field,uv-direction*e*2.).r;
      float trailing=smoothstep(.015,.22,ahead-behind);
      float thin=1.-smoothstep(.30,.85,c.r);
      float wake=mature*pushed*trailing*(1.-smoothstep(.05,.30,c.a));
      float dissolved=c.r*(1.-exp(-dt*.45*thin*wake));
      dissolved+=min(max(c.r-.80,0.),dt*.035*wake);
      // A wake has a finite tint budget; it cannot consume the whole band.
      dissolved=min(dissolved,max(0.,.10-c.g)/1.3);
      c.r-=dissolved;
      // No radial diffusion: tint stretches with the advected liquid field.
      c.g=min(1.,c.g+dissolved*1.3);
      frag=inside(uv)?c:vec4(0.);`,
      milk:`vec4 c=texture(field,uv);vec2 ab=point-previousPoint;
      float t=clamp(dot(uv-previousPoint,ab)/max(dot(ab,ab),.0000001),0.,1.);
      float r=length(uv-mix(previousPoint,point,t))/radius;
      float w=exp(-r*r/2.);
      float fresh=w*(1.-exp(-amount));
      c.r+=(1.-c.r)*fresh;
      c.g*=1.-fresh;
      // Entrained crema varies gently within the incoming stream. Store it
      // in the transported concentration field, never in a screen-space mask.
      float entrained=.32+.36*softNoise(vec2(pourPhase*6.,3.4))
        +.12*softNoise(vec2(pourPhase*15.,7.8));
      c.b=mix(c.b,entrained,fresh*.70);
      frag=inside(uv)?c:vec4(0.);`,
      cocoa:`vec4 c=texture(field,uv);vec2 ab=point-previousPoint;
      float t=clamp(dot(uv-previousPoint,ab)/max(dot(ab,ab),.0000001),0.,1.);
      float r=length(uv-mix(previousPoint,point,t))/radius;
      float deposit=(1.-smoothstep(.60,1.10,r))*(1.-exp(-amount));
      // Coffee replaces surface foam and its milk tint; both still advect.
      c.r*=1.-deposit;c.g*=1.-deposit;
      // Reuse the coffee surface tone instead of adding a darker pigment.
      c.a=max(c.a,deposit);frag=inside(uv)?c:vec4(0.);`,
      display:`vec2 q=uv-.5;float r=length(q);vec4 c=sampleLinear(field,uv);
      // Only fuse faint coffee creases enclosed by foam on opposite sides.
      // Evaluate once while shading so continued pouring cannot erase layers.
      vec2 e=vec2(.008,0.);
      float enclosed=max(min(sampleLinear(field,uv-e).r,sampleLinear(field,uv+e).r),
        min(sampleLinear(field,uv-e.yx).r,sampleLinear(field,uv+e.yx).r));
      float fusion=smoothstep(.70,.95,enclosed)*smoothstep(.15,.45,c.r)
        *(1.-smoothstep(.05,.30,c.a));
      float foam=smoothstep(.16,mix(.92,.81,fusion),c.r);
      // Filter color concentrations only; the foam mask remains sharp.
      vec2 trace=vec2(1.5)/vec2(textureSize(field,0));
      vec4 neighbors=(sampleLinear(field,uv+vec2(trace.x,0))+sampleLinear(field,uv-vec2(trace.x,0))
        +sampleLinear(field,uv+vec2(0,trace.y))+sampleLinear(field,uv-vec2(0,trace.y)))*.25;
      float concentration=mix(c.g,neighbors.g,.35);
      float tint=1.-exp(-max(concentration,0.)*(2.7+fill*1.1));
      vec3 coffee=mix(vec3(.58,.31,.115),vec3(.80,.56,.32),tint);
      // Soft saturation emphasizes advected streaks without clipped contour
      // bands. Untouched coffee retains its original subtle variation.
      float contrast=c.g-neighbors.g;
      float streak=.085*contrast/(.06+abs(contrast));
      coffee+=vec3(.14,.09,.038)*(c.b-.5)*(1.+.65*tint)
        +vec3(.44,.35,.23)*streak;
      vec2 travelStep=vec2(2.)/vec2(textureSize(ageField,0));
      float nearbyTravel=(sampleLinear(ageField,uv+vec2(travelStep.x,0)).g+sampleLinear(ageField,uv-vec2(travelStep.x,0)).g
        +sampleLinear(ageField,uv+vec2(0,travelStep.y)).g+sampleLinear(ageField,uv-vec2(0,travelStep.y)).g)*.25;
      float traveled=mix(sampleLinear(ageField,uv).g,nearbyTravel,.25);
      // Coffee traces tint opaque milk without cutting holes in its shape.
      // These concentrations advect and stretch with the very same flow.
      float cremaTrace=smoothstep(.34,.68,mix(c.b,neighbors.b,.20));
      float mixed=.08+.07*smoothstep(0.,.40,traveled)+.05*cremaTrace;
      vec3 milk=mix(vec3(.955,.914,.820),coffee,mixed);
      vec3 color=mix(coffee,milk,foam);
      // A restrained meniscus reflection and soft contact shadow. No foam ring.
      vec2 normal=q/max(r,.001);
      float light=dot(normal,normalize(vec2(-.65,.76)));
      float lip=exp(-pow((r-.482)/.006,2.));
      float wallShadow=smoothstep(.478,.497,r);
      color+=vec3(.018,.015,.010)*lip*max(light,0.);
      color*=1.-wallShadow*(.18+.04*(1.-fill));
      frag=vec4(color,1.);`

    };
    this.programs={};
    const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
    const vs=compile(gl.VERTEX_SHADER,vertex);
    for(const [name,body] of Object.entries(shaders)){
      const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,compile(gl.FRAGMENT_SHADER,common+'void main(){'+body+'}'));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
      const uniforms={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const u=gl.getActiveUniform(p,i);uniforms[u.name]={location:gl.getUniformLocation(p,u.name),type:u.type};}this.programs[name]={p,uniforms};
    }
    this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');this.restBase=this.target(this.d);this.milkAge=this.pair(this.d);this.restAge=this.target(this.d);this.viscousBase=this.target(this.n);this.jetStrength=0;this.sourceStrength=0;this.sourcePoint=[.5,.5];this.vel=this.pair(this.n);this.p=this.pair(this.n);this.div=this.target(this.n);this.dye=this.pair(this.d);this.forward=this.target(this.d);this.back=this.target(this.d);this.reset();
  }
  target(n){const g=this.gl,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,n,n,0,g.RGBA,g.HALF_FLOAT,null);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw new Error('无法创建流体缓冲区');return {t,f,n};}
  pair(n){return {read:this.target(n),write:this.target(n),swap(){[this.read,this.write]=[this.write,this.read];}};}
  run(name,target,values={}){const g=this.gl,{p,uniforms}=this.programs[name];g.useProgram(p);let unit=0;for(const [key,u] of Object.entries(uniforms)){const v=values[key];if(v===undefined)continue;if(u.type===g.SAMPLER_2D){g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,v.t);g.uniform1i(u.location,unit++);}else if(u.type===g.FLOAT_VEC2)g.uniform2fv(u.location,v);else g.uniform1f(u.location,v);}g.bindFramebuffer(g.FRAMEBUFFER,target?.f??null);g.viewport(0,0,target?.n??this.canvas.width,target?.n??this.canvas.height);g.drawArrays(g.TRIANGLES,0,3);}
  reset(){this.surfaceMilkMl=0;this.returnStrength=0;this.highHoldTime=0;this.pourDuration=0;this.settleTime=0;this.fill=0;this.wasPouring=false;this.flowPoint=[.5,.5];this.jetStrength=0;this.sourceStrength=0;this.sourcePoint=[.5,.5];for(const pair of [this.vel,this.p,this.milkAge])for(const t of [pair.read,pair.write])this.run('clear',t);this.run('init',this.dye.read);this.run('init',this.dye.write);this.render();}
  step(dt,input){
    const pouring=input?.active;const tool=input?.tool??'milk';
    this.highHoldTime=pouring&&tool==='fine'?this.highHoldTime+dt:0;const h=input?.height??0;const liquid=tool==='milk'||tool==='cocoa';
    const flow=(input?.flow??.55)*(liquid?MILK_FLOW_SCALE*(tool==='cocoa'?.5:1):1);
    const radius=tool==='needle'?.009:tool==='fine'?.024:.033*Math.sqrt(flow);
    if(!pouring){
      if(this.wasPouring){
        // Retain part of the moving surface momentum, without adding volume.
        this.run('settle',this.vel.write,{velocity:this.vel.read,point:this.sourcePoint,flowPoint:this.flowPoint,radius,returnStrength:this.returnStrength,source:0,jet:this.jetStrength*.70,advance:Math.max(this.sourceStrength,0)*.8*.90,amount:.18+.82*(1.-Math.exp(-this.pourDuration/.6))});this.vel.swap();
        this.run('copy',this.restBase,{field:this.dye.read});this.run('copy',this.restAge,{field:this.milkAge.read});this.settleTime=2.4;
      }
      this.sourceStrength=0;this.jetStrength=0;this.returnStrength=0;this.wasPouring=false;
      if(this.settleTime<=0){return;}
      this.settleTime=Math.max(0,this.settleTime-dt);
      // Integrate exponentially decaying forward momentum from the release
      // frame. Its bounded travel neither reverses nor repeatedly blurs foam.
      const elapsed=2.4-this.settleTime;
      const travel=(1.-Math.exp(-2.1*elapsed))/2.1*(this.reducedMotion.matches?.35:1.);
      this.run('transport',this.dye.write,{field:this.restBase,velocity:this.vel.read,point:this.sourcePoint,flowPoint:this.flowPoint,radius:.04,source:0,jet:0,advance:0,dt:travel});this.dye.swap();
      // The release frame is resampled each time, so age by elapsed time
      // here rather than accumulating the same interval repeatedly.
      this.run('transportAge',this.milkAge.write,{field:this.restAge,velocity:this.vel.read,point:this.sourcePoint,flowPoint:this.flowPoint,radius:.04,source:0,jet:0,advance:0,dt:travel});this.milkAge.swap();
      this.ageAndSoften(elapsed,{},travel);
      if(this.settleTime===0)this.run('clear',this.vel.read);
      return;
    }else this.settleTime=0;
    if(liquid)this.surfaceMilkMl+=flow*12*dt;
    const targetReturn=liquid?returnTarget(input.delta[0]/dt,input.delta[1]/dt,this.surfaceMilkMl):0;
    this.returnStrength+=(targetReturn-this.returnStrength)*(1.-Math.exp(-dt/.12));
    this.pourDuration=this.wasPouring?this.pourDuration+dt:dt;
    this.run('advectVelocity',this.vel.write,{field:this.vel.read,velocity:this.vel.read,dt,decay:pouring?7.5:9.});this.vel.swap();
    if(pouring&&tool==='fine'){
      const speed=input.delta.map(v=>v/dt),length=Math.hypot(...speed);
      // A quick stroke gently catches both shoulders. Holding builds pull
      // smoothly, without widening the influence region or adding foam.
      const held=Math.min(1,Math.max(0,(this.highHoldTime-.25)/.95));
      const pull=.90+.16*held*held*(3-2*held);
      const strength=pull*flow*Math.min(1.,1.2/Math.max(length,.0001));
      this.run('highForce',this.vel.write,{field:this.vel.read,point:input.point,previousPoint:input.point.map((v,i)=>v-input.delta[i]),radius:.075,dt,motion:speed.map(v=>v*strength)});this.vel.swap();
    }else if(pouring){const drag=tool==='needle'?12:0;this.run('force',this.vel.write,{field:this.vel.read,point:input.point,radius:tool==='needle'?.018:radius,motion:input.delta.map(v=>Math.max(-.06,Math.min(.06,v*drag)))});this.vel.swap();}
    // Implicit velocity diffusion models viscosity without blurring the milk field.
    this.run('copy',this.viscousBase,{field:this.vel.read});
    for(let i=0;i<6;i++){this.run('viscous',this.vel.write,{field:this.vel.read,original:this.viscousBase,dt,viscosity:tool==='fine'?.00006:.0007});this.vel.swap();}
    if(tool!=='fine'){
    this.run('div',this.div,{velocity:this.vel.read});this.run('clear',this.p.read);
    for(let i=0;i<24;i++){this.run('pressure',this.p.write,{pressure:this.p.read,divergence:this.div});this.p.swap();}
    this.run('project',this.vel.write,{pressure:this.p.read,velocity:this.vel.read});this.vel.swap();
    }
    if(tool==='fine'){this.run('confineHigh',this.vel.write,{field:this.vel.read,point:input.point,previousPoint:input.point.map((v,i)=>v-input.delta[i]),radius:HIGH_INFLUENCE_RADIUS});this.vel.swap();}
    // Surface deposition is a 2.5D source: added milk displaces existing surface
    // material; it cannot be represented by a strictly divergence-free 2D field.
    const targetSource=pouring&&tool!=='needle'?(tool==='fine'?0:.0245)*flow*(1.-h*.85):0;
    if(tool==='fine')this.sourceStrength=Math.min(this.sourceStrength,targetSource);
    this.sourceStrength+=(targetSource-this.sourceStrength)*(1.-Math.exp(-dt/.12));
    if(pouring){
      this.sourcePoint=[...input.point];
      if(!this.wasPouring&&this.jetStrength<.001)this.flowPoint=[...input.point];
      this.flowPoint=[...input.point];
    }
    this.wasPouring=pouring;
    const targetJet=pouring&&liquid?(.20+.345*Math.sqrt(flow))*flow/(flow+.083)*(1.-h*.65):0;
    if(tool==='fine')this.jetStrength=0;
    this.jetStrength+=(targetJet-this.jetStrength)*(1.-Math.exp(-dt/(pouring?.035:1.15)));
    const source=this.sourceStrength;
    const args={returnStrength:this.returnStrength,velocity:this.vel.read,point:this.sourcePoint,flowPoint:this.flowPoint,radius:liquid?.033*Math.sqrt(flow):radius,source,jet:this.jetStrength,advance:liquid?Math.max(source,0)*.8:0,dt};
    this.run('transportAge',this.milkAge.write,{...args,field:this.milkAge.read});this.milkAge.swap();
    this.run('transport',this.forward,{...args,field:this.dye.read});
    this.run('transport',this.back,{...args,dt:-dt,field:this.forward});
    this.run('correct',this.dye.write,{...args,field:this.forward,original:this.dye.read,backward:this.back});this.dye.swap();
    if(pouring){
      const path={point:input.point,previousPoint:input.point.map((v,i)=>v-input.delta[i])};
      if(tool==='fine'){
        this.run('plunge',this.dye.write,{field:this.dye.read,...path,radius:.065});this.dye.swap();
      }
      if(tool==='milk'){
        this.run('milk',this.dye.write,{field:this.dye.read,pourPhase:this.pourDuration,...path,radius:radius*(1.-h*.5),amount:dt*45*Math.pow(1.-h,.9)});this.dye.swap();
      }
      if(tool==='cocoa'){
        this.run('cocoa',this.dye.write,{field:this.dye.read,...path,radius:radius*(1.-h*.5),amount:dt*45*Math.pow(1.-h,.9)});this.dye.swap();
      }

    }
    this.ageAndSoften(dt,tool==='milk'?{point:input.point,previousPoint:input.point.map((v,i)=>v-input.delta[i]),radius:radius*(1.-h*.5),amount:dt*45*Math.pow(1.-h,.9)}:{});
  }
  ageAndSoften(dt,deposit={},wakeTime=dt){
    this.run('ageMilk',this.milkAge.write,{field:this.milkAge.read,original:this.dye.read,dt,amount:0,...deposit});this.milkAge.swap();
    this.run('softenTint',this.dye.write,{field:this.dye.read,ageField:this.milkAge.read,dt:wakeTime});this.dye.swap();
  }
  render(){this.run('display',null,{field:this.dye.read,ageField:this.milkAge.read,fill:this.fill});}
  readMilk(){const g=this.gl,a=new Float32Array(this.d*this.d*4);g.bindFramebuffer(g.FRAMEBUFFER,this.dye.read.f);g.readPixels(0,0,this.d,this.d,g.RGBA,g.FLOAT,a);return a;}
  metrics(){const a=this.readMilk(),n=this.d;let total=0,white=0,difference=0;for(let y=0;y<n;y+=3)for(let x=0;x<n;x+=3){if(Math.hypot(x/n-.5,y/n-.5)>.48)continue;const l=Math.min(1,Math.max(0,a[(y*n+x)*4]));const r=Math.min(1,Math.max(0,a[(y*n+(n-1-x))*4]));total++;white+=l;difference+=Math.abs(l-r);}const coverage=white/total;const symmetry=white>1?Math.max(0,1-difference/(white*2)):0;const balance=Math.max(0,1-Math.abs(coverage-.35)/.35);return {coverage,symmetry,score:Math.round(100*(.65*symmetry+.35*balance)*Math.min(1,coverage/.12))};}
}
