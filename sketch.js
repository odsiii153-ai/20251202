let scene; // 儲存 Three.js 場景
let camera; // 儲存透視攝影機
let renderer; // 儲存 Three.js 繪圖器
let p5Api; // 儲存 p5.js 實例模式的主迴圈介面
let snowflakes = []; // 儲存飄雪粒子
let snowEnabled = true; // 記錄飄雪是否開啟
let lightsEnabled = true; // 記錄裝飾燈是否開啟
let cameraAngle = 0.72; // 記錄攝影機目標環繞角度
let cameraPolarAngle = 0.72; // 記錄攝影機目標垂直旋轉角度
let cameraDistance = 26; // 記錄攝影機目標縮放距離
let cameraCurrentAngle = 0.72; // 記錄阻尼後的攝影機環繞角度
let cameraCurrentPolarAngle = 0.72; // 記錄阻尼後的攝影機垂直角度
let cameraCurrentDistance = 26; // 記錄阻尼後的攝影機距離
let cameraTarget; // 儲存攝影機平滑追蹤的焦點
let cameraTargetGoal; // 儲存平滑相機移動的目標焦點
let cameraMode = "overview"; // 記錄目前的全島、單島、自由或角色觀察模式
let interactionMode = "explore"; // 將場景探索與角色遊玩操作分開管理
let selectedIslandIndex = 2; // 記錄單島觀察選取的島嶼索引
let selectedCameraCharacter = null; // 儲存目前選取供觀察的角色資料
let trackedCameraCharacter = null; // 儲存目前由相機追蹤的角色資料
let selectedWorldObject = null; // 儲存目前選取的島嶼、角色、建築或任務
let hoveredWorldObject = null; // 儲存滑鼠目前指向的可選取物件
let pendingNpcInteraction = null; // 儲存玩家抵達後要開啟的 NPC 互動
let selectionHelper = null; // 以獨立線框標示目前選取物件
let hoverHelper = null; // 以獨立線框提示目前懸停物件
let worldPickOccluders = []; // 儲存樹木等會遮擋後方物件的場景網格
let cameraPickRaycaster; // 儲存選取可觀察角色的射線
let pointerGesture = null; // 儲存目前統一滑鼠或觸控手勢狀態
let activePointers = new Map(); // 儲存目前按下的滑鼠或觸控指標
let pointerDragged = false; // 記錄目前滑鼠是否已拖動攝影機
let cameraUiBound = false; // 避免重複註冊相機控制面板事件
let decorations = []; // 儲存可切換的裝飾燈
let walkers = []; // 儲存需要持續行走動畫的角色
let waterfallSystems = []; // 儲存可重複更新的瀑布水帶、漣漪與霧氣物件
let bridgeCorridors = []; // 儲存窄橋通行範圍供路人採單一優先通行
let npcBridgeReservations = new Map(); // 以穩定路人 ID 記錄目前佔用的橋面
let nextNpcPathPlanAt = 0; // 分散多位路人的 A* 尋路執行時間
let interactiveNpcs = []; // 儲存老師、島主與森林動物互動角色
const worldRegistry = { islands: [], residents: [], teachers: [], owners: [], players: [], buildings: [], marketStalls: [], animals: [], characters: [] }; // 依實際建立物件登記場景資訊
let playerCharacter; // 儲存由玩家操控的主角
let playerPath = []; // 儲存滑鼠點擊後的導航路徑
let playerPathWaitFrames = 0; // 記錄動態 NPC 暫時擋路時的等待影格
let playerSpawnInitialized = false; // 記錄玩家是否已移至不與 NPC 重疊的安全位置
let lastPlayerMoveBlockedByDynamic = false; // 記錄玩家本次是否被動態角色阻擋
let lastPlayerBlockReason = ""; // 保存玩家最近一次位移受阻原因供除錯面板查看
let lastPlayerBlocker = ""; // 保存最近造成碰撞的 NPC 或靜態物件名稱
let lastPlayerInput = "無"; // 保存最近影格讀取到的鍵盤輸入
let lastPlayerLockReason = "尚未登島"; // 保存目前阻止角色輸入的明確原因
let collisionDebugEnabled = false; // 記錄碰撞範圍除錯顯示是否開啟
let playerWalkPhase = 0; // 儲存主角步行動畫的相位
let playerGroundHeight = 0.245; // 記錄主角腳下平台或橋面的高度
let walkSurfaces = []; // 儲存平台頂面與橋面可行走區域
let solidObstacles = []; // 儲存樹木、建築與攤位的碰撞圓
let navigationGrid = new Map(); // 儲存平台與橋面的可行走網格
let navigationIslandNodes = [[], [], [], []]; // 分別保存四島可用的靜態尋路節點
let navigationRaycaster; // 儲存網格建置時的垂直表面射線
let pointerRaycaster; // 儲存滑鼠點擊地面的射線
let activeStampIndex = -1; // 記錄目前選取的集章地點
let bridgeQuizTriggered = false; // 避免玩家停在雲橋測驗圈時重複彈出題目
let islandBuildGroup = null; // 儲存目前正在建造的小島群組
let characterEditorDescriptor = null; // 儲存目前正在編輯的角色資料
let characterEditorSnapshot = null; // 暫存編輯開始時的角色設定以便取消
let characterEditorFocusReturn = null; // 保存開啟編輯器前的鍵盤焦點
let profileOverrides = Object.create(null); // 儲存從本機載入的角色外觀覆寫資料
let profileStorageWarning = ""; // 保存角色設定讀寫失敗訊息供介面明確提示
const characterProfiles = Object.create(null); // 以唯一角色 ID 集中管理所有角色設定檔
const characterProfileDefaults = Object.create(null); // 保存每位角色可還原的原始設定
const characterGeometryCache = new Map(); // 共用重複使用的 Q 版角色幾何模型
const characterMaterialCache = new Map(); // 共用不同角色使用的霧面材質
const PROFILE_STORAGE_KEY = "lavender-cloud-character-profiles-v1"; // 設定角色個人化資料的本機儲存鍵值
const ISLAND_IDS = ["forest", "snow_town", "christmas_market", "starlight_town"]; // 對應四座島嶼的固定資料識別碼
const ISLAND_ROLE_LABELS = ["瀑布森林", "雪花城鎮", "聖誕市集", "星夜城鎮"]; // 顯示角色所屬島嶼名稱
const CHARACTER_ROLE_LABELS = { player: "玩家", resident: "居民", teacher: "教師", islandOwner: "島主", pet: "寵物（預留）", wildlife: "野生動物" }; // 將角色類型轉換成繁體中文名稱
const CHARACTER_HAIR_STYLES = ["short", "medium", "long", "curly", "ponytail", "bun"]; // 定義六種可辨識髮型資料鍵值
const ISLAND_CHARACTER_THEMES = [ // 定義四座島嶼各自的居民色票與服飾主題
  { hair: ["#594538", "#76513E", "#342F3B", "#A8754D"], skin: ["#F5D0B5", "#E6B998", "#D59D79", "#F2C6A7"], eyes: ["#333333", "#4A382F", "#36566A"], tops: ["#8DAA91", "#738B58", "#D1B778", "#F1E7D7"], bottoms: ["#B79A78", "#665544", "#65745E", "#E5D7C2"], shoes: ["#665544", "#4B4650", "#8B654A"], accessories: ["#A88763", "#6E7D59", "#D8B66A"] }, // 設定森林島的橄欖綠、米白及探險色彩
  { hair: ["#594538", "#76513E", "#342F3B", "#A8754D"], skin: ["#F5D0B5", "#E6B998", "#D59D79", "#F2C6A7"], eyes: ["#333333", "#4A382F", "#36566A"], tops: ["#A9D6E8", "#DCEAF3", "#D7AFC3", "#8596AB"], bottoms: ["#E5EAF0", "#8796A8", "#D7C8D2", "#71869A"], shoes: ["#5E6574", "#826B72", "#495669"], accessories: ["#B4D7E4", "#CFA8BB", "#E9E5E0"] }, // 設定雪花城鎮的淺藍、白、灰及粉色系
  { hair: ["#594538", "#76513E", "#342F3B", "#A8754D"], skin: ["#F5D0B5", "#E6B998", "#D59D79", "#F2C6A7"], eyes: ["#333333", "#4A382F", "#36566A"], tops: ["#B84E5B", "#315B4B", "#F0E3C9", "#D6A94B"], bottoms: ["#315B4B", "#624B56", "#E8DCCB", "#5A647A"], shoes: ["#544450", "#5C463D", "#394A43"], accessories: ["#D8AE71", "#9E4654", "#527B68"] }, // 設定聖誕市集的紅、墨綠、奶油及金色系
  { hair: ["#594538", "#76513E", "#342F3B", "#A8754D"], skin: ["#F5D0B5", "#E6B998", "#D59D79", "#F2C6A7"], eyes: ["#333333", "#4A382F", "#36566A"], tops: ["#536A91", "#8C78B5", "#708DA3", "#E6D58A"], bottoms: ["#46536F", "#81779B", "#596B7E", "#D9D3C8"], shoes: ["#4B4C65", "#57495F", "#495669"], accessories: ["#E6D58A", "#927CB8", "#6D91A5"] } // 設定星夜城鎮的深藍、薰衣草紫、灰藍及淡黃系
]; // 結束四島角色主題色票
const navigationStep = 0.3; // 設定尋路網格間距
const navigationBounds = { minX: -9.5, maxX: 9.5, minZ: -6.8, maxZ: 10.2 }; // 設定涵蓋中央主島、衛星島與橋面的尋路範圍
const playerRadius = 0.24; // 設定角色與障礙物及平台邊緣的安全間距
const MAX_WALK_STEP_HEIGHT = 0.16; // 限制單次移動可跨越的最大地面高度差
const MAX_CHARACTER_STEP_DISTANCE = playerRadius / 4; // 限制碰撞檢查的單步距離避免高速穿透
const NPC_OTHER_ISLAND_CHANCE = 0.4; // 設定一般居民選擇其他島嶼目的地的機率
const NPC_PATH_PLAN_SPACING_MS = 90; // 以毫秒間隔分散路人執行 A* 的時間
const NPC_BLOCKED_REPLAN_MS = 1800; // 動態角色持續阻擋超過此時間才重新選點
const CAMERA_BASE_DISTANCE = 26; // 設定一倍觀察倍率所對應的透視相機距離
const CAMERA_MIN_DISTANCE = CAMERA_BASE_DISTANCE / 8; // 將最大放大倍率限制為八倍
const CAMERA_MAX_DISTANCE = CAMERA_BASE_DISTANCE / 0.5; // 將最小縮小倍率限制為零點五倍
const CAMERA_MIN_POLAR_ANGLE = 0.698; // 限制最高俯視角為約 50 度
const CAMERA_MAX_POLAR_ANGLE = 1.309; // 限制最低俯視角為約 15 度
const CAMERA_DEFAULT_ANGLE = 0.72; // 設定等角風格的預設水平觀察角度
const ISLAND_NAMES = ["瀑布森林", "雪花城鎮", "聖誕市集", "星夜城鎮"]; // 依場景資料索引保存四座島嶼名稱
const islandCenters = [[-6.1, -3.6], [6.1, -3.6], [0, 0], [0, 7.1]]; // 將市集主島置中並將三座主題島環繞其周圍
const islandElevations = [0.55, 1.05, 0, -0.65]; // 設定三座衛星島與中央主島的不同高度
const islandColors = [0x7f9d70, 0x8cad78, 0x77966a, 0x93aa79]; // 設定各小島的草地色彩
const stampPoints = [ // 定義五個可以前往並收集的集章地點
  { number: "01", name: "瀑布森林", description: "沿著雙山之間的觀景步道欣賞寬闊水幕、山谷水潭與森林花叢。", x: -7.05, y: 0.795, z: -3.6, radius: 0.66, completed: false, quizIslandIndex: 0 }, // 更新森林島集章介紹並保留原有自然科學測驗索引
  { number: "02", name: "雪花城鎮", description: "漫步雪花城鎮，欣賞糖果屋頂、聖誕彩燈與溫暖窗光。", x: 6.1, y: 1.295, z: -3.6, radius: 0.66, completed: false, quizIslandIndex: 1 }, // 設定雪花城鎮集章位置與英文測驗島
  { number: "03", name: "星夜城鎮", description: "穿過星夜街區，看看雪白屋頂和街角的聖誕樹。", x: 0, y: -0.405, z: 7.1, radius: 0.66, completed: false, quizIslandIndex: 3 }, // 設定星夜城鎮集章位置與數學測驗島
  { number: "04", name: "聖誕市集", description: "逛逛紅白棚頂的聖誕市集，替親友挑選一份暖心禮物。", x: 0.72, y: 0.245, z: 0, radius: 0.66, completed: false, quizIslandIndex: 2 }, // 設定聖誕市集集章位置與節慶測驗島
  { number: "05", name: "雲橋步道", description: "走過雲端紅欄橋，從高處眺望四座浮島與冬夜星空。", x: 0, y: 0, z: 3.55, radius: 0.42, completed: false, quizIslandIndex: 4 } // 設定橋樑集章位置與第五個數學地點
]; // 結束五個集章地點資料
function setupInstance() { // 初始化 p5 實例介面與 Three.js 場景
  window.islandUiModalOpen = false; // 初始化設定與教學視窗的背景輸入鎖
  window.islandEditorOpen = false; // 初始化角色編輯器的背景輸入鎖
  loadCharacterProfileOverrides(); // 先載入玩家已儲存的角色外觀再建立場景物件
  const overlay = p5Api.createCanvas(p5Api.windowWidth, p5Api.windowHeight); // 建立覆蓋全螢幕的介面畫布
  document.body.appendChild(overlay.elt); // 將 p5 畫布移出登島視窗以免登入後隨父層隱藏
  overlay.elt.tabIndex = 0; // 讓關閉視窗後可將鍵盤焦點明確交回遊戲畫面
  overlay.elt.setAttribute("aria-label", "薰衣草雲端小島遊戲畫面"); // 提供遊戲畫布可辨識的輔助科技名稱
  overlay.elt.style.pointerEvents = "none"; // 登入前讓介面滑鼠事件穿透至通行證視窗
  overlay.elt.style.touchAction = "none"; // 避免相機觸控手勢觸發瀏覽器縮放或頁面移動
  bindCameraPointerControls(overlay.elt); // 以單一 Pointer Events 路徑處理滑鼠與多點觸控
  p5Api.pixelDensity(1); // 固定像素密度以維持清晰度與效能
  createScene(); // 建立 3D 場景、攝影機與物件
  for (let i = 0; i < 110; i += 1) { // 建立飄雪粒子
    snowflakes.push({ x: p5Api.random(-9, 9), y: p5Api.random(1, 10), z: p5Api.random(-7, 7), speed: p5Api.random(0.012, 0.038), size: p5Api.random(0.025, 0.07) }); // 設定雪花位置、速度與大小
  } // 結束雪花建立迴圈
  createSnowfall(); // 在雪花資料建立後加入 3D 雪花網格
  const playerProfile = getOrCreateCharacterProfile("player_lavender_explorer", "玩家角色", "player", 2, 0); // 建立玩家專屬且可持久化的角色設定檔
  playerCharacter = makeChibi({ profile: playerProfile, x: islandCenters[2][0], y: 0.245, z: islandCenters[2][1] }); // 依玩家設定檔建立中央市集主島角色
  playerCharacter.userData.controlled = true; // 標記主角不受自動散步路徑控制
  selectedCameraCharacter = registerWorldCharacter(playerCharacter, "players", playerProfile.name, 2, 0.78, playerProfile); // 將玩家角色登記並預設為可追蹤對象
  navigationRaycaster = new THREE.Raycaster(); // 建立垂直射線用於網格可行走性檢查
  pointerRaycaster = new THREE.Raycaster(); // 建立滑鼠射線用於點選地面
  cameraPickRaycaster = new THREE.Raycaster(); // 建立角色觀察選取專用射線
  bindInteractionUi(); // 初始化操作模式、島名標籤及情境資訊卡
  initializeWorldInfoUi(); // 建立摘要與詳細統計介面
  scene.updateMatrixWorld(true); // 更新浮島群組矩陣以供高度射線與尋路網格計算
  buildNavigationGrid(); // 預先計算平台、橋面與障礙物的可行走網格
  initializeResidentWanderers(); // 依連通網格錯開路人出生位置與首次尋路時間
  bindCameraPanel(); // 初始化觀察模式、角色選取與世界資訊面板
  bindCharacterEditor(); // 初始化個人化設定面板與即時模型預覽
  bindImmersiveInterface(); // 初始化快捷工具、設定、引導與集章護照
  enterWorldOverview(); // 以場景實際範圍設定初始全島總覽
  p5Api.describe("以方向鍵移動角色，點擊地面尋路；按 C 切換碰撞範圍顯示；左鍵拖曳旋轉、右鍵拖曳平移、滾輪縮放，雙指可縮放與平移。"); // 提供角色移動、碰撞除錯與相機操作說明
} // 結束初始化程序
function isVisibleFocusTarget(element) { // 排除隱藏面板內殘留的鍵盤焦點
  return Boolean(element && element.isConnected && element.getClientRects().length > 0 && !(element.closest && element.closest("[hidden]"))); // 只有實際可見且仍在文件中的元素才算有效焦點
} // 結束可見焦點判斷
function focusGameCanvas() { // 將視窗關閉後的鍵盤焦點交回玩家畫面
  const canvas = document.querySelector(".p5Canvas"); // 取得唯一的 p5 遊戲畫布
  if (!canvas) return false; // 場景尚未建立時不假裝焦點已恢復
  canvas.focus(); // 讓後續方向鍵事件明確落在遊戲畫面
  return document.activeElement === canvas; // 回報瀏覽器是否接受遊戲畫布焦點
} // 結束遊戲畫布焦點恢復
window.restoreIslandGameFocus = function (target) { // 共用視窗關閉後的焦點恢復流程
  if (isVisibleFocusTarget(target)) { target.focus(); if (document.activeElement === target) return true; } // 優先回到仍可見的原操作按鈕
  if (document.body.classList.contains("island-entered")) return focusGameCanvas(); // 原按鈕已隱藏時回到遊戲畫布
  return false; // 尚未登島且沒有可見焦點時不製造成功狀態
}; // 結束共用焦點恢復入口
function getPlayerInputLockReason() { // 將仍生效的場景輸入鎖轉成除錯說明
  if (!window.islandPlayerLogin) return "尚未登島"; // 尚未登入時不接受角色控制
  if (window.islandInteractionOpen) return "NPC 或測驗視窗開啟"; // 保留 NPC 對話與測驗的背景輸入鎖
  if (window.islandUiModalOpen) return "設定或操作說明視窗開啟"; // 保留一般模態視窗的背景輸入鎖
  if (window.islandEditorOpen) return "角色編輯器開啟"; // 保留角色編輯期間的輸入鎖
  if (interactionMode !== "play") return "目前是探索模式"; // 探索模式僅觀察世界，不控制角色
  const activeElement = document.activeElement; // 檢查目前焦點是否在可見輸入控制上
  if (isVisibleFocusTarget(activeElement) && activeElement.closest && activeElement.closest(".camera-panel select, .character-editor-panel input, .character-editor-panel select, .character-editor-panel button")) return "鍵盤焦點位於可操作欄位"; // 保留表單與選單的原生方向鍵操作
  return "無"; // 目前沒有任何有效的角色輸入鎖
} // 結束輸入鎖原因查詢
function getPlayerKeyboardInputLabel() { // 將目前按住的移動按鍵轉成除錯文字
  if (!p5Api) return "無"; // p5 尚未初始化時沒有可讀取的鍵盤狀態
  const keys = []; // 收集目前按住的方向鍵及 WASD
  if (p5Api.keyIsDown(p5Api.UP_ARROW)) keys.push("↑"); // 記錄向上方向鍵
  if (p5Api.keyIsDown(p5Api.DOWN_ARROW)) keys.push("↓"); // 記錄向下方向鍵
  if (p5Api.keyIsDown(p5Api.LEFT_ARROW)) keys.push("←"); // 記錄向左方向鍵
  if (p5Api.keyIsDown(p5Api.RIGHT_ARROW)) keys.push("→"); // 記錄向右方向鍵
  if (p5Api.keyIsDown(87)) keys.push("W"); // 記錄 W 鍵
  if (p5Api.keyIsDown(65)) keys.push("A"); // 記錄 A 鍵
  if (p5Api.keyIsDown(83)) keys.push("S"); // 記錄 S 鍵
  if (p5Api.keyIsDown(68)) keys.push("D"); // 記錄 D 鍵
  return keys.length ? keys.join(" + ") : "無"; // 回傳所有同時按住的移動鍵
} // 結束鍵盤輸入顯示
function updateMovementDebugPanel() { // 同步更新可切換的角色控制診斷資訊
  const panel = document.getElementById("movementDebugPanel"); // 取得除錯資訊顯示區
  if (!panel) return; // 舊版頁面未提供面板時保留遊戲操作
  panel.hidden = !collisionDebugEnabled; // 沿用 C 鍵同時切換碰撞範圍及輸入診斷
  if (!collisionDebugEnabled) return; // 關閉除錯時避免不必要的 DOM 更新
  lastPlayerLockReason = getPlayerInputLockReason(); // 即時取得目前真正生效的輸入鎖
  lastPlayerInput = getPlayerKeyboardInputLabel(); // 即時取得當前鍵盤狀態
  panel.textContent = ["模式：" + (interactionMode === "play" ? "角色遊玩" : "探索"), "輸入鎖：" + lastPlayerLockReason, "鍵盤：" + lastPlayerInput, "碰撞阻擋：" + (lastPlayerBlocker || "無"), "阻擋原因：" + (lastPlayerBlockReason || "無")].join("\n"); // 顯示模式、鎖定、按鍵及最近碰撞對象
} // 結束除錯面板更新
function createScene() { // 建立 Three.js 場景與燈光
  scene = new THREE.Scene(); // 建立場景容器
  scene.background = new THREE.Color(0x11182c); // 設定深藍紫色夜空
  scene.fog = new THREE.Fog(0x11182c, 28, 62); // 加入柔和霧氣以營造遠近景深
  camera = new THREE.PerspectiveCamera(38, p5Api.windowWidth / p5Api.windowHeight, 0.1, 100); // 建立右上方斜俯視的透視攝影機
  cameraTarget = new THREE.Vector3(0, 0.35, 1.5); // 將初始攝影機焦點放在立體群島的幾何中心
  cameraTargetGoal = cameraTarget.clone(); // 建立與目前焦點分離的平滑移動目標
  cameraCurrentAngle = cameraAngle; // 初始化平滑攝影機方位
  cameraCurrentPolarAngle = cameraPolarAngle; // 初始化平滑攝影機俯仰角
  cameraCurrentDistance = cameraDistance; // 初始化平滑攝影機距離
  updateCamera(); // 將攝影機移至右上方斜俯視位置
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立平滑的 WebGL 繪圖器
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 限制高解析螢幕的繪圖倍率
  renderer.setSize(p5Api.windowWidth, p5Api.windowHeight); // 將繪圖器大小設為視窗大小
  renderer.shadowMap.enabled = true; // 啟用即時陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 使用柔和的陰影過濾
  renderer.outputEncoding = THREE.sRGBEncoding; // 以 sRGB 色彩空間輸出畫面
  renderer.domElement.className = "three-canvas"; // 指定 3D 畫布的圖層樣式
  document.body.appendChild(renderer.domElement); // 將 3D 畫布加入網頁
  const ambient = new THREE.HemisphereLight(0xe4ddff, 0x625276, 0.85); // 建立柔和的天空環境光
  scene.add(ambient); // 將環境光加入場景
  const moonlight = new THREE.DirectionalLight(0xffe6d3, 1.15); // 建立暖色月光與主陰影
  moonlight.position.set(-5, 12, 8); // 設定月光由左前上方照射
  moonlight.castShadow = true; // 讓月光投射陰影
  moonlight.shadow.mapSize.set(2048, 2048); // 提高陰影貼圖解析度
  moonlight.shadow.camera.left = -12; // 設定陰影攝影機左界
  moonlight.shadow.camera.right = 12; // 設定陰影攝影機右界
  moonlight.shadow.camera.top = 12; // 設定陰影攝影機上界
  moonlight.shadow.camera.bottom = -12; // 設定陰影攝影機下界
  moonlight.shadow.bias = -0.00025; // 減少陰影表面的瑕疵
  scene.add(moonlight); // 將月光加入場景
  createStars(); // 在夜空中放置微小星點
  createClouds(); // 建立承托小島的薰衣草色雲朵
  for (let i = 0; i < islandCenters.length; i += 1) { // 逐一建立四座浮空平台
    createIsland(i); // 建立平台、草地與聖誕裝飾
  } // 結束平台建立迴圈
  createBridges(); // 建立平台之間的紅色欄杆橋
  createStampMarkers(); // 在五個景點地面放置橘色集章圈
} // 結束場景建立程序
function material(color, roughness) { // 建立共用的霧面材質
  const finish = roughness === undefined ? 0.86 : roughness; // 正規化材質粗糙度
  const key = String(color) + ":" + finish; // 以色彩與粗糙度辨識可重用材質
  if (!characterMaterialCache.has(key)) characterMaterialCache.set(key, new THREE.MeshStandardMaterial({ color: color, roughness: finish })); // 第一次使用時建立並快取霧面材質
  return characterMaterialCache.get(key); // 回傳共用材質以降低角色資源重複
} // 結束材質建立程序
function addMesh(geometry, surface, parent, x, y, z, castShadow) { // 建立並放置可投影的網格物件
  const mesh = new THREE.Mesh(geometry, surface); // 使用幾何形狀與材質建立網格
  mesh.position.set(x, y, z); // 設定網格在場景中的位置
  mesh.castShadow = castShadow !== false; // 預設讓網格投射陰影
  mesh.receiveShadow = true; // 讓網格接收其他物件的陰影
  const target = islandBuildGroup && (!parent || parent === scene) ? islandBuildGroup : parent || scene; // 建島時將島上物件放入對應高度群組
  target.add(mesh); // 加入指定群組或主場景
  if (target.userData.worldObjectDescriptor) registerWorldPickMesh(target.userData.worldObjectDescriptor, mesh); // 讓建築群組內的實際模型網格可供射線選取
  return mesh; // 回傳網格供後續調整
} // 結束網格建立程序
function registerWorldPickMesh(descriptor, mesh) { // 將可選取模型網格連結到統一物件資料
  if (!descriptor || !mesh) return mesh; // 忽略未提供的物件或網格
  if (!descriptor.pickMeshes) descriptor.pickMeshes = []; // 為島嶼與建築建立專屬射線網格清單
  if (descriptor.pickMeshes.indexOf(mesh) === -1) descriptor.pickMeshes.push(mesh); // 避免同一網格被重複加入
  mesh.userData.worldObjectDescriptor = descriptor; // 由命中網格直接取得其資訊卡資料
  return mesh; // 回傳網格供建立模型的呼叫端繼續調整
} // 結束場景物件網格登記
function createStars() { // 建立夜空中的星點
  const starMaterial = new THREE.MeshBasicMaterial({ color: 0xffe8c1 }); // 建立柔暖色星點材質
  for (let i = 0; i < 95; i += 1) { // 重複建立星點
    const star = new THREE.Mesh(new THREE.SphereGeometry(p5Api.random(0.018, 0.045), 5, 4), starMaterial); // 建立低多邊形球狀星點
    star.position.set(p5Api.random(-12, 12), p5Api.random(5, 11), p5Api.random(-10, 10)); // 隨機分布星點位置
    scene.add(star); // 將星點加入場景
  } // 結束星點建立迴圈
} // 結束星點建立程序
function createClouds() { // 建立四座小島下方的薰衣草色雲朵
  const cloudMaterial = material(0xc8b6e2); // 設定雲朵的淡紫色材質
  const cloudGeometry = new THREE.SphereGeometry(0.8, 8, 6); // 共用低多邊形雲團幾何以減少重複建立
  for (let i = 0; i < islandCenters.length; i += 1) { // 逐座小島建立雲朵群
    const center = islandCenters[i]; // 讀取目前小島的中心
    for (let layer = 0; layer < 3; layer += 1) { // 建立高低錯落的三層雲海
      const cloud = new THREE.Group(); // 建立單層雲朵群組
      for (let puff = 0; puff < 11; puff += 1) { // 組合多顆圓潤雲朵
        const angle = (puff / 11) * Math.PI * 2; // 計算雲朵排列角度
        const radius = (puff % 2 === 0 ? 1.65 : 1.25) + layer * 0.22; // 隨雲層高度微調排列半徑
        const puffMesh = addMesh(cloudGeometry, cloudMaterial, cloud, Math.cos(angle) * radius, (puff % 3) * 0.12, Math.sin(angle) * radius, false); // 放置共用幾何的低多邊形雲團
        puffMesh.scale.set(1.25 + layer * 0.12, 0.72, 1 + layer * 0.08); // 將球體壓成不同寬度的蓬鬆雲團
      } // 結束雲團組合迴圈
      cloud.position.set(center[0], islandElevations[i] - 0.62 - layer * 0.62, center[1]); // 將多層雲朵置於不同高度的島嶼下方
      cloud.rotation.y = layer * 0.37 + i * 0.21; // 旋轉雲團方向避免多層輪廓重疊
      scene.add(cloud); // 將單層雲海加入場景
    } // 結束單島三層雲海建立
  } // 結束小島雲朵迴圈
} // 結束雲朵建立程序
function createIsland(index) { // 建立一座不規則浮空平台
  const center = islandCenters[index]; // 取得平台中心位置
  islandBuildGroup = new THREE.Group(); // 建立承載此島物件的高度群組
  islandBuildGroup.name = "island-" + index; // 為浮島群組命名以利除錯
  islandBuildGroup.userData.islandIndex = index; // 登記島嶼索引供資訊及建物統計使用
  islandBuildGroup.position.y = islandElevations[index]; // 將整座島嶼抬升至指定高度
  scene.add(islandBuildGroup); // 將浮島高度群組加入主場景
  const islandDescriptor = { id: "island-" + ISLAND_IDS[index], type: "island", name: ISLAND_NAMES[index], islandIndex: index, object: null, pickMeshes: [] }; // 建立具有穩定識別碼與所屬索引的島嶼互動資料
  islandDescriptor.object = islandBuildGroup; // 保留實際浮島群組供資訊卡與觀察功能使用
  worldRegistry.islands.push(islandDescriptor); // 依實際建立群組登記浮島數量
  const platformShape = new THREE.Shape(); // 建立平台頂面的不規則輪廓
  const outline = [[-2.8, -1.37], [-2.1, -2.37], [-0.62, -2.52], [0.6, -2.31], [2.25, -1.9], [2.67, -0.82], [2.47, 0.83], [1.77, 2.03], [0.55, 2.42], [-0.98, 2.24], [-2.39, 1.77], [-2.7, 0.68]]; // 定義擴大的不規則十二邊形輪廓
  platformShape.moveTo(outline[0][0], outline[0][1]); // 移至輪廓起點
  for (let i = 1; i < outline.length; i += 1) { // 逐點描繪平台形狀
    platformShape.lineTo(outline[i][0], outline[i][1]); // 加入下一個輪廓頂點
  } // 結束輪廓描繪迴圈
  platformShape.closePath(); // 封閉不規則平台輪廓
  const platformGeometry = new THREE.ExtrudeGeometry(platformShape, { depth: 0.48, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.12, bevelThickness: 0.1, curveSegments: 1 }); // 擠出低多邊形平台厚度與圓角
  platformGeometry.rotateX(-Math.PI / 2); // 將擠出方向轉為垂直高度
  const platform = addMesh(platformGeometry, material(0x725d83), scene, center[0], -0.24, center[1], true); // 放置平台紫色側面
  platform.castShadow = true; // 讓平台邊緣投射陰影
  const topGeometry = new THREE.ShapeGeometry(platformShape, 1); // 建立平台頂面的草地形狀
  topGeometry.rotateX(-Math.PI / 2); // 將草地平面轉為水平
  const topSurface = addMesh(topGeometry, material(islandColors[index]), scene, center[0], 0.245, center[1], false); // 放置平台草地頂面
  registerWorldPickMesh(islandDescriptor, topSurface); // 讓島嶼有效地面同時成為探索模式的選取範圍
  walkSurfaces.push(topSurface); // 將島嶼頂面登記為可行走區域
  addSideGarland(center, outline); // 沿平台側面添加聖誕花環與彩燈
  if (index === 0) { // 判斷目前是否為瀑布森林島
    createForest(center); // 建立森林、溪流與瀑布景觀
  } else if (index === 1 || index === 3) { // 判斷目前是否為兩座聖誕城市
    createCity(center, index); // 建立充滿節慶裝飾的房屋聚落
  } else { // 將剩餘島嶼作為聖誕市集
    createMarket(center); // 建立節慶攤位、禮物與市集樹
  } // 結束島嶼主題分流
  createIslandWalkers(index, center); // 安排行人沿島上的步道散步
  const benchX = index === 3 ? center[0] - 2.2 : index === 0 ? center[0] - 2.1 : center[0] + (index % 2 === 0 ? -0.45 : 0.5); // 將森林與南側城鎮長椅移至外側並保留步道
  const benchZ = index === 3 ? center[1] + 0.05 : index === 0 ? center[1] + 1.55 : center[1] + (index < 2 ? 0.72 : -0.68); // 保留森林橋口、教師及集章地點的通道
  createBench(benchX, 0.42, benchZ); // 在每座平台放置不阻擋橋口的長椅
  createLamp(center[0] + (index < 2 ? 0.85 : -0.85), 0.42, center[1] + (index % 2 === 0 ? -0.9 : 0.82)); // 在每座平台放置路燈
  createIslandCharacters(index, center); // 安排此島老師 NPC 與島主 NPC
  if (index === 0) createForestAnimals(center); // 在瀑布森林加入鹿、兔子與鳥類 NPC
  islandBuildGroup = null; // 結束目前島嶼群組建造狀態
} // 結束單座平台建立程序
function createForest(center) { // 建立雙山瀑布、林間步道與薰衣草花叢
  const treeSpots = [[-2.55, -0.9], [-2.55, 0.25], [-0.9, 2.0], [0.95, 2.05]]; // 將森林樹群移至外側並保留中央步道與橋口
  for (let i = 0; i < treeSpots.length; i += 1) { // 逐一種植森林裡的低多邊形樹
    createTree(center[0] + treeSpots[i][0], 0.43, center[1] + treeSpots[i][1]); // 在可通行步道外側建立樹木
  } // 結束森林樹木迴圈
  createDoubleWaterfall(center); // 在森林後側建立雙山、寬水幕、潭面與短河道
  for (let i = 0; i < 7; i += 1) { // 在林間步道旁散布紫色薰衣草花叢
    const x = center[0] - 2.05 + (i % 4) * 0.43; // 將花叢排列在西側觀景步道外緣
    const z = center[1] + 0.68 + Math.floor(i / 4) * 0.48; // 保留森林教師與集章點附近的通行空間
    addObstacle(x, z, 0.12, 0.32); // 將花叢登記為需避開的實體物件
    addMesh(new THREE.ConeGeometry(0.1, 0.24, 5), material(0x9976bd), scene, x, 0.49, z, false); // 放置低矮紫色花叢
  } // 結束林間花叢迴圈
} // 結束瀑布森林建立程序
function createDoubleWaterfall(center) { // 以雙座岩山和循環水帶呈現寬闊山谷瀑布
  const baseY = 0.245; // 設定山腳與森林島草地連接的高度
  const waterfallZ = center[1] - 1.12; // 將瀑布水幕置於山體前方並保留後側步道與短河道
  const spillY = baseY + 1.85; // 將山谷溢流口抬至山腰以上，讓水幕有明確落差
  const waterBottomY = 0.26; // 讓水潭、浪花與河道貼近草地表面而不被島面遮住
  const rockMaterial = material(0x596a76, 0.94); // 設定藍灰色低多邊形岩石材質
  const ridgeMaterial = material(0x71808a, 0.92); // 設定山谷岩脊較亮的岩石材質
  const mountainData = [{ x: center[0] - 1.48, height: 2.55, radius: 1.02, seed: -0.16 }, { x: center[0] + 1.48, height: 2.38, radius: 0.98, seed: 0.12 }]; // 建立高低略異的左右兩座岩山
  for (let i = 0; i < mountainData.length; i += 1) { // 逐座建立不規則低多邊形山體
    const mountain = mountainData[i]; // 讀取目前岩山的尺寸與位置
    addObstacleBox(mountain.x, center[1] - 1.55, mountain.radius * 2.05, 1.82, mountain.height + 0.12); // 依山體占地登記局部靜態碰撞而不封住整條步道
    const peak = addMesh(new THREE.ConeGeometry(mountain.radius, mountain.height, 7, 2), rockMaterial, islandBuildGroup, mountain.x, baseY + mountain.height / 2, center[1] - 1.58, true); // 讓岩山底部貼合草地並形成尖峰輪廓
    peak.rotation.y = mountain.seed; // 錯開多邊形山面方向增加自然層次
    const shoulder = addMesh(new THREE.IcosahedronGeometry(mountain.radius * 0.72, 0), ridgeMaterial, islandBuildGroup, mountain.x + mountain.seed * 2, baseY + 0.43, center[1] - 1.28, true); // 在山腳補上與平台銜接的低矮岩肩
    shoulder.scale.set(1.15, 0.72, 0.86); // 讓岩肩呈現貼地的山麓形狀
  } // 結束雙山主體建立
  const ledgeSpots = [-0.92, -0.63, 0.63, 0.92]; // 保留中間溢流口並以兩側岩石組成弧形岩壁
  for (let i = 0; i < ledgeSpots.length; i += 1) { // 沿山谷兩側堆疊弧形岩壁
    const side = ledgeSpots[i]; // 取得目前岩壁水平偏移
    const rock = addMesh(new THREE.IcosahedronGeometry(0.48 + (i % 2) * 0.08, 0), i % 2 ? rockMaterial : ridgeMaterial, islandBuildGroup, center[0] + side, spillY - Math.abs(side) * 0.16, waterfallZ + 0.08, true); // 建立連接山腰溢流口且不遮住瀑布中線的弧形岩壁
    rock.scale.set(1.28, 0.8, 0.7); // 將岩塊壓成山谷側壁
    addObstacleBox(center[0] + side, waterfallZ + 0.08, 0.72, 0.72, 1.62); // 依各岩塊尺寸分段登記碰撞而保留山谷旁通道
  } // 結束弧形岩壁建立
  addObstacleBox(center[0], center[1] - 1.65, 1.04, 1.24, 1.62); // 將溢流水道登記為不可行走區
  const feeder = addMesh(new THREE.BoxGeometry(1.12, 0.045, 1.04), material(0x55b9d1, 0.28), islandBuildGroup, center[0], spillY, center[1] - 1.63, false); // 將山頂溢流水道接到抬高的岩壁出水口
  feeder.rotation.y = 0.025; // 以細微偏角呈現自然的水流方向
  const sheetMaterial = new THREE.MeshBasicMaterial({ color: 0x66c9e6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }); // 設定瀑布底層柔和藍色水幕
  const sheet = addMesh(new THREE.PlaneGeometry(2.12, spillY - waterBottomY), sheetMaterial, islandBuildGroup, center[0], (spillY + waterBottomY) / 2, waterfallZ, false); // 讓半透明水幕從高處溢流口連續落到草地水潭
  const ribbonMaterials = [0x68cbe6, 0x8be4f3, 0xe7fbff, 0x55b7dc].map(function (color, index) { return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: index === 2 ? 0.7 : 0.64, side: THREE.DoubleSide, depthWrite: false }); }); // 建立藍白交錯的重用水帶材質
  const ribbons = []; // 儲存瀑布中持續向下循環的水帶
  for (let i = 0; i < 18; i += 1) { // 以多條錯落細帶呈現寬闊水量與流動紋理
    const width = 0.085 + Math.random() * 0.12; // 隨機設定每條水帶的窄寬
    const height = 0.52 + Math.random() * 0.45; // 隨機設定每條水帶的流動片段長度
    const geometry = new THREE.PlaneGeometry(width, height); // 為本水帶建立一次性重用幾何
    const ribbon = addMesh(geometry, ribbonMaterials[i % ribbonMaterials.length], islandBuildGroup, center[0] - 0.98 + (i / 17) * 1.96, spillY - Math.random() * (spillY - waterBottomY), waterfallZ + 0.018 + (i % 3) * 0.012, false); // 將水帶錯落分布在整片高低連續的瀑布上
    ribbon.rotation.z = (i % 2 === 0 ? 1 : -1) * (0.025 + Math.random() * 0.04); // 微斜水帶以打破直線排列
    ribbons.push({ mesh: ribbon, speed: 1.1 + (i % 5) * 0.16, height: height, top: spillY, bottom: waterBottomY }); // 保存水帶速度與循環上下界
  } // 結束循環水帶建立
  const poolMaterial = new THREE.MeshBasicMaterial({ color: 0x45b7d2, transparent: true, opacity: 0.88, side: THREE.DoubleSide }); // 設定瀑布底部水潭的明亮青藍水色
  const pool = addMesh(new THREE.CircleGeometry(0.92, 24), poolMaterial, islandBuildGroup, center[0], waterBottomY, waterfallZ + 0.12, false); // 在草地表面承接水幕並建立清楚可見的下方水潭
  pool.rotation.x = -Math.PI / 2; // 將水潭圓面轉為水平水面
  pool.scale.set(1.52, 0.7, 1); // 延展水潭成寬闊橢圓並與水幕相接
  addObstacleBox(center[0], waterfallZ + 0.12, 2.85, 1.25, 0.08); // 將瀑布底部水潭登記為不可行走水域
  const river = addMesh(new THREE.BoxGeometry(0.62, 0.035, 1.9), material(0x53bfd8, 0.28), islandBuildGroup, center[0], waterBottomY, center[1] - 2, false); // 將潭水接成貼地流向森林島外緣的短河道
  river.rotation.y = 0.035; // 讓短河道自然延伸至平台後側邊緣
  addObstacleBox(center[0], center[1] - 2, 0.72, 1.96, 0.08); // 將短河道範圍登記為不可行走水域
  const foamMaterial = material(0xe9fbff, 0.5); // 設定浪花的白色低多邊形材質
  const foam = []; // 保存瀑布底部重用的浪花
  for (let i = 0; i < 9; i += 1) { // 在瀑布落點周圍建立固定浪花物件
    const mesh = addMesh(new THREE.SphereGeometry(0.11 + (i % 3) * 0.035, 6, 4), foamMaterial, islandBuildGroup, center[0] - 0.92 + i * 0.23, waterBottomY + 0.06, waterfallZ + 0.12 + (i % 2) * 0.1, false); // 以扁圓浪花環繞草地水潭的瀑布落點
    mesh.scale.set(1.5, 0.38, 0.82); // 將球體壓成貼近水面的白色泡沫
    foam.push({ mesh: mesh, baseY: mesh.position.y, phase: i * 0.8 }); // 保存浪花位置供小幅循環起伏
  } // 結束浪花建立
  const ripples = []; // 保存可重用的水面漣漪環
  for (let i = 0; i < 4; i += 1) { // 預先建立數個錯開相位的擴散漣漪
    const materialRipple = new THREE.MeshBasicMaterial({ color: 0xdffaff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }); // 設定半透明白藍漣漪材質
    const ripple = addMesh(new THREE.RingGeometry(0.34, 0.39, 24), materialRipple, islandBuildGroup, center[0], waterBottomY + 0.006, waterfallZ + 0.14, false); // 建立貼近草地水潭且可重用的水平環形浪紋
    ripple.rotation.x = -Math.PI / 2; // 將漣漪圓環轉為水平面
    ripples.push({ mesh: ripple, phase: i / 4 }); // 保存相位供漣漪循環擴張
  } // 結束漣漪環建立
  const mistMaterial = new THREE.MeshBasicMaterial({ color: 0xe4f7ff, transparent: true, opacity: 0.42, depthWrite: false }); // 設定少量白霧粒子材質
  const mistGeometry = new THREE.SphereGeometry(0.045, 5, 4); // 共用低多邊形霧粒幾何避免重複建立
  const mist = []; // 保存循環重用的水霧粒子
  for (let i = 0; i < 16; i += 1) { // 預先建立固定數量的水霧粒子
    const mesh = addMesh(mistGeometry, mistMaterial.clone(), islandBuildGroup, center[0], -1.08, waterfallZ + 0.25, false); // 為每顆霧粒複製材質以獨立淡出
    mesh.scale.setScalar(0.7 + (i % 4) * 0.16); // 交錯霧粒尺寸增加層次
    mist.push({ mesh: mesh, vx: 0, vy: 0, vz: 0, age: 0, lifetime: 1 }); // 初始化可重設的粒子運動資料
    resetWaterMist(mist[mist.length - 1], center[0], waterfallZ); // 將霧粒散布在瀑布潭面周圍
  } // 結束水霧粒子建立
  waterfallSystems.push({ centerX: center[0], waterfallZ: waterfallZ, sheet: sheet, ribbons: ribbons, foam: foam, ripples: ripples, mist: mist }); // 保存整組水景供主迴圈重用更新
} // 結束雙山大瀑布建立程序
function resetWaterMist(particle, centerX, waterfallZ) { // 重設既有水霧粒子而不配置新物件
  particle.mesh.position.set(centerX + (Math.random() - 0.5) * 1.8, 0.28 + Math.random() * 0.45, waterfallZ + 0.18 + (Math.random() - 0.5) * 0.5); // 將霧粒放在草地水潭落點上方
  particle.vx = (Math.random() - 0.5) * 0.28; // 設定水霧向外飄散的水平速度
  particle.vy = 0.18 + Math.random() * 0.3; // 設定水霧向上升起的速度
  particle.vz = (Math.random() - 0.5) * 0.22; // 設定水霧前後飄動的速度
  particle.age = 0; // 重設粒子存活時間
  particle.lifetime = 1.2 + Math.random() * 1.4; // 隨機設定粒子消散時間
} // 結束水霧重設
function updateWaterfallSystems(deltaSeconds) { // 更新預先配置的水帶、浪花、漣漪與水霧
  const delta = Math.min(Math.max(deltaSeconds || 0, 0), 0.05); // 限制單影格動畫時間避免視窗切回時跳動
  for (let systemIndex = 0; systemIndex < waterfallSystems.length; systemIndex += 1) { // 更新每座瀑布系統
    const system = waterfallSystems[systemIndex]; // 取得目前瀑布物件池
    for (let i = 0; i < system.ribbons.length; i += 1) { // 逐條推進藍白水帶
      const ribbon = system.ribbons[i]; // 取得目前水帶資料
      ribbon.mesh.position.y -= ribbon.speed * delta; // 持續讓水帶沿水幕向下流動
      if (ribbon.mesh.position.y < ribbon.bottom - ribbon.height / 2) ribbon.mesh.position.y = ribbon.top + ribbon.height / 2; // 到達水潭後重用水帶並從溢流口循環
    } // 結束水帶流動更新
    for (let i = 0; i < system.foam.length; i += 1) { // 更新瀑布底部浪花的微幅起伏
      const foam = system.foam[i]; // 取得目前固定浪花
      foam.mesh.position.y = foam.baseY + Math.sin(p5Api.millis() * 0.003 + foam.phase) * 0.025; // 以小幅垂直起伏表現翻湧泡沫
    } // 結束浪花更新
    for (let i = 0; i < system.ripples.length; i += 1) { // 逐一擴散並重用水面漣漪
      const ripple = system.ripples[i]; // 取得目前漣漪環
      ripple.phase = (ripple.phase + delta * 0.42) % 1; // 循環漣漪擴散相位
      const scale = 0.7 + ripple.phase * 1.55; // 依相位擴大漣漪半徑
      ripple.mesh.scale.set(scale, scale, 1); // 更新既有環形網格縮放
      ripple.mesh.material.opacity = 0.62 * (1 - ripple.phase); // 漣漪向外擴散時逐漸淡出
    } // 結束漣漪更新
    for (let i = 0; i < system.mist.length; i += 1) { // 更新固定數量的水霧粒子
      const particle = system.mist[i]; // 取得目前重用粒子
      particle.age += delta; // 累計粒子存活時間
      particle.mesh.position.x += particle.vx * delta; // 推進水霧水平座標
      particle.mesh.position.y += particle.vy * delta; // 推進水霧上升高度
      particle.mesh.position.z += particle.vz * delta; // 推進水霧深度座標
      particle.mesh.material.opacity = 0.42 * Math.max(0, 1 - particle.age / particle.lifetime); // 依存活時間淡出水霧
      if (particle.age >= particle.lifetime) resetWaterMist(particle, system.centerX, system.waterfallZ); // 粒子消散後重設既有網格與速度
    } // 結束霧氣粒子更新
  } // 結束瀑布系統更新
} // 結束水景動畫更新
function createCity(center, cityIndex) { // 建立擁有多棟聖誕房屋的城市島
  const houseSpots = [[-1.5, -1.45], [-0.45, -1.55], [0.65, -1.55], [1.5, -1.35], [-1.55, -0.75], [1.55, 0.75], [-1.35, 1.38], [0.55, 1.25]]; // 在橋樑入口外側安排城市房屋
  const houseColors = [0xf1d1b3, 0xd9e8f4, 0xf0c7d5, 0xe7d8f0, 0xf3dfa2, 0xc6e4d7, 0xf1c9a7, 0xd2dcf7]; // 設定各棟房屋的糖果色
  for (let i = 0; i < houseSpots.length; i += 1) { // 逐棟建立城市房屋
    const orientation = cityIndex === 1 ? 1 : -1; // 依城市橋口方向翻轉房屋街廓
    const x = center[0] + houseSpots[i][0] * orientation; // 計算避開橋口的房屋水平位置
    const z = center[1] + houseSpots[i][1] * orientation; // 計算避開橋口的房屋深度位置
    createHouse(x, 0.27, z, houseColors[(i + cityIndex) % houseColors.length], i); // 建造有屋頂、門窗與聖誕燈的房屋
  } // 結束房屋建造迴圈
  for (let i = 0; i < 3; i += 1) { // 在街區入口布置節慶裝飾樹
    const x = center[0] + (i - 1) * 0.88; // 計算裝飾樹水平位置
    createTree(x, 0.43, center[1] + (cityIndex === 1 ? -1.95 : 1.95)); // 在不阻擋橋口的城市外緣放置聖誕樹
  } // 結束城市聖誕樹迴圈
} // 結束聖誕城市建立程序
function createHouse(x, y, z, houseColor, variant) { // 使用方塊與屋頂建立一棟節慶房屋
  addObstacleBox(x, z, 0.9, 0.86, 1.75); // 依房屋本體範圍登記角色與相機避讓區
  const islandIndex = islandBuildGroup.userData.islandIndex; // 取得房屋所屬島嶼索引
  const descriptor = { id: "house-" + ISLAND_IDS[islandIndex] + "-" + String(worldRegistry.buildings.length + 1).padStart(2, "0"), type: "building", name: "聖誕小屋", islandIndex: islandIndex, x: x, z: z, object: new THREE.Group(), pickMeshes: [] }; // 建立可辨識且包含模型參照的房屋資料
  descriptor.object.name = descriptor.id; // 以唯一識別碼標記房屋群組
  descriptor.object.userData.worldObjectDescriptor = descriptor; // 讓房屋內所有模型網格共用同一資訊卡
  descriptor.object.position.set(x, 0, z); // 將房屋群組放在島嶼局部座標位置
  islandBuildGroup.add(descriptor.object); // 將完整房屋模型加入所屬浮島群組
  worldRegistry.buildings.push(descriptor); // 依實際建立房屋登記建築統計
  const height = 0.74 + (variant % 3) * 0.12; // 交錯安排房屋高度
  addMesh(new THREE.BoxGeometry(0.82, height, 0.76), material(houseColor), descriptor.object, 0, y + height / 2, 0); // 建立糖果色方塊房身
  const roof = addMesh(new THREE.ConeGeometry(0.68, 0.58, 4), material(variant % 2 === 0 ? 0xb9515b : 0x586b8f), descriptor.object, 0, y + height + 0.26, 0); // 建立低多邊形聖誕色屋頂
  roof.rotation.y = Math.PI / 4; // 轉動方錐屋頂以對齊房屋牆角
  addMesh(new THREE.BoxGeometry(0.2, 0.39, 0.035), material(0x775247), descriptor.object, 0, y + 0.205, 0.395); // 在房屋正面安裝木門
  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffe6a3 }); // 設定窗戶的暖黃發光材質
  for (let side = -1; side <= 1; side += 2) { // 在門旁安裝兩扇發光窗
    addMesh(new THREE.BoxGeometry(0.17, 0.2, 0.045), windowGlow, descriptor.object, side * 0.25, y + 0.48, 0.399, false); // 放置溫暖明亮的方形窗戶
  } // 結束房屋窗戶迴圈
  const lightColors = [0xff637b, 0xffd66e, 0x78dce7, 0xf5f0d7]; // 設定屋簷彩燈的顏色
  for (let i = 0; i < 5; i += 1) { // 沿屋簷懸掛聖誕彩燈
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshBasicMaterial({ color: lightColors[(i + variant) % lightColors.length] })); // 建立一顆彩色屋簷燈
    bulb.position.set(-0.34 + i * 0.17, y + height + 0.015, 0.35); // 將燈泡固定在房屋前緣
    descriptor.object.add(bulb); // 將屋簷燈納入可選取的房屋群組
    registerWorldPickMesh(descriptor, bulb); // 將屋簷燈納入房屋射線範圍
    decorations.push(bulb); // 記錄彩燈供介面切換
  } // 結束屋簷彩燈迴圈
  addMesh(new THREE.SphereGeometry(0.085, 6, 5), material(0xd34f5d), descriptor.object, 0.23, y + 0.29, 0.43, false); // 在門邊掛上紅色聖誕花圈
} // 結束房屋建立程序
function createMarket(center) { // 建立有聖誕市集攤位與禮物的廣場
  const stalls = [[-1.35, -1.0], [1.25, -1.0], [-1.35, -0.1], [1.25, -0.1]]; // 將攤位集中在廣場北側並保留南側通行廊道
  for (let i = 0; i < stalls.length; i += 1) { // 逐一搭建聖誕市集攤位
    createMarketStall(center[0] + stalls[i][0], center[1] + stalls[i][1], i); // 放置有條紋棚頂與禮物的攤位
  } // 結束市集攤位迴圈
  createTree(center[0], 0.43, center[1] - 2); // 將大型聖誕樹移至廣場北側並讓出南側橋口
  for (let i = 0; i < 9; i += 1) { // 在廣場中央放置不同顏色的禮物
    const x = center[0] - 0.45 + (i % 3) * 0.45; // 將禮物集中於市集廣場北側並讓出島嶼橋口
    const z = center[1] - 1.25 + Math.floor(i / 3) * 0.35; // 將禮物移至步道以外的北側陳列區
    addObstacleBox(x, z, 0.25, 0.23, 0.36); // 將市集禮物登記為需避開的實體物件
    const gift = addMesh(new THREE.BoxGeometry(0.25, 0.24, 0.23), material([0xba5265, 0x537b83, 0xd8aa58][i % 3]), scene, x, 0.38 + (i % 2) * 0.12, z); // 將方盒禮物堆在市集廣場
    gift.rotation.y = (i % 2) * 0.28; // 讓禮物盒稍微轉向增加層次
    addMesh(new THREE.BoxGeometry(0.045, 0.255, 0.24), material(0xffe0a1), scene, x, gift.position.y, z); // 在禮物盒上繫一條金色緞帶
  } // 結束廣場禮物迴圈
} // 結束聖誕市集建立程序
function createMarketStall(x, z, variant) { // 建立有紅白棚頂的木造市集攤位
  addObstacleBox(x, z, 1.08, 0.78, 1.25); // 依攤位本體範圍登記角色與相機避讓區
  const islandIndex = islandBuildGroup.userData.islandIndex; // 取得攤位所屬島嶼索引
  const descriptor = { id: "stall-" + ISLAND_IDS[islandIndex] + "-" + String(worldRegistry.marketStalls.length + 1).padStart(2, "0"), type: "marketStall", name: "聖誕市集攤位", islandIndex: islandIndex, x: x, z: z, object: new THREE.Group(), pickMeshes: [] }; // 建立可選取且含完整模型參照的攤位資料
  descriptor.object.name = descriptor.id; // 以唯一識別碼標記攤位群組
  descriptor.object.userData.worldObjectDescriptor = descriptor; // 讓攤位內所有網格對應同一資訊卡
  descriptor.object.position.set(x, 0, z); // 將攤位群組放在島嶼局部座標位置
  islandBuildGroup.add(descriptor.object); // 將完整攤位模型加入所屬浮島群組
  worldRegistry.marketStalls.push(descriptor); // 依實際建立攤位登記市集統計
  const wood = material(0x91644f); // 設定攤位木架材質
  addMesh(new THREE.BoxGeometry(1.08, 0.12, 0.62), wood, descriptor.object, 0, 0.73, 0); // 建立攤位木製櫃檯
  for (let side = -1; side <= 1; side += 2) { // 建立攤位前後兩側支柱
    for (let edge = -1; edge <= 1; edge += 2) { // 建立每側左右兩根支柱
      addMesh(new THREE.CylinderGeometry(0.045, 0.055, 1.02, 5), wood, descriptor.object, edge * 0.48, 0.79, side * 0.25); // 支撐攤位頂棚
    } // 結束支柱橫向排列
  } // 結束支柱深度排列
  const stripeColors = [0xb74459, 0xf3e7d0]; // 設定棚頂的紅白聖誕條紋
  for (let stripe = 0; stripe < 6; stripe += 1) { // 以交錯布條組合攤位棚頂
    addMesh(new THREE.BoxGeometry(0.19, 0.12, 0.78), material(stripeColors[stripe % 2]), descriptor.object, -0.475 + stripe * 0.19, 1.36, 0, false); // 放置一條紅白相間的棚布
  } // 結束棚頂布條迴圈
  addMesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), material([0x9a6d9e, 0x668c8a, 0xc2874f, 0x8b758e][variant]), descriptor.object, 0, 0.89, 0.37, false); // 在櫃檯前掛上市集招牌
  for (let i = 0; i < 3; i += 1) { // 在櫃檯上陳列商品與小禮物
    addMesh(new THREE.BoxGeometry(0.17, 0.16, 0.16), material([0xf0c967, 0xd76872, 0x70a6a0][(i + variant) % 3]), descriptor.object, -0.31 + i * 0.31, 0.87, 0.06, false); // 擺放色彩繽紛的市集商品
  } // 結束攤位商品迴圈
} // 結束市集攤位建立程序
function createIslandWalkers(index, center) { // 為每座島嶼配置會散步的角色
  for (let i = 0; i < 4; i += 1) { // 在每座島上安排四位行人
    const residentName = ISLAND_NAMES[index] + "居民 " + String(i + 1).padStart(2, "0"); // 為島上居民建立穩定且可辨識的名稱
    const profileId = ISLAND_IDS[index] + "_resident_" + String(i + 1).padStart(2, "0"); // 依島嶼與序號建立居民唯一 ID
    const profile = getOrCreateCharacterProfile(profileId, residentName, "resident", index, i); // 建立符合島嶼主題的個別居民設定
    const walker = makeChibi({ profile: profile, x: center[0], y: 0.245, z: center[1] }); // 依居民設定檔生成具有專屬外觀的行人
    walker.userData.walk = { id: profileId, homeIslandIndex: index, targetIslandIndex: index, priority: index * 4 + i, state: "idle", path: [], pathIndex: 0, speed: 0.55 + i * 0.04, baseSpeed: 0.55 + i * 0.04, phase: (index * 4 + i) * 0.71, blockedMs: 0, nextActionAt: 0, stayUntil: 0, reservedBridgeIndex: -1 }; // 保存每位路人的漫遊狀態、速度、路徑與穩定通行順位
    registerWorldCharacter(walker, "residents", profile.name, index, 0.72, profile); // 將散步居民登記為獨立角色與居民統計
  } // 結束島上行人配置迴圈
} // 結束行人配置程序
function createIslandCharacters(index, center) { // 為每座島嶼建立老師 NPC 與島主 NPC
  const profiles = [ // 定義四座島嶼的 NPC 身分、科目與介紹內容
    { title: "瀑布森林", teacher: "自然老師・小松", owner: "森林島主・阿杉", subject: "國小自然科學", intro: "森林後側的雙山環抱寬闊山谷，清澈水幕傾瀉入潭並流向島緣；沿觀景步道欣賞水霧、浪花與林間生態。" }, // 更新雙山瀑布與觀景步道介紹並保留自然科學測驗
    { title: "雪花城鎮", teacher: "英文老師・雪莉", owner: "雪花島主・冬冬", subject: "國小英文單字", intro: "雪花城鎮的糖果屋和聖誕燈飾等待你探索，來認識冬日與節慶常見的英文單字。" }, // 設定雪花城鎮學習與島主介紹
    { title: "聖誕市集", teacher: "節慶老師・鈴鈴", owner: "市集島主・麥麥", subject: "節慶知識", intro: "市集裡有手作禮物、分享美食和節慶音樂，認識不同文化如何一起歡度節日。" }, // 設定市集學習與島主介紹
    { title: "星夜城鎮", teacher: "數學老師・星星", owner: "星夜島主・辰辰", subject: "國小數學", intro: "星夜城鎮的星星、屋頂和街道藏著數學線索，帶著好奇心來解開生活中的算式。" } // 設定星夜城鎮學習與島主介紹
  ]; // 結束島嶼 NPC 資料
  const profile = profiles[index]; // 讀取目前島嶼的 NPC 設定
  const teacherOffset = index === 0 ? [0.85, -0.05] : index === 2 ? [-0.05, 0.15] : [0.15, 0.35]; // 選擇不易被樹木或建築遮擋的老師位置
  const ownerOffset = index === 0 ? [-0.55, -0.3] : index === 2 ? [0.52, 0.12] : [-0.62, -0.35]; // 選擇靠近島上入口的島主位置
  const teacherProfile = getOrCreateCharacterProfile(ISLAND_IDS[index] + "_teacher", profile.teacher, "teacher", index, 4); // 建立教師專屬設定並套用該島色彩主題
  const teacher = makeChibi({ profile: teacherProfile, x: center[0] + teacherOffset[0], y: 0.245, z: center[1] + teacherOffset[1] }); // 依個人設定檔建立教師角色
  teacher.userData.interaction = { type: "teacher", islandIndex: index, name: profile.teacher, title: profile.subject + "小測驗" }; // 指定老師 NPC 的測驗互動資料
  registerWorldCharacter(teacher, "teachers", teacherProfile.name, index, 0.78, teacherProfile); // 將老師登記為可觀察角色與教師統計
  interactiveNpcs.push(teacher); // 登記老師供靠近互動判斷
  const ownerProfile = getOrCreateCharacterProfile(ISLAND_IDS[index] + "_owner", profile.owner, "islandOwner", index, 5); // 建立島主專屬設定與節慶配件
  const owner = makeChibi({ profile: ownerProfile, x: center[0] + ownerOffset[0], y: 0.245, z: center[1] + ownerOffset[1] }); // 依個人設定檔建立島主角色
  owner.userData.interaction = { type: "owner", islandIndex: index, name: profile.owner, title: profile.owner, description: profile.intro }; // 指定島主 NPC 名稱與景點介紹內容
  registerWorldCharacter(owner, "owners", ownerProfile.name, index, 0.72, ownerProfile); // 將島主登記為可觀察角色與島主統計
  interactiveNpcs.push(owner); // 登記島主供靠近互動判斷
} // 結束老師與島主建立程序
function createForestAnimals(center) { // 在瀑布森林建立鹿、兔子與鳥類 NPC
  const deer = new THREE.Group(); // 建立森林小鹿群組
  deer.position.set(center[0] + 1.95, 0.245, center[1] - 0.42); // 將小鹿放在瀑布旁的草地上
  islandBuildGroup.add(deer); // 將小鹿加入森林島高度群組
  addMesh(new THREE.SphereGeometry(0.25, 8, 6), material(0x9b704d), deer, 0, 0.49, 0, false).scale.set(1.35, 0.9, 0.82); // 建立小鹿低多邊形身體
  addMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 6), material(0x9b704d), deer, 0.17, 0.72, 0, false).rotation.z = -0.28; // 建立小鹿脖子
  addMesh(new THREE.SphereGeometry(0.17, 8, 6), material(0xb8875d), deer, 0.27, 0.86, 0.02, false); // 建立小鹿頭部
  addMesh(new THREE.SphereGeometry(0.035, 6, 4), material(0x302a34), deer, 0.36, 0.89, 0.16, false); // 點出小鹿眼睛
  for (let side = -1; side <= 1; side += 2) { // 建立小鹿兩側分枝鹿角
    addMesh(new THREE.CylinderGeometry(0.025, 0.04, 0.27, 5), material(0x76513e), deer, 0.24, 1.1, side * 0.11, false).rotation.z = -0.15; // 豎起一支鹿角主枝
    addMesh(new THREE.CylinderGeometry(0.018, 0.025, 0.15, 5), material(0x76513e), deer, 0.17, 1.16, side * 0.17, false).rotation.z = 0.55; // 加入鹿角分枝
  } // 結束鹿角建立迴圈
  for (let leg = 0; leg < 4; leg += 1) { // 建立小鹿四隻短腿
    addMesh(new THREE.CylinderGeometry(0.035, 0.04, 0.27, 5), material(0x76513e), deer, leg < 2 ? -0.15 : 0.17, 0.23, leg % 2 === 0 ? -0.14 : 0.14, false); // 安裝小鹿深棕色腿部
  } // 結束小鹿腿部建立
  const deerProfile = getOrCreateCharacterProfile("forest_wildlife_deer", "森林小鹿", "wildlife", 0, 0); // 為既有小鹿互動角色保留獨立識別與設定資料
  deer.userData.profile = deerProfile; // 將野生動物設定掛在原有互動物件上
  deer.userData.interaction = { type: "animal", islandIndex: 0, name: "森林小鹿", title: "森林小鹿", description: "小鹿在林間取食嫩葉，遇到危險時會依靠敏銳的聽覺與嗅覺保持警覺。" }; // 保留小鹿原有的自然觀察介紹
  registerWorldCharacter(deer, "animals", "森林小鹿", 0, 0.62, deerProfile); // 將小鹿登記為可觀察動物與動物統計
  interactiveNpcs.push(deer); // 登記小鹿供玩家靠近互動
  const rabbit = new THREE.Group(); // 建立森林白兔群組
  rabbit.position.set(center[0] + 0.95, 0.245, center[1] + 0.82); // 將白兔放在林間空地
  islandBuildGroup.add(rabbit); // 將白兔加入森林島高度群組
  addMesh(new THREE.SphereGeometry(0.18, 8, 6), material(0xf0e8e4), rabbit, 0, 0.34, 0, false).scale.set(1.3, 0.8, 0.9); // 建立白兔圓潤身體
  addMesh(new THREE.SphereGeometry(0.14, 8, 6), material(0xf6eee9), rabbit, 0.13, 0.46, 0.04, false); // 建立白兔頭部
  for (let side = -1; side <= 1; side += 2) { // 建立白兔兩隻長耳朵
    addMesh(createCapsuleGeometry(0.045, 0.18, 6), material(0xf0e8e4), rabbit, 0.12, 0.68, side * 0.07, false).rotation.z = side * -0.12; // 竪起低多邊形兔耳
  } // 結束兔耳建立迴圈
  addMesh(new THREE.SphereGeometry(0.025, 5, 4), material(0x473b45), rabbit, 0.21, 0.48, 0.15, false); // 點出白兔眼睛
  const rabbitProfile = getOrCreateCharacterProfile("forest_wildlife_rabbit", "森林白兔", "wildlife", 0, 1); // 為既有白兔互動角色保留獨立識別與設定資料
  rabbit.userData.profile = rabbitProfile; // 將野生動物設定掛在原有互動物件上
  rabbit.userData.interaction = { type: "animal", islandIndex: 0, name: "森林白兔", title: "森林白兔", description: "兔子是草食性哺乳動物，牠會用長耳朵感受周圍的聲音，並以植物為主要食物。" }; // 保留白兔原有的自然觀察介紹
  registerWorldCharacter(rabbit, "animals", "森林白兔", 0, 0.58, rabbitProfile); // 將白兔登記為可觀察動物與動物統計
  interactiveNpcs.push(rabbit); // 登記白兔供玩家靠近互動
  const bird = new THREE.Group(); // 建立樹梢小鳥群組
  bird.position.set(center[0] - 1.82, 0.245, center[1] + 0.05); // 將小鳥安置在森林步道旁
  islandBuildGroup.add(bird); // 將小鳥加入森林島高度群組
  addMesh(new THREE.SphereGeometry(0.15, 7, 5), material(0x6f9fc0), bird, 0, 0.57, 0, false).scale.set(1.35, 0.9, 0.8); // 建立藍色小鳥身體
  addMesh(new THREE.SphereGeometry(0.1, 7, 5), material(0x82b4d0), bird, 0.12, 0.64, 0.02, false); // 建立小鳥頭部
  const beak = addMesh(new THREE.ConeGeometry(0.055, 0.16, 5), material(0xe4a45f), bird, 0.24, 0.61, 0.04, false); // 建立小鳥橘色鳥喙
  beak.rotation.z = -Math.PI / 2; // 將鳥喙尖端轉向前方
  for (let side = -1; side <= 1; side += 2) { // 建立小鳥兩側翅膀
    const wing = addMesh(new THREE.SphereGeometry(0.1, 6, 4), material(0x527f9f), bird, -0.02, 0.59, side * 0.11, false); // 加上低多邊形羽翼
    wing.scale.set(0.75, 0.28, 1.1); // 將羽翼壓成橢圓形
  } // 結束小鳥翅膀建立
  const birdProfile = getOrCreateCharacterProfile("forest_wildlife_bird", "樹梢小鳥", "wildlife", 0, 2); // 為既有小鳥互動角色保留獨立識別與設定資料
  bird.userData.profile = birdProfile; // 將野生動物設定掛在原有互動物件上
  bird.userData.interaction = { type: "animal", islandIndex: 0, name: "樹梢小鳥", title: "樹梢小鳥", description: "鳥類身上覆蓋羽毛，多數鳥以翅膀飛行；牠們也會用鳥喙覓食和整理羽毛。" }; // 保留小鳥原有的自然觀察介紹
  registerWorldCharacter(bird, "animals", "樹梢小鳥", 0, 0.64, birdProfile); // 將小鳥登記為可觀察動物與動物統計
  interactiveNpcs.push(bird); // 登記小鳥供玩家靠近互動
} // 結束森林動物 NPC 建立程序
function cloneProfileData(value) { // 複製只包含基本資料的角色設定物件
  return JSON.parse(JSON.stringify(value)); // 以 JSON 複製設定而不共用巢狀參照
} // 結束角色資料複製程序
function mergeProfileValues(target, source) { // 只合併設定檔既有欄位避免載入未知資料
  if (!source || typeof source !== "object" || Array.isArray(source)) return target; // 忽略格式錯誤或非物件來源
  Object.keys(target).forEach(function (key) { // 僅走訪可信預設值已定義的欄位
    if (!Object.prototype.hasOwnProperty.call(source, key)) return; // 略過使用者資料中不存在的欄位
    const targetValue = target[key]; // 讀取預設欄位的型別和值
    const sourceValue = source[key]; // 讀取來源欄位的型別和值
    if (targetValue && typeof targetValue === "object" && !Array.isArray(targetValue)) mergeProfileValues(targetValue, sourceValue); // 遞迴合併外觀與配件子物件
    else if (typeof sourceValue === typeof targetValue && (typeof sourceValue !== "number" || Number.isFinite(sourceValue))) target[key] = sourceValue; // 僅接受符合欄位型別的有限值
  }); // 結束設定欄位合併
  return target; // 回傳已安全合併的設定
} // 結束角色資料合併程序
function loadCharacterProfileOverrides() { // 從本機儲存讀取先前保存的角色設定
  try { // 捕捉瀏覽器封鎖本機儲存或 JSON 格式錯誤
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY); // 讀取同源本機個人化資料
    if (!saved) return; // 第一次遊玩尚無設定時使用預設值
    const parsed = JSON.parse(saved); // 將儲存字串轉回設定檔集合
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new TypeError("角色設定資料格式不正確。"); // 明確拒絕不符合結構的資料
    profileOverrides = parsed; // 保存覆寫集合供各角色生成時套用
  } catch (error) { // 處理設定讀取失敗並保留可診斷訊息
    profileStorageWarning = "無法讀取已儲存的角色設定，已使用預設外觀。"; // 將讀取問題明確呈現於編輯器
    console.error("讀取角色個人化設定失敗：", error); // 記錄讀取原因供開發者檢查
  } // 結束本機設定讀取錯誤處理
} // 結束角色設定載入程序
function getOrCreateCharacterProfile(id, name, role, islandIndex, variant) { // 取得或依島嶼主題建立唯一角色設定檔
  if (characterProfiles[id]) return characterProfiles[id]; // 重用已建立角色的集中設定物件
  const theme = ISLAND_CHARACTER_THEMES[islandIndex] || ISLAND_CHARACTER_THEMES[2]; // 依角色所屬島嶼選擇主題色票
  const styleIndex = variant % CHARACTER_HAIR_STYLES.length; // 依角色序號安排不同的髮型
  const outfitTypes = ["tshirt", "sweater", "jacket", "overalls", "skirt", "winter"]; // 提供角色服裝輪替樣式
  const personalityTypes = ["friendly", "curious", "calm", "playful"]; // 為居民安排不同個性標籤
  const isTeacher = role === "teacher"; // 判斷目前角色是否為教師 NPC
  const isOwner = role === "islandOwner"; // 判斷目前角色是否為島主 NPC
  const isPlayer = role === "player"; // 判斷目前角色是否為玩家
  const profile = { // 建立集中管理的完整角色資料結構
    id: id, // 設定不可變的角色唯一 ID
    name: name, // 設定角色顯示名稱
    role: role, // 設定玩家、居民、教師、島主或野生動物類型
    islandId: ISLAND_IDS[islandIndex], // 設定固定所屬島嶼識別碼
    appearance: { // 儲存頭部、臉部、髮型與體型
      skinColor: theme.skin[variant % theme.skin.length], // 依色票選擇自然膚色
      hairStyle: CHARACTER_HAIR_STYLES[styleIndex], // 指定六種髮型之一
      hairColor: theme.hair[(variant + Math.floor(islandIndex / 2)) % theme.hair.length], // 讓髮色依角色序號各自變化
      eyeColor: theme.eyes ? theme.eyes[variant % theme.eyes.length] : "#333333", // 指定眼睛顏色
      eyeScale: 0.9 + (variant % 3) * 0.08, // 微調眼睛比例維持 Q 版風格
      eyebrowStyle: ["soft", "straight", "arched"][variant % 3], // 讓眉毛具有不同表情特色
      faceExpression: ["happy", "smile", "neutral"][variant % 3], // 讓每位居民帶有不同臉部表情
      faceFeature: variant % 4 === 3 ? "freckles" : "none", // 少量安排雀斑臉部特徵
      blush: variant % 2 === 0, // 以柔和腮紅區分個別角色
      headScale: 0.94 + (variant % 3) * 0.05, // 控制頭部比例並維持角色一致性
      bodyScale: 0.92 + ((variant + 1) % 4) * 0.05, // 控制身體寬度比例
      heightScale: 0.94 + (variant % 4) * 0.04, // 在窄幅範圍內調整角色身高
      handScale: 0.9 + (variant % 3) * 0.1, // 設定球形手掌大小
      legLengthScale: 0.9 + ((variant + 1) % 3) * 0.1, // 設定腿長比例
      scale: isPlayer ? 1.08 : isTeacher ? 1.04 : isOwner ? 1 : 0.94 + (variant % 3) * 0.04 // 設定整體模型比例
    }, // 結束外觀設定
    outfit: { // 儲存服裝類型及各部位獨立顏色
      type: isTeacher ? "uniform" : isOwner ? "winter" : outfitTypes[(variant + islandIndex) % outfitTypes.length], // 依角色用途及島嶼主題安排服裝
      topColor: theme.tops[(variant + (isTeacher ? 3 : 0)) % theme.tops.length], // 設定主上衣顏色
      bottomColor: theme.bottoms[(variant + (isOwner ? 1 : 0)) % theme.bottoms.length], // 設定下身顏色
      shoesColor: theme.shoes[variant % theme.shoes.length] // 設定鞋子顏色
    }, // 結束服裝設定
    accessories: { // 儲存每項可獨立切換的外觀配件
      hat: { enabled: (islandIndex === 0 ? variant % 2 === 1 : islandIndex === 1 && variant === 0) || isOwner, style: islandIndex === 0 ? "explorer" : "beanie", color: theme.accessories[variant % theme.accessories.length] }, // 設定探險帽、毛帽或節慶帽
      helmet: { enabled: islandIndex === 0 && variant % 2 === 0, color: "#F0BF50" }, // 設定獨立安全帽配件
      glasses: { enabled: variant === 2 || isTeacher && islandIndex === 3, color: "#57495F" }, // 設定眼鏡與鏡框顏色
      scarf: { enabled: islandIndex === 1 || islandIndex === 2 && variant % 2 === 0, color: theme.accessories[(variant + 1) % theme.accessories.length] }, // 依冬季與節慶主題設定圍巾
      backpack: { enabled: isPlayer || isOwner || variant === 1, color: theme.accessories[(variant + 2) % theme.accessories.length] }, // 設定背包與背帶顏色
      sideBag: { enabled: variant === 3, color: theme.accessories[variant % theme.accessories.length] }, // 少量安排側背包增加居民差異
      hairAccessory: { enabled: variant === 0, color: theme.accessories[(variant + 1) % theme.accessories.length] } // 少量加入髮夾或星星髮飾
    }, // 結束配件設定
    pet: { enabled: false, type: "", name: "", color: "#B8896B", scale: 0.4, followDistance: 0.8 }, // 預留未實作的陪伴寵物設定
    behavior: { personality: personalityTypes[variant % personalityTypes.length], walkSpeed: 0.9 + (variant % 4) * 0.07, wanderRadius: 2.5 + (variant % 3) * 0.25 }, // 設定居民個性、行走速度及同島目的地距離偏好
    physics: { collisionEnabled: true, collisionRadius: 0.35, personalSpace: 0.6 } // 保存供 Phase 3 使用的獨立碰撞資料
  }; // 結束預設角色資料
  characterProfileDefaults[id] = cloneProfileData(profile); // 保存尚未套用個人覆寫的預設版本
  if (profileOverrides[id]) mergeProfileValues(profile, profileOverrides[id]); // 僅將本機已儲存的已知欄位套用至角色
  normalizeCharacterProfile(profile); // 約束本機設定值於模型與介面支援範圍
  profile.id = id; // 防止本機資料覆寫角色識別碼
  profile.role = role; // 保留角色原始用途與互動分類
  profile.islandId = ISLAND_IDS[islandIndex]; // 保留角色原始島嶼歸屬
  characterProfiles[id] = profile; // 將設定檔存入集中管理集合
  return profile; // 回傳可供模型與編輯介面共用的設定
} // 結束角色設定建立程序
function persistCharacterProfile(profile) { // 將單一角色設定儲存至瀏覽器本機
  profileOverrides[profile.id] = cloneProfileData(profile); // 更新此角色的本機覆寫資料
  try { // 捕捉儲存空間遭瀏覽器封鎖或額度不足
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileOverrides)); // 儲存所有已修改角色以便重新載入
    profileStorageWarning = ""; // 成功儲存後清除舊的儲存錯誤
    return true; // 回報本機儲存成功
  } catch (error) { // 處理無法持久化的明確錯誤
    profileStorageWarning = "角色設定未能儲存至此瀏覽器，請檢查本機儲存權限。"; // 顯示儲存失敗而不偽裝成功
    console.error("儲存角色個人化設定失敗：", error); // 記錄儲存錯誤以供檢查
    return false; // 回報本機儲存失敗
  } // 結束角色設定儲存錯誤處理
} // 結束本機角色設定儲存程序
function removeCharacterProfileOverride(profileId) { // 移除指定角色的個人設定並恢復原始版本
  delete profileOverrides[profileId]; // 從記憶體中的覆寫集合移除此角色
  try { // 捕捉本機儲存權限錯誤
    if (Object.keys(profileOverrides).length === 0) localStorage.removeItem(PROFILE_STORAGE_KEY); // 沒有任何個人化時清除整個設定鍵
    else localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profileOverrides)); // 其餘角色保留並重新儲存
    profileStorageWarning = ""; // 成功更新儲存後清除舊錯誤提示
    return true; // 回報預設值還原成功
  } catch (error) { // 顯示本機還原未能同步的原因
    profileStorageWarning = "已在畫面還原預設值，但本機儲存未能更新。"; // 明確提示重新整理後可能再次載入舊設定
    console.error("還原角色個人化設定失敗：", error); // 記錄還原錯誤以供檢查
    return false; // 回報本機儲存更新失敗
  } // 結束角色設定還原錯誤處理
} // 結束角色設定覆寫移除程序
function characterGeometry(key, create) { // 依模型參數共用 Q 版角色幾何資源
  if (!characterGeometryCache.has(key)) characterGeometryCache.set(key, create()); // 只在第一次使用時建立此幾何
  return characterGeometryCache.get(key); // 回傳快取中的共用幾何模型
} // 結束角色幾何快取程序
function profileColor(value, fallback) { // 將設定檔色碼安全轉換成 Three.js 數值
  if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) return fallback; // 不接受格式錯誤的色碼
  return Number.parseInt(value.slice(1), 16); // 回傳 RGB 十六進位色彩數值
} // 結束角色色碼轉換程序
function normalizeCharacterProfile(profile) { // 驗證並限制外觀、活動及預留資料的輸入範圍
  const clamp = function (value, minimum, maximum, fallback) { return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, value)) : fallback; }; // 建立有限數值範圍限制器
  const choose = function (value, options, fallback) { return options.indexOf(value) !== -1 ? value : fallback; }; // 僅保留介面支援的列舉值
  const defaultProfile = characterProfileDefaults[profile.id]; // 取得原始設定供不合法色碼回復
  const defaults = defaultProfile || profile; // 自訂角色沒有快照時使用目前設定作為回復參照
  profile.name = String(profile.name || defaults.name || "居民").trim().slice(0, 24) || "居民"; // 限制名稱長度並拒絕空白名稱
  profile.appearance.hairStyle = choose(profile.appearance.hairStyle, CHARACTER_HAIR_STYLES, "short"); // 限定六種已實作髮型
  profile.appearance.faceExpression = choose(profile.appearance.faceExpression, ["happy", "smile", "neutral", "surprised"], "smile"); // 限定已實作臉部表情
  profile.appearance.eyebrowStyle = choose(profile.appearance.eyebrowStyle, ["soft", "straight", "arched"], "soft"); // 限定已實作眉型
  profile.appearance.faceFeature = choose(profile.appearance.faceFeature, ["none", "freckles", "star"], "none"); // 限定已實作臉部特徵
  profile.appearance.headScale = clamp(profile.appearance.headScale, 0.8, 1.2, 1); // 限制頭部比例避免造型失衡
  profile.appearance.bodyScale = clamp(profile.appearance.bodyScale, 0.8, 1.2, 1); // 限制身體寬度維持 Q 版風格
  profile.appearance.heightScale = clamp(profile.appearance.heightScale, 0.9, 1.1, 1); // 限制身高差異避免角色尺寸過大
  profile.appearance.eyeScale = clamp(profile.appearance.eyeScale, 0.7, 1.3, 1); // 限制眼睛縮放範圍
  profile.appearance.handScale = clamp(profile.appearance.handScale, 0.7, 1.3, 1); // 限制手掌縮放範圍
  profile.appearance.legLengthScale = clamp(profile.appearance.legLengthScale, 0.75, 1.25, 1); // 限制腿長比例
  profile.appearance.scale = clamp(profile.appearance.scale, 0.85, 1.2, 1); // 限制整體角色尺寸
  profile.appearance.blush = Boolean(profile.appearance.blush); // 正規化腮紅啟用狀態
  profile.appearance.skinColor = /^#[0-9a-fA-F]{6}$/.test(profile.appearance.skinColor) ? profile.appearance.skinColor : defaults.appearance.skinColor; // 保留有效膚色色碼
  profile.appearance.hairColor = /^#[0-9a-fA-F]{6}$/.test(profile.appearance.hairColor) ? profile.appearance.hairColor : defaults.appearance.hairColor; // 保留有效髮色色碼
  profile.appearance.eyeColor = /^#[0-9a-fA-F]{6}$/.test(profile.appearance.eyeColor) ? profile.appearance.eyeColor : defaults.appearance.eyeColor; // 保留有效眼睛色碼
  profile.outfit.type = choose(profile.outfit.type, ["tshirt", "shirt", "sweater", "jacket", "overalls", "skirt", "winter", "uniform"], "tshirt"); // 限定服裝選項
  ["topColor", "bottomColor", "shoesColor"].forEach(function (key) { if (!/^#[0-9a-fA-F]{6}$/.test(profile.outfit[key])) profile.outfit[key] = defaults.outfit[key]; }); // 驗證各服裝顏色
  Object.keys(profile.accessories).forEach(function (key) { profile.accessories[key].enabled = Boolean(profile.accessories[key].enabled); }); // 正規化所有配件啟用設定
  ["hat", "helmet", "glasses", "scarf", "backpack", "sideBag", "hairAccessory"].forEach(function (key) { const accessory = profile.accessories[key]; const original = defaults.accessories[key]; if (!/^#[0-9a-fA-F]{6}$/.test(accessory.color)) accessory.color = original.color; }); // 驗證所有獨立配件色碼
  profile.accessories.hat.style = choose(profile.accessories.hat.style, ["explorer", "beanie", "festive", "cap"], "beanie"); // 限定已實作帽型
  profile.pet.enabled = Boolean(profile.pet.enabled); // 正規化寵物預留啟用狀態
  profile.pet.type = choose(profile.pet.type, ["", "cat", "dog", "rabbit", "hedgehog", "fox"], ""); // 限定預留寵物種類
  profile.pet.name = String(profile.pet.name || "").trim().slice(0, 16); // 限制預留寵物名稱
  profile.pet.color = /^#[0-9a-fA-F]{6}$/.test(profile.pet.color) ? profile.pet.color : "#B8896B"; // 保留有效寵物色碼
  profile.pet.scale = clamp(profile.pet.scale, 0.25, 0.7, 0.4); // 限制預留寵物模型比例
  profile.pet.followDistance = clamp(profile.pet.followDistance, 0.4, 1.5, 0.8); // 限制預留寵物跟隨距離
  profile.behavior.walkSpeed = clamp(profile.behavior.walkSpeed, 0.6, 1.5, 1); // 限制 NPC 行走速度倍率
  profile.behavior.wanderRadius = clamp(profile.behavior.wanderRadius, 0.8, 3.5, 2.8); // 限制同島漫遊目的地的距離偏好
  profile.physics.collisionEnabled = Boolean(profile.physics.collisionEnabled); // 保存角色獨立碰撞開關
  profile.physics.collisionRadius = clamp(profile.physics.collisionRadius, 0.2, 0.8, 0.35); // 限制角色預留碰撞半徑
  profile.physics.personalSpace = clamp(profile.physics.personalSpace, 0.3, 1.5, 0.6); // 限制角色預留個人空間
  return profile; // 回傳已驗證的角色設定檔
} // 結束角色設定驗證程序
function createCapsuleGeometry(radius, cylinderLength, segments) { // 以旋轉曲面建立低多邊形膠囊幾何
  const halfCylinder = cylinderLength / 2; // 計算膠囊中央圓柱的半長
  const profile = []; // 儲存膠囊側面輪廓點
  for (let i = 0; i <= 3; i += 1) { // 由下往上描繪底部半球弧線
    const angle = -Math.PI / 2 + (i / 3) * (Math.PI / 2); // 計算底部半球輪廓角度
    profile.push(new THREE.Vector2(Math.cos(angle) * radius, -halfCylinder + Math.sin(angle) * radius)); // 加入底部弧線輪廓點
  } // 結束底部半球描繪
  profile.push(new THREE.Vector2(radius, halfCylinder)); // 延伸膠囊的直筒側面
  for (let i = 1; i <= 3; i += 1) { // 由下往上描繪頂部半球弧線
    const angle = (i / 3) * (Math.PI / 2); // 計算頂部半球輪廓角度
    profile.push(new THREE.Vector2(Math.cos(angle) * radius, halfCylinder + Math.sin(angle) * radius)); // 加入頂部弧線輪廓點
  } // 結束頂部半球描繪
  return new THREE.LatheGeometry(profile, segments || 7); // 回傳由低多邊形旋轉曲面構成的膠囊
} // 結束膠囊幾何建立程序
function createChibiGeometry(key, factory) { // 建立或重用 Q 版模型所需的幾何資源
  return characterGeometry("chibi:" + key, factory); // 以角色用途隔離共用幾何快取
} // 結束 Q 版幾何資源查詢
function createChibiBody(profile, model) { // 依體型建立服裝膠囊身體
  const torso = addMesh(createChibiGeometry("torso", function () { return createCapsuleGeometry(0.22, 0.34, 8); }), material(profileColor(profile.outfit.topColor, 0x638d9a)), model, 0, 0.39, 0); // 以共用膠囊幾何建立上衣與身體
  torso.scale.x = profile.appearance.bodyScale; // 以模型縮放調整身體寬度而不增加新幾何
  torso.scale.z = profile.appearance.bodyScale; // 讓身體深度維持相同比例
  torso.castShadow = true; // 保留角色身體柔和投影
  return torso; // 回傳身體網格供衣裝模組延伸
} // 結束身體模組
function createChibiFace(profile, model, headY, headRadius) { // 依設定產生膚色、五官、眉毛與表情
  const appearance = profile.appearance; // 取得臉部外觀資料
  const skin = material(profileColor(appearance.skinColor, 0xf1bd9b)); // 取得角色專屬膚色材質
  addMesh(createChibiGeometry("head", function () { return new THREE.SphereGeometry(0.26, 10, 8); }), skin, model, 0, headY, 0, false).scale.setScalar(appearance.headScale); // 以可調比例的球體建立 Q 版頭部
  const eyeGeometry = createChibiGeometry("eye", function () { return new THREE.SphereGeometry(0.026, 6, 5); }); // 重用低多邊形眼睛幾何
  const eyeMaterial = material(profileColor(appearance.eyeColor, 0x302a34)); // 依設定取得眼睛顏色
  const eyeScale = appearance.eyeScale; // 取得眼睛比例
  for (let side = -1; side <= 1; side += 2) { // 在左右兩側建立獨立眼睛
    const eye = addMesh(eyeGeometry, eyeMaterial, model, side * 0.085 * appearance.headScale, headY + 0.015 * appearance.headScale, headRadius * 0.91, false); // 在臉部放置設定顏色的圓眼
    eye.scale.set(eyeScale, eyeScale, Math.min(1.25, eyeScale + 0.12)); // 保留可辨識的眼睛大小變化
    const brow = addMesh(createChibiGeometry("eyebrow", function () { return createCapsuleGeometry(0.012, 0.045, 5); }), material(profileColor(appearance.hairColor, 0x49372f)), model, side * 0.085 * appearance.headScale, headY + 0.105 * appearance.headScale, headRadius * 0.87, false); // 在眼睛上方建立髮色眉毛
    brow.rotation.z = Math.PI / 2 + (appearance.eyebrowStyle === "arched" ? side * -0.16 : appearance.eyebrowStyle === "straight" ? 0 : side * -0.07); // 依設定將眉毛轉為水平並調整弧度
    if (appearance.blush) { // 依設定顯示柔和腮紅
      const blush = addMesh(createChibiGeometry("blush", function () { return new THREE.SphereGeometry(0.038, 6, 4); }), material(0xe98e9a), model, side * 0.15 * appearance.headScale, headY - 0.065 * appearance.headScale, headRadius * 0.82, false); // 以淡粉色橢圓點出腮紅
      blush.scale.set(1.2, 0.55, 0.38); // 將腮紅壓成自然的柔和斑點
    } // 結束腮紅顯示
  } // 結束雙眼、眉毛與腮紅建立
  const mouth = addMesh(createChibiGeometry("mouth", function () { return new THREE.SphereGeometry(0.05, 7, 5); }), material(0x96525a), model, 0, headY - 0.12 * appearance.headScale, headRadius * 0.9, false); // 以簡潔幾何呈現嘴部表情
  if (appearance.faceExpression === "neutral") mouth.scale.set(1, 0.18, 0.24); // 以平線表示平靜表情
  else if (appearance.faceExpression === "surprised") mouth.scale.set(0.35, 0.65, 0.28); // 以小圓嘴表示驚訝表情
  else mouth.scale.set(0.72, 0.35, 0.3); // 以柔和彎月狀嘴型表示微笑
  if (appearance.faceFeature === "freckles") { // 依角色資料加上雀斑特徵
    for (let side = -1; side <= 1; side += 2) { // 在左右臉頰各放置兩顆雀斑
      for (let dot = 0; dot < 2; dot += 1) addMesh(createChibiGeometry("freckle", function () { return new THREE.SphereGeometry(0.009, 5, 4); }), material(0x9d6d57), model, side * (0.13 + dot * 0.035), headY - 0.055 * appearance.headScale + dot * 0.018, headRadius * 0.89, false); // 放置低調的棕色雀斑
    } // 結束臉頰雀斑配置
  } else if (appearance.faceFeature === "star") addMesh(createChibiGeometry("face-star", function () { return new THREE.SphereGeometry(0.025, 5, 4); }), material(0xf0c85a), model, 0.17 * appearance.headScale, headY - 0.04 * appearance.headScale, headRadius * 0.88, false); // 以小星點作為可選臉部特徵
} // 結束臉部模組
function createChibiHair(profile, model, headY, headRadius) { // 建立六種低多邊形髮型與獨立髮色
  const appearance = profile.appearance; // 讀取目前角色的髮型及髮色
  const hair = material(profileColor(appearance.hairColor, 0x49372f)); // 建立專屬頭髮材質
  const cap = addMesh(createChibiGeometry("hair-cap", function () { return new THREE.SphereGeometry(0.275, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56); }), hair, model, 0, headY + 0.045 * appearance.headScale, 0, false); // 以共用半球建立髮帽基底
  cap.scale.set(appearance.headScale, 0.82 * appearance.headScale, appearance.headScale); // 依頭部大小貼合髮帽
  const style = appearance.hairStyle; // 取得目前髮型種類
  if (style === "medium" || style === "long") { // 為中長髮及長髮垂下兩側髮束
    for (let side = -1; side <= 1; side += 2) { // 建立頭部兩側髮束
      const lock = addMesh(createChibiGeometry(style + "-lock", function () { return createCapsuleGeometry(0.075, style === "long" ? 0.38 : 0.22, 6); }), hair, model, side * 0.205 * appearance.headScale, headY - (style === "long" ? 0.12 : 0.035), 0.045, false); // 依髮型長度延伸兩側頭髮
      lock.rotation.z = side * -0.08; // 讓髮束自然向外傾斜
    } // 結束兩側髮束
  } else if (style === "curly") { // 以數個共用小球呈現捲髮輪廓
    for (let curl = 0; curl < 5; curl += 1) { // 沿頭頂排列低多邊形捲髮
      const angle = -Math.PI * 0.8 + curl * Math.PI * 0.4; // 計算捲髮環繞位置
      addMesh(createChibiGeometry("curl", function () { return new THREE.SphereGeometry(0.12, 6, 5); }), hair, model, Math.cos(angle) * 0.19 * appearance.headScale, headY + 0.19 * appearance.headScale, Math.sin(angle) * 0.16 * appearance.headScale, false); // 加上圓潤捲髮團
    } // 結束捲髮排列
  } else if (style === "ponytail") { // 為馬尾髮型加上後側髮束
    addMesh(createChibiGeometry("ponytail-tie", function () { return new THREE.SphereGeometry(0.09, 7, 5); }), material(profileColor(profile.accessories.hairAccessory.color, 0xd8ae71)), model, 0, headY + 0.13 * appearance.headScale, -0.21 * appearance.headScale, false); // 以髮圈固定馬尾
    const tail = addMesh(createChibiGeometry("ponytail-tail", function () { return createCapsuleGeometry(0.075, 0.3, 6); }), hair, model, 0, headY - 0.03 * appearance.headScale, -0.3 * appearance.headScale, false); // 從後腦延伸一束低多邊形馬尾
    tail.rotation.x = Math.PI / 2; // 將馬尾朝角色背面延伸
  } else if (style === "bun") addMesh(createChibiGeometry("bun", function () { return new THREE.SphereGeometry(0.13, 7, 5); }), hair, model, 0, headY + 0.23 * appearance.headScale, -0.025, false); // 在頭頂加上圓潤包子頭
} // 結束髮型模組
function createChibiOutfit(profile, model, torso) { // 依服裝類型增加制服、外套、吊帶或裙裝細節
  const outfit = profile.outfit; // 讀取服裝設定
  const bottom = material(profileColor(outfit.bottomColor, 0x52566e)); // 取得下身服裝顏色
  const shoeMaterial = material(profileColor(outfit.shoesColor, 0xf0e3d3)); // 取得鞋子顏色
  const type = outfit.type; // 取得服裝類型
  if (type === "shirt") { // 為襯衫加上領口與前襟細節
    for (let side = -1; side <= 1; side += 2) { // 建立左右衣領片
      const collar = addMesh(createChibiGeometry("shirt-collar", function () { return new THREE.BoxGeometry(0.1, 0.11, 0.055); }), bottom, model, side * 0.065, 0.61, 0.2, false); // 在領口兩側增加對比色衣領
      collar.rotation.z = side * -0.28; // 讓衣領朝中央前襟自然傾斜
    } // 結束襯衫衣領建立
    addMesh(createChibiGeometry("shirt-placket", function () { return new THREE.BoxGeometry(0.025, 0.22, 0.025); }), bottom, model, 0, 0.46, 0.222, false); // 以窄色條表示襯衫前襟
  } // 結束襯衫外觀
  if (type === "jacket" || type === "winter") { // 為外套與冬季服裝添加前襟
    addMesh(createChibiGeometry("jacket-front", function () { return new THREE.BoxGeometry(0.28, 0.34, 0.045); }), bottom, model, 0, 0.42, 0.205, false); // 以對比色前襟表現外套層次
    addMesh(createChibiGeometry("jacket-collar", function () { return new THREE.BoxGeometry(0.19, 0.075, 0.07); }), material(profileColor(outfit.topColor, 0x638d9a)), model, 0, 0.61, 0.19, false); // 加上與外套不同色的衣領
  } else if (type === "overalls") { // 為吊帶褲添加胸前圍兜與肩帶
    addMesh(createChibiGeometry("overall-bib", function () { return new THREE.BoxGeometry(0.25, 0.2, 0.065); }), bottom, model, 0, 0.39, 0.205, false); // 建立吊帶褲胸前圍兜
    for (let side = -1; side <= 1; side += 2) addMesh(createChibiGeometry("overall-strap", function () { return new THREE.BoxGeometry(0.055, 0.25, 0.035); }), bottom, model, side * 0.11, 0.58, 0.19, false); // 連接圍兜與肩部吊帶
  } else if (type === "skirt") { // 為裙裝在腰部加上短裙外型
    const skirt = addMesh(createChibiGeometry("skirt", function () { return new THREE.CylinderGeometry(0.15, 0.25, 0.22, 7); }), bottom, model, 0, 0.24, 0, false); // 以低多邊形圓錐裙片呈現裙裝
    skirt.scale.x = profile.appearance.bodyScale; // 讓裙裝寬度與角色體型一致
    skirt.scale.z = profile.appearance.bodyScale; // 讓裙裝深度與角色體型一致
  } else if (type === "sweater") { // 為毛衣加入柔和針織條紋
    addMesh(createChibiGeometry("sweater-stripe", function () { return new THREE.BoxGeometry(0.31, 0.045, 0.025); }), bottom, model, 0, 0.38, 0.2, false); // 在毛衣胸前增加對比色織紋
    addMesh(createChibiGeometry("sweater-badge", function () { return new THREE.SphereGeometry(0.045, 6, 5); }), material(profileColor(profile.accessories.hat.color, 0xd8ae71)), model, 0.1, 0.53, 0.2, false); // 加上低調節慶毛衣徽章
  } else if (type === "uniform") { // 為工作制服加上識別徽章
    addMesh(createChibiGeometry("outfit-badge", function () { return new THREE.BoxGeometry(0.11, 0.09, 0.035); }), material(profileColor(profile.accessories.hat.color, 0xd8ae71)), model, 0.11, 0.48, 0.21, false); // 以暖色小徽章區分制服或毛衣
  } // 結束服裝類型外觀分支
  torso.material = material(profileColor(outfit.topColor, 0x638d9a)); // 套用指定上衣色彩至膠囊身體
  return { bottom: bottom, shoes: shoeMaterial }; // 回傳褲裝及鞋子材質供四肢模組使用
} // 結束服裝模組
function createChibiLimbs(profile, model, outfitMaterials) { // 建立可行走動畫控制的手腳關節群組
  const arms = []; // 儲存左右肩關節供原有步行動畫使用
  const legs = []; // 儲存左右髖關節供原有步行動畫使用
  const skin = material(profileColor(profile.appearance.skinColor, 0xf1bd9b)); // 共用目前角色的手部膚色
  for (let side = -1; side <= 1; side += 2) { // 分別建立左右手臂與腿部
    const armJoint = new THREE.Group(); // 建立手臂肩關節群組
    armJoint.position.set(side * (0.22 * profile.appearance.bodyScale + 0.05), 0.66, 0); // 依身體寬度定位肩膀
    addMesh(createChibiGeometry("arm", function () { return createCapsuleGeometry(0.085, 0.28, 6); }), material(profileColor(profile.outfit.topColor, 0x638d9a)), armJoint, 0, -0.19, 0, false); // 以共用膠囊建立衣袖
    const hand = addMesh(createChibiGeometry("hand", function () { return new THREE.SphereGeometry(0.075, 7, 5); }), skin, armJoint, 0, -0.4, 0.015, false); // 建立球形手掌
    hand.scale.setScalar(profile.appearance.handScale); // 依角色資料縮放手部大小
    model.add(armJoint); // 將手臂掛入模型根群組
    arms.push(armJoint); // 保存肩關節供 animateWalk 使用
    const legJoint = new THREE.Group(); // 建立髖部關節群組
    legJoint.position.set(side * 0.115, 0.22, 0); // 將腿部關節固定在身體下方
    const leg = addMesh(createChibiGeometry("leg", function () { return createCapsuleGeometry(0.09, 0.3, 6); }), outfitMaterials.bottom, legJoint, 0, -0.18, 0, false); // 以共用膠囊建立下身與腿部
    leg.scale.y = profile.appearance.legLengthScale; // 依設定調整腿長且保留既有關節
    const shoe = addMesh(createChibiGeometry("shoe", function () { return createCapsuleGeometry(0.07, 0.1, 6); }), outfitMaterials.shoes, legJoint, 0, -0.4 * profile.appearance.legLengthScale, 0.055, false); // 在腿部末端安裝指定顏色鞋子
    shoe.rotation.x = Math.PI / 2; // 將鞋子膠囊轉為朝向角色前方
    model.add(legJoint); // 將腿部掛入模型根群組
    legs.push(legJoint); // 保存髖關節供 animateWalk 使用
  } // 結束左右四肢建立
  return { arms: arms, legs: legs }; // 回傳原有行走動畫所需的關節參照
} // 結束肢體模組
function createChibiAccessories(profile, model, headY, headRadius) { // 建立可分別啟用及換色的角色配件
  const accessories = profile.accessories; // 取得所有獨立配件設定
  if (accessories.helmet.enabled) { // 判斷是否配戴安全帽
    const helmet = material(profileColor(accessories.helmet.color, 0xf0bf50)); // 取得安全帽設定顏色
    addMesh(createChibiGeometry("helmet-brim", function () { return new THREE.CylinderGeometry(0.31, 0.28, 0.1, 8); }), helmet, model, 0, headY + headRadius + 0.025, 0, false); // 建立安全帽帽簷
    addMesh(createChibiGeometry("helmet-top", function () { return new THREE.SphereGeometry(0.28, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); }), helmet, model, 0, headY + headRadius + 0.025, 0, false); // 建立安全帽圓頂
  } // 結束安全帽配件
  if (accessories.hat.enabled) { // 判斷是否配戴一般帽子
    const hat = material(profileColor(accessories.hat.color, 0xd8ae71)); // 取得帽子設定顏色
    if (accessories.hat.style === "explorer") { // 建立森林探險帽
      addMesh(createChibiGeometry("explorer-hat-brim", function () { return new THREE.CylinderGeometry(0.34, 0.34, 0.055, 8); }), hat, model, 0, headY + headRadius * 0.83, 0, false); // 建立寬帽簷
      addMesh(createChibiGeometry("explorer-hat-top", function () { return new THREE.CylinderGeometry(0.23, 0.25, 0.18, 7); }), hat, model, 0, headY + headRadius + 0.1, 0, false); // 建立探險帽頂
    } else if (accessories.hat.style === "festive") { // 建立聖誕節尖帽
      addMesh(createChibiGeometry("festive-hat", function () { return new THREE.ConeGeometry(0.22, 0.42, 7); }), hat, model, 0, headY + headRadius + 0.18, 0, false); // 以低多邊形尖帽呈現節慶造型
      addMesh(createChibiGeometry("festive-pom", function () { return new THREE.SphereGeometry(0.06, 6, 5); }), material(0xf6eee9), model, 0, headY + headRadius + 0.4, 0, false); // 在帽尖加上白色絨球
    } else { // 為毛帽與日常帽建立柔和帽冠
      addMesh(createChibiGeometry("beanie", function () { return new THREE.SphereGeometry(0.275, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62); }), hat, model, 0, headY + headRadius * 0.82, 0, false); // 以半球帽冠表現毛帽
      addMesh(createChibiGeometry("beanie-rim", function () { return new THREE.CylinderGeometry(0.28, 0.28, 0.07, 8); }), hat, model, 0, headY + headRadius * 0.78, 0, false); // 加上毛帽翻摺帽緣
    } // 結束一般帽型分支
  } // 結束一般帽子配件
  if (accessories.glasses.enabled) { // 判斷是否配戴眼鏡
    const glasses = material(profileColor(accessories.glasses.color, 0x57495f)); // 取得鏡框顏色
    const frame = createChibiGeometry("glasses-frame", function () { return new THREE.TorusGeometry(0.055, 0.009, 4, 8); }); // 重用低多邊形圓形鏡框
    for (let side = -1; side <= 1; side += 2) addMesh(frame, glasses, model, side * 0.085 * profile.appearance.headScale, headY + 0.015 * profile.appearance.headScale, headRadius * 0.99, false); // 在左右眼前安裝鏡框
    addMesh(createChibiGeometry("glasses-bridge", function () { return new THREE.BoxGeometry(0.045, 0.012, 0.012); }), glasses, model, 0, headY + 0.015 * profile.appearance.headScale, headRadius * 0.99, false); // 連接兩側鏡框
  } // 結束眼鏡配件
  if (accessories.scarf.enabled) { // 判斷是否配戴圍巾
    const scarf = material(profileColor(accessories.scarf.color, 0xb84e5b)); // 取得圍巾設定顏色
    const collar = addMesh(createChibiGeometry("scarf-collar", function () { return new THREE.TorusGeometry(0.16, 0.055, 5, 9); }), scarf, model, 0, 0.68, 0, false); // 以環狀幾何圍住角色頸部
    collar.rotation.x = Math.PI / 2; // 將圍巾環轉為水平
    addMesh(createChibiGeometry("scarf-tail", function () { return new THREE.BoxGeometry(0.075, 0.24, 0.045); }), scarf, model, 0.1, 0.54, 0.19, false); // 在胸前垂下一段圍巾尾端
  } // 結束圍巾配件
  if (accessories.backpack.enabled) { // 判斷是否背上後背包
    const pack = material(profileColor(accessories.backpack.color, 0x9d5960)); // 取得背包及肩帶顏色
    addMesh(createChibiGeometry("backpack", function () { return new THREE.BoxGeometry(0.34, 0.4, 0.18); }), pack, model, 0, 0.47, -0.23); // 在角色背後加上個人化背包
    for (let side = -1; side <= 1; side += 2) addMesh(createChibiGeometry("backpack-strap", function () { return new THREE.BoxGeometry(0.065, 0.43, 0.06); }), pack, model, side * 0.17, 0.55, -0.12, false); // 以同色肩帶連接背包
  } // 結束背包配件
  if (accessories.sideBag.enabled) { // 判斷是否攜帶側背包
    const sideBag = material(profileColor(accessories.sideBag.color, 0x668c8a)); // 取得側背包顏色
    addMesh(createChibiGeometry("side-bag", function () { return new THREE.BoxGeometry(0.19, 0.22, 0.12); }), sideBag, model, 0.28, 0.42, 0.04); // 在角色腰側掛上小包
    addMesh(createChibiGeometry("side-bag-strap", function () { return new THREE.BoxGeometry(0.035, 0.42, 0.035); }), sideBag, model, 0.19, 0.57, -0.02, false); // 加上斜背肩帶
  } // 結束側背包配件
  if (accessories.hairAccessory.enabled) addMesh(createChibiGeometry("hair-accessory", function () { return new THREE.SphereGeometry(0.065, 6, 5); }), material(profileColor(accessories.hairAccessory.color, 0xe6d58a)), model, -0.22 * profile.appearance.headScale, headY + 0.12 * profile.appearance.headScale, headRadius * 0.72, false); // 在髮側加上可換色髮飾
} // 結束角色配件模組
function createChibiModel(profile) { // 依集中設定檔組合完整低多邊形角色模型
  const model = new THREE.Group(); // 建立可整體替換且不影響角色根節點的外觀模型
  const headRadius = 0.26 * profile.appearance.headScale; // 計算頭部實際半徑
  const bodyTop = 0.39 + 0.17 + 0.22 * profile.appearance.bodyScale; // 依身體寬度推算頭身銜接高度
  const headY = bodyTop + headRadius; // 將球形頭部安置於身體上方
  model.scale.y = profile.appearance.heightScale; // 以有限比例調整角色高度而不改變行走根節點
  const torso = createChibiBody(profile, model); // 建立身體與上衣基礎
  createChibiFace(profile, model, headY, headRadius); // 建立頭部與五官
  createChibiHair(profile, model, headY, headRadius); // 建立設定髮型與髮色
  const outfitMaterials = createChibiOutfit(profile, model, torso); // 建立服裝層次及下身材質
  const joints = createChibiLimbs(profile, model, outfitMaterials); // 建立具行走動畫參照的四肢
  createChibiAccessories(profile, model, headY, headRadius); // 建立可獨立切換及設定色彩的配件
  model.userData.arms = joints.arms; // 保存既有手臂動畫參照
  model.userData.legs = joints.legs; // 保存既有腿部動畫參照
  return model; // 回傳完成的角色外觀群組
} // 結束角色模型組合程序
function colorNumberToHex(color) { // 將舊式數值色彩轉換成設定檔色碼
  return "#" + ("000000" + Number(color).toString(16)).slice(-6); // 回傳固定六碼十六進位色彩
} // 結束舊色碼轉換程序
function makeChibi(options) { // 依角色設定檔以模組方式建立可自訂 Q 版人物
  const settings = options || {}; // 接受位置、角色設定檔或傳統簡易外觀參數
  let profile = settings.profile || (settings.appearance ? settings : null); // 優先採用集中設定檔
  if (!profile) { // 相容未提供完整 profile 的舊式 makeChibi 呼叫
    const id = settings.id || "custom_character_" + (Object.keys(characterProfiles).length + 1); // 為自訂角色建立唯一資料識別碼
    profile = getOrCreateCharacterProfile(id, settings.name || "自訂居民", settings.role || "resident", settings.islandIndex === undefined ? 2 : settings.islandIndex, Object.keys(characterProfiles).length); // 先建立完整預設設定
    if (settings.shirtColor !== undefined) profile.outfit.topColor = colorNumberToHex(settings.shirtColor); // 相容舊式上衣色彩參數
    if (settings.hairColor !== undefined) profile.appearance.hairColor = colorNumberToHex(settings.hairColor); // 相容舊式頭髮色彩參數
    if (settings.helmet !== undefined) profile.accessories.helmet.enabled = Boolean(settings.helmet); // 相容舊式安全帽布林參數
    if (settings.backpack !== undefined) profile.accessories.backpack.enabled = Boolean(settings.backpack); // 相容舊式背包布林參數
    if (settings.scale !== undefined) profile.appearance.scale = settings.scale; // 相容舊式整體縮放參數
  } // 結束舊式角色參數相容
  normalizeCharacterProfile(profile); // 確保直接傳入的角色設定符合模型與介面支援範圍
  const character = new THREE.Group(); // 建立可保留位置與互動資料的角色根群組
  character.position.set(settings.x || 0, settings.y || 0, settings.z || 0); // 將角色放在指定島嶼座標
  character.scale.setScalar(profile.appearance.scale); // 依設定檔整體比例縮放角色
  const model = createChibiModel(profile); // 依頭臉、頭髮、身體、衣裝、四肢及配件組合模型
  character.add(model); // 將可替換外觀保存在穩定根節點下
  character.userData.profile = profile; // 將角色設定存回根群組供編輯與重建使用
  character.userData.characterModel = model; // 保存模型群組供即時預覽安全替換
  character.userData.isChibi = true; // 標記此角色支援 Q 版外觀編輯
  character.userData.arms = model.userData.arms; // 保留原有手臂行走動畫參照
  character.userData.legs = model.userData.legs; // 保留原有腿部行走動畫參照
  character.userData.baseY = settings.y || 0; // 記錄角色原始高度供玩家動畫使用
  (islandBuildGroup || scene).add(character); // 將角色加入目前浮島高度群組或主場景
  refreshCharacterCollisionBounds(character); // 依模型實際尺寸與整體縮放建立碰撞體
  walkers.push(character); // 維持既有角色行走動畫登記
  return character; // 回傳根群組供移動、互動及相機追蹤
} // 結束 Q 版角色建立程序
function refreshCharacterPickMeshes(descriptor) { // 更新外觀重建後角色射線選取所用的網格清單
  descriptor.pickMeshes = []; // 清除已移除模型的舊網格參照
  descriptor.object.traverse(function (child) { if (child.isMesh) registerWorldPickMesh(descriptor, child); }); // 僅收集角色自身目前存在的網格並標記互動資料
} // 結束角色射線網格更新
function registerWorldCharacter(object, category, name, islandIndex, focusOffset, profile) { // 將實際角色集中登記供觀察與個人化使用
  const characterProfile = profile || object.userData.profile || null; // 讀取角色既有設定檔或相容空值
  if (!worldRegistry[category]) throw new Error("無效的角色分類：" + category); // 明確拒絕無法統計的角色分類
  if (characterProfile && worldRegistry.characters.some(function (item) { return item.id === characterProfile.id; })) throw new Error("角色 ID 必須唯一：" + characterProfile.id); // 防止觀察選單與外觀資料互相覆蓋
  if (characterProfile) object.userData.profile = characterProfile; // 將設定檔集中連結至實際角色根物件
  const descriptor = { id: characterProfile ? characterProfile.id : "camera-character-" + worldRegistry.characters.length, type: "character", object: object, category: category, name: characterProfile ? characterProfile.name : name, islandIndex: islandIndex, focusOffset: focusOffset, profile: characterProfile, pickMeshes: [] }; // 以設定檔唯一 ID 建立角色索引
  object.traverse(function (child) { if (child.isMesh) registerWorldPickMesh(descriptor, child); }); // 收集角色網格並連結角色資訊卡資料
  object.userData.cameraCharacterId = descriptor.id; // 將觀察角色識別碼存回 3D 物件
  worldRegistry.characters.push(descriptor); // 登記唯一角色清單供選取介面使用
  worldRegistry[category].push(descriptor); // 只加入一個實際角色分類供資訊面板計數
  return descriptor; // 回傳角色資料供玩家與介面追蹤
} // 結束角色登記程序
function animateWalk(time) { // 以正弦擺動關節並讓角色沿路徑散步
  const elapsed = time === undefined ? p5Api.frameCount / 60 : time; // 使用呼叫時間或目前動畫影格計算步伐
  for (let i = 0; i < walkers.length; i += 1) { // 逐一更新所有島上的行人
    const walker = walkers[i]; // 取得目前行人與其關節資料
    const walk = walker.userData.walk; // 讀取此角色的散步路徑
    if (!walk) { // 檢查角色是否已設定行走路徑
      continue; // 未設定路徑時略過此角色
    } // 結束路徑資料檢查
    const phase = elapsed * walk.speed + walk.phase; // 計算目前角色的步伐相位
    const stride = Math.sin(phase * 5); // 使用正弦波產生自然往返步幅
    const targetX = walk.centerX + Math.cos(phase) * walk.radiusX; // 計算橢圓步道本影格的目標水平位置
    const targetZ = walk.centerZ + Math.sin(phase) * walk.radiusZ; // 計算橢圓步道本影格的目標深度位置
    const moveX = targetX - walker.position.x; // 取得 NPC 到目標位置的水平位移
    const moveZ = targetZ - walker.position.z; // 取得 NPC 到目標位置的深度位移
    const distance = Math.hypot(moveX, moveZ); // 計算 NPC 本影格路徑距離
    const bounds = getCharacterCollisionBounds(walker); // 依模型縮放限制 NPC 的碰撞檢查步距
    const maxStep = Math.min(MAX_CHARACTER_STEP_DISTANCE, Math.max(0.01, bounds.radius / 4)); // 確保 NPC 每次碰撞取樣不超過自身半徑四分之一
    const steps = Math.max(1, Math.ceil(distance / maxStep)); // 將 NPC 路徑細分成安全的小步
    let floorHeight = walkSurfaceHeightAt(walker.position.x, walker.position.z); // 取得 NPC 目前腳下平台或橋面高度
    const parentWorldY = walker.parent ? walker.parent.getWorldPosition(new THREE.Vector3()).y : 0; // 取得 NPC 所屬島嶼群組高度以轉回父節點局部座標
    for (let step = 1; step <= steps; step += 1) { // 逐步檢查 NPC 至目標位置的完整路徑
      const nextX = walker.position.x + moveX / steps; // 計算本次 NPC 水平位置
      const nextZ = walker.position.z + moveZ / steps; // 計算本次 NPC 深度位置
      const nextFloor = walkSurfaceHeightAt(nextX, nextZ); // 取得候選位置的地面世界高度
      if (nextFloor === null || !canOccupyPosition(nextX, nextZ, walker, floorHeight, true, nextFloor)) break; // 遇到懸空、過陡高差、靜態障礙或玩家時停止 NPC
      walker.position.set(nextX, nextFloor - parentWorldY + Math.abs(stride) * 0.025, nextZ); // 沿安全路徑更新 NPC 局部位置並保留踏步起伏
      floorHeight = nextFloor; // 以新地面高度作為下一小步的高度連續基準
    } // 結束 NPC 細分碰撞移動
    walker.rotation.y = Math.atan2(-Math.sin(phase) * walk.radiusX, Math.cos(phase) * walk.radiusZ); // 讓角色面向散步路徑的前進方向
    walker.userData.legs[0].rotation.x = stride * 0.46; // 以前後擺動左腿表現步伐
    walker.userData.legs[1].rotation.x = -stride * 0.46; // 以前後擺動右腿表現步伐
    walker.userData.arms[0].rotation.x = -stride * 0.38; // 讓左手與右腿交錯擺動
    walker.userData.arms[1].rotation.x = stride * 0.38; // 讓右手與左腿交錯擺動
  } // 結束行人動畫迴圈
} // 結束行走動畫程序
function createTree(x, y, z) { // 使用圓柱、圓錐與球體拼出低多邊形聖誕樹
  addObstacle(x, z, 0.5, 2.4); // 依樹幹與樹冠寬度登記角色和相機避讓範圍
  const trunk = material(0x76513e); // 設定樹幹的棕色材質
  const green = material(0x3e806f); // 設定樹冠的深綠色材質
  worldPickOccluders.push(addMesh(new THREE.CylinderGeometry(0.12, 0.16, 0.62, 6), trunk, scene, x, y + 0.31, z)); // 讓樹幹阻擋射線穿透至後方角色
  const lower = addMesh(new THREE.ConeGeometry(0.75, 0.9, 6), green, scene, x, y + 0.79, z); // 建立聖誕樹下層樹冠
  const middle = addMesh(new THREE.ConeGeometry(0.56, 0.82, 6), material(0x4c927b), scene, x, y + 1.23, z); // 建立聖誕樹中層樹冠
  worldPickOccluders.push(lower, middle, addMesh(new THREE.ConeGeometry(0.37, 0.72, 6), material(0x59a087), scene, x, y + 1.65, z)); // 讓各層樹冠阻擋後方角色的選取射線
  lower.rotation.y = Math.PI / 6; // 稍微轉動下層樹冠以呈現多面效果
  middle.rotation.y = -Math.PI / 8; // 反向轉動中層樹冠避免輪廓重疊
  worldPickOccluders.push(addMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), material(0xffd477), scene, x, y + 2.04, z)); // 將樹頂星飾納入可見物件遮擋測試
  const ornaments = [0xe87b83, 0xffd477, 0x9bc7de, 0xf1a9d2]; // 設定聖誕球的繽紛色彩
  for (let i = 0; i < 7; i += 1) { // 在樹冠周圍掛上彩球
    const angle = (i / 7) * Math.PI * 2; // 計算彩球環繞角度
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.105, 7, 5), material(ornaments[i % ornaments.length], 0.35)); // 建立球狀聖誕裝飾
    ball.position.set(x + Math.cos(angle) * 0.47, y + 0.96 + (i % 2) * 0.28, z + Math.sin(angle) * 0.47); // 將彩球掛在樹冠周邊
    ball.castShadow = true; // 讓聖誕球產生柔和陰影
    (islandBuildGroup || scene).add(ball); // 將聖誕球加入目前島嶼或主場景
    worldPickOccluders.push(ball); // 讓前景彩球不會被射線穿透
  } // 結束彩球掛飾迴圈
} // 結束聖誕樹建立程序
function createBench(x, y, z) { // 使用方塊與圓柱組合木製長椅
  addObstacleBox(x, z - 0.05, 1.18, 0.62, 0.9); // 將椅面與椅背範圍登記為需避開的障礙
  const wood = material(0x98664f); // 設定木椅的暖棕色材質
  const metal = material(0x50516a); // 設定椅腳的深色金屬材質
  for (let i = 0; i < 3; i += 1) { // 建立三片平行椅面木板
    addMesh(new THREE.BoxGeometry(1.18, 0.11, 0.17), wood, scene, x, y + 0.42, z - 0.18 + i * 0.18); // 放置椅面木板
  } // 結束椅面建立迴圈
  addMesh(new THREE.BoxGeometry(1.18, 0.45, 0.13), wood, scene, x, y + 0.77, z - 0.3); // 建立椅背木板
  for (let side = -1; side <= 1; side += 2) { // 分別建立左右兩側椅腳
    addMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.43, 5), metal, scene, x + side * 0.43, y + 0.2, z); // 放置圓柱椅腳
  } // 結束椅腳建立迴圈
} // 結束長椅建立程序
function createLamp(x, y, z) { // 使用圓柱與發光球體組合路燈
  addObstacle(x, z, 0.16, 1.55); // 將燈柱登記為需避開的實體物件
  const post = material(0x47445e); // 設定路燈柱的深紫灰材質
  addMesh(new THREE.CylinderGeometry(0.07, 0.11, 1.38, 6), post, scene, x, y + 0.69, z); // 建立六角形燈柱
  addMesh(new THREE.BoxGeometry(0.34, 0.1, 0.34), post, scene, x, y + 1.38, z); // 建立方形燈罩頂蓋
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: lightsEnabled ? 0xffd78a : 0x777589 })); // 建立可切換亮暗的燈泡
  glow.position.set(x, y + 1.2, z); // 將燈泡放入燈罩中
  (islandBuildGroup || scene).add(glow); // 將燈泡加入目前島嶼或主場景
  decorations.push(glow); // 記錄燈泡以供介面切換
  const lampLight = new THREE.PointLight(0xffcc79, 0.55, 3.2, 2); // 建立小範圍暖色燈光
  lampLight.position.set(x, y + 1.17, z); // 設定燈光位置
  lampLight.visible = lightsEnabled; // 依照目前設定控制燈光
  (islandBuildGroup || scene).add(lampLight); // 將路燈光源加入目前島嶼或主場景
  decorations.push(lampLight); // 記錄光源以供介面切換
} // 結束路燈建立程序
function addBeam(start, end, width, height, surface, parent) { // 在兩點之間建立長方體橫梁
  const dx = end.x - start.x; // 計算橫梁的水平差
  const dz = end.z - start.z; // 計算橫梁的深度差
  const direction = new THREE.Vector3(dx, end.y - start.y, dz); // 建立包含高度差的橫梁方向
  const length = direction.length(); // 計算橫梁的立體長度
  const beam = addMesh(new THREE.BoxGeometry(length, height, width), surface, parent, (start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2, true); // 建立並置中長方體橫梁
  const horizontalLength = Math.hypot(dx, dz); // 分離橋面水平方向長度以保持橋寬水平
  const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-dz, dx)); // 先依平面方向旋轉橋面且不傾斜側向寬度
  const pitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(end.y - start.y, horizontalLength)); // 僅沿橋樑前進方向調整坡度
  beam.quaternion.copy(yaw).multiply(pitch); // 組合平面轉向與縱向坡度以維持橋面高度橫向連續
  return beam; // 回傳橫梁供呼叫端使用
} // 結束橫梁建立程序
function createBridges() { // 建立中央主島連往三座衛星島的紅色坡橋
  const red = material(0xd56470, 0.52); // 設定節慶紅色欄杆材質
  const deck = material(0xd6b9a2); // 設定橋面的淺木色材質
  const satelliteIndexes = [0, 1, 3]; // 指定三座圍繞中央主島的衛星島
  const main = islandCenters[2]; // 取得位於原點的中央聖誕市集
  for (let link = 0; link < satelliteIndexes.length; link += 1) { // 逐一由主島連接三座衛星島
    const satelliteIndex = satelliteIndexes[link]; // 取得目前相連的衛星島索引
    const satellite = islandCenters[satelliteIndex]; // 取得目前衛星島中心位置
    const dx = satellite[0] - main[0]; // 計算主島至衛星島的水平差
    const dz = satellite[1] - main[1]; // 計算主島至衛星島的深度差
    const distance = Math.sqrt(dx * dx + dz * dz); // 計算兩座島嶼間的水平距離
    const ux = dx / distance; // 計算坡橋方向的水平單位向量
    const uz = dz / distance; // 計算坡橋方向的深度單位向量
    let startX = main[0] + ux * 1.93; // 設定坡橋在主島上的預設入口水平位置
    let startZ = main[1] + uz * 1.93; // 設定坡橋在主島上的預設入口深度位置
    if (satelliteIndex === 0) { startX = -2.3; startZ = -0.2; } // 將西北橋口放在避開禮物堆的島緣通道
    if (satelliteIndex === 1) { startX = 2.2; startZ = -0.2; } // 將東北橋口放在市集攤位外的島緣通道
    if (satelliteIndex === 3) { startX = 1.3; startZ = 1.9; } // 將南側橋口放在聖誕樹與攤位以外的開放通道
    let endX = satellite[0] - ux * 1.93; // 設定坡橋抵達衛星島邊緣的預設水平位置
    let endZ = satellite[1] - uz * 1.93; // 設定坡橋抵達衛星島邊緣的預設深度位置
    if (satelliteIndex === 1) { endX = 3.4; endZ = -2.9; } // 將東北島橋口接至房屋以外的西側地面
    if (satelliteIndex === 3) { endX = 0.4; endZ = 5.5; } // 將南側橋口接至房屋與長椅以外的島緣步道
    const start = { x: startX, y: islandElevations[2] + 0.245, z: startZ }; // 建立避開市集物件的主島橋口
    const end = { x: endX, y: islandElevations[satelliteIndex] + 0.245, z: endZ }; // 建立不與衛星島建築重疊的橋面出口
    const bridgeDx = end.x - start.x; // 計算實際橋面方向的水平差
    const bridgeDz = end.z - start.z; // 計算實際橋面方向的深度差
    const bridgeDistance = Math.hypot(bridgeDx, bridgeDz); // 計算避障後橋面的實際長度
    if (bridgeDistance < 0.55) { // 跳過距離過短的相鄰平台
      continue; // 避免在重疊平台之間生成橋面
    } // 結束橋樑長度檢查
    const bridgeDeck = addBeam(start, end, 1.8, 0.16, deck, scene); // 加寬窄橋面以容納角色並保留尋路網格通道
    walkSurfaces.push(bridgeDeck); // 將橋面登記為可行走區域
    bridgeDeck.userData.npcBridgeIndex = bridgeCorridors.length; // 將橋面索引提供給路人單一通行預約
    bridgeCorridors.push({ start: { x: start.x, z: start.z }, end: { x: end.x, z: end.z }, halfWidth: 0.58 }); // 保存窄橋中心線及路人安全通行寬度
    const perpendicular = { x: -bridgeDz / bridgeDistance * 0.78, z: bridgeDx / bridgeDistance * 0.78 }; // 將欄杆移至橋面外側以保留符合角色半徑的通行寬度
    for (let side = -1; side <= 1; side += 2) { // 在橋面兩側建立紅色扶手
      const offset = { x: perpendicular.x * side, z: perpendicular.z * side }; // 計算目前欄杆側邊偏移
      const railStart = { x: start.x + offset.x, y: start.y + 0.72, z: start.z + offset.z }; // 設定扶手起點高於坡橋地面的高度
      const railEnd = { x: end.x + offset.x, y: end.y + 0.72, z: end.z + offset.z }; // 設定扶手終點高於坡橋地面的高度
      addBeam(railStart, railEnd, 0.11, 0.12, red, scene); // 建立連續紅色扶手
      addObstacleSegment(railStart, railEnd, 0.055, 0.06, 0.12); // 將橋面兩側扶手加入沿坡變化的靜態碰撞
      const posts = Math.max(2, Math.floor(bridgeDistance / 1.15)); // 依避障後橋長計算欄杆柱數量
      for (let post = 0; post <= posts; post += 1) { // 等距放置橋面欄杆柱
        const ratio = post / posts; // 計算欄杆柱在線段上的比例
        const px = start.x + (end.x - start.x) * ratio + offset.x; // 計算欄杆柱水平位置
        const pz = start.z + (end.z - start.z) * ratio + offset.z; // 計算欄杆柱深度位置
        const postY = start.y + (end.y - start.y) * ratio + 0.36; // 依坡橋高度內插欄杆柱中心
        addMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.66, 6), red, scene, px, postY, pz); // 建立短圓柱紅色欄杆柱
      } // 結束單側欄杆柱迴圈
    } // 結束兩側欄杆建立迴圈
  } // 結束三座衛星島連接迴圈
} // 結束橋樑建立程序
function addSideGarland(center, outline) { // 沿不規則平台的外側排列聖誕花環與彩燈
  const garland = material(0x386f63); // 設定深綠色花環材質
  const bulbs = [0xf08a98, 0xffd27d, 0xbba0ed, 0x91cfca]; // 設定花環上的彩燈顏色
  for (let i = 0; i < outline.length; i += 1) { // 沿平台輪廓逐段排列裝飾
    const a = outline[i]; // 取得目前輪廓頂點
    const b = outline[(i + 1) % outline.length]; // 取得下一個輪廓頂點
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]); // 計算目前側邊長度
    const count = Math.max(1, Math.ceil(length / 0.33)); // 計算側邊裝飾點數
    for (let point = 0; point < count; point += 1) { // 沿目前平台側邊均勻放置裝飾
      const ratio = point / count; // 計算目前裝飾的位置比例
      const x = center[0] + a[0] + (b[0] - a[0]) * ratio; // 計算裝飾的水平位置
      const z = center[1] - (a[1] + (b[1] - a[1]) * ratio); // 轉換形狀座標為場景深度座標
      addMesh(new THREE.SphereGeometry(0.09, 6, 5), garland, scene, x, -0.02, z, false); // 以深綠球體點綴平台側緣
      if (point % 3 === 0) { // 間隔放置彩色聖誕燈泡
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 5), new THREE.MeshBasicMaterial({ color: bulbs[(point + i) % bulbs.length] })); // 建立彩色發光燈泡
        bulb.position.set(x, 0.02, z); // 將燈泡掛在平台側面
        (islandBuildGroup || scene).add(bulb); // 將燈泡加入目前島嶼或主場景
        decorations.push(bulb); // 記錄燈泡以供介面切換
      } // 結束彩燈間隔檢查
    } // 結束單側裝飾迴圈
  } // 結束平台輪廓裝飾迴圈
} // 結束側面花環建立程序
function createSnowfall() { // 建立可動畫的立體雪花群
  const snowMaterial = new THREE.MeshBasicMaterial({ color: 0xf4eeff }); // 設定雪花的淡紫白色材質
  for (let i = 0; i < snowflakes.length; i += 1) { // 將 p5 初始化的雪花轉為 3D 球體
    const flake = snowflakes[i]; // 讀取雪花初始資料
    flake.mesh = new THREE.Mesh(new THREE.SphereGeometry(flake.size, 5, 4), snowMaterial); // 建立低多邊形雪花球
    flake.mesh.position.set(flake.x, flake.y, flake.z); // 設定雪花初始位置
    scene.add(flake.mesh); // 將雪花加入場景
  } // 結束雪花網格建立迴圈
} // 結束飄雪建立程序
function createStampMarkers() { // 在三維場景中建立五個集章地面圓圈
  for (let i = 0; i < stampPoints.length; i += 1) { // 逐一建立集章地面標記
    const stamp = stampPoints[i]; // 取得目前集章地點資料
    const descriptor = { id: "stamp-" + stamp.number, type: "stamp", name: stamp.name, islandIndex: stamp.quizIslandIndex === undefined ? -1 : stamp.quizIslandIndex, description: stamp.description, stampIndex: i, object: null, pickMeshes: [] }; // 建立與島名標籤分離的集章物件資料
    const color = stamp.completed ? 0x55b77a : 0xf29a38; // 依集章狀態選擇綠色或橘色
    const discMaterial = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }); // 建立半透明地面圓圈材質
    const disc = new THREE.Mesh(new THREE.CircleGeometry(stamp.radius, 32), discMaterial); // 建立清晰可見的橘色集章區域
    disc.rotation.x = -Math.PI / 2; // 將圓面轉為水平地面方向
    disc.position.set(stamp.x, stamp.y + 0.012, stamp.z); // 將集章圓圈放在平台或橋面上
    disc.renderOrder = 2; // 讓透明集章圓圈顯示在地面上層
    scene.add(disc); // 將地面集章區域加入場景
    const ringMaterial = new THREE.MeshBasicMaterial({ color: color, depthWrite: false, side: THREE.DoubleSide }); // 建立醒目的集章圈外框材質
    const ring = new THREE.Mesh(new THREE.RingGeometry(stamp.radius * 0.8, stamp.radius, 32), ringMaterial); // 建立橘色或綠色外圈
    ring.rotation.x = -Math.PI / 2; // 將外圈轉為水平圓環
    ring.position.set(stamp.x, stamp.y + 0.028, stamp.z); // 讓外圈稍微高於地面圓面
    ring.renderOrder = 3; // 確保外圈顯示在半透明圓面上方
    scene.add(ring); // 將外圈加入場景
    stamp.disc = disc; // 儲存圓面以便集章後改色
    stamp.ring = ring; // 儲存外圈以便集章後改色
    descriptor.object = disc; // 使用實際地面圓圈作為任務資訊的模型參照
    stamp.worldObject = descriptor; // 保存集章資訊供場景選取使用
    registerWorldPickMesh(descriptor, disc); // 允許點擊可見圓面查看集章狀態
    registerWorldPickMesh(descriptor, ring); // 允許點擊集章外圈查看任務資訊
  } // 結束地面集章標記迴圈
} // 結束集章標記建立程序
function updateStampProgress() { // 檢查主角是否走進任何集章圓圈
  for (let i = 0; i < stampPoints.length; i += 1) { // 逐一檢查五個集章地點
    const stamp = stampPoints[i]; // 取得目前檢查的集章地點
    const reached = Math.hypot(playerCharacter.position.x - stamp.x, playerCharacter.position.z - stamp.z) <= stamp.radius; // 判斷玩家是否已走進目前地點
    if (stamp.quizIslandIndex === 4 && !reached) bridgeQuizTriggered = false; // 玩家離開雲橋範圍後允許下次重新開啟測驗
    if (reached && stamp.quizIslandIndex === 4 && !(window.islandQuizCompleted || [])[4] && !bridgeQuizTriggered) { // 玩家第一次走進雲橋時開啟第五個地點題目
      bridgeQuizTriggered = true; // 避免關閉測驗後因仍站在圈內立刻重複開啟
      if (window.openIslandQuiz) window.openIslandQuiz(4); // 開啟雲橋步道的數學示例題
      continue; // 本次移動不再進行印章領取
    } // 結束雲橋步道測驗觸發
    if (stamp.quizIslandIndex !== undefined && !(window.islandQuizCompleted || [])[stamp.quizIslandIndex]) { // 確認島嶼老師測驗已經全部答對
      continue; // 未完成此地點題目前不允許領取集章
    } // 結束教師測驗集章條件檢查
    if (stamp.completed || Math.hypot(playerCharacter.position.x - stamp.x, playerCharacter.position.z - stamp.z) > stamp.radius) { // 略過已完成或距離尚遠的地點
      continue; // 繼續檢查下一個集章圓圈
    } // 結束集章距離判斷
    completeStamp(i); // 完成可領取地點的集章
  } // 結束集章圓圈檢查
} // 結束集章進度更新程序
function completeStamp(index) { // 將指定集章標記為完成並更新地面顏色
  const stamp = stampPoints[index]; // 取得指定集章資料
  if (!stamp || stamp.completed) return; // 防止無效索引或重複領取印章
  stamp.completed = true; // 記錄此地點印章已經領取
  activeStampIndex = index; // 顯示剛完成地點的介紹
  stamp.disc.material.color.setHex(0xf29a38); // 將地面圓圈改為實心橘色
  stamp.ring.material.color.setHex(0xf29a38); // 保持地面圓圈外框為橘色
  stamp.disc.material.transparent = false; // 完成後改為不透明實心橘色圓圈
  stamp.disc.material.opacity = 1; // 將實心橘色圓圈填滿不透明度
  updatePassportUi(); // 同步更新 HTML 探險護照進度與地點狀態
} // 結束指定集章更新程序
window.awardIslandStamp = function (islandIndex) { // 提供數學測驗完成時的集章獎勵入口
  const stampIndexByIsland = [0, 1, 3, 2, 4]; // 將五個地點依既有集章索引對應
  const stampIndex = stampIndexByIsland[islandIndex]; // 取得該島老師對應的印章索引
  if (stampIndex !== undefined) completeStamp(stampIndex); // 地點題目全部答對時更新對應的實心橘色集章圈
}; // 結束老師測驗集章獎勵入口
function addObstacle(x, z, radius, height) { // 登記角色與相機需要避開的樹木、建築或攤位
  const islandHeight = islandBuildGroup ? islandBuildGroup.position.y : 0; // 取得目前障礙所屬浮島的世界高度
  solidObstacles.push({ x: x, z: z, radius: radius, baseY: islandHeight + 0.245, topY: islandHeight + 0.245 + (height || 2.4) }); // 登記障礙水平範圍與垂直高度
} // 結束障礙登記程序
function addObstacleBox(x, z, width, depth, height) { // 依物件實際長寬建立矩形碰撞範圍
  addObstacle(x, z, Math.hypot(width, depth) / 2, height); // 保留圓形外框供相機避障使用
  const obstacle = solidObstacles[solidObstacles.length - 1]; // 取得剛加入的障礙資料
  obstacle.halfWidth = width / 2; // 記錄矩形碰撞範圍的水平半寬
  obstacle.halfDepth = depth / 2; // 記錄矩形碰撞範圍的深度半寬
} // 結束矩形障礙物登記
function addObstacleSegment(start, end, radius, baseOffset, height) { // 以斜坡線段登記橋欄的靜態碰撞
  const baseYStart = start.y - baseOffset; // 計算橋欄線段起點的碰撞底部高度
  const baseYEnd = end.y - baseOffset; // 計算橋欄線段終點的碰撞底部高度
  solidObstacles.push({ x: (start.x + end.x) / 2, z: (start.z + end.z) / 2, radius: radius, segmentStart: { x: start.x, z: start.z }, segmentEnd: { x: end.x, z: end.z }, baseY: Math.min(baseYStart, baseYEnd), topY: Math.max(baseYStart, baseYEnd) + height, baseYStart: baseYStart, baseYEnd: baseYEnd, segmentHeight: height }); // 保存橋欄線段及沿坡變化的垂直範圍
} // 結束橋欄碰撞登記
function refreshCharacterCollisionBounds(character) { // 依角色模型世界包圍盒更新碰撞半徑與身高
  if (!character) return; // 略過尚未建立的角色
  character.updateWorldMatrix(true, true); // 更新角色與模型矩陣以取得正確縮放後尺寸
  const model = character.userData.characterModel || character; // 優先使用可替換的角色模型作為尺寸來源
  const box = new THREE.Box3().setFromObject(model); // 取得包含配件與四肢的模型世界包圍盒
  if (box.isEmpty()) throw new Error("無法建立角色碰撞體：模型包圍盒為空。"); // 明確指出無法計算碰撞尺寸的模型
  const size = box.getSize(new THREE.Vector3()); // 取得角色模型的實際三軸尺寸
  const rootPosition = character.getWorldPosition(new THREE.Vector3()); // 取得角色根節點目前世界座標
  const profile = character.userData.profile; // 讀取角色碰撞設定與整體比例
  const configuredRadius = profile && profile.physics ? profile.physics.collisionRadius * Math.max(Math.abs(character.scale.x), Math.abs(character.scale.z)) : playerRadius; // 將設定半徑依模型整體比例縮放
  const modelRadius = Math.max(size.x, size.z) / 2; // 以模型實際水平寬度推算碰撞半徑
  const enabled = !profile || !profile.physics || profile.physics.collisionEnabled !== false; // 保留角色設定中的碰撞啟用開關
  character.userData.collisionBounds = { radius: Math.max(configuredRadius, modelRadius), height: Math.max(size.y, 0.1), bottomOffset: Math.min(0, box.min.y - rootPosition.y), enabled: enabled }; // 保存縮放後碰撞半徑、身高與腳底偏移
} // 結束角色碰撞尺寸更新
function getCharacterCollisionBounds(character) { // 取得角色啟用後的碰撞半徑與垂直範圍
  const bounds = character && character.userData.collisionBounds; // 讀取角色快取的實際模型尺寸
  if (!bounds) return { radius: playerRadius, height: 1.55, bottomOffset: 0, enabled: true }; // 未註冊角色暫用玩家尺寸避免無效判斷
  return { radius: bounds.enabled ? bounds.radius : 0, displayRadius: bounds.radius, height: bounds.height, bottomOffset: bounds.bottomOffset, enabled: bounds.enabled }; // 回傳碰撞啟用狀態及除錯顯示尺寸
} // 結束角色碰撞尺寸取得
function getWorldCharacterCollision(character) { // 依角色目前世界座標計算動態碰撞圓柱
  const position = character.getWorldPosition(new THREE.Vector3()); // 取得含浮島高度的角色根座標
  const bounds = getCharacterCollisionBounds(character); // 取得依模型與縮放計算的碰撞尺寸
  const bottomY = position.y + bounds.bottomOffset; // 計算碰撞體腳底世界高度
  return { x: position.x, z: position.z, bottomY: bottomY, topY: bottomY + bounds.height, radius: bounds.radius, displayRadius: bounds.displayRadius || bounds.radius, enabled: bounds.enabled }; // 回傳目前世界位置及垂直範圍
} // 結束動態角色碰撞範圍計算
function isSameCharacterBody(first, second) { // 識別同一角色根節點及其替換後的子模型
  if (!first || !second) return false; // 不將未建立物件視為同一角色
  const firstModel = first.userData && first.userData.characterModel; // 取得移動者目前外觀子模型
  const secondModel = second.userData && second.userData.characterModel; // 取得候選碰撞角色的外觀子模型
  const contains = function (root, child) { let current = child; while (current) { if (current === root) return true; current = current.parent; } return false; }; // 沿父節點檢查根物件與角色子模型關係
  return first === second || firstModel === second || secondModel === first || contains(first, second) || contains(first, secondModel) || contains(second, first) || contains(second, firstModel); // 排除自身、重複根物件及同一角色的子模型
} // 結束相同角色辨識
function getDynamicCollisionCharacters(mover) { // 分別取得玩家或 NPC 本次應檢查的動態角色
  if (!mover) return []; // 沒有移動者時不建立動態碰撞清單
  const movingPlayer = isSameCharacterBody(mover, playerCharacter); // 允許玩家根節點或其子模型沿用相同自我排除規則
  const role = mover.userData && mover.userData.profile && mover.userData.profile.role; // 讀取移動者角色類型
  const categories = movingPlayer ? ["residents", "teachers", "owners"] : ["resident", "teacher", "islandOwner"].indexOf(role) !== -1 ? ["players", "residents", "teachers", "owners"] : []; // 依玩家或一般 NPC 選擇應避讓的角色分類
  const seen = new Set(); // 避免重複登記的角色被重複列為碰撞物
  return worldRegistry.characters.filter(function (descriptor) { // 只回傳需要參與即時碰撞的唯一角色根節點
    const object = descriptor.object; // 取得候選角色根節點
    if (categories.indexOf(descriptor.category) === -1 || !object || isSameCharacterBody(object, mover) || seen.has(object)) return false; // 排除分類不符、自身、子模型及重複登記
    seen.add(object); // 記錄已加入的角色根節點
    return true; // 保留其他動態角色作為即時障礙
  }); // 結束動態角色清單篩選
} // 結束動態角色清單篩選
function getObstacleClosestPoint(obstacle, x, z) { // 計算點到矩形、圓形或橋欄線段的最近水平位置
  if (obstacle.segmentStart && obstacle.segmentEnd) { // 處理橋欄斜坡線段
    const dx = obstacle.segmentEnd.x - obstacle.segmentStart.x; // 計算線段水平長度分量
    const dz = obstacle.segmentEnd.z - obstacle.segmentStart.z; // 計算線段深度長度分量
    const lengthSquared = dx * dx + dz * dz; // 計算線段長度平方
    const ratio = lengthSquared > 0 ? Math.max(0, Math.min(1, ((x - obstacle.segmentStart.x) * dx + (z - obstacle.segmentStart.z) * dz) / lengthSquared)) : 0; // 將投影比例限制在線段端點之間
    return { x: obstacle.segmentStart.x + dx * ratio, z: obstacle.segmentStart.z + dz * ratio, ratio: ratio }; // 回傳線段最近點與坡面比例
  } // 結束橋欄線段檢查
  if (obstacle.halfWidth !== undefined) return { x: Math.max(obstacle.x - obstacle.halfWidth, Math.min(obstacle.x + obstacle.halfWidth, x)), z: Math.max(obstacle.z - obstacle.halfDepth, Math.min(obstacle.z + obstacle.halfDepth, z)), ratio: 0 }; // 將座標限制於矩形物件外框
  return { x: obstacle.x, z: obstacle.z, ratio: 0 }; // 圓形障礙以中心作為最近點
} // 結束障礙最近點計算
function getObstacleVerticalRange(obstacle, ratio) { // 取得靜態障礙在最近點處的實際高度範圍
  if (obstacle.segmentStart && obstacle.segmentEnd) { // 沿橋欄線段內插坡面高度
    const bottomY = obstacle.baseYStart + (obstacle.baseYEnd - obstacle.baseYStart) * ratio; // 計算最近點處的碰撞底部高度
    return { bottomY: bottomY, topY: bottomY + obstacle.segmentHeight }; // 回傳橋欄最近點的碰撞垂直範圍
  } // 結束橋欄高度內插
  return { bottomY: obstacle.baseY, topY: obstacle.topY }; // 回傳一般障礙的固定垂直範圍
} // 結束靜態障礙高度查詢
function isVerticalRangeOverlapping(firstBottom, firstTop, secondBottom, secondTop) { // 判斷兩個物件的身體高度是否實際重疊
  return firstBottom < secondTop && firstTop > secondBottom; // 只讓垂直範圍相交的物件進入水平碰撞檢查
} // 結束垂直碰撞範圍檢查
function walkSurfaceHeightAt(x, z) { // 使用垂直射線取得平台或橋面的實際高度
  navigationRaycaster.set(new THREE.Vector3(x, 8, z), new THREE.Vector3(0, -1, 0)); // 從角色上方垂直向下發射射線
  navigationRaycaster.far = 12; // 將射線限制在島嶼與橋面高度範圍
  const hits = navigationRaycaster.intersectObjects(walkSurfaces, false); // 只測試已登記的可行走表面
  return hits.length > 0 ? hits[0].point.y : null; // 回傳最高的可行走面高度或空值
} // 結束地面高度取樣程序
function isWalkableAt(x, z, actorRadius, centerHeight) { // 確認角色中心與腳掌都有連續高度的平台或橋面支撐
  const floorHeight = centerHeight === undefined ? walkSurfaceHeightAt(x, z) : centerHeight; // 取得中心位置有效的世界地面高度
  if (floorHeight === null) { // 檢查角色中心是否位於有效地面
    return false; // 禁止角色走進島嶼與橋面之間的空隙
  } // 結束角色中心支撐檢查
  const supportRadius = Math.max(playerRadius, actorRadius || 0) * 0.76; // 依角色實際水平尺寸設定腳掌邊緣取樣距離
  const supports = [[supportRadius, 0], [-supportRadius, 0], [0, supportRadius], [0, -supportRadius]]; // 設定四個腳掌支撐取樣方向
  for (let i = 0; i < supports.length; i += 1) { // 確認角色腳掌四周均有地面
    const supportHeight = walkSurfaceHeightAt(x + supports[i][0], z + supports[i][1]); // 取得目前腳掌取樣點的地面高度
    if (supportHeight === null || Math.abs(supportHeight - floorHeight) > MAX_WALK_STEP_HEIGHT) { // 禁止腳掌懸空或跨越不合理的地面高差
      return false; // 不讓角色踏出平台或橋面的外緣
    } // 結束腳掌支撐檢查
  } // 結束四周地面取樣
  return true; // 所有腳掌取樣點都有支撐時允許通行
} // 結束地面可行走檢查
function canOccupyPosition(x, z, mover, previousFloorHeight, includeDynamic, knownFloorHeight, collisionResult) { // 檢查指定角色與地面的靜態及即時動態碰撞
  const actor = mover || playerCharacter; // 使用移動角色或玩家尺寸判定靜態通行範圍
  const actorBounds = getCharacterCollisionBounds(actor); // 取得依模型尺寸與整體縮放更新的碰撞資料
  const actorRadius = actorBounds.enabled ? actorBounds.radius : 0; // 依角色碰撞開關決定實際水平半徑
  const floorHeight = knownFloorHeight === undefined ? walkSurfaceHeightAt(x, z) : knownFloorHeight; // 重用尋路節點高度或取樣目前候選地面
  if (collisionResult) { collisionResult.blockedByDynamic = false; collisionResult.blockingCharacter = null; collisionResult.blockingObject = ""; collisionResult.reason = ""; } // 重設本次碰撞回報資料
  if (floorHeight === null || isWalkableAt(x, z, actorRadius, floorHeight) === false) { // 檢查角色腳下支撐與身體寬度是否安全
    if (collisionResult) { collisionResult.blockingObject = "平台邊界或空隙"; collisionResult.reason = "地面或腳掌支撐不足"; } // 記錄無地面或平台邊緣作為阻擋原因
    return false; // 禁止角色走進浮島間的空隙
  } // 結束可行走表面檢查
  if (previousFloorHeight !== undefined && previousFloorHeight !== null && Math.abs(floorHeight - previousFloorHeight) > MAX_WALK_STEP_HEIGHT) { if (collisionResult) { collisionResult.blockingObject = "地面高度"; collisionResult.reason = "高度差超過可行走範圍"; } return false; } // 限制連續移動不會跨越不合理的橋面或平台高度差
  const actorBottomY = floorHeight + actorBounds.bottomOffset; // 計算角色腳底實際碰撞高度
  const actorTopY = actorBottomY + actorBounds.height; // 計算角色頭頂實際碰撞高度
  for (let i = 0; i < solidObstacles.length; i += 1) { // 逐一檢查樹木、房屋與攤位
    const obstacle = solidObstacles[i]; // 取得目前檢查的障礙物
    const closest = getObstacleClosestPoint(obstacle, x, z); // 取得角色與障礙物最近的水平位置
    const verticalRange = getObstacleVerticalRange(obstacle, closest.ratio); // 取得最近點實際碰撞高度
    if (!isVerticalRangeOverlapping(actorBottomY, actorTopY, verticalRange.bottomY, verticalRange.topY)) continue; // 高度沒有重疊時略過此障礙
    const distanceX = x - closest.x; // 計算角色至障礙最近點的水平差
    const distanceZ = z - closest.z; // 計算角色至障礙最近點的深度差
    const minimumDistance = obstacle.halfWidth !== undefined ? actorRadius : obstacle.radius + actorRadius; // 矩形以角色半徑外擴，圓形及線段合併雙方半徑
    if (Math.hypot(distanceX, distanceZ) < minimumDistance) { // 檢查角色身體是否進入障礙物水平範圍
      if (collisionResult) { collisionResult.blockingObject = obstacle.name || (obstacle.segmentStart ? "橋欄" : "靜態障礙"); collisionResult.reason = "靜態碰撞範圍重疊"; } // 記錄造成阻擋的靜態物件類型
      return false; // 禁止角色穿過建築或樹幹
    } // 結束障礙物碰撞檢查
  } // 結束障礙物清單迴圈
  const checkDynamic = includeDynamic === undefined ? Boolean(mover) : includeDynamic; // 只有實際移動角色時才即時檢查動態角色
  if (checkDynamic && mover) { // 將居民、教師與島主作為即時位置障礙而不烘焙進靜態網格
    const characters = getDynamicCollisionCharacters(mover); // 依移動者角色類型篩選需要避讓的角色
    for (let i = 0; i < characters.length; i += 1) { // 逐一檢查目前世界座標的動態角色
      const character = characters[i].object; // 取得目前需要避讓的居民、老師、島主或玩家
      if (!character) continue; // 忽略尚未建立的玩家節點
      const other = getWorldCharacterCollision(character); // 取得動態角色最新世界位置與碰撞體
      if (!other.enabled || !isVerticalRangeOverlapping(actorBottomY, actorTopY, other.bottomY, other.topY)) continue; // 排除碰撞停用或垂直高度分離的角色
      if (Math.hypot(x - other.x, z - other.z) < actorRadius + other.radius) { // 檢查兩個角色的水平圓柱是否相交
        if (collisionResult) { collisionResult.blockedByDynamic = true; collisionResult.blockingCharacter = character; collisionResult.blockingObject = characters[i].name || characters[i].id || "動態角色"; collisionResult.reason = "動態角色碰撞範圍重疊"; } // 回報造成阻擋的動態角色供尋路及除錯面板使用
        return false; // 禁止玩家或 NPC 穿過對方身體
      } // 結束動態角色水平碰撞判斷
    } // 結束動態角色碰撞清單
  } // 結束動態角色即時檢查
  return true; // 位置有地面且沒有障礙物時允許通行
} // 結束角色位置檢查
function gridKey(ix, iz) { // 建立可行走網格節點的唯一鍵值
  return ix + ":" + iz; // 以網格行列組成字串索引
} // 結束網格鍵值建立程序
function buildNavigationGrid() { // 預先取樣島嶼與橋面並建立尋路網格
  scene.updateMatrixWorld(true); // 在第一次繪製前更新地形世界座標供射線使用
  const columns = Math.floor((navigationBounds.maxX - navigationBounds.minX) / navigationStep) + 1; // 計算網格欄數
  const rows = Math.floor((navigationBounds.maxZ - navigationBounds.minZ) / navigationStep) + 1; // 計算網格列數
  navigationGrid.clear(); // 清空舊有的尋路節點
  for (let iz = 0; iz < rows; iz += 1) { // 逐列建立尋路節點
    for (let ix = 0; ix < columns; ix += 1) { // 逐欄建立尋路節點
      const node = { ix: ix, iz: iz, x: navigationBounds.minX + ix * navigationStep, z: navigationBounds.minZ + iz * navigationStep, floorY: null, walkable: false, g: Infinity, f: Infinity, parent: null, closed: false }; // 建立含地形高度與 A* 狀態的網格節點
      node.floorY = walkSurfaceHeightAt(node.x, node.z); // 將靜態地形高度保存在固定網格供高度連續檢查
      node.walkable = node.floorY !== null && canOccupyPosition(node.x, node.z, null, null, false, node.floorY); // 固定網格只納入靜態障礙而不烘焙 NPC 位置
      navigationGrid.set(gridKey(ix, iz), node); // 將節點放入網格索引
    } // 結束單列網格建立
  } // 結束網格建置迴圈
  buildNavigationComponents(); // 只在靜態網格建立後標記 A* 可達區域及各島節點
} // 結束尋路網格建立程序
function buildNavigationComponents() { // 以靜態 A* 鄰接規則標記各節點連通區
  navigationIslandNodes = [[], [], [], []]; // 重設四島的可選目的地清單
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // 使用與 A* 相同的八方向鄰點
  let componentId = 0; // 依序編號彼此不連通的靜態路網
  for (const node of navigationGrid.values()) { // 逐一尋找尚未分類的可行走節點
    node.componentId = -1; // 清除舊的連通區標記
    node.islandIndex = -1; // 清除舊的所屬島嶼標記
  } // 結束節點標記重設
  for (const start of navigationGrid.values()) { // 由每個未分類的節點開始廣度優先走訪
    if (!start.walkable || start.componentId !== -1) continue; // 略過障礙節點與已完成分類的節點
    const queue = [start]; // 建立目前連通區的走訪佇列
    let queueIndex = 0; // 以游標讀取佇列避免反覆搬移陣列
    start.componentId = componentId; // 將起點標記為目前連通區
    while (queueIndex < queue.length) { // 逐一探索所有可達節點
      const current = queue[queueIndex]; // 讀取目前處理的可行走節點
      queueIndex += 1; // 移至佇列中的下一個節點
      for (let i = 0; i < directions.length; i += 1) { // 使用與 A* 相同的八個移動方向
        const direction = directions[i]; // 讀取目前探索方向
        const next = navigationGrid.get(gridKey(current.ix + direction[0], current.iz + direction[1])); // 取得相鄰網格節點
        if (!next || !next.walkable || next.componentId !== -1 || Math.abs(next.floorY - current.floorY) > MAX_WALK_STEP_HEIGHT) continue; // 略過靜態障礙、已分類或高度不連續的節點
        if (direction[0] !== 0 && direction[1] !== 0) { // 斜向移動時禁止切過障礙物邊角
          const sideX = navigationGrid.get(gridKey(current.ix + direction[0], current.iz)); // 取得斜向水平側格
          const sideZ = navigationGrid.get(gridKey(current.ix, current.iz + direction[1])); // 取得斜向垂直側格
          if (!sideX || !sideZ || !sideX.walkable || !sideZ.walkable) continue; // 僅允許 A* 可安全通過的斜向連線
        } // 結束斜向切角檢查
        next.componentId = componentId; // 將相鄰節點加入目前連通區
        queue.push(next); // 排入佇列以繼續搜尋相鄰節點
      } // 結束相鄰節點探索
    } // 結束連通區走訪
    componentId += 1; // 為下一個不連通區域保留新識別碼
  } // 結束連通區分類
  for (const node of navigationGrid.values()) { // 將島面節點依實際座標分類供目的地抽樣
    if (!node.walkable) continue; // 不將障礙或平台外節點加入島嶼清單
    for (let islandIndex = 0; islandIndex < islandCenters.length; islandIndex += 1) { // 比對四座島嶼中心與地面高度
      const center = islandCenters[islandIndex]; // 讀取候選島嶼中心座標
      const level = islandElevations[islandIndex] + 0.245; // 計算候選島嶼頂面世界高度
      if (Math.hypot(node.x - center[0], node.z - center[1]) <= 2.85 && Math.abs(node.floorY - level) <= 0.035) { // 排除坡橋並限定在島面範圍內
        node.islandIndex = islandIndex; // 保存此可行走節點所屬的島嶼
        navigationIslandNodes[islandIndex].push(node); // 加入該島可供 A* 選取的目的地
        break; // 每個網格節點最多屬於一座島
      } // 結束島面節點範圍檢查
    } // 結束島嶼分類
  } // 結束島面節點收集
} // 結束靜態路網連通區建立
function nearestWalkableNode(x, z, maxDistance) { // 尋找角色或滑鼠目標附近最近的可行走節點
  const baseX = Math.round((x - navigationBounds.minX) / navigationStep); // 計算目標附近的網格欄
  const baseZ = Math.round((z - navigationBounds.minZ) / navigationStep); // 計算目標附近的網格列
  const range = Math.ceil(maxDistance / navigationStep); // 計算需要搜尋的網格範圍
  let nearest = null; // 儲存最近的有效節點
  let nearestDistance = maxDistance; // 設定節點搜尋的最大距離
  for (let iz = baseZ - range; iz <= baseZ + range; iz += 1) { // 搜尋目標周圍的網格列
    for (let ix = baseX - range; ix <= baseX + range; ix += 1) { // 搜尋目標周圍的網格欄
      const node = navigationGrid.get(gridKey(ix, iz)); // 取得目前附近的網格節點
      if (!node || !node.walkable) { // 排除不存在或被障礙封鎖的節點
        continue; // 繼續搜尋其他鄰近位置
      } // 結束節點通行檢查
      const distance = Math.hypot(node.x - x, node.z - z); // 計算節點與目標的平面距離
      if (distance <= nearestDistance) { // 比較目前節點是否更靠近目標
        nearest = node; // 記錄較近的可行走節點
        nearestDistance = distance; // 更新目前最近距離
      } // 結束最近節點比較
    } // 結束周圍網格欄搜尋
  } // 結束周圍網格列搜尋
  return nearest; // 回傳最近節點或無可行走節點的空值
} // 結束最近節點搜尋
function pushPathHeap(heap, item) { // 將 A* 搜尋節點加入最小優先佇列
  let index = heap.length; // 記錄新節點的初始索引
  heap.push(item); // 將新節點放入佇列尾端
  while (index > 0) { // 逐層調整堆積順序
    const parentIndex = Math.floor((index - 1) / 2); // 計算父節點索引
    if (heap[parentIndex].score <= item.score) { // 檢查父節點是否已有較小成本
      break; // 符合最小堆積順序時停止
    } // 結束父節點成本檢查
    heap[index] = heap[parentIndex]; // 將較大成本的父節點往下移
    index = parentIndex; // 繼續檢查上一層節點
  } // 結束堆積上移程序
  heap[index] = item; // 將新節點放在正確的堆積位置
} // 結束優先佇列加入程序
function popPathHeap(heap) { // 取出 A* 優先佇列中成本最低的節點
  const first = heap[0]; // 記錄成本最低的堆頂節點
  const last = heap.pop(); // 移除佇列末端節點
  if (heap.length > 0) { // 檢查是否仍有其他節點
    let index = 0; // 從堆頂開始調整堆積
    while (true) { // 逐層尋找新堆頂的正確位置
      const left = index * 2 + 1; // 計算左子節點索引
      const right = left + 1; // 計算右子節點索引
      if (left >= heap.length) { // 檢查目前節點是否已沒有子節點
        break; // 到達堆積底部時結束調整
      } // 結束子節點存在檢查
      const child = right < heap.length && heap[right].score < heap[left].score ? right : left; // 選擇成本較低的子節點
      if (last.score <= heap[child].score) { // 檢查末端節點是否可維持最小堆積
        break; // 符合堆積順序時停止
      } // 結束末端節點成本檢查
      heap[index] = heap[child]; // 將較小成本的子節點往上移
      index = child; // 繼續往下檢查下一層
    } // 結束堆積下移程序
    heap[index] = last; // 將末端節點放入正確位置
  } // 結束剩餘佇列調整
  return first; // 回傳成本最低的節點
} // 結束優先佇列取出程序
function findWalkPath(startX, startZ, endX, endZ) { // 以 A* 尋找平台、橋面與障礙之間的路徑
  const start = nearestWalkableNode(startX, startZ, 0.85); // 尋找主角附近的起點節點
  const goal = nearestWalkableNode(endX, endZ, 1.25); // 尋找點擊目標附近的可行走終點
  if (!start || !goal) { // 檢查起點與終點是否位於可走地面
    return []; // 找不到有效端點時不建立路徑
  } // 結束路徑端點檢查
  if (start === goal) { // 檢查主角是否已經位於目標網格
    return [{ x: goal.x, z: goal.z }]; // 回傳短路徑以便微調到目標位置
  } // 結束起終點相同檢查
  for (const node of navigationGrid.values()) { // 重設網格節點的 A* 搜尋資料
    node.g = Infinity; // 清除舊的起點成本
    node.f = Infinity; // 清除舊的預估總成本
    node.parent = null; // 清除舊的路徑父節點
    node.closed = false; // 重新開啟節點供本次搜尋使用
  } // 結束搜尋狀態重設
  const heap = []; // 建立 A* 最小優先佇列
  start.g = 0; // 設定起點累積成本為零
  start.f = Math.hypot(goal.x - start.x, goal.z - start.z); // 設定起點到終點的直線估價
  pushPathHeap(heap, { node: start, score: start.f }); // 將起點加入優先佇列
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; // 設定八方向鄰接網格
  while (heap.length > 0) { // 持續搜尋直到抵達目標或沒有可行路徑
    const entry = popPathHeap(heap); // 取出目前成本最低的節點
    const current = entry.node; // 取得目前正在檢查的網格節點
    if (current.closed || entry.score > current.f + 0.000001) { // 排除已處理或過期的優先佇列項目
      continue; // 繼續搜尋其他候選節點
    } // 結束重複節點檢查
    current.closed = true; // 標記目前節點已完成檢查
    if (current === goal) { // 檢查是否已找到目標節點
      const path = []; // 建立反向回溯路徑
      let step = goal; // 從終點開始回溯
      while (step) { // 沿父節點回到起點
        path.push({ x: step.x, z: step.z }); // 記錄目前路徑位置
        step = step.parent; // 移至前一個搜尋節點
      } // 結束路徑回溯
      path.reverse(); // 將反向路徑轉回由起點前往終點的順序
      if (Math.hypot(path[0].x - startX, path[0].z - startZ) > 0.04) { // 檢查主角是否需先接上起點網格
        path.unshift({ x: startX, z: startZ }); // 將主角目前位置加入路徑起點
      } // 結束起點補入檢查
      return smoothWalkPath(path); // 平滑網格折線後回傳行走路徑
    } // 結束終點抵達檢查
    for (let i = 0; i < directions.length; i += 1) { // 逐一探索八方向鄰接節點
      const direction = directions[i]; // 取得目前探索方向
      const next = navigationGrid.get(gridKey(current.ix + direction[0], current.iz + direction[1])); // 取得該方向的網格節點
      if (!next || !next.walkable || next.closed) { // 排除越界、障礙或已處理節點
        continue; // 繼續檢查下一個方向
      } // 結束鄰接節點有效性檢查
      if (direction[0] !== 0 && direction[1] !== 0) { // 檢查斜向移動是否可能切過障礙物邊角
        const sideX = navigationGrid.get(gridKey(current.ix + direction[0], current.iz)); // 取得斜向路徑的水平側格
        const sideZ = navigationGrid.get(gridKey(current.ix, current.iz + direction[1])); // 取得斜向路徑的垂直側格
        if (!sideX || !sideZ || !sideX.walkable || !sideZ.walkable) { // 禁止沿障礙物對角穿越
          continue; // 改走相鄰的安全方向
        } // 結束斜向切角檢查
      } // 結束對角移動檢查
      if (Math.abs(next.floorY - current.floorY) > MAX_WALK_STEP_HEIGHT) continue; // 禁止 A* 尋路跨越橋面或平台之間不合理的高度差
      const cost = current.g + navigationStep * (direction[0] !== 0 && direction[1] !== 0 ? Math.SQRT2 : 1); // 計算移至鄰格的累積距離
      if (cost >= next.g) { // 檢查目前路徑是否比既有路徑更差
        continue; // 保留較短的既有路徑
      } // 結束路徑成本比較
      next.parent = current; // 記錄鄰格的前一個路徑節點
      next.g = cost; // 更新鄰格的累積距離
      next.f = cost + Math.hypot(goal.x - next.x, goal.z - next.z); // 更新鄰格的總估價
      pushPathHeap(heap, { node: next, score: next.f }); // 將鄰格加入最小優先佇列
    } // 結束鄰接節點探索
  } // 結束 A* 路徑搜尋
  return []; // 所有網格都搜尋完仍無路徑時回傳空陣列
} // 結束 A* 尋路程序
function getNearestIslandIndex(x, z) { // 依世界座標找出路人目前最近的島嶼
  let nearestIndex = 0; // 以森林島作為初始最近島嶼
  let nearestDistance = Infinity; // 初始化島嶼中心距離
  for (let i = 0; i < islandCenters.length; i += 1) { // 逐一比較四座島嶼
    const distance = Math.hypot(x - islandCenters[i][0], z - islandCenters[i][1]); // 計算路人到島嶼中心的水平距離
    if (distance < nearestDistance) { nearestIndex = i; nearestDistance = distance; } // 保存目前最近的島嶼
  } // 結束島嶼中心搜尋
  return nearestIndex; // 回傳目前最近島嶼索引
} // 結束最近島嶼查詢
function getBridgeCorridorIndex(x, z, margin) { // 判斷座標是否位於某一座斜橋的專用通道
  for (let i = 0; i < bridgeCorridors.length; i += 1) { // 逐一測試三座中央連接橋
    const bridge = bridgeCorridors[i]; // 讀取目前橋樑中心線
    const dx = bridge.end.x - bridge.start.x; // 計算橋樑水平向量
    const dz = bridge.end.z - bridge.start.z; // 計算橋樑深度向量
    const lengthSquared = dx * dx + dz * dz; // 計算橋樑長度平方
    const ratio = ((x - bridge.start.x) * dx + (z - bridge.start.z) * dz) / lengthSquared; // 投影角色至橋樑中心線
    const clampedRatio = Math.max(0, Math.min(1, ratio)); // 限制投影位置在線段端點之間
    const distance = Math.hypot(x - (bridge.start.x + dx * clampedRatio), z - (bridge.start.z + dz * clampedRatio)); // 計算角色到最近橋面中心線的距離
    const endMargin = (margin || 0) / Math.sqrt(lengthSquared); // 將端點安全距離轉成線段比例
    if (ratio >= -endMargin && ratio <= 1 + endMargin && distance <= bridge.halfWidth + (margin || 0)) return i; // 回傳符合寬度與端點範圍的橋樑
  } // 結束橋面通道搜尋
  return -1; // 目前位置不在任何狹窄橋面
} // 結束橋面通道查詢
function planResidentDestination(walker, now) { // 從目前連通區選擇島面目的地並使用既有 A*
  const walk = walker.userData.walk; // 取得路人的行為狀態
  const start = nearestWalkableNode(walker.position.x, walker.position.z, 0.85); // 尋找路人目前位置連接的最近靜態網格節點
  if (!start || start.componentId < 0) { walk.state = "idle"; walk.nextActionAt = now + 1800 + Math.random() * 1700; return; } // 無有效連通節點時延後重選且不瞬移
  const currentIsland = start.islandIndex >= 0 ? start.islandIndex : getNearestIslandIndex(walker.position.x, walker.position.z); // 優先採用目前島面節點，橋上則取最近島嶼
  const reachableIslands = []; // 保存同一連通區內具有可選島面節點的島嶼
  for (let i = 0; i < navigationIslandNodes.length; i += 1) { // 逐島檢查目前路人可達的目的地
    if (navigationIslandNodes[i].some(function (node) { return node.componentId === start.componentId; })) reachableIslands.push(i); // 僅接受靜態 A* 網格證實連通的島嶼
  } // 結束可達島嶼搜尋
  const otherIslands = reachableIslands.filter(function (islandIndex) { return islandIndex !== currentIsland; }); // 排除目前所在島以供跨島機率抽樣
  const chooseOtherIsland = otherIslands.length > 0 && Math.random() < NPC_OTHER_ISLAND_CHANCE; // 依可調機率決定是否跨往其他可達島
  const targetIsland = chooseOtherIsland ? otherIslands[Math.floor(Math.random() * otherIslands.length)] : currentIsland; // 選擇目前島或隨機可達的其他島
  const candidates = navigationIslandNodes[targetIsland].filter(function (node) { return node.componentId === start.componentId; }); // 目的地只從相同連通區的島面節點挑選
  if (candidates.length === 0) { walk.state = "idle"; walk.nextActionAt = now + 1800 + Math.random() * 1700; return; } // 找不到可達目的地時延後再試
  const profile = walker.userData.profile; // 讀取居民個人漫遊偏好
  const preferredDistance = 1.1 + ((profile.behavior.wanderRadius - 0.8) / 2.7) * 2.4; // 將原活動範圍設定轉為不設硬上限的目的地距離偏好
  let target = null; // 保存本次最佳目的地節點
  let bestScore = Infinity; // 初始化目的地偏好差距
  for (let i = 0; i < 24; i += 1) { // 隨機抽樣島面節點避免每次都走同一路線
    const candidate = candidates[Math.floor(Math.random() * candidates.length)]; // 取得同連通區的可通行候選點
    const distance = Math.hypot(candidate.x - walker.position.x, candidate.z - walker.position.z); // 計算候選地點與路人的距離
    if (targetIsland === currentIsland && distance < 0.9) continue; // 同島漫遊時排除過近的無效目的地
    const score = targetIsland === currentIsland ? Math.abs(distance - preferredDistance) : Math.random(); // 同島依距離偏好，跨島則隨機挑選
    if (score < bestScore) { target = candidate; bestScore = score; } // 保存較適合的可行走目的地
  } // 結束目的地抽樣
  if (!target) target = candidates[Math.floor(Math.random() * candidates.length)]; // 候選範圍狹窄時仍只選可通行節點
  const path = findWalkPath(walker.position.x, walker.position.z, target.x, target.z); // 沿既有 A* 尋找實際路線而不採直線隨機移動
  if (path.length < 2) { walk.state = "idle"; walk.nextActionAt = now + 1600 + Math.random() * 1500; return; } // 路徑無效時延後重選且保持原地
  walk.path = path.slice(1); // 排除目前位置並保留後續 A* 路徑節點
  walk.pathIndex = 0; // 從路徑第一個前進節點開始行走
  walk.targetIslandIndex = targetIsland; // 記錄本次目的島嶼供狀態觀察使用
  walk.state = "walking"; // 從目的地選擇切換至行走狀態
  walk.blockedMs = 0; // 新路徑開始時清除舊的阻擋時間
} // 結束路人 A* 目的地規劃
function moveResidentAlongPath(walker, dx, dz) { // 以細步碰撞與橋面預約安全執行 A* 路徑
  const walk = walker.userData.walk; // 取得路人及其橋面預約資料
  const bounds = getCharacterCollisionBounds(walker); // 依角色縮放取得實際碰撞半徑
  const maxStep = Math.min(MAX_CHARACTER_STEP_DISTANCE, Math.max(0.01, bounds.radius / 4)); // 限制單次位移小於碰撞半徑四分之一
  const distance = Math.hypot(dx, dz); // 計算本影格實際移動距離
  const steps = Math.max(1, Math.ceil(distance / maxStep)); // 將位移細分以避免穿越障礙或其他角色
  let previousFloor = walkSurfaceHeightAt(walker.position.x, walker.position.z); // 取得路人腳下地面作為高度連續起點
  const parentWorldY = walker.parent ? walker.parent.getWorldPosition(new THREE.Vector3()).y : 0; // 取得父群組高度以設定路人局部垂直座標
  let moved = false; // 記錄本次是否至少成功移動一個安全小步
  let blockedByDynamic = false; // 記錄受其他角色或橋面預約阻擋
  for (let step = 0; step < steps; step += 1) { // 逐步執行路徑並驗證每個候選位置
    const nextX = walker.position.x + dx / steps; // 計算本次路人水平座標
    const nextZ = walker.position.z + dz / steps; // 計算本次路人深度座標
    const bridgeIndex = getBridgeCorridorIndex(nextX, nextZ, 0.04); // 確認下一位置是否進入單線通行橋面
    if (bridgeIndex >= 0) { // 路人接近或行走於窄橋時遵守固定先到先行規則
      const reservation = npcBridgeReservations.get(bridgeIndex); // 取得目前橋面持有人
      if (reservation && reservation !== walk.id) { blockedByDynamic = true; break; } // 有其他路人預約時等待而不互推
    } // 結束橋面預約判斷
    const nextFloor = walkSurfaceHeightAt(nextX, nextZ); // 取得候選路徑點的實際平台或斜橋高度
    const collisionResult = {}; // 保存動態碰撞角色供等待狀態判斷
    if (nextFloor === null || !canOccupyPosition(nextX, nextZ, walker, previousFloor, true, nextFloor, collisionResult)) { blockedByDynamic = Boolean(collisionResult.blockedByDynamic); break; } // 任何無地面、高差或碰撞失敗都留在最後安全位置
    if (bridgeIndex >= 0) { npcBridgeReservations.set(bridgeIndex, walk.id); walk.reservedBridgeIndex = bridgeIndex; } // 通過地面及角色碰撞檢查後才取得橋面預約
    walker.position.set(nextX, nextFloor - parentWorldY, nextZ); // 僅將角色移至可行走且無碰撞的位置
    previousFloor = nextFloor; // 讓下一小步延續斜橋實際地面高度
    moved = true; // 記錄本次已安全移動
    const currentBridge = getBridgeCorridorIndex(nextX, nextZ, 0.04); // 更新路人離開橋面後的預約狀態
    if (walk.reservedBridgeIndex >= 0 && currentBridge !== walk.reservedBridgeIndex) { npcBridgeReservations.delete(walk.reservedBridgeIndex); walk.reservedBridgeIndex = -1; } // 離開橋面後立即釋出通行權
  } // 結束路人分步行走
  return { moved: moved, blockedByDynamic: blockedByDynamic }; // 回報實際移動與動態阻擋狀態
} // 結束路人安全路徑移動
function initializeResidentWanderers() { // 將路人分散放置在各自島上的安全可行走節點
  const occupied = worldRegistry.players.concat(worldRegistry.teachers, worldRegistry.owners).map(function (descriptor) { const position = descriptor.object.getWorldPosition(new THREE.Vector3()); return { x: position.x, z: position.z, radius: getCharacterCollisionBounds(descriptor.object).radius }; }); // 保留玩家、教師與島主的固定位置
  const residents = worldRegistry.residents.slice().sort(function (first, second) { return first.object.userData.walk.priority - second.object.userData.walk.priority; }); // 依穩定順位逐一安排居民出生點
  const now = p5Api.millis(); // 記錄起始時間供初始尋路錯峰使用
  for (let i = 0; i < residents.length; i += 1) { // 逐位設定路人的安全初始位置
    const descriptor = residents[i]; // 取得目前居民註冊資料
    const walker = descriptor.object; // 取得居民場景物件
    const walk = walker.userData.walk; // 取得居民漫遊狀態
    const center = islandCenters[walk.homeIslandIndex]; // 取得此居民原本所屬島嶼中心
    const candidates = navigationIslandNodes[walk.homeIslandIndex].filter(function (node) { return node.walkable && canOccupyPosition(node.x, node.z, walker, null, false, node.floorY); }); // 從原島所有靜態可行走節點尋找安全出生候選點
    let start = null; // 保存不與固定角色或已安置路人重疊的位置
    let bestSpacing = -Infinity; // 以候選點最小淨距離優先分散居民
    const radius = getCharacterCollisionBounds(walker).radius; // 取得路人縮放後碰撞半徑
    for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) { // 評估島上每一個有效候選出生點
      const node = candidates[candidateIndex]; // 取得目前靜態可行走網格節點
      let nearestClearance = Infinity; // 記錄與已安置角色最小的碰撞邊界間距
      for (let occupiedIndex = 0; occupiedIndex < occupied.length; occupiedIndex += 1) { // 計算候選點至固定角色及先前居民的淨間距
        const other = occupied[occupiedIndex]; // 取得玩家、教師、島主或已安置居民的位置
        nearestClearance = Math.min(nearestClearance, Math.hypot(node.x - other.x, node.z - other.z) - radius - other.radius - 0.06); // 保留角色半徑及額外安全間隔
      } // 結束角色間距計算
      const centerDistance = Math.hypot(node.x - center[0], node.z - center[1]); // 計算候選點離原島中心的距離
      const score = nearestClearance - centerDistance * 0.08; // 優先最大化安全間距並輕微偏好島內區域
      if (nearestClearance < 0 || score <= bestSpacing) continue; // 排除碰撞範圍重疊或分散程度較差的候選點
      start = node; // 保存目前可用且最分散的安全出生位置
      bestSpacing = score; // 更新目前最佳淨間距評分
    } // 結束居民安全出生點評分
    if (!start) throw new Error("找不到路人安全出生點：" + descriptor.name); // 明確指出場景無法安排的居民
    const parentWorldY = walker.parent ? walker.parent.getWorldPosition(new THREE.Vector3()).y : 0; // 取得原島高度以轉換角色局部座標
    walker.position.set(start.x, start.floorY - parentWorldY, start.z); // 將居民放在已驗證的可行走網格
    occupied.push({ x: start.x, z: start.z, radius: getCharacterCollisionBounds(walker).radius }); // 將新位置加入後續路人的避讓清單
    walk.nextActionAt = now + 350 + walk.priority * 95; // 錯開路人首次選點，避免同一影格大量執行 A*
  } // 結束路人出生位置安排
} // 結束路人安全初始化
function updateResidentWanderers(deltaSeconds) { // 推進待機、選點、尋路、行走及停留狀態機
  const delta = Math.min(Math.max(deltaSeconds || 1 / 60, 0), 0.05); // 限制單影格時間避免長暫停造成路人瞬移
  const now = p5Api.millis(); // 取得本影格時間供停留與尋路排程共用
  const activeWalkers = walkers.filter(function (walker) { return walker.userData.walk; }); // 只更新具有漫遊狀態的一般居民
  activeWalkers.sort(function (first, second) { return first.userData.walk.priority - second.userData.walk.priority; }); // 依固定順位處理橋面競爭以避免路人互相搶行
  for (let i = 0; i < activeWalkers.length; i += 1) { // 逐一更新路人狀態與模型動畫
    const walker = activeWalkers[i]; // 取得目前路人模型
    const walk = walker.userData.walk; // 取得此路人的漫遊資料
    let moving = false; // 記錄本影格是否實際沿路徑移動
    if (walk.state === "staying" && now >= walk.stayUntil) { walk.state = "idle"; walk.nextActionAt = now + (walk.priority % 5) * 85; } // 停留結束後依固定順位錯開下一次目的地選擇
    if (walk.state === "idle" && now >= walk.nextActionAt && now >= nextNpcPathPlanAt) { // 僅在排程時段允許一位路人執行 A*
      nextNpcPathPlanAt = now + NPC_PATH_PLAN_SPACING_MS; // 留出間隔避免同一影格集中執行路徑搜尋
      planResidentDestination(walker, now); // 依連通網格選島、選點並計算實際 A* 路徑
    } // 結束目的地選擇排程
    if (walk.state === "walking" || walk.state === "waiting") { // 沿已規劃路徑行走或暫時等待動態阻擋
      const waypoint = walk.path[walk.pathIndex]; // 取得目前路徑中的下一個安全節點
      if (!waypoint) { // 確認整段路徑是否已經走完
        walk.state = "staying"; // 抵達後進入停留狀態
        walk.stayUntil = now + 2000 + Math.random() * 4000; // 依要求隨機停留兩至六秒
        walk.path = []; // 清除已完成的路徑以便之後重新選點
        walk.pathIndex = 0; // 重設路徑索引
      } else { // 路人仍有尚未抵達的路徑節點
        const dx = waypoint.x - walker.position.x; // 計算路徑方向的水平位移
        const dz = waypoint.z - walker.position.z; // 計算路徑方向的深度位移
        const distance = Math.hypot(dx, dz); // 計算到下一個路徑節點的距離
        if (distance <= 0.08) walk.pathIndex += 1; // 靠近節點時切換至下一段 A* 路徑
        else { // 尚未抵達節點時依模型速度安全前進
          const speed = walk.speed; // 使用角色設定即時更新的行走速度
          const step = Math.min(distance, speed * delta); // 限制單影格距離避免越過路徑轉折
          const result = moveResidentAlongPath(walker, dx / distance * step, dz / distance * step); // 逐小步檢查高度、障礙、行人與橋面優先權
          moving = result.moved; // 只在實際位置改變時播放踏步動畫
          if (result.blockedByDynamic) { // 動態角色或橋面預約暫時阻擋時先等待
            walk.state = "waiting"; // 保留目前目標與路徑並進入等待狀態
            walk.blockedMs += delta * 1000; // 累計連續受阻時間
            if (walk.blockedMs >= NPC_BLOCKED_REPLAN_MS) { walk.state = "idle"; walk.path = []; walk.pathIndex = 0; walk.blockedMs = 0; walk.nextActionAt = now + 120; } // 持續受阻才清除舊路徑並延後重新選點
          } else if (result.moved) { walk.state = "walking"; walk.blockedMs = 0; } // 阻擋解除後沿原路徑繼續行走
          else { walk.state = "idle"; walk.path = []; walk.pathIndex = 0; walk.blockedMs = 0; walk.nextActionAt = now + 500; } // 靜態地形失效時停下並延後重新選點
          if (step > 0) { // 有前進目標時以轉向阻尼平滑調整角色面向
            const targetRotation = Math.atan2(dx, dz); // 依目前 A* 路徑方向計算面向角度
            const angleDelta = Math.atan2(Math.sin(targetRotation - walker.rotation.y), Math.cos(targetRotation - walker.rotation.y)); // 取最短旋轉方向避免轉身跳角
            walker.rotation.y += angleDelta * (1 - Math.exp(-7 * delta)); // 以指數阻尼平滑轉身
          } // 結束路徑朝向更新
        } // 結束路徑節點移動判斷
      } // 結束路徑存在檢查
    } // 結束路徑行走狀態
    const floorHeight = walkSurfaceHeightAt(walker.position.x, walker.position.z); // 每影格貼合平台或斜橋的真實地面高度
    const parentWorldY = walker.parent ? walker.parent.getWorldPosition(new THREE.Vector3()).y : 0; // 取得島嶼父群組高度以轉回角色局部座標
    if (floorHeight !== null) walker.position.y = floorHeight - parentWorldY; // 停留或行走時皆保持腳底貼合可行走表面
    if (moving) walk.phase += delta * 9; // 只有實際前進時推進踏步動畫相位
    const stride = moving ? Math.sin(walk.phase) * 0.46 : 0; // 停下時立即停止手腳踏步
    walker.userData.legs[0].rotation.x = stride; // 依行走狀態擺動左腿
    walker.userData.legs[1].rotation.x = -stride; // 依行走狀態反向擺動右腿
    walker.userData.arms[0].rotation.x = -stride * 0.82; // 讓左手與右腿交錯擺動
    walker.userData.arms[1].rotation.x = stride * 0.82; // 讓右手與左腿交錯擺動
  } // 結束路人狀態與動畫更新
} // 結束路人漫遊狀態機
function smoothWalkPath(path) { // 以視線檢查移除多餘的網格折點
  if (path.length < 3) { // 檢查路徑是否已經很短
    return path; // 短路徑不需要額外平滑
  } // 結束短路徑檢查
  const result = [path[0]]; // 建立從路徑起點開始的平滑結果
  let anchor = 0; // 記錄目前平滑路徑的錨點
  while (anchor < path.length - 1) { // 從目前錨點逐段尋找最遠可直達位置
    let candidate = path.length - 1; // 先嘗試直接連到路徑終點
    while (candidate > anchor + 1 && !canTraverseLine(path[anchor], path[candidate])) { // 往回尋找沒有越出平台的直線路徑
      candidate -= 1; // 縮短本次直線連接範圍
    } // 結束可直達路徑搜尋
    result.push(path[candidate]); // 加入目前可直接抵達的最遠路徑點
    anchor = candidate; // 將新路徑點作為下一段錨點
  } // 結束路徑折點簡化
  return result; // 回傳較平順的行走路徑
} // 結束路徑平滑程序
function canTraverseLine(start, end) { // 取樣直線確認角色不會離開平台或撞上障礙
  const distance = Math.hypot(end.x - start.x, end.z - start.z); // 計算直線路徑長度
  const steps = Math.max(1, Math.ceil(distance / (navigationStep * 0.45))); // 設定足夠密集的路徑取樣次數
  let previousFloorHeight = walkSurfaceHeightAt(start.x, start.z); // 取得路徑起點的實際地面高度
  if (previousFloorHeight === null) return false; // 沒有地面支撐時不允許平滑直線路徑
  for (let i = 1; i < steps; i += 1) { // 檢查直線中間的角色位置
    const ratio = i / steps; // 計算目前取樣位置比例
    const x = start.x + (end.x - start.x) * ratio; // 計算取樣點水平座標
    const z = start.z + (end.z - start.z) * ratio; // 計算取樣點深度座標
    const floorHeight = walkSurfaceHeightAt(x, z); // 取得路徑取樣點的地面世界高度
    if (floorHeight === null || !canOccupyPosition(x, z, null, previousFloorHeight, false, floorHeight)) { // 檢查高度連續性、地面支撐與靜態障礙
      return false; // 無法安全直行時保留原本折點
    } // 結束直線取樣檢查
    previousFloorHeight = floorHeight; // 以目前地面高度檢查下一個直線取樣點
  } // 結束路徑直線取樣
  return true; // 所有取樣點安全時允許直線連接
} // 結束路徑直線檢查
function getCameraBounds(islandIndexes) { // 依指定島嶼實際位置取得含地形與建物的觀察範圍
  const indexes = islandIndexes || islandCenters.map(function (_, index) { return index; }); // 未指定島嶼時使用全部浮島
  const bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity }; // 初始化三維場景邊界
  for (let i = 0; i < indexes.length; i += 1) { // 逐一納入指定島嶼的輪廓與高度
    const index = indexes[i]; // 讀取目前島嶼索引
    const center = islandCenters[index]; // 取得島嶼中心座標
    bounds.minX = Math.min(bounds.minX, center[0] - 2.85); // 擴展島嶼西側平台邊界
    bounds.maxX = Math.max(bounds.maxX, center[0] + 2.85); // 擴展島嶼東側平台邊界
    bounds.minZ = Math.min(bounds.minZ, center[1] - (index === 0 ? 3.8 : 2.65)); // 將森林島外緣短河道納入攝影機北側範圍
    bounds.maxZ = Math.max(bounds.maxZ, center[1] + 2.65); // 擴展島嶼南側平台邊界
    bounds.minY = Math.min(bounds.minY, islandElevations[index] + (index === 0 ? -2.25 : -0.45)); // 納入平台底部及森林瀑布落差
    bounds.maxY = Math.max(bounds.maxY, islandElevations[index] + (index === 0 ? 3.15 : 2.55)); // 將雙山峰頂與其他島嶼屋頂納入總覽範圍
  } // 結束島嶼範圍計算
  return bounds; // 回傳由實際島嶼座標推算的觀察邊界
} // 結束相機觀察範圍計算
function fitCameraDistance(bounds, padding) { // 依視窗比例與投影角度計算適合的透視相機距離
  const spanX = bounds.maxX - bounds.minX; // 計算場景水平寬度
  const spanY = bounds.maxY - bounds.minY; // 計算場景垂直高度
  const spanZ = bounds.maxZ - bounds.minZ; // 計算場景深度
  const sinAngle = Math.abs(Math.sin(cameraAngle)); // 取得相機方位對應的水平投影係數
  const cosAngle = Math.abs(Math.cos(cameraAngle)); // 取得相機方位對應的深度投影係數
  const sinPolar = Math.sin(cameraPolarAngle); // 取得垂直俯角的平面投影係數
  const cosPolar = Math.cos(cameraPolarAngle); // 取得垂直俯角的高度投影係數
  const projectedWidth = sinAngle * spanX + cosAngle * spanZ + (padding || 1.4); // 計算場景投影寬度並加入邊界
  const projectedHeight = cosPolar * (cosAngle * spanX + sinAngle * spanZ) + sinPolar * spanY + (padding || 1.4); // 計算場景投影高度並加入邊界
  const aspect = Math.max(p5Api.width / p5Api.height, 0.32); // 取得穩定且適用直式螢幕的畫面比例
  const requiredViewHeight = Math.max(projectedHeight, projectedWidth / aspect); // 取可完整容納場景的較大視野需求
  return p5Api.constrain(CAMERA_BASE_DISTANCE * requiredViewHeight / (22 * 0.9), CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); // 以相機視野換算距離並限制在零點五至八倍
} // 結束自動相機距離計算
function clampCameraTarget(target) { // 將自由觀察焦點限制在群島附近避免完全離開世界
  target.x = p5Api.constrain(target.x, navigationBounds.minX - 1.8, navigationBounds.maxX + 1.8); // 限制相機焦點水平範圍
  target.y = p5Api.constrain(target.y, -2.2, 5.1); // 限制相機焦點垂直範圍
  target.z = p5Api.constrain(target.z, navigationBounds.minZ - 1.8, navigationBounds.maxZ + 1.8); // 限制相機焦點深度範圍
  let nearestCenter = islandCenters[0]; // 初始化距離相機最近的島嶼中心
  let nearestDistance = Infinity; // 初始化最近島嶼距離
  for (let i = 0; i < islandCenters.length; i += 1) { // 尋找距離相機焦點最近的島嶼
    const distance = Math.hypot(target.x - islandCenters[i][0], target.z - islandCenters[i][1]); // 計算焦點到島嶼中心的平面距離
    if (distance < nearestDistance) { nearestDistance = distance; nearestCenter = islandCenters[i]; } // 保存目前最近的島嶼中心
  } // 結束最近島嶼中心搜尋
  if (nearestDistance > 3.6) { target.x = nearestCenter[0] + (target.x - nearestCenter[0]) * 3.6 / nearestDistance; target.z = nearestCenter[1] + (target.z - nearestCenter[1]) * 3.6 / nearestDistance; } // 防止高倍率平移至完全看不到島嶼的位置
} // 結束自由相機焦點限制
function enterWorldOverview() { // 平滑切換至可看見四島與橋梁的總覽模式
  cameraMode = "overview"; // 設定全島總覽模式
  trackedCameraCharacter = null; // 解除任何角色追蹤
  cameraAngle = p5Api.width / p5Api.height < 0.62 ? 0.1 : CAMERA_DEFAULT_ANGLE; // 直式螢幕採較正面角度以保留四島完整寬度
  cameraPolarAngle = CAMERA_DEFAULT_ANGLE; // 恢復總覽的斜俯視角度
  const bounds = getCameraBounds(); // 根據四座浮島與建物高度取得群島範圍
  cameraTargetGoal.set((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2, (bounds.minZ + bounds.maxZ) / 2); // 將觀察中心設於群島實際範圍中心
  cameraDistance = fitCameraDistance(bounds, 2.1); // 自動計算包含四島及橋梁的全景縮放
  updateCameraUi(); // 同步更新相機模式與縮放介面
} // 結束全島總覽切換
function enterIslandView(index) { // 平滑切換至指定浮島並自動調整觀察範圍
  selectedIslandIndex = p5Api.constrain(index, 0, islandCenters.length - 1); // 限制單島索引在實際存在的島嶼範圍
  cameraMode = "island"; // 設定單島觀察模式
  trackedCameraCharacter = null; // 解除角色追蹤以固定觀察島嶼
  const bounds = getCameraBounds([selectedIslandIndex]); // 取得指定島嶼實際平台與裝飾範圍
  cameraTargetGoal.set((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2, (bounds.minZ + bounds.maxZ) / 2); // 將焦點移至島嶼與建物群的中心
  cameraDistance = fitCameraDistance(bounds, 1.1); // 依裝置比例自動調整居民與建築的觀察倍率
  updateCameraUi(); // 同步更新島嶼選擇與相機模式介面
} // 結束單島觀察切換
function enterCharacterFocus(character) { // 平滑移至所選角色並啟用持續追蹤
  if (!character) return; // 未選取有效角色時不切換焦點
  selectedCameraCharacter = character; // 保存目前觀察角色
  trackedCameraCharacter = character; // 設定目前持續追蹤的角色
  cameraMode = "character"; // 設定角色觀察模式
  cameraDistance = Math.max(CAMERA_MIN_DISTANCE, Math.min(cameraDistance, 9.5)); // 以近景倍率觀察角色並保留安全距離
  character.object.getWorldPosition(cameraTargetGoal); // 取得角色在場景中的實際世界座標
  cameraTargetGoal.y += character.focusOffset; // 將相機焦點抬至角色頭部與服裝附近
  updateCameraUi(); // 顯示目前角色與追蹤狀態
} // 結束角色觀察切換
function updateCamera() { // 根據平滑焦點、角度與距離更新透視攝影機
  if (!camera || !cameraTarget) return; // 攝影機尚未初始化時略過更新
  const horizontal = cameraCurrentDistance * Math.sin(cameraCurrentPolarAngle); // 計算攝影機水平距離
  const position = new THREE.Vector3(cameraTarget.x + horizontal * Math.cos(cameraCurrentAngle), cameraTarget.y + cameraCurrentDistance * Math.cos(cameraCurrentPolarAngle), cameraTarget.z + horizontal * Math.sin(cameraCurrentAngle)); // 計算斜俯視攝影機候選位置
  avoidCameraObstacles(position); // 避免相機鏡頭進入平台、地面與大型建物
  camera.position.copy(position); // 套用安全的攝影機位置
  camera.zoom = CAMERA_BASE_DISTANCE / cameraCurrentDistance; // 以透視攝影機縮放倍率表示零點五至八倍距離
  camera.far = Math.max(100, cameraCurrentDistance * 3.2); // 隨總覽距離延伸遠裁切面避免島嶼消失
  if (scene.fog) { scene.fog.near = Math.max(22, cameraCurrentDistance * 1.15); scene.fog.far = Math.max(62, cameraCurrentDistance * 2.8); } // 依觀察距離放寬霧氣避免遠景被遮蔽
  camera.lookAt(cameraTarget); // 讓攝影機朝向目前平滑焦點
  camera.updateProjectionMatrix(); // 更新透視攝影機投影矩陣
} // 結束攝影機更新程序
function avoidCameraObstacles(position) { // 以少量場景資料防止相機進入地表與障礙物體積
  if (navigationRaycaster && walkSurfaces.length > 0) { // 只在地形與射線系統完成初始化後檢查地面
    const floorHeight = walkSurfaceHeightAt(position.x, position.z); // 取得鏡頭下方最近的平台或橋面高度
    if (floorHeight !== null && position.y < floorHeight + 1.35) position.y = floorHeight + 1.35; // 將鏡頭維持在可行走表面上方
  } // 結束地表避讓判斷
  for (let i = 0; i < solidObstacles.length; i += 1) { // 檢查已登記的樹木、房屋與攤位
    const obstacle = solidObstacles[i]; // 取得目前相機避讓障礙
    if (position.y < obstacle.baseY - 0.2 || position.y > obstacle.topY + 0.25) continue; // 垂直範圍不重疊時略過此障礙
    const dx = position.x - obstacle.x; // 計算鏡頭與障礙的水平差
    const dz = position.z - obstacle.z; // 計算鏡頭與障礙的深度差
    const distance = Math.hypot(dx, dz); // 計算鏡頭與障礙的水平距離
    const minimumDistance = obstacle.radius + 0.28; // 加入鏡頭安全半徑以避免貼入物體表面
    if (distance >= minimumDistance) continue; // 相機已在障礙外時保留目前位置
    const fallbackX = Math.cos(cameraCurrentAngle); // 在鏡頭正好位於障礙中心時提供穩定避讓方向
    const fallbackZ = Math.sin(cameraCurrentAngle); // 在鏡頭正好位於障礙中心時提供穩定深度方向
    const directionX = distance > 0.001 ? dx / distance : fallbackX; // 計算水平避讓單位向量
    const directionZ = distance > 0.001 ? dz / distance : fallbackZ; // 計算深度避讓單位向量
    const push = minimumDistance - distance; // 計算需要離開障礙的最短距離
    position.x += directionX * push; // 將鏡頭沿安全方向推出障礙範圍
    position.z += directionZ * push; // 將鏡頭沿安全方向推出障礙範圍
  } // 結束相機障礙避讓
} // 結束相機安全位置修正
function updateCameraControls(deltaSeconds) { // 阻尼平滑焦點、旋轉及縮放並更新角色追蹤
  const damping = 1 - Math.exp(-deltaSeconds * 7.5); // 依影格時間計算穩定的阻尼係數
  if (cameraMode === "character" && trackedCameraCharacter) { // 角色模式下逐影格跟隨角色的實際世界位置
    trackedCameraCharacter.object.getWorldPosition(cameraTargetGoal); // 取得會移動的 NPC 或玩家世界座標
    cameraTargetGoal.y += trackedCameraCharacter.focusOffset; // 將追蹤中心維持在角色上半身
  } // 結束角色追蹤焦點更新
  cameraTarget.lerp(cameraTargetGoal, damping); // 平滑移動相機觀察中心
  cameraCurrentAngle += Math.atan2(Math.sin(cameraAngle - cameraCurrentAngle), Math.cos(cameraAngle - cameraCurrentAngle)) * damping; // 沿最短方向平滑旋轉水平角度
  cameraCurrentPolarAngle += (cameraPolarAngle - cameraCurrentPolarAngle) * damping; // 平滑更新垂直俯仰角
  cameraCurrentDistance += (cameraDistance - cameraCurrentDistance) * damping; // 平滑更新透視相機距離
  updateCamera(); // 套用阻尼後的唯一相機狀態
} // 結束阻尼攝影機控制程序
function setFreeCameraMode() { // 停止角色追蹤並保留目前的自由觀察焦點
  cameraMode = "free"; // 設定自由探索模式
  trackedCameraCharacter = null; // 解除角色自動追蹤
  updateCameraUi(); // 同步更新相機控制面板狀態
} // 結束自由探索模式切換
function startPlayerCameraFollow() { // 依既有移動操作讓相機平滑跟隨玩家角色
  if (cameraMode === "free") return; // 自由探索時保持相機不跟隨玩家
  const playerDescriptor = worldRegistry.players[0]; // 取得唯一實際玩家角色資料
  if (!playerDescriptor) return; // 玩家角色尚未建立時不啟用追蹤
  selectedCameraCharacter = playerDescriptor; // 將玩家設定為目前可追蹤角色
  trackedCameraCharacter = playerDescriptor; // 持續追蹤玩家的世界座標
  cameraMode = "character"; // 將觀察模式更新為角色焦點
  updateCameraUi(); // 顯示玩家追蹤狀態
} // 結束玩家相機追蹤啟用
function getObservedIslandLabel() { // 依目前相機模式描述實際觀察中的場景區域
  if (cameraMode === "overview") return "全島總覽"; // 總覽模式標示完整群島
  if (cameraMode === "island") return ISLAND_NAMES[selectedIslandIndex]; // 單島模式顯示指定島名
  if (cameraMode === "character" && trackedCameraCharacter) return trackedCameraCharacter.name + "・" + ISLAND_NAMES[trackedCameraCharacter.islandIndex]; // 角色模式顯示角色及所在島嶼
  let nearestIndex = -1; // 儲存自由觀察焦點最近的島嶼
  let nearestDistance = Infinity; // 儲存目前最短島嶼距離
  for (let i = 0; i < islandCenters.length; i += 1) { // 依實際島嶼中心尋找目前焦點位置
    const distance = Math.hypot(cameraTargetGoal.x - islandCenters[i][0], cameraTargetGoal.z - islandCenters[i][1]); // 計算相機焦點至島嶼的水平距離
    if (distance < nearestDistance) { nearestDistance = distance; nearestIndex = i; } // 更新最近的島嶼索引
  } // 結束最近島嶼搜尋
  return nearestDistance < 4.8 ? ISLAND_NAMES[nearestIndex] + "附近" : "雲橋周邊"; // 以實際相機焦點顯示附近島嶼或雲橋
} // 結束目前觀察區域判斷
function updateWorldInfoPanel() { // 以場景物件登記資料更新世界資訊面板
  const islandIndex = getObservedIslandIndex(); // 依相機實際觀察範圍判斷是否顯示單島統計
  const inScope = function (items) { return islandIndex < 0 ? items.slice() : items.filter(function (item) { return getCharacterCurrentIslandIndex(item) === islandIndex; }); }; // 依角色實際所在位置篩選而非只看原始島嶼歸屬
  const residents = inScope(worldRegistry.residents); // 計算目前觀察範圍內的一般居民
  const teachers = inScope(worldRegistry.teachers); // 計算目前觀察範圍內的教師
  const owners = inScope(worldRegistry.owners); // 計算目前觀察範圍內的島主
  const players = inScope(worldRegistry.players); // 計算目前觀察範圍內的玩家
  const buildings = islandIndex < 0 ? worldRegistry.buildings : worldRegistry.buildings.filter(function (item) { return item.islandIndex === islandIndex; }); // 篩選實際登記房屋
  const stalls = islandIndex < 0 ? worldRegistry.marketStalls : worldRegistry.marketStalls.filter(function (item) { return item.islandIndex === islandIndex; }); // 篩選實際登記市集攤位
  const animals = islandIndex < 0 ? worldRegistry.animals : worldRegistry.animals.filter(function (item) { return getCharacterCurrentIslandIndex(item) === islandIndex; }); // 篩選實際所在島嶼的野生動物
  const values = { islandCount: islandIndex < 0 ? worldRegistry.islands.length : 1, residentCount: residents.length, teacherCount: teachers.length, ownerCount: owners.length, playerCount: players.length, buildingCount: buildings.length, stallCount: stalls.length, animalCount: animals.length, populationCount: residents.length + teachers.length + owners.length + players.length }; // 從互斥角色分類與建築清單計算真實統計
  const ids = { islandCount: "worldIslandCount", residentCount: "worldResidentCount", teacherCount: "worldTeacherCount", ownerCount: "worldOwnerCount", playerCount: "worldPlayerCount", buildingCount: "worldBuildingCount", stallCount: "worldStallCount", animalCount: "worldAnimalCount" }; // 對應資訊面板中的數量欄位
  Object.keys(ids).forEach(function (key) { document.getElementById(ids[key]).textContent = String(values[key]); }); // 逐一更新由場景登記計算的統計結果
  document.getElementById("worldObservedIsland").textContent = getObservedIslandLabel(); // 更新目前觀察島嶼資訊
  const summary = document.getElementById("worldInfoSummary"); // 取得精簡世界統計摘要容器
  if (summary) { // 確認摘要介面已建立
    const chips = [["總人口", values.populationCount], ["島嶼", values.islandCount], ["房屋", values.buildingCount], ["動物", values.animalCount]]; // 預設摘要僅呈現四項實際數據
    const signature = chips.map(function (chip) { return chip[0] + ":" + chip[1]; }).join("|"); // 產生穩定摘要簽章以避免每次更新重建 DOM
    if (summary.dataset.signature !== signature) { summary.replaceChildren(); chips.forEach(function (chip) { const item = document.createElement("span"); item.append(document.createTextNode(chip[0] + " ")); const number = document.createElement("b"); number.textContent = String(chip[1]); item.appendChild(number); summary.appendChild(item); }); summary.dataset.signature = signature; } // 只在統計內容改變時更新摘要節點
  } // 結束摘要統計更新
  const scope = document.getElementById("worldInfoScope"); // 取得完整統計範圍標題
  if (scope) scope.textContent = islandIndex < 0 ? "全世界統計" : ISLAND_NAMES[islandIndex] + "・實際在島角色"; // 區分全世界與單島目前實際人口
  updatePassportUi(); // 同步更新集章進度與五個地點狀態
} // 結束世界資訊統計更新
function getObservedIslandIndex() { // 依相機實際觀察位置回傳單島索引
  if (cameraMode === "island") return selectedIslandIndex; // 單島模式採用目前選取的島嶼
  if (cameraMode === "character" && trackedCameraCharacter) return getCharacterCurrentIslandIndex(trackedCameraCharacter); // 角色追蹤時採用角色目前所在島嶼
  if (cameraMode === "free" && cameraCurrentDistance < 14) { let nearest = -1; let shortest = Infinity; for (let i = 0; i < islandCenters.length; i += 1) { const distance = Math.hypot(cameraTargetGoal.x - islandCenters[i][0], cameraTargetGoal.z - islandCenters[i][1]); if (distance < shortest) { nearest = i; shortest = distance; } } if (shortest < 4.8) return nearest; } // 近距離自由觀察時計算相機附近島嶼統計
  return -1; // 總覽及自由探索顯示完整世界統計
} // 結束觀察範圍判定
function getCharacterCurrentIslandIndex(descriptor) { // 依角色模型世界座標判斷目前所在島嶼
  if (!descriptor || !descriptor.object) return -1; // 無有效角色時不歸入任何島
  const position = descriptor.object.getWorldPosition(new THREE.Vector3()); // 讀取場景中的實際世界座標
  let nearest = -1; // 保存最近浮島索引
  let nearestDistance = Infinity; // 保存最近浮島距離
  for (let i = 0; i < islandCenters.length; i += 1) { const distance = Math.hypot(position.x - islandCenters[i][0], position.z - islandCenters[i][1]); if (distance < nearestDistance) { nearest = i; nearestDistance = distance; } } // 尋找平面距離最近的浮島
  return nearestDistance <= 3.4 ? nearest : -1; // 不把雲橋上的角色誤算成島上人口
} // 結束角色目前所在島嶼查詢
function initializeWorldInfoUi() { // 建立資訊卡摘要與詳細統計容器
  const panel = document.getElementById("worldInfoPanel"); // 取得原有世界資訊 details 元件
  if (!panel) return; // 未提供世界統計面板時保留場景功能
  const summary = panel.querySelector("summary"); // 取得原生可收合標題
  const list = panel.querySelector(".world-info-list"); // 取得既有動態統計清單
  if (!summary || !list) throw new Error("世界資訊面板缺少摘要或統計清單。"); // 明確指出無法更新的介面結構
  summary.replaceChildren(); // 移除舊標題文字並準備加入摘要統計
  const title = document.createElement("span"); title.className = "world-info-title"; title.textContent = "世界資訊"; // 建立資訊面板標題
  const metrics = document.createElement("span"); metrics.className = "world-info-summary"; metrics.id = "worldInfoSummary"; // 建立預設可見的統計摘要
  summary.append(title, metrics); // 摘要始終可見，詳細分類由 details 收合
  const content = document.createElement("div"); content.className = "world-info-content"; // 建立展開後的分類統計區
  const scope = document.createElement("p"); scope.className = "world-info-scope"; scope.id = "worldInfoScope"; // 建立統計範圍提示
  panel.insertBefore(content, list); content.append(scope, list); // 把既有統計清單保留在可收合內容中
  panel.addEventListener("toggle", function () { document.body.classList.toggle("worldInfo-open", panel.open); }); // 追蹤資訊面板展開以協調其他浮動面板
} // 結束資訊面板結構初始化
function updatePassportUi() { // 由實際集章資料更新 HTML 探險護照
  const count = document.getElementById("passportCount"); // 取得集章總數文字
  const progress = document.getElementById("passportProgressBar"); // 取得集章進度條
  const list = document.getElementById("passportStampList"); // 取得可前往的地點清單
  if (!count || !progress || !list) return; // 頁面尚未建立護照時略過
  const completed = stampPoints.filter(function (stamp) { return stamp.completed; }).length; // 依實際完成狀態計算集章數
  count.textContent = completed === stampPoints.length ? "全部集滿！" : completed + " / " + stampPoints.length; // 全數完成時顯示明確完成訊息
  progress.style.width = (completed / stampPoints.length * 100) + "%"; // 按實際進度填滿護照進度條
  progress.parentElement.setAttribute("aria-label", "集章進度 " + completed + " / " + stampPoints.length); // 為進度條補充可存取資訊
  if (list.childElementCount === 0) { // 初次載入時依五個集章地點建立按鈕
    stampPoints.forEach(function (stamp, index) { const button = document.createElement("button"); button.type = "button"; button.className = "passport-stamp-button"; button.dataset.stampIndex = String(index); const title = document.createElement("span"); title.textContent = stamp.number + "　" + stamp.name; const state = document.createElement("span"); state.className = "stamp-state"; button.append(title, state); button.addEventListener("click", function () { const target = stampPoints[index]; const descriptor = target.worldObject; if (!descriptor) { setWorldObjectStatus("這個集章地點尚未完成場景初始化。"); return; } setWorldSelection(descriptor); if (interactionMode === "play") startStampTravel(index); else { setFreeCameraMode(); cameraTargetGoal.set(target.x, target.y, target.z); cameraDistance = Math.min(cameraDistance, 9.5); setWorldObjectStatus("已定位此探索地點；切換至角色遊玩模式後可沿原有路徑前往。"); } }); list.appendChild(button); }); // 建立每個地點的原有規則導覽入口
  } // 結束護照按鈕建立
  list.querySelectorAll(".passport-stamp-button").forEach(function (button) { const index = Number(button.dataset.stampIndex); const stamp = stampPoints[index]; const state = stamp.completed ? "已取得" : stamp.quizIslandIndex !== undefined && !(window.islandQuizCompleted || [])[stamp.quizIslandIndex] ? "待測驗" : "未完成"; button.querySelector(".stamp-state").textContent = state; button.setAttribute("aria-label", stamp.name + "，" + state); }); // 同步教師測驗前置條件及集章狀態
} // 結束護照呈現更新
function updateCameraUi() { // 更新相機模式、目前角色與實際透視縮放倍率
  const modeNames = { overview: "全島總覽", island: "單島觀察", free: "自由探索", character: "角色追蹤" }; // 對應相機模式的繁體中文名稱
  const modeLabel = document.getElementById("cameraModeLabel"); // 取得目前相機模式狀態欄
  const zoomLabel = document.getElementById("cameraZoomValue"); // 取得目前縮放倍率文字
  const focusButton = document.getElementById("cameraFocusButton"); // 取得角色追蹤切換按鈕
  const editButton = document.getElementById("cameraEditCharacterButton"); // 取得角色個人化面板開啟按鈕
  if (!modeLabel || !zoomLabel || !focusButton) return; // 相機面板尚未載入時延後介面更新
  modeLabel.textContent = modeNames[cameraMode] + "・" + getObservedIslandLabel(); // 顯示模式與目前觀察區域
  zoomLabel.textContent = ((camera ? camera.zoom : CAMERA_BASE_DISTANCE / cameraDistance).toFixed(1)) + "×"; // 顯示阻尼後的真實透視倍率
  focusButton.disabled = !selectedCameraCharacter; // 尚未選取角色時停用追蹤按鈕
  focusButton.textContent = cameraMode === "character" && trackedCameraCharacter === selectedCameraCharacter ? "解除追蹤" : "追蹤選取角色"; // 依角色追蹤狀態切換按鈕功能
  if (editButton) editButton.disabled = !selectedCameraCharacter || !selectedCameraCharacter.profile || !selectedCameraCharacter.object.userData.isChibi; // 野生動物保留專屬造型且不套用人形編輯器
  const quickZoom = document.getElementById("quickZoomValue"); // 取得一般使用者快捷列的縮放讀值
  if (quickZoom) quickZoom.textContent = zoomLabel.textContent; // 同步更新右下角即時倍率
  const islandSelect = document.getElementById("cameraIslandSelect"); // 取得單島選擇器
  if (islandSelect && islandSelect.value !== String(selectedIslandIndex)) islandSelect.value = String(selectedIslandIndex); // 同步目前單島索引
  updateBreadcrumb(); // 同步目前相機觀察位置與已選取角色
  updateWorldInfoPanel(); // 同步更新實際場景數量及觀察島嶼
} // 結束相機控制面板更新
function updateBreadcrumb() { // 顯示目前相機觀察區域的世界、島嶼及角色層級
  const islandButton = document.getElementById("breadcrumbIsland"); // 取得島嶼層級連結
  const islandSeparator = document.getElementById("breadcrumbIslandSeparator"); // 取得世界與島嶼分隔符
  const characterButton = document.getElementById("breadcrumbCharacter"); // 取得角色層級連結
  const characterSeparator = document.getElementById("breadcrumbCharacterSeparator"); // 取得島嶼與角色分隔符
  if (!islandButton || !characterButton) return; // 頁面尚未建立導覽時略過
  const hasIsland = cameraMode !== "overview"; // 單島、自由探索與角色觀察均顯示相機的實際區域
  islandButton.hidden = !hasIsland; islandSeparator.hidden = !hasIsland; // 總覽時只保留世界層
  islandButton.textContent = getObservedIslandLabel(); // 不以玩家位置代替自由相機觀察區域
  const characterSelected = Boolean(selectedWorldObject && selectedWorldObject.type === "character"); // 只在實際選取角色時顯示第三層
  characterButton.hidden = !characterSelected; characterSeparator.hidden = !characterSelected; // 選取角色後才顯示角色導覽
  if (characterSelected) characterButton.textContent = selectedWorldObject.name; // 顯示可編輯且已同步的角色名稱
} // 結束階層導覽更新
function bindCameraPanel() { // 註冊觀察模式、縮放與資訊面板事件
  if (cameraUiBound) return; // 避免視窗重整時重複註冊面板事件
  const overviewButton = document.getElementById("cameraOverviewButton"); // 取得全島總覽按鈕
  const freeButton = document.getElementById("cameraFreeButton"); // 取得自由探索按鈕
  const islandSelect = document.getElementById("cameraIslandSelect"); // 取得單島觀察選擇器
  const characterSelect = document.getElementById("cameraCharacterSelect"); // 取得可觀察角色選擇器
  const focusButton = document.getElementById("cameraFocusButton"); // 取得追蹤角色按鈕
  const editButton = document.getElementById("cameraEditCharacterButton"); // 取得編輯所選人形角色按鈕
  const zoomInButton = document.getElementById("cameraZoomInButton"); // 取得放大按鈕
  const zoomOutButton = document.getElementById("cameraZoomOutButton"); // 取得縮小按鈕
  const resetButton = document.getElementById("cameraResetButton"); // 取得恢復預設視角按鈕
  if (!overviewButton || !freeButton || !islandSelect || !characterSelect || !focusButton || !zoomInButton || !zoomOutButton || !resetButton) throw new Error("相機控制面板缺少必要的操作元件。"); // 明確回報介面結構不完整
  cameraUiBound = true; // 標記相機面板事件已完成註冊
  for (let i = 0; i < ISLAND_NAMES.length; i += 1) { // 依實際島嶼清單建立單島選項
    const option = document.createElement("option"); // 建立單一島嶼選項
    option.value = String(i); // 保存對應的實際島嶼索引
    option.textContent = ISLAND_NAMES[i]; // 顯示島嶼繁體中文名稱
    islandSelect.appendChild(option); // 將島嶼選項加入選擇器
  } // 結束島嶼選項建立
  for (let i = 0; i < worldRegistry.characters.length; i += 1) { // 依已登記角色建立觀察選項
    const character = worldRegistry.characters[i]; // 讀取目前角色資料
    const option = document.createElement("option"); // 建立角色觀察選項
    option.value = character.id; // 使用角色唯一識別碼保存選擇
    option.textContent = character.name + "・" + ISLAND_NAMES[character.islandIndex]; // 顯示角色名稱與所在島嶼
    characterSelect.appendChild(option); // 將實際角色選項加入選擇器
  } // 結束角色選項建立
  if (selectedCameraCharacter) characterSelect.value = selectedCameraCharacter.id; // 預設選取玩家角色以便快速追蹤
  overviewButton.addEventListener("click", enterWorldOverview); // 註冊全島總覽切換
  freeButton.addEventListener("click", setFreeCameraMode); // 註冊自由探索切換
  islandSelect.addEventListener("change", function () { enterIslandView(Number(islandSelect.value)); }); // 註冊單島選取與平滑取景
  characterSelect.addEventListener("change", function () { selectedCameraCharacter = worldRegistry.characters.find(function (item) { return item.id === characterSelect.value; }) || null; updateCameraUi(); }); // 註冊角色觀察選取
  focusButton.addEventListener("click", function () { if (cameraMode === "character" && trackedCameraCharacter === selectedCameraCharacter) setFreeCameraMode(); else enterCharacterFocus(selectedCameraCharacter); }); // 註冊追蹤或解除追蹤操作
  if (editButton) editButton.addEventListener("click", openSelectedCharacterEditor); // 有角色編輯按鈕時才註冊個人化面板操作
  zoomInButton.addEventListener("click", function () { cameraDistance = p5Api.constrain(cameraDistance / 1.25, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); }); // 以平滑阻尼放大場景
  zoomOutButton.addEventListener("click", function () { cameraDistance = p5Api.constrain(cameraDistance * 1.25, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); }); // 以平滑阻尼縮小場景
  resetButton.addEventListener("click", enterWorldOverview); // 將相機平滑重設為全島預設總覽
  updateCameraUi(); // 初始化倍率、模式及世界數量顯示
} // 結束相機面板事件註冊
function bindInteractionUi() { // 註冊探索模式、島嶼直達標籤與物件資訊卡
  const exploreButton = document.getElementById("exploreModeButton"); // 取得探索世界模式按鈕
  const playButton = document.getElementById("playModeButton"); // 取得角色遊玩模式按鈕
  const islandLayer = document.getElementById("islandLabelLayer"); // 取得島名浮動按鈕容器
  const card = document.getElementById("worldObjectCard"); // 取得情境式物件資訊卡
  if (!exploreButton || !playButton || !islandLayer || !card) throw new Error("探索操作介面缺少必要的操作元件。"); // 明確指出新介面結構缺漏
  exploreButton.addEventListener("click", function () { setInteractionMode("explore"); }); // 切換至不會移動玩家的探索操作
  playButton.addEventListener("click", function () { setInteractionMode("play"); }); // 切換至角色移動、尋路與 NPC 互動
  document.getElementById("worldObjectCloseButton").addEventListener("click", function () { setWorldSelection(null); }); // 點擊關閉鈕時清除物件選取
  document.getElementById("worldObjectPrimaryAction").addEventListener("click", handleWorldObjectPrimaryAction); // 執行目前物件卡片主要操作
  document.getElementById("worldObjectObserveButton").addEventListener("click", function () { if (selectedWorldObject && selectedWorldObject.type === "character") observeWorldCharacter(selectedWorldObject); }); // 近距離觀察而不啟用持續追蹤
  document.getElementById("worldObjectTrackButton").addEventListener("click", function () { if (selectedWorldObject && selectedWorldObject.type === "character") { if (trackedCameraCharacter === selectedWorldObject) setFreeCameraMode(); else enterCharacterFocus(selectedWorldObject); } }); // 依目前追蹤狀態開始或解除相機跟隨
  document.getElementById("worldObjectEditButton").addEventListener("click", function () { if (!document.getElementById("characterEditorPanel") || !selectedWorldObject || selectedWorldObject.type !== "character") return; selectedCameraCharacter = selectedWorldObject; openSelectedCharacterEditor(); }); // 僅在原角色編輯器存在時提供有效入口
  for (let i = 0; i < worldRegistry.islands.length; i += 1) { // 依實際登記島嶼建立直達標籤
    const descriptor = worldRegistry.islands[i]; // 讀取目前島嶼資料
    const button = document.createElement("button"); // 建立可鍵盤及觸控操作的島名按鈕
    button.type = "button"; // 避免島名按鈕提交任何表單
    button.className = "island-label-button"; // 套用與集章白色標籤不同的視覺樣式
    button.textContent = descriptor.name; // 顯示島嶼名稱
    button.setAttribute("aria-label", "觀察島嶼：" + descriptor.name); // 提供明確的輔助科技名稱
    button.dataset.islandIndex = String(descriptor.islandIndex); // 保存對應島嶼索引
    button.addEventListener("click", function () { selectIslandFromLabel(descriptor.islandIndex); }); // 直接選取並觀察此島
    islandLayer.appendChild(button); // 將標籤加入浮動介面
  } // 結束四島標籤建立
  updateInteractionModeUi(); // 初始化探索／遊玩模式按鈕狀態
} // 結束探索操作介面事件註冊
function setInteractionMode(mode) { // 切換探索與角色遊玩的輸入責任
  if (mode !== "explore" && mode !== "play") throw new Error("未知的操作模式：" + mode); // 拒絕非預期的模式值
  if (interactionMode === mode) return; // 避免重複切換造成不必要狀態重設
  interactionMode = mode; // 更新目前場景互動模式
  playerPath = []; // 模式切換時取消舊的玩家導航路徑
  playerPathWaitFrames = 0; // 模式切換時重設舊路徑的 NPC 等待計時
  pendingNpcInteraction = null; // 避免切換模式後延遲觸發舊 NPC 互動
  activeStampIndex = -1; // 清除上一次集章標籤選取
  pointerGesture = null; // 清除尚未完成的滑鼠或觸控手勢
  activePointers.clear(); // 清除仍被記錄的觸控指標
  pointerDragged = false; // 重設相機拖曳標記
  clearWorldHover(); // 清除舊模式下的游標提示
  setWorldSelection(null); // 清除選取物件與資訊卡
  updateInteractionModeUi(); // 同步更新模式按鈕與操作說明
} // 結束探索／遊玩模式切換
function updateInteractionModeUi() { // 同步呈現目前模式並防止探索時發出移動提示
  const exploreButton = document.getElementById("exploreModeButton"); // 取得探索模式按鈕
  const playButton = document.getElementById("playModeButton"); // 取得遊玩模式按鈕
  if (exploreButton) exploreButton.setAttribute("aria-pressed", String(interactionMode === "explore")); // 以存取屬性標示探索模式狀態
  if (playButton) playButton.setAttribute("aria-pressed", String(interactionMode === "play")); // 以存取屬性標示遊玩模式狀態
} // 結束操作模式狀態同步
function selectIslandFromLabel(index) { // 點選島名後直接平滑移入該島視角
  const descriptor = worldRegistry.islands.find(function (item) { return item.islandIndex === index; }); // 依場景登記資料尋找目標島嶼
  if (!descriptor) return; // 不處理不存在的島嶼索引
  enterIslandView(index); // 使用既有相機系統平滑觀察指定島嶼
  setWorldSelection(descriptor); // 顯示島嶼人口及建築資訊
} // 結束島名直達處理
function updateIslandNavigationLabels() { // 將四個島名按鈕投影至實際浮島上方
  const layer = document.getElementById("islandLabelLayer"); // 取得浮島標籤容器
  if (!layer || !camera || !p5Api) return; // 場景或介面尚未初始化時略過
  const buttons = layer.querySelectorAll(".island-label-button"); // 取得依實際島嶼建立的標籤按鈕
  for (let i = 0; i < buttons.length; i += 1) { // 逐一更新島名按鈕位置
    const index = Number(buttons[i].dataset.islandIndex); // 讀取目前標籤所屬島嶼索引
    const center = islandCenters[index]; // 取得島嶼水平中心座標
    if (!center) { buttons[i].hidden = true; continue; } // 隱藏沒有對應島嶼的資料
    const projected = new THREE.Vector3(center[0], islandElevations[index] + 2.45, center[1]).project(camera); // 將島嶼上方錨點投影至透視畫面
    const x = ((projected.x + 1) / 2) * p5Api.width; // 換算為畫布水平座標
    const y = ((1 - projected.y) / 2) * p5Api.height; // 換算為畫布垂直座標
    const visible = projected.z >= -1 && projected.z <= 1 && x > 54 && x < p5Api.width - 54 && y > 45 && y < p5Api.height - 70; // 排除相機視野外或被螢幕邊界裁切的標籤
    buttons[i].hidden = !visible; // 隱藏目前不可見的島名入口
    if (visible) { buttons[i].style.left = x + "px"; buttons[i].style.top = y + "px"; } // 依目前相機位置更新標籤錨點
    buttons[i].setAttribute("aria-current", String(cameraMode === "island" && selectedIslandIndex === index)); // 標示目前正在觀察的島嶼
  } // 結束島名按鈕投影更新
} // 結束浮島名稱定位
function getWorldPickTargets() { // 整合角色、島面、建築、攤位與集章模型供單一射線測試
  const targets = []; // 建立目前可見互動物件網格清單
  const groups = [worldRegistry.characters, worldRegistry.islands, worldRegistry.buildings, worldRegistry.marketStalls]; // 列出可選取場景物件登記表
  for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) { // 逐一讀取各物件分類
    for (let itemIndex = 0; itemIndex < groups[groupIndex].length; itemIndex += 1) { // 逐一加入物件實際模型網格
      const meshes = groups[groupIndex][itemIndex].pickMeshes || []; // 取得所屬模型的射線選取網格
      for (let meshIndex = 0; meshIndex < meshes.length; meshIndex += 1) if (isWorldPickMeshVisible(meshes[meshIndex])) targets.push(meshes[meshIndex]); // 僅測試目前顯示中的模型
    } // 結束單一分類網格走訪
  } // 結束場景物件分類走訪
  for (let i = 0; i < stampPoints.length; i += 1) { // 加入五個地面集章圈
    const meshes = stampPoints[i].worldObject ? stampPoints[i].worldObject.pickMeshes : []; // 讀取集章圈的模型清單
    for (let j = 0; j < meshes.length; j += 1) if (isWorldPickMeshVisible(meshes[j])) targets.push(meshes[j]); // 忽略已隱藏的集章模型
  } // 結束集章模型加入
  for (let i = 0; i < worldPickOccluders.length; i += 1) if (isWorldPickMeshVisible(worldPickOccluders[i])) targets.push(worldPickOccluders[i]); // 加入樹木等可見的遮擋物
  return targets; // 回傳由最近命中決定選取結果的統一模型清單
} // 結束場景射線目標彙整
function isWorldPickMeshVisible(mesh) { // 確認網格與所有上層群組目前均可見
  let node = mesh; // 從實際模型網格往父層檢查
  while (node) { if (!node.visible) return false; node = node.parent; } // 任一父層隱藏時不參與射線選取
  return true; // 所有父層皆可見時保留此射線目標
} // 結束模型可見性檢查
function pickWorldObjectAt(point) { // 從點擊位置選取最近且未被樹木等物件遮擋的模型
  const normalized = new THREE.Vector2((point.x / p5Api.width) * 2 - 1, -(point.y / p5Api.height) * 2 + 1); // 將畫布座標轉換成標準化裝置座標
  cameraPickRaycaster.setFromCamera(normalized, camera); // 使用既有 Raycaster 從相機穿過指標位置
  const hits = cameraPickRaycaster.intersectObjects(getWorldPickTargets(), false); // 以單次射線排序測試所有可選物件與遮擋物
  if (hits.length === 0) return { descriptor: null, blocked: false, hit: null }; // 空中與場景外沒有可辨識命中
  const hit = hits[0]; // 只採用最近可見表面避免選取被遮擋物件
  const descriptor = hit.object.userData.worldObjectDescriptor || null; // 從實際命中網格取得物件資料
  return { descriptor: descriptor, blocked: !descriptor, hit: hit }; // 區分一般空白與被樹木等不可選物件擋住的射線
} // 結束統一場景物件選取
function setWorldSelection(descriptor) { // 更新選取狀態、資訊卡與相機角色選項
  selectedWorldObject = descriptor || null; // 保存目前唯一選取物件
  activeStampIndex = descriptor && descriptor.type === "stamp" ? descriptor.stampIndex : -1; // 只在集章標記被選取時顯示其說明
  if (descriptor && descriptor.type === "character") { // 角色選取沿用既有相機追蹤資料
    selectedCameraCharacter = descriptor; // 同步相機控制面板中的目前角色
    const select = document.getElementById("cameraCharacterSelect"); // 取得既有角色觀察選單
    if (select) select.value = descriptor.id; // 同步選單而不自動啟動追蹤
  } else if (descriptor || interactionMode === "explore") { // 選取非角色物件或在探索模式清除選取
    selectedCameraCharacter = null; // 避免角色相機按鈕仍指向先前角色
    if (trackedCameraCharacter) setFreeCameraMode(); // 新物件選取或探索空白區時解除舊角色追蹤
  } // 結束相機角色選取同步
  updateWorldObjectCard(); // 更新右側資訊及情境操作
  document.body.classList.toggle("object-selected", Boolean(descriptor)); // 協調選取資訊卡與其他浮動面板
  replaceWorldHelper("selection", descriptor); // 以獨立線框標示選取物件而不改動共用材質
  updateBreadcrumb(); // 同步階層導覽
  updateCameraUi(); // 更新角色追蹤控制狀態
} // 結束世界物件選取更新
function replaceWorldHelper(kind, descriptor) { // 建立或移除不共用材質的選取線框
  const key = kind === "selection" ? "selectionHelper" : "hoverHelper"; // 取得對應的線框狀態欄位
  const oldHelper = kind === "selection" ? selectionHelper : hoverHelper; // 讀取待移除的舊線框
  if (oldHelper) { scene.remove(oldHelper); oldHelper.geometry.dispose(); oldHelper.material.dispose(); } // 清除舊線框資源避免堆積
  if (kind === "selection") selectionHelper = null; else hoverHelper = null; // 清除舊線框參照
  if (!descriptor || !descriptor.object) return; // 沒有實際模型時不建立虛假選取提示
  const color = kind === "selection" ? 0xe7d5ff : 0xffdfa6; // 分別使用薰衣草色選取框與暖金色懸停框
  const helper = new THREE.BoxHelper(descriptor.object, color); // 依實際模型包圍盒建立獨立線框
  helper.renderOrder = 10; // 將線框繪製在一般場景模型上層
  scene.add(helper); // 將線框加入場景但不納入物件射線
  if (kind === "selection") selectionHelper = helper; else hoverHelper = helper; // 保存線框供每影格更新與清理
} // 結束選取及懸停線框管理
function clearWorldHover() { // 清除懸停標籤、游標及輔助線框
  hoveredWorldObject = null; // 清除目前懸停物件
  const tooltip = document.getElementById("worldHoverTooltip"); // 取得物件名稱提示
  if (tooltip) tooltip.hidden = true; // 隱藏游標旁提示
  if (p5Api && p5Api.canvas) p5Api.canvas.style.cursor = "default"; // 還原場景游標
  replaceWorldHelper("hover", null); // 移除懸停線框
} // 結束懸停狀態清理
function updateWorldHover(event) { // 以最近射線命中呈現桌面懸停名稱及游標回饋
  if (!window.islandPlayerLogin || window.islandInteractionOpen || !camera || !cameraPickRaycaster) { clearWorldHover(); return; } // 非遊戲操作時清除場景提示
  const point = getCanvasPointerPosition(event); // 取得游標在畫布中的位置
  if (isInterfaceHit(point.x, point.y)) { clearWorldHover(); return; } // 游標在舊介面上時不穿透顯示物件提示
  const picked = pickWorldObjectAt(point); // 取得最近可見的物件或遮擋物
  if (!picked.descriptor) { clearWorldHover(); return; } // 只有具有明確資訊資料的場景物件可懸停
  if (hoveredWorldObject !== picked.descriptor) { hoveredWorldObject = picked.descriptor; replaceWorldHelper("hover", hoveredWorldObject); } // 物件改變時更新獨立懸停線框
  const tooltip = document.getElementById("worldHoverTooltip"); // 取得游標名稱提示元素
  tooltip.textContent = picked.descriptor.name; // 顯示精簡物件名稱
  tooltip.style.left = Math.min(event.clientX, window.innerWidth - 235) + "px"; // 將提示限制在視窗水平範圍內
  tooltip.style.top = Math.min(event.clientY, window.innerHeight - 48) + "px"; // 將提示限制在視窗垂直範圍內
  tooltip.hidden = false; // 顯示懸停物件名稱
  if (p5Api.canvas) p5Api.canvas.style.cursor = "pointer"; // 顯示物件可互動游標
} // 結束場景懸停回饋
function getCharacterCurrentIsland(descriptor) { // 依角色目前世界座標判斷其所在島嶼或雲橋
  const position = descriptor.object.getWorldPosition(new THREE.Vector3()); // 取得角色目前實際世界位置
  let nearest = -1; // 記錄最近島嶼
  let nearestDistance = Infinity; // 記錄最近島嶼的水平距離
  for (let i = 0; i < islandCenters.length; i += 1) { // 依目前位置搜尋最近的平台中心
    const distance = Math.hypot(position.x - islandCenters[i][0], position.z - islandCenters[i][1]); // 計算角色到島心的水平距離
    if (distance < nearestDistance) { nearestDistance = distance; nearest = i; } // 更新最近島嶼索引
  } // 結束島嶼位置搜尋
  return nearestDistance <= 3.4 ? ISLAND_NAMES[nearest] : "雲橋"; // 以實際所在位置而非個人設定檔島嶼顯示活動區域
} // 結束角色當前位置判斷
function getWorldObjectPresentation(descriptor) { // 依選取物件的實際資料組合資訊卡文字
  if (descriptor.type === "island") { // 顯示島嶼人口及建築數量
    const population = worldRegistry.residents.concat(worldRegistry.teachers, worldRegistry.owners, worldRegistry.players).filter(function (item) { return getCharacterCurrentIslandIndex(item) === descriptor.islandIndex; }).length; // 依互斥角色分類與目前世界座標計算島上人口
    const buildings = worldRegistry.buildings.filter(function (item) { return item.islandIndex === descriptor.islandIndex; }).length; // 依建築登記資料計算房屋數
    const stalls = worldRegistry.marketStalls.filter(function (item) { return item.islandIndex === descriptor.islandIndex; }).length; // 依攤位登記資料計算市場攤位數
    return { kind: "浮空島", location: "島嶼觀察", description: population + " 位島上角色・" + buildings + " 棟房屋・" + stalls + " 個市集攤位。點擊「觀察小島」平滑移入島嶼視角。" }; // 回傳以場景實際註冊資料計算的島嶼摘要
  } // 結束島嶼資訊組合
  if (descriptor.type === "character") { // 顯示角色身分、所屬位置及目前活動狀態
    const roleNames = { players: "玩家", residents: "居民", teachers: "教師", owners: "島主", animals: "動物" }; // 將互斥分類轉為使用者可讀文字
    const interaction = descriptor.object.userData.interaction; // 讀取教師、島主或動物既有互動資料
    const walk = descriptor.object.userData.walk; // 取得一般路人目前的漫遊狀態
    const activity = descriptor.category === "players" ? "目前位於" + getCharacterCurrentIsland(descriptor) : walk && (walk.state === "walking" || walk.state === "waiting") ? "沿 A* 漫遊前往" + ISLAND_NAMES[walk.targetIslandIndex] : walk && walk.state === "staying" ? "在此短暫停留" : walk ? "等待下一個漫遊目的地" : interaction ? "在島上等待互動" : "在島上活動"; // 依即時目的地與狀態描述角色活動
    const currentIsland = descriptor.category === "players" || descriptor.category === "residents" ? getCharacterCurrentIsland(descriptor) : ISLAND_NAMES[descriptor.islandIndex]; // 依路人世界座標顯示實際所在島或橋面
    const location = (roleNames[descriptor.category] || "角色") + "・" + currentIsland + "・" + activity; // 以目前位置而非居民原始登記島更新資訊卡
    const description = interaction ? interaction.description || interaction.title || "可在角色遊玩模式中與此角色互動。" : descriptor.category === "residents" ? "一般路人會沿可通行步道與連橋漫遊；教師與島主維持原有互動位置。" : "你目前操控的島嶼角色。"; // 說明一般路人漫遊而保留教師互動功能
    return { kind: roleNames[descriptor.category] || "角色", location: location, description: description }; // 回傳角色資訊卡文字
  } // 結束角色資訊組合
  if (descriptor.type === "building" || descriptor.type === "marketStall") return { kind: descriptor.type === "building" ? "建築" : "市集攤位", location: ISLAND_NAMES[descriptor.islandIndex], description: descriptor.type === "building" ? "城鎮裡的節慶房屋，點選其他島名可繼續探索。" : "聖誕市集的攤位，歡迎在場景中近距離觀察。" }; // 顯示實際房屋或攤位資訊
  if (descriptor.type === "stamp") { // 顯示既有集章點及其學習條件
    const stamp = stampPoints[descriptor.stampIndex]; // 取得對應的集章資料
    const quizComplete = stamp.quizIslandIndex === undefined || Boolean((window.islandQuizCompleted || [])[stamp.quizIslandIndex]); // 依既有教師測驗完成狀態判斷領章條件
    const state = stamp.completed ? "已取得印章" : quizComplete ? "可前往集章" : "可前往挑戰數學題"; // 顯示實際任務進度且不繞過測驗條件
    const quizBank = stamp.quizIslandIndex === undefined ? null : (window.islandQuizBanks || []).find(function (bank) { return bank.islandIndex === stamp.quizIslandIndex; }); // 依地點識別碼尋找題庫名稱而非島嶼陣列位置
    const location = quizBank ? quizBank.name : stamp.name; // 顯示題庫地點名稱或集章點自身名稱
    return { kind: "集章任務・" + state, location: location, description: stamp.description + (quizComplete ? " 完成地點題目後即可領取實心橘色集章。" : " 完成此地點的數學題目後即可領取集章。") }; // 依目前五地點共六題規則說明集章條件
  } // 結束集章資訊組合
  return { kind: "場景物件", location: "", description: "" }; // 提供未知型別的安全文字結果
} // 結束物件資訊卡資料組合
function updateWorldObjectCard() { // 依目前所選物件更新資訊卡與可用操作
  const card = document.getElementById("worldObjectCard"); // 取得物件資訊卡
  const primary = document.getElementById("worldObjectPrimaryAction"); // 取得情境主要操作鈕
  const observe = document.getElementById("worldObjectObserveButton"); // 取得單次近距離觀察鈕
  const track = document.getElementById("worldObjectTrackButton"); // 取得角色追蹤鈕
  const edit = document.getElementById("worldObjectEditButton"); // 取得角色編輯入口
  const status = document.getElementById("worldObjectStatus"); // 取得尋路與互動狀態文字
  if (!card || !primary || !observe || !track || !edit || !status) return; // 新版卡片不存在時不干擾既有場景
  if (!selectedWorldObject) { card.hidden = true; status.hidden = true; primary.hidden = true; observe.hidden = true; track.hidden = true; edit.hidden = true; return; } // 空白選取時收合資訊卡
  const presentation = getWorldObjectPresentation(selectedWorldObject); // 依實際登記資料產生名稱、位置與介紹
  document.getElementById("worldObjectKind").textContent = presentation.kind; // 顯示物件分類或任務狀態
  document.getElementById("worldObjectName").textContent = selectedWorldObject.name; // 顯示目前選取物件名稱
  document.getElementById("worldObjectLocation").textContent = presentation.location; // 顯示島嶼與活動狀態
  document.getElementById("worldObjectDescription").textContent = presentation.description; // 顯示實際物件介紹
  primary.hidden = true; // 先隱藏不適用的主要操作
  observe.hidden = selectedWorldObject.type !== "character"; // 只有角色可進行近距離觀察
  track.hidden = selectedWorldObject.type !== "character"; // 只有角色可啟用相機追蹤
  observe.textContent = selectedWorldObject.category === "players" ? "觀察角色" : "近距離觀察"; // 依角色分類提供清楚的觀察操作文字
  track.textContent = selectedWorldObject.category === "players" ? (trackedCameraCharacter === selectedWorldObject ? "解除追蹤" : "尋找自己") : (trackedCameraCharacter === selectedWorldObject ? "解除追蹤" : "追蹤角色"); // 玩家角色使用直接尋找自己的入口
  edit.hidden = selectedWorldObject.type !== "character" || !selectedWorldObject.profile || !selectedWorldObject.object.userData.isChibi || !document.getElementById("characterEditorPanel"); // 僅在既有編輯器已提供時顯示可用按鈕
  if (selectedWorldObject.type === "island") { primary.hidden = false; primary.textContent = "觀察小島"; } // 以主要操作進入島嶼視角
  else if (selectedWorldObject.type === "stamp") { primary.hidden = false; primary.textContent = interactionMode === "play" ? "前往集章點" : "切換遊玩並前往"; } // 探索點標籤只選取，遊玩模式才進行尋路
  else if (selectedWorldObject.type === "character" && selectedWorldObject.object.userData.interaction) { // 教師、島主與動物提供既有互動入口
    const interaction = selectedWorldObject.object.userData.interaction; // 讀取角色既有互動類型
    primary.hidden = false; // 顯示角色互動操作
    primary.textContent = interactionMode !== "play" && interaction.type === "teacher" ? "切換遊玩並前往老師" : interaction.type === "teacher" ? (isPlayerNearNpc(selectedWorldObject.object) ? "開始學習" : "前往教師位置") : interactionMode === "play" && !isPlayerNearNpc(selectedWorldObject.object) ? "前往互動" : "認識角色"; // 採用既有互動距離並提供清楚的前往狀態
  } // 結束角色互動入口設定
  card.hidden = false; // 顯示目前選取的物件資訊
} // 結束情境式資訊卡更新
function setWorldObjectStatus(message) { // 在物件資訊卡回報路徑與互動結果
  const status = document.getElementById("worldObjectStatus"); // 取得資訊卡狀態文字
  if (!status) return; // 尚未載入資訊卡時不執行 DOM 更新
  status.textContent = message || ""; // 顯示目前操作結果
  status.hidden = !message; // 沒有訊息時收合狀態列
} // 結束物件操作狀態回報
function observeWorldCharacter(descriptor) { // 將相機平移至角色但不建立持續追蹤
  if (!descriptor || descriptor.type !== "character") return; // 只處理已登記角色
  selectedCameraCharacter = descriptor; // 同步目前所選角色
  trackedCameraCharacter = null; // 確保近距離觀察不持續跟隨
  cameraMode = "free"; // 使用自由觀察模式保留手動相機控制
  descriptor.object.getWorldPosition(cameraTargetGoal); // 以角色實際世界座標作為相機目標
  cameraTargetGoal.y += descriptor.focusOffset; // 將觀察中心抬至臉部與服裝高度
  cameraDistance = Math.max(CAMERA_MIN_DISTANCE, Math.min(cameraDistance, 9.5)); // 調整至適合觀察單一角色的距離
  updateCameraUi(); // 同步顯示自由觀察與縮放狀態
} // 結束單次角色近距離觀察
function isPlayerNearNpc(npc) { // 使用實際世界座標檢查 NPC 互動距離
  if (!playerCharacter || !npc) return false; // 玩家或角色尚未建立時不符合互動條件
  const npcPosition = npc.getWorldPosition(new THREE.Vector3()); // 取得 NPC 的世界座標
  const playerPosition = playerCharacter.getWorldPosition(new THREE.Vector3()); // 取得玩家的世界座標
  return Math.hypot(playerPosition.x - npcPosition.x, playerPosition.z - npcPosition.z) <= 1.45 && Math.abs(playerPosition.y - npcPosition.y) <= 0.9; // 保留原有互動水平距離與高度限制
} // 結束 NPC 互動距離檢查
function beginNpcInteraction(npc) { // 透過原有測驗與介紹入口開啟 NPC 互動
  if (!npc || !npc.userData.interaction) return false; // 不讓一般居民觸發未定義的互動
  const interaction = npc.userData.interaction; // 取得教師、島主或動物既有互動資料
  if (interaction.type === "teacher" && window.openIslandQuiz) window.openIslandQuiz(interaction.islandIndex); // 由教師開啟所屬地點數學測驗
  else if (window.openNpcStory) window.openNpcStory(interaction); // 由島主或動物開啟原有介紹視窗
  else return false; // 缺少原有互動入口時明確回報未執行
  pendingNpcInteraction = null; // 清除已完成的自動前往狀態
  return true; // 回報互動視窗已開啟
} // 結束既有 NPC 互動入口
function findNpcApproachPath(npc) { // 以既有 A* 尋路尋找 NPC 周圍可互動位置
  const target = npc.getWorldPosition(new THREE.Vector3()); // 取得 NPC 的實際世界座標
  let bestPath = []; // 保存目前距離較短的可行路徑
  let bestLength = Infinity; // 保存目前最短路徑長度
  for (let radiusIndex = 0; radiusIndex < 2; radiusIndex += 1) { // 依序測試近距離與稍遠的安全靠近圈
    const radius = radiusIndex === 0 ? 0.9 : 1.2; // 設定不與 NPC 模型重疊的接近距離
    for (let direction = 0; direction < 8; direction += 1) { // 以八個方向尋找可站立的接近位置
      const angle = direction * Math.PI / 4; // 計算目前候選方向
      const path = findWalkPath(playerCharacter.position.x, playerCharacter.position.z, target.x + Math.cos(angle) * radius, target.z + Math.sin(angle) * radius); // 沿用既有 A* 與靜態碰撞網格
      if (path.length === 0) continue; // 略過平台外或障礙後方的無效位置
      const endpoint = path[path.length - 1]; // 取得 A* 實際選中的可行走終點
      if (Math.hypot(endpoint.x - target.x, endpoint.z - target.z) > 1.45 || path.length >= bestLength) continue; // 確保終點位於原互動距離且保留最短路徑
      bestPath = path; // 保存新的較短有效路徑
      bestLength = path.length; // 更新已找到的最短路徑長度
    } // 結束八方向候選位置測試
  } // 結束 NPC 靠近距離測試
  return bestPath; // 回傳可抵達 NPC 互動距離的路徑或空陣列
} // 結束 NPC 接近路徑搜尋
function beginNpcInteractionTravel(descriptor) { // 切換遊玩模式並使用 A* 靠近所選 NPC
  if (!descriptor || descriptor.type !== "character" || !descriptor.object.userData.interaction) return; // 一般居民不顯示尚未實作的任務操作
  const npc = descriptor.object; // 保存 NPC 實際場景物件
  if (interactionMode !== "play") { setInteractionMode("play"); setWorldSelection(descriptor); } // 從探索模式進入遊玩時保留本次目標
  if (isPlayerNearNpc(npc)) { beginNpcInteraction(npc); return; } // 已在原互動距離內時直接開啟既有互動視窗
  const path = findNpcApproachPath(npc); // 使用原有 A* 與碰撞網格規劃安全接近路線
  if (path.length === 0) { setWorldObjectStatus("找不到前往此角色的有效路徑，請改從橋面或島上步道接近。"); return; } // 無路徑時明確告知使用者
  pendingNpcInteraction = descriptor; // 抵達後開啟此角色既有互動
  playerPath = path; // 交由既有玩家更新迴圈執行路徑
  playerPathWaitFrames = 0; // 開始新路徑時清除舊的 NPC 等待計時
  startPlayerCameraFollow(); // 沿用既有玩家相機跟隨行為
  setWorldObjectStatus("正在前往" + descriptor.name + "；抵達互動距離後會開啟原有互動。"); // 顯示目的地與抵達後行為
} // 結束 NPC 導航與互動
function startStampTravel(stampIndex) { // 在角色遊玩模式中尋路前往原有集章位置
  const stamp = stampPoints[stampIndex]; // 取得目標地點
  if (!stamp || stamp.completed) { setWorldObjectStatus(stamp ? "這枚印章已經取得。" : "找不到指定集章地點。"); return; } // 明確處理已完成或不存在的目標
  const requiresQuiz = stamp.quizIslandIndex !== undefined && !(window.islandQuizCompleted || [])[stamp.quizIslandIndex]; // 依既有測驗完成狀態保存集章前置條件
  const path = findWalkPath(playerCharacter.position.x, playerCharacter.position.z, stamp.x, stamp.z); // 依既有 A* 尋找平台或橋面路徑
  if (path.length === 0) { setWorldObjectStatus("找不到通往此集章地點的有效路徑。"); return; } // 無路徑時提供明確回饋
  activeStampIndex = stampIndex; // 同步底部既有集章說明
  playerPath = path; // 啟動既有角色自動尋路
  playerPathWaitFrames = 0; // 開始新路徑時清除舊的 NPC 等待計時
  startPlayerCameraFollow(); // 沿用原有玩家相機跟隨方式
  const quizBank = requiresQuiz ? (window.islandQuizBanks || []).find(function (bank) { return bank.islandIndex === stamp.quizIslandIndex; }) : null; // 依地點識別碼查找題庫名稱
  const locationName = quizBank ? quizBank.name : stamp.name; // 沒有對應題庫時使用集章點自身名稱
  setWorldObjectStatus(requiresQuiz ? "正在前往" + stamp.name + "；請完成" + locationName + "的數學題目，抵達圓圈不會略過集章條件。" : "正在前往" + stamp.name + "；集章條件仍依目前地點題目判定。"); // 依目前題庫規則顯示尋路與集章條件
} // 結束集章地點尋路
function handleWorldObjectPrimaryAction() { // 依選取物件類型啟動觀察、尋路或原有 NPC 互動
  const descriptor = selectedWorldObject; // 保存目前物件選取
  if (!descriptor) return; // 無選取物件時不執行操作
  if (descriptor.type === "island") { enterIslandView(descriptor.islandIndex); return; } // 使用既有平滑相機觀察島嶼
  if (descriptor.type === "stamp") { // 檢查目前主要操作是否為集章任務
    if (interactionMode !== "play") { setInteractionMode("play"); setWorldSelection(descriptor); } // 探索模式先切換為玩家遊玩
    startStampTravel(descriptor.stampIndex); // 沿用既有 A* 前往集章位置
    return; // 結束集章操作
  } // 結束集章任務判斷
  if (descriptor.type !== "character" || !descriptor.object.userData.interaction) return; // 一般居民只有資訊，不顯示未實作互動
  const interaction = descriptor.object.userData.interaction; // 取得既有角色互動資料
  if (interactionMode !== "play" && interaction.type !== "owner" && interaction.type !== "animal") { beginNpcInteractionTravel(descriptor); return; } // 教師必須進入遊玩模式並符合原有測驗流程
  if (interaction.type === "owner" || interaction.type === "animal") { // 島主與動物延用原有人物介紹
    if (interactionMode === "play" && !isPlayerNearNpc(descriptor.object)) { beginNpcInteractionTravel(descriptor); return; } // 遊玩模式先走至原互動距離
    beginNpcInteraction(descriptor.object); // 探索模式可直接閱讀島主或動物的既有介紹
    return; // 結束介紹操作
  } // 結束島主與動物介紹判斷
  beginNpcInteractionTravel(descriptor); // 教師沿 A* 抵達後開啟所屬地點數學測驗
} // 結束物件資訊卡主要操作
function getCharacterProfileValue(profile, path) { // 依表單資料路徑讀取巢狀角色設定
  return path.split(".").reduce(function (value, key) { return value && value[key]; }, profile); // 逐層讀取設定值
} // 結束角色設定讀取程序
function setCharacterProfileValue(profile, path, value) { // 依表單資料路徑更新巢狀角色設定
  const keys = path.split("."); // 將欄位路徑切成資料鍵
  let target = profile; // 從角色設定根節點開始尋找
  for (let i = 0; i < keys.length - 1; i += 1) { // 走訪最後一層之前的父物件
    if (!target || !Object.prototype.hasOwnProperty.call(target, keys[i])) return false; // 拒絕不存在的資料路徑
    target = target[keys[i]]; // 移至下一層設定物件
  } // 結束巢狀設定路徑走訪
  if (!target || !Object.prototype.hasOwnProperty.call(target, keys[keys.length - 1])) return false; // 拒絕修改未知欄位
  target[keys[keys.length - 1]] = value; // 更新已知角色設定值
  return true; // 回報設定更新成功
} // 結束角色設定更新程序
function updateCharacterOption(descriptor) { // 同步更新相機角色選單中的最新名稱
  const select = document.getElementById("cameraCharacterSelect"); // 取得角色觀察選單
  if (!select) return; // 選單尚未建立時略過
  const option = Array.from(select.options).find(function (item) { return item.value === descriptor.id; }); // 依角色唯一 ID 找到對應選項
  if (option) option.textContent = descriptor.name + "・" + ISLAND_NAMES[descriptor.islandIndex]; // 顯示已個人化角色名稱
} // 結束角色觀察名稱同步
function applyCharacterProfile(descriptor) { // 即時替換模型外觀而保留角色根節點及活動資料
  const object = descriptor.object; // 取得穩定的角色根群組
  const previousName = descriptor.name; // 保存既有名稱以同步 NPC 顯示文字
  const previousCollision = object.userData.collisionBounds; // 記錄模型替換前的碰撞尺寸
  const profile = normalizeCharacterProfile(descriptor.profile); // 驗證最新外觀與行為設定
  const oldModel = object.userData.characterModel; // 取得目前外觀模型群組
  const newModel = createChibiModel(profile); // 依新設定建立共用幾何的預覽模型
  if (oldModel) object.remove(oldModel); // 僅移除舊外觀而不替換角色根節點
  object.add(newModel); // 將新外觀掛回原有角色根節點
  object.scale.setScalar(profile.appearance.scale); // 更新整體比例但不移動角色
  object.userData.profile = profile; // 保留最新設定於原有遊戲物件
  object.userData.characterModel = newModel; // 更新可替換模型參照
  object.userData.arms = newModel.userData.arms; // 重新連結原有手臂動畫參照
  object.userData.legs = newModel.userData.legs; // 重新連結原有腿部動畫參照
  refreshCharacterCollisionBounds(object); // 依新模型尺寸更新動態碰撞體
  const nextCollision = object.userData.collisionBounds; // 取得模型替換後的碰撞尺寸
  if (object === playerCharacter && navigationGrid.size > 0 && (!previousCollision || Math.abs(nextCollision.radius - previousCollision.radius) > 0.01 || Math.abs(nextCollision.height - previousCollision.height) > 0.01)) buildNavigationGrid(); // 玩家尺寸改變時重建靜態尋路網格
  descriptor.name = profile.name; // 更新觀察及編輯面板顯示名稱
  descriptor.profile = profile; // 更新場景註冊中的個人化設定參照
  const interaction = object.userData.interaction; // 取得既有 NPC 對話或測驗資料
  if (interaction && Object.prototype.hasOwnProperty.call(interaction, "name")) interaction.name = descriptor.name; // 同步角色名稱至原有互動名稱欄位
  if (interaction && interaction.title === previousName) interaction.title = descriptor.name; // 只同步原本直接使用角色名稱的介紹標題
  refreshCharacterPickMeshes(descriptor); // 讓角色 Raycaster 改用新模型網格
  const walk = object.userData.walk; // 讀取原有散步路徑資料
  if (walk) { // 居民角色更新速度並保留目前漫遊目的地
    walk.speed = walk.baseSpeed * profile.behavior.walkSpeed; // 套用角色個別行走速度
  } // 結束居民散步參數更新
  updateCharacterOption(descriptor); // 同步角色選單中可編輯的顯示名稱
  updateCameraUi(); // 保留角色選取、追蹤與資訊面板狀態
} // 結束角色外觀即時替換程序
function fillCharacterEditor(descriptor, preserveSnapshot) { // 將指定角色資料填入個人化設定表單
  const panel = document.getElementById("characterEditorPanel"); // 取得可收合角色設定面板
  const form = document.getElementById("characterEditorForm"); // 取得角色設定表單
  const profile = descriptor && descriptor.profile; // 取得角色集中設定檔
  if (!panel || !form || !profile) return false; // 缺少必要資料時不開啟編輯面板
  if (!preserveSnapshot && (characterEditorDescriptor !== descriptor || panel.hidden)) characterEditorSnapshot = cloneProfileData(profile); // 只在開始新編輯時保存原始快照
  characterEditorDescriptor = descriptor; // 保存目前正在編輯的角色
  form.querySelectorAll("[data-profile-path]").forEach(function (control) { // 逐一填入設定欄位
    const value = getCharacterProfileValue(profile, control.dataset.profilePath); // 依欄位路徑取出對應設定
    if (control.type === "checkbox") control.checked = Boolean(value); // 將布林值填入勾選欄
    else control.value = value === null || value === undefined ? "" : String(value); // 將文字、色彩、數值與選項填入表單
    control.disabled = !descriptor.object.userData.isChibi; // 野生動物維持專屬模型且不接受人形編輯
  }); // 結束表單欄位填入
  document.getElementById("characterEditorName").textContent = profile.name; // 顯示目前角色名稱
  document.getElementById("characterEditorId").textContent = profile.id; // 顯示穩定且不可變的角色 ID
  document.getElementById("characterEditorRole").textContent = CHARACTER_ROLE_LABELS[profile.role] || profile.role; // 顯示角色類型
  document.getElementById("characterEditorIsland").textContent = ISLAND_ROLE_LABELS[descriptor.islandIndex]; // 顯示角色所屬島嶼
  const status = document.getElementById("characterEditorStatus"); // 取得編輯器狀態文字
  status.textContent = !descriptor.object.userData.isChibi ? "野生動物使用專屬模型；人形外觀編輯器不會改動牠們的造型。" : profileStorageWarning || "即時預覽中；儲存後才會寫入本機，取消會還原編輯前造型。"; // 明確顯示預覽、儲存與取消行為
  panel.hidden = false; // 僅在使用者主動選擇編輯時顯示面板
  document.body.classList.add("editor-open"); // 協調其他資訊面板並鎖住背景角色控制
  document.getElementById("worldObjectCard").hidden = true; // 避免角色資訊卡與造型編輯器疊在一起
  window.islandEditorOpen = true; // 阻止面板開啟時鍵盤移動玩家
  if (!preserveSnapshot) { const firstControl = form.querySelector("input:not([disabled]), select:not([disabled])"); if (firstControl) firstControl.focus(); } // 開啟造型編輯時將焦點移入表單
  return true; // 回報設定表單已成功載入
} // 結束角色資料填入程序
function openSelectedCharacterEditor() { // 開啟相機面板目前選取角色的個人化設定
  if (!selectedCameraCharacter || !selectedCameraCharacter.profile || !selectedCameraCharacter.object.userData.isChibi) return; // 僅支援具有模組化人形模型的角色
  characterEditorFocusReturn = document.activeElement; // 保存開啟編輯前的焦點以便取消後恢復
  fillCharacterEditor(selectedCameraCharacter); // 顯示玩家、居民、教師或島主設定
} // 結束角色編輯器開啟程序
function handleCharacterEditorInput(event) { // 依欄位即時套用角色外觀或進階資料
  const descriptor = characterEditorDescriptor; // 取得目前編輯角色
  const control = event.target; // 取得引發變更的表單欄位
  if (!descriptor || !control || !control.dataset.profilePath || control.disabled) return; // 無有效角色或欄位時不處理
  let value = control.type === "checkbox" ? control.checked : control.value; // 讀取核取方塊或一般表單值
  if (control.type === "range") value = Number(value); // 將滑桿內容轉為有限數值
  if (!setCharacterProfileValue(descriptor.profile, control.dataset.profilePath, value)) return; // 僅更新已知角色設定欄位
  normalizeCharacterProfile(descriptor.profile); // 即時限制外部輸入與本機設定的值域
  if (control.dataset.profilePath === "name") { // 名稱變更只更新索引不重建 3D 模型
    const previousName = descriptor.name; // 保存原名稱以同步既有 NPC 互動內容
    descriptor.name = descriptor.profile.name; // 同步場景角色顯示名稱
    const interaction = descriptor.object.userData.interaction; // 取得原有 NPC 互動資料
    if (interaction && Object.prototype.hasOwnProperty.call(interaction, "name")) interaction.name = descriptor.name; // 同步互動資料中的角色名稱
    if (interaction && interaction.title === previousName) interaction.title = descriptor.name; // 僅更新直接沿用角色名稱的介紹標題
    document.getElementById("characterEditorName").textContent = descriptor.name; // 同步造型編輯器標題
    updateCharacterOption(descriptor); // 同步相機角色選項
    updateWorldObjectCard(); // 同步角色資訊卡及目前麵包屑
    updateBreadcrumb(); // 同步世界階層導覽中的角色名稱
  } else if (control.dataset.profilePath.indexOf("appearance.") === 0 || control.dataset.profilePath.indexOf("outfit.") === 0 || control.dataset.profilePath.indexOf("accessories.") === 0) applyCharacterProfile(descriptor); // 外觀資料改動時立即替換模型
  else if (control.dataset.profilePath.indexOf("behavior.") === 0 && descriptor.object.userData.walk) { // 散步參數只更新既有路徑
    const walk = descriptor.object.userData.walk; // 取得居民的原有散步路徑
    walk.speed = walk.baseSpeed * descriptor.profile.behavior.walkSpeed; // 即時套用行走速度
  } // 結束依設定類型更新模型或行為
  document.getElementById("characterEditorStatus").textContent = profileStorageWarning || "即時預覽中；尚未儲存到本機。"; // 明確標記目前設定尚未持久化
} // 結束表單即時更新程序
function closeCharacterEditor(restoreChanges) { // 關閉編輯器並視需要還原尚未儲存的修改
  const panel = document.getElementById("characterEditorPanel"); // 取得角色設定面板
  const descriptor = characterEditorDescriptor; // 保存目前編輯角色
  if (!panel || panel.hidden) return; // 避免重複關閉或操作不存在的介面
  if (restoreChanges && descriptor && characterEditorSnapshot) { // 取消時恢復編輯開始或上次儲存時的快照
    Object.keys(descriptor.profile).forEach(function (key) { delete descriptor.profile[key]; }); // 保留 profile 物件參照並移除未儲存欄位
    Object.assign(descriptor.profile, cloneProfileData(characterEditorSnapshot)); // 還原快照資料
    descriptor.object.userData.profile = descriptor.profile; // 同步原角色節點的設定參照
    applyCharacterProfile(descriptor); // 還原模型、名稱及行走參數
    fillCharacterEditor(descriptor, true); // 將還原後設定回填至隱藏面板的表單欄位
  } // 結束取消還原
  panel.hidden = true; // 收起造型編輯面板
  document.body.classList.remove("editor-open"); // 恢復世界資訊與快捷工具顯示
  window.islandEditorOpen = false; // 恢復玩家與相機操作
  characterEditorDescriptor = null; // 清除目前編輯角色
  characterEditorSnapshot = null; // 清除暫存設定快照
  updateWorldObjectCard(); // 關閉編輯器後恢復目前選取物件資訊
  if (window.restoreIslandGameFocus) window.restoreIslandGameFocus(characterEditorFocusReturn); // 僅還原至仍可見的操作，否則交回遊戲畫面
  characterEditorFocusReturn = null; // 清除焦點參照
  updateCameraUi(); // 同步恢復角色與相機資訊
} // 結束角色編輯器關閉
window.closeIslandCharacterEditor = closeCharacterEditor; // 提供登出流程使用相同的編輯器關閉及焦點清理程序
function bindCharacterEditor() { // 註冊角色編輯、預覽、還原與本機儲存事件
  if (!document.getElementById("characterEditorPanel")) return; // 角色編輯面板未提供時保留基本場景操作
  const form = document.getElementById("characterEditorForm"); // 取得編輯器表單
  const resetButton = document.getElementById("characterEditorResetButton"); // 取得恢復預設按鈕
  const saveButton = document.getElementById("characterEditorSaveButton"); // 取得儲存設定按鈕
  const cancelButton = document.getElementById("characterEditorCancelButton"); // 取得取消並關閉按鈕
  if (!form || !resetButton || !saveButton || !cancelButton) throw new Error("角色編輯面板缺少必要的操作元件。"); // 明確回報編輯介面結構不完整
  cancelButton.addEventListener("click", function () { closeCharacterEditor(true); }); // 取消未儲存修改並關閉面板
  form.addEventListener("submit", function (event) { event.preventDefault(); }); // 阻止表單預設重新載入頁面
  form.addEventListener("input", function (event) { if (event.target.type === "range" || event.target.type === "color" || event.target.type === "text") handleCharacterEditorInput(event); }); // 即時預覽滑桿、色彩及角色名稱
  form.addEventListener("change", function (event) { if (event.target.tagName === "SELECT" || event.target.type === "checkbox") handleCharacterEditorInput(event); }); // 即時更新下拉選項及配件開關
  saveButton.addEventListener("click", function () { // 儲存目前編輯角色的完整個人化資料
    if (!characterEditorDescriptor) { document.getElementById("characterEditorStatus").textContent = "請先選取可編輯角色。"; return; } // 沒有角色時明確提示使用者
    const saved = persistCharacterProfile(characterEditorDescriptor.profile); // 寫入同源本機設定
    if (saved) characterEditorSnapshot = cloneProfileData(characterEditorDescriptor.profile); // 將最新已儲存資料設為取消還原點
    document.getElementById("characterEditorStatus").textContent = saved ? "設定已儲存；重新整理後仍會保留。" : profileStorageWarning; // 依實際寫入結果呈現狀態
  }); // 結束個人化儲存事件
  resetButton.addEventListener("click", function () { // 還原此角色的預設外觀與行為
    if (!characterEditorDescriptor) { document.getElementById("characterEditorStatus").textContent = "請先選取可編輯角色。"; return; } // 沒有角色時明確提示使用者
    const descriptor = characterEditorDescriptor; // 暫存目前角色參照
    const defaults = characterProfileDefaults[descriptor.id]; // 讀取場景建立時保存的原始設定
    if (!defaults) throw new Error("找不到此角色的預設設定：" + descriptor.id); // 明確回報預設資料缺漏
    Object.keys(descriptor.profile).forEach(function (key) { delete descriptor.profile[key]; }); // 清除現有欄位保留設定物件參照
    Object.assign(descriptor.profile, cloneProfileData(defaults)); // 將原始設定複製回同一物件
    descriptor.object.userData.profile = descriptor.profile; // 同步角色根節點中的設定參照
    applyCharacterProfile(descriptor); // 重新建立預設外觀並更新活動參數
    fillCharacterEditor(descriptor, true); // 預覽預設值但保留原始取消快照
    document.getElementById("characterEditorStatus").textContent = "已預覽預設造型；按「儲存造型」才會正式套用，取消可還原原設定。"; // 明確說明預設值尚未寫入本機
  }); // 結束恢復預設事件
  document.addEventListener("keydown", function (event) { if (event.key === "Escape" && !document.getElementById("characterEditorPanel").hidden) { event.preventDefault(); closeCharacterEditor(true); } }); // 支援 Escape 取消編輯並還原未儲存內容
  if (profileStorageWarning) document.getElementById("characterEditorStatus").textContent = profileStorageWarning; // 顯示啟動時讀取本機資料失敗的警告
} // 結束角色編輯器事件註冊
function bindImmersiveInterface() { // 串接世界快捷列、設定、操作提示及集章護照
  const modalFocus = new Map(); // 記錄每個視窗開啟前的鍵盤焦點
  function openModal(id) { // 開啟非測驗設定視窗並暫停背景輸入
    const modal = document.getElementById(id); // 取得要開啟的介面視窗
    if (!modal) throw new Error("找不到介面視窗：" + id); // 明確指出缺少的介面元素
    modalFocus.set(id, document.activeElement); // 保存開啟前焦點以便關閉時恢復
    modal.hidden = false; // 顯示視窗及背景遮罩
    window.islandUiModalOpen = true; // 鎖住背景相機與玩家操作
    const firstControl = modal.querySelector("button, input, select"); // 取得視窗內第一個可操作控件
    if (firstControl) firstControl.focus(); // 將鍵盤焦點移入視窗
  } // 結束設定視窗開啟
  function closeModal(id) { // 關閉設定視窗並恢復背景操作
    const modal = document.getElementById(id); // 取得要關閉的視窗
    if (!modal || modal.hidden) return; // 避免重複關閉
    modal.hidden = true; // 隱藏遮罩及視窗
    window.islandUiModalOpen = Boolean(document.querySelector(".modal-overlay:not([hidden])")); // 若仍有其他一般視窗開啟則保持背景鎖定
    const focusTarget = modalFocus.get(id); // 讀取原先焦點
    if (window.restoreIslandGameFocus) window.restoreIslandGameFocus(focusTarget); // 僅還原至仍可見的按鈕，否則交回遊戲畫面
    modalFocus.delete(id); // 清除暫存焦點
  } // 結束設定視窗關閉
  const settings = document.getElementById("settingsDialog"); // 取得場景設定視窗
  const guide = document.getElementById("guideDialog"); // 取得操作說明視窗
  document.getElementById("settingsButton").addEventListener("click", function () { openModal("settingsDialog"); }); // 從右上角開啟場景設定
  document.getElementById("helpButton").addEventListener("click", function () { window.showIslandGuide(); }); // 可隨時重開操作引導
  document.getElementById("settingsCloseButton").addEventListener("click", function () { closeModal("settingsDialog"); }); // 關閉場景設定
  document.getElementById("guideCloseButton").addEventListener("click", function () { window.completeIslandGuide(); }); // 關閉提示並記錄已讀狀態
  document.getElementById("guideDoneButton").addEventListener("click", function () { window.completeIslandGuide(); }); // 完成首次引導並返回小島
  settings.addEventListener("click", function (event) { if (event.target === settings) closeModal("settingsDialog"); }); // 點擊設定遮罩可關閉視窗
  guide.addEventListener("click", function (event) { if (event.target === guide) window.completeIslandGuide(); }); // 點擊說明遮罩可關閉並記錄提示
  window.completeIslandGuide = function () { // 關閉操作說明並記錄首次引導狀態
    closeModal("guideDialog"); // 使用統一焦點與互動鎖定處理關閉
    try { window.localStorage.setItem("lavender-cloud-guide-complete-v1", "true"); } catch (error) { console.warn("無法儲存操作引導狀態。", error); } // 儲存失敗時保留可繼續遊玩的狀態並明確記錄
  }; // 結束操作說明完成入口
  window.showIslandGuide = function () { // 開啟可跳過並可再次檢視的操作引導
    openModal("guideDialog"); // 顯示四項基本操作提示
  }; // 結束操作說明入口
  document.addEventListener("keydown", function (event) { // 支援 Escape 關閉設定及教學視窗
    if (event.key === "Escape") { if (!settings.hidden) closeModal("settingsDialog"); else if (!guide.hidden) window.completeIslandGuide(); return; } // Escape 關閉一般設定視窗
    if (event.key !== "Tab" || (settings.hidden && guide.hidden)) return; // 只在一般視窗開啟時管理 Tab 焦點
    const modal = !settings.hidden ? settings : guide; // 取得目前顯示的設定或教學視窗
    const controls = Array.from(modal.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled])")).filter(function (item) { return item.getClientRects().length > 0; }); // 篩選視窗內可見且可聚焦的控件
    if (!controls.length) return; // 沒有可操作控件時不改變焦點
    if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); } // 從第一項反向循環至最後一項
    else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); } // 從最後一項循環回第一項
  }); // 結束一般介面視窗快捷鍵
  document.getElementById("snowSettingToggle").addEventListener("change", function (event) { snowEnabled = event.target.checked; }); // 從設定選單切換原有 3D 飄雪
  document.getElementById("lightsSettingToggle").addEventListener("change", function (event) { setDecorativeLights(event.target.checked); }); // 從設定選單切換原有裝飾燈
  const developerPanel = document.getElementById("developerPanel"); // 取得預設收合的技術工具
  const developerToggle = document.getElementById("developerModeToggle"); // 取得開發者工具顯示開關
  developerToggle.addEventListener("click", function () { // 依使用者明確操作顯示或隱藏技術工具
    const enabled = !document.body.classList.contains("developer-mode"); // 計算下次開發者模式狀態
    document.body.classList.toggle("developer-mode", enabled); // 控制進階角色欄位與技術樣式
    developerPanel.hidden = !enabled; // 將相機控制面板預設隱藏
    developerPanel.open = enabled; // 啟用時直接顯示相機技術控制
    developerToggle.setAttribute("aria-pressed", String(enabled)); // 同步輔助科技狀態
    developerToggle.textContent = enabled ? "隱藏開發者工具" : "顯示開發者工具"; // 顯示目前可用的下一步操作
    document.getElementById("developerModeStatus").textContent = enabled ? "相機及角色技術設定已顯示。" : "一般探索介面已恢復。"; // 明確提示工具狀態
    if (!enabled) closeModal("settingsDialog"); // 關閉設定後不留下空白遮罩
  }); // 結束開發者工具切換
  document.getElementById("worldZoomInButton").addEventListener("click", function () { cameraDistance = p5Api.constrain(cameraDistance / 1.25, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); }); // 以既有相機距離上限平滑放大
  document.getElementById("worldZoomOutButton").addEventListener("click", function () { cameraDistance = p5Api.constrain(cameraDistance * 1.25, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); }); // 以既有相機距離下限平滑縮小
  document.getElementById("worldOverviewButton").addEventListener("click", function () { enterWorldOverview(); setWorldSelection(null); }); // 一次點擊返回全島世界總覽
  document.getElementById("findPlayerButton").addEventListener("click", function () { if (!worldRegistry.players.length) { setWorldObjectStatus("目前沒有已建立的玩家角色。"); return; } enterCharacterFocus(worldRegistry.players[0]); }); // 聚焦玩家角色且沿用現有相機追蹤
  document.getElementById("breadcrumbWorld").addEventListener("click", function () { enterWorldOverview(); setWorldSelection(null); }); // 點麵包屑世界層返回總覽
  document.getElementById("breadcrumbIsland").addEventListener("click", function () { const index = getObservedIslandIndex(); if (index >= 0) enterIslandView(index); else enterWorldOverview(); }); // 點島嶼層返回目前實際觀察島
  document.getElementById("breadcrumbCharacter").addEventListener("click", function () { if (selectedWorldObject && selectedWorldObject.type === "character") enterCharacterFocus(selectedWorldObject); }); // 點角色層重新聚焦選取角色
  const passportToggle = document.getElementById("passportToggle"); // 取得集章地點清單開關
  passportToggle.addEventListener("click", function () { const list = document.getElementById("passportStampList"); list.hidden = !list.hidden; passportToggle.setAttribute("aria-expanded", String(!list.hidden)); passportToggle.textContent = list.hidden ? "查看五個探索地點" : "收合探索地點"; }); // 展開或收合集章任務入口
  updatePassportUi(); // 首次依實際五個集章地點建立護照清單
  updateCameraUi(); // 同步工具列倍率、麵包屑、統計與護照
  window.showFirstIslandGuide = function () { // 由訪客登島事件觸發首次使用提示
    try { if (window.localStorage.getItem("lavender-cloud-guide-complete-v1") !== "true") window.showIslandGuide(); } catch (error) { console.warn("無法讀取操作引導狀態，將顯示首次操作提示。", error); window.showIslandGuide(); } // 儲存不可用時仍顯示提示並記錄問題
  }; // 結束首次引導判斷入口
} // 結束沉浸式 HUD 事件註冊
function drawInstance() { // 由 p5.js 實例主迴圈更新遊戲並繪製介面
  const deltaSeconds = Math.min(p5Api.deltaTime / 1000, 0.05); // 限制單影格更新時間避免長時間停頓造成跳躍
  p5Api.clear(); // 清除透明介面畫布以顯示底層 3D 場景
  updateSnow(); // 更新飄雪粒子
  updateResidentWanderers(deltaSeconds); // 更新一般路人的漫遊狀態機與細分碰撞移動
  updateWaterfallSystems(deltaSeconds); // 以預先建立的物件池更新雙山瀑布水流與水霧
  updatePlayer(deltaSeconds); // 讀取方向鍵或點擊路徑移動主角
  updateCameraControls(deltaSeconds); // 以阻尼套用攝影機旋轉與縮放目標
  updateIslandNavigationLabels(); // 依相機位置更新四座島名直達標籤
  if (selectionHelper) selectionHelper.update(); // 讓選取線框持續貼合移動中的角色
  if (hoverHelper) hoverHelper.update(); // 讓懸停線框持續貼合場景物件
  if (p5Api.frameCount % 12 === 0) updateCameraUi(); // 定期更新縮放倍率及觀察區域但不增加每影格 DOM 操作
  renderer.render(scene, camera); // 繪製 Three.js 立體場景
  drawInterface(); // 繪製繁體中文操作介面
} // 結束 p5.js 每影格主迴圈
function updateSnow() { // 由 p5.js 實例影格更新立體飄雪
  for (let i = 0; i < snowflakes.length; i += 1) { // 逐一更新雪花粒子
    const flake = snowflakes[i]; // 取得目前雪花資料
    if (!flake.mesh) { // 確認雪花網格已建立
      continue; // 尚未建立時略過此雪花
    } // 結束雪花網格檢查
    flake.mesh.visible = snowEnabled; // 依操作介面設定顯示雪花
    if (!snowEnabled) { // 檢查飄雪是否已關閉
      continue; // 關閉時略過位置更新
    } // 結束飄雪狀態檢查
    flake.mesh.position.y -= flake.speed; // 讓雪花緩慢落下
    flake.mesh.position.x += Math.sin(p5Api.frameCount * 0.012 + i) * 0.003; // 讓雪花左右輕柔飄動
    if (flake.mesh.position.y < 0) { // 檢查雪花是否落至平台高度
      flake.mesh.position.y = p5Api.random(5, 10); // 將落下的雪花送回高空
      flake.mesh.position.x = p5Api.random(-9, 9); // 重設雪花水平位置
    } // 結束雪花重置檢查
  } // 結束雪花動畫迴圈
} // 結束飄雪更新程序
function updatePlayer(deltaSeconds) { // 依鍵盤或滑鼠尋路更新玩家角色
  if (!playerCharacter) { // 確認主角已建立
    return; // 尚未初始化時略過玩家更新
  } // 結束主角初始化檢查
  lastPlayerInput = getPlayerKeyboardInputLabel(); // 每影格保留實際讀到的鍵盤狀態供診斷
  if (!window.islandPlayerLogin) { // 確認玩家已使用登島通行證進入場景
    lastPlayerLockReason = "尚未登島"; // 記錄登入狀態造成的輸入鎖
    animatePlayer(deltaSeconds, false); // 登入前僅保留主角待機動畫
    return; // 未登入時不允許移動角色
  } // 結束登入狀態檢查
  if (!playerSpawnInitialized) initializePlayerSpawn(); // 首次登島時避開初始位置附近的動態 NPC
  if (window.islandInteractionOpen || window.islandUiModalOpen || window.islandEditorOpen) { // 檢查測驗、設定或角色編輯是否鎖定場景操作
    lastPlayerLockReason = getPlayerInputLockReason(); // 呈現目前實際生效的視窗鎖定來源
    playerPath = []; // 開啟測驗時停止自動尋路
    animatePlayer(deltaSeconds, false); // 保持角色待機動畫
    return; // 測驗畫面開啟時暫停場景移動
  } // 結束測驗移動鎖定
  if (interactionMode !== "play") { // 探索模式僅觀察世界，不接受玩家方向鍵或舊尋路
    lastPlayerLockReason = "目前是探索模式"; // 明確指出角色未移動的模式原因
    playerPath = []; // 清除探索模式下殘留的自動導航
    pendingNpcInteraction = null; // 防止探索模式延遲觸發 NPC 互動
    animatePlayer(deltaSeconds, false); // 保留角色待機動畫
    return; // 確保探索點擊及鍵盤操作不會移動玩家
  } // 結束探索模式移動鎖定
  const activeElement = document.activeElement; // 取得目前鍵盤焦點以避免操作島嶼選單時移動玩家
  if (isVisibleFocusTarget(activeElement) && activeElement.closest && activeElement.closest(".camera-panel select, .character-editor-panel input, .character-editor-panel select, .character-editor-panel button")) { lastPlayerLockReason = "鍵盤焦點位於可操作欄位"; animatePlayer(deltaSeconds, false); return; } // 僅在可見表單或選單取得焦點時暫停玩家輸入
  lastPlayerLockReason = "無"; // 確認目前沒有有效視窗、模式或欄位鎖定
  const horizontal = (p5Api.keyIsDown(p5Api.RIGHT_ARROW) || p5Api.keyIsDown(68) ? 1 : 0) - (p5Api.keyIsDown(p5Api.LEFT_ARROW) || p5Api.keyIsDown(65) ? 1 : 0); // 讀取左右方向鍵或 A、D
  const forward = (p5Api.keyIsDown(p5Api.UP_ARROW) || p5Api.keyIsDown(87) ? 1 : 0) - (p5Api.keyIsDown(p5Api.DOWN_ARROW) || p5Api.keyIsDown(83) ? 1 : 0); // 讀取上下方向鍵或 W、S
  if ((horizontal !== 0 || forward !== 0 || playerPath.length > 0) && !isPlayerPositionSafe() && !recoverPlayerFromOverlap(2.4)) { animatePlayer(deltaSeconds, false); return; } // 只在現址已碰撞重疊時嘗試短距離安全脫離
  let moved = false; // 記錄本影格是否實際移動
  if (horizontal !== 0 || forward !== 0) { // 優先處理方向鍵操作
    playerPath = []; // 手動操作時取消先前的滑鼠導航路徑
    playerPathWaitFrames = 0; // 手動移動時清除舊的 NPC 等待計時
    const rightX = -Math.sin(cameraCurrentAngle); // 計算斜視攝影機的螢幕向右世界方向
    const rightZ = Math.cos(cameraCurrentAngle); // 計算斜視攝影機的螢幕向右深度方向
    const forwardX = -Math.cos(cameraCurrentAngle); // 計算斜視畫面的向上世界方向
    const forwardZ = -Math.sin(cameraCurrentAngle); // 計算斜視畫面的向上深度方向
    let moveX = rightX * horizontal + forwardX * forward; // 將鍵盤輸入換算成世界水平移動方向
    let moveZ = rightZ * horizontal + forwardZ * forward; // 將鍵盤輸入換算成世界深度移動方向
    const length = Math.hypot(moveX, moveZ); // 計算輸入向量長度
    moveX = (moveX / length) * 2.45 * deltaSeconds; // 正規化並計算每影格水平移動距離
    moveZ = (moveZ / length) * 2.45 * deltaSeconds; // 正規化並計算每影格深度移動距離
    moved = movePlayerBy(moveX, moveZ); // 在平台限制與障礙碰撞下移動主角
    if (moved) { // 確認角色確實移動
      playerCharacter.rotation.y = Math.atan2(moveX, moveZ); // 讓角色朝向方向鍵移動方向
      startPlayerCameraFollow(); // 依相機模式追蹤玩家或保留自由探索
    } // 結束手動移動朝向更新
  } else if (playerPath.length > 0) { // 沒有方向鍵時沿滑鼠指定路徑前進
    const waypoint = playerPath[0]; // 取得目前行走路徑的下一個目標點
    const dx = waypoint.x - playerCharacter.position.x; // 計算前往目標點的水平差
    const dz = waypoint.z - playerCharacter.position.z; // 計算前往目標點的深度差
    const distance = Math.hypot(dx, dz); // 計算與目標點的平面距離
    if (distance < 0.07) { // 檢查是否已抵達目前路徑點
      playerPath.shift(); // 移至路徑中的下一個目標點
    } else { // 尚未抵達時繼續沿路徑移動
      const step = Math.min(2.45 * deltaSeconds, distance); // 限制本影格移動量避免越過路徑點
      moved = movePlayerBy((dx / distance) * step, (dz / distance) * step); // 沿著已規劃路徑前進並處理碰撞
      if (lastPlayerMoveBlockedByDynamic) { // NPC 暫時擋住滑鼠路徑時保留導航等待或重新尋路
        playerPathWaitFrames += 1; // 累計動態阻擋等待影格
        if (playerPathWaitFrames >= 24) { // 間隔一段時間才重新評估 NPC 周圍的可行路線
          const goal = playerPath[playerPath.length - 1]; // 保留原滑鼠點擊的最終導航目標
          const reroutedPath = findWalkPath(playerCharacter.position.x, playerCharacter.position.z, goal.x, goal.z); // 依最新玩家位置重新計算靜態安全路徑
          if (reroutedPath.length > 0) playerPath = reroutedPath; // 只有找到替代路徑時才取代原路徑
          playerPathWaitFrames = 0; // 重設下一次等待週期
        } // 結束動態阻擋重尋路
      } else playerPathWaitFrames = 0; // NPC 不再阻擋時清除等待狀態
      if (moved) { // 確認角色沿路徑實際移動
        playerCharacter.rotation.y = Math.atan2(dx, dz); // 讓角色面向目前路徑方向
        startPlayerCameraFollow(); // 依相機模式追蹤玩家或保留自由探索
      } else if (!lastPlayerMoveBlockedByDynamic) { // 靜態路徑失效時才停止導航
        playerPath = []; // 清除不可能通行的靜態路徑避免持續卡住
      } // 結束路徑移動結果判斷
    } // 結束路徑點距離判斷
  } // 結束鍵盤與滑鼠控制分支
  if (pendingNpcInteraction && playerPath.length === 0) { // 檢查玩家是否已抵達待互動 NPC 附近
    const pending = pendingNpcInteraction; // 保存本次預定互動角色
    if (isPlayerNearNpc(pending.object)) { beginNpcInteraction(pending.object); } // 僅抵達原有互動距離後開啟問答或介紹
    else { pendingNpcInteraction = null; setWorldObjectStatus("路徑已結束，但尚未進入互動距離；請再靠近角色。"); } // 明確指出未抵達互動範圍
  } // 結束 NPC 自動接近結果判斷
  updateStampProgress(); // 在角色每次移動後檢查是否走進集章圓圈
  animatePlayer(deltaSeconds, moved); // 更新主角手腳擺動與踏步動畫
} // 結束玩家角色更新程序
function countPlayerSpawnExits(x, z, floorHeight) { // 測量出生候選點周圍仍可操控的方向數
  const radius = getCharacterCollisionBounds(playerCharacter).radius; // 依玩家模型縮放計算安全試走距離
  const distance = Math.max(0.18, radius * 0.55); // 確認玩家至少能離開一小段距離而非只站在碰撞邊界
  const rightX = -Math.sin(cameraCurrentAngle) * distance; // 換算螢幕向右的世界水平測試向量
  const rightZ = Math.cos(cameraCurrentAngle) * distance; // 換算螢幕向右的世界深度測試向量
  const forwardX = -Math.cos(cameraCurrentAngle) * distance; // 換算螢幕向上的世界水平測試向量
  const forwardZ = -Math.sin(cameraCurrentAngle) * distance; // 換算螢幕向上的世界深度測試向量
  const exits = [[rightX, rightZ], [-rightX, -rightZ], [forwardX, forwardZ], [-forwardX, -forwardZ]]; // 依四個主要鍵盤方向測試可行走出口
  return exits.filter(function (direction) { const nextX = x + direction[0]; const nextZ = z + direction[1]; const nextFloor = walkSurfaceHeightAt(nextX, nextZ); return nextFloor !== null && canOccupyPosition(nextX, nextZ, playerCharacter, floorHeight, true, nextFloor); }).length; // 僅計算同時符合平台、高度與動態碰撞的方向
} // 結束出生點出口數檢查
function findSafePlayerNode(startX, startZ, maxDistance) { // 尋找附近不重疊且至少保有可移動出口的網格
  const origin = nearestWalkableNode(startX, startZ, 2.4); // 取得原位置最近的靜態連通節點
  const preferredIsland = origin && origin.islandIndex >= 0 ? origin.islandIndex : getNearestIslandIndex(startX, startZ); // 優先留在原本所在島嶼
  let best = null; // 保存最適合的安全出生節點
  let bestScore = Infinity; // 以距離及可用方向數評估節點
  for (const node of navigationGrid.values()) { // 逐一檢查靜態尋路網格
    if (!node.walkable || (preferredIsland >= 0 && node.islandIndex !== preferredIsland)) continue; // 只考慮原島嶼上可走的固定網格
    const distance = Math.hypot(node.x - startX, node.z - startZ); // 計算候選點距離目前玩家位置
    if (distance > maxDistance || !canOccupyPosition(node.x, node.z, playerCharacter, null, true, node.floorY)) continue; // 排除超出恢復範圍或與障礙重疊的候選點
    const exits = countPlayerSpawnExits(node.x, node.z, node.floorY); // 檢查候選點的四個鍵盤方向可否開始移動
    const score = distance + (4 - exits) * 0.42; // 優先選擇較近且不會被 NPC 圍住的位置
    if (score >= bestScore) continue; // 略過較差的出生候選點
    best = node; // 保存目前最佳安全節點
    bestScore = score; // 更新節點距離及方向評分
  } // 結束安全網格搜尋
  return best; // 回傳安全位置或空值供呼叫端明確處理
} // 結束安全網格搜尋
function isPlayerPositionSafe() { // 檢查目前玩家是否仍位於支撐完整且沒有碰撞的地面
  const floorHeight = walkSurfaceHeightAt(playerCharacter.position.x, playerCharacter.position.z); // 取得玩家腳下地面高度
  return floorHeight !== null && canOccupyPosition(playerCharacter.position.x, playerCharacter.position.z, playerCharacter, null, true, floorHeight); // 使用與鍵盤、滑鼠相同的靜態及動態碰撞規則
} // 結束玩家位置安全檢查
function recoverPlayerFromOverlap(maxDistance) { // 僅在玩家出生或現址已重疊時移至最近安全網格
  const node = findSafePlayerNode(playerCharacter.position.x, playerCharacter.position.z, maxDistance); // 從原島附近尋找不重疊且仍能移動的位置
  if (!node) { lastPlayerBlockReason = "目前位置重疊，附近找不到安全地面"; lastPlayerBlocker = "出生點恢復"; return false; } // 明確保留恢復失敗原因而不穿越障礙
  const changed = Math.hypot(node.x - playerCharacter.position.x, node.z - playerCharacter.position.z) > 0.001; // 判斷是否需要離開目前重疊位置
  playerCharacter.position.set(node.x, node.floorY, node.z); // 將玩家放在已通過全部碰撞檢查的地面節點
  playerGroundHeight = node.floorY; // 同步玩家動畫使用的實際地面高度
  if (changed) { lastPlayerBlocker = "出生點安全恢復"; lastPlayerBlockReason = "已移至最近的無碰撞位置"; } // 只在實際脫離重疊時留下可見診斷
  return true; // 回報玩家現址已安全
} // 結束玩家重疊恢復程序
function initializePlayerSpawn() { // 尋找安全且不被 NPC 圍住的玩家出生位置
  const nearest = findSafePlayerNode(playerCharacter.position.x, playerCharacter.position.z, Infinity); // 依原島、碰撞與可用移動方向尋找最佳網格
  if (!nearest) throw new Error("找不到不與靜態障礙或 NPC 重疊的安全玩家出生位置。"); // 明確顯示無法建立安全出生點的場景錯誤
  playerCharacter.position.set(nearest.x, nearest.floorY, nearest.z); // 將玩家放在有地面支撐且可離開的安全位置
  playerGroundHeight = nearest.floorY; // 同步初始化玩家腳下地面高度
  playerSpawnInitialized = true; // 避免每影格重複搜尋出生點
} // 結束動態角色安全出生程序
function movePlayerBy(dx, dz) { // 在平台邊界及障礙物限制下移動並沿邊滑行
  const startX = playerCharacter.position.x; // 記錄移動前的水平座標
  const startZ = playerCharacter.position.z; // 記錄移動前的深度座標
  const bounds = getCharacterCollisionBounds(playerCharacter); // 依目前角色縮放取得實際碰撞尺寸
  const maxStep = Math.min(MAX_CHARACTER_STEP_DISTANCE, Math.max(0.01, bounds.radius / 4)); // 將步距限制在玩家半徑四分之一以內
  const distance = Math.hypot(dx, dz); // 計算本影格預期移動距離
  const steps = Math.max(1, Math.ceil(distance / maxStep)); // 將位移細分以避免高速穿過薄障礙
  let previousFloorHeight = walkSurfaceHeightAt(startX, startZ); // 取得起點地面高度作為橋面連續性基準
  lastPlayerMoveBlockedByDynamic = false; // 重設本次移動的 NPC 阻擋狀態
  lastPlayerBlockReason = ""; // 清除上一個移動指令的舊阻擋原因
  lastPlayerBlocker = ""; // 清除上一個移動指令的舊阻擋對象
  if (previousFloorHeight === null) { lastPlayerBlockReason = "起點沒有可行走地面"; lastPlayerBlocker = "平台邊界或空隙"; return false; } // 不從沒有地面支撐的位置開始移動
  for (let step = 0; step < steps; step += 1) { // 逐步檢查玩家本影格完整位移
    const stepX = dx / steps; // 計算單一步驟的水平位移
    const stepZ = dz / steps; // 計算單一步驟的深度位移
    const primaryAxes = Math.abs(stepX) >= Math.abs(stepZ) ? [[stepX, stepZ], [stepX, 0], [0, stepZ]] : [[stepX, stepZ], [0, stepZ], [stepX, 0]]; // 先嘗試斜向移動，再依較長方向沿障礙滑行
    let accepted = false; // 記錄本小步是否找到安全移動方向
    for (let axis = 0; axis < primaryAxes.length; axis += 1) { // 依序嘗試斜向及兩個沿邊滑行方向
      const moveX = primaryAxes[axis][0]; // 取得候選方向的水平位移
      const moveZ = primaryAxes[axis][1]; // 取得候選方向的深度位移
      if (Math.abs(moveX) < 0.000001 && Math.abs(moveZ) < 0.000001) continue; // 略過零距離候選方向
      const nextX = playerCharacter.position.x + moveX; // 計算候選位置的水平座標
      const nextZ = playerCharacter.position.z + moveZ; // 計算候選位置的深度座標
      const nextFloorHeight = walkSurfaceHeightAt(nextX, nextZ); // 取得候選位置的地面高度
      const collisionResult = {}; // 保存動態角色阻擋資訊供路徑等待機制使用
      if (nextFloorHeight === null) { lastPlayerBlockReason = "沒有可行走地面或平台支撐"; lastPlayerBlocker = "平台邊界或空隙"; continue; } // 記錄落在平台外或橋面空隙的候選方向
      if (!canOccupyPosition(nextX, nextZ, playerCharacter, previousFloorHeight, true, nextFloorHeight, collisionResult)) { // 檢查地面連續性、靜態障礙及即時角色碰撞
        if (collisionResult.blockedByDynamic) lastPlayerMoveBlockedByDynamic = true; // 記錄 NPC 或玩家造成的動態阻擋
        lastPlayerBlockReason = collisionResult.reason || "碰撞檢查未通過"; // 保存該候選方向實際失敗原因
        lastPlayerBlocker = collisionResult.blockingObject || "未知阻擋對象"; // 顯示造成阻擋的 NPC 或靜態物件
        continue; // 改試下一個方向以保留沿障礙物滑行
      } // 結束候選小步碰撞檢查
      playerCharacter.position.set(nextX, nextFloorHeight, nextZ); // 僅提交已通過碰撞檢查的逐步位置
      playerGroundHeight = nextFloorHeight; // 同步更新玩家腳下高度狀態
      previousFloorHeight = nextFloorHeight; // 讓下一小步接續目前橋面高度
      accepted = true; // 記錄本步已安全前進或沿邊滑行
      break; // 避免同一小步重複套用多個候選方向
    } // 結束斜向與滑行候選方向
    if (!accepted) break; // 前方完全受阻時停在最後一個安全小步
  } // 結束玩家細分位移檢查
  return Math.hypot(playerCharacter.position.x - startX, playerCharacter.position.z - startZ) > 0.000001; // 只有實際改變位置才回報移動成功
} // 結束受限移動與沿邊滑行程序
function animatePlayer(deltaSeconds, moving) { // 依主角移動狀態擺動手腳與身體
  playerWalkPhase += deltaSeconds * (moving ? 9 : 2); // 移動時加快步伐並在靜止時保留輕微呼吸動作
  const stride = Math.sin(playerWalkPhase) * (moving ? 0.46 : 0.035); // 以正弦函式產生往返腿部擺幅
  playerCharacter.position.y = playerGroundHeight + Math.abs(stride) * 0.025; // 讓主角貼合平台高度並隨步伐稍微起伏
  playerCharacter.userData.legs[0].rotation.x = stride; // 前後擺動主角左腿
  playerCharacter.userData.legs[1].rotation.x = -stride; // 以前後相反方向擺動主角右腿
  playerCharacter.userData.arms[0].rotation.x = -stride * 0.82; // 讓主角左手與右腿交錯擺動
  playerCharacter.userData.arms[1].rotation.x = stride * 0.82; // 讓主角右手與左腿交錯擺動
} // 結束主角步行動畫程序
function drawInterface() { // 繪製繁體中文標題、操作提示與按鈕
  updateMovementDebugPanel(); // 依 C 鍵狀態更新操作模式、輸入鎖與最近碰撞診斷
  drawStampLabels(); // 將集章地點標籤投影繪製在場景物件上方
  if (collisionDebugEnabled) drawCollisionBounds(); // 依切換狀態投影顯示靜態障礙與角色碰撞體
  if (interactionMode === "play") drawNearbyNpcPrompt(); // 僅在遊玩模式提示可使用 E 鍵互動的 NPC
  drawSelectedCharacterLabel(); // 在選取角色上方顯示目前觀察目標
} // 結束介面繪製程序
function projectCollisionPoint(x, y, z) { // 將碰撞體世界座標投影至目前 p5 畫布
  const point = new THREE.Vector3(x, y, z).project(camera); // 使用目前透視相機轉換碰撞頂點
  if (point.z < -1 || point.z > 1) return null; // 略過相機視錐外的碰撞線段
  return { x: ((point.x + 1) / 2) * p5Api.width, y: ((1 - point.y) / 2) * p5Api.height }; // 回傳畫布座標供 p5 線框繪製
} // 結束碰撞頂點投影
function drawProjectedCollisionLoop(points, color) { // 在介面畫布投影繪製封閉碰撞輪廓
  const p = p5Api; // 取得目前 p5 畫布繪圖介面
  const projected = points.map(function (point) { return projectCollisionPoint(point.x, point.y, point.z); }); // 將世界輪廓逐點轉換成畫布座標
  if (projected.some(function (point) { return !point; })) return; // 避免跨越相機視錐邊界造成錯誤輪廓
  p.noFill(); // 僅顯示碰撞範圍線框
  p.stroke(color[0], color[1], color[2], 220); // 設定除錯碰撞輪廓的半透明顏色
  p.strokeWeight(2); // 加粗輪廓方便與模型比較
  p.beginShape(); // 開始繪製封閉線框
  projected.forEach(function (point) { p.vertex(point.x, point.y); }); // 依世界輪廓順序加入投影頂點
  p.endShape(p.CLOSE); // 封閉碰撞輪廓
} // 結束碰撞輪廓繪製
function drawCollisionBounds() { // 顯示靜態障礙及移動角色的三維碰撞範圍
  for (let i = 0; i < solidObstacles.length; i += 1) { // 逐一投影靜態建築、樹木、家具與橋欄
    const obstacle = solidObstacles[i]; // 讀取目前靜態障礙資料
    if (obstacle.segmentStart && obstacle.segmentEnd) { // 分別顯示沿坡橋欄的底部與頂部範圍
      const startBottom = projectCollisionPoint(obstacle.segmentStart.x, obstacle.baseYStart, obstacle.segmentStart.z); // 投影橋欄線段起點底部
      const endBottom = projectCollisionPoint(obstacle.segmentEnd.x, obstacle.baseYEnd, obstacle.segmentEnd.z); // 投影橋欄線段終點底部
      const startTop = projectCollisionPoint(obstacle.segmentStart.x, obstacle.baseYStart + obstacle.segmentHeight, obstacle.segmentStart.z); // 投影橋欄線段起點頂部
      const endTop = projectCollisionPoint(obstacle.segmentEnd.x, obstacle.baseYEnd + obstacle.segmentHeight, obstacle.segmentEnd.z); // 投影橋欄線段終點頂部
      if (startBottom && endBottom && startTop && endTop) { p5Api.stroke(255, 142, 71, 220); p5Api.strokeWeight(2); p5Api.line(startBottom.x, startBottom.y, endBottom.x, endBottom.y); p5Api.line(startTop.x, startTop.y, endTop.x, endTop.y); } // 繪製斜坡欄杆的上下碰撞界線
      continue; // 橋欄已用實際線段顯示，不再繪製包圍圓
    } // 結束橋欄除錯顯示
    for (let level = 0; level < 2; level += 1) { // 顯示障礙物的底部及頂部水平截面
      const y = level === 0 ? obstacle.baseY : obstacle.topY; // 選擇障礙物垂直範圍的底部或頂部
      let points; // 保存目前高度的水平碰撞輪廓
      if (obstacle.halfWidth !== undefined) points = [{ x: obstacle.x - obstacle.halfWidth, z: obstacle.z - obstacle.halfDepth }, { x: obstacle.x + obstacle.halfWidth, z: obstacle.z - obstacle.halfDepth }, { x: obstacle.x + obstacle.halfWidth, z: obstacle.z + obstacle.halfDepth }, { x: obstacle.x - obstacle.halfWidth, z: obstacle.z + obstacle.halfDepth }].map(function (point) { return { x: point.x, y: y, z: point.z }; }); // 以矩形顯示房屋、攤位及長椅邊界
      else points = Array.from({ length: 20 }, function (_, index) { const angle = index * Math.PI * 2 / 20; return { x: obstacle.x + Math.cos(angle) * obstacle.radius, y: y, z: obstacle.z + Math.sin(angle) * obstacle.radius }; }); // 以圓形顯示樹木、花叢與圓柱物件邊界
      drawProjectedCollisionLoop(points, [255, 142, 71]); // 使用橘色標示靜態物件碰撞輪廓
    } // 結束靜態障礙上下截面
  } // 結束靜態障礙顯示
  const descriptors = worldRegistry.characters.filter(function (descriptor) { return ["players", "residents", "teachers", "owners"].indexOf(descriptor.category) !== -1; }); // 僅顯示玩家與參與動態碰撞的角色
  for (let i = 0; i < descriptors.length; i += 1) { // 逐一顯示目前動態角色包圍體
    const character = descriptors[i].object; // 取得角色場景物件
    const bounds = getWorldCharacterCollision(character); // 取得角色即時世界位置與垂直碰撞範圍
    const color = descriptors[i].category === "players" ? [69, 213, 227] : [132, 235, 155]; // 以青色區分玩家並以綠色標示 NPC
    for (let level = 0; level < 2; level += 1) { // 顯示角色腳底與頭頂的水平碰撞圓
      const y = level === 0 ? bounds.bottomY : bounds.topY; // 選擇角色碰撞體的底部或頂部
      const points = Array.from({ length: 20 }, function (_, index) { const angle = index * Math.PI * 2 / 20; return { x: bounds.x + Math.cos(angle) * bounds.displayRadius, y: y, z: bounds.z + Math.sin(angle) * bounds.displayRadius }; }); // 依角色模型縮放後半徑建立圓柱截面
      drawProjectedCollisionLoop(points, color); // 投影繪製動態角色碰撞截面
    } // 結束角色垂直截面顯示
  } // 結束角色碰撞體顯示
  p5Api.noStroke(); // 移除除錯說明文字外框
  p5Api.fill(30, 34, 45, 225); // 設定除錯模式說明文字底色
  p5Api.rect(18, 106, 226, 30, 8); // 繪製碰撞除錯切換提示底框
  p5Api.fill(255); // 設定除錯模式提示文字顏色
  p5Api.textAlign(p5Api.LEFT, p5Api.CENTER); // 將碰撞除錯說明靠左置中
  p5Api.textSize(12); // 設定除錯提示字體大小
  p5Api.text("碰撞範圍顯示中・按 C 關閉", 29, 121); // 提示目前可用 C 鍵關閉除錯顯示
} // 結束碰撞範圍除錯顯示
function getStampLabelBounds(stamp) { // 將地點標籤錨點投影至 p5 畫布座標
  const projected = new THREE.Vector3(stamp.x, stamp.y + 1.65, stamp.z).project(camera); // 將標籤錨點投影到透視攝影機畫面
  let x = ((projected.x + 1) / 2) * p5Api.width; // 換算標籤畫面水平位置
  let y = ((1 - projected.y) / 2) * p5Api.height + 34; // 將任務標籤略移至島名標籤下方以保持視覺區分
  const width = 122; // 設定白色膠囊標籤寬度
  const height = 30; // 設定白色膠囊標籤高度
  const topHudBottom = p5Api.width < 760 ? 122 : 84; // 依行動版或桌面頂部操作列保留安全距離
  if (y - height / 2 < topHudBottom) y = topHudBottom + height / 2; // 將標籤移離頂部 HUD 與模式切換
  const bottomHudTop = p5Api.height - (p5Api.width < 760 ? 74 : 78); // 保留底部護照與快捷工具列空間
  if (y + height / 2 > bottomHudTop) y = bottomHudTop - height / 2; // 將標籤移離底部操作區
  const visible = p5Api.width > 760 && projected.z >= -1 && projected.z <= 1 && x >= 0 && x <= p5Api.width && y >= 0 && y <= p5Api.height; // 手機以底部護照取代重疊的畫布標籤並保留桌面標籤
  return { x: x, y: y, width: width, height: height, visible: visible }; // 回傳可繪製與點擊的標籤邊界
} // 結束集章標籤投影程序
function drawStampLabels() { // 以 p5.js 在五個集章圈上方繪製白色膠囊標籤
  const p = p5Api; // 取得目前的 p5.js 實例介面
  for (let i = 0; i < stampPoints.length; i += 1) { // 逐一繪製集章地點標籤
    const stamp = stampPoints[i]; // 取得目前標籤資料
    const bounds = getStampLabelBounds(stamp); // 換算標籤在畫布上的位置
    if (!bounds.visible) { // 檢查標籤是否超出攝影機畫面
      continue; // 畫面外標籤不進行繪製
    } // 結束標籤可見性判斷
    const centerX = bounds.x; // 取得標籤水平中心
    const centerY = bounds.y; // 取得標籤垂直中心
    const accent = stamp.completed ? p.color(67, 174, 106) : p.color(238, 145, 48); // 依集章狀態設定編號徽章顏色
    p.noStroke(); // 移除標籤與徽章的外框
    p.fill(255, 247); // 設定膠囊標籤的白色底
    p.rect(centerX - bounds.width / 2, centerY - bounds.height / 2, bounds.width, bounds.height, bounds.height / 2); // 繪製白色圓角膠囊
    p.fill(accent); // 設定集章編號圓形徽章顏色
    p.ellipse(centerX - 44, centerY, 20, 20); // 繪製編號徽章
    p.fill(255); // 設定徽章編號文字顏色
    p.textAlign(p.CENTER, p.CENTER); // 將編號文字置中
    p.textStyle(p.BOLD); // 使用粗體顯示集章編號
    p.textSize(8); // 設定編號文字大小
    p.text(stamp.number, centerX - 44, centerY + 0.5); // 繪製兩位數集章編號
    p.fill(61, 55, 74); // 設定地點名稱文字顏色
    p.textAlign(p.LEFT, p.CENTER); // 將地點名稱靠左置中
    p.textStyle(p.BOLD); // 使用粗體顯示景點名稱
    p.textSize(11); // 設定景點名稱字體大小
    p.text(stamp.name, centerX - 29, centerY + 0.5); // 繪製集章地點名稱
  } // 結束集章標籤繪製迴圈
} // 結束白色膠囊標籤繪製程序
function drawIslandLabels() { // 以螢幕對齊膠囊標籤標示各島建築區域
  const p = p5Api; // 取得目前的 p5.js 實例介面
  const names = ["瀑布森林", "雪花城鎮", "聖誕市集", "星夜城鎮"]; // 定義四座浮島的標籤名稱
  for (let i = 0; i < islandCenters.length; i += 1) { // 逐一投影四座浮島的標籤
    if (i !== 2) continue; // 衛星島已有集章標籤，僅為中央互動主島保留個人化標籤
    const worldY = islandElevations[i] + 3.7; // 將個人化標籤放在中央市集建築上方
    const projected = new THREE.Vector3(islandCenters[i][0], worldY, islandCenters[i][1]).project(camera); // 將世界位置轉換為畫面座標
    if (projected.z < -1 || projected.z > 1) continue; // 略過攝影機視野外的浮島標籤
    const x = ((projected.x + 1) / 2) * p.width; // 換算標籤水平座標
    let y = ((1 - projected.y) / 2) * p.height; // 換算標籤垂直座標
    if (x < -100 || x > p.width + 100) continue; // 略過畫面左右邊界外的標籤
    y = p.constrain(y, 42, p.height - 155); // 將高低島嶼標籤限制在可見且不遮住底部操作的位置
    const label = i === 2 && window.islandPlayerLogin ? window.islandPlayerLogin + " 的雲端主島" : names[i]; // 登入後將主島標籤個人化
    p.textSize(11); // 設定標籤文字大小以正確測量寬度
    const width = Math.max(108, p.textWidth(label) + 32); // 依島名長度計算白色膠囊寬度
    p.noStroke(); // 移除標籤外框
    p.fill(249, 246, 255, 232); // 設定半透明白紫色標籤底
    p.rect(x - width / 2, y - 15, width, 30, 15); // 繪製面向鏡頭的浮島名稱膠囊
    p.fill(85, 67, 117); // 設定標籤文字顏色
    p.textAlign(p.CENTER, p.CENTER); // 將名稱置中
    p.textStyle(p.BOLD); // 使用粗體突出島嶼名稱
    p.text(label, x, y); // 顯示浮島或登入玩家專屬主島名稱
  } // 結束浮島名稱標籤迴圈
} // 結束浮島懸浮標籤繪製程序
function drawSelectedCharacterLabel() { // 將目前選取的觀察角色名稱投影繪製在角色上方
  if (!selectedCameraCharacter) return; // 尚未選取角色時不繪製觀察標籤
  const worldPosition = selectedCameraCharacter.object.getWorldPosition(new THREE.Vector3()); // 取得角色目前世界座標
  worldPosition.y += selectedCameraCharacter.focusOffset + 0.3; // 將名稱標籤放在角色頭頂上方
  const projected = worldPosition.project(camera); // 將三維角色位置投影到畫面座標
  if (projected.z < -1 || projected.z > 1) return; // 角色離開攝影機深度範圍時略過標籤
  const x = ((projected.x + 1) / 2) * p5Api.width; // 換算角色標籤水平座標
  const y = ((1 - projected.y) / 2) * p5Api.height; // 換算角色標籤垂直座標
  if (x < 0 || x > p5Api.width || y < 0 || y > p5Api.height) return; // 略過畫面範圍外的選取目標
  p5Api.textSize(11); // 設定角色名稱測量與顯示字體大小
  const width = Math.max(100, p5Api.textWidth(selectedCameraCharacter.name) + 28); // 依角色名稱長度計算標籤寬度
  p5Api.noStroke(); // 移除角色觀察標籤外框
  p5Api.fill(249, 246, 255, 236); // 設定柔和的白紫色標籤背景
  p5Api.rect(x - width / 2, y - 15, width, 30, 15); // 繪製角色名稱膠囊標籤
  p5Api.fill(85, 67, 117); // 設定角色名稱文字顏色
  p5Api.textAlign(p5Api.CENTER, p5Api.CENTER); // 將角色名稱置中
  p5Api.textStyle(p5Api.BOLD); // 使用粗體提升角色名稱辨識度
  p5Api.text(selectedCameraCharacter.name, x, y); // 顯示目前選取角色名稱
} // 結束角色觀察標籤繪製
function getNearbyInteractiveNpc() { // 取得玩家附近最近且同高度的互動 NPC
  if (!playerCharacter) return null; // 尚未建立玩家角色時不尋找 NPC
  let nearest = null; // 儲存最近的互動角色
  let nearestDistance = 1.45; // 設定可互動的最大水平距離
  for (let i = 0; i < interactiveNpcs.length; i += 1) { // 檢查老師、島主與森林動物
    const npc = interactiveNpcs[i]; // 讀取目前 NPC
    const interaction = npc.userData.interaction; // 讀取 NPC 互動資料
    const npcY = npc.position.y + islandElevations[interaction.islandIndex]; // 換算 NPC 的世界高度
    if (Math.abs(playerCharacter.position.y - npcY) > 0.9) continue; // 不允許跨越不同高度的島嶼互動
    const distance = Math.hypot(playerCharacter.position.x - npc.position.x, playerCharacter.position.z - npc.position.z); // 計算玩家與 NPC 的水平距離
    if (distance < nearestDistance) { // 保留目前最近的互動角色
      nearest = npc; // 設定最近 NPC
      nearestDistance = distance; // 更新最近互動距離
    } // 結束最近角色比較
  } // 結束互動 NPC 搜尋
  return nearest; // 回傳最近 NPC 或空值
} // 結束附近 NPC 搜尋程序
function drawNearbyNpcPrompt() { // 在玩家接近 NPC 時提示互動方式
  const npc = getNearbyInteractiveNpc(); // 取得目前可互動的最近角色
  if (!window.islandPlayerLogin || !npc || window.islandInteractionOpen) return; // 未登入、無 NPC 或互動視窗開啟時不顯示提示
  const interaction = npc.userData.interaction; // 取得角色互動內容
  const npcWorldY = npc.position.y + islandElevations[interaction.islandIndex] + 2.05; // 將提示放在 NPC 頭頂上方並避開地點標籤
  const projected = new THREE.Vector3(npc.position.x, npcWorldY, npc.position.z).project(camera); // 將 NPC 名牌投影至畫面
  if (projected.z < -1 || projected.z > 1) return; // 略過畫面範圍外的 NPC
  const x = ((projected.x + 1) / 2) * p5Api.width; // 換算提示水平座標
  const y = ((1 - projected.y) / 2) * p5Api.height; // 換算提示垂直座標
  const label = "E　" + interaction.name; // 組合互動鍵與 NPC 名稱
  const width = p5Api.textWidth(label) + 30; // 計算提示膠囊所需寬度
  p5Api.noStroke(); // 移除提示外框
  p5Api.fill(31, 31, 48, 225); // 設定深色提示底
  p5Api.rect(x - width / 2, y - 14, width, 28, 14); // 繪製 NPC 名牌提示膠囊
  p5Api.fill(255, 245, 220); // 設定提示文字顏色
  p5Api.textAlign(p5Api.CENTER, p5Api.CENTER); // 將 NPC 名稱置中
  p5Api.textStyle(p5Api.BOLD); // 使用粗體顯示互動提示
  p5Api.textSize(10); // 設定提示字體大小
  p5Api.text(label, x, y); // 顯示 E 鍵互動提示
} // 結束 NPC 互動提示繪製程序
function drawStampDescription() { // 在畫面下方顯示選取地點介紹或集章提示
  const p = p5Api; // 取得目前的 p5.js 實例介面
  const panelWidth = Math.min(430, p.width - 44); // 依視窗寬度設定說明面板寬度
  const panelHeight = 48; // 設定說明面板高度
  const x = (p.width - panelWidth) / 2; // 將說明面板置於畫面水平中央
  const y = p.height - 132; // 將說明面板放在底部操作按鈕上方
  const selected = activeStampIndex >= 0 ? stampPoints[activeStampIndex] : null; // 取得目前選取的集章地點
  const completedCount = stampPoints.filter(function (stamp) { return stamp.completed; }).length; // 計算目前已完成的集章數量
  const pendingMessage = selected && selected.quizIslandIndex !== undefined ? "完成此地點數學題目即可取得印章。" : "踏進橘色圓圈即可收集這枚印章。"; // 依集章地點類型顯示數學題或地面集章方式
  const message = selected ? selected.name + "｜" + (selected.completed ? selected.description : pendingMessage) : "接近教師或前往雲橋步道完成數學題目，也可以探索島主和森林動物。"; // 組合地點介紹或互動提示
  const completeMessage = completedCount === stampPoints.length ? "全部集滿！祝你有個溫暖的聖誕節。" : message; // 全數集章後改為顯示完成訊息
  p.noStroke(); // 移除說明面板外框
  p.fill(17, 22, 40, 218); // 設定半透明深色說明底板
  p.rect(x, y, panelWidth, panelHeight, 14); // 繪製底部地點說明膠囊面板
  p.fill(239, 226, 255); // 設定地點說明文字顏色
  p.textAlign(p.CENTER, p.CENTER); // 將地點說明置中
  p.textStyle(p.NORMAL); // 使用一般字重顯示介紹
  p.textSize(p.width < 600 ? 10 : 12); // 依視窗寬度調整說明字體大小
  p.text(completeMessage, x + 12, y + 5, panelWidth - 24, panelHeight - 10); // 顯示所選景點說明或全部完成訊息
} // 結束集章地點說明繪製程序
function drawButton(x, y, buttonWidth, label, active) { // 繪製圓角操作按鈕
  const p = p5Api; // 取得目前的 p5.js 實例介面
  p.noStroke(); // 移除按鈕外框
  p.fill(active ? p.color(124, 101, 156, 235) : p.color(38, 43, 65, 225)); // 依按鈕狀態設定底色
  p.rect(x, y, buttonWidth, 42, 13); // 繪製圓角按鈕底板
  p.fill(active ? p.color(255, 243, 224) : p.color(211, 205, 227)); // 設定按鈕文字顏色
  p.textAlign(p.CENTER, p.CENTER); // 將文字置中對齊
  p.textStyle(p.NORMAL); // 使用一般字重顯示按鈕文字
  p.textSize(12); // 設定按鈕字體大小
  p.text(label, x + buttonWidth / 2, y + 21); // 繪製按鈕標籤
} // 結束按鈕繪製程序
function isInterfaceHit(x, y) { // 判斷點擊位置是否落在介面面板或按鈕上
  return false; // HTML 介面使用原生事件，不重複命中已移除的 p5 控制區
} // 結束介面區域命中檢查
function getCanvasPointerPosition(event) { // 將瀏覽器指標位置換算為 p5 畫布座標
  const bounds = event.currentTarget.getBoundingClientRect(); // 取得目前互動畫布在視窗中的邊界
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }; // 回傳相對畫布左上角的座標
} // 結束指標畫布座標轉換
function getCanvasControlAtPoint(point) { // 判斷畫布指標是否按到保留的飄雪或燈光按鈕
  return null; // 不是可操作的畫布按鈕
} // 結束畫布按鈕命中判斷
function handleCanvasControl(control) { // 執行飄雪與裝飾燈等既有畫布控制
  if (control === "snow") { snowEnabled = !snowEnabled; return; } // 切換飄雪並保留原有按鈕行為
  if (control === "lights") setDecorativeLights(!lightsEnabled); // 切換裝飾燈並保留舊控制入口
  if (control === "lights-on") setDecorativeLights(true); // 從設定選單明確開啟裝飾燈
  if (control === "lights-off") setDecorativeLights(false); // 從設定選單明確關閉裝飾燈
} // 結束畫布控制操作
function setDecorativeLights(enabled) { // 同步更新場景裝飾燈顯示狀態
  lightsEnabled = Boolean(enabled); // 保存目前燈光開關狀態
  for (let i = 0; i < decorations.length; i += 1) decorations[i].visible = lightsEnabled; // 更新所有已登記裝飾燈與光源
} // 結束裝飾燈更新
function panCameraBy(deltaX, deltaY) { // 依畫面拖曳距離在相機平面內平移觀察中心
  const worldPerPixel = 22 * cameraCurrentDistance / CAMERA_BASE_DISTANCE / Math.max(p5Api.height, 1); // 依透視相機距離換算每像素世界距離
  const rightX = -Math.sin(cameraCurrentAngle); // 計算畫面向右的世界水平向量
  const rightZ = Math.cos(cameraCurrentAngle); // 計算畫面向右的世界深度向量
  const upX = -Math.cos(cameraCurrentAngle) * Math.cos(cameraCurrentPolarAngle); // 計算畫面向上的世界水平向量
  const upY = Math.sin(cameraCurrentPolarAngle); // 計算畫面向上的世界垂直分量
  const upZ = -Math.sin(cameraCurrentAngle) * Math.cos(cameraCurrentPolarAngle); // 計算畫面向上的世界深度向量
  cameraTargetGoal.x += -deltaX * worldPerPixel * rightX + deltaY * worldPerPixel * upX; // 依拖曳方向平移水平焦點
  cameraTargetGoal.y += deltaY * worldPerPixel * upY; // 依垂直拖曳調整焦點高度
  cameraTargetGoal.z += -deltaX * worldPerPixel * rightZ + deltaY * worldPerPixel * upZ; // 依拖曳方向平移深度焦點
  clampCameraTarget(cameraTargetGoal); // 防止觀察中心移出群島附近範圍
} // 結束相機平移
function bindCameraPointerControls(canvas) { // 以一次性 Pointer Events 支援滑鼠與多點觸控
  canvas.addEventListener("pointerdown", handleCameraPointerDown); // 註冊統一滑鼠與觸控按下事件
  canvas.addEventListener("pointermove", handleCameraPointerMove); // 註冊統一滑鼠與觸控移動事件
  canvas.addEventListener("pointerup", handleCameraPointerUp); // 註冊統一滑鼠與觸控放開事件
  canvas.addEventListener("pointercancel", handleCameraPointerUp); // 註冊系統取消觸控時的安全清理
  canvas.addEventListener("pointerleave", clearWorldHover); // 游標離開場景時清除懸停提示
  canvas.addEventListener("wheel", wheelInstance, { passive: false }); // 註冊可阻止頁面捲動的平滑縮放
  canvas.addEventListener("contextmenu", function (event) { event.preventDefault(); }); // 阻止右鍵旋轉時跳出瀏覽器選單
} // 結束相機指標事件註冊
function handleCameraPointerDown(event) { // 記錄相機手勢起點並準備單指或雙指操作
  if (!window.islandPlayerLogin || window.islandInteractionOpen || window.islandUiModalOpen || window.islandEditorOpen) return; // 登島或任何互動視窗狀態不操作相機
  const focusedElement = document.activeElement; // 取得目前鍵盤焦點
  if (isVisibleFocusTarget(focusedElement) && focusedElement.closest && focusedElement.closest(".camera-panel, .world-info-panel")) focusedElement.blur(); // 點回場景時解除可見相機控制項焦點
  if (!isVisibleFocusTarget(document.activeElement)) focusGameCanvas(); // 避免點回場景後仍將鍵盤交給隱藏面板的殘留焦點
  const point = getCanvasPointerPosition(event); // 取得指標在 p5 畫布中的位置
  activePointers.set(event.pointerId, point); // 登記目前按下的滑鼠或觸控指標
  if (event.isTrusted && event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId); // 真實指標手勢期間持續接收拖曳事件
  if (activePointers.size === 1) { // 初始化第一個滑鼠或觸控指標手勢
    pointerDragged = false; // 清除前一次操作留下的拖曳狀態
    pointerGesture = { pointerId: event.pointerId, button: event.button, startX: point.x, startY: point.y, lastX: point.x, lastY: point.y, dragged: false, control: getCanvasControlAtPoint(point), mode: "single" }; // 保存點擊、拖曳與畫布按鈕資料
  } else if (activePointers.size === 2 && pointerGesture && !pointerGesture.control) { // 兩指觸控時切換至縮放與平移手勢
    const points = Array.from(activePointers.values()); // 取得兩個觸控點位置
    const centerX = (points[0].x + points[1].x) / 2; // 計算雙指中心水平位置
    const centerY = (points[0].y + points[1].y) / 2; // 計算雙指中心垂直位置
    pointerGesture.mode = "pinch"; // 將目前手勢切換為雙指模式
    pointerGesture.dragged = true; // 確保雙指放開不會觸發角色移動
    pointerGesture.pinchDistance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y); // 記錄雙指初始間距
    pointerGesture.pinchCameraDistance = cameraDistance; // 記錄縮放手勢開始時的相機距離
    pointerGesture.lastCenterX = centerX; // 記錄雙指中心水平位置供平移使用
    pointerGesture.lastCenterY = centerY; // 記錄雙指中心垂直位置供平移使用
    pointerDragged = true; // 將雙指操作標記為相機手勢
    setFreeCameraMode(); // 雙指操作時解除任何角色自動追蹤
  } // 結束多點指標手勢初始化
  if (event.pointerType === "touch" || event.button !== 0) event.preventDefault(); // 避免瀏覽器處理觸控或右中鍵預設操作
} // 結束相機指標按下處理
function handleCameraPointerMove(event) { // 依滑鼠按鍵或觸控點移動平移、旋轉及縮放
  if (!pointerGesture || !activePointers.has(event.pointerId)) { // 無按鍵移動時更新俯視角與場景物件懸停狀態
    if (event.pointerType === "mouse") { // 只有滑鼠位置可控制俯視角
      const point = getCanvasPointerPosition(event); // 取得滑鼠在畫布中的位置
      const verticalRatio = p5Api.constrain(point.y / p5Api.height, 0, 1); // 正規化滑鼠上下位置
      cameraPolarAngle = p5Api.constrain(CAMERA_MIN_POLAR_ANGLE + verticalRatio * (CAMERA_MAX_POLAR_ANGLE - CAMERA_MIN_POLAR_ANGLE), CAMERA_MIN_POLAR_ANGLE, CAMERA_MAX_POLAR_ANGLE); // 將滑鼠上下位置限制在約 15 到 50 度俯視角
      updateWorldHover(event); // 同時更新場景物件懸停提示
    } // 結束滑鼠俯視角控制
    return; // 無拖曳手勢時結束處理
  } // 結束無手勢分支
  const point = getCanvasPointerPosition(event); // 取得目前指標畫布座標
  activePointers.set(event.pointerId, point); // 更新目前按下指標的位置
  if (pointerGesture.control) return; // 畫布按鈕手勢不會移動或旋轉相機
  if (pointerGesture.mode === "pinch" && activePointers.size >= 2) { // 更新雙指縮放及中心平移
    const points = Array.from(activePointers.values()); // 讀取目前兩個觸控點位置
    const centerX = (points[0].x + points[1].x) / 2; // 更新雙指中心水平位置
    const centerY = (points[0].y + points[1].y) / 2; // 更新雙指中心垂直位置
    const pinchDistance = Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y)); // 計算目前雙指間距
    cameraDistance = p5Api.constrain(pointerGesture.pinchCameraDistance * pointerGesture.pinchDistance / pinchDistance, CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); // 依手指間距縮放並限制零點五至八倍
    panCameraBy(centerX - pointerGesture.lastCenterX, centerY - pointerGesture.lastCenterY); // 依雙指中心位移平移觀察焦點
    pointerGesture.lastCenterX = centerX; // 更新雙指中心水平基準
    pointerGesture.lastCenterY = centerY; // 更新雙指中心垂直基準
    event.preventDefault(); // 阻止瀏覽器同時執行原生觸控縮放
    return; // 雙指操作完成後略過單指邏輯
  } // 結束雙指手勢更新
  const deltaX = point.x - pointerGesture.lastX; // 計算單指本次水平拖曳距離
  const deltaY = point.y - pointerGesture.lastY; // 計算單指本次垂直拖曳距離
  const totalDistance = Math.hypot(point.x - pointerGesture.startX, point.y - pointerGesture.startY); // 計算指標距離起點的總位移
  if (totalDistance > 6 && !pointerGesture.dragged) { // 超過點擊容差時才進入相機拖曳模式
    pointerGesture.dragged = true; // 記錄目前操作為相機拖曳
    pointerDragged = true; // 阻止拖曳放開後誤觸發地面導航
    setFreeCameraMode(); // 手動操作相機時暫停自動角色追蹤
  } // 結束點擊與拖曳判斷
  if (pointerGesture.dragged) { // 只有實際拖曳後才更新相機
    if (pointerGesture.button === 0) { // 左鍵拖曳時旋轉觀察角度
      cameraAngle += deltaX * 0.006; // 依水平拖曳更新環繞方位
      cameraPolarAngle = p5Api.constrain(cameraPolarAngle - deltaY * 0.004, CAMERA_MIN_POLAR_ANGLE, CAMERA_MAX_POLAR_ANGLE); // 限制俯角避免相機翻至島下
    } else { // 右鍵或中鍵拖曳時平移觀察中心
      panCameraBy(deltaX, deltaY); // 依畫面方向與縮放倍率平移相機焦點
    } // 結束滑鼠按鍵操作判斷
    event.preventDefault(); // 阻止文字選取與觸控頁面移動
  } // 結束相機拖曳更新
  pointerGesture.lastX = point.x; // 更新本次拖曳水平位置
  pointerGesture.lastY = point.y; // 更新本次拖曳垂直位置
} // 結束相機指標移動處理
function handleCameraPointerUp(event) { // 結束指標手勢並只將未拖曳左鍵視為場景點擊
  if (!pointerGesture || !activePointers.has(event.pointerId)) return; // 忽略不屬於目前手勢的放開事件
  const gesture = pointerGesture; // 保存放開前的手勢資料
  activePointers.delete(event.pointerId); // 移除目前已放開的滑鼠或觸控指標
  if (activePointers.size === 1 && gesture.mode === "pinch") { // 一隻手指離開時將剩下的手指轉為平移
    const remaining = Array.from(activePointers.values())[0]; // 取得仍按住的觸控點位置
    gesture.mode = "single"; // 切換成單指拖曳
    gesture.pointerId = Array.from(activePointers.keys())[0]; // 保存剩餘觸控點識別碼
    gesture.button = 0; // 讓剩餘手指延續平移操作
    gesture.startX = remaining.x; // 重設單指水平起點
    gesture.startY = remaining.y; // 重設單指垂直起點
    gesture.lastX = remaining.x; // 重設單指上次水平位置
    gesture.lastY = remaining.y; // 重設單指垂直位置
    gesture.dragged = true; // 保留相機拖曳狀態以避免誤觸移動角色
    return; // 等待剩餘觸控點完成操作
  } // 結束雙指轉單指處理
  if (activePointers.size > 0) return; // 尚有其他指標按住時暫不結束手勢
  if (event.type !== "pointercancel" && !gesture.dragged && gesture.button === 0) { // 未取消且未拖曳的左鍵或輕觸才可操作場景
    const point = getCanvasPointerPosition(event); // 取得放開時的實際畫布座標
    const control = gesture.control && getCanvasControlAtPoint(point) === gesture.control ? gesture.control : null; // 確認畫布按鈕於同一位置完成點擊
    if (control) handleCanvasControl(control); // 執行既有飄雪或裝飾燈按鈕
    else pointerClickedInstance(event); // 依點擊位置選角、點標籤或導航
  } // 結束點擊操作判斷
  pointerGesture = null; // 清除目前相機手勢資料
  pointerDragged = false; // 重設拖曳狀態供下一次點擊使用
} // 結束相機指標放開處理
function pointerClickedInstance(event) { // 以 Three.js 射線將點擊位置轉換為地面導航目標
  const point = getCanvasPointerPosition(event); // 取得點擊在介面畫布中的位置
  if (pointerDragged || isInterfaceHit(point.x, point.y) || (event && event.button !== 0)) return false; // 排除拖曳、介面與非左鍵操作
  if (!window.islandPlayerLogin || window.islandInteractionOpen || window.islandUiModalOpen || window.islandEditorOpen) return false; // 登島前或互動視窗開啟時不操作場景
  clearWorldHover(); // 點擊後清除暫時的滑鼠懸停提示
  for (let i = 0; i < stampPoints.length; i += 1) { // 優先檢查是否點擊畫面上的集章膠囊標籤
    const bounds = getStampLabelBounds(stampPoints[i]); // 取得目前集章標籤的畫面範圍
    if (bounds.visible && Math.abs(point.x - bounds.x) <= bounds.width / 2 && Math.abs(point.y - bounds.y) <= bounds.height / 2) { // 檢查指標是否落在白色標籤內
      if (interactionMode === "explore") { setWorldSelection(stampPoints[i].worldObject); return false; } // 探索模式只顯示集章條件，不啟動玩家尋路
      setWorldSelection(stampPoints[i].worldObject); // 選取集章任務並顯示條件
      startStampTravel(i); // 遊玩模式沿既有 A* 導航至集章圓圈
      return false; // 不再把標籤點擊當作地面射線目標
    } // 結束集章標籤命中檢查
  } // 結束集章標籤點擊檢查
  const picked = pickWorldObjectAt(point); // 以最近可見表面選取角色、島面、房屋、攤位或任務
  if (picked.descriptor) { // 檢查射線是否命中已登記物件
    const descriptor = picked.descriptor; // 取得目前命中的物件資料
    if (descriptor.type === "island" && interactionMode === "explore") { selectIslandFromLabel(descriptor.islandIndex); return false; } // 探索模式點擊島面直接進入單島觀察
    if (descriptor.type === "stamp") { // 區分實體集章圓圈與一般島面
      setWorldSelection(descriptor); // 顯示集章條件及目前狀態
      if (interactionMode === "play") startStampTravel(descriptor.stampIndex); // 只有遊玩模式才能以圓圈點擊尋路
      return false; // 集章點不會穿透至地面尋路
    } // 結束集章圓圈選取
    if (descriptor.type !== "island") { setWorldSelection(descriptor); return false; } // 角色與建築只選取並顯示資訊，不穿透到玩家導航
  } else if (picked.blocked) { setWorldSelection(null); return false; } // 樹木等前景物件會阻止射線穿透選取後方物件
  else if (interactionMode === "explore") { setWorldSelection(null); return false; } // 探索模式點空白只清除選取，絕不移動玩家
  const normalized = new THREE.Vector2((point.x / p5Api.width) * 2 - 1, -(point.y / p5Api.height) * 2 + 1); // 將畫布座標換算成正規化裝置座標
  pointerRaycaster.setFromCamera(normalized, camera); // 從透視攝影機朝滑鼠位置發射射線
  const hits = pointerRaycaster.intersectObjects(walkSurfaces, false); // 只測試平台頂面與橋面
  if (hits.length === 0) { // 檢查點擊是否落在可行走地面
    setWorldSelection(null); // 空中或場景外點擊時取消目前選取
    return false; // 空中或場景外的點擊不會移動主角
  } // 結束地面命中檢查
  setWorldSelection(null); // 遊玩模式選取地面時收起舊物件資訊卡
  playerPath = findWalkPath(playerCharacter.position.x, playerCharacter.position.z, hits[0].point.x, hits[0].point.z); // 使用 A* 規劃通往地面點擊位置的安全路徑
  playerPathWaitFrames = 0; // 點擊新目的地時清除舊的 NPC 等待計時
  if (playerPath.length > 0) startPlayerCameraFollow(); // 有可行路徑時依目前相機模式追蹤玩家
  return false; // 阻止瀏覽器執行預設點擊行為
} // 結束地面點擊尋路程序
function wheelInstance(event) { // 透過滑鼠滾輪調整透視攝影機縮放
  if (!window.islandPlayerLogin || window.islandInteractionOpen || window.islandUiModalOpen || window.islandEditorOpen) return; // 登島或背景鎖定時不縮放場景
  const wheelDelta = event.deltaY === undefined ? event.delta : event.deltaY; // 支援標準 WheelEvent 與既有 p5 滾輪事件
  const point = getCanvasPointerPosition(event); // 取得游標在 3D 畫布內的位置
  const normalized = new THREE.Vector2((point.x / p5Api.width) * 2 - 1, -(point.y / p5Api.height) * 2 + 1); // 將游標換算成攝影機正規化座標
  pointerRaycaster.setFromCamera(normalized, camera); // 從游標位置向可行走場景發射射線
  const hits = pointerRaycaster.intersectObjects(walkSurfaces, false); // 只以可見平台或橋面作為縮放錨點
  const anchor = hits.length ? hits[0].point.clone() : null; // 空中沒有有效地面時保留原本焦點縮放
  const oldDistance = cameraDistance; // 保存縮放前透視相機距離
  cameraDistance = p5Api.constrain(cameraDistance * Math.exp(wheelDelta * 0.001), CAMERA_MIN_DISTANCE, CAMERA_MAX_DISTANCE); // 以指數比例縮放並限制零點五至八倍
  if (anchor && oldDistance > 0) { cameraTargetGoal.addScaledVector(anchor.sub(cameraTargetGoal), 1 - cameraDistance / oldDistance); clampCameraTarget(cameraTargetGoal); } // 平移焦點使游標下方地面維持在原畫面位置
  const focusedElement = document.activeElement; // 取得目前鍵盤焦點
  if (focusedElement && focusedElement.closest && focusedElement.closest(".camera-panel, .world-info-panel")) focusedElement.blur(); // 使用畫面滾輪時恢復玩家鍵盤操作
  event.preventDefault(); // 阻止瀏覽器或頁面同時捲動
} // 結束滾輪縮放處理程序
function keyPressedInstance(event) { // 阻止方向鍵操作時瀏覽器捲動頁面
  const visibleEventTarget = event && isVisibleFocusTarget(event.target); // 隱藏面板殘留的事件目標不應再取得遊戲輸入優先權
  if (visibleEventTarget && event.target.closest && event.target.closest(".modal-overlay")) return; // 讓可見設定及教學視窗保留原生鍵盤操作
  if (visibleEventTarget && event.target.closest && event.target.closest(".camera-panel select, .world-info-panel select")) return; // 保留可見島嶼與角色選擇器的方向鍵操作
  if (visibleEventTarget && event.target.closest && event.target.closest(".character-editor-panel")) return; // 可見編輯器操作時不觸發玩家移動或 NPC 快捷互動
  if (!window.islandPlayerLogin) return false; // 尚未登島時不處理場景鍵盤互動
  if (window.islandInteractionOpen || window.islandUiModalOpen || window.islandEditorOpen) return false; // 任何互動視窗開啟時保留鍵盤輸入給介面
  if (p5Api.keyCode === 67) { collisionDebugEnabled = !collisionDebugEnabled; return false; } // 以 C 鍵切換靜態及動態角色碰撞範圍顯示
  if (interactionMode !== "play") { // 探索模式不啟動角色移動或 NPC 快捷操作
    const movementKeys = [p5Api.UP_ARROW, p5Api.DOWN_ARROW, p5Api.LEFT_ARROW, p5Api.RIGHT_ARROW, 65, 68, 83, 87, 69]; // 列出探索模式需要攔截的方向與互動按鍵
    if (movementKeys.indexOf(p5Api.keyCode) !== -1) return false; // 阻止意外移動、網頁捲動及 E 鍵互動
    return; // 保留其他鍵盤操作給介面本身
  } // 結束探索模式鍵盤限制
  if (visibleEventTarget && event.target.closest && event.target.closest(".camera-panel, .world-info-panel") && p5Api.keyCode !== p5Api.UP_ARROW && p5Api.keyCode !== p5Api.DOWN_ARROW && p5Api.keyCode !== p5Api.LEFT_ARROW && p5Api.keyCode !== p5Api.RIGHT_ARROW) return; // 相機按鈕焦點時不觸發 E 等 NPC 快捷互動
  if (p5Api.keyCode === 69) { // 檢查玩家是否按下 E 鍵互動
    const npc = getNearbyInteractiveNpc(); // 取得玩家附近最近的互動角色
    if (npc) { // 確認玩家已接近 NPC
      beginNpcInteraction(npc); // 延用統一的既有測驗與介紹入口
      return false; // 阻止 E 鍵觸發瀏覽器預設操作
    } // 結束 NPC 互動判斷
  } // 結束 E 鍵互動判斷
  const handledKeys = [p5Api.UP_ARROW, p5Api.DOWN_ARROW, p5Api.LEFT_ARROW, p5Api.RIGHT_ARROW, 65, 68, 83, 87]; // 列出方向鍵與 WASD 鍵碼
  if (handledKeys.indexOf(p5Api.keyCode) !== -1) { // 檢查按下的按鍵是否用於角色移動
    startPlayerCameraFollow(); // 依相機模式追蹤玩家或保留自由觀察
    return false; // 阻止瀏覽器使用方向鍵捲動
  } // 結束移動按鍵檢查
} // 結束鍵盤按下處理程序
function resizeInstance() { // 在視窗大小變更時調整兩個畫布
  if (!renderer || !camera) { // 確認 Three.js 場景已完成初始化
    return; // 避免初始化前的瀏覽器尺寸事件存取尚未建立的繪圖器
  } // 結束場景初始化檢查
  p5Api.resizeCanvas(p5Api.windowWidth, p5Api.windowHeight); // 調整 p5 介面畫布
  renderer.setSize(p5Api.windowWidth, p5Api.windowHeight); // 調整 Three.js 繪圖器大小
  camera.aspect = p5Api.windowWidth / p5Api.windowHeight; // 更新透視攝影機的視窗寬高比例
  if (cameraMode === "overview") { cameraAngle = p5Api.width / p5Api.height < 0.62 ? 0.1 : CAMERA_DEFAULT_ANGLE; cameraDistance = fitCameraDistance(getCameraBounds(), 2.1); } // 視窗比例改變時重新計算總覽方位與距離
  else if (cameraMode === "island") cameraDistance = fitCameraDistance(getCameraBounds([selectedIslandIndex]), 1.1); // 視窗比例改變時重新計算單島觀察距離
  updateCamera(); // 更新攝影機投影矩陣
  updateCameraUi(); // 即時同步重新計算後的觀察倍率
} // 結束視窗尺寸調整程序
window.stopIslandSession = function () { // 離開訪客探索時停止暫存中的角色操作
  playerPath = []; // 清除尚未走完的尋路點
  pendingNpcInteraction = null; // 取消抵達後待開啟的 NPC 互動
  activePointers.clear(); // 清除按住中的滑鼠或觸控狀態
  pointerGesture = null; // 清除相機旋轉、平移或縮放手勢
  pointerDragged = false; // 重置拖曳辨識狀態
  activeStampIndex = -1; // 清除目前選取的景點提示但保留已完成印章
  setWorldSelection(null); // 關閉殘留的場景選取卡片
}; // 結束訪客操作狀態清理
new p5(function (instance) { // 以 p5.js 實例模式建立唯一的主迴圈
  p5Api = instance; // 將實例介面提供給場景更新與介面函式
  instance.setup = setupInstance; // 使用實例模式初始化畫布與 Three.js 場景
  instance.draw = drawInstance; // 使用 p5.js 實例主迴圈更新場景
  instance.windowResized = resizeInstance; // 註冊實例模式的視窗尺寸事件
  instance.keyPressed = keyPressedInstance; // 註冊實例模式的鍵盤操作事件
}); // 結束 p5.js 實例模式主迴圈設定
