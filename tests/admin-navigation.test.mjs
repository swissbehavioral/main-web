import test from 'node:test';import assert from 'node:assert/strict';
import {adminBackLink,chatAfterOrganize,contentPreviewUrl,deletedLeadsView,withChatContext,withLibraryContext} from '../app/lib/admin-navigation.ts';
test('Admin parents are deterministic for direct links and respect content kind',()=>{
 assert.equal(adminBackLink('/admin'),undefined);
 assert.deepEqual(adminBackLink('/admin/content/page-home'),{to:'/admin/content',label:'Back to website pages'});
 assert.deepEqual(adminBackLink('/admin/content/post-one','','post'),{to:'/admin/content?view=blog',label:'Back to blog articles'});
 assert.equal(adminBackLink('/admin/content/page-home/preview').to,'/admin/content/page-home');
 assert.equal(adminBackLink('/admin/leads/123').to,'/admin/leads');
 assert.equal(adminBackLink('/admin/leads/123','','insurance').to,'/admin/insurance');
 for(const path of ['/admin/staff','/admin/content','/admin/chat'])assert.equal(adminBackLink(path).to,'/admin');
});
test('Leaving a chat thread keeps inbox filters and removes only its selection',()=>{
 assert.deepEqual(adminBackLink('/admin/chat','?status=closed&queue=mine&q=example&id=abc'),{to:'/admin/chat?status=closed&queue=mine&q=example',label:'Back to inbox'});
});
test('Moving or restoring a conversation preserves inbox filters',()=>{
 const search='?status=deleted&queue=mine&q=Taylor&id=chat_1&redirect=https://evil.test';
 assert.equal(chatAfterOrganize(search,'trash','chat_1'),'/admin/chat?status=open&q=Taylor&queue=mine');
 assert.equal(chatAfterOrganize(search,'restore','chat_1'),'/admin/chat?id=chat_1&status=closed&q=Taylor&queue=mine');
 assert.equal(chatAfterOrganize('?queue=staff%3Astaff_1','trash','chat_1'),'/admin/chat?queue=staff%3Astaff_1&status=open');
 assert.equal(chatAfterOrganize('?status=all&queue=staff%3Astaff_1','trash','chat_1'),'/admin/chat?status=all&queue=staff%3Astaff_1');
});
test('Returning from a record keeps the directory filters and page',()=>{
 const search='?q=example&status=new&page=2';
 assert.deepEqual(adminBackLink('/admin/leads/123',search),{to:'/admin/leads'+search,label:'Back to leads & inquiries'});
 assert.deepEqual(adminBackLink('/admin/leads/123',search,'insurance'),{to:'/admin/insurance'+search,label:'Back to insurance inquiries'});
});
test('Moving an inquiry to Deleted preserves useful filters and resets pagination',()=>{
 const search='?q=Taylor&assignedTo=staff&from=2026-01-01&page=4&status=new&redirect=https://evil.test';
 assert.equal(deletedLeadsView(search,'insurance'),'/admin/insurance?status=deleted&q=Taylor&assignedTo=staff&from=2026-01-01&notice=deleted');
 assert.equal(deletedLeadsView('?chat=id%3Dabc','inquiry'),'/admin/leads?status=deleted&notice=deleted');
});
test('A lead opened from chat returns to the same conversation and filters',()=>{
 const path=withChatContext('/admin/leads/123','?id=chat_1&status=open&q=Taylor&queue=mine&redirect=https%3A%2F%2Fevil.test');
 const search=new URL('http://localhost'+path).search;
 assert.deepEqual(adminBackLink('/admin/leads/123',search),{to:'/admin/chat?id=chat_1&status=open&q=Taylor&queue=mine',label:'Back to conversation'});
 const unsafe='?chat='+encodeURIComponent('id=../../bad&redirect=https://evil.test');
 assert.equal(adminBackLink('/admin/leads/123',unsafe).to.startsWith('/admin/leads?'),true);
});
test('Content editor preserves library filters without accepting a return URL',()=>{
 const edit=withLibraryContext('/admin/content/page-team?section=doctor','view=pages&q=therapy&category=Team&page=2&redirect=https%3A%2F%2Fevil.test');
 const search=new URL('http://localhost'+edit).search;
 assert.equal(new URLSearchParams(search).get('section'),'doctor');
 assert.deepEqual(adminBackLink('/admin/content/page-team',search,'page'),{to:'/admin/content?q=therapy&category=Team&page=2',label:'Back to website pages'});
 const post=withLibraryContext('/admin/content/post-one','view=blog&status=Published&q=care&sort=title');
 assert.deepEqual(adminBackLink('/admin/content/post-one',new URL('http://localhost'+post).search,'post'),{to:'/admin/content?view=blog&q=care&status=Published&sort=title',label:'Back to blog articles'});
});
test('Returning from a saved preview retains the editor section and library filters',()=>{
 const preview=contentPreviewUrl('page-team','doctor','q=therapy&page=2&redirect=https://evil.test','doctor');
 const url=new URL('http://localhost'+preview);
 assert.equal(url.searchParams.get('member'),'doctor');
 const back=adminBackLink(url.pathname,url.search);
 const params=new URL('http://localhost'+back.to).searchParams;
 assert.equal(params.get('section'),'doctor');
 assert.equal(params.get('library'),'q=therapy&page=2');
 assert.equal(params.has('member'),false);
});
