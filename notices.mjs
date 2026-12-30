import fs from 'node:fs';
const packages=JSON.parse(fs.readFileSync('package-lock.json')).packages;
const output=[];
for(const [dir,p] of Object.entries(packages)){
  if(!dir || p.dev)continue;
  const file=fs.readdirSync(dir).find(f=>/^licen[cs]e(\.md|\.txt)?$/i.test(f));
  if(!file)throw Error(dir);
  output.push(dir+' '+p.version+'\n'+fs.readFileSync(dir+'/'+file,'utf8'));
}
fs.writeFileSync('dist/THIRD_PARTY_NOTICES.txt',output.join('\n\n'));
