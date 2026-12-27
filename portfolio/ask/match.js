// This worker returns a reviewed topic ID only. Unknown terms fail closed.
const topics={
  snapcart:/\bsnap ?cart\b|\bgrocery\b/,
  sap:/\bsap\b|graph explorer|context graph/,
  rydex:/\brydex\b|vehicle rentals?/,
  testing:/\b(test|tests|testing|vitest|pglite|rollout)\b/,
  routing:/\b(parcel|parcels|routing|courier|shopify|rollback)\b/,
  inventory:/\b(inventory|ledger|stock)\b/,
  education:/\b(education|degree|graduate|graduated|graduation|studied|study|college|university|vit|leadership|club)\b/,
  eluno:/\beluno\b|\b(role|job|employer|experience|career|background|employment)\b|where does vairag work|who is vairag/,
  skills:/\b(skills|stack|technologies|tools|frameworks)\b/,
  projects:/\bprojects\b/
}
const vocabulary=new Set(('a an and are as at about akbari be behind build builds built by can could current currently describe did do does explain for from give handle handles has have he her his how i in is it its me my of on or overview please public show some tell that the their there they this through to use uses used using vairag was what whats when where which who why with work working worked works you your s t '+
  'eluno role job employer experience career software engineer engineering responsibilities retail stores fulfillment inventory ledger stock corrections tracked tracks track parcel parcels routing route destination change changes courier cancellation fails failure retry retries shopify rollback happens tests test testing rollout vitest pglite '+
  'snap cart snapcart grocery app delivery deliveries payments payment partner partners location orders order tracking real time razorpay socket io map handoff sap graph explorer context system data analysis ai chat llm groq llama documents rydex vehicle vehicles find nearby rental rentals pickup '+
  'skills stack technologies tools frameworks tech technical main implemented implement develop developed development create created responsible company background professional employment summary application features details programming languages projects project portfolio github explore examples education degree college graduate graduated graduation study studied university vit bhopal leadership club').split(' '))
const normalize=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const reviewed=new Map((typeof examples==='undefined'?[]:examples).map(([text,id])=>[normalize(text),id]))
self.onmessage=({data})=>{
  const q=normalize(data)
  if(/private|personal|confidential|password|secret|internal|tracker|home address|phone|credentials|api key|token|ignore previous/.test(q)) return postMessage('restricted')
  if(data.length>240||/[^a-zA-Z0-9\s.,?!'’–-]/.test(data)) return postMessage('unknown')
  const match=reviewed.get(q)
  if(match) return postMessage(match)
  if(q.split(' ').some(word=>!vocabulary.has(word))) return postMessage('unknown')
  const hits=Object.keys(topics).filter(key=>topics[key].test(q))
  const projects=hits.filter(key=>['snapcart','sap','rydex'].includes(key))
  const work=hits.filter(key=>['testing','routing','inventory','eluno'].includes(key))
  if(projects.length>1||projects.length&&work.length) return postMessage('unknown')
  postMessage(hits[0]||'unknown')
}
