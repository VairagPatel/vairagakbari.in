import { Scene, PerspectiveCamera, WebGLRenderer, TorusKnotGeometry, Mesh, ShaderMaterial } from './vendor/three.js'

const canvas = document.querySelector('canvas')
const context = canvas.getContext('webgl2', {alpha:true, antialias:true})
if (context) start()

function start() {
  const renderer = new WebGLRenderer({canvas, context, alpha:true})
  const scene = new Scene()
  const camera = new PerspectiveCamera(36, 1, .1, 50)
  camera.position.z = 7.4
  // A fluted tube with studio strip lights reflected in its surface.
  const geometry = new TorusKnotGeometry(1, .405, 960, 64, 2, 3)
  const {position, normal, uv} = geometry.attributes
  for (let i=0; i<position.count; i++) {
    const depth = .012 * Math.cos(uv.getX(i) * 120 * Math.PI * 2)
    position.setXYZ(i, position.getX(i)+depth*normal.getX(i),
      position.getY(i)+depth*normal.getY(i), position.getZ(i)+depth*normal.getZ(i))
  }
  geometry.computeVertexNormals()
  const material = new ShaderMaterial({
    vertexShader: `
      varying vec3 N, V;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        V = -p.xyz;
        N = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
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
        gl_FragColor=vec4(c*smoothstep(-2.,1.,7.7-V.z),1.);
      }`
  })
  const knot = new Mesh(geometry,material)
  scene.add(knot)
  const button = document.querySelector('button')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches, visible = true, frame = 0, last = 0
  let time = 0, drag = 0, startX = null, tilt = 0, target = 0, scroll = 0
  function draw() {
    knot.rotation.set(.32 + .32*Math.sin(time*.46) + tilt,
      time*.26 + drag + scroll*1.9, -.42 + time*.12 + scroll*.65)
    knot.position.y = Math.sin(time*.8)*.08
    renderer.render(scene,camera)
  }
  function tick(now) {
    const dt = last ? Math.min((now-last)/1000,.06) : 0
    last = now
    time += dt
    tilt += (target-tilt)*(1-Math.exp(-6*dt))
    scroll = window.scrollY / window.innerHeight
    draw()
    frame = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(frame)
    last = 0
    document.body.classList.toggle('paused',paused)
    button.textContent = paused ? 'Play motion' : 'Pause motion'
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function resize() {
    const size = Math.min(1500,Math.round(canvas.clientWidth * Math.min(2,devicePixelRatio)))
    renderer.setSize(size,size,false)
    draw()
  }
  resize()
  document.body.classList.add('live')
  button.hidden = false
  button.onclick = () => { paused = !paused; update() }
  reduced.onchange = () => { paused = reduced.matches; update() }
  canvas.onpointerdown = e => {
    startX = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = e => {
    if (startX !== null) {
      drag += (e.clientX-startX)*.012
      startX = e.clientX
      if (paused) draw()
    } else if (e.pointerType === 'mouse') target = (e.offsetY/canvas.clientHeight-.5)*.7
  }
  canvas.onlostpointercapture = () => { startX = null }
  canvas.onpointerleave = () => { target = 0 }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update() }).observe(canvas)
  document.addEventListener('visibilitychange',update)
  canvas.onwebglcontextlost = e => {
    e.preventDefault()
    cancelAnimationFrame(frame)
    document.body.classList.remove('live')
    button.hidden = true
  }
  canvas.onwebglcontextrestored = () => {
    resize()
    document.body.classList.add('live')
    button.hidden = false
    update()
  }
  update()
}
