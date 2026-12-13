"use strict"; // 使用嚴格模式避免未宣告變數與危險的隱式行為
const express = require("express"); // 載入 Express 網頁伺服器
const http = require("http"); // 載入 Node.js 內建 HTTP 伺服器
const path = require("path"); // 載入跨平台路徑處理工具
const { existsSync } = require("fs"); // 載入檢查靜態頁面目錄的工具
const { timingSafeEqual } = require("crypto"); // 載入固定時間密碼比較工具
const { Server } = require("socket.io"); // 載入 Socket.IO 即時通訊伺服器
const app = express(); // 建立 Express 應用程式
const server = http.createServer(app); // 建立承載網頁與即時連線的 HTTP 伺服器
const PORT = Number(process.env.PORT || 3000); // 讀取環境埠號，預設使用 3000
const TEACHER_KEY = process.env.TEACHER_KEY || ""; // 讀取老師重置密碼且不提供不安全的預設密碼
const ALLOW_ORIGIN = (process.env.ALLOW_ORIGIN || "").split(",").map(function (origin) { return origin.trim(); }).filter(Boolean); // 讀取逗號分隔的跨來源允許清單
const PROJECT_DIR = __dirname; // 設定目前專案目錄
const PUBLIC_DIR = path.join(PROJECT_DIR, "public"); // 設定 public 靜態網頁目錄
const MAX_PLAYERS = 500; // 限制單一伺服器同時保存的玩家數量
const MAX_COORDINATE = 60; // 限制玩家座標在遊戲地圖合理範圍內
const MOVE_INTERVAL_MS = 40; // 限制每個玩家最多每 40 毫秒更新一次位置
const PROGRESS_INTERVAL_MS = 250; // 限制同一玩家進度更新頻率
const SPAWNS = [[0, 1], [2, 2.2], [-2, 2.2], [3, 4.6], [-3, 4.6], [1, 4.8], [-1, 4.8], [4.4, 1.2], [-4.4, 1.2], [5.4, 3.4], [-5.4, 3.4], [0, 3.2]]; // 設定十二個分散的角色出生位置
const players = new Map(); // 以 Socket.IO 連線識別碼保存線上玩家
let finishers = []; // 僅在記憶體記錄本回合六題全對的玩家順序
let spawnIndex = 0; // 記錄下一個出生位置索引
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new RangeError("PORT 必須是 1 到 65535 的整數。"); // 拒絕無效的伺服器埠號
function parseAllowedOrigins(origins) { // 驗證跨來源允許清單格式
  return origins.map(function (origin) { // 逐一檢查設定中的來源網址
    let parsed; // 暫存解析後的網址
    try { parsed = new URL(origin); } catch (error) { throw new Error("ALLOW_ORIGIN 包含無效網址：" + origin); } // 解析失敗時回報來源設定錯誤
    if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.origin !== origin) throw new Error("ALLOW_ORIGIN 僅能包含完整的 HTTP 或 HTTPS 網域來源：" + origin); // 拒絕路徑、非 HTTP 協定及不完整來源
    return parsed.origin; // 回傳正規化後的來源網址
  }); // 結束跨來源設定檢查
} // 結束允許來源驗證
const allowedOrigins = parseAllowedOrigins(ALLOW_ORIGIN); // 建立已驗證的跨網域來源清單
app.disable("x-powered-by"); // 隱藏 Express 技術標頭
app.get("/health", function (request, response) { response.status(200).type("text").send("ok"); }); // 提供不含敏感資料的健康檢查端點
app.use(express.static(PUBLIC_DIR, { dotfiles: "deny", index: "index.html", fallthrough: true })); // 優先從 public 資料夾提供靜態網頁
app.get("/", function (request, response, next) { // 提供根目錄佈局的開發用相容入口
  if (existsSync(path.join(PUBLIC_DIR, "index.html"))) return next(); // public 已有首頁時交由靜態檔案中介軟體處理
  return response.sendFile(path.join(PROJECT_DIR, "index.html")); // 目前工作區沒有 public 時提供根目錄的既有首頁
}); // 結束首頁相容路由
const legacyStaticFiles = new Set(["/index.html", "/style.css", "/sketch.js", "/quiz.js", "/quiz-data.js", "/auth.js", "/libraries/p5.min.js", "/libraries/p5.sound.min.js"]); // 僅允許目前專案需要的根目錄前端檔案
const serveLegacyFile = express.static(PROJECT_DIR, { dotfiles: "deny", fallthrough: true, index: false }); // 建立限制用途的根目錄靜態檔案服務
app.use(function (request, response, next) { // 限制根目錄相容服務只能讀取前端白名單檔案
  if (!legacyStaticFiles.has(request.path)) return next(); // 拒絕讀取白名單以外的專案檔案
  return serveLegacyFile(request, response, next); // 提供已核准的 HTML、CSS、JavaScript 與函式庫
}); // 結束根目錄靜態檔案白名單
app.use(function (request, response) { response.status(404).type("text").send("找不到要求的網頁或資源。"); }); // 以一般錯誤回應處理不存在的網址
const io = new Server(server, { // 建立 Socket.IO 伺服器並限制連線設定
  cors: { origin: allowedOrigins.length ? allowedOrigins : false, methods: ["GET", "POST"] }, // 只允許明確列出的跨來源連線
  allowRequest: function (request, callback) { // 對輪詢與 WebSocket 握手一併檢查來源
    const origin = request.headers.origin; // 讀取瀏覽器傳入的來源網址
    const host = request.headers.host; // 取得目前伺服器網域
    const sameHost = Boolean(host && (origin === "http://" + host || origin === "https://" + host)); // 允許目前伺服器本身的同源頁面
    callback(null, !origin || allowedOrigins.indexOf(origin) !== -1 || sameHost); // 接受無瀏覽器來源、同源頁面或明確允許的來源
  }, // 結束握手來源檢查
  maxHttpBufferSize: 16 * 1024, // 限制單次 Socket.IO 訊息大小
  pingInterval: 25000, // 設定連線存活檢查間隔
  pingTimeout: 20000 // 設定連線逾時時間
}); // 結束 Socket.IO 伺服器設定
function cleanName(value) { // 驗證並清理玩家暱稱
  if (typeof value !== "string") return ""; // 拒絕非字串暱稱
  return Array.from(value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim()).slice(0, 12).join(""); // 移除控制字元與標記並限制十二個 Unicode 字元
} // 結束暱稱清理
function readNumber(value, minimum, maximum) { // 驗證有限數值並限制範圍
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) return null; // 拒絕非數值、無限值及超界值
  return value; // 回傳合法數值
} // 結束數值驗證
function uniqueName(requestedName, currentId) { // 確保線上玩家暱稱不重複
  const base = cleanName(requestedName) || "玩家"; // 取得合法暱稱或使用通用玩家名稱
  const taken = new Set(Array.from(players.values()).filter(function (player) { return player.id !== currentId; }).map(function (player) { return player.name; })); // 建立其他玩家已使用的名稱集合
  if (!taken.has(base)) return base; // 暱稱尚未使用時直接採用
  for (let suffix = 2; suffix <= 999999; suffix += 1) { // 依序尋找可用的數字尾碼
    const tail = String(suffix); // 將尾碼轉為文字
    const candidate = Array.from(base).slice(0, 12 - tail.length).join("") + tail; // 保留十二字上限並加入尾碼
    if (!taken.has(candidate)) return candidate; // 回傳第一個可用的暱稱
  } // 結束名稱尾碼搜尋
  return "玩家" + String(Date.now()).slice(-8); // 極端名稱衝突時產生有限長度的替代名稱
} // 結束暱稱唯一化
function sendNotice(socket, message) { // 將輸入錯誤或操作結果明確通知單一玩家
  socket.emit("notice", message); // 以既有 notice 事件回傳繁體中文訊息
} // 結束玩家通知
function acknowledge(callback, result) { // 安全呼叫選用的 Socket.IO 回覆函式
  if (typeof callback === "function") callback(result); // 僅在用戶端提供回覆函式時回傳結果
} // 結束 Socket.IO 回覆處理
function matchesTeacherKey(value) { // 以固定時間比較老師重置密碼
  if (typeof value !== "string") return false; // 拒絕非字串密碼
  const provided = Buffer.from(value, "utf8"); // 將收到的密碼轉為 UTF-8 位元組
  const expected = Buffer.from(TEACHER_KEY, "utf8"); // 將伺服器密碼轉為 UTF-8 位元組
  return provided.length === expected.length && timingSafeEqual(provided, expected); // 先確認位元組長度再安全比較
} // 結束老師密碼比對
function rankList() { // 建立依完成順序與目前進度排列的排行榜
  const completed = finishers.map(function (finisher, index) { return Object.assign({}, finisher, { rank: index + 1, done: true }); }); // 依伺服器記錄的完成先後產生已完成名次
  const active = Array.from(players.values()).filter(function (player) { return !player.done; }).map(function (player) { return { id: player.id, name: player.name, look: player.look, n: player.n, firstTry: player.firstTry, done: false }; }).sort(function (left, right) { return right.n - left.n || right.firstTry - left.firstTry || left.joinedAt - right.joinedAt; }); // 依答對數、首次答對數及加入時間排列尚未完成玩家
  const rankedActive = active.map(function (player, index) { return Object.assign({}, player, { rank: completed.length + index + 1 }); }); // 為進行中的玩家接續安排名次
  return completed.concat(rankedActive); // 合併完成者與進行中玩家排行榜
} // 結束排行榜產生
function broadcastRank() { // 將最新排行榜廣播給全部連線
  io.emit("rank", rankList()); // 廣播伺服器端計算的排行榜
} // 結束排行榜廣播
function broadcastPlayers() { // 定時廣播所有線上玩家位置與進度
  if (players.size === 0) return; // 沒有玩家時略過空廣播
  const snapshot = Array.from(players.values()).map(function (player) { return { id: player.id, name: player.name, look: player.look, x: player.x, z: player.z, r: player.r, n: player.n, done: player.done }; }); // 僅輸出必要且已驗證的公開玩家資料
  io.emit("players", snapshot); // 依講義規格廣播 players 事件
} // 結束玩家位置廣播
function makeSpawn() { // 依序取得出生位置
  const spawn = SPAWNS[spawnIndex % SPAWNS.length]; // 從十二個出生位置循環取用
  spawnIndex += 1; // 前進至下一個出生位置
  return spawn; // 回傳座標陣列
} // 結束出生位置配置
function registerSocketEvents(socket) { // 註冊單一玩家的連線事件
  socket.on("join", function (payload, callback) { // 接收加入遊戲事件
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) { sendNotice(socket, "加入資料格式不正確。"); acknowledge(callback, { ok: false, error: "invalid_join" }); return; } // 拒絕格式錯誤的加入資料
    const existing = players.get(socket.id); // 查找此連線是否已加入
    if (!existing && players.size >= MAX_PLAYERS) { sendNotice(socket, "目前遊戲人數已滿，請稍後再試。"); acknowledge(callback, { ok: false, error: "server_full" }); return; } // 避免玩家數量超出伺服器限制
    const name = uniqueName(payload.name, socket.id); // 清理暱稱並確保唯一
    const look = readNumber(payload.look, 0, 5); // 驗證角色編號為零至五
    if (look === null || !Number.isInteger(look)) { sendNotice(socket, "角色編號必須是 0 到 5 的整數。"); acknowledge(callback, { ok: false, error: "invalid_look" }); return; } // 拒絕無效角色編號
    const spawn = existing ? [existing.x, existing.z] : makeSpawn(); // 重複加入時保留座標，首次加入時配置出生點
    const now = Date.now(); // 以伺服器時間記錄加入時刻
    const player = { id: socket.id, name: name, look: look, x: spawn[0], z: spawn[1], r: existing ? existing.r : 0, n: existing ? existing.n : 0, firstTry: existing ? existing.firstTry : 0, done: existing ? existing.done : false, startedAt: existing ? existing.startedAt : now, joinedAt: existing ? existing.joinedAt : now, lastMoveAt: 0, lastProgressAt: 0 }; // 建立或更新此連線的玩家狀態
    players.set(socket.id, player); // 保存玩家狀態於記憶體
    socket.emit("welcome", { id: player.id, name: player.name, x: player.x, z: player.z }); // 回傳玩家識別碼、暱稱與伺服器出生位置
    acknowledge(callback, { ok: true, id: player.id, name: player.name, x: player.x, z: player.z }); // 回傳選用的加入確認
    if (!existing) socket.broadcast.emit("notice", player.name + " 加入了小島。"); // 通知其他玩家有新玩家加入
    broadcastRank(); // 玩家加入後即時更新排行榜
  }); // 結束加入事件
  socket.on("move", function (payload) { // 接收玩家位置與面向更新
    const player = players.get(socket.id); // 取得目前連線所屬玩家
    if (!player) { sendNotice(socket, "請先加入遊戲再移動角色。"); return; } // 未加入遊戲時拒絕位置更新
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) { sendNotice(socket, "角色位置資料格式不正確。"); return; } // 拒絕格式錯誤的位置資料
    const now = Date.now(); // 取得伺服器目前時間
    if (now - player.lastMoveAt < MOVE_INTERVAL_MS) return; // 節流過於頻繁的位置更新
    const x = readNumber(payload.x, -MAX_COORDINATE, MAX_COORDINATE); // 驗證水平座標範圍
    const z = readNumber(payload.z, -MAX_COORDINATE, MAX_COORDINATE); // 驗證深度座標範圍
    const rotation = readNumber(payload.r, -Math.PI * 2, Math.PI * 2); // 驗證面向角度範圍
    if (x === null || z === null || rotation === null) { sendNotice(socket, "角色座標或面向超出允許範圍。"); return; } // 拒絕不合法的位置與面向
    player.x = x; // 更新玩家水平座標
    player.z = z; // 更新玩家深度座標
    player.r = rotation; // 更新玩家面向角度
    player.lastMoveAt = now; // 記錄最近一次位置更新時間
  }); // 結束位置更新事件
  socket.on("progress", function (payload) { // 接收答對與首次答對題數
    const player = players.get(socket.id); // 取得目前連線所屬玩家
    if (!player) { sendNotice(socket, "請先加入遊戲再送出答題進度。"); return; } // 未加入遊戲時拒絕答題進度
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) { sendNotice(socket, "答題進度資料格式不正確。"); return; } // 拒絕格式錯誤的進度資料
    const correct = readNumber(payload.n, 0, 6); // 驗證答對題數介於零至六
    const firstTry = readNumber(payload.firstTry, 0, 6); // 驗證首次答對題數介於零至六
    if (correct === null || firstTry === null || !Number.isInteger(correct) || !Number.isInteger(firstTry) || firstTry > correct) { sendNotice(socket, "答題進度必須是合法整數，且首次答對數不可大於總答對數。"); return; } // 拒絕超界、非整數或相互矛盾的進度
    const now = Date.now(); // 以伺服器時間處理進度順序
    if (now - player.lastProgressAt < PROGRESS_INTERVAL_MS) return; // 節流過於頻繁的進度更新
    if (correct < player.n || firstTry < player.firstTry) { sendNotice(socket, "答題進度不可倒退。"); return; } // 防止本回合進度倒退
    if (player.done && correct !== 6) { sendNotice(socket, "已完成本回合，請等待老師重置。"); return; } // 完成後不接受非完成狀態更新
    player.n = correct; // 更新本回合答對題數
    player.firstTry = firstTry; // 更新首次答對題數
    player.lastProgressAt = now; // 記錄最近一次進度更新時間
    if (correct === 6 && !player.done) { // 首次六題全對時由伺服器判定完成
      player.done = true; // 標記玩家已完成本回合
      finishers.push({ id: player.id, name: player.name, look: player.look, n: 6, firstTry: player.firstTry, used: Math.max(0, now - player.startedAt) }); // 使用伺服器時間記錄完成順序與耗時
      socket.broadcast.emit("notice", player.name + " 已答對六題並完成挑戰！"); // 通知其他玩家此玩家完成挑戰
    } // 結束六題完成判斷
    broadcastRank(); // 進度改變後即時更新排行榜
  }); // 結束答題進度事件
  socket.on("reset", function (providedKey, callback) { // 接收老師開新一局的密碼要求
    if (!TEACHER_KEY) { sendNotice(socket, "伺服器尚未設定 TEACHER_KEY，重置功能已停用。"); acknowledge(callback, { ok: false, error: "reset_disabled" }); return; } // 未設定密碼時停用重置
    if (!matchesTeacherKey(providedKey)) { sendNotice(socket, "老師密碼不正確。"); acknowledge(callback, { ok: false, error: "invalid_key" }); return; } // 以固定時間比較檢查老師密碼
    const now = Date.now(); // 取得伺服器重置時間
    finishers = []; // 清除本回合完成順序
    players.forEach(function (player) { player.n = 0; player.firstTry = 0; player.done = false; player.startedAt = now; player.lastProgressAt = 0; }); // 將所有在線玩家的答題狀態重置
    io.emit("newRound"); // 通知所有玩家開始新回合
    io.emit("notice", "老師已開啟新的一局，答題進度已重置。"); // 通知全部玩家本回合已重置
    broadcastRank(); // 廣播清空後的新排行榜
    acknowledge(callback, { ok: true }); // 回覆重置成功
  }); // 結束老師重置事件
  socket.on("disconnect", function () { // 清理玩家離線狀態
    const player = players.get(socket.id); // 取得即將離線玩家資料
    players.delete(socket.id); // 從線上玩家集合移除連線
    if (player) socket.broadcast.emit("notice", player.name + " 離開了小島。"); // 通知其他玩家離線狀態
    broadcastRank(); // 離線後更新進行中排行榜
  }); // 結束離線事件
} // 結束玩家事件註冊
io.on("connection", function (socket) { registerSocketEvents(socket); }); // 為每個新連線註冊遊戲事件
const playersTimer = setInterval(broadcastPlayers, 100); // 每 0.1 秒廣播一次線上玩家位置
server.on("error", function (error) { console.error("多人遊戲伺服器啟動失敗：", error.message); clearInterval(playersTimer); process.exitCode = 1; }); // 明確顯示 HTTP 伺服器錯誤並停止廣播計時器
server.listen(PORT, function () { console.log("多人遊戲伺服器已啟動：http://localhost:" + PORT); }); // 啟動遊戲伺服器
function shutdown() { // 優雅關閉伺服器與定時器
  clearInterval(playersTimer); // 停止玩家位置廣播定時器
  io.close(function () { process.exit(0); }); // 透過 Socket.IO 關閉即時連線與 HTTP 伺服器
} // 結束伺服器關閉程序
process.once("SIGINT", shutdown); // 支援 Ctrl+C 優雅停止伺服器
process.once("SIGTERM", shutdown); // 支援系統服務管理器停止伺服器
