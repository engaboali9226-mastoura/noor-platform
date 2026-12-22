#!/usr/bin/env bash
set -euo pipefail
umask 077

source_dir=$(cd -- "$(dirname -- "$0")" && pwd)
work=$(mktemp -d)
builder="noor-g1-image-${work##*.}"
builder_created=0
cleanup() {
  if [ "$builder_created" = 1 ]; then docker buildx rm "$builder" >&2 || true; fi
  rm -rf -- "$work"
}
trap cleanup EXIT

buildkit=docker.io/moby/buildkit@sha256:8733a13224e377fe2559853a728b8fe73f07aa810a159bfd8120b0e83750c483
manifest=sha256:da5ab95ce6f9cb56cf37dae1364aad56e755aa9bad47ee09beb38373d984e11c
config=sha256:7408a922279cffbc1c3f975358d03f5048ea160e83cbac5be2cbc81878404d52
tag=noor-g1-r3-local:patch-2.8.1-r0
mkdir "$work/context"
cp "$source_dir/Dockerfile" "$work/context/"
curl -q --fail --silent --show-error --proto '=https' --max-time 60 \
  https://cdn.alpinelinux.org/v3.25/main/x86_64/patch-2.8.1-r0.apk \
  --output "$work/context/patch-2.8.1-r0.apk"
printf '%s  %s\n' a4e3a6d2c33d4604ac5939f4d993e857cd383b85b91c28861539028d1a2ac3e2 \
  "$work/context/patch-2.8.1-r0.apk" | sha256sum -c - >&2
docker pull --platform linux/amd64 "$buildkit" >&2
docker buildx create --name "$builder" --driver docker-container --driver-opt "image=$buildkit" >&2
builder_created=1
docker buildx build --builder "$builder" --platform linux/amd64 --network none --no-cache \
  --provenance=false --sbom=false --build-arg SOURCE_DATE_EPOCH=1792943171 \
  --output "type=oci,dest=$work/image.tar,rewrite-timestamp=true,name=$tag" "$work/context" >&2
python3 - "$work/image.tar" "$manifest" "$config" <<'PY' >&2
import hashlib
import json
import sys
import tarfile

archive, manifest, config = sys.argv[1:]
with tarfile.open(archive) as image:
    def read_blob(digest):
        data = image.extractfile("blobs/" + digest.replace(":", "/", 1)).read()
        if "sha256:" + hashlib.sha256(data).hexdigest() != digest:
            raise SystemExit("Lab image blob digest mismatch")
        return json.loads(data)

    entry, = json.load(image.extractfile("index.json"))["manifests"]
    if entry["digest"] != manifest or read_blob(manifest)["config"]["digest"] != config:
        raise SystemExit("Lab image manifest or config pin mismatch")
    metadata = read_blob(config)
    if (metadata["os"], metadata["architecture"]) != ("linux", "amd64"):
        raise SystemExit("Lab image platform mismatch")
    print("Verified lab image manifest and config:", manifest, config)
PY
docker load --input "$work/image.tar" >&2
loaded=$(docker image inspect --format '{{.Id}}' "$tag")
[ "$loaded" = "$manifest" ] || [ "$loaded" = "$config" ]
printf '%s %s\n' "$manifest" "$loaded"
