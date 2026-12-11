# 霽色畫室 After Rain Studio

網址：https://patty3190.github.io/colorful_art/（英文版：網址後面加 `?lang=en`）

## 檔案
- `docs/index.html` 頁面內容（中文寫在標籤裡，英文寫在 `data-en="..."`）
- `docs/style.css` 樣式
- `docs/main.js` 生成式畫作、動畫、課程輪播、表單
- `docs/i18n.js` 中英文切換
- `docs/favicon.svg` Logo 圖案（瀏覽器分頁小圖示）

## 更新網站
網站由 GitHub Pages 直接發佈 `main` 分支的 `docs` 資料夾。改完檔案後：

```bash
git add -A && git commit -m "更新網站" && git push
```

推上去後約 1 分鐘網站就會更新。

## 作品圖
- `docs/works/*.jpg` 是作品區的範例畫作（程式繪製的油畫、水彩、炭筆風格），換成真實作品照片時，直接用同檔名覆蓋即可。
- `tools/art.js` 是產生這些範例畫的程式，網站本身不會載入它。
