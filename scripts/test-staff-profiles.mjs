import {createServer} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const directory=await mkdtemp(join(tmpdir(),'sbh-profile-qa-'));
Object.assign(process.env,{APPWRITE_ENDPOINT:'',APPWRITE_PROJECT_ID:'',APPWRITE_API_KEY:'',CONTENT_DIR:directory});
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,ws:false},appType:'custom'});
try {
 const route=await server.ssrLoadModule('/app/routes/team-profile.tsx');
 const {team,hasStaffProfile}=await server.ssrLoadModule('/app/data/team.ts');
 const {localeData}=await server.ssrLoadModule('/app/lib/locale.server.ts');
 assert.deepEqual(team.members.filter(hasStaffProfile).map(member=>member.id), ["brian-gadbois","kelly-caleb"]);
 for(const expected of team.members.filter(hasStaffProfile)){
  const result=await route.loader({params:{member:expected.id}});
  assert.equal(result.member.bio,expected.bio);
  assert.equal(result.member.photo,expected.photo);
  for(const locale of ['en','es']){
   const language=await localeData(new Request('https://www.swissbehavioralhealth.com/?lang='+locale));
   const tags=route.meta({loaderData:result,matches:[{id:'root',data:language}]});
   assert(tags.find(t=>t.title)?.title.includes(expected.name));
   assert.equal(tags.find(t=>t.rel==='canonical')?.href,`https://www.swissbehavioralhealth.com/team/${expected.id}${locale==='es'?'?lang=es':''}`);
   assert.equal(tags.find(t=>t.property==='og:type')?.content,'profile');
  }
 }
 const unavailable = ['missing-profile', 'angela-turner', 'jey-roche'];
 for (const member of unavailable)
   await assert.rejects(()=>route.loader({params:{member}}),error=>error.init?.status===404);
 const sitemap=await server.ssrLoadModule('/app/routes/sitemap.ts');
 const xml=await (await sitemap.loader({request:new Request('https://www.swissbehavioralhealth.com/sitemap.xml')})).text();
 for(const member of team.members.filter(hasStaffProfile))assert(xml.includes('/team/'+member.id));
 for(const member of unavailable)assert(!xml.includes('/team/'+member));
 console.log('PASS: published profile routes preserve supplied biographies and portraits; English/Spanish metadata and canonicals; unknown profile returns 404; profile URLs included in sitemap. Isolated local storage only.');
}finally{await server.close();await rm(directory,{recursive:true,force:true});}
