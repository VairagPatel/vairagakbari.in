import {Group,Points,BufferGeometry,Float32BufferAttribute,ShaderMaterial} from './vendor/three.js'
import {day} from './world.js'

// Sample the same responsive image the browser displays in the static version.
function sample(image,cols) {
  const source=document.createElement('canvas')
  const rows=Math.round(cols*image.naturalHeight/image.naturalWidth)
  source.width=cols
  source.height=rows
  const ctx=source.getContext('2d')
  ctx.drawImage(image,0,0,cols,rows)
  const pixels=ctx.getImageData(0,0,cols,rows).data
  const positions=[],colors=[]
  for(let i=0;i<cols*rows;i++){
    const x=(i%cols+.5)/cols-.5, y=.5-(Math.floor(i/cols)+.5)/rows
    const [r,g,b]=[pixels[4*i],pixels[4*i+1],pixels[4*i+2]]
    if(Math.hypot(x,y)>.49) continue
    const light=(r+g+b)/765
    positions.push(x*3.45,y*4.28,(.5-light)*.024)
    colors.push(r/255,g/255,b/255)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('pigment',new Float32BufferAttribute(colors,3))
  return geometry
}

export function portrait(canvas){
  const group=new Group()
  const image=document.querySelector('.portrait')
  const pointer={x:-10,y:-10}
  const uniforms={strength:{value:0},cursor:{value:pointer},clock:{value:0},scatter:{value:1},ratio:{value:1},pitch:{value:1},day}
  const cols=canvas.clientWidth<=740?168:272
  const material=new ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec3 pigment;
      uniform float strength,clock,scatter,ratio,pitch,day;
      uniform vec2 cursor;
      varying vec3 ink;
      float noise(vec2 uv){return fract(sin(dot(uv,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec3 p=position;
        float seed=noise(p.xy);
        float angle=seed*6.283185+clock*.55;
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
        vec2 offset=clip.xy/clip.w-cursor;
        offset.x*=ratio;
        float nearPointer=strength*(1.-smoothstep(.0,.30,length(offset)));
        float amount=scatter+nearPointer*nearPointer;
        vec3 drift=vec3(cos(angle),sin(angle),noise(p.yx)*2.-1.);
        p+=drift*(amount*(.36+seed*1.45)+.0015*sin(clock+seed*15.));
        p.xy+=offset*nearPointer*4.;
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=max(1.,pitch*length(modelMatrix[0].xyz)/(-view.z));
        vec3 base=pow(pigment,vec3(.87))+vec3(.015,.01,.036);
        // Scattered dots glow at night and turn to violet ink on paper.
        vec3 spark=mix(vec3(.65+.3*seed,.44+.35*seed,1.),vec3(.22+.22*seed,.1+.16*seed,.62),day);
        ink=mix(base,spark,clamp(amount*1.6,0.,1.));
      }`,
    fragmentShader:`
      varying vec3 ink;
      void main(){
        if(distance(gl_PointCoord,vec2(.5))>.49) discard;
        gl_FragColor=vec4(ink,1.);
      }`
  })
  let entered=null, influence=0, target=0, settle
  function move(event){
    pointer.x=2*event.clientX/canvas.clientWidth-1
    pointer.y=1-2*event.clientY/canvas.clientHeight
    target=1
    clearTimeout(settle)
    settle=setTimeout(()=>{target=0},600)
  }
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerdown',move)
  canvas.addEventListener('pointercancel',()=>{target=0})
  group.animate=(time,delta,paused)=>{
    if(!group.children.length || paused){
      group.visible=false
      entered=null
      return
    }
    if(entered===null) document.body.classList.add('portrait-ready')
    if(entered===null || Math.abs(delta)>.58) entered=time
    influence+=(target-influence)*.16
    uniforms.clock.value=time
    uniforms.ratio.value=canvas.clientWidth/canvas.clientHeight
    uniforms.pitch.value=3.45/cols*canvas.height/.65*1.67
    uniforms.scatter.value=Math.max(Math.abs(delta)*1.4,Math.max(0,1-(time-entered)/1.15)**3)
    uniforms.strength.value=influence
    group.rotation.y=.045*Math.sin(time*.55)
  }
  image.decode().then(()=>{
    const cloud=new Points(sample(image,cols),material)
    cloud.frustumCulled=false
    group.add(cloud)
  }).catch(()=>{ /* The semantic image and About text remain available. */ })
  return group
}
