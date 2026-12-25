import {Group, BoxGeometry, SphereGeometry, TorusGeometry, Mesh, MeshBasicMaterial,
  Points, PointsMaterial, BufferGeometry, Float32BufferAttribute, InstancedMesh,
  Object3D, ShaderMaterial} from './vendor/three.js'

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
  return new ShaderMaterial({vertexShader, fragmentShader:`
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
    gl_FragColor=vec4(color,1.);
  `), 21*21)
  group.add(grid)
  const cell = new Object3D()
  group.animate = (t,angle) => {
    group.rotation.set(.49+.07*Math.sin(.6*t),.68+angle+.15*Math.sin(.45*t),-.12,'XYZ')
    let i=0
    for(let x=-10;x<=10;x++) for(let z=-10;z<=10;z++) {
      const h=.34+.85*(1+Math.sin(x*.4+t)*Math.cos(z*.33-t*.65))+.22*Math.cos(z*.6+x*.3+t)
      cell.position.set(x*.155,h/2-.84,z*.155)
      cell.scale.y=h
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
    gl_FragColor=vec4(color,1.);
  `))
  group.add(planet)
  const orbits=new Group()
  orbits.rotation.x=1.26
  group.add(orbits)
  for(let i=0;i<32;i++){
    if(i===18 || i===19) continue
    const ring = new Mesh(new TorusGeometry(1.29+i*.029,.004+i%5*.0016,6,144),
      new MeshBasicMaterial({color:[0xff9859,0xfcd3a2,0xb95737,0xffb064][i%4]}))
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
  const stars=new Points(geometry,new PointsMaterial({size:.025,color:0xbadfff,transparent:true,opacity:.54}))
  scene.add(stars)
  return stars
}

// Place two short arcs of nested gates along the camera path.
export function gates(scene) {
  const geometry=new TorusGeometry(1,.004,5,128)
  const loops=Array.from({length:24},(_,i)=>{
    const mesh=new Mesh(geometry,new MeshBasicMaterial({
      color:i<12?0x46befa:0xffaa78,transparent:true,depthWrite:false
    }))
    const j=i%12
    mesh.position.set(Math.sin(j*.36)*.4,Math.cos(j*.36)*.32,4.1-j*.65-12*Math.floor(i/12))
    mesh.scale.setScalar(1.42+j*.05)
    mesh.rotation.y=.18*Math.sin(j*.52)
    scene.add(mesh)
    return mesh
  })
  return (travel,t)=>{
    loops.forEach((mesh,i)=>{
      const phase=travel-Math.floor(i/12)
      mesh.visible=phase>0 && phase<1
      if(!mesh.visible) return
      mesh.rotation.x=.22*Math.sin(t+i*.32)
      mesh.material.opacity=Math.sin(phase*Math.PI)**4*(i%3===0 ? .68:.29)
    })
  }
}
