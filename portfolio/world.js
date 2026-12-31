import {Group, BoxGeometry, SphereGeometry, TorusGeometry, Mesh, MeshBasicMaterial,
  Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, InstancedMesh,
  Object3D, ShaderMaterial} from './vendor/three.js'

// Night and day colours share one set of materials, so a theme change recompiles nothing.
export const day = {value:0}
const painted = []
function paint(material, night, light) {
  painted.push([material, night, light])
  return material
}
export function setTheme(light) {
  day.value = light ? 1 : 0
  for(const [material, night, bright] of painted) material.color.setHex(light ? bright : night)
}

const vertexShader = `
  varying vec3 N, V;
  varying vec2 coord;
  void main(){
    vec4 pos = vec4(position,1.);
    #ifdef USE_INSTANCING
      pos = instanceMatrix * pos;
    #endif
    vec4 p = modelViewMatrix * pos;
    V = -p.xyz;
    N = normalMatrix * normal;
    coord=uv;
    gl_Position = projectionMatrix * p;
  }`
function surface(fragment) {
  return new ShaderMaterial({uniforms:{day}, vertexShader, fragmentShader:`
    uniform float day;
    varying vec3 N,V;
    varying vec2 coord;
    void main(){ ${fragment} }`})
}

export function landscape() {
  const group = new Group()
  const grid = new InstancedMesh(new BoxGeometry(.135,1,.135),surface(`
    vec3 n=normalize(N);
    float rim=pow(1.-abs(dot(n,normalize(V))),3.);
    float edge=max(abs(coord.x-.5),abs(coord.y-.5));
    vec3 color=mix(vec3(.005,.025,.085),vec3(.025,.72,.85),pow(coord.y,3.));
    color*=.72+.28*n.x;
    color+=vec3(.22,.7,.9)*(rim+.46*smoothstep(.45,.5,edge));
    if(n.y>.7) color=vec3(.56,1.,.98);
    vec3 paper=mix(vec3(.008,.17,.23),vec3(.02,.55,.62),pow(coord.y,2.))*(.82+.2*n.x);
    paper=mix(paper,vec3(.62,.9,.9),.6*smoothstep(.45,.5,edge));
    if(n.y>.7) paper=vec3(.19,.7,.67);
    gl_FragColor=vec4(mix(color,paper,day),1.);
  `), 21*21)
  group.add(grid)
  const cell = new Object3D()
  group.animate = (t,angle,fit,mode) => {
    group.scale.multiplyScalar(.9)
    const blend=mode?.blend(t) || 0
    cell.rotation.set(0,0,0)
    group.rotation.set(.49+.07*Math.sin(.6*t),.68+angle+.15*Math.sin(.45*t),-.12,'XYZ')
    group.rotation.x*=1-blend
    group.rotation.y*=1-blend
    group.rotation.z*=1-blend
    let i=0
    for(let x=-10;x<=10;x++) for(let z=-10;z<=10;z++) {
      const h=.34+.85*(1+Math.sin(x*.4+t)*Math.cos(z*.33-t*.65))+.22*Math.cos(z*.6+x*.3+t)
      cell.position.set(x*.155,h/2-.84,z*.155)
      cell.scale.set(1,h,1)
      if(blend) mode.place(group,cell,i,t,angle,blend)
      cell.updateMatrix()
      grid.setMatrixAt(i++,cell.matrix)
    }
    grid.instanceMatrix.needsUpdate=true
  }
  return group
}

export function system() {
  const group=new Group()
  const planet = new Mesh(new SphereGeometry(1.08,96,64),surface(`
    vec3 n=normalize(N);
    float rim=pow(1.-max(dot(n,normalize(V)),0.),2.);
    float light=max(dot(n,normalize(vec3(-.75,.42,.38))),0.);
    float lat=coord.y+.012*sin(25.*coord.y+sin(coord.x*12.566))+.004*sin(coord.x*37.699);
    float bands=.52+.19*sin(lat*82.)+.09*cos(lat*160.)+.07*sin(lat*360.);
    vec3 warm=mix(vec3(.83,.14,.045),vec3(1.,.91,.6),bands);
    vec3 color=vec3(.075,.022,.075)+warm*pow(light,.7)+rim*vec3(1.,.48,.21);
    vec3 lit=mix(vec3(.36,.1,.08),warm,pow(light,.6))+rim*vec3(.16,.03,0.);
    gl_FragColor=vec4(mix(color,lit,day),1.);
  `))
  group.add(planet)
  const orbits=new Group()
  orbits.rotation.x=1.26
  group.add(orbits)
  for(let i=0;i<32;i++){
    if(i===18 || i===19) continue
    const ring = new Mesh(new TorusGeometry(1.29+i*.029,.004+i%5*.0016,6,144),
      paint(new MeshBasicMaterial(),[0xff9859,0xfcd3a2,0xb95737,0xffb064][i%4],[0xc2551c,0xd8954d,0x7e3320,0xb4641c][i%4]))
    orbits.add(ring)
  }
  const moons = [1.51,1.99,2.32].map((r,i)=>{
    const moon=new Mesh(new SphereGeometry(.055+i*.034,32,20),planet.material)
    orbits.add(moon)
    return {moon,r}
  })
  group.animate=(t,angle)=>{
    group.rotation.set(.1*Math.sin(.45*t),angle*.45,-.4+.08*Math.cos(t*.5))
    planet.rotation.y=t*.24+angle
    moons.forEach(({moon,r},i)=>{
      const a=t*(.52-i*.1)+i*2+.35
      moon.position.set(r*Math.cos(a),r*Math.sin(a),.12)
    })
  }
  return group
}

