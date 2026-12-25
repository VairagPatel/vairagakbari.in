document.body.classList.add('starting')
import('/scene.js').catch(()=>document.body.classList.remove('starting'))
