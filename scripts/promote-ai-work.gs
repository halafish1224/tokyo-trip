/**
 * 2027 京都冬日行程｜模組 2B：AI_WORK 核准轉移至主表（promoteReadyToMaster）
 *
 * 依循 AI_WORK 分頁 META-01 ~ META-04 規範：
 * - 嚴格隱私隔離：僅讀取 `AI_WORK`、`02_Spots_DB`、`03_Itinerary`，絕對禁止讀取或操作 `04_Private`。
 * - 篩選 `AI_WORK` 中 `section !== "00_META"` 且 `ai_status === "READY"` 的列位。
 * - 執行前會彈出核准視窗列出即將轉移的 `record_id` 與名稱，經使用者確認核准後才寫入主表。
 *   （若於 AI_WORK 新增選用欄位 `user_approved` / `approved`，亦可於逐列勾選 TRUE 篩選）
 * - 自動對應欄位寫入 `02_Spots_DB`（續編 `KYO-XXX` 並依名稱／地圖連結去重）與 `03_Itinerary`（具 Day N 者）。
 * - 轉移完成後將 `AI_WORK` 對應列 `ai_status` 更新為 `PROMOTED`，並於 `ai_handoff_meta` 追加 `[YYYY-MM-DD by Antigravity]` 紀錄。
 */

var PROMOTE_CFG_ = {
  AI_WORK_SHEET: 'AI_WORK',
  SPOTS_SHEET: '02_Spots_DB',
  ITINERARY_SHEET: '03_Itinerary',
  FORBIDDEN_SHEETS: ['04_Private'],
  SKIP_SECTIONS: ['00_META'],
  ID_PREFIX: 'KYO-',
  DEFAULT_START_DATE: '2027-12-11',
  SOLO_DAYS: 6,
};

/**
 * 將 AI_WORK 中 ai_status = READY 且經使用者核准的列位轉移至 02_Spots_DB 與 03_Itinerary
 * @param {Object=} options 選用參數：{ autoApprove: boolean }（預設 false，強制彈窗核准）
 */
