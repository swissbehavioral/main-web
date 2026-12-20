import { readFormData } from "../lib/security.server";
import { useEffect, useRef, useState } from "react";
import { Form, Link, data, redirect, useFetcher, useRevalidator, useNavigation, useLocation, useOutletContext } from "react-router";
import { adminBackLink, chatAfterOrganize, withChatContext } from "../lib/admin-navigation";
import { hasUnseenChatMessage, isNearChatBottom } from "../lib/chat-scroll";
import { messageIdForConversation } from "../lib/chat-message-id";
import { hasChatDrafts } from "../lib/chat-drafts";
import { useUnsavedChanges } from "../lib/use-unsaved-changes";
import { formatFacilityTimestamp } from "../lib/calendar";
import { requireAdmin, requirePermission } from "../lib/auth.server";
import { listConversations, getConversation, listMessages, canReadConversation, canReplyConversation, sendMessage, updateConversation } from "../lib/chat.server";
import { listStaff, validateAssignee } from "../lib/staff.server";
import { can, canWork } from "../lib/permissions";
import { updateLead } from "../lib/leads.server";
import { sameOrigin, privateHeaders, rateLimit } from "../lib/security.server";
import { isAppwriteConfigured } from "../lib/appwrite.server";
import { useChatUpdates } from "../lib/use-chat-updates";
import type { Route } from "./+types/admin.chat";
export async function loader({request}:Route.LoaderArgs) {
  const identity=await requireAdmin(request), params=new URL(request.url).searchParams;
  const enabled=isAppwriteConfigured();
  const [loaded,staff]=await Promise.all([enabled?listConversations(identity).catch(()=>null):[],listStaff().catch(()=>null)]);
  const all=loaded??[];
  const status=['open','closed','all','deleted'].includes(params.get('status')||'')?params.get('status')!:'open',q=(params.get('q')||'').trim();
  const requestedQueue=params.get('queue')||'all';
  const queue=['all','mine','unassigned'].includes(requestedQueue)||(can(identity.role,'assign')&&/^staff:[a-zA-Z0-9_-]{1,36}$/.test(requestedQueue))?requestedQueue:'all';
  const matching=all.filter(c=>(queue==='mine'?c.assignedTo===identity.id:queue==='unassigned'?!c.assignedTo:queue.startsWith('staff:')?c.assignedTo===queue.slice(6):true)&&(!q||`${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase())));
  const conversations=matching.filter(c=>status==='all'?c.status!=='deleted':c.status===status);
  const selected=all.find(c=>c.$id===params.get('id')) || null;
  const loadedMessages=selected?await listMessages(selected.$id).catch(()=>null):[];
  return data({identity,enabled,conversationsUnavailable:loaded===null,messagesUnavailable:loadedMessages===null,staff:staff??[],staffUnavailable:staff===null,conversations,selected,messages:loadedMessages??[],status,q,queue,counts:{all:matching.filter(c=>c.status!=='deleted').length,open:matching.filter(c=>c.status==='open').length,closed:matching.filter(c=>c.status==='closed').length,deleted:matching.filter(c=>c.status==='deleted').length}},{headers:privateHeaders});
}
export async function action({request}:Route.ActionArgs) {
  sameOrigin(request);
  let identity: Awaited<ReturnType<typeof requirePermission>>;
  try { identity=await requirePermission(request,'reply'); }
  catch(error) {
    if(error instanceof Response && error.status>=300 && error.status<400)
      return data({error:'Your session has expired. Your reply was not sent; copy any unsent messages before signing in again.',sessionExpired:true},{status:401,headers:privateHeaders});
    throw error;
  }
  try {
    rateLimit(`staff-chat:${identity.id}`,60);
    const form=await readFormData(request),id=String(form.get('id')),intent=String(form.get('intent'));
    if(form.get('staffId')!==identity.id)
      return data({error:intent==='send'?'The signed-in account changed. Your reply was not sent; copy it before signing in again.':'The signed-in account changed. Your action was not completed; copy any unsent replies before signing in again.',sessionExpired:true},{status:409,headers:privateHeaders});
    const c=await getConversation(id);if(!c||!canReadConversation(identity,c))throw new Response('Conversation not found',{status:404});
    if(intent==='trash'||intent==='restore'){
      await requirePermission(request,'delete');
      if(intent==='restore'&&c.status!=='deleted')return data({error:'This conversation is no longer in Trash. Refresh the inbox to see its current status.',refresh:true},{status:409});
      if(intent==='trash'&&c.status==='deleted')return data({error:'This conversation is already in Trash. Refresh the inbox to see its current status.',refresh:true},{status:409});
      await updateConversation(c,{status:intent==='trash'?'deleted':'closed'});return redirect(chatAfterOrganize(new URL(request.url).search,intent,id));
    }
    if(c.status==='deleted')return data({error:'Restore this conversation before making changes.'},{status:409});
    if(intent==='assign'||intent==='claim') {
      let assignedTo=String(form.get('assignedTo')||'');
      if(intent==='claim') { if(c.assignedTo && c.assignedTo!==identity.id)return data({error:'This chat has already been assigned. Refresh the inbox.',refresh:true},{status:409});assignedTo=identity.id; }
      else await requirePermission(request,'assign');
      await validateAssignee(assignedTo);await updateConversation(c,{assignedTo});
      if(c.leadId) {
        try {
          if(!await updateLead(c.leadId,{assignedTo})) throw new Error('Linked lead unavailable');
        } catch {
          return data({error:`The conversation assignment was saved, but its linked inquiry could not be updated. Open the related lead to check its assignment. Conversation: ${c.name}.`,partial:true,conversationId:id,leadId:c.leadId},{status:503});
        }
      }
      return data({ok:true,conversationId:id,notice:assignedTo?'Conversation assignment updated.':'Conversation unassigned.'});
    }
    if(!canReplyConversation(identity,c))throw new Response('Assign this conversation to yourself before replying.',{status:403});
    if(intent==='close'||intent==='reopen'){
      if((intent==='close'&&c.status!=='open')||(intent==='reopen'&&c.status!=='closed'))return data({error:'This conversation’s status has changed. Refresh the inbox before trying again.',refresh:true},{status:409});
      await updateConversation(c,{status:intent==='close'?'closed':'open'});return data({ok:true,conversationId:id,notice:intent==='close'?'Conversation closed.':'Conversation reopened.'});
    }
    if(intent!=='send')return data({error:'Unknown action.'},{status:400});
    await sendMessage(c,{id:identity.id,name:identity.name||'Admissions team',role:'staff'},String(form.get('body')||''),String(form.get('messageId')||''));return data({ok:true});
  }catch(e){if(e instanceof Response)return data({error:await e.text(),...(e.status===409||e.status===403?{refresh:true}:{})},{status:e.status});return data({error:'Could not complete this action. Please retry; your draft has been kept.'},{status:503});}
}
export default function Inbox({loaderData:d,actionData}:Route.ComponentProps){
  const revalidator=useRevalidator(),reply=useFetcher<typeof action>(),messages=useRef<HTMLDivElement>(null),following=useRef(true),lastConversation=useRef<string | undefined>(undefined),messageIds=useRef<Record<string,string>>({}),sendingFor=useRef(''),navigation=useNavigation();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [replyEdited, setReplyEdited] = useState("");
  const [partialNotices, setPartialNotices] = useState<{id:string;text:string;leadId:string;context:string}[]>([]);
  const [successNotice, setSuccessNotice] = useState<{id:string;text:string} | null>(null);
  const [newMessages, setNewMessages] = useState(false);
  const lastMessage = useRef<string | undefined>(undefined);
  const pendingChatRefresh = useRef(false);
  const checkingSession=useRef(false), mounted=useRef(true);
  const [sessionCheckFailed,setSessionCheckFailed]=useState(false);
  const workspace=useOutletContext<{sessionExpired:boolean}|undefined>();
  useUnsavedChanges(hasChatDrafts(drafts));
  const location = useLocation();
  const replySessionExpired=!!reply.data&&'sessionExpired'in reply.data&&reply.data.sessionExpired===true;
  const current=useRef({drafts,expired:false,busy:false,userId:d.identity.id});
  current.current={drafts,expired:!!workspace?.sessionExpired||replySessionExpired,busy:revalidator.state!=='idle'||reply.state!=='idle'||navigation.state!=='idle',userId:d.identity.id};
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  function refreshChat() {
    if(current.current.expired)return;
    if(current.current.busy||checkingSession.current){pendingChatRefresh.current=true;return;}
    if(!hasChatDrafts(current.current.drafts)){void revalidator.revalidate();return;}
    checkingSession.current=true;
    void fetch('/api/admin/session',{cache:'no-store',redirect:'error'}).then(async response=>{
      if(!mounted.current)return;
      if(response.status===401){pendingChatRefresh.current=false;window.dispatchEvent(new Event('sbh-session-expired'));return;}
      if(!response.ok){setSessionCheckFailed(true);return;}
      const session=await response.json();
      if(!mounted.current)return;
      if(session.userId!==current.current.userId){pendingChatRefresh.current=false;window.dispatchEvent(new Event('sbh-session-expired'));return;}
      setSessionCheckFailed(false);
      if(current.current.expired)return;
      if(current.current.busy){pendingChatRefresh.current=true;return;}
      pendingChatRefresh.current=false;
      void revalidator.revalidate();
    }).catch(()=>{if(mounted.current)setSessionCheckFailed(true);}).finally(()=>{checkingSession.current=false;});
  }
  useChatUpdates(d.enabled&&!workspace?.sessionExpired&&!replySessionExpired,'staff',refreshChat);
  useEffect(()=>{
    if(pendingChatRefresh.current&&!workspace?.sessionExpired&&!replySessionExpired&&revalidator.state==='idle'&&reply.state==='idle'&&navigation.state==='idle'){
      pendingChatRefresh.current=false;
      refreshChat();
    }
  },[revalidator.state,reply.state,navigation.state,workspace?.sessionExpired,replySessionExpired]);
  useEffect(()=>{if(actionData&&'partial'in actionData&&'error'in actionData&&'conversationId'in actionData&&'leadId'in actionData&&typeof actionData.conversationId==='string'&&typeof actionData.leadId==='string'){const id=actionData.conversationId,context=new URLSearchParams(location.search);context.set('id',id);const notice={id,text:actionData.error,leadId:actionData.leadId,context:context.toString()};setPartialNotices(current=>[...current.filter(item=>item.id!==id),notice]);void revalidator.revalidate();}},[actionData]);
  useEffect(()=>{if(actionData&&'notice'in actionData&&typeof actionData.notice==='string'&&'conversationId'in actionData&&typeof actionData.conversationId==='string')setSuccessNotice({id:actionData.conversationId,text:actionData.notice});},[actionData]);
  useEffect(()=>{if(navigation.formMethod==='POST')setSuccessNotice(null);},[navigation.formMethod]);
  useEffect(()=>{
    const conversation=d.selected?.$id;
    if(conversation!==lastConversation.current) { following.current=true; lastMessage.current=undefined; setNewMessages(false); }
    lastConversation.current=conversation;
    if(d.messagesUnavailable)return;
    const latest=d.messages.at(-1)?.$id;
    if(hasUnseenChatMessage(lastMessage.current,latest,following.current)) setNewMessages(true);
    lastMessage.current=latest;
    if(following.current&&messages.current) messages.current.scrollTop=messages.current.scrollHeight;
  },[d.messages,d.messagesUnavailable,d.selected?.$id]);
  useEffect(()=>{if(reply.state==='idle'&&reply.data&&'ok'in reply.data){const sentTo=sendingFor.current;delete messageIds.current[sentTo];setDrafts(current=>{const next={...current};delete next[sentTo];return next;});}},[reply.state,reply.data]);
  const busy=navigation.state!=='idle'||reply.state!=='idle';
  const selected=d.selected,editable=selected&&selected.status!=='deleted'&&canWork(d.identity.role,d.identity.id,selected.assignedTo);
  const assignable=d.staff.filter(s=>s.active&&s.role!=='viewer');
  const assignee=selected&&d.staff.find(s=>s.id===selected.assignedTo);
  return <div className={`management chat-inbox-page ${selected?"has-selected":""}`}>{!d.enabled&&<p className="management-error">Live chat is temporarily unavailable. Please try again shortly.</p>}
    {sessionCheckFailed&&!workspace?.sessionExpired&&<p role="status" className="management-error">Chat updates are delayed because the session could not be checked. Your draft remains here; updates will retry automatically.</p>}
    {d.staffUnavailable&&<div role="status" className="management-error"><p>Staff names and assignment changes are temporarily unavailable. Existing assignments are retained.</p>{!d.conversationsUnavailable&&<button type="button" className="admin-button secondary" disabled={busy||revalidator.state!=='idle'} onClick={()=>void revalidator.revalidate()}>{revalidator.state==='idle'?'Retry loading staff':'Retrying…'}</button>}</div>}
    {d.conversationsUnavailable&&<div role="status" className="management-error"><p>Conversations are temporarily unavailable. Your reply drafts are kept while the inbox retries.</p><button type="button" className="admin-button secondary" disabled={busy||revalidator.state!=='idle'} onClick={()=>void revalidator.revalidate()}>{revalidator.state==='idle'?'Retry loading':'Retrying…'}</button></div>}
    {navigation.formMethod==='POST'&&<p role="status" className="management-help">Updating conversation…</p>}
    {actionData&&'error'in actionData&&!('partial'in actionData)&&<div role="alert" className="management-error"><p>{'sessionExpired'in actionData&&actionData.sessionExpired===true&&workspace?.sessionExpired?'Your action was not completed. Your drafts are still here.':actionData.error}</p>{'sessionExpired'in actionData&&actionData.sessionExpired===true&&!workspace?.sessionExpired&&<p><Link to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname+location.search)}`}>Sign in again</Link></p>}{'refresh'in actionData&&actionData.refresh===true&&<button type="button" className="admin-button secondary" disabled={busy||revalidator.state!=='idle'} onClick={()=>void revalidator.revalidate()}>{revalidator.state==='idle'?'Refresh inbox':'Refreshing…'}</button>}</div>}
    {successNotice&&successNotice.id===d.selected?.$id&&<div role="status" className="management-success"><p>{successNotice.text}</p><button type="button" className="admin-button secondary" onClick={()=>setSuccessNotice(null)}>Dismiss</button></div>}
    {partialNotices.map(notice=><div key={notice.id} role="alert" className="management-error"><p>{notice.text}</p><Link className="admin-button secondary" to={withChatContext(`/admin/leads/${encodeURIComponent(notice.leadId)}`,notice.context)}>Open related lead</Link> <button type="button" className="admin-button secondary" onClick={()=>setPartialNotices(current=>current.filter(item=>item.id!==notice.id))}>Dismiss</button></div>)}
    <div className="chat-workspace"><aside className="messenger-sidebar"><div className="messenger-list-tools">    <nav className="workspace-tabs" aria-label="Conversation views">{(['open','all','closed','deleted'] as const).map(status=><button key={status} aria-current={d.status===status?'page':undefined} form="chat-filter" type="submit" name="status" value={status}>{status==='deleted'?'Trash':status==='all'?'All active':status==='open'?'Open':'Closed'} <span>{d.conversationsUnavailable ? "—" : d.counts[status]}</span></button>)}</nav>
    <Form id="chat-filter" key={`${d.status}:${d.q}:${d.queue}`} method="get" className="chat-filter management-form"><label>Find a visitor<input name="q" defaultValue={d.q} placeholder="Name or email"/></label><label>Queue<select name="queue" defaultValue={d.queue}><option value="all">Everyone</option><option value="mine">Assigned to me</option><option value="unassigned">Unassigned</option>{d.queue.startsWith('staff:')&&!d.staff.some(s=>s.id===d.queue.slice(6))&&<option value={d.queue}>Selected representative (name unavailable)</option>}{can(d.identity.role,'assign')&&d.staff.map(s=><option key={s.id} value={`staff:${s.id}`}>{s.name||s.email}{!s.active?' (inactive)':''}</option>)}</select></label><button className="admin-button secondary" name="status" value={d.status}>Search</button>{(d.q || d.queue !== "all") && <Link className="chat-clear-filters" to={`/admin/chat?status=${d.status}`}>Clear filters</Link>}</Form>
