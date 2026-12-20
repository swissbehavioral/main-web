export function sanitizeLibrarySearch(raw: string) {
 const source=new URLSearchParams(raw.slice(0,2048)), result=new URLSearchParams();
 for(const key of ['view','q','category','status','page','sort']) {
  const value=source.get(key);
  if(value && value.length<=256) result.set(key,value);
 }
 return result.toString();
}
export function withLibraryContext(path: string, search: string) {
 const safe=sanitizeLibrarySearch(search);
 if(!safe)return path;
 const [pathname,query='']=path.split('?');
 const params=new URLSearchParams(query);
 params.set('library',safe);
 return pathname+'?'+params;
}
export function sanitizeChatSearch(raw: string) {
 const source=new URLSearchParams(raw.slice(0,2048)), result=new URLSearchParams();
 const id=source.get('id'), status=source.get('status'), queue=source.get('queue'), q=source.get('q');
 if(id && /^[a-zA-Z0-9_-]{1,36}$/.test(id))result.set('id',id);
 if(status && ['open','closed','all','deleted'].includes(status))result.set('status',status);
 if(q && q.length<=256)result.set('q',q);
 if(queue && (['all','mine','unassigned'].includes(queue) || /^staff:[a-zA-Z0-9_-]{1,36}$/.test(queue)))result.set('queue',queue);
 return result.toString();
}
export function withChatContext(path: string, search: string) {
 const chat=sanitizeChatSearch(search);
 return chat ? path+'?'+new URLSearchParams({chat}) : path;
}
export function chatAfterOrganize(search: string, intent: "trash" | "restore", id: string) {
 const params=new URLSearchParams(sanitizeChatSearch(search));
 params.set('status',intent==='trash'?(params.get('status')==='all'?'all':'open'):'closed');
 if(intent==='trash')params.delete('id'); else params.set('id',id);
 return '/admin/chat?'+params;
}
export function deletedLeadsView(search: string, kind: string) {
 const source=new URLSearchParams(search.slice(0,2048)), params=new URLSearchParams({status:'deleted'});
 for(const key of ['q','kind','assignedTo','from','to','verification','order']) {
  const value=source.get(key);if(value && value.length<=256)params.set(key,value);
 }
 params.set('notice','deleted');
 return `/admin/${kind==='insurance'?'insurance':'leads'}?${params}`;
}
export function contentPreviewUrl(id: string, section: string | undefined, library: string, member?: string) {
 const params=new URLSearchParams();
 if(member && /^[a-z0-9-]{1,80}$/.test(member))params.set('member',member);
 if(section && /^[a-z0-9-]{1,80}$/.test(section))params.set('section',section);
 const safe=sanitizeLibrarySearch(library);
 if(safe)params.set('library',safe);
 return `/admin/content/${encodeURIComponent(id)}/preview`+(params.size?'?'+params:'');
}
/** Deterministic parents work for direct links and never rely on browser history. */
export function adminBackLink(path:string,search='',kind?:string):{to:string;label:string}|undefined {
 if(path==='/admin' || path==='/admin/')return undefined;
 if(/^\/admin\/content\/[^/]+\/preview\/?$/.test(path)){
  const source=new URLSearchParams(search), params=new URLSearchParams(), section=source.get('section');
  if(section && /^[a-z0-9-]{1,80}$/.test(section))params.set('section',section);
  const library=sanitizeLibrarySearch(source.get('library')||'');if(library)params.set('library',library);
  return {to:path.replace(/\/preview\/?$/,'')+(params.size?'?'+params:''),label:'Back to editor'};
 }
 if(/^\/admin\/content\/[^/]+\/?$/.test(path)){
  const params=new URLSearchParams(sanitizeLibrarySearch(new URLSearchParams(search).get('library')||''));
  if(kind==='post')params.set('view','blog'); else params.delete('view');
  return {to:'/admin/content'+(params.size?'?'+params:''),label:kind==='post'?'Back to blog articles':'Back to website pages'};
 }
 if(path.startsWith('/admin/leads/')){
  const chat=sanitizeChatSearch(new URLSearchParams(search).get('chat')||'');
  if(new URLSearchParams(chat).has('id'))return {to:'/admin/chat?'+chat,label:'Back to conversation'};
  return kind==='insurance'?{to:'/admin/insurance'+search,label:'Back to insurance inquiries'}:{to:'/admin/leads'+search,label:'Back to leads & inquiries'};
 }
 if(path==='/admin/chat'){
  const params=new URLSearchParams(search);
  if(params.has('id')){params.delete('id');return {to:'/admin/chat'+(params.size?'?'+params.toString():''),label:'Back to inbox'};}
 }
 return {to:'/admin',label:'Back to dashboard'};
}
