/**
 * 2027 京都冬日行程｜模組 3：Google Sheets 一鍵同步至 GitHub
 *
 * 安全性與隱私隔離（依 META-01 ~ META-04）：
 * - 白名單嚴格限制僅讀取 `02_Spots_DB`（過濾掉 status = 淘汰）與 `03_Itinerary`。
 * - 絕對禁止讀取或輸出 `04_Private` 分頁。
 * - GitHub PAT、Owner、Repo、Branch 一律從 Script Properties 讀取，絕不寫死在程式碼中。
 *
 * 必要 Script Properties（專案設定 → 指令碼屬性）：
 * - GITHUB_TOKEN      : GitHub Fine-grained PAT（僅需目標 repo 的 Contents: Read & write 權限）
 * - GITHUB_OWNER      : 例如 halafish1224
 * - GITHUB_REPO       : 例如 tokyo-trip
 *
 * 選用 Script Properties：
 * - GITHUB_BRANCH     : 預設 main
 * - GITHUB_FILE_PATH  : 預設 data/kyoto-data.json
 * - BASE_HOTEL_NAME   : 預設 東橫INN 京都二條城南
 * - BASE_HOTEL_AREA   : 預設 京都市中京區堀川通三條下る橋浦町223
 * - BASE_HOTEL_NOTE   : 預設 100% 大眾運輸基地：門口市巴士 9/12 號、步行 6 分東西線二條城前、步行 8 分 207 號、步行 11 分嵐電四條大宮
 */

var SYNC_CFG_ = {
  ALLOWED_SHEETS: ['02_Spots_DB', '03_Itinerary'],
  FORBIDDEN_SHEETS: ['04_Private'],
  SPOTS_SHEET: '02_Spots_DB',
  ITINERARY_SHEET: '03_Itinerary',
  DEFAULT_BRANCH: 'main',
  DEFAULT_FILE_PATH: 'data/kyoto-data.json',
  DEFAULT_BASE_HOTEL: {
    name: '東橫INN 京都二條城南',
    area: '洛中・二條城南',
    address: '京都市中京區堀川通三條下る橋浦町223',
    note: '100% 大眾運輸基地｜Check-in 15:00 / Check-out 10:00',
    maps_url: 'https://www.google.com/maps/place//data=!4m2!3m1!1s0x600109480e1ec549:0x145dfde2def7ccaa',
    transit_hubs: [
      { label: '市巴士 9 / 12 號', detail: '堀川三條站（步行 1–2 分）' },
      { label: '地下鐵東西線', detail: '二條城前站（步行 6 分）' },
      { label: '市巴士 207 號', detail: '四條堀川站（步行 8 分）' },
      { label: '嵐電起點站', detail: '四條大宮站（步行 11 分）' },
    ],
  },
  PACE_PROFILES: {
    solo: {
      label: '獨旅高步數模式',
      days: 'Day 1–6 (12/12–12/17)',
      steps: '20,000–30,000 步／日',
      summary: '100% 大眾運輸＋安全平緩路線徒步縱走（不排危險山徑／結冰溪谷），深入洛北名園、哲學之道、下醍醐疏水與糺之森。',
    },
    family: {
      label: '家族輕鬆模式',
      days: 'Day 7–14 (12/18–12/25)',
      steps: '10,000–14,000 步／日',
      summary: '直達公車與單線軌道優先、全程平緩安全少爬坡，涵蓋二條城、清水寺、嵐電嵐山、12/21 東寺終い弘法、金閣寺與伏見宇治。',
    },
  },
  WEEKDAYS_ZH: ['日', '一', '二', '三', '四', '五', '六'],
};

/**
 * 開啟試算表時自動建立上方自訂選單「京都行程同步」
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('京都行程同步')
    .addItem('✅ 核准轉移 AI_WORK (READY → 主表)', 'promoteReadyToMaster')
    .addItem('🚀 一鍵同步行程至 GitHub', 'syncKyotoToGitHub')
    .addSeparator()
    .addItem('🪙 立即同步消費戰情室 (05_Expenses)', 'syncExpensesToGitHubNow')
    .addItem('⚡ 啟用消費每 15 分鐘自動同步', 'enableExpensesAutoSync')
    .addItem('🧾 建立消費紀錄分頁 (05_Expenses)', 'setupExpensesSheet')
    .addSeparator()
    .addItem('📥 匯入 NotebookLM 資料表（Raw_NotebookLM）', 'importNotebookLMToSpotsDB')
    .addItem('🛠️ 初始化試算表與表單（首次設定）', 'setupKyotoWorkbook')
    .addItem('🔍 檢查 GitHub 同步設定', 'checkKyotoSyncConfig')
    .addToUi();
}

/**
 * 檢查 Script Properties 設定狀態（絕不顯示 Token 明文）
 */