export function sky(scene) {
  const vertices=[]
  let seed=17
  function random(){ seed=seed*16807%2147483647; return seed/2147483647 }
  for(let i=0;i<4200;i++) vertices.push(random()*36-18,random()*22-11,random()*54-46)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  const stars=new Points(geometry,paint(new PointsMaterial({size:.025,transparent:true,opacity:.54}),0xbadfff,0x56628f))
  scene.add(stars)
  return stars
}

// Recycle one set of gates between adjacent sections.
export function gates(scene) {
  const geometry=new TorusGeometry(1,.004,5,128)
  const loops=Array.from({length:12},(_,i)=>{
    const mesh=new Mesh(geometry,paint(new MeshBasicMaterial({
      transparent:true,depthWrite:false
    }),0x91bbff,0x3450c8))
    const j=i
    mesh.position.set(Math.sin(j*.36)*.4,Math.cos(j*.36)*.32,4.1-j*.65)
    mesh.scale.setScalar(1.42+j*.05)
    mesh.rotation.y=.18*Math.sin(j*.52)
    scene.add(mesh)
    return mesh
  })
  return (travel,t)=>{
    loops.forEach((mesh,i)=>{
      const phase=travel%1
      mesh.position.z=4.1-i*.65-12*Math.floor(travel)
      mesh.visible=phase>0 && phase<1
      if(!mesh.visible) return
      mesh.rotation.x=.22*Math.sin(t+i*.32)
      mesh.material.opacity=Math.sin(phase*Math.PI)**4*(i%3===0 ? .68:.29)
    })
  }
}

// Lightweight chapter illustrations share the same renderer and camera.
function enamel(rgb) {
  return surface(`
    vec3 n=normalize(N), v=normalize(V);
    float rim=pow(1.-abs(dot(n,v)),2.);
    float key=max(0.,dot(n,normalize(vec3(-.35,.84,.55))));
    float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.4,.65,.5)))),12.);
    vec3 base=vec3(${rgb});
    vec3 night=base*(.23+.8*key)+rim*(.25+base)+glint*.8;
    vec3 noon=mix(base*(.3+.55*key),base*.25,rim*.7)+glint*.55;
    gl_FragColor=vec4(mix(night,noon,day),1.);
  `)
}

export function layers() {
  const group=new Group()
  const tile=new BoxGeometry(2.38,.12,2.38)
  const material=enamel('.08,.58,1.')
  const highlight=enamel('.32,.92,1.')
  for(let i=0;i<6;i++)group.add(new Mesh(tile,material))
  group.animate=(t,a)=>{
    group.rotation.set(.43+.08*Math.sin(t),a+t*.16,.06)
    group.children.forEach((tile,i)=>{
      tile.position.y=(i-2.5)*(.43+.05*Math.cos(t))
      tile.material=i===5-Math.floor(t*.8)%6 ? highlight : material
      tile.rotation.y=.6+.45*Math.sin(t+i*.4)
    })
  }
  return group
}

