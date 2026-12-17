#!/usr/bin/env bash
# 上传本地图片到 CloudFlare-ImgBed（图床 https://image.kytx.top）并按本站约定归档：
#   远程路径 = 520blog/<文章名>/<图片名>.<原扩展名>
# 用法: imgbed-upload.sh <本地图片> <文章名> [图片名(不含扩展名)]
#   例: imgbed-upload.sh a.jpg "0元搭Hexo博客" "图一-技术选型"
#   不传图片名则沿用本地文件名（去掉扩展名）；打印可直接写进 Markdown 的完整链接。
# 依赖: ~/.config/imgbed/url（图床根地址）、~/.config/imgbed/token（API Token，upload 权限）
set -euo pipefail

FILE="${1:?用法: imgbed-upload.sh <本地图片> <文章名> [图片名]}"
ARTICLE="${2:?用法: imgbed-upload.sh <本地图片> <文章名> [图片名]}"
NAME="${3:-}"

CHANNEL="${IMGBED_CHANNEL:-cfr2}"
CHANNEL_NAME="${IMGBED_CHANNEL_NAME:-R2_env}"
ROOT="${IMGBED_ROOT:-520blog}"

BASE="$(cat "$HOME/.config/imgbed/url" 2>/dev/null || true)"
TOKEN="$(cat "$HOME/.config/imgbed/token" 2>/dev/null || true)"
[ -n "$BASE" ] && [ -n "$TOKEN" ] || { echo "缺少 ~/.config/imgbed/url 或 ~/.config/imgbed/token" >&2; exit 2; }
[ -f "$FILE" ] || { echo "找不到文件: $FILE" >&2; exit 2; }

# 规范化：图床会把空格/：/+/括号等特殊字符换成 _，这里先把名字规整成 中文+字母+数字+-_，
# 避免实际存储目录和预期不一致（其余字符统一变 - 并压缩/去首尾 -）。
norm() {
  python3 - "$1" <<'PY'
import re, sys
v = re.sub(r'[^0-9A-Za-z_\-\u4e00-\u9fff]+', '-', sys.argv[1]).strip('-')
print(v)
PY
}
ARTICLE="$(norm "$ARTICLE")"
case "$ARTICLE" in ''|*/*|*..*) echo "文章名不合法" >&2; exit 2;; esac

EXT="${FILE##*.}"
BASE_NAME="$(basename "$FILE" ".$EXT")"
[ -n "$NAME" ] || NAME="$BASE_NAME"
NAME="${NAME%.$EXT}"
NAME="$(norm "$NAME")"
case "$NAME" in ''|*/*|*..*) echo "图片名不合法" >&2; exit 2;; esac

FOLDER="$ROOT/$ARTICLE"
TMPDIR_UP="$(mktemp -d)"
trap 'rm -rf "$TMPDIR_UP"' EXIT
STAGED="$TMPDIR_UP/$NAME.$EXT"
cp "$FILE" "$STAGED"

FOLDER_ENC="$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe=""))' "$FOLDER")"
RESP="$(curl -sS -m 180 -X POST \
  "$BASE/upload?uploadChannel=$CHANNEL&channelName=$CHANNEL_NAME&uploadFolder=$FOLDER_ENC&uploadNameType=origin&returnFormat=full&responseFormat=object" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$STAGED")"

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
