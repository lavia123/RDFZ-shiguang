#!/bin/zsh
cd "/Users/tyt/Documents/GitHub/RDFZ-shiguang/showcase" || exit 1
PORT=4092
if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "展示站已在运行：$PORT"
else
  echo "正在启动展示站…"
  SHOWCASE_PORT=$PORT node server.mjs &
  sleep 1
fi
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "127.0.0.1")
echo "本机：http://127.0.0.1:$PORT"
echo "局域网：http://$IP:$PORT"
open "http://127.0.0.1:$PORT/"
echo "关闭此窗口不会立刻停服；要停止请在活动监视器结束 node，或对本机端口 $PORT 执行 lsof/kill。"
read -k 1 "?按任意键关闭本窗口…"
