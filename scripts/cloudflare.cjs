// Publish only the verified static game. No Functions, paid plan, domain purchase or saves.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),config=require('../cloudflare.json');
const env={...process.env,WRANGLER_SEND_METRICS:'false'};
const adapter=path.resolve(root,'../audit/cloudflare-tools');
if(fs.existsSync(path.join(adapter,'node_modules/@napi-rs/keyring')))env.npm_config_prefix=adapter;
const wrangler=path.join(root,'node_modules/wrangler/bin/wrangler.js');
function run(args,quiet=false) {
  const result=spawnSync(process.execPath,[wrangler,...args],{cwd:root,env,stdio:quiet?'pipe':'inherit',encoding:'utf8',windowsHide:true});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error(quiet?'Cloudflare sign-in is required. Run npm run cloudflare:login.':'Cloudflare command failed. No paid services were requested.');
  return result.stdout;
}
try {
  if(process.argv[2]==='login') {
    run(['login','--scopes','account:read','user:read','pages:write','--use-keyring']);
  } else {
    run(['whoami','--json'],true);
    require('./build-web.cjs');
    const output=path.join(root,'dist/web'),manifest=JSON.parse(fs.readFileSync(path.join(output,'asset-manifest.json')));
    const expected=new Set([...Object.keys(manifest.files),'asset-manifest.json']);
    function audit(dir) {for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Deployment contains a symlink');if(entry.isDirectory())audit(p);else if(!expected.has(path.relative(output,p).replaceAll('\\','/')))throw Error('Unexpected deployment file: '+entry.name);}}
    audit(output);
    run(['pages','deploy','dist/web','--project-name',config.project,'--branch',config.branch,'--commit-dirty=true']);
    console.log('Permanent game address: '+config.url);
  }
} catch(error) {console.error(error.message);process.exitCode=1;}