function promoteReadyToMaster(options) {
  var opts = options || {};
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var aiSheet = promoteGetSheet_(ss, PROMOTE_CFG_.AI_WORK_SHEET);
  var spotsSheet = promoteGetSheet_(ss, PROMOTE_CFG_.SPOTS_SHEET);
  var itinSheet = promoteGetSheet_(ss, PROMOTE_CFG_.ITINERARY_SHEET);

  var aiValues = aiSheet.getDataRange().getValues();
  if (aiValues.length < 2) {
    promoteAlert_('AI_WORK 無資料', 'AI_WORK 分頁目前沒有可轉移的資料列。');
    return;
  }

  var headerMap = buildAiWorkHeaderMap_(aiValues[0]);
  if (headerMap.record_id === -1 || headerMap.name === -1 || headerMap.ai_status === -1) {
    promoteAlert_(
      'AI_WORK 欄位缺失',
      '找不到必要表頭（record_id / name / ai_status），請確認 AI_WORK 第 1 列結構。'
    );
    return;
  }

  // 1. 收集符合條件的候選列（跳過 00_META，僅挑 ai_status === READY）
  var candidates = [];
  for (var r = 1; r < aiValues.length; r++) {
    var row = aiValues[r];
    var section = pStr_(row[headerMap.section]);
    var status = pStr_(row[headerMap.ai_status]).toUpperCase();
    var name = pStr_(row[headerMap.name]);

    if (!name) continue;
    if (PROMOTE_CFG_.SKIP_SECTIONS.indexOf(section) !== -1) continue;
    if (status !== 'READY') continue;

    // 若使用者有額外建立 approved / user_approved 欄，只納入非 FALSE/空白的核准列
    if (headerMap.approved !== -1) {
      var apprVal = row[headerMap.approved];
      var isApproved =
        apprVal === true ||
        /^(true|yes|ok|y|是|核准|✓)$/i.test(pStr_(apprVal));
      if (!isApproved) continue;
    }

    candidates.push({
      sheetRow: r + 1, // 1-indexed
      record_id: pStr_(row[headerMap.record_id]),
      section: section,
      phase: pStr_(row[headerMap.phase]),
      suggested_day: pStr_(row[headerMap.suggested_day]),
      area: pStr_(row[headerMap.area]),
      category: pStr_(row[headerMap.category]),
      name: name,
      route_or_access: pStr_(row[headerMap.route_or_access]),
      walking_load_or_duration: pStr_(row[headerMap.walking_load_or_duration]),
      opening_hours_or_schedule: pStr_(row[headerMap.opening_hours_or_schedule]),
      booking_req: pStr_(row[headerMap.booking_req]),
      dec_notice: pStr_(row[headerMap.dec_notice]),
      details_and_tips: pStr_(row[headerMap.details_and_tips]),
      maps_url: cleanMapsUrl_(pStr_(row[headerMap.maps_url])),
      ai_handoff_meta: pStr_(row[headerMap.ai_handoff_meta]),
    });
  }

  if (candidates.length === 0) {
    promoteAlert_(
      '沒有待轉移項目',
      '目前 AI_WORK 中沒有 ai_status = READY（且非 00_META）的項目。'
    );
    return;
  }

  // 2. 使用者核准確認視窗（除非以 { autoApprove: true } 明確呼叫）
  if (!opts.autoApprove) {
    var previewLines = candidates.slice(0, 15).map(function (c) {
      return '• [' + c.record_id + '] ' + c.name + (c.suggested_day ? ' (' + c.suggested_day + ')' : '');
    });
    if (candidates.length > 15) {
      previewLines.push('…等共 ' + candidates.length + ' 筆');
    }
    var confirmMsg =
      '即將把以下 ' +
      candidates.length +
      ' 筆 AI_WORK (READY) 項目轉移至 02_Spots_DB 與 03_Itinerary，並改為 PROMOTED：\n\n' +
      previewLines.join('\n') +
      '\n\n是否核准執行？';

    try {
      var ui = SpreadsheetApp.getUi();
      var resp = ui.alert('核准轉移至主表 (promoteReadyToMaster)', confirmMsg, ui.ButtonSet.YES_NO);
      if (resp !== ui.Button.YES) {
        return;
      }
    } catch (e) {
      Logger.log('無互動 UI 且未指定 autoApprove: true，已中止以避免未核准寫入。');
      return;
    }
  }

  // 3. 讀取 02_Spots_DB 現有資料，建立去重索引與最大 KYO-XXX 編號
  var spotsValues = spotsSheet.getDataRange().getValues();
  var nameToId = {};
  var mapToId = {};
  var maxSeq = 0;

  for (var i = 1; i < spotsValues.length; i++) {
    var sr = spotsValues[i];
    var existingId = pStr_(sr[0]);
    var m = existingId.match(/^KYO-(\d+)$/i);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
    var nk = pNormName_(sr[4]);
    if (nk && existingId) nameToId[nk] = existingId;
    var mk = pNormUrl_(sr[7]);
    if (mk && existingId) mapToId[mk] = existingId;
  }

  // 4. 讀取 03_Itinerary 現有資料，方便填入空白時段或追加列
  var itinValues = itinSheet.getDataRange().getValues();
  var todayStr = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd');

  var newSpotRows = [];
  var spotsAdded = 0;
  var spotsReused = 0;
  var itinLinked = 0;

  for (var idx = 0; idx < candidates.length; idx++) {
    var item = candidates[idx];
    var dayNum = parseDayNumber_(item.suggested_day);
    var isSupermarket =
      item.section === '02_SUPERMARKET' || item.category.indexOf('超市') !== -1;

    var normName = pNormName_(item.name);
    var normMap = pNormUrl_(item.maps_url);
    var spotId = (normName && nameToId[normName]) || (normMap && mapToId[normMap]) || '';

    if (!spotId) {
      maxSeq++;
      spotId = PROMOTE_CFG_.ID_PREFIX + pPad_(maxSeq, 3);
      if (normName) nameToId[normName] = spotId;
      if (normMap) mapToId[normMap] = spotId;

      var mappedPhase = mapPhaseToMaster_(item.phase);
      var mappedCategory = isSupermarket ? '超市補給' : item.category || '其他';
      var mappedStatus = isSupermarket ? '已排入' : dayNum ? '已排入' : '備案';
      var combinedNotes = buildStructuredSpotNotes_(item);

      newSpotRows.push([
        spotId,
        mappedPhase,
        item.area || '洛中',
        mappedCategory,
        item.name,
        item.booking_req || '免預約',
        item.dec_notice,
        item.maps_url,
        'AI_WORK:' + item.record_id,
        mappedStatus,
        combinedNotes,
      ]);
      spotsAdded++;
    } else {
      spotsReused++;
    }

    // 5. 若有指定 Day N 且非超市補給，同步寫入 03_Itinerary
    var linkedDayLabel = '';
    if (dayNum && !isSupermarket) {
      var inserted = upsertItineraryRow_(itinSheet, itinValues, dayNum, spotId, item);
      if (inserted) {
        itinLinked++;
        linkedDayLabel = '＋03_Itinerary Day ' + dayNum;
      }
    }

    // 6. 更新 AI_WORK 該列：ai_status -> PROMOTED，並追加 ai_handoff_meta 歷程
    var statusCol = headerMap.ai_status + 1;
    aiSheet.getRange(item.sheetRow, statusCol).setValue('PROMOTED');

    if (headerMap.ai_handoff_meta !== -1) {
      var metaCol = headerMap.ai_handoff_meta + 1;
      var stamp =
        '[' +
        todayStr +
        ' by Antigravity] 已核准轉入 02_Spots_DB (' +
        spotId +
        ')' +
        linkedDayLabel;
      var nextMeta = item.ai_handoff_meta ? item.ai_handoff_meta + '\n' + stamp : stamp;
      aiSheet.getRange(item.sheetRow, metaCol).setValue(nextMeta);
    }
  }

  // 一次批次寫入新景點至 02_Spots_DB
  if (newSpotRows.length > 0) {
    var appendStart = spotsSheet.getLastRow() + 1;
    spotsSheet.getRange(appendStart, 1, newSpotRows.length, 11).setValues(newSpotRows);
  }

  var summary = [
    '✅ promoteReadyToMaster() 執行完成！',
    '',
    '• 處理 AI_WORK READY 項目：' + candidates.length + ' 筆（均已改為 PROMOTED）',
    '• 新增至 02_Spots_DB：' + spotsAdded + ' 筆（略過重複並沿用編號：' + spotsReused + ' 筆）',
    '• 寫入／對應至 03_Itinerary：' + itinLinked + ' 筆',
    '',
    '🔒 已遵守隱私隔離規範：未讀取 04_Private。',
    '下一步可執行「京都行程同步 → 🚀 一鍵同步行程至 GitHub」更新 Kyoto.html。',
  ].join('\n');

  Logger.log(summary);
  promoteAlert_('轉移完成', summary);
}

