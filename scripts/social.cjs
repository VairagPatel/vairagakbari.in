const {Resvg}=require('@resvg/resvg-js')
const font=require.resolve('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf')
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function card(title,kind,url){
  const hue=[...url].reduce((n,c)=>n+c.charCodeAt(0),0)
  const colors=['#74f5cd','#98b6ff','#ffb480','#d9a8ff','#ffacc6']
  const color=colors[hue%colors.length]
  const words=title.split(' ')
  const lines=[]
  for(const word of words){
    const last=lines.length-1
    if(last>=0&&lines[last].length+word.length<17) lines[last]+=' '+word
    else lines.push(word)
  }
  const size=Math.min(84,Math.floor(348/lines.length))
  const headings=lines.map((line,i)=>`<text x="72" y="${338+(i-(lines.length-1)/2)*size*1.12}" font-size="${size}" letter-spacing="-2"${line.length>13?' textLength="612" lengthAdjust="spacingAndGlyphs"':''}>${escape(line)}</text>`).join('')
  const rings=Array.from({length:35},(_,i)=>`<ellipse rx="202" ry="${52+hue%55}" transform="rotate(${i*5.15}) translate(${28*Math.sin(i*.19+hue)} 0)"/>`).join('')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><radialGradient id="halo"><stop stop-color="${color}" stop-opacity=".32"/><stop offset="1" stop-color="#090e1c" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="630" fill="#090e1c"/><circle cx="924" cy="312" r="440" fill="url(#halo)"/>
  <g transform="translate(926 314) rotate(${hue%180})" fill="none" stroke="${color}" stroke-width="1.8">${rings}</g>
  <g font-family="Inter" font-weight="700" fill="#fafbff">
  <text x="72" y="99" font-size="38">VA<tspan fill="${color}">.</tspan></text>
  <text x="169" y="96" fill="${color}" font-size="21" letter-spacing="3">${escape(kind.toUpperCase())}</text>
  ${headings}
  <path stroke="#506078" d="M72 514H665"/>
  <text x="72" y="571" font-size="26">Vairag Akbari</text><text x="665" y="571" font-size="24" text-anchor="end" fill="${color}">vairagakbari.in</text>
  </g></svg>`
  return new Resvg(svg,{font:{fontFiles:[font],loadSystemFonts:false,defaultFontFamily:'Inter'}}).render().asPng()
}
module.exports={card,escape}
