/**
 * 2027 京都冬日行程｜模組 5：即時消費紀錄與自動推送 GitHub（expenses-sync.gs）
 *
 * 設計目標：
 * - 支援手機 Gemini 拍照辨識寫入 `05_Expenses`、手動補記、或 Google Form 寫入。
 * - 提供每 15 分鐘自動掃描 `05_Expenses` 變動（Hash 比對）的智慧觸發器：有新消費才推送
 *   `data/kyoto-expenses.json` 至 GitHub，沒變動不發無意義 Commit。
 * - 嚴格隱私隔離：
 *   1. 絕對不讀取 `04_Private` 分頁。
 *   2. `05_Expenses` 中的 `private_items_detail`（明細品項）與 `receipt_drive_url`（收據原圖連結）
 *      僅留存於 Google Sheet 內部查閱，絕對不輸出至公開的 `data/kyoto-expenses.json`。
 *
 * 選用 Script Properties（專案設定 → 指令碼屬性）：
 * - GITHUB_EXPENSES_PATH : 預設 data/kyoto-expenses.json
 * - JPY_TO_TWD_RATE      : 預設 0.21
 * - SOLO_BUDGET_JPY      : 預設 150000
 * - FAMILY_BUDGET_JPY    : 預設 350000
 */

var EXP_CFG_ = {
  SHEET_NAME: '05_Expenses',
  FORBIDDEN_SHEETS: ['04_Private'],
  DEFAULT_PATH: 'data/kyoto-expenses.json',
  DEFAULT_RATE: 0.21,
  DEFAULT_SOLO_BUDGET: 150000,
  DEFAULT_FAMILY_BUDGET: 350000,
  START_DATE: '2027-12-12',
  PROP_LAST_HASH: 'KYOTO_EXPENSES_LAST_HASH',
  HEADERS: [
    'expense_id',           // A: EXP-001（留空會自動補）
    'date',                 // B: YYYY-MM-DD（如 2027-12-18）
    'time',                 // C: HH:mm（如 14:25）
    'phase',                // D: Solo / Family（留空依日期自動判斷）
    'area',                 // E: 地點／區域（洛中、洛東、嵐山、京都車站、宇治…）
    'store',                // F: 店名
    'category',             // G: 分類（餐飲美食、超市補給、交通票券、藥妝購物、伴手禮、門票體驗、其他）
    'amount_jpy',           // H: 日圓金額（數字）
    'payment_method',       // I: 現金或信用卡別名（絕不填卡號）
    'tax_free_platform',    // J: 退稅平台名稱（無 / 店內直接免稅 / PIE VAT / Global Blue / Smart Refund / 其他）
    'tax_free_url',         // K: 退稅平台查詢連結（選填）
    'private_items_detail', // L: 【僅限 Sheet 內查閱，絕不公開】購買品項明細
    'receipt_drive_url',    // M: 【僅限 Sheet 內查閱，絕不公開】收據照片 Google Drive 連結
  ],
  OPTIONS: {
    PHASES: ['Solo', 'Family'],
    AREAS: ['二條城南周邊', '洛中', '洛東', '洛西・嵐山', '洛北', '洛南・伏見', '宇治', '京都車站', '關西機場', '奈良／其他'],
    CATEGORIES: ['餐飲美食', '超市補給', '交通票券', '藥妝購物', '伴手禮', '門票體驗', '咖啡甜點', '其他'],
    PAYMENTS: ['現金', 'ICOCA / Suica', '信用卡 A（請改暱稱）', '信用卡 B（請改暱稱）'],
    TAX_PLATFORMS: ['無', '店內直接免稅', 'PIE VAT', 'Global Blue', 'Smart Refund', '其他退稅平台'],
  },
};

/**
 * 一鍵建立並格式化 05_Expenses 分頁（保留既有資料）
 */
function setupExpensesSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EXP_CFG_.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(EXP_CFG_.SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, EXP_CFG_.HEADERS.length).setValues([EXP_CFG_.HEADERS]);
  }

  sheet.setFrozenRows(1);
  sheet.setTabColor('#D97706');

  // 公開摘要欄位（A-K）使用墨綠底；僅限內部查閱欄位（L-M）使用暗紅底提醒
  sheet
    .getRange(1, 1, 1, 11)
    .setBackground('#173E32')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet
    .getRange(1, 12, 1, 2)
    .setBackground('#8B1E24')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 34);
  sheet
    .getRange(1, 12)
    .setNote('🔒 隱私欄位：L 欄（品項明細）與 M 欄（收據原圖連結）絕不會輸出至 GitHub 公開網頁。');

  var widths = [95, 105, 70, 80, 115, 200, 105, 105, 145, 130, 210, 260, 220];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }

  var maxRows = Math.max(sheet.getMaxRows() - 1, 300);
  expDropdown_(sheet.getRange(2, 4, maxRows, 1), EXP_CFG_.OPTIONS.PHASES, true);
  expDropdown_(sheet.getRange(2, 5, maxRows, 1), EXP_CFG_.OPTIONS.AREAS, true);
  expDropdown_(sheet.getRange(2, 7, maxRows, 1), EXP_CFG_.OPTIONS.CATEGORIES, true);
  expDropdown_(sheet.getRange(2, 9, maxRows, 1), EXP_CFG_.OPTIONS.PAYMENTS, true);
  expDropdown_(sheet.getRange(2, 10, maxRows, 1), EXP_CFG_.OPTIONS.TAX_PLATFORMS, true);

  // 金額欄套用日圓千分位格式
  sheet.getRange(2, 8, maxRows, 1).setNumberFormat('#,##0');

  expAlert_(
    '05_Expenses 設定完成',
    '✅ 已建立／更新 05_Expenses 分頁！\n\n• A–K 欄：公開摘要（同步至 Kyoto.html 動漫消費戰情室）\n• L–M 欄（暗紅表頭）：細節品項與收據原圖（僅限 Google Sheet 內查閱，絕不公開）'
  );
}

/**
 * 啟用每 15 分鐘自動偵測變動並同步至 GitHub 的排程觸發器
 */
function enableExpensesAutoSync() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'autoSyncExpensesIfChanged') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('autoSyncExpensesIfChanged').timeBased().everyMinutes(15).create();
  expAlert_(
    '自動同步已啟用',
    '⚡ 已開啟每 15 分鐘智慧偵測！\n\n只要手機 Gemini 或你更新了 05_Expenses，系統會自動把公開摘要推送至 GitHub 更新 Kyoto.html；沒變動時不會發送 Commit。'
  );
}

/**
 * 排程觸發器呼叫：只在資料內容 Hash 改變時才推送 GitHub
 */
function autoSyncExpensesIfChanged() {
  syncExpensesToGitHub_(false);
}

/**
 * 手動一鍵強制同步消費紀錄至 GitHub
 */
function syncExpensesToGitHubNow() {
  syncExpensesToGitHub_(true);
}

/**
 * 核心同步流程（嚴格隔離 L/M 私人欄位與 04_Private）
 */
function syncExpensesToGitHub_(forcePush) {
  var cfg = readExpensesConfig_();
  if (!cfg.token || !cfg.owner || !cfg.repo) {
    if (forcePush) {
      expAlert_(
        '尚未完成 GitHub 設定',
        '請先於 Apps Script「專案設定 → 指令碼屬性」設定 GITHUB_TOKEN、GITHUB_OWNER、GITHUB_REPO。'
      );
    }
    return;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(EXP_CFG_.SHEET_NAME);
  if (!sheet) {
    if (forcePush) expAlert_('找不到 05_Expenses', '請先執行「建立消費紀錄分頁 (05_Expenses)」。');
    return;
  }

  var payload = buildExpensesPayload_(sheet, cfg);
  var hashSource = JSON.stringify({
    items: payload.items,
    rate: payload.meta.jpy_to_twd_rate,
    budgets: payload.meta.budgets_jpy,
  });
  var curHash = Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, hashSource, Utilities.Charset.UTF_8)
  );

  var props = PropertiesService.getScriptProperties();
  var lastHash = props.getProperty(EXP_CFG_.PROP_LAST_HASH) || '';
  if (!forcePush && curHash === lastHash) {
    Logger.log('05_Expenses 無變動，略過本次 GitHub 同步。');
    return;
  }

  var jsonString = JSON.stringify(payload, null, 2) + '\n';
  var result = pushExpensesFileToGitHub_(cfg, jsonString, payload.meta.updated_at_display);
  props.setProperty(EXP_CFG_.PROP_LAST_HASH, curHash);

  var msg = [
    '🪙 消費戰情室同步成功！',
    '',
    '• 同步筆數：' + payload.items.length + ' 筆',
    '• 累積總額：¥' + payload.summary.total_jpy.toLocaleString() + '（約 NT$' + payload.summary.total_twd.toLocaleString() + '）',
    '• Commit SHA：' + result.commitSha.substring(0, 7),
    '• 隱私檢查：已排除 L/M 細節與收據原圖，未讀取 04_Private。',
  ].join('\n');

  Logger.log(msg);
  if (forcePush) expAlert_('同步成功', msg);
}

