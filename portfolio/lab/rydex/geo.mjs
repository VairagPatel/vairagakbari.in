// Fictional grid in 100 m units. Compare squared distances before formatting.
export const partners = [
  {id:'A',name:'West',x:-64,y:-48,online:true},
  {id:'B',name:'East',x:110,y:0,online:true},
  {id:'C',name:'Park',x:0,y:20,online:false}
]
export const initial = {x:0,y:0,km:10}
export function locate({x,y,km}) {
  return partners.map(p=>{
    const squared=(p.x-x)**2+(p.y-y)**2
    const status=!p.online?'Offline':squared<=(km*10)**2?'Match':'Outside'
    return {...p,squared,status}
  }).sort((a,b)=>a.squared-b.squared||a.id.localeCompare(b.id))
}
export function parse(query) {
  const params=new URLSearchParams(query)
  const state={...initial}
  for(const [key,limit] of [['x',190],['y',135],['km',15]]) {
    const values=params.getAll(key)
    if (!values.length) continue
    const n=Number(values[0])
    if(values.length!==1 || !/^-?\d+$/.test(values[0]) || Math.abs(n)>limit ||
      (key==='km' && ![5,10,15].includes(n))) return {...initial}
    state[key]=n
  }
  return state
}
