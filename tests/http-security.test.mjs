import test from 'node:test';
import assert from 'node:assert/strict';
import {createNonce,securityHeaders,productionConfigurationErrors,readFormData} from '../app/lib/http-security.server.ts';
test('Production security policy uses unique nonces, HTTPS and private admin caching',()=>{
 const a=createNonce(),b=createNonce();assert.notEqual(a,b);
 const headers=securityHeaders('https://example.com/admin/content',a,true,'https://backend.example/v1');
 assert(headers['Content-Security-Policy'].includes(`'nonce-${a}'`));
 assert(!headers['Content-Security-Policy'].includes('unsafe-eval'));
 assert.equal(headers['X-Frame-Options'],'DENY');assert(headers['Strict-Transport-Security']);
 assert.equal(headers['Cache-Control'],'no-store, private');
 assert(!securityHeaders('http://localhost/',a,true)['Strict-Transport-Security']);
});
test('Production refuses weak secrets, local storage and shared staff login',()=>{
 assert.equal(productionConfigurationErrors({}).length,3);
 assert.deepEqual(productionConfigurationErrors({SESSION_SECRET:'a'.repeat(64),APPWRITE_ENDPOINT:'https://backend.example/v1',APPWRITE_PROJECT_ID:'project',APPWRITE_API_KEY:'key',APPWRITE_AUTH_ENABLED:'true'}),[]);
});
test('Form limits cover normal and chunked oversized requests',async()=>{
 const request=new Request('https://example.com/api/lead',{method:'POST',body:new URLSearchParams({name:'Sample'})});
 assert.equal((await readFormData(request)).get('name'),'Sample');
 const stream=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(32769));controller.close();}});
 await assert.rejects(readFormData(new Request('https://example.com/api/lead',{method:'POST',body:stream,duplex:'half'})),error=>error.status===413);
});
test('Preview domains stay out of search while production and private route policies remain distinct',()=>{
 const nonce=createNonce();
 assert.equal(securityHeaders('https://main-web.marketing-4b5.workers.dev/',nonce,true)['X-Robots-Tag'],'noindex, follow');
 assert.equal(securityHeaders('https://www.swissbehavioralhealth.com/',nonce,true)['X-Robots-Tag'],undefined);
 assert.equal(securityHeaders('https://main-web.marketing-4b5.workers.dev/admin/chat',nonce,true)['X-Robots-Tag'],'noindex, nofollow, noarchive');
});
test("Staff form posts retain their origin and external navigation never receives workspace URLs",()=>{
  assert.equal(securityHeaders('https://example.com/admin/login','nonce',true)['Referrer-Policy'],'same-origin');
  assert.equal(securityHeaders('https://example.com/admin/leads/one','nonce',true)['Referrer-Policy'],'same-origin');
  assert.equal(securityHeaders('https://example.com/','nonce',true)['Referrer-Policy'],'no-referrer');
});
