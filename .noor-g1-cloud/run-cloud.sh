#!/usr/bin/env bash
set -euo pipefail
umask 077
base=24fede74146c70f27fcec82155b619739f2bc30c
pin=c2a5b2bf162f9e63c172933c5393e9db215a29d00b275c11cf85b34b513c5a5d
runner_pin=46b9890291acaf0c59fc0877be0976c903952cd503d8c8efa66d9358d2e142e5
cloud_runner_pin=9f1ef84ca14ec01dbfb1d7f15710c227d5906a203f73a03fcc76319250d1b089
repo=engaboali9226-mastoura/noor-platform
[[ "$GITHUB_REPOSITORY" = "$repo" && "$GITHUB_RUN_ATTEMPT" = 1 ]]
[[ "$GITHUB_EVENT_NAME" = push && "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ && "$GITHUB_REF" = "refs/heads/pub/${GITHUB_SHA:0:12}" ]]
[ "$(git rev-list --parents -n1 HEAD)" = "$GITHUB_SHA $base" ]
expected=$(printf '%s\n' .github/workflows/noor-g1-cloud-one-shot.yml .noor-g1-cloud/Dockerfile .noor-g1-cloud/build-lab-image.sh .noor-g1-cloud/image.ref .noor-g1-cloud/run-cloud.sh .noor-g1-cloud/source-files.sha256 .noor-g1-cloud/stage-public-materials.py | LC_ALL=C sort)
[ "$(git diff --name-only "$base" HEAD | LC_ALL=C sort)" = "$expected" ]
image=$(cat .noor-g1-cloud/image.ref)
[ "$image" = docker.io/library/postgres@sha256:a14efa697bb582f59212a4f2005ba9429e8d5d1211c0473420c5355b81413006 ]
printf '%s  %s\n' bca982b22271e55ce95f99cd5588921261a6c660293d85a03b44365ace5744e1 .noor-g1-cloud/image.ref | sha256sum -c -
stage="$RUNNER_TEMP/noor-g1-stage-$GITHUB_RUN_ID"
python3 .noor-g1-cloud/stage-public-materials.py .noor-g1-cloud/source-files.sha256 "$stage"
printf '%s  %s\n' "$runner_pin" "$stage/supplemental/run-isolated-linux.sh.review" | sha256sum -c -
sed 's/ = 100:101 ]/ = 70:70 ]/' "$stage/supplemental/run-isolated-linux.sh.review" > "$stage/supplemental/run-isolated-cloud.sh.review"
printf '%s  %s\n' "$cloud_runner_pin" "$stage/supplemental/run-isolated-cloud.sh.review" | sha256sum -c -
lab_image=$(bash .noor-g1-cloud/build-lab-image.sh)
read -r image image_id <<< "$lab_image"
[ "$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$image_id")" = linux/amd64 ]
name="noor-g1-cloud-$GITHUB_RUN_ID"
root="/tmp/noor-g1-exec.Cloud$GITHUB_RUN_ID"
created=0
cleanup() {
  if [ "$created" = 1 ]; then docker rm -f "$name" >/dev/null || true; fi
}
trap cleanup EXIT
docker run -d --rm --name "$name" --pull=never --network=none --ipc=private \
  --user 70:70 --cap-drop=ALL --security-opt=no-new-privileges \
  --entrypoint /bin/sh "$image_id" -c 'while :; do sleep 60; done'
created=1
docker exec "$name" /bin/sh -eu -c '
  [ "$(id -u):$(id -g)" = 70:70 ]
  [ "$(postgres --version)" = "postgres (PostgreSQL) 17.12" ]
  awk '"'"'/^CapEff:/ {zero=($2 ~ /^0+$/)} /^NoNewPrivs:/ {nnp=($2==1)} END {exit !(zero&&nnp)}'"'"' /proc/self/status
  awk -F: '"'"'NR>2 {gsub(/[[:space:]]/,"",$1); if($1!="lo") bad=1} END {exit bad}'"'"' /proc/net/dev
  for t in patch sha256sum stat postgres initdb pg_ctl psql pg_dump pg_restore createdb pg_config; do
    if ! command -v "$t" >/dev/null; then
      printf "Missing required lab tool: %s\n" "$t" >&2
      exit 127
    fi
  done
  [ -f "$(pg_config --sharedir)/extension/pgcrypto.control" ]
  q=$(mktemp -d /tmp/noor-g1-qual.XXXXXXXX)
  mkdir -m 700 "$q/socket" "$q/patch-check"
  printf "%s\n" x > "$q/patch-check/probe.txt"
  (cd "$q/patch-check"; printf "%s\n" "--- a/probe.txt" "+++ b/probe.txt" "@@ -1 +1 @@" "-x" "+y" | patch -p1 -N)
  [ "$(cat "$q/patch-check/probe.txt")" = y ]
  initdb -D "$q/data" -U lab_admin -A trust --no-locale --encoding=UTF8 >/dev/null
  pg_ctl -D "$q/data" -l "$q/postgres.log" -o "-c listen_addresses= -k $q/socket -c unix_socket_permissions=0700 -p 55452" -w start
  pg_ctl -D "$q/data" -w stop -m fast
  printf "%s\n" QUALIFICATION_PASS
'
tar -C "$stage" -cf - . | docker exec -i "$name" /bin/sh -eu -c 'umask 077; mkdir -m 700 "$1"; cd "$1"; tar -xf -' sh "$root"
docker exec "$name" /bin/sh -eu -c '
  cd "$1"
  printf "%s  %s\n" \
    dcb965f9bfd44e090bf12414aa57cb1c73706467f8eb29587d76a3acabd847a8 source-files.sha256 \
    64e79aa22593612f4b3e80318c5b8352d580b4d52ffa36011186233f7cd51654 input/SHA256SUMS \
    c2a5b2bf162f9e63c172933c5393e9db215a29d00b275c11cf85b34b513c5a5d supplemental/SHA256SUMS \
    46b9890291acaf0c59fc0877be0976c903952cd503d8c8efa66d9358d2e142e5 supplemental/run-isolated-linux.sh.review \
    9f1ef84ca14ec01dbfb1d7f15710c227d5906a203f73a03fcc76319250d1b089 supplemental/run-isolated-cloud.sh.review | sha256sum -c -
  (cd source && sha256sum -c ../source-files.sha256) >/dev/null
  (cd input && sha256sum -c SHA256SUMS)
  (cd supplemental && sha256sum -c SHA256SUMS)
' sh "$root"

gate() {
  local phase=$1 proof=$2 since expected deadline
  since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  expected="G1-CLOUD ACCEPT run=$GITHUB_RUN_ID attempt=1 sha=$GITHUB_SHA phase=$phase evidence=$proof"
  printf '\nIndependent review required: %s\n' "$expected"
  printf '%s\n' "Review the live synthetic-only evidence above; document independent review separately in #326. The exact line above in a new owner-authored comment releases only this gate."
  deadline=$((SECONDS+600))
  while (( SECONDS < deadline )); do
    if gh api --paginate --slurp "repos/$repo/issues/326/comments?since=$since&per_page=100" |
      jq -e --arg expected "$expected" --arg since "$since" 'flatten | any(.[]; .user.id==292347489 and .author_association=="OWNER" and .created_at >= $since and .updated_at==.created_at and .body==$expected)' >/dev/null; then
      printf 'Gate accepted: %s\n' "$phase"
      return 0
    fi
    sleep 20
  done
  printf 'BLOCKED: no matching review receipt for %s\n' "$phase" >&2
  return 1
}
# Verify the reviewer can observe this live run and return a bound receipt before consuming A.
preflight=$(printf '%s\n' "$GITHUB_RUN_ID" "$GITHUB_SHA" "$image" "$runner_pin" "$cloud_runner_pin" "$base" | sha256sum | awk '{print $1}')
gate PREFLIGHT "$preflight"
for phase in A B C; do
  evidence="$RUNNER_TEMP/noor-g1-$GITHUB_RUN_ID-$phase.txt"
  docker exec "$name" env -i PATH=/usr/local/bin:/usr/bin:/bin /bin/sh "$root/supplemental/run-isolated-cloud.sh.review" "$phase" "$root" "$pin" 2>&1 | tee "$evidence"
  # Only approved synthetic readback summaries and dump digests, never the dump or database directory.
  docker exec "$name" /bin/sh -eu -c 'cd "$1"; for f in log/"$2"-*.txt; do [ -f "$f" ] || continue; printf "%s\n" "$f"; cat "$f"; done; sha256sum snapshots/*.dump' sh "$root" "$phase" | tee -a "$evidence"
  proof=$(sha256sum "$evidence" | awk '{print $1}')
  gate "$phase" "$proof"
done
printf '%s\n' "ABC_ACCEPTED_IN_CLOUD_FIXTURE_ONLY"