/**
 * 寫入或填入 03_Itinerary 對應 Day N 列位（保留 XLOOKUP 公式）
 */
function upsertItineraryRow_(itinSheet, itinValues, dayNum, spotId, item) {
  var phase = dayNum <= PROMOTE_CFG_.SOLO_DAYS ? 'Solo' : 'Family';
  var memoParts = [];
  if (item.walking_load_or_duration) memoParts.push('【步數／時長】' + item.walking_load_or_duration);
  if (item.opening_hours_or_schedule) memoParts.push('【開放時間】' + item.opening_hours_or_schedule);
  if (item.details_and_tips) memoParts.push(item.details_and_tips);
  var memoText = memoParts.join('\n');
  var transportText = item.route_or_access || '';

  // 檢查是否已存在相同 day + spot_id，避免重複排入
  for (var i = 1; i < itinValues.length; i++) {
    var rowDay = parseInt(itinValues[i][0], 10);
    var rowSpotId = pStr_(itinValues[i][4]);
    if (rowDay === dayNum && rowSpotId === spotId) {
      // 更新交通與備註但不重複建立列
      itinSheet.getRange(i + 1, 12, 1, 2).setValues([[transportText, memoText]]);
      return true;
    }
  }

  // 優先尋找該 Day 第一個空的 spot_id 槽位
  for (var j = 1; j < itinValues.length; j++) {
    var d = parseInt(itinValues[j][0], 10);
    var sid = pStr_(itinValues[j][4]);
    if (d === dayNum && !sid) {
      var targetRow = j + 1;
      itinSheet.getRange(targetRow, 5).setValue(spotId);
      itinSheet.getRange(targetRow, 12, 1, 2).setValues([[transportText, memoText]]);
      itinValues[j][4] = spotId; // 同步更新記憶體陣列，供同一天第 2 筆使用下一個空槽
      return true;
    }
  }

  // 若該天沒有空槽，追加一列並帶入 XLOOKUP 公式
  var newRowNum = itinSheet.getLastRow() + 1;
  var startDate = new Date(PROMOTE_CFG_.DEFAULT_START_DATE + 'T00:00:00');
  var cur = new Date(startDate.getTime());
  cur.setDate(startDate.getDate() + (dayNum - 1));
  var dateStr = Utilities.formatDate(cur, 'Asia/Taipei', 'yyyy-MM-dd');
  var slotLabel = inferTimeSlot_(item);

  var newRow = [
    dayNum,
    dateStr,
    phase,
    slotLabel,
    spotId,
    promoteXlookup_(newRowNum, 'E'),
    promoteXlookup_(newRowNum, 'C'),
    promoteXlookup_(newRowNum, 'D'),
    promoteXlookup_(newRowNum, 'H'),
    promoteXlookup_(newRowNum, 'F'),
    promoteXlookup_(newRowNum, 'G'),
    transportText,
    memoText,
  ];
  itinSheet.getRange(newRowNum, 1, 1, 13).setValues([newRow]);
  itinValues.push(newRow);
  return true;
}