function checkKyotoSyncConfig() {
  var cfg = readSyncConfig_();
  var lines = [
    '🔍 GitHub 同步設定狀態：',
    '',
    '• GITHUB_TOKEN：' + (cfg.token ? '已設定（長度 ' + cfg.token.length + '）' : '❌ 尚未設定'),
    '• GITHUB_OWNER：' + (cfg.owner || '❌ 尚未設定'),
    '• GITHUB_REPO：' + (cfg.repo || '❌ 尚未設定'),
    '• GITHUB_BRANCH：' + cfg.branch,
    '• GITHUB_FILE_PATH：' + cfg.filePath,
    '• 基地住宿：' + cfg.baseHotel.name + '（' + cfg.baseHotel.area + '）',
    '',
    '🔒 隱私隔離白名單：僅讀取 ' + SYNC_CFG_.ALLOWED_SHEETS.join(', '),
    '🚫 嚴格禁止讀取：' + SYNC_CFG_.FORBIDDEN_SHEETS.join(', '),
  ];
  syncAlert_('同步設定檢查', lines.join('\n'));
}

/**
 * 一鍵同步 02_Spots_DB 與 03_Itinerary 至 GitHub JSON 檔
 */
function syncKyotoToGitHub() {
  var cfg = readSyncConfig_();
  if (!cfg.token || !cfg.owner || !cfg.repo) {
    syncAlert_(
      '尚未完成 GitHub 設定',
      '請至 Apps Script「專案設定 → 指令碼屬性」補齊：GITHUB_TOKEN、GITHUB_OWNER、GITHUB_REPO。'
    );
    return;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var payload = buildKyotoJsonPayload_(ss, cfg);
  var jsonString = JSON.stringify(payload, null, 2) + '\n';

  var result = pushFileToGitHub_(cfg, jsonString, payload.meta.updated_at_display);

  var msg = [
    '✅ 已成功同步至 GitHub！',
    '',
    '• 目標檔案：' + cfg.owner + '/' + cfg.repo + ' (' + cfg.branch + ') → ' + cfg.filePath,
    '• 匯出景點數：' + payload.spots.length + ' 筆（已排除「淘汰」項目）',
    '• 匯出周邊超市速查：' + payload.supermarkets.length + ' 筆',
    '• 匯出行程天數：' + payload.itinerary.length + ' 天',
    '• 同步時間：' + payload.meta.updated_at_display,
    '• Commit SHA：' + result.commitSha.substring(0, 7),
    '',
    '🔒 已通過隱私隔離檢查：未讀取 04_Private。',
  ].join('\n');

  Logger.log(msg);
  syncAlert_('同步成功', msg);
}

/**
 * 嚴格白名單分頁存取守衛：禁止讀取 04_Private 或任何非白名單分頁
 */
function getAllowedSheet_(ss, sheetName) {
  if (SYNC_CFG_.FORBIDDEN_SHEETS.indexOf(sheetName) !== -1) {
    throw new Error('安全攔截：禁止讀取機密分頁 ' + sheetName);
  }
  if (SYNC_CFG_.ALLOWED_SHEETS.indexOf(sheetName) === -1) {
    throw new Error('安全攔截：分頁 ' + sheetName + ' 不在匯出白名單內');
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error('找不到分頁：' + sheetName + '，請先執行初始化腳本。');
  }
  return sheet;
}

/**
 * 組合輸出 JSON 結構（含 supermarkets 速查陣列與全大眾運輸欄位）
 */
function buildKyotoJsonPayload_(ss, cfg) {
  var spotsSheet = getAllowedSheet_(ss, SYNC_CFG_.SPOTS_SHEET);
  var itinSheet = getAllowedSheet_(ss, SYNC_CFG_.ITINERARY_SHEET);

  var spotsValues = spotsSheet.getDataRange().getValues();
  var spots = [];
  var supermarkets = [];
  var spotsById = {};

  for (var i = 1; i < spotsValues.length; i++) {
    var r = spotsValues[i];
    var id = str_(r[0]);
    var name = str_(r[4]);
    var status = str_(r[9]) || '待審核';

    if (!name || status === '淘汰') continue;

    var category = str_(r[3]) || '其他';
    var notesRaw = str_(r[10]);
    var parsed = parseStructuredNotes_(notesRaw);

    var spotObj = {
      id: id,
      phase: str_(r[1]) || 'Both',
      area: str_(r[2]) || '洛中',
      category: category,
      name: name,
      booking_req: str_(r[5]) || '免預約',
      dec_notice: str_(r[6]),
      maps_url: str_(r[7]),
      source_url: str_(r[8]),
      status: status,
      notes: parsed.tips || notesRaw,
      walking_load: parsed.walking_load,
      opening_hours: parsed.opening_hours,
      route_or_access: parsed.route_or_access,
    };

    spots.push(spotObj);
    if (id) spotsById[id] = spotObj;

    if (category.indexOf('超市') !== -1) {
      supermarkets.push({
        id: id,
        name: name,
        area: spotObj.area,
        access: parsed.route_or_access || '',
        walk_time: parsed.walking_load || '',
        hours: parsed.opening_hours || '',
        dec_notice: spotObj.dec_notice,
        tips: parsed.tips || notesRaw,
        maps_url: spotObj.maps_url,
        late_night: /24小時|24:00|01:00|凌晨|深夜/.test(parsed.opening_hours + ' ' + name),
      });
    }
  }

  var itinValues = itinSheet.getDataRange().getValues();
  var daysMap = {};

  for (var j = 1; j < itinValues.length; j++) {
    var row = itinValues[j];
    var dayNum = parseInt(row[0], 10);
    if (isNaN(dayNum) || dayNum < 1) continue;

    var dateStr = formatDateCell_(row[1]);
    var phase = str_(row[2]) || (dayNum <= 6 ? 'Solo' : 'Family');
    var timeSlot = str_(row[3]) || '上午';
    var spotId = str_(row[4]);
    var linkedSpot = spotId && spotsById[spotId] ? spotsById[spotId] : null;

    var spotName = linkedSpot ? linkedSpot.name : str_(row[5]);
    var area = linkedSpot ? linkedSpot.area : str_(row[6]);
    var category = linkedSpot ? linkedSpot.category : str_(row[7]);
    var mapsUrl = linkedSpot ? linkedSpot.maps_url : str_(row[8]);
    var bookingReq = linkedSpot ? linkedSpot.booking_req : str_(row[9]);
    var decNotice = linkedSpot ? linkedSpot.dec_notice : str_(row[10]);
    var transport = str_(row[11]) || (linkedSpot ? linkedSpot.route_or_access : '');
    var memoRaw = str_(row[12]);
    var memoParsed = parseStructuredNotes_(memoRaw);

    if (!daysMap[dayNum]) {
      daysMap[dayNum] = {
        day: dayNum,
        date: dateStr,
        weekday: getWeekdayZh_(dateStr),
        phase: phase,
        areas: {},
        slots: [],
      };
    }

    if (area) daysMap[dayNum].areas[area] = true;

    if (spotId || spotName || transport || memoRaw) {
      daysMap[dayNum].slots.push({
        time_slot: timeSlot,
        spot_id: spotId,
        name: spotName || '自由安排',
        area: area,
        category: category,
        maps_url: mapsUrl,
        booking_req: bookingReq,
        dec_notice: decNotice,
        transport: transport,
        walking_load: memoParsed.walking_load || (linkedSpot ? linkedSpot.walking_load : ''),
        opening_hours: memoParsed.opening_hours || (linkedSpot ? linkedSpot.opening_hours : ''),
        memo: memoParsed.tips || memoRaw,
      });
    }
  }

  var itinerary = Object.keys(daysMap)
    .map(function (k) {
      return parseInt(k, 10);
    })
    .sort(function (a, b) {
      return a - b;
    })
    .map(function (dayNum) {
      var d = daysMap[dayNum];
      var areaList = Object.keys(d.areas);
      return {
        day: d.day,
        date: d.date,
        weekday: d.weekday,
        phase: d.phase,
        area_summary: areaList.length > 0 ? areaList.join('・') : '待排定',
        slots: d.slots,
      };
    });

  var now = new Date();
  var soloCount = itinerary.filter(function (d) {
    return d.phase === 'Solo';
  }).length;
  var familyCount = itinerary.filter(function (d) {
    return d.phase === 'Family';
  }).length;

  return {
    meta: {
      title: '2027 京都冬日旅行手帳',
      subtitle: '6 天獨旅高步數 × 8 天家族輕鬆｜100% 大眾運輸 14 日計畫',
      updated_at: now.toISOString(),
      updated_at_display: Utilities.formatDate(now, 'Asia/Taipei', 'yyyy-MM-dd HH:mm') + ' (UTC+8)',
      total_days: itinerary.length || 14,
      solo_days: soloCount || 6,
      family_days: familyCount || 8,
      base_hotel: cfg.baseHotel,
      pace_profiles: SYNC_CFG_.PACE_PROFILES,
    },
    supermarkets: supermarkets,
    spots: spots,
    itinerary: itinerary,
  };
}

/**
 * 解析 promoteReadyToMaster() 寫入的結構化標記（【步數／時長】【營業時間】【大眾運輸】【重點建議】）
 */
function parseStructuredNotes_(text) {
  var result = { walking_load: '', opening_hours: '', route_or_access: '', tips: '' };
  if (!text) return result;
  var lines = String(text).split(/\r?\n/);
  var other = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) continue;
    if (line.indexOf('【步數／時長】') === 0) {
      result.walking_load = line.replace('【步數／時長】', '').trim();
    } else if (line.indexOf('【營業時間】') === 0 || line.indexOf('【開放時間】') === 0) {
      result.opening_hours = line.replace(/^【(?:營業|開放)時間】/, '').trim();
    } else if (line.indexOf('【大眾運輸】') === 0) {
      result.route_or_access = line.replace('【大眾運輸】', '').trim();
    } else if (line.indexOf('【重點建議】') === 0) {
      other.push(line.replace('【重點建議】', '').trim());
    } else {
      other.push(line);
    }
  }
  result.tips = other.join('\n');
  return result;
}

