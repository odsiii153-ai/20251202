(function () { // 以區域作用域管理五地點共六題測驗
  const banks = window.islandQuizBanks || []; // 取得集中保存的題庫資料
  const quizDialog = document.getElementById("quizDialog"); // 取得測驗視窗
  const quizSubject = document.getElementById("quizSubject"); // 取得題目科目文字
  const quizTitle = document.getElementById("quizTitle"); // 取得測驗標題
  const quizProgress = document.getElementById("quizProgress"); // 取得測驗進度文字
  const quizProgressBar = document.getElementById("quizProgressBar"); // 取得測驗進度條
  const quizQuestion = document.getElementById("quizQuestion"); // 取得題目文字
  const quizAnswers = document.getElementById("quizAnswers"); // 取得選項容器
  const quizFeedback = document.getElementById("quizFeedback"); // 取得答題回饋文字
  const quizContinue = document.getElementById("quizContinue"); // 取得下一題按鈕
  const storyDialog = document.getElementById("storyDialog"); // 取得 NPC 介紹視窗
  const storyTitle = document.getElementById("storyTitle"); // 取得 NPC 介紹標題
  const storyDescription = document.getElementById("storyDescription"); // 取得 NPC 介紹內文
  const storyClose = document.getElementById("storyClose"); // 取得介紹關閉按鈕
  const storyAction = document.getElementById("storyAction"); // 取得介紹繼續按鈕
  const totalQuestionCount = banks.reduce(function (total, bank) { return total + bank.questions.length; }, 0); // 依實際題庫計算全島總題數
  let activeLocationIndex = -1; // 記錄目前正在作答的地點索引
  let activeQuestionIndex = 0; // 記錄目前地點中的題目索引
  let resultShown = false; // 記錄是否已顯示地點測驗結果
  let quizFocusReturn = null; // 保存開啟測驗前的鍵盤焦點
  let storyFocusReturn = null; // 保存開啟介紹前的鍵盤焦點
  window.islandQuizCompleted = [false, false, false, false, false]; // 記錄五個地點是否完成
  window.islandQuizRecords = Object.create(null); // 保存每題作答次數與首次答對狀態
  window.islandQuizCorrectCount = 0; // 保存目前答對題數
  window.islandQuizFirstTryCount = 0; // 保存首次答對題數
  window.islandInteractionOpen = false; // 初始化場景移動鎖定狀態
  function getLocationBank(locationIndex) { // 依地點索引取得題庫
    return banks.find(function (bank) { return bank.islandIndex === locationIndex; }); // 尋找指定地點資料
  } // 結束地點題庫查找
  function getQuestionId(locationIndex, questionIndex) { // 建立每題唯一識別碼
    return "location-" + locationIndex + "-question-" + questionIndex; // 組合地點與題目索引
  } // 結束題目識別碼建立
  function ensureRecord(questionId) { // 建立或取得個別題目紀錄
    if (!window.islandQuizRecords[questionId]) { // 尚未記錄此題時初始化
      window.islandQuizRecords[questionId] = { attempts: 0, correct: false, firstTryCorrect: false }; // 保存作答次數、答對與首次答對
    } // 結束題目紀錄初始化
    return window.islandQuizRecords[questionId]; // 回傳個別題目紀錄
  } // 結束題目紀錄建立
  function shuffle(items) { // 混合選項或題目陣列
    const output = items.slice(); // 複製原陣列避免修改題庫
    for (let i = output.length - 1; i > 0; i -= 1) { // 由後往前交換元素
      const target = Math.floor(Math.random() * (i + 1)); // 隨機選取交換位置
      [output[i], output[target]] = [output[target], output[i]]; // 交換陣列元素
    } // 結束洗牌迴圈
    return output; // 回傳洗牌結果
  } // 結束洗牌程序
  function updateQuizHud() { // 更新全域六題答對進度
    const hud = document.getElementById("quizScoreHud"); // 取得左上角測驗計分元素
    if (hud) { // 確認計分元素存在
      hud.textContent = "數學題 " + window.islandQuizCorrectCount + " / " + totalQuestionCount; // 顯示答對題數與總題數
    } // 結束計分元素更新
  } // 結束測驗計分更新
  function renderQuestion() { // 顯示目前地點與題目
    const bank = getLocationBank(activeLocationIndex); // 取得目前地點題庫
    const row = bank.questions[activeQuestionIndex]; // 取得目前題目資料
    const questionId = getQuestionId(activeLocationIndex, activeQuestionIndex); // 建立題目識別碼
    const record = ensureRecord(questionId); // 取得個別題目紀錄
    quizTitle.textContent = bank.name + "數學挑戰"; // 顯示目前地點標題
    quizSubject.textContent = bank.subject; // 顯示題目類別
    quizQuestion.textContent = row[0]; // 顯示題目文字
    quizFeedback.textContent = record.correct ? "✓ 此題已答對。" : ""; // 已答對題目直接顯示勾號
    quizAnswers.replaceChildren(); // 清除上一題選項
    quizContinue.hidden = !record.correct; // 已答對題目提供繼續操作，未答對題目則隱藏按鈕
    const options = shuffle(row.slice(1)); // 將四個選項隨機排列
    options.forEach(function (option) { // 建立四個答案按鈕
      const button = document.createElement("button"); // 建立選項按鈕
      button.type = "button"; // 指定為一般按鈕
      button.className = "answer-option"; // 套用答案選項樣式
      button.textContent = option; // 顯示選項文字
      button.dataset.correct = String(option === row[1]); // 註記正確答案供驗證
      button.disabled = record.correct; // 已答對題目不允許再次作答
      if (record.correct && button.dataset.correct === "true") button.classList.add("is-correct"); // 重新開啟時標示已答對的正確選項
      button.addEventListener("click", function () { // 接收玩家選擇
        answerQuestion(button, option, row, questionId); // 驗證並更新個別題目紀錄
      }); // 結束選項點擊事件
      quizAnswers.appendChild(button); // 將選項加入視窗
    }); // 結束選項建立
    quizContinue.textContent = activeQuestionIndex === bank.questions.length - 1 ? "完成地點" : "下一題"; // 依目前題目是否為地點最後一題設定按鈕
    const locationProgress = window.islandQuizCompleted[activeLocationIndex] ? "已完成" : "第 " + (activeQuestionIndex + 1) + " / " + bank.questions.length + " 題"; // 顯示地點題目進度
    quizProgress.textContent = locationProgress + "　｜　全島答對 " + window.islandQuizCorrectCount + " / " + totalQuestionCount + " 題"; // 更新進度文字
    quizProgressBar.style.width = (window.islandQuizCorrectCount / totalQuestionCount * 100) + "%"; // 更新全域題目進度條
  } // 結束題目呈現
  function answerQuestion(button, selectedOption, row, questionId) { // 驗證答案並允許答錯重答
    const record = ensureRecord(questionId); // 取得此題紀錄
    if (record.correct) return; // 已答對的題目不得重複計分
    record.attempts += 1; // 累計作答次數
    if (selectedOption === row[1]) { // 判斷選取答案是否正確
      record.correct = true; // 記錄此題答對
      if (record.attempts === 1) record.firstTryCorrect = true; // 第一次作答即答對才累計首次答對
      window.islandQuizCorrectCount = Object.values(window.islandQuizRecords).filter(function (item) { return item.correct; }).length; // 重新計算全域答對題數
      window.islandQuizFirstTryCount = Object.values(window.islandQuizRecords).filter(function (item) { return item.firstTryCorrect; }).length; // 重新計算首次答對題數
      quizFeedback.textContent = "✓ 答對了！正確答案是「" + row[1] + "」。"; // 顯示勾號與正確答案
      Array.from(quizAnswers.children).forEach(function (item) { // 逐一更新選項狀態
        item.disabled = true; // 鎖定已答對題目避免重複點擊
        if (item.dataset.correct === "true") item.classList.add("is-correct"); // 標示正確選項
      }); // 結束選項狀態更新
      quizContinue.hidden = false; // 顯示下一題或完成按鈕
      updateQuizHud(); // 更新左上角答對題數
      if (window.MP && typeof window.MP.progress === "function") { // 只有實際載入老師 mp.js 時才傳送進度
        window.MP.progress({ n: window.islandQuizCorrectCount, firstTry: window.islandQuizFirstTryCount }); // 依六題協定傳送答對與首次答對數
      } // 結束實際多人進度傳送
    } else { // 處理答錯情況
      button.disabled = true; // 停用剛選錯的選項避免重複點錯
      button.classList.add("is-wrong"); // 顯示叉號風格的錯誤選項
      quizFeedback.textContent = "× 答錯了，請再試一次。提示：先列出算式「" + row[0] + "」，再一步一步計算。"; // 顯示叉號與可理解的計算提示
    } // 結束答題判斷
  } // 結束答案驗證
  function isLocationComplete(locationIndex) { // 檢查指定地點所有題目是否已有正確紀錄
    const bank = getLocationBank(locationIndex); // 取得指定地點的題庫
    return Boolean(bank && bank.questions.every(function (row, index) { return ensureRecord(getQuestionId(locationIndex, index)).correct; })); // 確認題庫存在且每題均已答對
  } // 結束指定地點完成檢查
  function completeLocationIfReady() { // 檢查目前地點題目並同步集章
    const bank = getLocationBank(activeLocationIndex); // 取得目前地點題庫
    if (isLocationComplete(activeLocationIndex) && !window.islandQuizCompleted[activeLocationIndex]) { // 首次全數答對時完成此地點
      window.islandQuizCompleted[activeLocationIndex] = true; // 記錄此地點完成
      if (window.awardIslandStamp) window.awardIslandStamp(activeLocationIndex); // 依地點識別碼通知場景更新正確集章點
    } // 結束地點完成判斷
    return Boolean(bank && window.islandQuizCompleted[activeLocationIndex]); // 回傳地點完成狀態供結果呈現使用
  } // 結束地點完成檢查
  function showLocationResult(locationComplete) { // 集中呈現全島或單一地點測驗結果
    const bank = getLocationBank(activeLocationIndex); // 取得目前地點題庫
    resultShown = true; // 設定目前為結果畫面
    if (window.islandQuizCorrectCount === totalQuestionCount) { // 優先判斷全島所有題目是否完成
      quizQuestion.textContent = "太棒了！六題全部答對，已完成薰衣草雲端小島的數學挑戰。"; // 保留全島最終完成訊息
      quizFeedback.textContent = "✓ 五個探索地點的數學題都已答對，集章已更新。"; // 顯示全島完成回饋
    } else if (locationComplete) { // 尚未全島完成但此地點已完成時
      quizQuestion.textContent = bank.name + "挑戰完成！此地點的題目已全部答對。"; // 顯示地點完成訊息
      quizFeedback.textContent = "✓ 已完成此地點並更新實心橘色集章圈。"; // 顯示集章更新回饋
    } else { // 此地點仍有未答對題目時
      quizQuestion.textContent = bank.name + "還有題目尚未答對。"; // 顯示此地點尚未完成
      quizFeedback.textContent = "重新進入時會從尚未答對的題目繼續。"; // 告知未完成題目將保留
    } // 結束測驗結果文字選擇
    quizAnswers.replaceChildren(); // 清除作答選項
    quizContinue.textContent = "返回小島"; // 設定結果畫面的返回按鈕
    quizContinue.hidden = false; // 顯示返回小島按鈕
    quizProgress.textContent = "全島答對 " + window.islandQuizCorrectCount + " / " + totalQuestionCount + " 題"; // 顯示全島最終答題進度
    quizProgressBar.style.width = (window.islandQuizCorrectCount / totalQuestionCount * 100) + "%"; // 顯示全島最終進度條
  } // 結束結果畫面呈現
  function continueQuiz() { // 前往此地點下一題或顯示地點結果
    const bank = getLocationBank(activeLocationIndex); // 取得目前地點題庫
    const nextQuestionIndex = bank.questions.findIndex(function (row, index) { return index > activeQuestionIndex && !ensureRecord(getQuestionId(activeLocationIndex, index)).correct; }); // 尋找目前題目之後第一道尚未答對的題目
    if (nextQuestionIndex !== -1) { // 尚有未答對的下一題時
      activeQuestionIndex = nextQuestionIndex; // 移至下一道未完成題目
      renderQuestion(); // 顯示下一題
      return; // 完成下一題切換
    } // 結束未完成題目搜尋
    const locationComplete = completeLocationIfReady(); // 在結果呈現前更新地點完成狀態及集章
    showLocationResult(locationComplete); // 統一呈現全島優先或地點結果
  } // 結束測驗繼續流程
  function syncInteractionLock() { // 只在測驗或 NPC 介紹仍有任一視窗開啟時鎖定玩家操作
    window.islandInteractionOpen = !quizDialog.hidden || !storyDialog.hidden; // 避免關閉一個互動視窗時誤解除另一個視窗的輸入鎖
  } // 結束互動視窗輸入鎖同步
  function startQuiz(locationIndex) { // 開啟指定地點的數學測驗
    const bank = getLocationBank(locationIndex); // 取得地點題庫
    if (!bank || bank.questions.length < 1) return; // 題庫不存在時不建立對話框
    activeLocationIndex = locationIndex; // 記錄目前地點
    activeQuestionIndex = bank.questions.findIndex(function (row, index) { return !ensureRecord(getQuestionId(locationIndex, index)).correct; }); // 從此地點第一道尚未答對的題目開始
    resultShown = false; // 重置結果畫面狀態
    quizFocusReturn = document.activeElement; // 保存開啟前焦點
    quizDialog.hidden = false; // 顯示測驗視窗
    window.islandInteractionOpen = true; // 暫停場景移動
    document.getElementById("quizClose").focus(); // 將焦點移入視窗
    if (activeQuestionIndex === -1) { // 此地點題目若已全數答對則直接顯示結果
      completeLocationIfReady(); // 同步地點完成與集章狀態
      showLocationResult(true); // 顯示可返回的小島完成畫面
      return; // 不再嘗試讀取不存在的題目索引
    } // 結束已完成地點處理
    renderQuestion(); // 顯示第一道尚未答對的題目
  } // 結束測驗啟動
  function closeQuiz() { // 關閉測驗並恢復場景
    quizDialog.hidden = true; // 隱藏測驗視窗
    syncInteractionLock(); // 保留任何仍開啟的 NPC 或測驗視窗輸入鎖
    if (!storyDialog.hidden) storyClose.focus(); // 另一互動視窗仍開啟時將焦點留在該視窗
    else if (window.restoreIslandGameFocus) window.restoreIslandGameFocus(quizFocusReturn); // 還原至可見觸發按鈕或遊戲畫面
    quizFocusReturn = null; // 清除暫存焦點
  } // 結束測驗關閉
  function closeStory() { // 關閉島主或動物介紹
    storyDialog.hidden = true; // 隱藏介紹視窗
    syncInteractionLock(); // 保留任何仍開啟的 NPC 或測驗視窗輸入鎖
    if (!quizDialog.hidden) document.getElementById("quizClose").focus(); // 測驗仍開啟時將焦點留在測驗視窗
    else if (window.restoreIslandGameFocus) window.restoreIslandGameFocus(storyFocusReturn); // 還原至可見觸發按鈕或遊戲畫面
    storyFocusReturn = null; // 清除暫存焦點
  } // 結束介紹關閉
  window.openIslandQuiz = startQuiz; // 提供既有 NPC 入口開啟測驗
  window.closeIslandQuiz = closeQuiz; // 提供離開小島時安全關閉測驗視窗
  window.openNpcStory = function (interaction) { // 提供島主與動物介紹入口
    storyFocusReturn = document.activeElement; // 保存開啟前焦點
    storyTitle.textContent = interaction.title || interaction.name; // 顯示 NPC 名稱
    storyDescription.textContent = interaction.description || "歡迎探索這座島嶼。"; // 顯示安全文字介紹
    storyDialog.hidden = false; // 顯示介紹視窗
    window.islandInteractionOpen = true; // 暫停場景移動
    storyClose.focus(); // 將焦點移入介紹視窗
  }; // 結束 NPC 介紹入口
  window.closeNpcStory = closeStory; // 提供離開小島時安全關閉介紹視窗
  quizContinue.addEventListener("click", function () { // 處理下一題或返回
    if (resultShown) closeQuiz(); // 結果畫面時直接返回小島
    else continueQuiz(); // 尚未完成時前往下一題
  }); // 結束下一題按鈕事件
  document.getElementById("quizClose").addEventListener("click", closeQuiz); // 註冊測驗關閉按鈕
  storyClose.addEventListener("click", closeStory); // 註冊介紹關閉按鈕
  storyAction.addEventListener("click", closeStory); // 註冊繼續探索按鈕
  document.addEventListener("keydown", function (event) { // 支援 Escape 關閉互動視窗
    if (event.key === "Escape" && !quizDialog.hidden) closeQuiz(); // Escape 關閉測驗
    else if (event.key === "Escape" && !storyDialog.hidden) closeStory(); // Escape 關閉介紹
  }); // 結束鍵盤事件
  updateQuizHud(); // 初始化左上角六題計分
})(); // 結束五地點共六題測驗
