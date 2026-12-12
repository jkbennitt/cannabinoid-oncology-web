#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

for cmd in cargo wasm-bindgen wasm-opt; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Missing required tool: $cmd" >&2
    exit 1
  fi
done

if [[ -n "${SSL_CERT_FILE:-}" ]]; then
  export CARGO_HTTP_CAINFO="${CARGO_HTTP_CAINFO:-$SSL_CERT_FILE}"
fi

cargo build \
  --manifest-path crates/cb2-viewer-wasm/Cargo.toml \
  --target wasm32-unknown-unknown \
  --release \
  --locked

OUT_DIR="src/wasm/cb2_viewer"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

wasm-bindgen \
  --target web \
  --out-dir "$OUT_DIR" \
  --out-name cb2_viewer_wasm \
  target/wasm32-unknown-unknown/release/cb2_viewer_wasm.wasm

WASM_FILE="$OUT_DIR/cb2_viewer_wasm_bg.wasm"
wasm-opt -Oz \
  --enable-bulk-memory \
  --enable-nontrapping-float-to-int \
  "$WASM_FILE" \
  -o "$WASM_FILE"

RAW_BYTES=$(wc -c < "$WASM_FILE" | tr -d ' ')
GZ_BYTES=$(gzip -c "$WASM_FILE" | wc -c | tr -d ' ')
echo "WASM built: $WASM_FILE raw=${RAW_BYTES}B gzip=${GZ_BYTES}B"
