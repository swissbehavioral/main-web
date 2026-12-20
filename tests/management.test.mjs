import test from 'node:test';
import assert from 'node:assert/strict';
import { can, canWork, roleFromLabels } from '../app/lib/permissions.ts';
import { filterLeads, csvCell, leadsCsv, leadPage, leadPageLinks } from '../app/lib/lead-filters.ts';
import { contactHref, validateLead } from '../app/lib/validation.ts';
const lead={id:'one',kind:'insurance',status:'new',name:'Example',createdAt:'2026-03-08T04:59:59Z',assignedTo:'agent',verificationStatus:'pending'};
test('Result pages are whole numbers within the available range',()=>{
 assert.equal(leadPage(null, 0), 1);
 assert.equal(leadPage('2', 51), 2);
 assert.equal(leadPage('99', 51), 3);
 for(const raw of ['-1','1.5','Infinity','abc']) assert.equal(leadPage(raw, 51), 1);
});
test('Page navigation keeps nearby pages and the ends visible without expanding large directories',()=>{
 assert.deepEqual(leadPageLinks(1, 0), [1]);
 assert.deepEqual(leadPageLinks(2, 100), [1, 2, 3, 4]);
 assert.deepEqual(leadPageLinks(1, 250), [1, 2, null, 10]);
 assert.deepEqual(leadPageLinks(5, 250), [1, null, 4, 5, 6, null, 10]);
 assert.deepEqual(leadPageLinks(9, 250), [1, null, 8, 9, 10]);
 assert.deepEqual(leadPageLinks(99, 250), [1, null, 9, 10]);
});
test('Contact links encode addresses and reject invalid values',()=>{
 assert.equal(contactHref('email','user+test@example.com'),'mailto:user%2Btest%40example.com');
 assert.equal(contactHref('phone','+1 (202) 555-0100'),'tel:+12025550100');
 assert.equal(contactHref('email','not an address'),undefined);
 assert.equal(contactHref('phone','javascript:1234567'),undefined);
});
test('Roles default deny; representatives only work their assignments',()=>{
 assert.equal(roleFromLabels([]),undefined);assert.equal(can('viewer','edit'),false);assert.equal(can('agent','delete'),false);assert.equal(can('manager','staff'),false);assert.equal(can('manager','export'),true);assert.equal(canWork('agent','a','b'),false);assert.equal(canWork('agent','a','a'),true);assert.equal(canWork('viewer','a','a'),false);
});
test('Calendar includes full Eastern day across daylight saving boundary',()=>{
 const leads=[lead,{...lead,id:'two',createdAt:'2026-03-08T05:00:00Z'},{...lead,id:'three',createdAt:'2026-03-09T03:59:59Z'},{...lead,id:'four',createdAt:'2026-03-09T04:00:00Z'}];
 assert.deepEqual(filterLeads(leads,new URLSearchParams('from=2026-03-08&to=2026-03-08')).map(l=>l.id),['two','three']);
});
test('Records with invalid received dates remain visible unless a date filter is applied',()=>{
 const invalid={...lead,id:'invalid',createdAt:'not-a-date'};
 assert.deepEqual(filterLeads([invalid,lead],new URLSearchParams()).map(item=>item.id),['invalid','one']);
 assert.deepEqual(filterLeads([invalid,lead],new URLSearchParams('from=2026-03-01')).map(item=>item.id),['one']);
});
test('Deleted leads excluded by default; combined filters apply',()=>{
 const leads=[lead,{...lead,id:'deleted',status:'deleted'},{...lead,id:'other',assignedTo:'other'}];
 assert.equal(filterLeads(leads,new URLSearchParams()).length,2);assert.equal(filterLeads(leads,new URLSearchParams('status=deleted'))[0].id,'deleted');assert.equal(filterLeads(leads,new URLSearchParams('assignedTo=agent&kind=insurance&verification=pending&q=exam')).length,1);
});
test('CSV escapes quotes, newlines, and spreadsheet formulas',()=>{
 assert.equal(csvCell('=1+1'),'"\'=1+1"');assert.equal(csvCell(' \t@SUM(A1)'),'"\' \t@SUM(A1)"');assert.equal(csvCell('a,"b"\nc'),'"a,""b""\nc"');
});
test('CSV distinguishes missing staff names from unassigned records',()=>{
 const csv=leadsCsv([lead,{...lead,id:'unassigned',assignedTo:''}],{});
 assert.match(csv,/"Assigned \(name unavailable\)"/);
 assert.match(csv,/"Unassigned"/);
 assert.match(leadsCsv([lead],{agent:'Taylor'}),/"Taylor"/);
});
test('Insurance validation mirrors required UI fields and rejects invalid contact details',()=>{
 const valid={kind:'insurance',name:'QA User',email:'',phone:'2025550100',insurer:'Test insurer',message:'',consent:true};assert.deepEqual(validateLead(valid),{});assert(validateLead({...valid,phone:''}).phone);assert(validateLead({...valid,insurer:''}).insurer);assert(validateLead({...valid,consent:false}).consent);assert(validateLead({...valid,email:'bad'}).email);assert(validateLead({...valid,phone:'bad'}).phone);
});
test('Directory and CSV share lead scope and insurance follow-up filters', () => {
  const records = [
    lead,
    {...lead, id: 'follow-up', verificationStatus: 'needs_information'},
    {...lead, id: 'verified', verificationStatus: 'verified'},
    {...lead, id: 'inquiry', kind: 'inquiry'},
  ];
  assert.deepEqual(filterLeads(records, new URLSearchParams('scope=leads')).map(item => item.id), ['inquiry']);
  assert.deepEqual(filterLeads(records, new URLSearchParams('kind=insurance&verification=to_review')).map(item => item.id), ['one', 'follow-up']);
});
