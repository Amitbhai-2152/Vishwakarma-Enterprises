// Run for reviewed public code releases, not catalogue/price publishing:
// node scripts/set-app-release.mjs 2026.12.22-13d.2
import fs from 'node:fs';
const version=process.argv[2];
if(process.argv.length!==3 || !/^[0-9]{4}\.[0-9]{2}\.[0-9]{2}-[a-z0-9][a-z0-9.-]{0,39}$/.test(version||'')){
  console.error('Usage: node scripts/set-app-release.mjs YYYY.MM.DD-release-id');
  process.exit(1);
}
const files=['index.html','products.html'].map(name=>{
  const path=new URL('../'+name,import.meta.url);
  const source=fs.readFileSync(path,'utf8');
  const matches=[...source.matchAll(/(<script defer src="js\/app-updates\.js\?[^"]+" data-release=")[^"]+("><\/script>)/g)];
  if(matches.length!==1)throw Error('Expected one release marker in '+name);
  return {path,source:source.replace(matches[0][0],matches[0][1]+version+matches[0][2])};
});
for(const {path,source} of files)fs.writeFileSync(path,source);
fs.writeFileSync(new URL('../app-release.json',import.meta.url),JSON.stringify({version},null,2)+'\n');
console.log('Release marker and both browsing HTML pages set to '+version);
