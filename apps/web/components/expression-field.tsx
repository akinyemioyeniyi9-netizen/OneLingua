"use client";
import {useEffect,useRef,useState} from "react";
export function ExpressionField({reduced}:{reduced:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),pointer=useRef([0,0]),elapsed=useRef(0),[paused,setPaused]=useState(false),[ready,setReady]=useState(false);
 useEffect(()=>{
  const el=canvas.current;if(!el||reduced){setReady(false);return;}
  const gl=el.getContext("webgl2",{antialias:true,alpha:false,preserveDrawingBuffer:true});if(!gl){setReady(false);return;}
  const vs=`#version 300 es
  precision highp float;in vec3 p;in vec3 n;in float hue;uniform float t;uniform vec2 mouse;uniform float aspect;out vec3 normal;out vec3 pos;out float h;
  void main(){float ay=.35+t*.12+mouse.x*.30;float ax=-.28+mouse.y*.22;mat3 Y=mat3(cos(ay),0.,-sin(ay),0.,1.,0.,sin(ay),0.,cos(ay));mat3 X=mat3(1.,0.,0.,0.,cos(ax),sin(ax),0.,-sin(ax),cos(ax));vec3 q=X*Y*p;normal=X*Y*n;pos=q;h=hue;float z=5.8-q.z;gl_Position=vec4(q.x*2.55/aspect,q.y*2.55,(z-3.5)/5.,z);}`;
  const fs=`#version 300 es
  precision highp float;in vec3 normal;in vec3 pos;in float h;out vec4 color;
  void main(){vec3 N=normalize(normal);vec3 L=normalize(vec3(-2.,4.,4.)-pos);vec3 V=normalize(vec3(0.,0.,6.)-pos);float diff=max(dot(N,L),0.);float spec=pow(max(dot(N,normalize(L+V)),0.),42.);float rim=pow(1.-max(dot(N,V),0.),2.);vec3 base=mix(vec3(.00,.70,.68),vec3(.48,.42,.96),smoothstep(0.,.40,h));base=mix(base,vec3(1.,.42,.42),smoothstep(.40,.75,h));base=mix(base,vec3(.96,.70,.29),smoothstep(.75,1.,h));vec3 c=base*(.32+diff*.8)+vec3(.83,.91,1.)*spec*.95+vec3(.42,.44,.8)*rim*.55;color=vec4(c,1.);}`;
  function shader(kind:number,src:string){const sh=gl!.createShader(kind)!;gl!.shaderSource(sh,src);gl!.compileShader(sh);if(!gl!.getShaderParameter(sh,gl!.COMPILE_STATUS)){gl!.deleteShader(sh);throw Error("shader");}return sh;}
  let prog:WebGLProgram|null=null,buffer:WebGLBuffer|null=null,v:WebGLShader|null=null,f:WebGLShader|null=null,raf=0,observer:ResizeObserver|undefined,intersection:IntersectionObserver|undefined,visible=true,inViewport=true,disposed=false;
  function clean(){disposed=true;cancelAnimationFrame(raf);observer?.disconnect();intersection?.disconnect();if(buffer)gl!.deleteBuffer(buffer);if(prog)gl!.deleteProgram(prog);if(v)gl!.deleteShader(v);if(f)gl!.deleteShader(f);}
  try{
   v=shader(gl.VERTEX_SHADER,vs);f=shader(gl.FRAGMENT_SHADER,fs);prog=gl.createProgram()!;gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error("program");
   const data:number[]=[];const bands=19,segments=120,sides=8;
   const point=(i:number,u:number,a:number)=>{const radius=1.35+.24*Math.cos(3*u+i*.25);const center=[radius*Math.cos(u),.63*Math.sin(2*u+i*.19)+(i-(bands-1)/2)*.075,radius*Math.sin(u)];const n=[Math.cos(a)*Math.cos(u),Math.sin(a),Math.cos(a)*Math.sin(u)];const thickness=.043;return [center[0]+thickness*n[0],center[1]+thickness*n[1],center[2]+thickness*n[2],...n,i/(bands-1)];};
   for(let i=0;i<bands;i++)for(let j=0;j<segments;j++)for(let k=0;k<sides;k++){const u=j*Math.PI*2/segments,w=(j+1)*Math.PI*2/segments,a=k*Math.PI*2/sides,b=(k+1)*Math.PI*2/sides;const A=point(i,u,a),B=point(i,w,a),C=point(i,w,b),D=point(i,u,b);data.push(...A,...B,...C,...A,...C,...D);}
   buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);gl.useProgram(prog);
   for(const [name,size,offset] of [["p",3,0],["n",3,12],["hue",1,24]] as const){const a=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,28,offset);}
   const uTime=gl.getUniformLocation(prog,"t"),uMouse=gl.getUniformLocation(prog,"mouse"),uAspect=gl.getUniformLocation(prog,"aspect");
   gl.enable(gl.DEPTH_TEST);gl.clearColor(.067,.083,.13,1);
   function draw(time:number){if(disposed||!el||!gl)return;const dpr=Math.min(window.devicePixelRatio||1,1.6),w=Math.max(1,Math.round(el.clientWidth*dpr)),h=Math.max(1,Math.round(el.clientHeight*dpr));if(el.width!==w||el.height!==h){el.width=w;el.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uTime,time);gl.uniform2f(uMouse,pointer.current[0],pointer.current[1]);gl.uniform1f(uAspect,w/h);gl.drawArrays(gl.TRIANGLES,0,data.length/7);}
   const start=performance.now(),offset=elapsed.current;let last=0;function frame(now:number){if(disposed)return;if(visible&&inViewport&&now-last>15){elapsed.current=offset+(now-start)/1000;draw(elapsed.current);last=now;}raf=requestAnimationFrame(frame);}
   draw(elapsed.current);setReady(true);observer=new ResizeObserver(()=>draw(elapsed.current));observer.observe(el);intersection=new IntersectionObserver(([entry])=>{inViewport=entry?.isIntersecting??false;});intersection.observe(el);
   const onVisibility=()=>{visible=!document.hidden;};document.addEventListener("visibilitychange",onVisibility);
   const loss=(e:Event)=>{e.preventDefault();setReady(false);clean();};el.addEventListener("webglcontextlost",loss);
   if(!paused)raf=requestAnimationFrame(frame);
   return()=>{document.removeEventListener("visibilitychange",onVisibility);el.removeEventListener("webglcontextlost",loss);clean();};
  }catch{clean();setReady(false);}
 },[reduced,paused]);
 return <div className="hero-art" data-render={ready&&!reduced?"live":"static"} onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();pointer.current=[(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5];}}>
  <img className="art-fallback" src="/expression-field.svg" alt="" aria-hidden="true"/><canvas ref={canvas} aria-hidden="true" style={{opacity:ready&&!reduced?1:0}}/>
  <span className="art-script a" lang="zh" aria-hidden="true">你好</span><span className="art-script b" lang="ar" aria-hidden="true">مرحباً</span><span className="art-script c" lang="yo" aria-hidden="true">Ẹ káàbọ̀.</span>
  <div className="art-label"><span>The Expression Field</span><span>{ready&&!reduced?"Live geometry":"Still artwork"}</span></div>
  <div className="art-footer"><p aria-hidden="true">Sound becomes form.<br/>Language becomes connection.</p>{ready&&!reduced&&<button type="button" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?"Resume art":"Pause art"}</button>}</div>
 </div>;
}