export function constellation() {
  const group=new Group(), core=new Group()
  const root=document.querySelector('#skills')
  const map=root.querySelector('.star-map')
  const mint=enamel('.12,.96,.59')
  const ice=enamel('.25,.64,.98')
  core.add(new Mesh(new SphereGeometry(.31,40,24),mint))
  group.add(core)
  const dust=[]
  for(let i=0;i<900;i++){
    const r=.4+Math.random()**2*1.22, a=i%3*2.094+r*3+Math.random()*.72
    dust.push(r*Math.cos(a),r*Math.sin(a),(Math.random()-.5)*.32)
  }
  const cloud=new BufferGeometry()
  cloud.setAttribute('position',new Float32BufferAttribute(dust,3))
  core.add(new Points(cloud,paint(new PointsMaterial({size:.014}),0x99ffdb,0x0a7a5a)))
  const rings=[0,1,2].map(i=>{
    const ring=new Mesh(new TorusGeometry(.54+i*.11,.014,8,80),i===1?ice:mint)
    ring.rotation.x=i*1.05
    core.add(ring)
    return ring
  })
  const dim=paint(new MeshBasicMaterial(),0x408e86,0x7fb0a2)
  const bright=paint(new MeshBasicMaterial(),0x8fffd2,0x066251)
  const beam=new BoxGeometry(.009,.009,1)
  const bead=new SphereGeometry(.049,14,10)
  const forward=group.position.clone().set(0,0,1)
  const direction=forward.clone()
  const links=[0,1,3,5,4,2].map(index=>{
    const spoke=new Mesh(beam,dim), rim=new Mesh(beam,dim), pulse=new Mesh(bead,mint)
    group.add(spoke,rim,pulse)
    return {index,spoke,rim,pulse,end:forward.clone()}
  })
  function connect(mesh,start,end){
    direction.subVectors(end,start)
    mesh.scale.z=direction.length()
    mesh.position.lerpVectors(start,end,.5)
    mesh.quaternion.setFromUnitVectors(forward,direction.normalize())
  }
  let dirty=true
  const invalidate=()=>{dirty=true}
  const observer=new ResizeObserver(invalidate)
  observer.observe(map)
  root.addEventListener('skillchange',invalidate)
  window.addEventListener('resize',invalidate)
  group.animate=(t,a,fit)=>{
    if(dirty && map.childElementCount===links.length){
      const unit=4.81/(innerHeight*fit*.88)
      for(const {index,end} of links){
        const el=map.children[index]
        end.set((el.offsetLeft+(el.offsetWidth-map.offsetWidth)/2)*unit,
          ((map.offsetHeight-el.offsetHeight)/2-el.offsetTop)*unit,0)
      }
      dirty=false
    }
    core.rotation.set(.55+.3*Math.sin(t*.55),a,t*.29)
    rings.forEach((ring,i)=>ring.rotation.y=t*(.5+i*.23)+i)
    links.forEach(({index,spoke,rim,pulse,end},i)=>{
      const active=index===Number(root.dataset.active)
      spoke.material=active?bright:dim
      spoke.scale.x=spoke.scale.y=active?2:1
      connect(spoke,core.position,end)
      connect(rim,end,links[(i+1)%links.length].end)
      pulse.position.copy(end).multiplyScalar(.32+.58*((t*.32+i*.27)%1))
      pulse.material=active?mint:ice
      pulse.scale.setScalar(active?1.7:1)
    })
  }
  return group
}

export function network() {
  const group=new Group()
  const node=new SphereGeometry(.125,16,12)
  const wire=new BoxGeometry(.016,.016,2.12)
  const material=enamel('.44,.54,1.')
  const line=paint(new MeshBasicMaterial(),0x8199ff,0x4556cc)
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    const joint=new Mesh(node,material)
    joint.position.set(x,y,z)
    group.add(joint)
    for(const [axis,value] of [x,y,z].entries()){
      if(value<0) continue
      const edge=new Mesh(wire,line)
      edge.position.copy(joint.position)
      edge.position.setComponent(axis,0)
      if(axis===0)edge.rotation.y=Math.PI/2
      if(axis===1)edge.rotation.x=Math.PI/2
      group.add(edge)
    }
  }
  const inner=group.clone()
  inner.scale.setScalar(.51)
  group.add(inner)
  group.animate=(t,a)=>{
    group.rotation.set(.48,a+.65+t*.24,.22)
    inner.rotation.set(t*.4,t*.35,.48)
  }
  return group
}

export function bloom() {
  const group=new Group()
  const material=enamel('1.,.21,.51')
  const hoop=new TorusGeometry(1.08,.088,12,80)
  for(let i=0;i<22;i++){
    const petal=new Mesh(hoop,material)
    petal.rotation.z=i*Math.PI/11
    petal.translateX(.79)
    group.add(petal)
  }
  group.animate=(t,a)=>{
    group.rotation.set(.2,a+.33*Math.sin(t*.54),t*.13)
    group.children.forEach((petal,i)=>{
      petal.rotation.set(.82+.32*Math.sin(t+i*Math.PI/11),.5,i*Math.PI/11,'ZXY')
    })
  }
  return group
}
