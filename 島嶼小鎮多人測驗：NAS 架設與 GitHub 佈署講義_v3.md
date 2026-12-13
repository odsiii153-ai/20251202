---
title: 島嶼小鎮多人測驗：NAS 架設與 GitHub 佈署講義_v3.md

---

# 島嶼小鎮多人測驗：NAS 架設與 GitHub 佈署講義_v3

Nov 22, 2026 · @cfchen

## 一、這個版本是什麼

這是「島嶼小鎮多人測驗」的自架版：同學輸入暱稱、選角色就能一起玩，排行榜依「誰先六題全對」排名，**不需要資料庫，也不存成績**。只要在 NAS 上裝 Node.js，執行一個 server.js。

&#91;embedded content: NAS 版架構 · 瀏覽器 → 反向代理 → server.js\]

每位同學的瀏覽器都和 NAS 保持一條 WebSocket 連線：server.js 收到誰走到哪裡、答對幾題，再轉送給所有人。

| 功能 | claude.ai 上的版本 | 這個 NAS 版 |
| --- | --- | --- |
| 登入 | claude.ai 帳號 | 輸入暱稱（最多 12 字） |
| 看到其他同學 | 平台的即時連線 | socket.io |
| 排行榜 | 平台資料庫，會保留 | 伺服器記憶體，重開就清空 |
| 完成時間 | 各自電腦的時間 | 伺服器時間，比較公平 |
| 老師開新一局 | 擁有者才看得到按鈕 | 網址加 `?teacher=密碼` |

附檔「島嶼小鎮多人測驗\_NAS版.zip」是完整專案，已用兩個瀏覽器實際測過：互相看得到、排行榜即時更新、老師開新一局會讓所有人歸零。

## 二、需要安裝的軟體

自己的電腦只要裝 Node.js 和 VS Code，NAS 只要從套件中心裝 Node.js v20、開啟 SSH；不需要任何資料庫。

