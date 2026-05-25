/* =========================================================
   OGP 画像生成 (Canvas API)
   ---------------------------------------------------------
   タイプ名・スコア・サービスロゴ入りのシェア画像を生成
   1200x630 (SNS推奨サイズ)
   ========================================================= */

window.OgpGenerator = {

  /**
   * 結果に応じたOGP画像をCanvasに描画する
   * @param {HTMLCanvasElement} canvas
   * @param {Object} result  { typeName, catch, score }
   */
  draw(canvas, result) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;   // 1200
    const H = canvas.height;  // 630

    // ----- 背景グラデーション -----
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#ff6b9d");
    bg.addColorStop(0.5, "#ff4e7d");
    bg.addColorStop(1, "#c44569");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ----- 装飾円 (背景の柔らかな彩り) -----
    this._drawCircle(ctx, W - 80, 80, 200, "rgba(255,255,255,0.08)");
    this._drawCircle(ctx, 100, H - 60, 280, "rgba(255,255,255,0.06)");
    this._drawCircle(ctx, W - 200, H - 100, 150, "rgba(255,255,255,0.05)");

    // ----- 上部ラベル -----
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.font = "500 24px 'Noto Sans JP', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("─ 恋愛タイプ診断 ─", W / 2, 90);

    // ----- 「あなたの恋愛タイプは」 -----
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "500 28px 'Noto Sans JP', sans-serif";
    ctx.fillText("あなたの恋愛タイプは", W / 2, 175);

    // ----- タイプ名 (大きく) -----
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 76px 'Noto Sans JP', sans-serif";
    this._fitText(ctx, result.typeName, W / 2, 270, W - 160, 76);

    // ----- 中央のスコア枠 -----
    const boxX = 280;
    const boxY = 320;
    const boxW = W - 560;
    const boxH = 200;

    this._roundRect(ctx, boxX, boxY, boxW, boxH, 24);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fill();

    // スコアラベル
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "500 22px 'Noto Sans JP', sans-serif";
    ctx.fillText("恋愛偏差値", W / 2, boxY + 50);

    // スコア値
    ctx.fillStyle = "#fff5b0";
    ctx.font = "900 110px 'Noto Sans JP', sans-serif";
    const scoreText = String(result.score);
    ctx.fillText(scoreText, W / 2 - 18, boxY + 160);

    // pt
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "700 32px 'Noto Sans JP', sans-serif";
    const textW = ctx.measureText(scoreText).width;
    ctx.textAlign = "left";
    ctx.fillText(" pt", W / 2 + textW / 2 - 18, boxY + 160);
    ctx.textAlign = "center";

    // ----- キャッチコピー -----
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "500 22px 'Noto Sans JP', sans-serif";
    this._wrapText(ctx, result.catchCopy, W / 2, 560, W - 200, 30, 1);

    // ----- フッター -----
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "500 18px 'Noto Sans JP', sans-serif";
    ctx.fillText("恋愛タイプ診断", W / 2, H - 30);
  },

  /**
   * CanvasをBlob URLに変換する
   */
  toDataUrl(canvas) {
    return canvas.toDataURL("image/png");
  },

  // ===== ヘルパー =====
  _drawCircle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  },

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  },

  _fitText(ctx, text, x, y, maxWidth, baseSize) {
    let size = baseSize;
    ctx.font = `900 ${size}px 'Noto Sans JP', sans-serif`;
    while (ctx.measureText(text).width > maxWidth && size > 32) {
      size -= 4;
      ctx.font = `900 ${size}px 'Noto Sans JP', sans-serif`;
    }
    ctx.fillText(text, x, y);
  },

  _wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = text.split("");
    let line = "";
    let lines = [];
    for (let i = 0; i < chars.length; i++) {
      const testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = chars[i];
        if (lines.length >= maxLines) break;
      } else {
        line = testLine;
      }
    }
    if (lines.length < maxLines) lines.push(line);

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineHeight);
    }
  }
};
