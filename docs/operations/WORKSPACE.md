# Admissions workspace

The working dashboard lives under `/admin`. These screens use the existing Appwrite project and role labels. This release adds no collection, bucket, scheduled job or background push subscription. The public redesign is a separate study.

## Review without touching real records

Run these commands at the project root in a development checkout with Node 24 and npm.

```sh
npm ci
npm run preview:workspace
```

Open [the local dashboard](http://127.0.0.1:5222/admin). The preview starts a separate API on loopback port 5221, uses a fresh signing secret and overrides the project's Appwrite connection for this process. Check for the sample-data label. Use only fictional data in this session. Reloading a tab preserves edits. Stopping the preview with Ctrl+C clears them.

| Access to try | Preview email |
| --- | --- |
| Super Admin | morgan.bell@example.invalid |
| Administrator | harper.moore@example.invalid |
| Manager | rory.smith@example.invalid |
| Representative | chris.howard@example.invalid |
| Read-only viewer | ari.santos@example.invalid |

The sample password is `preview-only-2026`. Enter `654321` to complete email verification in this simulator. These values work only in the local fixture. Do not enter real logins, photos, or personal details. Do not expose these ports publicly.

## Try these tasks

1. Sign in, open Home and pick a bar under activity. Open the filtered results. Compare dates to the list in Eastern time. The queue counts unfinished work. Reading a notification leaves that work in the queue.
2. On Leads or Insurance, try a search, assignee, status and date range. A future end date must be refused. Open a result, return to the same list and verify the filters. Check that a viewer never receives the protected insurance identifiers, including in the page data.
3. From any working screen, open the bell. Switch between the inbox and delivery settings. Enter `n` and press Return in the preview terminal to add a conversation, an inquiry and an insurance request. Allow one refresh interval. Open one item and mark another group read. With a second tab on the same origin, check that the count follows the first tab. The fixture uses HTTP polling and has no live Appwrite WebSocket.
4. In Chat, type a reply, switch threads, return and send. Inspect the linked lead. Assignment is handled on the conversation. Try closing, reopening and restoring a deleted thread.
5. In My account, save a display name and choose a throwaway test image. Adjust the crop, save, refresh, then remove it. Review permissions. In Security, check verification and other sessions. Use a second browser profile for two independent logins on the same device.
6. In Staff & access, open a member, change a role, inspect the permission summary and save. A role or status change revokes the target's sessions. Test removal on a newly created sample member. Transfer any assigned work first. Never test removal on real staff.
7. In Pages & blog, search for a page, edit a fixed field, undo the change, save a draft and preview. In a sample article, test a link, slug, search summary and publish confirmation. Private editorial notes stay with the draft. A visitor preview is a separate read-only rendering with a return link.

## Decisions and limits

- The notification panel stays over the current route, so inspecting the feed does not replace an open record. It reports eligible new leads and insurance requests and the latest visitor activity in accessible conversations. Staff replies do not create visitor notifications. A message is read on the conversation screen only after that message actually loads in the focused tab.
- Read times and delivery choices belong to this user in this browser. They are separate from lead status. The local store uses event keys and timestamps. Device banners contain generic labels. Details require an authenticated request. Refresh runs about every 15 seconds while the workspace is open. Throttled or suspended tabs can take longer. A service worker helps display and open an alert. It cannot receive new events after every dashboard tab closes.
- Permission is requested only by user action in a compatible secure browser. Unsupported contexts keep the in-app inbox. iPhone and iPad users may need the Home Screen web app and a compatible OS. Confirm site permissions, OS notification settings, Focus mode and background-tab behavior on target devices. See [MDN notifications](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API) and [WebKit's Home Screen notes](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
- A member edits their own account through an [Appwrite user session](https://appwrite.io/docs/products/auth/server-side-rendering). Name, email and password updates use the Account API. Email and password changes require the existing password. Email verification needs server support for Account email verification OTP and a configured delivery channel. Check with a nonclinical staging mailbox before release. The local simulator cannot prove email delivery.
- A personal portrait is a square 192px JPEG up to 16,000 bytes. The original stays on the device. The server accepts the narrow output format and preserves unrelated [Appwrite preferences](https://appwrite.io/docs/products/auth/preferences) under the documented size limit. Only the account's workspace identity uses the photo. A staff member's public biography and headshot are edited separately.
- Privileges come from [Appwrite labels](https://appwrite.io/docs/products/auth/labels) on each authorized request. The account page explains access. It never grants access. Staff management remains with admins. Current administrator role and activation changes require Appwrite. Only a Super Admin can reset a different administrator's password. Administrator removal requires a different authorized user, confirmation and zero assigned records. The Super Admin cannot be removed or provisioned from this interface. Legacy sign-in without an Appwrite account cannot update a personal profile here.
- Access checks belong on the server. Avoid placing identifiable data in notification text, analytics, sample screenshots and issue reports. Protect previews with authentication and private response headers. Keep the existing domain, session, Appwrite and content configuration in place.

## Release checks

```sh
npm ci --prefix tests/ui --ignore-scripts
npm run typecheck
npm test
npm run test:workspace
npm run check:cloudflare
```

The last command builds and uses Wrangler's dry run. It does not publish. The isolated tests exercise the installed server SDK against the fixture, DOM interactions and automated accessibility checks. They do not substitute for live Appwrite permissions, a screen reader, browser-specific contrast, email delivery or OS banners. Check two authorized staging accounts in separate profiles, a visitor message, a synthetic lead and an insurance request. Verify current session expiry, staff handover and archive restoration. Keep production untouched until release approval. A code rollback restores the prior Worker version. Successful account or content changes remain in Appwrite and require a separate authorized correction.

## Local assets

[DM Sans and Newsreader](https://fonts.google.com/) are self-hosted. See the OFL files in `public/fonts`. Solar symbols by [480 Design](https://www.figma.com/community/file/1166831539721848736) are bundled locally and adapted to inherit color under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See `public/icons/Solar-LICENSE.txt`. The sign-in landscape is a generated coastal illustration, separate from client facility photography.
