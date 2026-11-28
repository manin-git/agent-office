#!/usr/bin/env bash
set -euo pipefail
: "${RELEASE_TOKEN:?GitHub release token required}"
: "${GITHUB_REPOSITORY:?Repository required}"
source_dir="$PWD"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
auth="$(printf 'x-access-token:%s' "$RELEASE_TOKEN" | base64 -w0)"
echo "::add-mask::$auth"
unset RELEASE_TOKEN
git_auth(){ git -c "http.https://github.com/.extraheader=AUTHORIZATION: basic $auth" "$@"; }
mkdir "$tmp/tree" "$tmp/git"
git init -q "$tmp/git"
git -C "$tmp/git" remote add origin "https://github.com/$GITHUB_REPOSITORY.git"
git -C "$tmp/git" config user.name 'github-actions[bot]'
git -C "$tmp/git" config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git_auth -C "$tmp/git" fetch --depth=1 origin refs/heads/release
commit="$(git -C "$tmp/git" rev-parse FETCH_HEAD)"
git -C "$tmp/git" archive "$commit" | tar -xf - -C "$tmp/tree"
set +e
git_auth -C "$tmp/git" ls-remote --exit-code --heads origin refs/heads/catalog >/dev/null
status=$?
set -e
if [[ "$status" == 0 ]]; then
 git_auth -C "$tmp/git" fetch --depth=1 origin refs/heads/catalog
 git -C "$tmp/git" switch -c catalog FETCH_HEAD
elif [[ "$status" == 2 ]]; then
 git -C "$tmp/git" switch --orphan catalog
else
 echo 'Cannot read catalog branch'; exit 1
fi
node "$source_dir/scripts/generate-catalog.mjs" "$tmp/tree" "$commit" "$tmp/git/orca-catalog.json"
git -C "$tmp/git" add orca-catalog.json
if git -C "$tmp/git" diff --cached --quiet; then
 echo 'Catalog already current'; exit 0
fi
git -C "$tmp/git" commit -m "Catalog: publish Agent Office $(node -p "require('$tmp/tree/orca-plugin.json').version")"
git_auth -C "$tmp/git" push origin HEAD:refs/heads/catalog