/**
 * 讀取 05_Expenses（僅取 A–K 公開欄位）並彙整每日、卡別與累積統計
 */
function buildExpensesPayload_(sheet, cfg) {
  var lastRow = sheet.getLastRow();
  var items = [];
  var totalJpy = 0;
  var soloJpy = 0;
  var familyJpy = 0;
  var byPayment = {};
  var byDayMap = {};

  if (lastRow >= 2) {
    // 僅讀取 A–K（前 11 欄），程式碼層級完全不取 L 欄（明細）與 M 欄（收據原圖）
    var values = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      var store = expStr_(r[5]);
      var amount = Number(String(r[7] == null ? '' : r[7]).replace(/[,¥￥\s]/g, ''));
      if (!store || isNaN(amount) || amount <= 0) continue;

      var expId = expStr_(r[0]) || 'EXP-' + expPad_(i + 1, 3);
      var dateStr = expFormatDate_(r[1]);
      var timeStr = expFormatTime_(r[2]);
      var dayNum = computeKyotoDay_(dateStr);
      var phase = expStr_(r[3]) || (dayNum && dayNum <= 6 ? 'Solo' : 'Family');
      var area = expStr_(r[4]) || '洛中';
      var category = expStr_(r[6]) || '其他';
      var payment = expStr_(r[8]) || '現金';
      var taxPlatform = expStr_(r[9]);
      if (taxPlatform === '無') taxPlatform = '';
      var taxUrl = expSafeUrl_(r[10]);
      var amountTwd = Math.round(amount * cfg.rate);

      var obj = {
        id: expId,
        day: dayNum,
        date: dateStr,
        time: timeStr,
        phase: phase,
        area: area,
        store: store,
        category: category,
        amount_jpy: Math.round(amount),
        amount_twd: amountTwd,
        payment_method: payment,
        tax_free_platform: taxPlatform,
        tax_free_url: taxUrl,
      };
      items.push(obj);

      totalJpy += obj.amount_jpy;
      if (phase === 'Solo') soloJpy += obj.amount_jpy;
      else familyJpy += obj.amount_jpy;

      byPayment[payment] = (byPayment[payment] || 0) + obj.amount_jpy;

      var dayKey = dateStr || '未指定日期';
      if (!byDayMap[dayKey]) {
        byDayMap[dayKey] = { day: dayNum, date: dateStr, phase: phase, total_jpy: 0, count: 0 };
      }
      byDayMap[dayKey].total_jpy += obj.amount_jpy;
      byDayMap[dayKey].count += 1;
    }
  }

  // 依日期時間新到舊排序（方便即時顯示最新一筆）
  items.sort(function (a, b) {
    var ka = (a.date || '') + ' ' + (a.time || '');
    var kb = (b.date || '') + ' ' + (b.time || '');
    return kb.localeCompare(ka);
  });

  var dailyTotals = Object.keys(byDayMap)
    .sort()
    .map(function (k) {
      var d = byDayMap[k];
      d.total_twd = Math.round(d.total_jpy * cfg.rate);
      return d;
    });

  var paymentBreakdown = Object.keys(byPayment)
    .map(function (k) {
      return {
        method: k,
        total_jpy: byPayment[k],
        total_twd: Math.round(byPayment[k] * cfg.rate),
      };
    })
    .sort(function (a, b) {
      return b.total_jpy - a.total_jpy;
    });

  var now = new Date();
  return {
    meta: {
      updated_at: now.toISOString(),
      updated_at_display: Utilities.formatDate(now, 'Asia/Taipei', 'yyyy-MM-dd HH:mm') + ' (UTC+8)',
      jpy_to_twd_rate: cfg.rate,
      budgets_jpy: {
        solo: cfg.soloBudget,
        family: cfg.familyBudget,
        total: cfg.soloBudget + cfg.familyBudget,
      },
      privacy_note: '公開網頁僅呈現消費摘要與累積統計；詳細購買品項與收據原圖僅留存於私人 Google Sheet 05_Expenses。',
    },
    summary: {
      count: items.length,
      total_jpy: totalJpy,
      total_twd: Math.round(totalJpy * cfg.rate),
      solo_jpy: soloJpy,
      family_jpy: familyJpy,
      latest_item: items.length > 0 ? items[0] : null,
      daily_totals: dailyTotals,
      by_payment: paymentBreakdown,
    },
    items: items,
  };
}

