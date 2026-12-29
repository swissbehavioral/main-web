import {createServer} from 'vite';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
async function checkPortrait(member) {
  if (!member.photo) return;
  let previous = 0;
  for (const candidate of member.srcSet.split(", ")) {
    const [path, descriptor] = candidate.split(" ");
    const data = await readFile(new URL("../public" + path, import.meta.url));
    assert.equal(data.toString("ascii", 8, 16), "WEBPVP8 ", path);
    const width = data.readUInt16LE(26) & 0x3fff;
    const height = data.readUInt16LE(28) & 0x3fff;
    assert.equal(descriptor, width + "w", path);
    assert(width > previous && width <= member.photoWidth, path);
    assert(Math.abs(height - width * member.photoHeight / member.photoWidth) <= 1, path);
    if (path === member.photo) assert.equal(height, member.photoHeight, path);
    previous = width;
  }
  assert.equal(previous, member.photoWidth);
  assert(member.srcSet.endsWith(member.photo + " " + member.photoWidth + "w"));
}

const directory=await mkdtemp(join(tmpdir(),'sbh-profile-qa-'));
Object.assign(process.env,{APPWRITE_ENDPOINT:'',APPWRITE_PROJECT_ID:'',APPWRITE_API_KEY:'',CONTENT_DIR:directory});
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,ws:false},appType:'custom'});
try {
 const route=await server.ssrLoadModule('/app/routes/team-profile.tsx');
 const {team,hasStaffProfile}=await server.ssrLoadModule('/app/data/team.ts');
 const {localeData}=await server.ssrLoadModule('/app/lib/locale.server.ts');
 assert.deepEqual(team.members.filter(hasStaffProfile).map(member=>member.id), ["brian-gadbois", "kelly-caleb", "cecilia-williams", "ali-mirza", "alaa-barhoom", "ashley-quigley"]);
 for(const expected of team.members.filter(hasStaffProfile)){
  const result=await route.loader({params:{member:expected.id}});
  assert.equal(result.member.bio,expected.bio);
  assert.equal(result.member.photo,expected.photo);
  await checkPortrait(result.member);
  for(const locale of ['en','es']){
   const language=await localeData(new Request('https://www.swissbehavioralhealth.com/?lang='+locale));
   const tags=route.meta({loaderData:result,matches:[{id:'root',data:language}]});
   assert(tags.find(t=>t.title)?.title.includes(expected.name));
   assert.equal(tags.find(t=>t.rel==='canonical')?.href,`https://www.swissbehavioralhealth.com/team/${expected.id}${locale==='es'?'?lang=es':''}`);
   assert.equal(tags.find(t=>t.property==='og:type')?.content,'profile');
   assert(!tags.find(t=>t.title)?.title.includes(",  |"));
   const image=tags.find(t=>t.property==='og:image').content;
   assert(new URL(image).pathname!=='/');
   if(expected.photo){
    assert(image.endsWith(expected.photo));
    assert.equal(tags.find(t=>t.property==='og:image:alt')?.content,expected.name);
   }
   if(locale==='es'){
    for(const paragraph of expected.bio.split("\n\n"))assert(language.dictionary[paragraph.toLowerCase().trim().replace(/\s+/g," ")],expected.id+" Spanish biography");
   }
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
