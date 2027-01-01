#!/usr/bin/env bash
# Install root-owned as /usr/local/libexec/sbh-release. Always run as sbhdeploy.
set -euo pipefail
umask 027
export PATH=/usr/bin:/bin
base=/srv/sbh
repo="$base/repo"
releases="$base/releases"
current="$base/current"
probe=/usr/local/libexec/sbh-check.mjs
fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ $(id -un) == sbhdeploy ]] || fail "Use the sbhdeploy account"
[[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]] || fail "Need system Node 24"

# The Actions key can only deploy the current main commit. No arbitrary shell,
# rollback or branch supplied by the SSH caller.
if [[ $# == 0 && ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([a-f0-9]{40})$ ]]; then
  mode=deploy
  sha=${BASH_REMATCH[1]}
elif [[ $# == 2 && -z ${SSH_ORIGINAL_COMMAND:-} && $1 =~ ^(install|rollback)$ && $2 =~ ^[a-f0-9]{40}$ ]]; then
  mode=$1
  sha=$2
else
  fail "Expected deploy from CI or local install/rollback followed by a full commit SHA"
fi
host=$(cat /etc/sbh/hostname)
[[ $host =~ ^[a-z0-9.-]+$ && $host != *.invalid && $host == *.* ]] || fail "Check /etc/sbh/hostname"
exec 9>"$base/release.lock"
flock -n 9 || fail "Release already running"
dest="$releases/$sha"
old=""
if [[ -L $current ]]; then
  old=$(readlink -f "$current")
  [[ $old == "$releases/"* && -f $old/.ready ]] || fail "Invalid existing release"
elif [[ -e $current ]]; then
  fail "Refusing to replace an unmanaged path"
fi
stage=""
link="$base/.switch-$$"
pending=0
switch_to() {
  ln -s "$1" "$link" && mv -Tf "$link" "$current"
}
service() { sudo -n /usr/bin/systemctl "$1" sbh.service; }
check() {
  local attempt
  for attempt in {1..10}; do
    if node "$probe" "$host" --local; then
      # Once the TLS site is provisioned, CI must also pass through the local vhost.
      if [[ $mode != deploy ]] || node "$probe" "$host" --edge; then return 0; fi
    fi
    echo "Attempt $attempt of 10 failed." >&2
    if ((attempt < 10)); then sleep 2; fi
  done
  return 1
}
finish() {
  local status=$?
  trap - EXIT
  set +e
  rm -f -- "$link"
  if [[ -n $stage && $stage == "$releases/.build-"* ]]; then rm -rf -- "$stage"; fi
  if ((pending)); then
    if [[ -n $old ]]; then
      echo "Activation failed. Restoring previous release." >&2
      switch_to "$old" && service restart && check || echo "Restore failed. Operator intervention required." >&2
    else
      echo "Initial release failed. Keeping the new service offline." >&2
      service stop || echo "Could not stop service. Operator intervention required." >&2
      if [[ $(readlink "$current") == "$dest" ]]; then rm -f -- "$current"; fi
    fi
  fi
  exit "$status"
}
trap finish EXIT
trap 'exit 1' HUP INT TERM

verify_main() {
  GIT_TERMINAL_PROMPT=0 git -C "$repo" fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
  [[ $(git -C "$repo" rev-parse refs/remotes/origin/main) == "$sha" ]] || fail "Requested SHA is not current GitHub main"
}
if [[ $mode == deploy ]]; then verify_main; fi
if [[ $mode == rollback ]]; then
  [[ -f $dest/.ready ]] || fail "Rollback needs an existing release"
elif [[ ! -e $dest ]]; then
  [[ $(git -C "$repo" rev-parse --verify "$sha^{commit}") == "$sha" ]] || fail "Unverified release commit"
  stage=$(mktemp -d "$releases/.build-XXXXXXXX")
  # No runtime secrets, private configuration or development stores in a build.
  git -C "$repo" archive "$sha" | tar -xf - -C "$stage"
  (
    cd "$stage"
    unset NODE_ENV SESSION_SECRET ADMIN_PASSWORD ADMIN_EMAIL APPWRITE_ENDPOINT APPWRITE_API_KEY APPWRITE_PROJECT_ID APPWRITE_AUTH_ENABLED
    npm ci --include=dev --no-audit --no-fund
    npm run build
    node --test scripts/test-vps-proxy.mjs
    npm prune --omit=dev --ignore-scripts --no-audit --no-fund
    test -s build/server/index.js
    test -s server.mjs
    test -d build/client/assets
    printf '%s\n' "$sha" > .ready
  )
  chgrp -R sbh "$stage"
  chmod -R g+rX,g-w,o-rwx "$stage"
  mv -T "$stage" "$dest"
  stage=""
fi
[[ ! -L $dest && -f $dest/.ready && $(cat "$dest/.ready") == "$sha" ]] || fail "Invalid release"
if [[ $mode == deploy ]]; then verify_main; fi
if [[ $old != "$dest" ]]; then
  pending=1
  switch_to "$dest"
  service restart
fi
check
pending=0
printf 'Active release %s, previous %s\n' "$sha" "${old##*/}"