function pushExpensesFileToGitHub_(cfg, utf8Content, displayTime) {
  var encodedPath = cfg.filePath
    .split('/')
    .map(function (seg) {
      return encodeURIComponent(seg);
    })
    .join('/');

  var apiBase =
    'https://api.github.com/repos/' +
    encodeURIComponent(cfg.owner) +
    '/' +
    encodeURIComponent(cfg.repo) +
    '/contents/' +
    encodedPath;

  var headers = {
    Authorization: 'Bearer ' + cfg.token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  var existingSha = null;
  var getResp = UrlFetchApp.fetch(apiBase + '?ref=' + encodeURIComponent(cfg.branch), {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true,
  });
  if (getResp.getResponseCode() === 200) {
    existingSha = JSON.parse(getResp.getContentText()).sha || null;
  } else if (getResp.getResponseCode() !== 404) {
    throw new Error('讀取 GitHub 消費檔失敗（HTTP ' + getResp.getResponseCode() + '）');
  }

  var body = {
    message: 'chore(kyoto): sync live expenses (' + displayTime + ')',
    content: Utilities.base64Encode(
      Utilities.newBlob(utf8Content, 'application/json', 'kyoto-expenses.json').getBytes()
    ),
    branch: cfg.branch,
  };
  if (existingSha) body.sha = existingSha;

  var putResp = UrlFetchApp.fetch(apiBase, {
    method: 'put',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });
  if (putResp.getResponseCode() !== 200 && putResp.getResponseCode() !== 201) {
    throw new Error('推送消費 JSON 失敗（HTTP ' + putResp.getResponseCode() + '）：' + putResp.getContentText());
  }
  var putData = JSON.parse(putResp.getContentText());
  return { commitSha: (putData.commit && putData.commit.sha) || '' };
}

function readExpensesConfig_() {
  var props = PropertiesService.getScriptProperties();
  var rate = parseFloat(props.getProperty('JPY_TO_TWD_RATE'));
  var soloB = parseInt(props.getProperty('SOLO_BUDGET_JPY'), 10);
  var famB = parseInt(props.getProperty('FAMILY_BUDGET_JPY'), 10);
  return {
    token: expStr_(props.getProperty('GITHUB_TOKEN')),
    owner: expStr_(props.getProperty('GITHUB_OWNER')),
    repo: expStr_(props.getProperty('GITHUB_REPO')),
    branch: expStr_(props.getProperty('GITHUB_BRANCH')) || 'main',
    filePath: expStr_(props.getProperty('GITHUB_EXPENSES_PATH')) || EXP_CFG_.DEFAULT_PATH,
    rate: !isNaN(rate) && rate > 0 ? rate : EXP_CFG_.DEFAULT_RATE,
    soloBudget: !isNaN(soloB) && soloB > 0 ? soloB : EXP_CFG_.DEFAULT_SOLO_BUDGET,
    familyBudget: !isNaN(famB) && famB > 0 ? famB : EXP_CFG_.DEFAULT_FAMILY_BUDGET,
  };
}

function computeKyotoDay_(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  var start = new Date(EXP_CFG_.START_DATE + 'T00:00:00');
  var cur = new Date(dateStr + 'T00:00:00');
  var diff = Math.round((cur.getTime() - start.getTime()) / 86400000) + 1;
  return diff >= 1 && diff <= 14 ? diff : null;
}

function expFormatDate_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Taipei', 'yyyy-MM-dd');
  }
  return expStr_(val);
}

function expFormatTime_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Taipei', 'HH:mm');
  }
  return expStr_(val);
}

function expDropdown_(range, values, allowInvalid) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(Boolean(allowInvalid))
    .build();
  range.setDataValidation(rule);
}

function expSafeUrl_(u) {
  var s = expStr_(u);
  return /^https?:\/\//i.test(s) ? s : '';
}

function expStr_(v) {
  return String(v == null ? '' : v).trim();
}

function expPad_(n, w) {
  var s = String(n);
  while (s.length < w) s = '0' + s;
  return s;
}

function expAlert_(title, msg) {
  try {
    SpreadsheetApp.getUi().alert(title, msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(title + ': ' + msg);
  }
}
