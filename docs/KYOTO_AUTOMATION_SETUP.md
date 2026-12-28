# 2027 京都冬日行程｜全自動化資料管線設定手冊

本文件提供從零啟動「Google Form → Google Sheets（＋NotebookLM 匯入）→ GitHub JSON → `http://travel.itigre.com/Kyoto.html`」的完整操作清單。

---

## 系統架構一覽

```text
手機靈感 (Google Form) ──▶ 01_Inbox ──(人工整理)──▶ 02_Spots_DB ◀── Raw_NotebookLM (模組 2 去重匯入)
                                                         │
                                                    (XLOOKUP)
                                                         ▼
[機密隔離] 04_Private (絕不讀取)                    03_Itinerary
                                                         │
                                             (模組 3 一鍵同步 API)
                                                         ▼
                                    GitHub: data/kyoto-data.json
                                                         │
                                                         ▼
                                    http://travel.itigre.com/Kyoto.html (含 localStorage 離線快取)
```

---

## Step 1：建立試算表並貼上 Apps Script

1. 開啟 [Google Sheets](https://sheets.google.com)，建立一份新的空白試算表，命名為例如 `2027 京都冬日行程主控台`。
2. 點選上方選單 **擴充功能 → Apps Script**，開啟指令碼編輯器。
3. 在左側「檔案」區新增 3 個指令碼檔案（可先刪除原本空的 `程式碼.gs`，或直接改名）：
   - `setup-sheets.gs`：貼上本倉庫 `scripts/setup-sheets.gs` 內容
   - `import-notebooklm.gs`：貼上本倉庫 `scripts/import-notebooklm.gs` 內容
   - `sync-to-github.gs`：貼上本倉庫 `scripts/sync-to-github.gs` 內容
4. 按 `Ctrl + S`（macOS 為 `Cmd + S`）儲存專案。

> [!TIP]
> 三支腳本的內部常數皆已做好命名空間前綴（`SETUP_CFG_`、`NBLM_CFG_`、`SYNC_CFG_`），放進同一個 Apps Script 專案完全不會發生變數衝突。

---

## Step 2：執行一鍵初始化（建立 4 個分頁與 Google Form）

1. 在 Apps Script 編輯器上方函式下拉選單選擇 **`setupKyotoWorkbook`**，點擊 **執行**。
2. 首次執行會跳出 Google 權限授權視窗：
   - 點選 **審查權限** → 選擇你的 Google 帳號 → 點擊 **進階** → **前往「專案名稱」（不安全）** → **允許**。
3. 執行完成後，回到 Google Sheets 即可看到 4 個分頁與自動設定：
   - `01_Inbox`：已自動建立並綁定一份極簡 **Google Form**（名稱或網址、適用階段、分類、備註）。
   - `02_Spots_DB`：11 欄景點總表，已套用下拉選單與「需預約（紅）／12 月注意（黃）／淘汰（灰刪除線）」條件格式。
   - `03_Itinerary`：預填 14 天骨架（Day 1–6 為 `Solo`、Day 7–14 為 `Family`），輸入 `spot_id` 即透過 `XLOOKUP` 自動帶入名稱、區域、地圖連結、預約與 12 月提醒。
   - `04_Private`：紅色分頁標籤，專門存放訂房代號、票券憑證與緊急聯絡資訊。
4. 記錄彈窗或 Apps Script 執行記錄中的 **Google Form 填寫連結**，可直接在手機瀏覽器「加入主畫面」，平常滑到京都好店就能 5 秒鐘丟進 `01_Inbox`。

---

## Step 3：申請最小權限 GitHub Token（Fine-grained PAT）

為了安全起見，**不要**使用權限過大的 Classic Token，請使用 Fine-grained Personal Access Token：

1. 前往 GitHub：**Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**。
2. 設定內容：
   - **Token name**：`kyoto-sheets-sync`
   - **Expiration**：建議 1 年（涵蓋至 2027 年底旅程結束）
   - **Repository access**：選 **Only select repositories** → 只勾選 `tokyo-trip`（即 `travel.itigre.com` 對應倉庫）
   - **Repository permissions**：僅將 **Contents** 設為 **Read and write**（其他權限全部保持 No access）
3. 點擊 **Generate token** 並複製產生的 `github_pat_...` 字串（此畫面關閉後將無法再次檢視）。

---

## Step 4：設定 Script Properties（絕不寫死 Token）

1. 回到 Apps Script 編輯器，點擊左側齒輪圖示 **專案設定（Project Settings）**。
2. 捲動到最下方 **指令碼屬性（Script Properties）**，點擊 **新增指令碼屬性**，依序填入：

| 屬性名稱 | 必填 | 範例值 / 說明 |
| :--- | :---: | :--- |
| `GITHUB_TOKEN` | 是 | 剛複製的 `github_pat_...` |
| `GITHUB_OWNER` | 是 | `halafish1224` |
| `GITHUB_REPO` | 是 | `tokyo-trip` |
| `GITHUB_BRANCH` | 否 | 預設 `main` |
| `GITHUB_FILE_PATH` | 否 | 預設 `data/kyoto-data.json` |
| `BASE_HOTEL_NAME` | 否 | 預設 `京都二條城南`（可隨時修改） |
| `BASE_HOTEL_AREA` | 否 | 預設 `洛中` |
| `BASE_HOTEL_NOTE` | 否 | 預設 `近地鐵二條城前站／烏丸御池站，往返京都各區便利` |

3. 點擊 **儲存指令碼屬性**。
4. 重新整理你的 Google Sheets 網頁，上方工具列就會出現自訂選單 **「京都行程同步」**。
5. 先點擊 **京都行程同步 → 🔍 檢查 GitHub 同步設定**，確認所有必填項目顯示已設定（畫面不會印出 Token 明文）。

---

## Step 5：從 NotebookLM 匯入資料表（選用日常流程）

1. 在 NotebookLM Studio 產出「資料表」並點選匯出至 Google Sheets。
2. 在匯出的分頁標籤上按右鍵 → **複製到 → 現有的試算表** → 選擇你的京都主控台試算表。
3. 將複製進來的分頁重新命名為 **`Raw_NotebookLM`**。
4. 點選上方選單 **京都行程同步 → 📥 匯入 NotebookLM 資料表（Raw_NotebookLM）**。
5. 腳本會自動：
   - 模糊對應常見中英文表頭（名稱/景點/Name、區域/Area、預約/Booking、12月/冬季/Notice、地圖/Maps 等）
   - 依據 `name` 與 `maps_url` 自動去重
   - 續編 `KYO-001` 流水號，並將未分類項目預設標記為 `待審核`

---

## Step 6：一鍵同步至 GitHub 與驗證

1. 在 `02_Spots_DB` 整理好景點並於 `03_Itinerary` 填入 `spot_id` 後，點選上方選單 **京都行程同步 → 🚀 一鍵同步行程至 GitHub**。
2. 同步成功後會顯示：
   - 匯出的景點數（自動排除 `status = 淘汰`）與行程天數
   - 產生的 GitHub Commit SHA
   - 隱私隔離確認訊息（`04_Private` 絕對不會被讀取或輸出）
3. 等待約 30–60 秒讓 GitHub Pages 完成自動部署，即可於手機或電腦開啟：
   - `http://travel.itigre.com/Kyoto.html`
4. 確認網頁上方狀態列顯示最新的「最後同步時間」，即代表 JSON 已寫入本機 `localStorage`，即使在日本地鐵或離線環境中也能完整查閱。

---

## 疑難排解

- **看不到「京都行程同步」選單**：重新整理 Google Sheets 頁面，等待約 3–5 秒待 `onOpen()` 載入完成。
- **同步時回報 HTTP 401 / 403**：檢查 `GITHUB_TOKEN` 是否過期，或 Fine-grained PAT 是否已授予目標 repo 的 `Contents: Read and write` 權限。
- **同步時回報 HTTP 404**：檢查 `GITHUB_OWNER`、`GITHUB_REPO`、`GITHUB_BRANCH` 拼字是否完全正確。
- **前端仍顯示舊資料**：點擊網頁上方的 **🔄 重新同步** 按鈕強制抓取最新版 `data/kyoto-data.json`。
