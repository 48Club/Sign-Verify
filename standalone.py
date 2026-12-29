from pathlib import Path
from hashlib import sha256
from base64 import b64encode
import re
root=Path(__file__).resolve().parent
page=(root/'legacy.html').read_text()
def csp(t):return "'sha256-"+b64encode(sha256(t.encode()).digest()).decode()+"'"
scripts=[]
for f in ['ethers.js','safe-kit.js','app.js']:
 s=(root/f).read_text()
 assert '</script' not in s.lower()
 scripts.append(csp(s))
 page=page.replace('<script src="'+f+'"></script>','<script>'+s+'</script>')
css=(root/'style.css').read_text()
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace("script-src 'self'; style-src 'self'","script-src "+' '.join(scripts)+'; style-src '+csp(css))
page+='\n<!--\n'+(root/'LICENSE').read_text()+(root/'NOTICES.txt').read_text()+(root/'ETHERS-LICENSE.txt').read_text()+'-->\n'
(root/'Seal-0.3.0.html').write_bytes(page.encode())
