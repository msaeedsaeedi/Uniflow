#!/usr/bin/env bash
# Build the frozen site CloudFront serves while production is hibernated (docs ch. 10, ADR-042),
# and upload it to the `paused` bucket. Run it while the app is still up, before hibernating:
#
#   ./hibernate-site.sh <app-url> <image> <bucket> [aws-profile]
#   ./hibernate-site.sh https://uniflow.msaeedsaeedi.com \
#     <ecr-repository-url>:<commit of the live release> uniflow-paused-<account> uniflow
#
# What goes in:
#   index.html, privacy   the live / and /privacy as a signed-out visitor sees them
#   _next/static, public  copied from the live release's image, so every chunk those pages load
#                         (including lazy ones) is there, with the same hashes
#   robots.txt, icons...  the metadata routes the pages link to, fetched from the live site
#   paused.html           what every other path shows (CloudFront's 403/404 error page, as 503)
# The image is linux/arm64; `docker create` only unpacks it, so this works on any machine.
# To try it locally: bucket "-" keeps the site in ./paused-site instead of uploading, and an image
# that isn't in ECR is used as it is (PLATFORM=linux/amd64 for a local build).
set -euo pipefail

url=${1:?usage: ./hibernate-site.sh <app-url> <image> <bucket> [aws-profile]}
image=${2:?missing image}
bucket=${3:?missing bucket}
profile=${4:-}
url=${url%/}
aws_args=()
[[ -z $profile ]] || aws_args=(--profile "$profile")

platform=${PLATFORM:-linux/arm64}
if [[ $bucket == - ]]; then
  out=$PWD/paused-site
  rm -rf "$out" && mkdir -p "$out"
  trap '[[ -z ${cid:-} ]] || docker rm "$cid" >/dev/null' EXIT
else
  out=$(mktemp -d)
  trap 'rm -rf "$out" "${DOCKER_CONFIG:-/nonexistent}"; [[ -z ${cid:-} ]] || docker rm "$cid" >/dev/null' EXIT
fi
echo "building in $out"

# ── Static files from the release image ──
registry=${image%%/*}
if [[ $registry == *.dkr.ecr.*.amazonaws.com ]]; then
  # A throwaway login: no credential helper (Docker Desktop's can refuse it) and nothing kept.
  DOCKER_CONFIG=$(mktemp -d)
  export DOCKER_CONFIG
  aws "${aws_args[@]}" ecr get-login-password --region "$(cut -d. -f4 <<<"$registry")" |
    docker login --username AWS --password-stdin "$registry" >/dev/null
  docker pull --quiet --platform "$platform" "$image" >/dev/null
fi
cid=$(docker create --platform "$platform" "$image")
docker cp "$cid:/app/public/." "$out/"
mkdir -p "$out/_next"
docker cp "$cid:/app/.next/static" "$out/_next/static"

# ── The public pages, as a signed-out visitor gets them ──
fetch() { curl -fsS --retry 3 -H 'Accept: text/html' -o "$out/$2" "$url$1"; }
fetch / index.html
fetch /privacy privacy

# Same-origin files the pages link to that aren't in the image (metadata routes: icons, manifest,
# Open Graph image, robots.txt); links to other pages are left out. Query strings are dropped: S3 ignores them for the key.
{
  echo /robots.txt
  grep -ohE '(href|src|content)="(/|'"$url"'/)[^"]*"' "$out/index.html" "$out/privacy" |
    sed -E 's/^[a-z]+="//; s/"$//; s#^'"$url"'##; s/[?#].*$//'
} | sort -u | while read -r path; do
  case $path in
    / | /privacy | /_next/static/*) continue ;;
  esac
  file=$out${path%/}
  [[ -e $file ]] && continue
  mkdir -p "$(dirname "$file")"
  # Only files: app pages (/login, …) must fall through to paused.html, not be frozen.
  type=$(curl -fsS --retry 3 -o "$file" -w '%{content_type}' "$url$path") || type=text/html
  [[ $type != text/html* ]] || { echo "skipped $path (a page)"; rm -f "$file"; }
done

# ── Every other path ──
cat >"$out/paused.html" <<'HTML'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Uniflow is paused until next semester</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<style>
  :root { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
         box-sizing: border-box; background: #0b0d10; color: #e8e6e1;
         font: 16px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 34rem; }
  p.board { font: 600 13px/1 ui-monospace, "SFMono-Regular", Menlo, monospace; letter-spacing: .12em;
            color: #f5b544; margin: 0 0 20px; }
  h1 { font-size: clamp(28px, 6vw, 40px); line-height: 1.1; margin: 0 0 16px; }
  p { color: #b9b6ae; margin: 0 0 16px; }
  a { color: #f5b544; }
</style>
</head>
<body>
<main>
  <p class="board">STATUS · PAUSED</p>
  <h1>Uniflow is paused until next semester.</h1>
  <p>The semester is over, so sign-in and the app are switched off. Your courses, bookings and
     marks are kept and come back with everything else when Uniflow reopens.</p>
  <p>Questions, or a course for next semester? Write to
     <a href="mailto:support@uniflow.msaeedsaeedi.com">support@uniflow.msaeedsaeedi.com</a>.</p>
  <p><a href="/">About Uniflow</a></p>
</main>
</body>
</html>
HTML

if [[ $bucket == - ]]; then
  echo "kept in $out ($(find "$out" -type f | wc -l) files); not uploaded"
  exit 0
fi

# ── Upload. Hashed build files are immutable; everything else is revalidated after 5 minutes. ──
s3=(aws "${aws_args[@]}" s3)
"${s3[@]}" sync --delete --only-show-errors \
  --cache-control "public, max-age=31536000, immutable" \
  "$out/_next/static" "s3://$bucket/_next/static"
"${s3[@]}" sync --delete --only-show-errors --cache-control "public, max-age=300" \
  --exclude "_next/static/*" --exclude privacy \
  "$out" "s3://$bucket"
# No extension, so say what it is.
"${s3[@]}" cp --only-show-errors --cache-control "public, max-age=300" \
  --content-type "text/html; charset=utf-8" "$out/privacy" "s3://$bucket/privacy"

echo "uploaded to s3://$bucket ($(find "$out" -type f | wc -l) files)"
