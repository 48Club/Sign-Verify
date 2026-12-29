const fs=require('fs')
const {metafile}=require('esbuild').buildSync({entryPoints:['safe-entry.js'],outfile:'safe-kit.js',bundle:true,globalName:'SafeKit',platform:'browser',minify:true,metafile:true,define:{'process.env.NODE_ENV':'"production"'}})
const roots=new Set()
for(const [path,info] of Object.entries(metafile.outputs['safe-kit.js'].inputs))if(info.bytesInOutput&&path.startsWith('node_modules/'))roots.add(path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)[0])
let notes=''
for(const root of [...roots].sort()){
 const license=fs.readdirSync(root).find(f=>/^licen[sc]e(\..*)?$/i.test(f))
 if(root==="node_modules/@safe-global/safe-apps-sdk"){notes+=root+"\n"+fs.readFileSync("SDK-LICENSE.txt","utf8")+"\n";continue}
 if(!license)throw Error(root)
 notes+=root+'\n'+fs.readFileSync(root+'/'+license,'utf8')+'\n'
}
fs.writeFileSync('NOTICES.txt',notes)
const defs=require('@safe-global/safe-deployments'),config={}
for(const version of ['1.3.0','1.4.1']){
 const get=name=>defs['get'+name+'Deployment']({network:'56',version}).deployments.canonical
 config[version]={implementations:[get('SafeSingleton').codeHash,get('SafeL2Singleton').codeHash],handler:get('CompatibilityFallbackHandler').codeHash,lib:get('SignMessageLib')}
}
fs.appendFileSync('safe-kit.js','\nSafeKit.deployments='+JSON.stringify(config)+';\n')
