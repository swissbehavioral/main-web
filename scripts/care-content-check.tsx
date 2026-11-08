import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { LocaleProvider } from '../app/components/locale';
import FaqPage from '../app/components/original-pages/faq';
import { allFaqs } from '../app/data/faqs';
import { translateText } from '../app/lib/locale';
import assert from 'node:assert/strict';
import {careMigration} from '../app/data/care-migration';
import {migrateCareContent} from '../app/lib/care-migration';
import {pageSeeds} from '../app/data/content-seeds';
import {careStatus,treatmentAreas,support} from '../app/data/care';
import {validatePageStructure} from '../app/lib/page-copy';
import type {ContentDocument} from '../app/lib/content.types';
import es from '../app/locales/es.json';
export function checkCareContent(){
 const router=createMemoryRouter([{path:'*',element:<LocaleProvider locale="es" dictionary={es}><FaqPage/></LocaleProvider>}]);
 const html=renderToStaticMarkup(<RouterProvider router={router}/>);
 const schemaText=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
 assert(schemaText,'FAQ structured data missing');
 const schema=JSON.parse(schemaText);
 assert.equal(schema.mainEntity.length,allFaqs.length);
 allFaqs.forEach((faq,index)=>{
  assert.equal(schema.mainEntity[index].name,translateText(faq.q,es));
  assert.equal(schema.mainEntity[index].acceptedAnswer.text,translateText(faq.a,es));
 });

 for(const [id,spec] of Object.entries(careMigration)){
  const seed=pageSeeds.find(x=>x.id===id)!;
  const old=structuredClone(spec.before) as unknown as ContentDocument;
  const migrated=migrateCareContent(old,seed);
  assert.deepEqual(migrated.body,seed.body,id+': stock upgrade');
  assert.deepEqual(validatePageStructure(seed,migrated),[]);
  assert.deepEqual(migrateCareContent(migrated,seed),migrated,id+': repeat migration');
  for(let i=0;i<old.body.length;i++){
   const edited=structuredClone(old);edited.body[i].text='Client edit '+i;
   const next=migrateCareContent(edited,seed);
   assert(next.body.some(block=>block.text==='Client edit '+i),id+': every client slot preserved');
   assert.equal(edited.body[i].text,'Client edit '+i);
  }
  const draft=structuredClone(old);draft.title='Unpublished title';
  assert.equal(migrateCareContent(draft,seed).title,'Unpublished title');
  assert.equal(migrateCareContent(old,seed).title,seed.title);
 }
 for(const [id,length] of Object.entries({'page-home':43,'page-about':13,'page-treatment':20})){
  const old=structuredClone(careMigration[id as keyof typeof careMigration].before) as unknown as ContentDocument;
  old.body=old.body.slice(0,length);old.body[0].text='Historical edit';
  const next=migrateCareContent(old,pageSeeds.find(x=>x.id===id));
  assert(next.body.some(block=>block.text==='Historical edit'));
  assert.equal(next.body.length,pageSeeds.find(x=>x.id===id)!.body.length);
 }
 const texts:string[]=[];
 function visit(value:unknown,key=''){
  if(typeof value==='string'&&!['slug'].includes(key))texts.push(value);
  else if(value&&typeof value==='object')Object.entries(value).forEach(([k,v])=>visit(v,k));
 }
 visit({careStatus,treatmentAreas,support});
 for(const text of texts)assert((es as Record<string,string>)[text.replace(/\s+/g,' ').trim().toLowerCase()],'Spanish care text missing: '+text);
 assert(careStatus.levels.includes('not currently advertised as available'));
 assert(careStatus.psychiatry.includes('planned'));
 assert(!JSON.stringify(support).match(/-10|\+10|Pivot Point/));
 console.log('PASS: care migration preserves every client slot and draft boundary, handles historical schemas, is repeatable, and core care content has Spanish parity.');
}
