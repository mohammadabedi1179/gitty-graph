// WebGL2: threads and commits accumulate light, then bloom, then are printed on night or paper.
const canvas=document.getElementById('gl'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const SWAY=`vec2 sway(vec2 p,float o,float t){float k=.013*smoothstep(.004,.16,abs(o)),e=.05*max(0.,abs(o)-.3);return p+k*vec2(sin(p.y*5.+t*.55+p.x*2.),cos(p.x*4.+t*.47-p.y*3.))+e*vec2(sin(p.y*8.-t*1.25+p.x*5.),.4*cos(p.x*6.+t*.9));}`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;';
const VIEW='uniform vec2 uRes,uCam;uniform float uScale,uT,uNow,uAny;uniform sampler2D uLit;vec4 clip(vec2 p){return vec4((p-uCam)*uScale/uRes*2.,0.,1.)*vec4(1.,-1.,1.,1.);}float lit(float b){int i=int(b+.5);return texelFetch(uLit,ivec2(i%64,i/64),0).r;}';
function program(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,HEAD+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
let R={};
function initGL(mesh,nB){
  const half=!!gl.getExtension('EXT_color_buffer_float');R.half=half;
  R.line=program(`layout(location=0)in vec2 aP;layout(location=1)in vec2 aN;layout(location=2)in vec4 aS;layout(location=3)in float aB;layout(location=4)in vec4 aC;${VIEW}${SWAY}uniform float uW;
    out float side,born,u,on;out vec4 col;flat out float id;
    void main(){vec2 p=sway(aP,aS.w,uT);on=lit(aB);float w=uW*(1.+on*uAny*.7);gl_Position=clip(p+aN*aS.x*(w+1.)/uScale);side=aS.x*(w+1.);born=aS.y;u=aS.z;col=aC;id=aB;}`,
   `uniform float uNow,uT,uAny,uW,uGain;in float side,born,u,on;in vec4 col;flat in float id;out vec4 o;
    void main(){if(born>uNow)discard;float w=uW*(1.+on*uAny*.7),a=1.-smoothstep(max(0.,w-.6),w+.8,abs(side));
      float fresh=exp(-(uNow-born)*45.)*step(uNow,.9995)*2.2;float speed=id<.5?.05:.16,len=id<.5?26.:1.;
      float pulse=pow(max(0.,sin((u*len-uT*speed+fract(id*.618))*6.283)),24.)*(id<.5?.35:.3+on*uAny*1.4);
      float state=mix(1.,mix(.085,1.75,on),uAny);
      o=vec4(col.rgb*a*col.a*(1.+fresh+pulse)*state*uGain,a*state);}`);
  R.dot=program(`layout(location=0)in vec2 aP;layout(location=1)in vec2 aS;layout(location=2)in float aB;layout(location=3)in vec3 aC;layout(location=4)in float aM;${VIEW}${SWAY}uniform float uSize;out vec3 col;out float k;
    void main(){vec2 p=sway(aP,aS.y,uT);float age=uNow-aS.x;gl_Position=age<0.?vec4(9.,9.,9.,1.):clip(p);float on=lit(aB),fresh=exp(-max(age,0.)*110.)*step(uNow,.9995);
      gl_PointSize=uSize*aM*(1.+fresh*3.+on*uAny*.7)*(aB<.5?.75:1.);col=mix(aC,vec3(1.,.96,.9),.45);k=mix(1.,mix(.06,1.5,on),uAny)*(1.+fresh*2.);}`,
   `uniform float uGain;in vec3 col;in float k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);a=a*a*.9+smoothstep(.5,.3,d)*.8;o=vec4(col*a*k*uGain,a);}`);
  const quad='out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}';
  R.down=program(quad,`uniform sampler2D uA;uniform vec2 uPx;in vec2 v;out vec4 o;void main(){vec4 s=texture(uA,v)*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=texture(uA,v+d*uPx);s+=texture(uA,v+d*uPx*2.);}o=s/12.;}`);
  R.up=program(quad,`uniform sampler2D uA;uniform vec2 uPx;in vec2 v;out vec4 o;void main(){vec4 s=texture(uA,v)*4.;s+=2.*(texture(uA,v+vec2(uPx.x,0.))+texture(uA,v-vec2(uPx.x,0.))+texture(uA,v+vec2(0.,uPx.y))+texture(uA,v-vec2(0.,uPx.y)));s+=texture(uA,v+uPx)+texture(uA,v-uPx)+texture(uA,v+uPx*vec2(1.,-1.))+texture(uA,v+uPx*vec2(-1.,1.));o=s/16.;}`);
  R.print=program(quad,`uniform sampler2D uA,uG;uniform float uPaper,uT;uniform vec2 uRes;in vec2 v;out vec4 o;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture(uA,v).rgb,g=texture(uG,v).rgb;vec2 q=v-.5;float vig=dot(q,q);
      vec3 L=c*.95+g*.34;vec3 bg=mix(vec3(.040,.042,.060),vec3(.020,.021,.030),smoothstep(0.,.45,vig));float pk=max(L.r,max(L.g,L.b))+1e-4,tm=1.-exp(-pk*.95);vec3 hue=L/pk;hue=mix(hue,vec3(1.,.97,.92),smoothstep(2.2,9.,pk)*.6);vec3 night=bg+hue*tm;
      float m=max(L.r,max(L.g,L.b))+1e-4;vec3 pig=pow(c/max(max(c.r,max(c.g,c.b)),1e-4),vec3(1.25));float den=1.-exp(-(max(c.r,max(c.g,c.b))*1.25));
      vec3 paper=vec3(.945,.918,.866)-vig*.07;vec3 inked=paper*mix(vec3(1.),pig*.72,den);inked*=mix(vec3(1.),g/m*.5+.5,min(.25,m*.12));
      vec3 r=mix(night,inked,uPaper);r+=(h(gl_FragCoord.xy)-.5)*mix(.016,.028,uPaper);o=vec4(r,1.);}`);
  R.empty=gl.createVertexArray();R.rows=Math.ceil(nB/64);R.lit=new Uint8Array(64*R.rows);R.litT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,R.litT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);uploadLit();uploadMesh(mesh);
}
function uploadMesh(mesh){
  (R.bufs||[]).forEach(b=>gl.deleteBuffer(b));if(R.va){gl.deleteVertexArray(R.va);gl.deleteVertexArray(R.pa)}R.bufs=[];
  const vb=d=>{const b=gl.createBuffer();R.bufs.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW)};
  const attr=(i,n,st,of,t=gl.FLOAT,norm=false)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,st,of)};
  R.va=gl.createVertexArray();gl.bindVertexArray(R.va);vb(mesh.buf);attr(0,2,40,0);attr(1,2,40,8);attr(2,4,40,16);attr(3,1,40,32);attr(4,4,40,36,gl.UNSIGNED_BYTE,true);
  const ib=gl.createBuffer();R.bufs.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.index,gl.STATIC_DRAW);R.count=mesh.index.length;
  R.pa=gl.createVertexArray();gl.bindVertexArray(R.pa);vb(mesh.points);attr(0,2,36,0);attr(1,2,36,8);attr(2,1,36,16);attr(3,3,36,20);attr(4,1,36,32);R.points=mesh.points.length/9;gl.bindVertexArray(null);
}
function resizeLit(n){R.rows=Math.ceil(n/64);R.lit=new Uint8Array(64*R.rows);uploadLit()}
function uploadLit(){gl.bindTexture(gl.TEXTURE_2D,R.litT);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,64,R.rows,0,gl.RED,gl.UNSIGNED_BYTE,R.lit)}
function targets(w,h){(R.fb||[]).forEach(f=>{gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f)});R.fb=[];
  for(let i=0;i<7;i++){const W=Math.max(1,w>>i),H=Math.max(1,h>>i),t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);R.half?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);R.fb.push({t,f,W,H})}}
