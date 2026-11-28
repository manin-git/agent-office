#!/usr/bin/env bash
set -euo pipefail
: "${RELEASE_TOKEN:?GitHub release token required}"
: "${SOURCE_SHA:?Source SHA required}"
source_dir="$PWD"
version="$(node -p "require('./package.json').version")"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Expected numeric release version'; exit 1; }
[[ "$SOURCE_SHA" =~ ^[0-9a-f]{40}$ ]] || exit 1
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
# Pass auth only to Git, never put it in the remote URL or commit it.
auth="$(printf 'x-access-token:%s' "$RELEASE_TOKEN" | base64 -w0)"
echo "::add-mask::$auth"
unset RELEASE_TOKEN
git_auth(){ git -c "http.https://github.com/.extraheader=AUTHORIZATION: basic $auth" "$@"; }
git init -q "$tmp"
git -C "$tmp" remote add origin "https://github.com/$GITHUB_REPOSITORY.git"
git -C "$tmp" config user.name 'github-actions[bot]'
git -C "$tmp" config user.email '41898282+github-actions[bot]@users.noreply.github.com'
# Distinguish a missing branch from a network/authentication error.
set +e
git_auth -C "$tmp" ls-remote --exit-code --heads origin refs/heads/release >/dev/null
status=$?
set -e
if [[ "$status" == 0 ]]; then
  git_auth -C "$tmp" fetch --depth=1 origin refs/heads/release
  git -C "$tmp" switch -c release FETCH_HEAD
  old="$(node -p "require('$tmp/orca-plugin.json').version")"
  if [[ "$old" == "$version" ]]; then echo "Version $version already published; bump version to release changes."; exit 0; fi
  node -e 'const [old,next]=process.argv.slice(1).map(s=>s.split(".").map(Number)); const i=next.findIndex((v,i)=>v!==old[i]); if(i<0||next[i]<old[i]) process.exit(1)' "$old" "$version"
  git -C "$tmp" rm -r --ignore-unmatch .
elif [[ "$status" == 2 ]]; then
  git -C "$tmp" switch --orphan release
else
  echo 'Cannot read release branch'; exit 1
fi
cp -R "$source_dir/plugin-dist/." "$tmp/"
cp "$source_dir/LICENSE" "$tmp/LICENSE"
printf '# Agent Office %s\n\nGenerated package from source commit %s. Install from the release branch.\n\nOpen-source software under the MIT License. Free for personal, educational, research and commercial use, modification and redistribution with copyright and license notices retained. Third-party dependencies retain their own licenses. See LICENSE.\n' "$version" "$SOURCE_SHA" > "$tmp/README.md"
git -C "$tmp" add --all
git -C "$tmp" commit -m "Release $version (source $SOURCE_SHA)"
git_auth -C "$tmp" push origin HEAD:refs/heads/release
