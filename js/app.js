/* =========================================================
   恋愛タイプ診断 — メインアプリケーション
   ========================================================= */

(function() {
  "use strict";

  const DATA = window.DIAGNOSIS_DATA;
  const SHARE_URL = location.href.split("?")[0].split("#")[0];

  // ===== 状態 =====
  const state = {
    currentIndex: 0,           // 現在の質問インデックス
    answers: [],               // 各質問の回答インデックスを保存
    scores: { SELF: 0, ACTIVE: 0, LOGIC: 0, OPEN: 0, COMMIT: 0 },
    result: null,              // 診断結果オブジェクト
    deviation: 50
  };

  // ===== 要素キャッシュ =====
  const el = {
    screens: {
      top: document.getElementById("screen-top"),
      question: document.getElementById("screen-question"),
      loading: document.getElementById("screen-loading"),
      result: document.getElementById("screen-result")
    },
    btnStart: document.getElementById("btn-start"),
    btnBack: document.getElementById("btn-back"),
    btnRetry: document.getElementById("btn-retry"),
    btnShareX: document.getElementById("btn-share-x"),
    btnShareLine: document.getElementById("btn-share-line"),
    btnLineOfficial: document.getElementById("btn-line-official"),

    qCurrent: document.getElementById("q-current"),
    qTotal: document.getElementById("q-total"),
    qCategory: document.getElementById("q-category"),
    qText: document.getElementById("q-text"),
    qChoices: document.getElementById("q-choices"),
    qProgressFill: document.getElementById("q-progress-fill"),

    loadingBarFill: document.getElementById("loading-bar-fill"),
    loadingStatus: document.getElementById("loading-status"),

    resultTypeName: document.getElementById("result-type-name"),
    resultCatch: document.getElementById("result-catch"),
    resultScoreNum: document.getElementById("result-score-num"),
    resultGaugeFill: document.getElementById("result-gauge-fill"),
    resultGaugeMarker: document.getElementById("result-gauge-marker"),
    resultDescription: document.getElementById("result-description"),
    resultPattern: document.getElementById("result-pattern"),
    resultStrength: document.getElementById("result-strength"),
    resultImprovements: document.getElementById("result-improvements"),
    resultPartner: document.getElementById("result-partner"),
    resultActions: document.getElementById("result-actions"),

    ogpCanvas: document.getElementById("ogp-canvas")
  };

  // ===== 画面遷移 =====
  function showScreen(name) {
    Object.values(el.screens).forEach(s => s.classList.remove("active"));
    el.screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ===== トラッキング =====
  function track(event, params) {
    if (typeof window.trackEvent === "function") {
      window.trackEvent(event, params);
    }
  }

  // ===== 初期化 =====
  function init() {
    el.qTotal.textContent = DATA.questions.length;

    el.btnStart.addEventListener("click", startDiagnosis);
    el.btnBack.addEventListener("click", goBack);
    el.btnRetry.addEventListener("click", restart);
    el.btnShareX.addEventListener("click", shareToX);
    el.btnShareLine.addEventListener("click", shareToLine);
    el.btnLineOfficial.addEventListener("click", () => {
      track("line_official_click", { type_id: state.result?.id });
    });
  }

  // ===== 診断開始 =====
  function startDiagnosis() {
    state.currentIndex = 0;
    state.answers = [];
    state.scores = { SELF: 0, ACTIVE: 0, LOGIC: 0, OPEN: 0, COMMIT: 0 };

    track("diagnosis_start", { total_questions: DATA.questions.length });

    showScreen("question");
    renderQuestion();
  }

  // ===== 質問描画 =====
  function renderQuestion() {
    const q = DATA.questions[state.currentIndex];
    const idx = state.currentIndex;

    el.qCurrent.textContent = idx + 1;
    el.qCategory.textContent = q.category;
    el.qText.textContent = q.text;

    // プログレスバー (現在の問題まで進んでいる感を出すため idx+1 ベース)
    const progress = ((idx) / DATA.questions.length) * 100;
    el.qProgressFill.style.width = progress + "%";

    // 戻るボタン
    el.btnBack.disabled = idx === 0;

    // 選択肢
    el.qChoices.innerHTML = "";
    const labels = ["A", "B", "C", "D"];
    q.choices.forEach((choice, i) => {
      const btn = document.createElement("button");
      btn.className = "q-choice";
      btn.innerHTML = `
        <span class="q-choice-label">${labels[i]}</span>
        <span class="q-choice-text">${escapeHtml(choice.text)}</span>
      `;
      btn.addEventListener("click", () => selectChoice(i));
      el.qChoices.appendChild(btn);
    });

    // 質問テキストにkey属性を付与してアニメーション再生
    el.qText.style.animation = "none";
    void el.qText.offsetWidth;
    el.qText.style.animation = "";
  }

  // ===== 選択肢を選んだとき =====
  function selectChoice(choiceIdx) {
    const buttons = el.qChoices.querySelectorAll(".q-choice");
    buttons.forEach(b => b.style.pointerEvents = "none");
    buttons[choiceIdx].classList.add("selected");

    // 前回の回答がある場合はスコアを減算（戻ってきた場合の修正）
    if (state.answers[state.currentIndex] !== undefined) {
      const prevChoice = DATA.questions[state.currentIndex].choices[state.answers[state.currentIndex]];
      Object.keys(prevChoice.scores).forEach(k => {
        state.scores[k] -= prevChoice.scores[k];
      });
    }

    // 新しいスコアを加算
    state.answers[state.currentIndex] = choiceIdx;
    const choice = DATA.questions[state.currentIndex].choices[choiceIdx];
    Object.keys(choice.scores).forEach(k => {
      state.scores[k] += choice.scores[k];
    });

    // プログレスバーを次に進める
    const progress = ((state.currentIndex + 1) / DATA.questions.length) * 100;
    el.qProgressFill.style.width = progress + "%";

    // 少し見せてから次へ
    setTimeout(() => {
      if (state.currentIndex < DATA.questions.length - 1) {
        state.currentIndex++;
        renderQuestion();
      } else {
        finishDiagnosis();
      }
    }, 320);
  }

  // ===== 戻る =====
  function goBack() {
    if (state.currentIndex === 0) return;
    state.currentIndex--;
    renderQuestion();

    // 前の回答があれば選択状態を復元
    const prevAnswer = state.answers[state.currentIndex];
    if (prevAnswer !== undefined) {
      const buttons = el.qChoices.querySelectorAll(".q-choice");
      if (buttons[prevAnswer]) buttons[prevAnswer].classList.add("selected");
    }
  }

  // ===== 診断終了 → ローディング → 結果 =====
  function finishDiagnosis() {
    calculateResult();
    showScreen("loading");
    runLoadingAnimation(() => {
      showScreen("result");
      renderResult();
    });
  }

  // ===== ローディング演出 =====
  function runLoadingAnimation(onComplete) {
    const duration = 3800;     // 約3.8秒
    const startTime = performance.now();
    let lastMsgIndex = -1;

    function showRandomMessage() {
      const messages = DATA.loadingMessages;
      let idx;
      do { idx = Math.floor(Math.random() * messages.length); }
      while (idx === lastMsgIndex && messages.length > 1);
      lastMsgIndex = idx;

      el.loadingStatus.style.animation = "none";
      void el.loadingStatus.offsetWidth;
      el.loadingStatus.style.animation = "statusFade 0.4s ease";
      el.loadingStatus.textContent = messages[idx];
    }
    showRandomMessage();
    const msgInterval = setInterval(showRandomMessage, 900);

    function frame(now) {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / duration, 1);
      el.loadingBarFill.style.width = (ratio * 100) + "%";
      if (ratio < 1) {
        requestAnimationFrame(frame);
      } else {
        clearInterval(msgInterval);
        onComplete();
      }
    }
    requestAnimationFrame(frame);
  }

  // ===== 結果計算 =====
  function calculateResult() {
    // 各タイプとのユークリッド距離を計算 → 最も近いタイプを選定
    const userScore = state.scores;

    let bestType = null;
    let bestDistance = Infinity;

    DATA.types.forEach(type => {
      const c = type.scoreCenters;
      let sumSq = 0;
      ["SELF", "ACTIVE", "LOGIC", "OPEN", "COMMIT"].forEach(axis => {
        const diff = (userScore[axis] || 0) - (c[axis] || 0);
        sumSq += diff * diff;
      });
      const dist = Math.sqrt(sumSq);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestType = type;
      }
    });

    // 偏差値の計算: 各軸の合計をベースに+/-変動
    // 全軸合計の最大値は 6軸×3点×30問÷5軸 ≒ 適当に正規化
    const totalScore = userScore.SELF + userScore.ACTIVE + userScore.LOGIC + userScore.OPEN + userScore.COMMIT;
    const maxTotal = 6 * 3 * 5;  // 各カテゴリ最大18点 × 5軸 = 90
    const ratio = totalScore / maxTotal;

    // 基準偏差値にユーザ実スコアからの調整を加える
    const baseDeviation = bestType.deviation;
    const adjustment = (ratio - 0.55) * 20;  // 中央0.55を基準に+/-変動
    let deviation = Math.round(baseDeviation + adjustment);
    deviation = Math.max(25, Math.min(85, deviation));

    state.result = bestType;
    state.deviation = deviation;

    track("diagnosis_complete", {
      type_id: bestType.id,
      type_name: bestType.name,
      deviation: deviation
    });
  }

  // ===== 結果描画 =====
  function renderResult() {
    const r = state.result;
    const c = r.content;

    el.resultTypeName.textContent = r.name;
    el.resultCatch.textContent = c.catch;
    el.resultDescription.textContent = c.description;
    el.resultPattern.textContent = c.pattern;
    el.resultStrength.textContent = c.strength;
    el.resultPartner.textContent = c.partner;

    el.resultImprovements.innerHTML = "";
    c.improvements.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      el.resultImprovements.appendChild(li);
    });

    el.resultActions.innerHTML = "";
    c.actions.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      el.resultActions.appendChild(li);
    });

    // ゲージとカウントアップ
    setTimeout(() => {
      animateScoreCount(state.deviation);
      el.resultGaugeFill.style.width = state.deviation + "%";
      el.resultGaugeMarker.style.left = state.deviation + "%";
    }, 200);

    // OGP画像描画
    window.OgpGenerator.draw(el.ogpCanvas, {
      typeName: r.name,
      catchCopy: c.catch,
      score: state.deviation
    });
  }

  // ===== スコアカウントアップ =====
  function animateScoreCount(target) {
    const duration = 1500;
    const startTime = performance.now();
    const startVal = 0;

    function frame(now) {
      const elapsed = now - startTime;
      const ratio = Math.min(elapsed / duration, 1);
      // ease-out
      const eased = 1 - Math.pow(1 - ratio, 3);
      const value = Math.round(startVal + (target - startVal) * eased);
      el.resultScoreNum.textContent = value;
      if (ratio < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ===== シェア =====
  function shareToX() {
    const r = state.result;
    const shareText = `${r.content.share}\n恋愛偏差値: ${state.deviation}pt\n\n#恋愛タイプ診断`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(SHARE_URL)}`;
    track("share_click", { service: "x", type_id: r.id });
    window.open(url, "_blank", "noopener");
  }

  function shareToLine() {
    const r = state.result;
    const shareText = `${r.content.share}\n恋愛偏差値: ${state.deviation}pt`;
    const url = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(SHARE_URL)}&text=${encodeURIComponent(shareText)}`;
    track("share_click", { service: "line", type_id: r.id });
    window.open(url, "_blank", "noopener");
  }

  // ===== 再診断 =====
  function restart() {
    track("diagnosis_retry");
    showScreen("top");
  }

  // ===== ユーティリティ =====
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ===== 起動 =====
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