| 安裝在哪裡 | 軟體 | 用途 | 怎麼取得 |
| --- | --- | --- | --- |
| 自己的電腦 | Node.js（LTS 版） | 先在本機測試伺服器 | [nodejs.org](https://nodejs.org) 下載安裝 |
| 自己的電腦 | VS Code | 編輯檔案、開終端機 | [code.visualstudio.com](https://code.visualstudio.com) |
| Synology NAS | DSM 7.2 以上 | NAS 作業系統 | 控制台 → 更新與還原 |
| Synology NAS | Node.js v20 | 執行 server.js | 套件中心搜尋「Node.js」 |
| Synology NAS | SSH 服務 | 從電腦下指令給 NAS | 控制台 → 終端機和 SNMP → 啟動 SSH 功能 |
| 自己的電腦 | 終端機（Windows 內建 PowerShell 即可） | 用 ssh 連進 NAS | 內建，不必另外安裝 |
| 專案裡（npm 自動安裝） | express | 把網頁送給瀏覽器 | `npm install` |
| 專案裡（npm 自動安裝） | socket.io | 即時傳送位置與排行榜 | `npm install` |

選用：如果 NAS 已經裝好 Container Manager（Docker），也可以改用容器執行，做法在第七節最後。

## 三、專案檔案

整個專案只有三個檔案：網頁放在 public 資料夾，伺服器是 server.js，用到的套件寫在 package.json。三個檔案都在附檔「島嶼小鎮多人測驗\_NAS版.zip」裡。

```text
island-quiz/
├── package.json        ← 套件清單（express、socket.io）
├── server.js           ← 伺服器：網頁＋即時連線＋排行榜（只存在記憶體）
└── public/
    └── index.html      ← 遊戲畫面（暱稱登入、六題、六位提示角色、排行榜）
```

**package.json**

```json
{
  "name": "island-quiz",
  "version": "1.0.0",
  "description": "島嶼小鎮多人測驗（不存成績版）",
  "main": "server.js",
  "scripts": { "start": "node server.js" },
  "dependencies": {
    "express": "^4.21.2",
    "socket.io": "^4.8.1"
  }
}
```

**server.js**：不需要看懂每一行，知道它做四件事就好：送出網頁、安排出生點並轉送每個人的位置、轉送聊天訊息、記住誰先六題全對。

```javascript
// 島嶼小鎮多人測驗：伺服器（不存成績版，含聊天室）
// express  ：把 public 資料夾裡的網頁送給瀏覽器
// socket.io：即時傳送每位玩家的位置、答題進度、排行榜與聊天訊息
// 成績和聊天只放在記憶體裡：伺服器重新啟動，或老師按「開新一局」就清空
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = Number(process.env.PORT) || 3000;                    // 伺服器的埠號
const TEACHER_KEY = process.env.TEACHER_KEY || 'teacher123';      // 老師開新一局用的密碼（請改掉）
// 前端放在 GitHub Pages 時，要允許那個網址連過來，例如 https://帳號.github.io
const ALLOW_ORIGIN = (process.env.ALLOW_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);

const app = express();
app.use(express.static(__dirname + '/public'));                   // 網頁、圖片都放在 public
app.get('/health', (req, res) => res.send('ok'));                 // 檢查伺服器有沒有在跑

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ALLOW_ORIGIN.length ? ALLOW_ORIGIN : false } });

const players = new Map();                                        // 連線中的玩家：socket.id → 資料
let finishers = [];                                               // 這一局六題全對的人（依完成順序）
const history = [];                                               // 最近 50 則聊天，新加入的人看得到
let joinCount = 0;                                                // 用來安排出生點

// ---- 出生點：交通區中央排成一圈，每個人站的位置都不一樣 ----
const SPAWNS = [[0, 1], [2, 2.2], [-2, 2.2], [3, 4.6], [-3, 4.6], [1, 4.8], [-1, 4.8], [4.4, 1.2], [-4.4, 1.2], [5.4, 3.4], [-5.4, 3.4], [0, 3.2]];

// ---- 小工具：玩家送來的資料都要先檢查 ----
const num = (v, min, max, d = 0) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
const cleanText = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
function uniqueName(want) {                                       // 暱稱重複就自動加編號
  const base = cleanText(want, 12) || '玩家';
  const taken = new Set([...players.values()].map(p => p.name));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) { const n = `${base.slice(0, 10)}${i}`; if (!taken.has(n)) return n; }
}
function say(msg) {                                               // 送出一則訊息（也記到歷史）
  msg.t = Date.now(); history.push(msg); if (history.length > 50) history.shift();
  io.emit('chat', msg);
}

function rankList() {                                             // 排行榜：完成的人照先後，其他人照答對題數
  const done = finishers.map((f, i) => ({ ...f, rank: i + 1, done: true }));
  const playing = [...players.values()].filter(p => !p.done)
    .map(p => ({ id: p.id, name: p.name, look: p.look, n: p.n, firstTry: p.firstTry, done: false }))
    .sort((a, b) => b.n - a.n || b.firstTry - a.firstTry);
  return [...done, ...playing];
}
const sendRank = () => io.emit('rank', rankList());

io.on('connection', socket => {
  // 加入遊戲：暱稱與角色；分配出生點，送上最近的聊天
  socket.on('join', d => {
    const old = players.get(socket.id);
    const [sx, sz] = SPAWNS[joinCount++ % SPAWNS.length];
    const p = { id: socket.id, name: old ? old.name : uniqueName(d && d.name), look: Math.floor(num(d && d.look, 0, 5)),
                x: old ? old.x : sx, z: old ? old.z : sz, r: 0, n: old ? old.n : 0, firstTry: old ? old.firstTry : 0,
                done: old ? old.done : false, startedAt: old ? old.startedAt : Date.now(), lastChat: 0 };
    players.set(socket.id, p);
    socket.emit('welcome', { id: socket.id, name: p.name, x: p.x, z: p.z, history });
    if (!old) say({ sys: true, text: `${p.name} 加入了島嶼小鎮` });
    sendRank();
  });
  // 位置：大約每秒 10 次
  socket.on('move', d => {
    const p = players.get(socket.id); if (!p || !d) return;
    p.x = num(d.x, -60, 60); p.z = num(d.z, -60, 60); p.r = num(d.r, -1000, 1000);
  });
  // 答題進度：答對幾題、第一次就答對幾題
  socket.on('progress', d => {
    const p = players.get(socket.id); if (!p || !d) return;
    p.n = Math.floor(num(d.n, 0, 6)); p.firstTry = Math.floor(num(d.firstTry, 0, 6));
    if (p.n === 6 && !p.done) {                                    // 時間以伺服器為準，比較公平
      p.done = true;
      finishers.push({ id: p.id, name: p.name, look: p.look, n: 6, firstTry: p.firstTry, used: Date.now() - p.startedAt });
      say({ sys: true, text: `🏁 ${p.name} 六題全對，第 ${finishers.length} 名！` });
    }
    sendRank();
  });
  // 聊天：每人每 0.8 秒最多一則，最多 80 個字
  socket.on('chat', text => {
    const p = players.get(socket.id); if (!p) return;
    const now = Date.now(); if (now - p.lastChat < 800) return;
    const t = cleanText(text, 80); if (!t) return;
    p.lastChat = now;
    say({ id: p.id, name: p.name, look: p.look, text: t });
  });
  // 老師開新一局：密碼對才清空
  socket.on('reset', key => {
    if (key !== TEACHER_KEY) { socket.emit('notice', '老師密碼不正確'); return; }
    finishers = [];
    players.forEach(p => { p.n = 0; p.firstTry = 0; p.done = false; p.startedAt = Date.now(); });
    io.emit('newRound');
    say({ sys: true, text: '🔄 老師開了新的一局，大家重新開始！' });
    sendRank();
  });
  socket.on('disconnect', () => {
    const p = players.get(socket.id);
    players.delete(socket.id);
    if (p) say({ sys: true, text: `${p.name} 離開了` });
    sendRank();
  });
});

// 每 0.1 秒把所有人的位置送給大家
setInterval(() => {
  if (!players.size) return;
  io.emit('players', [...players.values()].map(p => ({ id: p.id, name: p.name, look: p.look, x: p.x, z: p.z, r: p.r, n: p.n, done: p.done })));
}, 100);

server.listen(PORT, () => console.log(`島嶼小鎮多人測驗已啟動：http://localhost:${PORT}`));
```

index.html 是第 4 集完成的作品加上測驗與連線功能，檔案較長，請直接用 zip 裡的版本。唯一可能要改的是這一行：

```javascript
const SERVER_URL = '';   // 和伺服器放在同一台 NAS：留空；前端放 GitHub：填 NAS 的 HTTPS 網址
```

## 四、給 AI 的指令

照系列影片的做法，伺服器和前端都可以請 Claude 或 Gemini 做；分三次下指令，每次測試沒問題再往下。

**指令 1：做出伺服器**

```text
請用 Node.js 寫一個多人遊戲伺服器 server.js，只用 express 和 socket.io，不要資料庫：
1. express 提供 public 資料夾裡的網頁，埠號用環境變數 PORT，預設 3000
2. 玩家送 join（暱稱、角色編號）加入，送 move（x、z、面向）更新位置
3. 每 0.1 秒把所有玩家的位置送給大家
4. 玩家送 progress（答對題數、第一次就答對題數），
   六題全對時用「伺服器的時間」記下完成順序與用時
5. 排行榜只存在記憶體，有變化就廣播 rank
6. 老師送 reset 並附上密碼（環境變數 TEACHER_KEY）才能清空開新一局
7. 玩家送來的資料都要檢查範圍，暱稱最多 12 個字
8. 可用環境變數 ALLOW_ORIGIN 允許 GitHub Pages 的網址跨網域連線
每一行都加上繁體中文註解，並附上 package.json。
```

**指令 2：把測驗遊戲接上伺服器**（附上單人版的 index.html 和剛剛的 server.js）

```text
附上 index.html 和 server.js。請把這個測驗遊戲改成多人連線版：
1. 開場輸入暱稱、從 6 個角色選一個，按「加入遊戲」
2. 從伺服器載入 /socket.io/socket.io.min.js 並連線，
   網址寫在最上方的 SERVER_URL（留空就是同一個網站）
3. 其他同學用他們選的角色出現在島上，平滑移動，頭上顯示暱稱和答對題數
4. 右上角排行榜：六題全對的依先後排名，其他人顯示進行中
5. 網址加 ?teacher=密碼 才出現「開新一局」按鈕
6. 連不上伺服器時仍然可以單人玩
題目、提示角色和場景都不要改，請回傳完整的 index.html。
```

**指令 3：請 AI 教你放上 NAS**

```text
我有一台 Synology NAS（DSM 7.2），已從套件中心裝好 Node.js v20。
請一步一步告訴我：怎麼用 SSH 進入 NAS、安裝套件、啟動 server.js、
設定開機自動啟動，以及反向代理要怎麼開 WebSocket。
```

遇到錯誤時，跟影片第 2 集一樣：把終端機的紅字或瀏覽器 F12 的錯誤整段貼給 AI，加一句「只修正這個錯誤」。

## 五、先在自己電腦測試

放上 NAS 之前，先在自己的 Windows 電腦跑起來，開兩個瀏覽器視窗確定看得到彼此。

1. 到 [nodejs.org](https://nodejs.org) 下載 LTS 版安裝，一路按「下一步」。
2. 把 zip 解壓縮到例如 `D:\island-quiz`，用 VS Code「開啟資料夾」。
3. 選「終端機 → 新增終端機」，依序輸入：

```bash
node -v          # 看到 v20 或 v22 代表裝好了
npm install      # 依 package.json 安裝 express 與 socket.io（會多出 node_modules 資料夾）
node server.js   # 啟動伺服器
```

4. 看到「島嶼小鎮多人測驗已啟動：http://localhost:3000」就成功了。
5. 用 Chrome 開 `http://localhost:3000`，再用「無痕式視窗」開同一個網址，兩邊各輸入不同暱稱加入，應該會看到對方在島上走動。
6. 同一個教室的同學也能連：用 `http://你的電腦IP:3000`（IP 用 `ipconfig` 查）；Windows 跳出防火牆視窗時要按「允許」。
7. 要關掉伺服器，在終端機按 `Ctrl + C`。

> Live Server 不能用在這個版本：Live Server 只會送網頁，不會執行 server.js，所以一定要用 `node server.js` 開。

## 六、安裝到 Synology NAS

在 NAS 上只要裝好 Node.js、把資料夾傳上去、用 SSH 執行 `npm install` 和 `node server.js`，約 15 分鐘可以完成。

**步驟 1：安裝 Node.js**：開「套件中心」，搜尋「Node.js」，安裝 **Node.js v20**（有更新的版本也可以）。DSM 7.2 以後舊的 v12 已不支援，請裝新版。

**步驟 2：開啟 SSH**：「控制台 → 終端機和 SNMP」，勾選「啟動 SSH 功能」，埠號用 22，按套用。只有 administrators 群組的帳號能用 SSH 登入。

**步驟 3：上傳專案**：用 File Station 在共用資料夾（例如 `web`）建立 `island-quiz`，把 package.json、server.js、public 資料夾傳上去。**node\_modules 不要傳**，等一下在 NAS 上重新安裝。

**步驟 4：用 SSH 連進 NAS**：在自己電腦的 PowerShell 或 VS Code 終端機輸入：

```bash
ssh 你的帳號@192.168.1.100     # 換成你的 NAS 帳號和 IP，第一次連線輸入 yes，再輸入密碼
```

**步驟 5：安裝套件並啟動**

```bash
cd /volume1/web/island-quiz    # 進入專案資料夾（volume1 依你的磁碟區而定）
node -v                        # 確認看得到版本號
npm install                    # 安裝 express 與 socket.io
TEACHER_KEY=自己的密碼 node server.js   # 啟動，順便設定老師密碼
```

**步驟 6：測試**：在同一個網路的電腦開 `http://192.168.1.100:3000`，看到遊戲登入畫面就成功了。也可以開 `http://192.168.1.100:3000/health`，顯示 ok 代表伺服器正常。測完按 `Ctrl + C` 停止，接著做第七節讓它自動啟動。

- 出現 `node: command not found`：先輸入 `ls /var/packages/ | grep -i node` 確認套件名稱，再用完整路徑執行，通常是 `/var/packages/Node.js_v20/target/usr/local/bin/node`。
- 連不到 3000 埠：如果有開 DSM 防火牆，到「控制台 → 安全性 → 防火牆」新增規則允許 TCP 3000。

## 七、開機自動啟動

關掉 SSH 視窗後伺服器就會停，所以要交給 DSM 的「任務排程表」在開機時自動執行。

1. SSH 裡先輸入 `which node`，記下 node 的完整路徑（例如 `/usr/local/bin/node`）。
2. 「控制台 → 任務排程表 → 新增 → 觸發的任務 → 使用者定義的指令碼」。
3. 「一般」分頁：任務名稱填 `island-quiz`，使用者選你自己的管理員帳號，事件選「開機」。
4. 「任務設定」分頁的「執行指令」貼上（路徑、密碼改成自己的）：

```bash
cd /volume1/web/island-quiz
export PORT=3000
export TEACHER_KEY=自己的密碼
/usr/local/bin/node server.js >> /volume1/web/island-quiz/server.log 2>&1
```

5. 按確定後，選取這個任務按「執行」，就不用等到下次開機。開 `http://NAS的IP:3000/health` 確認顯示 ok。
6. 出問題時看 `server.log`；要停止伺服器，用 SSH 輸入 `pkill -f "node server.js"`，改完檔案再到任務排程表按「執行」即可。

**另一種做法：Container Manager（Docker）**。NAS 已裝 Container Manager 的話，到「專案 → 新增」，路徑選 `/volume1/web/island-quiz`，貼上下面的 docker-compose.yml；不必裝 Node.js 套件，也會自動開機啟動。

```yaml
services:
  island-quiz:
    image: node:20-alpine
    working_dir: /app
    volumes:
      - /volume1/web/island-quiz:/app
    command: sh -c "npm install && node server.js"
    ports:
      - "3000:3000"
    environment:
      - TEACHER_KEY=自己的密碼
    restart: unless-stopped
```

## 八、反向代理、HTTPS 與 WebSocket

只在校內用 `http://NAS的IP:3000` 就夠了；要給學生一個好記的 HTTPS 網址，或之後要把前端放到 GitHub，就要做這一節。

1. **網域**：「控制台 → 外部存取 → DDNS」申請一個，例如 `你的名字.synology.me`；學校有自己的網域也可以。
2. **憑證**：「控制台 → 安全性 → 憑證 → 新增 → 取得 Let's Encrypt 憑證」，網域填 `quiz.你的名字.synology.me`。
3. **反向代理**：「控制台 → 登入入口 → 進階 → 反向代理伺服器 → 新增」：

| 欄位 | 來源（學生連進來的網址） | 目的地（NAS 上的伺服器） |
| --- | --- | --- |
| 通訊協定 | HTTPS | HTTP |
| 主機名稱 | quiz.你的名字.synology.me | localhost |
| 連接埠 | 443 | 3000 |

4. **WebSocket（最容易漏掉）**：同一個規則切到「自訂標頭」分頁，按「建立」旁的箭頭選 **WebSocket**，會自動加入 `Upgrade` 和 `Connection` 兩個標頭，按儲存。沒加的話，網頁打得開，但同學看不到彼此移動。
5. **外面也要連得到時**：在分享器把 TCP 443 轉到 NAS；只在校內用就不必開。
6. 開 `https://quiz.你的名字.synology.me` 測試，網址列有鎖頭、兩個視窗看得到彼此就完成了。

做完反向代理之後，可以在防火牆關掉 3000 埠對外，只留 443。

## 九、老師開新一局

老師用「網址＋密碼」進場，就會在排行榜下方看到「🔄 開新一局」；連按兩次，所有同學歸零、重新計時。

- 密碼就是啟動時設定的 `TEACHER_KEY`（第六、七節）。沒設定時預設是 `teacher123`，上線前一定要改。
- 老師的網址：`https://quiz.你的名字.synology.me/?teacher=你的密碼`
- 學生的網址：`https://quiz.你的名字.synology.me`（不要給學生帶密碼的網址）
- 密碼是伺服器在檢查，學生自己加 `?teacher=亂打` 只會看到按鈕，按下去會顯示「老師密碼不正確」。
- 排行榜只存在伺服器記憶體：重新啟動伺服器也會清空。要保留成績，在下一局前先截圖。

### 聊天室與看到彼此

加入遊戲後，左下角會出現「💬 聊天室」，所有線上的人都看得到彼此的訊息。

- **打字**：按 Enter 開始打字，再按 Enter 送出，Esc 離開。打字時角色不會跟著走動。
- **對話泡泡**：說話的人頭上會冒出白色泡泡 5 秒，在島上就看得出是誰在說話。
- **加入／離開通知**：有人加入、離開或六題全對時，聊天室會出現灰色通知，畫面上方也會跳出提示。
- **新來的人**：加入時會看到最近 50 則訊息；重開伺服器就清空，不會存檔。
- **出生點分開**：伺服器把每個人安排在交通區不同的位置，新來的人不會和別人疊在一起。
- **暱稱不重複**：同名的人會自動變成「小美2」「小美3」。
- **防洗版**：每人每 0.8 秒最多一則，每則最多 80 個字。

若看不到新加入的同學：先看排行榜「線上 N 人」是否增加；人數有增加就用滾輪拉遠找找看，人數沒增加則代表對方連到了別的伺服器或還沒按「加入遊戲」。

## 十、放到 GitHub 的佈署方式

GitHub Pages 只能放網頁、不能執行 server.js，所以推薦**方案 A：網頁放 GitHub，伺服器繼續放 NAS**。這樣兩邊的網址進來的同學會在同一座島上一起玩。

&#91;embedded content: GitHub 版架構 · 網頁在 GitHub，連線在 NAS\]

### 方案 A：GitHub Pages ＋ NAS 伺服器

1. 先完成第八節：**NAS 一定要有 HTTPS**。GitHub Pages 是 https，瀏覽器不允許它連到 http 的伺服器。
2. 打開 public/index.html，把最上方這行改成你的 NAS 網址（結尾不要斜線）：

```javascript
const SERVER_URL = 'https://quiz.你的名字.synology.me';
```

3. 允許 GitHub 的網址連進來：在任務排程表的指令裡，`node server.js` 前面加一行，再用 `pkill -f "node server.js"` 停掉舊的、按「執行」重新啟動：

```bash
export ALLOW_ORIGIN=https://你的帳號.github.io
```

4. 建立 GitHub 儲存庫 `island-town`（Public），只上傳改好的 **index.html** 一個檔案；不要上傳 server.js 和 node\_modules。
5. Settings → Pages → Branch 選 main、資料夾 / (root) → Save，等 1～2 分鐘。步驟和影片第 5 集一樣。
6. 開 `https://你的帳號.github.io/island-town/`，登入畫面顯示「已連上伺服器」就完成了。老師一樣在網址後面加 `?teacher=密碼`。

想用指令上傳的話，在 index.html 所在的資料夾執行（需先安裝 Git）：

```bash
git init
git add index.html
git commit -m "島嶼小鎮多人測驗"
git branch -M main
git remote add origin https://github.com/你的帳號/island-town.git
git push -u origin main
```

之後改版只要 `git add index.html`、`git commit -m "更新"`、`git push`，Pages 會自動重新發布。

### 方案 B：完全不用 NAS（Firebase）

如果不想維護 NAS，可以把「即時連線」交給 Firebase Realtime Database，網頁一樣放 GitHub。這個做法沒有用 zip 裡的 server.js，要請 AI 改寫連線部分。

1. 到 Firebase 主控台建立專案，新增「網頁應用程式」，複製它給的 firebaseConfig。
2. Authentication → 登入方式：開啟「匿名」。
3. Authentication → 設定 → 已授權網域：加入 `你的帳號.github.io`。
4. 建立 Realtime Database，規則設成「登入的人可以讀，每個人只能寫自己的位置」。
5. 給 AI 的指令：

```text
附上 index.html。請把多人連線從 socket.io 改成 Firebase Realtime Database：
匿名登入；每位玩家寫在 players/自己的uid（暱稱、角色、位置、答對題數），
離線時用 onDisconnect 自動刪掉；六題全對時用伺服器時間寫入 finishers。
並給我對應的資料庫安全規則。firebaseConfig 我會自己貼上。
```

firebaseConfig 本來就是公開的，安全靠第 4 步的規則把關。這個方案沒有在這份講義裡實測過，建議先用方案 A。

## 十一、常見問題

| 狀況 | 原因與解法 |
| --- | --- |
| 登入畫面寫「連不上伺服器」 | server.js 沒在跑：開 `/health` 看看；用任務排程表按「執行」，或看 server.log |
| 網頁打得開，但看不到其他同學 | 反向代理沒加 WebSocket 自訂標頭（第八節第 4 步） |
| `node: command not found` | 用完整路徑執行 node（第六節），任務排程表裡也要寫完整路徑 |
| `EADDRINUSE: address already in use :::3000` | 已經有一個伺服器在跑：先 `pkill -f "node server.js"`，或用 `PORT=3001` 換埠號 |
| `npm install` 出現權限錯誤 | 登入的帳號對該資料夾沒有寫入權限：在 File Station 或「共用資料夾」設定給予讀寫 |
| 校外連不到 | 分享器沒轉 443，或學校網路擋住外連；先確認校內用 HTTPS 網址可以連 |
| GitHub 版出現 `blocked:mixed-content` | NAS 還是 http：必須先完成第八節的 HTTPS |
| GitHub 版出現 CORS 錯誤 | `ALLOW_ORIGIN` 沒設或拼錯：必須是 `https://帳號.github.io`，結尾不要斜線 |
| 中文變亂碼 | index.html 最上面要有 `<meta charset="utf-8">`（zip 裡的版本已經有） |
| 排行榜突然清空 | 伺服器重新啟動了；這個版本本來就不存成績 |

## 十二、完成檢核清單

- [ ] 自己電腦用 `node server.js` 跑起來，兩個視窗看得到彼此
- [ ] NAS 裝好 Node.js v20、開啟 SSH
- [ ] 專案傳到 NAS（不含 node\_modules），`npm install` 完成
- [ ] `http://NAS的IP:3000/health` 顯示 ok
- [ ] 任務排程表設定開機啟動，`TEACHER_KEY` 改成自己的密碼
- [ ] 反向代理、Let's Encrypt 憑證、WebSocket 標頭都設好
- [ ] 用 `?teacher=密碼` 的網址測試開新一局
- [ ] （GitHub 版）`SERVER_URL` 與 `ALLOW_ORIGIN` 都設好，GitHub 網址可以和 NAS 版的同學一起玩

## 十三、全班共用伺服器（學生只用 GitHub）

一百多位學生各自把 index.html 放在自己的 GitHub Pages，全部連到老師 NAS 上的同一個 server.js；學生完全不必碰 NAS，每個人的作品自動是一個獨立的房間。專案在附檔「島嶼小鎮\_全班共用伺服器.zip」。

| 誰 | 負責什麼 |
| --- | --- |
| 老師 | NAS 上一個共用 server.js：HTTPS 網域、反向代理＋WebSocket、老師管理頁，只設定一次 |
| 學生 | 自己 GitHub 上的 index.html：角色、場景、題目、介面，用 AI 指令修改 |

### 伺服器自動做好的事

- **自動允許所有 `https://帳號.github.io`**，以及 VS Code Live Server（`http://127.0.0.1:5500`）連線；其他網站會被瀏覽器擋下。不需要一個一個設定 ALLOW\_ORIGIN。
- **自動分房間**：`student01.github.io` 的訪客都進 student01 房間，排行榜、聊天、玩家都互不干擾。
- **學生自訂的多人訊息**：伺服器只檢查大小（最多 2 KB）與頻率（每秒 20 則），原封不動轉給同房間的人，學生不改伺服器也能做新功能。
- **限制**：每房最多 40 人、最多 300 個房間，暱稱、聊天都會過濾；學生的程式寫錯只影響他自己的房間。
- **省流量**：位置只在有人移動時送出，格式精簡。

### 實測結果

用程式模擬 120 位學生「一直在移動」：

| 分配 | 伺服器 CPU | 對外流量 |
| --- | --- | --- |
| 6 個房間 × 20 人 | 約 5%（一個核心） | 約 4 Mbps |
| 3 個房間 × 40 人 | 約 3% | 約 8.5 Mbps |

實際上學生不會一直走動，流量會更低。NAS 的 CPU 比測試環境慢，仍有很大餘裕。

### 老師：安裝與設定（只做一次）

1. 把 `island-class` 資料夾傳到 NAS（例如 `/volume1/web/island-class`），用 SSH 執行 `npm install`。做法和第六節一樣。
2. 任務排程表的指令改成：

```bash
cd /volume1/web/island-class
export PORT=3000
export TEACHER_KEY=自己編的老師密碼
export MAX_PER_ROOM=40
/usr/local/bin/node server.js >> /volume1/web/island-class/server.log 2>&1
```

3. 必須完成第八節：**公開的 HTTPS 網址、反向代理、WebSocket 標頭**。GitHub Pages 是 https，連不到 `http://192.168.x.x`。
4. 打開 `student-template/index.html`，把 `SERVER_URL` 改成你的網址，再發給學生當範本。
5. 管理頁：`https://quiz.你的網域/admin?key=老師密碼`。可以看到每個房間有誰、各答對幾題，也可以單間開新一局、請人離開、對全部或單間廣播。

若 NAS 在校外、全班從學校同一個對外 IP 連進來，可用 `export MAX_PER_IP=300` 放寬「同一個 IP 的連線數」（預設 200）。

### 學生：只看這兩行

```javascript
const SERVER_URL = 'https://quiz.你的網域';   // 老師提供，全班一樣，不要改
const ROOM = '';                              // 留空：自動用自己的 GitHub 帳號當房間
```

1. 用 AI 指令修改 index.html，先用 VS Code Live Server 測試，也會連到老師的伺服器。
2. 推上 GitHub、開啟 Pages（影片第 5 集）。
3. 把自己的網址傳給同學，一起進入同一個房間測試。
4. 想和別組一起玩：`ROOM` 填同一個名稱（英文、數字），或網址後加 `?room=名稱`。

### 學生自訂多人功能：MP.send 與 MP.on

範本裡的「👋 揮手」（按 G）就是範例：一個人揮手，同房間的人都看得到他揮手。

```javascript
MP.send('wave', {});                                   // 送出：同房間的其他人會收到
MP.on('wave', (data, from) => { /* from.id、from.name */ });   // 接收
```

給 AI 的指令範例：

```text
附上 index.html。請用範本已經有的 MP.send 和 MP.on（不要改連線設定那兩行），
做一個多人功能：按 F 會在自己腳邊放一朵花，同房間的人也看得到那朵花。
資料只傳花的位置 x、z 和顏色，其他功能都不要改，回傳完整的 index.html。
```

伺服器的規則（排行榜、房間人數、開新一局）由老師決定；自訂訊息只是「轉送」，不會計分，所以學生不能用它作弊改排名。