function render(v){ // v: cx,cy,scale (device px per unit), t, now, any, paper, zoom, dpr
  const w=canvas.width,h=canvas.height;if(!R.fb||R.fb[0].W!==w||R.fb[0].H!==h)targets(w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,R.fb[0].f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  const set=q=>{gl.useProgram(q.p);gl.uniform2f(q.u.uRes,w,h);gl.uniform2f(q.u.uCam,v.cx,v.cy);gl.uniform1f(q.u.uScale,v.scale);gl.uniform1f(q.u.uT,v.t);gl.uniform1f(q.u.uNow,v.now);gl.uniform1f(q.u.uAny,v.any);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.litT);gl.uniform1i(q.u.uLit,0)};
  const grow=Math.pow(v.zoom,.42);
  set(R.line);gl.uniform1f(R.line.u.uW,Math.min(2.6,.42*grow)*v.dpr);gl.uniform1f(R.line.u.uGain,Math.min(.85,.36*Math.pow(v.zoom,.3)));gl.bindVertexArray(R.va);gl.drawElements(gl.TRIANGLES,R.count,gl.UNSIGNED_INT,0);
  set(R.dot);gl.uniform1f(R.dot.u.uSize,Math.min(26,(M?8:3.1)*Math.pow(v.zoom,.62))*v.dpr);gl.uniform1f(R.dot.u.uGain,Math.min(1.1,.5*Math.pow(v.zoom,.3)));gl.bindVertexArray(R.pa);gl.drawArrays(gl.POINTS,0,R.points);
  gl.disable(gl.BLEND);gl.bindVertexArray(R.empty);
  const pass=(q,src,dst)=>{gl.useProgram(q.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst.f);gl.viewport(0,0,dst.W,dst.H);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(q.u.uA,0);gl.uniform2f(q.u.uPx,1/src.W,1/src.H);gl.drawArrays(gl.TRIANGLES,0,3)};
  for(let i=0;i<6;i++)pass(R.down,R.fb[i],R.fb[i+1]);
  gl.enable(gl.BLEND);for(let i=6;i>1;i--)pass(R.up,R.fb[i],R.fb[i-1]);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(R.print.p);gl.uniform1i(R.print.u.uA,0);gl.uniform1i(R.print.u.uG,1);gl.uniform1f(R.print.u.uPaper,v.paper);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.fb[1].t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.fb[0].t);gl.drawArrays(gl.TRIANGLES,0,3);
}
