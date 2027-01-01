import {portrait} from './portrait.js'
import {landscape, system, sky, gates, layers, constellation, network, bloom, day, setTheme} from './world.js'
import { Scene, PerspectiveCamera, WebGLRenderer, TorusKnotGeometry, Mesh, ShaderMaterial } from './vendor/three.js'

const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', {alpha:true, antialias:true})

// Keep keyboard focus in the current scene even when scroll animations are active.
document.querySelector('main').addEventListener('focusin', event => {
  const section=event.target.closest('section')
  if(section && event.target.matches(':focus-visible')) section.scrollIntoView({behavior:'instant'})
})

const yieldTask = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve=>setTimeout(resolve,0))
if (context) await start()
else document.body.classList.remove('starting')
async function start() {
  await yieldTask()
  const renderer = new WebGLRenderer({canvas, context, alpha:true})
  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 1, .1, 50)
  camera.position.z = 7.4
  await yieldTask()
  // A fluted tube with studio strip lights reflected in its surface.
  const compact = canvas.clientWidth <= 740
  const geometry = new TorusKnotGeometry(1, .405, compact ? 600 : 960, compact ? 32 : 64, 2, 3)
  await yieldTask()
  const {position, normal, uv} = geometry.attributes
  for (let i=0; i<position.count; i++) {
    const depth = .012 * Math.cos(uv.getX(i) * 120 * Math.PI * 2)
    position.setXYZ(i, position.getX(i)+depth*normal.getX(i),
      position.getY(i)+depth*normal.getY(i), position.getZ(i)+depth*normal.getZ(i))
  }
  geometry.computeVertexNormals()
  const material = new ShaderMaterial({
    uniforms:{day},
    vertexShader: `
      varying vec3 N, V;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        V = -p.xyz;
        N = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float day;
      varying vec3 N, V;
      void main(){
        vec3 n=normalize(N), v=normalize(V), r=reflect(-v,n);
        float edge=pow(1.-max(0.,dot(n,v)),2.);
        float sky=smoothstep(-.8,.8,r.y);
        vec3 c=mix(vec3(.015,.026,.12),vec3(.12,.32,1.),sky);
        c+=vec3(.02,.13,.64)*pow(abs(r.x),3.);
        float band=abs(r.y+.32*r.x-.36);
        c+=vec3(.68,.81,1.)*exp(-band*12.);
        c+=vec3(.48,.67,1.)*exp(-abs(r.x+.48*r.y+.56)*16.);
        c+=vec3(.32,.54,1.)*exp(-abs(r.y+.72)*18.);
        c+=edge*vec3(.35,.56,1.);
        // Daylight: blue ceramic with white reflections and ink edges.
        vec3 d=mix(vec3(.04,.17,.6),vec3(.34,.66,.98),sky);
        float gloss=.9*exp(-band*12.)+.6*exp(-abs(r.x+.48*r.y+.56)*16.)+.5*exp(-abs(r.y+.72)*18.);
        d=mix(d,vec3(.93,.96,1.),clamp(gloss,0.,1.));
        d=mix(d,vec3(.01,.04,.24),edge*.75);
        // Distance fades into the page: black at night, paper by day.
        float near=smoothstep(-2.,1.,7.7-V.z);
        gl_FragColor=vec4(mix(c*near,mix(vec3(.969,.957,.925),d,near),day),1.);
      }`
  })
  const knot = new Mesh(geometry,material)
  await yieldTask()
  const sections=[...document.querySelectorAll('main section')]
  const hues=sections.map(section=>Number(section.dataset.hue))
  const photo=portrait(canvas)
  const build={top:()=>knot,about:()=>photo,experience:layers,work:landscape,
    skills:constellation,'system-design':network,life:bloom,contact:system}
  const workSection=document.querySelector("#work")
  const worlds=sections.map(section=>build[section.id]())
  await yieldTask()
  const stars=sky(scene)
  const flyThrough=gates(scene)
  scene.add(...worlds)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const prefersLight = matchMedia('(prefers-color-scheme: light)')
  // Browsers without light-dark() keep the night page, so keep the night scenes too.
  const themed = CSS.supports('color','light-dark(#000,#fff)')
  const main = document.querySelector('main')
  // Added at publish time, so the source preview has none.
  const footer = document.querySelector('footer.city-footer')
  let paused = reduced.matches, frame = 0, last = 0
  let time = 0, drag = 0, startX = null, tilt = 0, target = 0
  let stops=[], mobile=false, shortScreen=false
  const clamp=x=>Math.max(0,Math.min(1,x))
  const ease=x=>x*x*(3-2*x)
  function draw() {
    const y=window.scrollY
    const progress=stops.slice(1).reduce((sum,stop,i)=>
      sum+clamp((y-stops[i])/(stop-stops[i])),0)
    const travel=paused?Math.round(progress):progress
    // Past Contact the scene leaves with the page and the footer follows it.
    const past=Math.max(0,y+canvas.clientHeight-main.offsetHeight)
    const exit=clamp(past/Math.min(canvas.clientHeight*.5,footer?.offsetHeight||Infinity))
    const lift=past/canvas.clientHeight
    const light=day.value===1
    const wave=Math.sin(travel*Math.PI)
    camera.position.set(wave*.65, wave*.28,7.4-travel*12)
    camera.rotation.z=wave*.115
    stars.rotation.z=time*.006
    stars.position.z=-travel*10
    stars.material.opacity=(light?.4:.54)*(1-exit)
    flyThrough(travel,time)
    const fraction=travel-Math.floor(travel)
    const mix=ease(fraction)
    const start=Math.floor(travel)
    const shift=start%2 ? mix : 1-mix
    const x=mobile ? .5:.255+.46*shift
    const endHue=hues[start+1]??hues[start]
    const hue=hues[start]+mix*((endHue-hues[start]+540)%360-180)
    const glow=light ? 83+9*Math.abs(wave) : 24-13*Math.abs(wave)
    document.body.style.setProperty('--x',x*100+'%')
    document.body.style.setProperty('--y',mobile?'73%':'50%')
    document.body.style.setProperty('--glow','hsl('+hue+' 66% '+glow+'% / '+(1-exit)+')')
    worlds.forEach((world,i)=>{
      const delta=i-travel
      const distance=7.4+delta*12
      const scale=ease(clamp(1-Math.abs(delta)*1.55))
      const copy=sections[i].firstElementChild
      copy.style.transform=paused || Math.abs(delta)>=1 ?'':`rotateY(${delta*24}deg) translateZ(${-Math.abs(delta)*250}px)`
      copy.style.opacity=paused?1:clamp(1.4-Math.abs(delta)*2.65)
      if(sections[i].id==='skills') sections[i].lastElementChild.style.opacity=copy.style.opacity
      world.visible=scale>.001
      if(!world.visible) return
      const height=distance*.65
      const side=mobile?0:i%2?-.245:.215
      world.position.set(side*height*camera.aspect,(mobile ? -(shortScreen ? .27 : .235)*height : 0)+Math.sin(time*.8)*.05,-i*12)
      const fit=mobile ? Math.min(shortScreen ? .32 : .43,camera.aspect*.96) : Math.min(.96,camera.aspect*.55)
      world.position.y+=lift*height
      world.scale.setScalar(fit*scale*(world===knot ? 1 : .88))
      const angle=drag+delta*1.7+tilt
      if(world===photo) {
        photo.animate(time,delta,paused)
      } else if(world===knot) knot.rotation.set(.32+.32*Math.sin(time*.46)+tilt,time*.26+angle,-.42+time*.12)
      else world.animate(time,angle,fit,sections[i].architecture)
    })
    renderer.render(scene,camera)
    workSection.architecture?.project(camera)
  }
  function tick(now) {
    const dt = last ? Math.min((now-last)/1000,.06) : 0
    last = now
    time += dt
    tilt += (target-tilt)*(1-Math.exp(-6*dt))
    draw()
    frame = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(frame)
    last = 0
    document.body.classList.toggle('paused',paused)
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas
    mobile=w<=740
    shortScreen=mobile && h<720
    stops=sections.map(section=>section.offsetTop)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile ? 1.3 : 1.6,1800/Math.max(w,h)))
    renderer.setSize(w,h,false)
    draw()
  }
  function retheme() {
    const theme=document.documentElement.dataset.theme || (prefersLight.matches ? 'light' : 'dark')
    setTheme(themed && theme==='light')
  }
  retheme()
  const redraw=()=>{ retheme(); if(paused) draw() }
  new MutationObserver(redraw).observe(document.documentElement,{attributeFilter:['data-theme']})
  prefersLight.addEventListener('change',redraw)
  await yieldTask()
  resize()
  // A late font can move every section after the stops were measured.
  document.fonts.ready.then(resize)
  document.fonts.addEventListener('loadingdone',resize)
  document.body.classList.remove('starting')
  document.body.classList.add('live')
  document.querySelector('#skills').addEventListener('skillchange',()=>{if(paused) draw()})
  reduced.onchange = () => { paused = reduced.matches; update(); draw() }
  canvas.onpointerdown = e => {
    startX = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = e => {
    if (startX !== null) {
      if (!photo.visible) drag += (e.clientX-startX)*.012
      startX = e.clientX
      if (paused) draw()
    } else if (e.pointerType === 'mouse') target = (e.offsetY/canvas.clientHeight-.5)*.7
  }
  canvas.onlostpointercapture = () => { startX = null }
  canvas.onpointerleave = () => { target = 0 }
  new ResizeObserver(()=>{
    stops=sections.map(section=>section.offsetTop)
    if(paused) draw()
  }).observe(document.querySelector('main'))
  new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect
    if(Math.floor(width*renderer.getPixelRatio())!==canvas.width || Math.floor(height*renderer.getPixelRatio())!==canvas.height) resize()
  }).observe(canvas)
  window.addEventListener('scroll',()=>{ if(paused) draw() },{passive:true})
  document.addEventListener('visibilitychange',update)
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    cancelAnimationFrame(frame)
    document.body.classList.remove('live')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    resize()
    document.body.classList.add('live')
    update()
  })
  update()
}
