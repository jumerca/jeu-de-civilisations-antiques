#!/bin/sh
# Met la version installable en ligne : fabrique dist/ et l'envoie sur la branche gh-pages.
set -e; cd "$(dirname "$0")/.."; node web/build.mjs; W=$(mktemp -d); git fetch -q origin gh-pages 2>/dev/null && git worktree add -q --detach "$W" FETCH_HEAD || { git worktree add -q --detach "$W"; git -C "$W" checkout -q --orphan pages-tmp; }
git -C "$W" rm -rfq . >/dev/null 2>&1 || true; cp -r dist/. "$W"/; git -C "$W" add -A; git -C "$W" commit -qm "${1:-Mise en ligne}" || echo "rien de nouveau"; git -C "$W" push origin HEAD:gh-pages; git worktree remove --force "$W"; git branch -D pages-tmp >/dev/null 2>&1 || true