/**
 * 呼叫 GitHub Contents API 取得 SHA 並 PUT 更新 JSON 檔
 */
function pushFileToGitHub_(cfg, utf8Content, displayTime) {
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

  var getCode = getResp.getResponseCode();
  if (getCode === 200) {
    var getData = JSON.parse(getResp.getContentText());
    existingSha = getData.sha || null;
  } else if (getCode !== 404) {
    throw new Error('讀取 GitHub 現有檔案失敗（HTTP ' + getCode + '）：' + getResp.getContentText());
  }

  var base64Content = Utilities.base64Encode(
    Utilities.newBlob(utf8Content, 'application/json', 'kyoto-data.json').getBytes()
  );

  var body = {
    message: 'chore(kyoto): sync itinerary data (' + displayTime + ')',
    content: base64Content,
    branch: cfg.branch,
  };
  if (existingSha) {
    body.sha = existingSha;
  }

  var putResp = UrlFetchApp.fetch(apiBase, {
    method: 'put',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });

  var putCode = putResp.getResponseCode();
  if (putCode !== 200 && putCode !== 201) {
    throw new Error('推送至 GitHub 失敗（HTTP ' + putCode + '）：' + putResp.getContentText());
  }

  var putData = JSON.parse(putResp.getContentText());
  return {
    commitSha: (putData.commit && putData.commit.sha) || '',
    htmlUrl: (putData.content && putData.content.html_url) || '',
  };
}

