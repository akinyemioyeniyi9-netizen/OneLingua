"use client";
import {useEffect,useRef,useState} from "react";

// Original swept, closed ribbon surfaces traced against the approved raster's
// silhouette. The exact static mark remains the authoritative identity.
type P=[number,number,number];
type Ribbon={outer:P[];inner:P[];color:P};
const ribbons:Ribbon[]=[
 {color:[.0,.65,.63],outer:[[4,260,0],[27,150,.03],[100,67,.10],[180,23,.15],[250,8,.12],[300,34,.05],[321,92,-.02],[343,155,-.08]],inner:[[4,260,0],[20,198,.19],[80,148,.25],[145,127,.27],[213,119,.23],[273,127,.17],[310,139,.09],[343,155,-.08]]},
 {color:[1,.30,.22],outer:[[221,9,-.1],[305,3,-.05],[389,38,.03],[451,98,.15],[477,168,.20],[469,223,.18],[423,267,.14],[342,296,.06]],inner:[[221,9,-.1],[270,16,.12],[315,62,.26],[343,121,.28],[371,174,.25],[378,222,.20],[363,267,.13],[342,296,.06]]},
 {color:[.97,.64,.07],outer:[[5,260,-.09],[18,322,.04],[58,379,.12],[119,422,.16],[190,447,.10],[244,454,-.02],[290,438,-.08],[320,408,-.12]],inner:[[5,260,-.09],[39,271,.04],[78,226,.15],[140,191,.24],[185,177,.22],[143,232,.25],[159,296,.14],[320,408,-.12]]},
 {color:[.37,.22,.91],outer:[[190,472,.04],[215,400,.13],[257,346,.21],[329,307,.28],[409,277,.31],[463,233,.26],[480,188,.13],[481,174,.05]],inner:[[190,472,.04],[253,448,.02],[321,432,.03],[384,397,.10],[432,349,.14],[463,290,.11],[480,227,.07],[481,174,.05]]}
];
const add=(a:P,b:P):P=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a:P,b:P):P=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a:P,k:number):P=>[a[0]*k,a[1]*k,a[2]*k];
const cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function sample(points:P[],t:number):P{const u=t*(points.length-1),i=Math.min(points.length-2,Math.floor(u)),s=u-i;const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];return [0,1,2].map(k=>.5*((2*b[k])+(-a[k]+c[k])*s+(2*a[k]-5*b[k]+4*c[k]-d[k])*s*s+(-a[k]+3*b[k]-3*c[k]+d[k])*s*s*s)) as P;}
export function ribbonVertices():Float32Array{
 const data:number[]=[];const U=100,V=12;
 for(const r of ribbons){
  const point=(u:number,v:number,back=false):P=>{const a=sample(r.outer,u),b=sample(r.inner,u);const p=add(mul(a,1-v),mul(b,v));return [(p[0]-242.5)/245,(237.5-p[1])/245,p[2]+Math.sin(v*Math.PI)*.085*Math.sin(Math.PI*u)-(back?.036:0)];};
  const face=(a:P,b:P,c:P,reverse=false)=>{if(reverse){const tmp=b;b=c;c=tmp;}let n=cross(sub(b,a),sub(c,a));const m=Math.hypot(...n);if(m<1e-9)return;n=mul(n,1/m);for(const p of [a,b,c])data.push(...p,...n,...r.color);};
  const quad=(a:P,b:P,c:P,d:P,reverse=false)=>{face(a,b,c,reverse);face(a,c,d,reverse);};
  for(let i=0;i<U;i++)for(let j=0;j<V;j++){const u=i/U,t=(i+1)/U,v=j/V,w=(j+1)/V;quad(point(u,v),point(t,v),point(t,w),point(u,w));quad(point(u,v,true),point(t,v,true),point(t,w,true),point(u,w,true),true);}
  for(let i=0;i<U;i++){const u=i/U,t=(i+1)/U;for(const v of [0,1])quad(point(u,v),point(t,v),point(t,v,true),point(u,v,true),v===1);}
  for(const u of [0,1])for(let j=0;j<V;j++){const v=j/V,w=(j+1)/V;quad(point(u,v),point(u,w),point(u,w,true),point(u,v,true),u===0);}
 }return new Float32Array(data);
}
export function V5RibbonMesh({paused,reduced}:{paused:boolean;reduced:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),elapsed=useRef(0),[ready,setReady]=useState(false);
 useEffect(()=>{const el=canvas.current;if(!el||reduced){setReady(false);return;}const gl=el.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:false});if(!gl){setReady(false);return;}
  let program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,vs:WebGLShader|null=null,fs:WebGLShader|null=null,frame=0,disposed=false,visible=true,inView=false,observer:IntersectionObserver|undefined,resize:ResizeObserver|undefined;
  const clean=()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();resize?.disconnect();if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);};
  const shader=(type:number,source:string)=>{const s=gl.createShader(type);if(!s)throw Error("shader allocation");gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error("shader compile");}return s;};
  const loss=(e:Event)=>{e.preventDefault();setReady(false);clean();};
  const visibility=()=>{visible=!document.hidden;};
  try{vs=shader(gl.VERTEX_SHADER,`#version 300 es
  precision highp float;in vec3 p;in vec3 n;in vec3 c;uniform float a;out vec3 normal;out vec3 colour;out vec3 world;void main(){mat3 R=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));world=R*p;normal=R*n;colour=c;float depth=3.6-world.z;gl_Position=vec4(world.xy*3.05,-world.z,depth);}`);
  fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec3 normal;in vec3 colour;in vec3 world;out vec4 pixel;void main(){vec3 N=normalize(normal);if(N.z<0.)N=-N;vec3 L=normalize(vec3(-2.,3.,5.)-world);vec3 V=normalize(vec3(0.,0.,4.)-world);float diffuse=max(0.,dot(N,L));float spec=pow(max(0.,dot(N,normalize(L+V))),42.);float rim=pow(1.-max(0.,dot(N,V)),2.);vec3 base=colour*(.43+.61*diffuse)+vec3(.96,.98,1.)*spec*.65+colour*rim*.30;pixel=vec4(clamp(base,0.,1.),1.);}`);
  program=gl.createProgram();if(!program)throw Error("program");gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("link");gl.useProgram(program);const vertices=ribbonVertices();buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);for(const [name,offset] of [["p",0],["n",12],["c",24]] as const){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,offset);}const angle=gl.getUniformLocation(program,"a");gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const draw=()=>{if(disposed)return;const dpr=Math.min(2,window.devicePixelRatio||1),size=Math.max(1,Math.round(el.clientWidth*dpr));if(el.width!==size||el.height!==size){el.width=size;el.height=size;}gl.viewport(0,0,size,size);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(angle,Math.sin(elapsed.current*.8)*.30);gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);};
  let last=0;const tick=(now:number)=>{if(disposed)return;if(!paused&&inView&&visible&&last)elapsed.current+=Math.min((now-last)/1000,.05);last=now;if(inView&&visible)draw();frame=requestAnimationFrame(tick);};
  observer=new IntersectionObserver(([e])=>{inView=e.isIntersecting;});observer.observe(el);resize=new ResizeObserver(draw);resize.observe(el);document.addEventListener("visibilitychange",visibility);el.addEventListener("webglcontextlost",loss);draw();setReady(true);if(!paused)frame=requestAnimationFrame(tick);
  return()=>{document.removeEventListener("visibilitychange",visibility);el.removeEventListener("webglcontextlost",loss);clean();};
  }catch{clean();setReady(false);}
 },[paused,reduced]);
 return <canvas className="v5-ribbon-mesh" ref={canvas} aria-hidden="true" data-render={ready&&!reduced?"mesh":"static"} style={{opacity:ready&&!reduced?1:0}}/>;
}
