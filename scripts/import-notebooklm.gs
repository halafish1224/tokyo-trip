/**
 * 2027 京都冬日行程｜模組 2：NotebookLM 資料表匯入清理工具
 *
 * 使用方式：
 * 1. 將 NotebookLM Studio「資料表」匯出的試算表分頁複製到主試算表，並命名為 `Raw_NotebookLM`。
 * 2. 透過試算表選單「京都行程同步 → 匯入 NotebookLM 資料表」執行 `importNotebookLMToSpotsDB()`。
 *
 * 功能：
 * - 自動模糊比對常見中英文表頭並轉換為 `02_Spots_DB` 標準 11 欄格式。
 * - 依據正規化後的 `name` 或 `maps_url` 自動去重，避免重複匯入。
 * - 自動續編流水號 `KYO-001`、`KYO-002`...，未分類項目預設標記 `status = 待審核`。
 */

var NBLM_CFG_ = {
  RAW_SHEET: 'Raw_NotebookLM',
  SPOTS_SHEET: '02_Spots_DB',
  ID_PREFIX: 'KYO-',
  HEADER_ALIASES: {
    name: ['name', 'spot', 'place', 'title', '名稱', '景點', '地點', '店名', '餐廳', '景點名稱', '項目'],
    phase: ['phase', 'stage', 'trip', 'for', '階段', '適用階段', '對象', '獨旅', '家庭', '旅程階段'],
    area: ['area', 'district', 'zone', 'region', 'location', '區域', '分區', '地區', '京都分區', '位置'],
    category: ['category', 'type', 'tag', 'kind', '分類', '類別', '類型', '性質'],
    booking_req: ['booking_req', 'booking', 'reservation', 'reserve', '預約', '需預約', '訂位', '預約需求', '事前預約'],
    dec_notice: ['dec_notice', 'winter', 'december', 'notice', 'holiday', 'closure', '12月', '十二月', '冬季', '年末', '公休', '冬季提醒', '年末注意', '注意事項'],
    maps_url: ['maps_url', 'map_url', 'google_maps', 'googlemaps', 'maps', 'map', '地圖', '地圖連結', 'google地圖', '導航'],
    source_url: ['source_url', 'source', 'url', 'link', 'ref', 'reference', '來源', '參考', '網址', '連結', '資料來源'],
    status: ['status', 'state', '狀態', '排程狀態'],
    notes: ['notes', 'note', 'memo', 'description', 'desc', 'summary', 'remark', '備註', '說明', '簡介', '特色', '筆記'],
  },
};

/**
 * 匯入 Raw_NotebookLM 至 02_Spots_DB（含模糊對應、去重、自動編號）
 */
