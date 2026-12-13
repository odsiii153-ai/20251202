(function () { // 以區域作用域管理登島展示介面
  const gate = document.getElementById("authGate"); // 取得登島通行證視窗
  const githubButton = document.getElementById("githubLoginButton"); // 取得 GitHub 登入按鈕
  const mockButton = document.getElementById("mockLoginButton"); // 取得訪客探索按鈕
  const nicknameInput = document.getElementById("nicknameInput"); // 取得玩家暱稱輸入欄位
  const status = document.getElementById("authStatus"); // 取得登入狀態提示文字
  const playerStatus = document.getElementById("playerStatus"); // 取得玩家狀態欄
  const playerAvatar = document.getElementById("playerAvatar"); // 取得玩家大頭貼元素
  const playerLogin = document.getElementById("playerLogin"); // 取得玩家帳號名稱元素
  const logoutButton = document.getElementById("logoutButton"); // 取得登出按鈕
  function createDemoAvatar() { // 建立不依賴外部網站的測試頭像
    const artwork = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="#b9a2df"/><circle cx="48" cy="38" r="18" fill="#f3d9c8"/><path d="M18 88c3-20 14-30 30-30s27 10 30 30" fill="#75659b"/><path d="M29 36c1-18 10-27 21-27 14 0 23 12 20 29-5-8-12-12-22-12-6 0-12 4-19 10Z" fill="#44374f"/></svg>'; // 繪製薰衣草色測試人物頭像
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(artwork); // 回傳可直接顯示的 SVG 資料網址
  } // 結束測試頭像建立程序
  function enterIsland(user) { // 以訪客身份進入不具正式驗證的小島展示
    playerLogin.textContent = user.login; // 顯示玩家帳號名稱
    window.islandPlayerLogin = user.login; // 將登入名稱提供給場景中的漂浮標籤
    playerAvatar.src = user.avatar_url; // 顯示玩家頭像網址
    playerStatus.hidden = false; // 顯示登入後的玩家狀態欄
    gate.hidden = true; // 關閉登島通行證視窗
    const gameCanvas = document.querySelector(".p5Canvas"); // 取得 p5.js 操作畫布
    if (gameCanvas) gameCanvas.style.pointerEvents = "auto"; // 登入後恢復場景操作事件
    document.body.classList.add("island-entered"); // 解除場景背景模糊並啟用遊戲操作
    if (window.showFirstIslandGuide) window.showFirstIslandGuide(); // 首次登島後顯示可跳過的操作引導
  } // 結束展示登入程序
  githubButton.addEventListener("click", function () { // 接收 GitHub 登入按鈕操作
    status.textContent = "GitHub 正式登入尚未開放；訪客探索不會進行帳號驗證。"; // 明確說明尚未啟用正式驗證
  }); // 結束 GitHub 按鈕事件
  mockButton.addEventListener("click", function () { // 接收訪客探索操作
    const nickname = String(nicknameInput && nicknameInput.value ? nicknameInput.value : "訪客探索者").replace(/[<>]/g, "").trim().slice(0, 12) || "訪客探索者"; // 清理並限制暱稱長度
    enterIsland({ login: nickname, avatar_url: createDemoAvatar() }); // 使用安全暱稱進入本機小島展示
  }); // 結束模擬登入按鈕事件
  logoutButton.addEventListener("click", function () { // 接收玩家登出操作
    if (window.closeIslandQuiz) window.closeIslandQuiz(); // 離開前關閉測驗並解除測驗輸入鎖
    if (window.closeNpcStory) window.closeNpcStory(); // 離開前關閉 NPC 介紹並解除對話輸入鎖
    if (window.closeIslandCharacterEditor) window.closeIslandCharacterEditor(false); // 登出時走統一編輯器關閉流程並清除焦點
    if (window.stopIslandSession) window.stopIslandSession(); // 停止殘留的角色路徑與指標手勢但保留答題進度
    document.getElementById("settingsDialog").hidden = true; // 關閉設定視窗避免重新登島時遮住畫面
    document.getElementById("guideDialog").hidden = true; // 關閉操作說明避免重新登島時遮住畫面
    document.getElementById("worldObjectCard").hidden = true; // 關閉場景資訊卡避免保留舊選取狀態
    playerStatus.hidden = true; // 隱藏玩家狀態欄
    playerAvatar.removeAttribute("src"); // 清除玩家頭像
    playerLogin.textContent = ""; // 清除玩家名稱
    window.islandPlayerLogin = ""; // 清除場景中的玩家專屬標籤
    gate.hidden = false; // 重新顯示登島通行證視窗
    status.textContent = "訪客探索不會驗證帳號，也不提供多人登入限制。"; // 還原訪客模式功能說明
    const gameCanvas = document.querySelector(".p5Canvas"); // 取得 p5.js 操作畫布
    if (gameCanvas) gameCanvas.style.pointerEvents = "none"; // 登出後阻止尚未登入者操作場景
    document.body.classList.remove("island-entered"); // 重新模糊場景並阻止未登入操作
    document.body.classList.remove("object-selected", "editor-open", "worldInfo-open"); // 清除登出前開啟的場景面板狀態
    window.islandUiModalOpen = false; // 確保重新登島前不保留模態互動鎖
    window.islandEditorOpen = false; // 確保重新登島前不保留角色編輯鎖
    window.islandInteractionOpen = false; // 確保重新登島前不保留 NPC 或測驗互動鎖
  }); // 結束登出按鈕事件
})(); // 結束登島展示介面管理