function buildAiWorkHeaderMap_(headers) {
  var map = {
    record_id: -1,
    section: -1,
    phase: -1,
    suggested_day: -1,
    area: -1,
    category: -1,
    name: -1,
    route_or_access: -1,
    walking_load_or_duration: -1,
    opening_hours_or_schedule: -1,
    booking_req: -1,
    dec_notice: -1,
    details_and_tips: -1,
    maps_url: -1,
    ai_status: -1,
    ai_handoff_meta: -1,
    approved: -1,
  };
  for (var i = 0; i < headers.length; i++) {
    var key = pStr_(headers[i]).toLowerCase();
    if (key in map) {
      map[key] = i;
    } else if (key === 'user_approved' || key === '核准') {
      map.approved = i;
    }
  }
  return map;
}

function buildStructuredSpotNotes_(item) {
  var parts = [];
  if (item.walking_load_or_duration) parts.push('【步數／時長】' + item.walking_load_or_duration);
  if (item.opening_hours_or_schedule) parts.push('【營業時間】' + item.opening_hours_or_schedule);
  if (item.route_or_access) parts.push('【大眾運輸】' + item.route_or_access);
  if (item.details_and_tips) parts.push('【重點建議】' + item.details_and_tips);
  return parts.join('\n');
}

function inferTimeSlot_(item) {
  var text = item.name + ' ' + item.details_and_tips;
  if (/晚餐|夜景|宵夜|晚歸|鴨川冬夜/.test(text)) return '晚上';
  if (/（下）|串聯|午後|下午/.test(text)) return '下午';
  return '上午';
}

function parseDayNumber_(suggestedDay) {
  var m = pStr_(suggestedDay).match(/Day\s*(\d{1,2})/i);
  if (!m) return null;
  var n = parseInt(m[1], 10);
  return n >= 1 && n <= 14 ? n : null;
}

function mapPhaseToMaster_(phase) {
  var s = pStr_(phase).toLowerCase();
  if (s === 'solo') return 'Solo';
  if (s === 'family') return 'Family';
  return 'Both';
}

function cleanMapsUrl_(url) {
  var s = pStr_(url);
  if (!s || s === '無' || !/^https?:\/\//i.test(s)) return '';
  return s;
}

function promoteGetSheet_(ss, name) {
  if (PROMOTE_CFG_.FORBIDDEN_SHEETS.indexOf(name) !== -1) {
    throw new Error('安全攔截：嚴禁讀取機密分頁 ' + name);
  }
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('找不到分頁：' + name);
  }
  return sheet;
}

function promoteXlookup_(rowNum, targetColLetter) {
  return (
    '=IF(E' +
    rowNum +
    '="","",IFERROR(XLOOKUP(E' +
    rowNum +
    ",'02_Spots_DB'!$A$2:$A,'02_Spots_DB'!$" +
    targetColLetter +
    '$2:$' +
    targetColLetter +
    ',"找不到編號"),""))'
  );
}

function pStr_(v) {
  return String(v == null ? '' : v).trim();
}

function pNormName_(v) {
  return pStr_(v)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s　・·\-_,，。、()（）\[\]【】「」『』]/g, '');
}

function pNormUrl_(v) {
  var s = pStr_(v).toLowerCase();
  if (!s) return '';
  return s.replace(/^https?:\/\//, '').replace(/\/+$/, '');
}

function pPad_(num, width) {
  var s = String(num);
  while (s.length < width) s = '0' + s;
  return s;
}

function promoteAlert_(title, message) {
  try {
    SpreadsheetApp.getUi().alert(title, message, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(title + ': ' + message);
  }
}
