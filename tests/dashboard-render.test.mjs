import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { createServer } from "vite";

test("dashboard directory, chat handover, and staff feedback render useful controls", async () => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, watch: null, ws: false }, appType: "custom" });
  try {
    const [{ default: Directory }, { default: Chat }, { default: Staff }, { default: Lead }] = await Promise.all([
      server.ssrLoadModule("/app/routes/admin.dashboard.tsx"),
      server.ssrLoadModule("/app/routes/admin.chat.tsx"),
      server.ssrLoadModule("/app/routes/admin.staff.tsx"),
      server.ssrLoadModule("/app/routes/admin.lead.tsx"),
    ]);
    const identity = { id: "admin", role: "admin", name: "Admin" };
    const staff = [{ id: "rep", name: "Representative", email: "rep@example.test", role: "agent", active: true, verified: true }];
    function render(path, Component, props) {
      const router = createMemoryRouter([{ path, element: React.createElement(Component, props) }], { initialEntries: [path] });
      try { return renderToStaticMarkup(React.createElement(RouterProvider, { router })); }
      finally { router.dispose(); }
    }
    const directory = render("/admin/leads", Directory, { loaderData: {
      insuranceOnly: false, notice: "", today: "2026-12-13", identity, staff,
      staffUnavailable: false, leadsUnavailable: false, leads: [], count: 80, page: 2,
      filters: { q: "example" }, query: "q=example&scope=leads", dateError: "",
    } });
    assert.match(directory, /Lead filters/);
    assert.match(directory, /Go to page 3/);
    assert.match(directory, /q=example&amp;scope=leads&amp;page=3/);
    const chat = render("/admin/chat", Chat, { loaderData: {
      identity, enabled: true, conversationsUnavailable: false, messagesUnavailable: false,
      staff, staffUnavailable: false, conversations: [], selected: null, messages: [],
      status: "all", q: "", queue: "staff:rep", counts: { all: 0, open: 0, closed: 0, deleted: 0 },
    } });
    assert.match(chat, /All active/);
    assert.match(chat, /value="staff:rep" selected=""/);
    assert.match(chat, /No conversations match these filters/);
    const staffHtml = render("/admin/staff", Staff, { loaderData: {
      identity, enabled: true, staff, staffUnavailable: false, actorId: "admin", actorRole: "admin",
    }, actionData: { error: "Reassign first", handover: {
      id: "rep", leads: 0, deletedLeads: 1, insurance: 0, deletedInsurance: 0, chats: 2, deletedChats: 0,
    } } });
    assert.match(staffHtml, /1 deleted lead →/);
    assert.match(staffHtml, /status=deleted&amp;assignedTo=rep/);
    assert.match(staffHtml, /2 active conversations/);
    const leadHtml = render("/admin/leads/example", Lead, { loaderData: {
      identity, staff, staffUnavailable: false, insurance: null, insuranceError: false,
      lead: { id: "example", kind: "inquiry", status: "new", createdAt: "2026-11-01T12:00:00Z", updatedAt: "2026-11-01T12:00:00Z", name: "Synthetic Visitor", email: "visitor@example.invalid", consent: true, assignedTo: "" },
    } });
    assert.match(leadHtml, /visitor@example.invalid/);
    assert.match(leadHtml, /Not provided/);
    assert.doesNotMatch(leadHtml, /Preferred contact|Best time|Insurance provider|Member ID/);
    const optionalLead = render("/admin/leads/example", Lead, { loaderData: {
      identity, staff, staffUnavailable: false, insurance: null, insuranceError: false,
      lead: { id: "example", kind: "inquiry", status: "new", createdAt: "2026-11-01T12:00:00Z", updatedAt: "2026-11-01T12:00:00Z", name: "Synthetic Visitor", preferredContact: "email", insurer: "Example Plan", consent: true, assignedTo: "" },
    } });
    assert.match(optionalLead, /Preferred contact/);
    assert.match(optionalLead, /Example Plan/);
    const viewerInsurance = render("/admin/leads/example", Lead, { loaderData: {
      identity: { ...identity, role: "viewer" }, staff, staffUnavailable: false,
      insurance: null, insuranceError: false, insuranceRestricted: true,
      lead: { id: "example", kind: "insurance", status: "new", createdAt: "2026-11-01T12:00:00Z", updatedAt: "2026-11-01T12:00:00Z", name: "Synthetic Visitor", consent: true, assignedTo: "" },
    } });
    assert.match(viewerInsurance, /Protected insurance details are available to staff with edit access/);
    assert.match(viewerInsurance, /read-only for your role/);
    assert.match(viewerInsurance, /<fieldset disabled=""/);
    assert.doesNotMatch(viewerInsurance, /Save changes|Delete inquiry|could not be found or opened/);
    const unavailableInsurance = render("/admin/leads/example", Lead, { loaderData: {
      identity, staff, staffUnavailable: false, insurance: null, insuranceError: true, insuranceRestricted: false,
      lead: { id: "example", kind: "insurance", status: "new", createdAt: "2026-11-01T12:00:00Z", updatedAt: "2026-11-01T12:00:00Z", name: "Synthetic Visitor", consent: true, assignedTo: "" },
    } });
    assert.match(unavailableInsurance, /Retry loading details/);
    assert.match(unavailableInsurance, /contact your administrator before processing/);
    assert.doesNotMatch(viewerInsurance, /Retry loading details/);
    const expiredProps = { loaderData: {
      identity, staff, staffUnavailable: false, insurance: null, insuranceError: false,
      lead: { id: "example", kind: "inquiry", status: "new", createdAt: "2026-11-01T12:00:00Z", updatedAt: "2026-11-01T12:00:00Z", name: "Synthetic Visitor", consent: true, assignedTo: "" },
    }, actionData: { error: "Your session has expired. Your entries are still here.", sessionExpired: true } };
    const standaloneExpired = render("/admin/leads/example", Lead, expiredProps);
    assert.match(standaloneExpired, /Sign in again/);
    const router = createMemoryRouter([{ path: "/admin", element: React.createElement(Outlet, { context: { sessionExpired: true } }), children: [{ path: "leads/example", element: React.createElement(Lead, expiredProps) }] }], { initialEntries: ["/admin/leads/example"] });
    const withWorkspaceWarning = renderToStaticMarkup(React.createElement(RouterProvider, { router }));
    router.dispose();
    assert.match(withWorkspaceWarning, /Your changes were not saved. Your entries are still here/);
    assert.doesNotMatch(withWorkspaceWarning, /Your session has expired|Sign in again/);
  } finally { await server.close(); }
});
