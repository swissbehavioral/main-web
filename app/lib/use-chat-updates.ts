import { useEffect, useRef } from "react";
import { chatReconnect } from "./chat-reconnect";

/** A realtime event only tells the app to reread its authorized conversation.
 * The same reads continue if a network or a new preview hostname blocks sockets. */
export function useChatUpdates(enabled: boolean, mode: "visitor" | "staff", refresh: () => void) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let online = false;
    let poll: ReturnType<typeof setTimeout> | undefined;
    const refreshVisible = () => {
      if (!signal.aborted && document.visibilityState === "visible") {
        refreshRef.current();
      }
    };
    const schedule = () => {
      clearTimeout(poll);
      if (signal.aborted || document.visibilityState !== "visible") return;
      poll = setTimeout(
        () => {
          refreshVisible();
          if (!online) void connection.retry();
          schedule();
        },
        online ? 10000 : 4000,
      );
    };
    function setConnection(connected: boolean) {
      if (signal.aborted || connected === online) return;
      online = connected;
      schedule();
    }
    const connection = chatReconnect(async () => {
      const form = new FormData();
      form.set("mode", mode);
      const response = await fetch("/api/chat/realtime", {
        method: "POST",
        body: form,
        signal,
      });
      if (!response.ok) throw new Error("Realtime unavailable");
      const config = await response.json();
      const { Client, Realtime } = await import("appwrite");
      signal.throwIfAborted();
      const client = new Client()
        .setEndpoint(config.endpoint)
        .setProject(config.projectId)
        .setSession(config.secret);
      const events = new Realtime(client);
      const close = () => {
        void events.disconnect();
      };
      events.onOpen(() => setConnection(true));
      events.onClose(() => setConnection(false));
      events.onError((_error, code) => {
        setConnection(false);
        // A policy rejection needs an Appwrite platform change. Do not retry
        // the rejected origin in a loop. Authorized HTTP reads still work.
        if (code === 1008) close();
      });
      try {
        await events.subscribe(config.channel, refreshVisible);
        return close;
      } catch (error) {
        setConnection(false);
        close();
        throw error;
      }
    });
    const resume = () => {
      if (document.visibilityState === "visible") {
        refreshVisible();
        void connection.retry();
      }
      schedule();
    };
    void connection.retry();
    schedule();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      controller.abort();
      connection.stop();
      clearTimeout(poll);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [enabled, mode]);
}