function importNotebookLMToSpotsDB() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rawSheet = ss.getSheetByName(NBLM_CFG_.RAW_SHEET);
  var spotsSheet = ss.getSheetByName(NBLM_CFG_.SPOTS_SHEET);

  if (!rawSheet) {
    nblmAlert_(
      '找不到來源分頁',
      '請先將 NotebookLM 匯出的分頁複製到本試算表，並重新命名為「' +
        NBLM_CFG_.RAW_SHEET +
        '」後再執行。'
    );
    return;
  }

  if (!spotsSheet) {
    nblmAlert_(
      '找不到 02_Spots_DB',
      '請先執行「初始化試算表與表單」建立 02_Spots_DB 分頁。'
    );
    return;
  }

  var rawValues = rawSheet.getDataRange().getValues();
  if (rawValues.length < 2) {
    nblmAlert_('無資料可匯入', '「' + NBLM_CFG_.RAW_SHEET + '」分頁沒有資料列。');
    return;
  }

  // 解析表頭對應
  var rawHeaders = rawValues[0];
  var colMap = mapRawHeaders_(rawHeaders);
  if (colMap.name === -1) {
    nblmAlert_(
      '無法辨識名稱欄位',
      '在「' +
        NBLM_CFG_.RAW_SHEET +
        '」第 1 列找不到景點名稱欄位（支援：名稱、景點、地點、Name、Place、Title 等）。'
    );
    return;
  }

  // 讀取既有 02_Spots_DB，建立去重索引與目前最大編號
  var existingValues = spotsSheet.getDataRange().getValues();
  var seenNames = {};
  var seenMaps = {};
  var maxSeq = 0;

  for (var i = 1; i < existingValues.length; i++) {
    var row = existingValues[i];
    var idStr = String(row[0] || '').trim();
    var match = idStr.match(/^KYO-(\d+)$/i);
    if (match) {
      var num = parseInt(match[1], 10);
      if (num > maxSeq) maxSeq = num;
    }

    var normName = normalizeSpotName_(row[4]);
    if (normName) seenNames[normName] = true;

    var normMap = normalizeUrlKey_(row[7]);
    if (normMap) seenMaps[normMap] = true;
  }

  var rowsToAppend = [];
  var skippedDuplicate = 0;
  var skippedEmpty = 0;

  for (var r = 1; r < rawValues.length; r++) {
    var src = rawValues[r];
    var name = getCellStr_(src, colMap.name);
    if (!name) {
      skippedEmpty++;
      continue;
    }

    var mapsUrl = getCellStr_(src, colMap.maps_url);
    var normN = normalizeSpotName_(name);
    var normM = normalizeUrlKey_(mapsUrl);

    if ((normN && seenNames[normN]) || (normM && seenMaps[normM])) {
      skippedDuplicate++;
      continue;
    }

    // 記錄至去重索引，避免同一批 Raw_NotebookLM 內部重複
    if (normN) seenNames[normN] = true;
    if (normM) seenMaps[normM] = true;

    maxSeq++;
    var newId = NBLM_CFG_.ID_PREFIX + padSeq_(maxSeq, 3);

    var rawCategory = getCellStr_(src, colMap.category);
    var category = normalizeCategory_(rawCategory);
    var phase = normalizePhase_(getCellStr_(src, colMap.phase));
    var area = normalizeArea_(getCellStr_(src, colMap.area));
    var bookingReq = normalizeBooking_(getCellStr_(src, colMap.booking_req));
    var decNotice = getCellStr_(src, colMap.dec_notice);
    var sourceUrl = getCellStr_(src, colMap.source_url);
    var rawStatus = getCellStr_(src, colMap.status);
    // 若未分類或無狀態，預設標記為「待審核」
    var status = !rawCategory || !rawStatus ? '待審核' : normalizeStatus_(rawStatus);
    var notes = getCellStr_(src, colMap.notes);

    rowsToAppend.push([
      newId,
      phase,
      area,
      category,
      name,
      bookingReq,
      decNotice,
      mapsUrl,
      sourceUrl,
      status,
      notes,
    ]);
  }

  if (rowsToAppend.length > 0) {
    var startRow = spotsSheet.getLastRow() + 1;
    spotsSheet.getRange(startRow, 1, rowsToAppend.length, 11).setValues(rowsToAppend);
  }

  var summary = [
    '📥 NotebookLM 資料表匯入完成！',
    '',
    '• 新增至 02_Spots_DB：' + rowsToAppend.length + ' 筆',
    '• 自動去重略過：' + skippedDuplicate + ' 筆',
    '• 空白列略過：' + skippedEmpty + ' 筆',
    '',
    '（未分類或未指定狀態的項目已自動標記為「待審核」。）',
  ].join('\n');

  Logger.log(summary);
  nblmAlert_('匯入完成', summary);
}

/**
 * 模糊比對來源表頭，回傳各標準欄位對應的 0-based index
 */
function mapRawHeaders_(headers) {
  var map = {
    name: -1,
    phase: -1,
    area: -1,
    category: -1,
    booking_req: -1,
    dec_notice: -1,
    maps_url: -1,
    source_url: -1,
    status: -1,
    notes: -1,
  };

  var normHeaders = headers.map(function (h) {
    return String(h || '')
      .trim()
      .toLowerCase()
      .replace(/[\s_\-（）()【】\[\]：:\/]+/g, '');
  });

  Object.keys(NBLM_CFG_.HEADER_ALIASES).forEach(function (field) {
    var aliases = NBLM_CFG_.HEADER_ALIASES[field];
    // 第一輪：精確比對
    for (var i = 0; i < normHeaders.length; i++) {
      if (!normHeaders[i]) continue;
      for (var a = 0; a < aliases.length; a++) {
        var normAlias = aliases[a].toLowerCase().replace(/[\s_\-]+/g, '');
        if (normHeaders[i] === normAlias) {
          map[field] = i;
          return;
        }
      }
    }
    // 第二輪：包含模糊比對
    for (var j = 0; j < normHeaders.length; j++) {
      if (!normHeaders[j]) continue;
      for (var b = 0; b < aliases.length; b++) {
        var normAlias2 = aliases[b].toLowerCase().replace(/[\s_\-]+/g, '');
        if (normHeaders[j].indexOf(normAlias2) !== -1) {
          map[field] = j;
          return;
        }
      }
    }
  });

  return map;
}

