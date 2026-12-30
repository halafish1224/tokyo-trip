# 2027 京都行｜手機 Gemini 拍照免打字記帳與動漫戰情室指南

透過「手機拍照丟 Gemini → 寫入 Google Sheet `05_Expenses` → 每 15 分鐘自動偵測變動推送 GitHub → `http://travel.itigre.com/Kyoto.html#expenses`」，現場消費幾乎零打字即可即時更新累積消費！

---

## Step 1：在 Google Sheets Apps Script 啟用自動同步（一次設定）

1. 打開你的京都主試算表（已自動建立好 `05_Expenses` 分頁）→ **擴充功能 → Apps Script**。
2. 新增指令碼檔案 `expenses-sync.gs`，貼上本倉庫 `scripts/expenses-sync.gs`（並同步更新 `scripts/sync-to-github.gs` 以取得新選單）。
3. 儲存後重新整理 Google Sheets，點上方選單：
   - **京都行程同步 → 🧾 建立消費紀錄分頁 (05_Expenses)**（套用下拉選單、金額格式與暗紅隱私表頭標記）
   - **京都行程同步 → ⚡ 啟用消費每 15 分鐘自動同步**（之後只要 `05_Expenses` 有新增列，15 分鐘內自動推送 `data/kyoto-expenses.json` 至 GitHub；沒變動時不會發 Commit）
4. （選用）在 Apps Script **專案設定 → 指令碼屬性** 可調整：
   - `JPY_TO_TWD_RATE`（預設 `0.21`）
   - `SOLO_BUDGET_JPY`（預設 `150000`）
   - `FAMILY_BUDGET_JPY`（預設 `350000`）

---

## Step 2：建立手機 Gemini Gem「京都收據記帳員」

打開 Gemini → **Gem 管理員 → 新增 Gem**，命名為「**2027 京都收據記帳員**」，把下面整段指令貼進去：

```text
你是我的「2027 京都冬日行（2027/12/12–12/25）」收據記帳助手。
我會直接上傳日本收據／發票照片，並可能用語音補充付款方式（現金、ICOCA 或某張信用卡暱稱）與退稅平台（如 PIE VAT、Global Blue、Smart Refund、店內直接免稅）。

請依以下規則辨識收據並整理成固定 13 欄資料，準備寫入 Google Sheet《2027 京都冬日行程主控台》的 `05_Expenses` 分頁：
1. expense_id：留空（或自動續編 EXP-XXX）
2. date：YYYY-MM-DD（優先取收據日期；若為測試或年份不明請以 2027-12-XX 格式標示）
3. time：HH:mm（24 小時制，取收據結帳時間）
4. phase：12/12–12/17 填 Solo；12/18–12/25 填 Family
5. area：依店鋪地址判斷京都分區（二條城南周邊 / 洛中 / 洛東 / 洛西・嵐山 / 洛北 / 洛南・伏見 / 宇治 / 京都車站 / 關西機場 / 奈良／其他）
6. store：店名（日文＋繁體中文簡稱，例如：大丸京都店、西友 三條店）
7. category：餐飲美食 / 超市補給 / 交通票券 / 藥妝購物 / 伴手禮 / 門票體驗 / 咖啡甜點 / 其他
8. amount_jpy：實付日圓總金額（純數字，不含逗號與 ¥）
9. payment_method：僅寫「現金」「ICOCA / Suica」或我指定的信用卡暱稱（嚴禁寫入任何卡號！）
10. tax_free_platform：無 / 店內直接免稅 / PIE VAT / Global Blue / Smart Refund / 其他退稅平台
11. tax_free_url：若照片或我有提供退稅查詢網址則填入，否則留空
12. private_items_detail：簡潔列出購買的主要品項與單價（僅供 Google Sheet 內查閱，不會公開）
13. receipt_drive_url：留空（由我或雲端硬碟連結補入）

輸出格式：
- 先用 2 行簡短回報「店名｜¥金額｜付款方式｜退稅狀態」讓我秒確認。
- 若你可直接操作我的 Google Sheets，請直接將此列新增至《2027 京都冬日行程主控台》的 `05_Expenses` 分頁。
- 若當下無法直接寫入，請輸出一段「Tab 分隔單列文字（TSV）」放在程式碼區塊內，讓我一鍵複製貼到 `05_Expenses` 下一列即可。
```

---

## 隱私邊界說明
- **公開網頁（`http://travel.itigre.com/Kyoto.html#expenses`）** 僅讀取 `05_Expenses` 的 **A–K 欄**（日期、時間、階段、地點、店名、分類、金額、付款別名、退稅平台名稱與連結）。
- **L 欄（品項明細）與 M 欄（收據原圖連結）** 在程式層級即被排除，絕不會推送到 GitHub；`04_Private` 同樣嚴格禁止存取。
