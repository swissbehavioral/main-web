/** Read-only dry run. Optional JSON file: ContentRecord[] backup, never a credentials file. */
import {createServer} from 'vite';
import {readFile} from 'node:fs/promises';
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,ws:false},appType:'custom'});
try{
 const {careMigration}=await server.ssrLoadModule('/app/data/care-migration.ts');
 const {pageSeeds}=await server.ssrLoadModule('/app/data/content-seeds.ts');
 const {migrateCareContent}=await server.ssrLoadModule('/app/lib/care-migration.ts');
 if(process.argv[2]){
  const records=JSON.parse(await readFile(process.argv[2],'utf8'));
  if(!Array.isArray(records))throw new Error('Expected a ContentRecord[] backup');
  for(const record of records){const seed=pageSeeds.find(x=>x.id===record.id);for(const state of ['draft','published']){
   const before=record[state];if(!before)continue;
   const after=migrateCareContent(before,seed);
   console.log(JSON.stringify({id:record.id,state,changed:JSON.stringify(before)!==JSON.stringify(after),beforeBlocks:before.body.length,afterBlocks:after.body.length}));
  }}
 }else{
  for(const [id,spec] of Object.entries(careMigration))console.log(JSON.stringify({id,beforeBlocks:spec.before.body.length,afterBlocks:spec.sources.length,preservedSlots:spec.sources.filter(x=>x!==null).length}));
 }
 console.log('Read-only preview complete. No records written.');
}finally{await server.close();}
