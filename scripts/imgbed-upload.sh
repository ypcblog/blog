#!/usr/bin/env bash
# 上传本地图片到 CloudFlare-ImgBed（https://image.kytx.top），打印可以直接写进 Markdown 的公开链接。
# 用法: imgbed-upload.sh <本地图片> [远程目录，默认 blog/YYYY/MM] [命名方式 origin|default|index|short，默认 origin]
# 依赖: ~/.config/imgbed/url（图床根地址）、~/.config/imgbed/token（API Token，upload 权限）
set -euo pipefail

FILE="${1:?用法: imgbed-upload.sh <file> [folder] [nameType]}"
FOLDER="${2:-blog/$(date +%Y/%m)}"
NAMETYPE="${3:-origin}"
CHANNEL="${IMGBED_CHANNEL:-cfr2}"
CHANNEL_NAME="${IMGBED_CHANNEL_NAME:-R2_env}"

BASE="$(cat "$HOME/.config/imgbed/url" 2>/dev/null || true)"
TOKEN="$(cat "$HOME/.config/imgbed/token" 2>/dev/null || true)"
[ -n "$BASE" ] && [ -n "$TOKEN" ] || { echo "缺少 ~/.config/imgbed/url 或 ~/.config/imgbed/token" >&2; exit 2; }
[ -f "$FILE" ] || { echo "找不到文件: $FILE" >&2; exit 2; }

FOLDER_ENC="$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$FOLDER")"
RESP="$(curl -sS -m 180 -X POST \
  "$BASE/upload?uploadChannel=$CHANNEL&channelName=$CHANNEL_NAME&uploadFolder=$FOLDER_ENC&uploadNameType=$NAMETYPE&returnFormat=full&responseFormat=object" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$FILE")"

python3 - "$RESP" <<'PY'
import json, sys
raw = sys.argv[1]
try:
    d = json.loads(raw)
except Exception:
    print("上传失败（非 JSON）:", raw[:300], file=sys.stderr); sys.exit(1)
url = d.get("src") if isinstance(d, dict) else None
if not url:
    print("上传失败:", raw[:400], file=sys.stderr); sys.exit(1)
print(url)
PY
