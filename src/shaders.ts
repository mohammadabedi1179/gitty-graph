// Shader code shared by the drawing programs.
export const swayGlsl = `vec2 sway(vec2 p,float o,float t){float k=.013*smoothstep(.004,.16,abs(o)),e=.05*max(0.,abs(o)-.3);return p+k*vec2(sin(p.y*5.+t*.55+p.x*2.),cos(p.x*4.+t*.47-p.y*3.))+e*vec2(sin(p.y*8.-t*1.25+p.x*5.),.4*cos(p.x*6.+t*.9));}`;

export const headGlsl = '#version 300 es\nprecision highp float;precision highp int;';

export const viewGlsl =
  'uniform vec2 uRes,uCam;uniform float uScale,uT,uNow,uAny;uniform sampler2D uLit;vec4 clip(vec2 p){return vec4((p-uCam)*uScale/uRes*2.,0.,1.)*vec4(1.,-1.,1.,1.);}float lit(float b){int i=int(b+.5);return texelFetch(uLit,ivec2(i%64,i/64),0).r;}';