function getCellStr_(row, idx) {
  if (idx < 0 || idx >= row.length) return '';
  return String(row[idx] == null ? '' : row[idx]).trim();
}

function normalizeSpotName_(val) {
  return String(val || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s　・·\-_,，。、()（）\[\]【】「」『』]/g, '');
}

function normalizeUrlKey_(val) {
  var s = String(val || '').trim().toLowerCase();
  if (!s) return '';
  return s.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function normalizePhase_(val) {
  var s = String(val || '').trim().toLowerCase();
  if (!s) return 'Both';
  if (s.indexOf('solo') !== -1 || s.indexOf('獨') !== -1) return 'Solo';
  if (s.indexOf('family') !== -1 || s.indexOf('家') !== -1 || s.indexOf('親子') !== -1) return 'Family';
  return 'Both';
}

function normalizeArea_(val) {
  var s = String(val || '').trim();
  if (!s) return '洛中';
  if (/嵐山|嵯峨|洛西|桂/.test(s)) return '洛西・嵐山';
  if (/伏見|稻荷|洛南|東寺/.test(s)) return '洛南・伏見';
  if (/宇治/.test(s)) return '宇治';
  if (/洛東|東山|祇園|清水|銀閣|南禪|岡崎|平安/.test(s)) return '洛東';
  if (/洛北|金閣|大原|鞍馬|貴船|下鴨|上賀茂|北野/.test(s)) return '洛北';
  if (/洛中|二條|烏丸|河原町|錦市場|京都車站|四條/.test(s)) return '洛中';
  return '周邊・其他';
}

function normalizeCategory_(val) {
  var s = String(val || '').trim();
  if (!s) return '其他';
  if (/寺|社|廟|城|宮|園|景點|博物館|美術館|公園|temple|shrine|sight/i.test(s)) return '寺社景點';
  if (/餐|食|拉麵|燒肉|懷石|豆腐|壽司|烏龍|丼|food|restaurant|dining/i.test(s)) return '美食餐廳';
  if (/咖啡|茶|抹茶|甜點|喫茶|cafe|coffee|dessert|sweet/i.test(s)) return '咖啡甜點';
  if (/購|商|市集|街|百貨|伴手禮|shop|market/i.test(s)) return '購物散步';
  if (/宿|飯店|旅館|hotel/i.test(s)) return '住宿基地';
  if (/交|車|站|train|bus|station/i.test(s)) return '交通設施';
  return '其他';
}

function normalizeBooking_(val) {
  var s = String(val || '').trim().toLowerCase();
  if (!s) return '免預約';
  if (s.indexOf('已預約') !== -1 || s.indexOf('booked') !== -1) return '已預約';
  if (s.indexOf('建議') !== -1 || s.indexOf('recommend') !== -1) return '建議預約';
  if (/需|必|要|yes|true|required|book/.test(s)) return '需預約';
  return '免預約';
}

function normalizeStatus_(val) {
  var s = String(val || '').trim();
  if (s === '已排入' || s === '備案' || s === '待審核' || s === '淘汰') return s;
  if (/備|backup|pocket/i.test(s)) return '備案';
  if (/汰|刪|drop|skip/i.test(s)) return '淘汰';
  if (/排|確定|confirm/i.test(s)) return '已排入';
  return '待審核';
}

function padSeq_(num, width) {
  var s = String(num);
  while (s.length < width) s = '0' + s;
  return s;
}

function nblmAlert_(title, message) {
  try {
    SpreadsheetApp.getUi().alert(title, message, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(title + ': ' + message);
  }
}
