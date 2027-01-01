// node render.js <outdir> <i> <n> [from to] : worker i of n renders interleaved blocks of 12 frames; skips finished frames
const {open}=require('./shot.js'),fs=require('fs');(async()=>{const[,,o,i,n,a=0,z=1596]=process.argv;fs.mkdirSync(o,{recursive:true});const{p,b,s}=await open('main.js');let c=0;const t=Date.now();
for(let f=+a;f<+z;f++){if(Math.floor(f/12)%+n!==+i)continue;const q=`${o}/${String(f).padStart(5,'0')}.jpg`;if(fs.existsSync(q))continue;const d=await p.evaluate(`frame(${f});document.getElementById('c').toDataURL('image/jpeg',.95)`);fs.writeFileSync(q+'.t',Buffer.from(d.split(',')[1],'base64'));fs.renameSync(q+'.t',q);if(++c%24==0)console.log(i,f,((Date.now()-t)/c|0)+'ms/f')}
await b.close();s.close();console.log('done',i)})();
