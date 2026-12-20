import { useEffect, useRef } from "react";
import { chatReconnect } from "./chat-reconnect";
/** Realtime invalidates server-authorized reads; periodic reconciliation recovers missed/reconnected events. */
export function useChatUpdates(enabled:boolean,mode:'visitor'|'staff',refresh:()=>void) {
  const refreshRef=useRef(refresh);refreshRef.current=refresh;
  useEffect(()=>{
    if(!enabled)return;
    const controller=new AbortController();
    const connection=chatReconnect(async()=>{
        const form=new FormData();form.set('mode',mode);
        const response=await fetch('/api/chat/realtime',{method:'POST',body:form,signal:controller.signal});if(!response.ok)throw new Error('Realtime unavailable');
        const config=await response.json();const {Client}=await import('appwrite');
        const client=new Client().setEndpoint(config.endpoint).setProject(config.projectId).setSession(config.secret);
        return client.subscribe(config.channel,()=>refreshRef.current());
    });
    const tick=()=>{if(document.visibilityState==='visible'){refreshRef.current();void connection.retry();}};
    void connection.retry();
    const interval=setInterval(tick,10000);
    document.addEventListener('visibilitychange',tick);window.addEventListener('online',tick);
    return ()=>{controller.abort();connection.stop();clearInterval(interval);document.removeEventListener('visibilitychange',tick);window.removeEventListener('online',tick);};
  },[enabled,mode]);
}
