const fs=require('fs'),path=require('path'),esbuild=require('esbuild');process.chdir(__dirname);
const read=name=>fs.readFileSync(name,'utf8'),data={};
for (const dir of ['human/ready','scanned/ready','content']) for(const f of fs.readdirSync(dir).filter(s=>s!=='alps.jpg'&&/\.(mp4|jpg|bin|glb)$/.test(s)))data[f]=fs.readFileSync(dir+'/'+f).toString('base64');
data.notices=fs.readdirSync('credits').filter(f=>/\.(md|txt)$/.test(f)).map(f=>read('credits/'+f)).join('\n\n');
const code=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['app/main.js'],target:'es2021',format:'iife',bundle:true,write:false,minify:true,legalComments:'inline'}).outputFiles[0].text;
const html=read('app/index.html').replace('__JS__',()=>code).replace('__DATA__',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html);console.log((html.length/1e6).toFixed(2),'MB',Object.keys(data).length,'resources');
