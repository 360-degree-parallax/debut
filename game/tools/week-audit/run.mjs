import {createServer} from 'vite'
const v=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
try {await v.ssrLoadModule('/tools/week-audit/'+(process.argv[2]==='probe'?'probe':'sim')+'.js')} finally {await v.close()}
