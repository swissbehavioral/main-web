import {careMigration} from '../data/care-migration';
import type {ContentDocument} from './content.types';
/** Project old slots onto the new design, replacing stock copy and retaining client edits.
 * Run on each read; never mutate stored records or write a published draft implicitly.
 */
export function migrateCareContent(doc:ContentDocument,seed?:ContentDocument):ContentDocument {
 const spec=careMigration[doc.id as keyof typeof careMigration];
 if(!seed||!spec)return doc;
 const old=spec.before as unknown as ContentDocument;
 // Idempotence, old restored-section schemas and already migrated content.
 const oldLength=doc.body.length===old.body.length;
 const restoredLength=({'page-home':43,'page-about':13,'page-team':14,'page-treatment':20} as Record<string,number>)[doc.id]===doc.body.length;
 if(!oldLength&&!restoredLength)return doc;
 if(doc.body.some((b,i)=>b.type!==old.body[i]?.type||(b.slot&&b.slot!==`${doc.id}:${i}`)))return doc;
 // Same-length schemas need a stock old field to distinguish a prior version from new copy.
 if(seed.body.length===doc.body.length && !doc.body.some((b,i)=>b.text===old.body[i]?.text&&b.text!==seed.body[i]?.text))return doc;
 const body=seed.body.map((block,i)=>{
  const source=spec.sources[i];
  if(source==null||!doc.body[source])return structuredClone(block);
  const previous=doc.body[source],baseline=old.body[source];
  return {...block,text:previous.text===baseline?.text?block.text:previous.text};
 });
 const result={...doc,body};
 for(const field of ['title','eyebrow','summary','seoTitle','metaDescription'] as const){
  if(doc[field]===old[field])Object.assign(result,{[field]:seed[field]});
 }
 return result;
}