/**
 * 讀取 Script Properties 設定（不寫死任何機敏值）
 */
function readSyncConfig_() {
  var props = PropertiesService.getScriptProperties();
  var defHotel = SYNC_CFG_.DEFAULT_BASE_HOTEL;
  return {
    token: str_(props.getProperty('GITHUB_TOKEN')),
    owner: str_(props.getProperty('GITHUB_OWNER')),
    repo: str_(props.getProperty('GITHUB_REPO')),
    branch: str_(props.getProperty('GITHUB_BRANCH')) || SYNC_CFG_.DEFAULT_BRANCH,
    filePath: str_(props.getProperty('GITHUB_FILE_PATH')) || SYNC_CFG_.DEFAULT_FILE_PATH,
    baseHotel: {
      name: str_(props.getProperty('BASE_HOTEL_NAME')) || defHotel.name,
      area: str_(props.getProperty('BASE_HOTEL_AREA')) || defHotel.area,
      address: str_(props.getProperty('BASE_HOTEL_ADDRESS')) || defHotel.address,
      note: str_(props.getProperty('BASE_HOTEL_NOTE')) || defHotel.note,
      maps_url: str_(props.getProperty('BASE_HOTEL_MAPS_URL')) || defHotel.maps_url,
      transit_hubs: defHotel.transit_hubs,
    },
  };
}

function str_(v) {
  return String(v == null ? '' : v).trim();
}

function formatDateCell_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Asia/Taipei', 'yyyy-MM-dd');
  }
  return str_(val);
}

function getWeekdayZh_(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  var parts = dateStr.split('-');
  var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  return '週' + SYNC_CFG_.WEEKDAYS_ZH[d.getDay()];
}

function syncAlert_(title, message) {
  try {
    SpreadsheetApp.getUi().alert(title, message, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(title + ': ' + message);
  }
}
