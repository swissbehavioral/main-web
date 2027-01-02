# Swiss Behavioral Health · VPS handoff

You are taking over the website in [swissbehavioral/main-web](https://github.com/swissbehavioral/main-web), branch `main`. Work on the approved VPS. Keep other sites, the existing Cloudflare Worker `main-web`, the Appwrite project, the Hermes gateway and their configurations intact. The alternative designs are retired.

## Release contract

- Use Node 24, npm with both lockfiles, React Router SSR and Express `server.mjs`. The runtime needs `build/client`, `build/server`, production dependencies and `app/lib/http-security.server.ts`. The repository also supports Cloudflare Workers. The VPS uses the Node entry.
- Verify the actual target, authorized access and OS before changes. Confirm the SSH host, public site hostname, DNS, ports, existing sites and certificates through the owner's inventory. SSH and website hostnames may differ.
- The templates assume a host Nginx instance terminating HTTPS and proxying to one systemd service on `127.0.0.1:3000`. Check existing Nginx, Apache, Caddy, Docker/Traefik, systemd and port ownership first. If an existing proxy owns 80 or 443, integrate with its owner. Do not stop another site, open the app port, change the firewall blindly, install two proxies, or run two copies of this service.
- Preserve the known CMS, staff, chat, lead and insurance data. No database migration, account promotion or new backend is needed for these changes. The historical vault's shared-password example is obsolete. Use the [current runtime checks](../../app/lib/http-security.server.ts) and [insurance storage notes](../../docs/operations/NOTIFICATIONS-INSURANCE.md).
- This release includes Alaa Barhoom's title **Administrator and Group Facilitator**, her portrait, Cecilia Williams's revised profile, the single-bedroom photos and the forwarded HTTPS fix. The team CMS only replaces exact former default text. Preserve customized biographies, roles, captions and drafts.
- A push to GitHub `main` may trigger the existing Cloudflare build. Check the actual integration and approval before publishing, enabling a workflow, changing DNS or routing traffic. Keep the working origin available during cutover. Run read-only checks on production. Test submissions, account changes, exports, chat and recovery operations belong in an isolated environment with synthetic records.
- Keep secrets and sensitive records out of Git, issue comments, terminal transcripts, model context and logs. Use the operator's private secret manager or secure editor. Never paste the Hermes setup transcript, login codes, API keys or SSH private keys into the project or into this agent. Avoid `set -x`, printing environment files, full health backend exceptions or response bodies from private routes.

## 1 · Inspect and choose the target

Run these read-only checks in the VPS terminal. Use the existing deployment conventions when present. Capture only findings relevant to this site.

```bash
hostname
cat /etc/os-release
uname -m
df -h /srv
free -h
ss -ltn
command -v git node npm nginx systemctl certbot flock
systemctl is-active nginx sbh.service || true
ls -ld /srv/sbh /etc/sbh /etc/nginx/sites-enabled 2>/dev/null || true
if command -v docker >/dev/null; then docker ps --format '{{.Names}} {{.Ports}}'; fi
```

Confirm the target site's A and AAAA records, current Worker routes, proxy/CDN mode and approved rollback destination. The current canonical URLs and profile metadata use `www.swissbehavioralhealth.com`. That string is a repository default, not authorization to change its DNS. Test an alternate hostname privately with no indexing. Audit hard-coded canonical and social URLs if the final public domain differs. A private IP without a public hostname needs an approved private TLS arrangement or DNS validation for a real domain.

Record the old release path, vhost configuration, DNS/TTL, service state and backup references before changing anything. Verify existing Appwrite backups and the exact stable secret are recoverable. If details are missing, complete the isolated build and report just the missing decisions.

## 2 · Obtain and verify the code

Use GitHub directly. Clone `https://github.com/swissbehavioral/main-web.git` on branch `main` as `sbhdeploy` if the checkout is missing. For an existing checkout, verify the origin and branch, preserve any local edits, fetch `origin/main` and fast-forward only. Keep the source checkout in `/srv/sbh/repo`, separate from the immutable release directories. Never reset or clean someone else's working tree.

On a **new** Ubuntu host after inspection, install the missing host tools using the approved package sources. Packages normally needed are `git curl ca-certificates sudo util-linux unzip openssl nginx` and, if using Certbot, one maintained Certbot installation. Install a currently patched [Node 24 build](https://nodejs.org/en/download) available system-wide to systemd and the deployment user. The templates expect `/usr/bin/node` and `/usr/bin/npm`. Adjust both the unit and release PATH for a different system location. Avoid a root-only nvm path. Confirm the actual versions.

```bash
/usr/bin/node -p 'process.versions.node'
/usr/bin/npm --version
git --version
```

For this fresh-host example, run provisioning as an authorized operator. Reuse approved accounts if present after checking membership and privileges. The application runs without root. The deployment user owns code, has no access to the runtime environment file, and can restart or stop this service only.

```bash
getent group sbh >/dev/null || groupadd --system sbh
id sbh >/dev/null 2>&1 || useradd --system --gid sbh --home-dir /nonexistent --shell /usr/sbin/nologin sbh
id sbhdeploy >/dev/null 2>&1 || useradd --create-home --user-group --shell /bin/bash sbhdeploy
usermod -aG sbh sbhdeploy
install -d -m 0750 -o sbhdeploy -g sbh /srv/sbh /srv/sbh/releases
install -d -m 0750 -o root -g sbh /etc/sbh
install -d -m 0755 -o root -g root /usr/local/libexec
```

Set `RELEASE_SHA` to the full commit approved for this deployment. Verify it against GitHub and the checked-out code. Build and test in the clean checkout, without any site secrets. The UI test project has its own lockfile. This runs the CMS and workspace against temporary data.

```bash
cd /srv/sbh/repo
sudo -u sbhdeploy -H git status --short --branch
: "${RELEASE_SHA:?Set the approved full commit}"
sudo -u sbhdeploy -H git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main || exit 1
test "$(sudo -u sbhdeploy -H git rev-parse origin/main)" = "$RELEASE_SHA" || exit 1
test "$(sudo -u sbhdeploy -H git rev-parse HEAD)" = "$RELEASE_SHA" || exit 1
sudo -u sbhdeploy -H bash deploy/vps/ci.sh
```

## 3 · Keep the Appwrite backend intact

In Appwrite confirm the intended project, HTTPS endpoint ending in `/v1`, authorized Web platform hostname, individual staff Auth and correct identifiers. Verify existing database access for `leads` (or the configured ID), `content`, `conversations`, `messages`, `chat_events` and `insurance_requests`, including the private insurance collection and transaction support. Browser Realtime connects to the Appwrite origin, so check HTTPS/WSS and the hostname there. The website proxy only needs normal HTTP requests to Node. Use [server-only credentials with the required scopes](https://appwrite.io/docs/advanced/platform/api-keys).

**Keep the exact existing SESSION_SECRET.** Both sessions and the encrypted insurance payloads depend on it. If the current secret cannot be recovered from the owner's secure backup, stop before switching any real traffic. Do not generate a replacement or copy invisible Worker secrets. Avoid running `setup:appwrite`, `setup:content`, `setup:insurance` or `scripts/appwrite-management-setup.mjs` on this existing database. The management script can grant administrator access.

Set `SITE_HOST` to the single approved lowercase DNS name without a scheme, port or slash. Use the same value in the Nginx server name, `/etc/sbh/hostname`, `PUBLIC_ORIGIN` and `SITE_URL`. On first installation only, after checking for existing files, run the following as the operator from the repository root.

```bash
: "${SITE_HOST:?Set the approved site hostname}"
printf '%s\n' "$SITE_HOST" > /etc/sbh/hostname
chown root:sbh /etc/sbh/hostname
chmod 0640 /etc/sbh/hostname
test -e /etc/sbh/runtime.env || install -m 0600 -o root -g root deploy/vps/runtime.env.example /etc/sbh/runtime.env
```

Have the secret holder fill `/etc/sbh/runtime.env` privately. Use the existing project ID, an authorized server key and the exact original signing secret with the correct systemd quoting. Set both origins to `https://` followed by the hostname. Keep `APPWRITE_AUTH_ENABLED=true`, `NODE_ENV=production`, `HOST=127.0.0.1`, `PORT=3000`, `TRUST_PROXY=loopback`. These are [systemd environment file settings](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html#EnvironmentFile=). Keep `ADMIN_PASSWORD`, initial-owner credentials, local store paths and all `VITE_` secrets out. The Hermes agent's own `~/.hermes/.env` is unrelated.

## 4 · Install the reviewed service and start the private origin

Review the checked-out scripts before installing anything as root. Back up any existing managed files. The release helper uses an atomic symlink switch and a short restart, so allow a brief interruption. The helper rechecks the approved GitHub SHA for CI and reverts the symlink when the service or health checks fail. A first failed installation stops the new service. Local install and rollback modes probe the Node listener. CI also checks the local HTTPS vhost. Reinstall changed helpers and units only after operator review.

```bash
cd /srv/sbh/repo
install -m 0755 -o root -g root deploy/vps/release.sh /usr/local/libexec/sbh-release
install -m 0644 -o root -g root deploy/vps/check.mjs /usr/local/libexec/sbh-check.mjs
install -m 0644 -o root -g root deploy/vps/sbh.service /etc/systemd/system/sbh.service
systemd-analyze verify /etc/systemd/system/sbh.service
systemctl daemon-reload
systemctl enable sbh.service
```

Use `visudo -f /etc/sudoers.d/sbh-release` to add this exact rule, then run `visudo -cf /etc/sudoers.d/sbh-release`. Do not grant general sudo or Docker group access.

```text
sbhdeploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart sbh.service, /usr/bin/systemctl stop sbh.service
```

Use the verified GitHub commit. On existing installations compare the installed checker with the reviewed version in this release. Back up the installed copy and apply the updated checks before activation, preserving any host-specific requirements. A build is produced in a new directory. The Appwrite credentials come from the service manager only at runtime.

```bash
: "${RELEASE_SHA:?Set the verified full release commit}"
sudo -u sbhdeploy -H /usr/local/libexec/sbh-release install "$RELEASE_SHA"
systemctl is-active sbh.service
node /usr/local/libexec/sbh-check.mjs "$SITE_HOST" --local
```

The local check sends the canonical Host and forwarded HTTPS header. A plain curl to the loopback port may redirect. The check requires `provider=appwrite` and both `configured` and `reachable` to be true. A 200 response alone is insufficient. The health endpoint establishes reachability to the leads collection only. The checker also verifies the anonymous chat response, the launcher, form actions and protected staff routes. CI uses an isolated Appwrite fixture for the message and staff reply test.

If visitors see a maintenance page or chat returns 503, compare the three paths from the VPS. These checks never submit a form or start a conversation.

```bash
node deploy/vps/check.mjs "$SITE_HOST" --local
node deploy/vps/check.mjs "$SITE_HOST" --edge
node deploy/vps/check.mjs "$SITE_HOST"
```

- If loopback fails, check the active release, service environment and Appwrite access. Keep any maintenance protections in place while the backend is unhealthy.
- If loopback passes and local HTTPS fails, inspect the active virtual host, upstream, maintenance responses and any CSP overrides. Test Nginx configuration before reloading.
- If both pass and public HTTPS fails, check public routing, cached maintenance responses and proxy rules. Preserve DNS and the Worker.
- If the full site fails after activation, restore the previous release and proxy configuration. Never test with real visitor or staff data.

## 5 · Configure Nginx, certificate renewal and cutover

Retain valid certificates and vhosts if already present. The template expects a trusted certificate covering `SITE_HOST` and a matching key at the displayed paths. For pre-cutover testing, prefer an existing certificate or an approved DNS-01 challenge that leaves public traffic alone. Never disable certificate checks. For a new hostname already routed to this server, use a webroot challenge after enabling only the HTTP block. Do not enable the TLS block before the certificate exists.

Prepare a candidate file outside the enabled directory. The example assumes Ubuntu's sites-enabled layout and a single IPv4 listener. Add matching IPv6 listeners only for an approved, working IPv6 route. Check that the rendered host and certificate paths are exact and that no other site already claims the hostname. For an existing vhost, take a backup outside the include path and merge deliberately. Never overwrite or delete the default or unrelated sites.

```bash
cd /srv/sbh/repo
: "${SITE_HOST:?Set the approved site hostname}"
[[ $SITE_HOST =~ ^[a-z0-9][a-z0-9.-]*\.[a-z][a-z]+$ && $SITE_HOST != *.invalid ]] || exit 1
install -d -m 0755 /var/www/sbh-acme
sed "s/sbh\\.example\\.invalid/$SITE_HOST/g" deploy/vps/nginx.conf > /etc/nginx/sites-available/sbh.candidate
```

For a new HTTP-01 site only, use the first server block temporarily, then `nginx -t`, start or reload Nginx, and run `certbot certonly --webroot -w /var/www/sbh-acme -d "$SITE_HOST"`. For DNS-01 use a supported scoped DNS integration and verify renewal independently. [Certbot guide](https://certbot.eff.org/instructions?ws=nginx&os=snap)

After certificate provisioning, on a new site copy the reviewed candidate to `/etc/nginx/sites-available/sbh` and create its symlink in `/etc/nginx/sites-enabled/` once. Test before each reload and restore the prior config on error. Verify a renewal timer, a successful `certbot renew --dry-run` and a deploy hook that runs `nginx -t && systemctl reload nginx` after renewal, or the equivalent with your certificate manager.

```bash
nginx -t && systemctl reload nginx
node /usr/local/libexec/sbh-check.mjs "$SITE_HOST" --edge
```

The [Nginx proxy configuration](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) sets the expected host, scheme and address on every request. [Express trusts the loopback hop](https://expressjs.com/en/guide/behind-proxies/). Keep port 3000 bound locally. If a trusted CDN fronts Nginx, configure its verified network ranges before using its real-IP header. Never trust arbitrary client-supplied forwarding headers. Use end-to-end TLS and avoid cached SSR, admin, API, verification or personalized responses at the CDN. Enforce origin access controls appropriate to the intended deployment. Check that access, error and upstream logs exclude sensitive details and query strings.

Only after the owner approves a cutover, switch the intended DNS or proxy route. Verify externally from a separate network. Do not repoint an apex or delete the old Worker by default. Provide a separate HTTPS redirect vhost only if a second domain and its certificate are approved.

```bash
curl --silent --show-error --head "http://$SITE_HOST/faq?lang=es"
node deploy/vps/check.mjs "$SITE_HOST"
```

Expect a single redirect from HTTP preserving the path and query. Check the active release ID on the VPS too. When DNS still points to a previous site, public checks alone cannot identify the new VPS.

## 6 · Connect CI and gated CD

The [workflow template](sbh-vps.yml) stays outside `.github/workflows` until explicitly enabled. Pushes to `main` and pull requests targeting it run isolated checks once installed. A separate manual dispatch of an exact reviewed SHA from `main` activates the VPS release. The deployment job uses a fresh hosted runner and has no repository write permissions. The server independently fetches `main` twice and refuses a superseded SHA. Production API keys never enter GitHub Actions.

1. Confirm repository administrator access, branch protection, allowed actions, environment protection and what a push to `main` currently triggers in Cloudflare. Resolve the intended release path before merging. No direct production push, force push, rewrites or automatic DNS cutover are part of this handoff.
2. Create a dedicated deployment SSH key pair on a trusted operator system. Store the private half in the GitHub `production` environment as `VPS_KEY`. The owner can supply the key directly via GitHub's secrets UI. Never use the owner's personal keys. Put only the public half in `sbhdeploy`'s `~/.ssh/authorized_keys` with this [forced command](https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT) on the same line. Use directory mode 0700 and file mode 0600 owned by `sbhdeploy`. Preserve any existing authorized keys.

   ```text
   restrict,command="/usr/local/libexec/sbh-release" ssh-ed25519 REPLACE_WITH_DEPLOY_PUBLIC_KEY sbh-ci
   ```

3. Pin the SSH server identity with `VPS_KNOWN_HOSTS` as a secret containing the complete verified known_hosts line. Confirm the host fingerprint against the provider console using `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Use `[host]:port` for a custom port. Do not trust an unverified key scan. Set environment variables `VPS_HOST` to the SSH hostname or IPv4 address, and `VPS_PORT` to the actual SSH port. Preserve the firewall. If hosted runners cannot reach a private VPS, use an approved private network path or a separate isolated deployment runner. Do not run public pull requests on the production host.
4. Protect the `production` environment with owner review and main-only deployment rules. Require the `verify` check and review of workflow and deployment helper changes. If the required protection is unavailable, retain manual operator deployment. See [GitHub environment protection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) and [secure workflow guidance](https://docs.github.com/en/actions/reference/security/secure-use).
5. With publication approval, move the vetted changes through the repository's normal review path, including a copy of `deploy/vps/sbh-vps.yml` at `.github/workflows/sbh-vps.yml`. Ensure all bundled commits are included. Avoid a second unreviewed implementation. Do this from an authorized maintainer checkout. No GitHub write key is needed on the VPS. Review the diff, confirm CI on the final commit and use **Actions → SBH website → Run workflow**, branch `main`. Enter the full current **merged** GitHub SHA as `approved_sha`. A wrong SHA skips release even when verification passes. Confirm the release job actually ran and that the deployed `.ready` file contains the same SHA.

## 7 · Acceptance, monitoring and rollback

- Check public HTTPS, DNS, certificate chain and expiry, response headers, English/Spanish navigation, homepage media and range playback, team cards, profile metadata, `/gallery/lodging`, `/treatment#settings`, `/faq`, `/verify-insurance` and `/sitemap.xml`. Confirm Alaa's complete title, Cecilia's ongoing psychiatric care wording and the single bed. Verify the CMS has no custom override presenting old content. Escalate any such override to its editor.
- Confirm an anonymous `/admin` redirects to the local login and anonymous `/api/admin/session` returns 401 with private no-store headers. Have an authorized user verify login, logout, permissions and alerts privately. On a separate staging Appwrite project, validate synthetic inquiry, insurance, chat, notifications and CMS publishing end to end. Do not send real notifications or create synthetic production records during checks.
- Monitor the service, resource usage, failures, renewal and Appwrite health via the operator's existing monitoring. Do not retain or export patient data. Recheck after a planned restart. Keep at least two known-good release trees and the last approved vhost. Clean up only unreferenced releases under the owner's retention policy.
- For an application rollback, use the exact known-good SHA recorded before cutover. Run `sudo -u sbhdeploy -H /usr/local/libexec/sbh-release rollback "$PREVIOUS_SHA"` and repeat both local and public checks. A failure of the automatic health check during activation restores the prior link if present. If external traffic or DNS is wrong, restore the previous route or vhost after `nginx -t` and reload. On the first release without a prior tree, keep the previous origin serving. A code rollback does not undo database or CMS edits.
- Return the approved SHA, actual active SHA, CI run and deployment job URL, public URLs verified, proxy/TLS and renewal status, checks performed, prior rollback SHA, unresolved inputs and any errors with sensitive information redacted. Clearly separate local rehearsal, live deployment and external verification.
