import test from 'node:test';
import assert from 'node:assert/strict';
import {appendRestoredSections} from '../app/lib/content-migrations.ts';
const block=(i)=>({type:'paragraph',text:`Client copy ${i}`,slot:`page-team:${i}`});
const old={id:'page-team',title:'Client edited title',body:Array.from({length:14},(_,i)=>block(i))};
const seed={...old,title:'Original title',body:[...old.body,block(14),block(15)]};
test('Restored section migration preserves existing client edits and does not mutate stored content',()=>{
 const doc=structuredClone(old);doc.body[0].text='Client edited paragraph';
 const before=structuredClone(doc),result=appendRestoredSections(doc,seed);
 assert.equal(result.title,doc.title);assert.equal(result.body.length,16);
 assert.deepEqual(result.body.slice(0,14),doc.body);
 assert.deepEqual(doc,before);
 assert.notEqual(result.body[14],seed.body[14]);
 assert.equal(appendRestoredSections(result,seed),result);
});
test('Restored migration rejects unrelated, truncated or reordered schemas',()=>{
 const unrelated={...old,id:'other'};assert.equal(appendRestoredSections(unrelated,seed),unrelated);
 const truncated={...old,body:old.body.slice(0,10)};assert.equal(appendRestoredSections(truncated,seed),truncated);
 const reordered=structuredClone(old);reordered.body[0].slot='page-team:9';assert.equal(appendRestoredSections(reordered,seed),reordered);
});

import {updateInsurancePolicy} from '../app/lib/content-migrations.ts';
test('Insurance privacy upgrades exact stock list entries and preserves client edits',()=>{
 const old='Insurance requests: contact details, insurer name and your permission to contact you. The current form does not request an insurance member ID.';
 const doc={id:'page-privacy',body:[{type:'list',text:'Client-customized first line\n'+old+'\nClient-customized last line'},{type:'paragraph',text:'Client-specific privacy wording'}]};
 const next=updateInsurancePolicy(doc);assert(next.body[0].text.includes('encrypted in storage'));assert(next.body[0].text.startsWith('Client-customized first line\n'));assert(next.body[0].text.endsWith('\nClient-customized last line'));assert.equal(next.body[1].text,doc.body[1].text);assert(doc.body[0].text.includes('does not request'));assert.equal(updateInsurancePolicy({...doc,id:'page-home'}).body[0].text,doc.body[0].text);
});

test("privacy storage disclosures upgrade once and retain customized cookie wording", () => {
  const signIn = "sbh_admin_session — first-party, HttpOnly staff authentication cookie lasting up to 8 hours. It is used for staff sign-in, not ordinary browsing.";
  const notice = "sbh-notice-dismissed — sessionStorage preference used after you dismiss the website notice; it lasts for the browser tab session.";
  const doc = {id:"page-privacy",body:[{type:"list", text:[signIn,notice].join("\n")}]};
  const result = updateInsurancePolicy(doc);
  assert.match(result.body[0].text, /sbh_language/);
  assert.doesNotMatch(result.body[0].text, /sbh-notice-dismissed/);
  assert.equal(result.body[0].text.match(/sbh-alerts:/g)?.length,1);
  assert.deepEqual(updateInsurancePolicy(result),result);
  const duplicate = structuredClone(result);
  duplicate.body[0].text += "\n" + result.body[0].text.split("\n")[1];
  assert.deepEqual(updateInsurancePolicy(duplicate),result);
  const custom = {id:"page-privacy",body:[{type:"list", text:signIn+"\nsbh-alerts:* — updated explanation"}]};
  assert.deepEqual(updateInsurancePolicy(custom),custom);
});