</div><div className="conversation-list" role="region" aria-label="Conversations">{d.conversations.map(c=><Link key={c.$id} to={`/admin/chat?id=${encodeURIComponent(c.$id)}&status=${d.status}&q=${encodeURIComponent(d.q)}&queue=${encodeURIComponent(d.queue)}`} className={c.$id===selected?.$id?'selected':''} aria-current={c.$id===selected?.$id?'page':undefined}><span className="conversation-avatar" aria-hidden="true">{c.name.slice(0,1).toUpperCase()}</span><strong>{c.name}</strong><span>{c.email}</span><small>{c.status==='deleted'?'In Trash':c.status==='closed'?'Closed':c.assignedTo?(d.staff.find(s=>s.id===c.assignedTo)?.name||'Assigned'):'Unassigned'} · Last activity <time dateTime={c.$updatedAt}>{formatFacilityTimestamp(c.$updatedAt)}</time>{drafts[c.$id]?.trim()?' · Draft':''}</small></Link>)}{!d.conversationsUnavailable&&!d.conversations.length&&<p className="management-empty">{d.q || d.queue !== "all" ? "No conversations match these filters. Try another search or clear the filters." : "No conversations in this view."}</p>}</div></aside>
    <section className="conversation-detail" aria-label={selected ? `Conversation with ${selected.name}` : "Conversation details"}>{selected?<><header><Link className="messenger-mobile-back" to={adminBackLink(location.pathname, location.search)?.to || '/admin/chat'}>← Inbox</Link><span className="messenger-header-avatar" aria-hidden="true">{selected.name.slice(0,1).toUpperCase()}</span><div><h3>{selected.name}</h3><p>{selected.email} · {selected.status==='deleted'?'In Trash':selected.status}</p>{selected.leadId&&<Link to={withChatContext(`/admin/leads/${encodeURIComponent(selected.leadId)}`,location.search)}>Open related lead →</Link>}</div>
      {selected.status!=='deleted'&&can(d.identity.role,'reply')&&<Form method="post" onSubmit={event=>{const submitter=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;if(submitter?.value==='close'&&drafts[selected.$id]?.trim()&&!window.confirm("This conversation has an unsent reply. Close it anyway?"))event.preventDefault();}}><input type="hidden" name="id" value={selected.$id}/><input type="hidden" name="staffId" value={d.identity.id}/>{!selected.assignedTo&&<button className="admin-button secondary" name="intent" value="claim" disabled={d.staffUnavailable||busy}>Assign to me</button>}{editable&&<button className="admin-button secondary" name="intent" disabled={busy} value={selected.status==='open'?'close':'reopen'}>{selected.status==='open'?'Close conversation':'Reopen conversation'}</button>}</Form>}</header>
      <details className="messenger-details"><summary>Details & actions</summary><div>      {selected.status!=='deleted'&&can(d.identity.role,'assign')&&<Form method="post" className="chat-assignment"><input type="hidden" name="id" value={selected.$id}/><input type="hidden" name="staffId" value={d.identity.id}/><label>Representative<select name="assignedTo" key={`${selected.$id}:${selected.assignedTo}`} defaultValue={selected.assignedTo} disabled={d.staffUnavailable||busy}><option value="">Unassigned</option>{selected.assignedTo&&!assignable.some(s=>s.id===selected.assignedTo)&&<option value={selected.assignedTo}>{assignee ? `${assignee.name||assignee.email} (no longer assignable)` : "Assigned (name unavailable)"}</option>}{assignable.map(s=><option key={s.id} value={s.id}>{s.name||s.email}</option>)}</select></label><button className="admin-button secondary" name="intent" value="assign" disabled={d.staffUnavailable||busy}>Assign</button></Form>}
      {can(d.identity.role,'delete')&&<details className="chat-organize"><summary>Conversation options</summary><p>{selected.status==='deleted'?'Restore this conversation to the closed inbox.':'Move this conversation to Trash to clear it from the inbox. Messages are retained and can be restored.'}</p><Form method="post" onSubmit={event=>{if(selected.status!=='deleted'&&drafts[selected.$id]?.trim()&&!window.confirm("This conversation has an unsent reply. Move it to Trash anyway?"))event.preventDefault();}}><input type="hidden" name="id" value={selected.$id}/><input type="hidden" name="staffId" value={d.identity.id}/><button className="admin-button secondary" name="intent" disabled={busy} value={selected.status==='deleted'?'restore':'trash'}>{selected.status==='deleted'?'Restore conversation':'Move to Trash'}</button></Form></details>}
</div></details>
      <div ref={messages} onScroll={event=>{const el=event.currentTarget;following.current=isNearChatBottom(el.scrollTop,el.clientHeight,el.scrollHeight);if(following.current)setNewMessages(false);}} id="conversation-messages" className="inbox-messages" role="log" aria-label={`Messages with ${selected.name}`} tabIndex={0} aria-live="polite" aria-relevant="additions">{d.messagesUnavailable?<p role="status" className="management-error">Message history is temporarily unavailable. Your draft is kept while the inbox retries.</p>:!d.messages.length&&<p className="management-empty">The visitor has opened a conversation. You can send a welcome message.</p>}{d.messages.map(m=><article key={m.$id} className={`chat-bubble ${m.senderRole==='visitor'?'from-visitor':'from-staff'}`}><strong>{m.senderName}</strong><p>{m.body}</p><time dateTime={m.$createdAt}>{formatFacilityTimestamp(m.$createdAt)}</time></article>)}</div>
      {d.messagesUnavailable&&<button type="button" className="admin-button secondary" disabled={busy||revalidator.state!=='idle'} onClick={()=>void revalidator.revalidate()}>{revalidator.state==='idle'?'Retry loading messages':'Retrying…'}</button>}
      {newMessages&&!d.messagesUnavailable&&<button type="button" className="admin-button secondary chat-latest" aria-controls="conversation-messages" onClick={()=>{following.current=true;if(messages.current){messages.current.scrollTop=messages.current.scrollHeight;messages.current.focus({preventScroll:true});}setNewMessages(false);}}>New messages · Jump to latest ↓</button>}
      {reply.state==='idle'&&replyEdited!==selected.$id&&sendingFor.current===selected.$id&&reply.data&&'error'in reply.data&&<div role="alert" className="management-error"><p>{replySessionExpired&&workspace?.sessionExpired?'Your reply was not sent. Your draft is still here.':reply.data.error}</p>{replySessionExpired&&!workspace?.sessionExpired&&<p><Link to={`/admin/login?redirectTo=${encodeURIComponent(location.pathname+location.search)}`}>Sign in again</Link></p>}{'refresh'in reply.data&&reply.data.refresh===true&&<><p>Copy your draft before refreshing if your access to this conversation may have changed.</p><button type="button" className="admin-button secondary" disabled={busy||revalidator.state!=='idle'} onClick={()=>void revalidator.revalidate()}>{revalidator.state==='idle'?'Refresh conversation':'Refreshing…'}</button></>}</div>}
      {editable&&selected.status==='open'?<reply.Form key={selected.$id} method="post" className="inbox-compose" aria-busy={reply.state!=="idle"} onSubmit={e=>{e.preventDefault();if(d.messagesUnavailable||busy)return;sendingFor.current=selected.$id;setReplyEdited("");const f=new FormData(e.currentTarget);f.set('messageId',messageIdForConversation(messageIds.current,selected.$id));void reply.submit(f,{method:'post'});}}><input type="hidden" name="id" value={selected.$id}/><input type="hidden" name="intent" value="send"/><input type="hidden" name="staffId" value={d.identity.id}/><label htmlFor="reply-body">Reply to {selected.name}</label><textarea id="reply-body" name="body" aria-describedby={(drafts[selected.$id]?.length || 0) >= 3500 ? "reply-hint reply-count" : "reply-hint"} required maxLength={4000} rows={2} value={drafts[selected.$id]||''} onKeyDown={event=>{if(!d.messagesUnavailable&&event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&window.matchMedia('(pointer:fine)').matches){event.preventDefault();if(reply.state==='idle')event.currentTarget.form?.requestSubmit();}}} onChange={event=>{setReplyEdited(selected.$id);delete messageIds.current[selected.$id];const value=event.currentTarget.value;event.currentTarget.setCustomValidity(value && !value.trim()?"Enter a message before sending.":"");setDrafts(current=>({...current,[selected.$id]:value}));}} disabled={reply.state!=='idle'} readOnly={d.messagesUnavailable} placeholder="Write a reply…"/><button className="admin-button" disabled={busy||d.messagesUnavailable}>{reply.state==='idle'?'Send reply ↗':'Sending…'}</button>{(drafts[selected.$id]?.length || 0) >= 3500 && <small id="reply-count" className="management-help" style={{gridColumn:"1 / -1"}}>{drafts[selected.$id].length} / 4,000 characters</small>}<small id="reply-hint" className="messenger-compose-hint">With a mouse or trackpad: Enter to send · Shift + Enter for a new line</small></reply.Form>:<p className="management-empty">{selected.status==='deleted'?'This conversation is in Trash. Restore it to continue.':selected.status==='closed'?'Reopen this conversation to send a reply.':d.identity.role==='viewer'?'You have read-only access.':'Assign this conversation to yourself to reply.'}</p>}</>:<div className="messenger-empty"><span aria-hidden="true">↗</span><h3>Your admissions inbox</h3><p>{d.conversationsUnavailable ? "Waiting for conversations to become available." : "Select a conversation to read messages, review details, and reply."}</p><small>Visitor conversations stay organized in Open, Closed, and Trash.</small></div>}</section></div></div>;
}
