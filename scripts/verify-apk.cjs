// Read an APK ZIP without extracting or trusting its filesystem paths.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const apk=process.argv[2];if(!apk){console.error('Usage: node scripts/verify-apk.cjs path/to/game.apk');process.exit(1);}
const manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/web/asset-manifest.json'),'utf8'));
const bytes=fs.readFileSync(apk),entries=new Map();let eocd=-1;
for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(bytes.readUInt32LE(i)===0x06054b50){eocd=i;break;}
if(eocd<0)throw Error('Not a supported APK/ZIP');
let offset=bytes.readUInt32LE(eocd+16),count=bytes.readUInt16LE(eocd+10);
for(let i=0;i<count;i++){
 if(bytes.readUInt32LE(offset)!==0x02014b50)throw Error('Invalid ZIP directory');
 const method=bytes.readUInt16LE(offset+10),size=bytes.readUInt32LE(offset+20),nameLen=bytes.readUInt16LE(offset+28),extra=bytes.readUInt16LE(offset+30),comment=bytes.readUInt16LE(offset+32),local=bytes.readUInt32LE(offset+42);
 const name=bytes.subarray(offset+46,offset+46+nameLen).toString();
 entries.set(name,{method,size,local});offset+=46+nameLen+extra+comment;
}
let failures=[];
for(const [name,expected] of Object.entries(manifest.files)){
 const entry=entries.get('assets/public/'+name)||entries.get('assets/www/'+name);
 if(!entry){failures.push(name+': missing');continue;}
 const start=entry.local+30+bytes.readUInt16LE(entry.local+26)+bytes.readUInt16LE(entry.local+28),compressed=bytes.subarray(start,start+entry.size);
 const data=entry.method===8?zlib.inflateRawSync(compressed):entry.method===0?compressed:null;
 if(!data||crypto.createHash('sha256').update(data).digest('hex')!==expected)failures.push(name+': differs');
}
if(failures.length){console.error('APK does not contain this web release:\n'+failures.join('\n'));process.exitCode=1;}else console.log('APK contains every verified asset from '+manifest.revision);
