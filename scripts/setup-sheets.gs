/**
 * 2027 京都冬日行程｜模組 1：Google Sheets 與 Google Form 一鍵初始化腳本
 *
 * 使用方式：
 * 1. 建立新的 Google Sheets，點選「擴充功能 → Apps Script」。
 * 2. 新增檔案 `setup-sheets.gs` 並貼上本程式碼。
 * 3. 執行函式 `setupKyotoWorkbook()`（或透過試算表選單「京都行程同步 → 初始化試算表與表單」）。
 *
 * 特性：
 * - 自動建立 4 個分頁：01_Inbox、02_Spots_DB、03_Itinerary、04_Private。
 * - 自動建立並綁定極簡 Google Form 至 01_Inbox（具防呆，重複執行不會建立重複表單）。
 * - 自動設定欄位下拉選單（Data Validation）、條件格式（需預約／12 月注意／階段色標）與凍結首列。
 */

var SETUP_CFG_ = {
  SHEETS: {
    INBOX: '01_Inbox',
    SPOTS: '02_Spots_DB',
    ITINERARY: '03_Itinerary',
    PRIVATE: '04_Private',
  },
  PROP_FORM_ID: 'KYOTO_INBOX_FORM_ID',
  PROP_FORM_URL: 'KYOTO_INBOX_FORM_URL',
  DEFAULT_START_DATE: '2027-12-12', // Day 1 預設日期（2027-12-12 出發，12-25 回程）
  SOLO_DAYS: 6,
  TOTAL_DAYS: 14,
  OPTIONS: {
    PHASES: ['Solo', 'Family', 'Both'],
    AREAS: ['洛中', '洛東', '洛西・嵐山', '洛北', '洛南・伏見', '宇治', '周邊・其他'],
    CATEGORIES: ['寺社景點', '美食餐廳', '咖啡甜點', '購物散步', '住宿基地', '交通設施', '其他'],
    BOOKING: ['免預約', '建議預約', '需預約', '已預約'],
    STATUS: ['已排入', '備案', '待審核', '淘汰'],
    TIME_SLOTS: ['上午', '午餐', '下午', '晚餐', '晚上', '交通'],
  },
};

/**
 * 一鍵初始化整個京都旅遊試算表與收件匣表單
 */
function setupKyotoWorkbook() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var formInfo = setupInboxAndForm_(ss);
  var spotsSheet = setupSpotsDbSheet_(ss);
  var itinerarySheet = setupItinerarySheet_(ss);
  var privateSheet = setupPrivateSheet_(ss);

  // 排列分頁順序：01_Inbox, 02_Spots_DB, 03_Itinerary, 04_Private
  var ordered = [
    ss.getSheetByName(SETUP_CFG_.SHEETS.INBOX),
    spotsSheet,
    itinerarySheet,
    privateSheet,
  ];
  for (var i = 0; i < ordered.length; i++) {
    if (ordered[i]) {
      ss.setActiveSheet(ordered[i]);
      ss.moveActiveSheet(i + 1);
    }
  }
  ss.setActiveSheet(spotsSheet);

  var msg = [
    '✅ 2027 京都旅遊試算表初始化完成！',
    '',
    '已建立／更新分頁：',
    '• 01_Inbox（已綁定 Google Form）',
    '• 02_Spots_DB（景點／餐廳總表）',
    '• 03_Itinerary（14 天逐日排程＋XLOOKUP）',
    '• 04_Private（訂房與機密資訊，同步腳本嚴格隔離）',
    '',
    '📋 靈感收集表單填寫連結（可加到手機主畫面）：',
    formInfo.publishedUrl,
    '',
    '✏️ 表單編輯連結：',
    formInfo.editUrl,
  ].join('\n');

  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert('初始化完成', msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // 若非從試算表 UI 執行（例如從編輯器直接觸發），僅記錄於 Logger
  }
}

/**
 * 建立並綁定 01_Inbox 與極簡 Google Form
 */
function setupInboxAndForm_(ss) {
  var props = PropertiesService.getScriptProperties();
  var existingFormId = props.getProperty(SETUP_CFG_.PROP_FORM_ID);
  var form = null;

  if (existingFormId) {
    try {
      form = FormApp.openById(existingFormId);
    } catch (e) {
      form = null;
    }
  }

  var inboxSheet = ss.getSheetByName(SETUP_CFG_.SHEETS.INBOX);

  if (!form) {
    form = FormApp.create('2027 京都行｜靈感收件匣 (Inbox)');
    form.setDescription(
      '滑到京都景點、餐廳或咖啡廳時快速丟進來，送出後會自動寫入試算表 01_Inbox 分頁。'
    );
    form.setConfirmationMessage('已收到！已自動同步至 2027 京都行試算表 01_Inbox。');

    // 欄位 1：名稱或網址
    form.addTextItem().setTitle('名稱或網址').setRequired(true);

    // 欄位 2：適用階段
    var phaseItem = form.addMultipleChoiceItem();
    phaseItem
      .setTitle('適用階段')
      .setChoiceValues(SETUP_CFG_.OPTIONS.PHASES)
      .setRequired(true);

    // 欄位 3：分類
    var catItem = form.addListItem();
    catItem
      .setTitle('分類')
      .setChoiceValues(SETUP_CFG_.OPTIONS.CATEGORIES)
      .setRequired(false);

    // 欄位 4：備註
    form.addParagraphTextItem().setTitle('備註').setRequired(false);

    // 記錄連結前的分頁 ID 清單，以便找出新建立的表單回覆分頁
    var beforeIds = {};
    ss.getSheets().forEach(function (sh) {
      beforeIds[sh.getSheetId()] = true;
    });

    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    SpreadsheetApp.flush();

    var linkedSheet = null;
    ss.getSheets().forEach(function (sh) {
      if (!beforeIds[sh.getSheetId()]) {
        linkedSheet = sh;
      }
    });

    if (linkedSheet) {
      // 若先前存在空的 01_Inbox 佔位分頁，先刪除再改名
      if (inboxSheet && inboxSheet.getSheetId() !== linkedSheet.getSheetId()) {
        if (inboxSheet.getLastRow() <= 1) {
          ss.deleteSheet(inboxSheet);
        } else {
          inboxSheet.setName(SETUP_CFG_.SHEETS.INBOX + '_Backup_' + Date.now());
        }
      }
      linkedSheet.setName(SETUP_CFG_.SHEETS.INBOX);
      inboxSheet = linkedSheet;
    }

    props.setProperty(SETUP_CFG_.PROP_FORM_ID, form.getId());
    props.setProperty(SETUP_CFG_.PROP_FORM_URL, form.getPublishedUrl());
  } else if (!inboxSheet) {
    inboxSheet = ss.insertSheet(SETUP_CFG_.SHEETS.INBOX);
  }

  if (inboxSheet) {
    inboxSheet.setFrozenRows(1);
    inboxSheet.setTabColor('#5C6BC0');
    styleHeaderRow_(inboxSheet, Math.max(inboxSheet.getLastColumn(), 5), '#203F64');
    inboxSheet.setColumnWidths(1, 5, 180);
  }

  return {
    id: form.getId(),
    publishedUrl: form.getPublishedUrl(),
    editUrl: form.getEditUrl(),
  };
}

/**
 * 建立與設定 02_Spots_DB
 */
function setupSpotsDbSheet_(ss) {
  var sheet = ss.getSheetByName(SETUP_CFG_.SHEETS.SPOTS);
  if (!sheet) {
    sheet = ss.insertSheet(SETUP_CFG_.SHEETS.SPOTS);
  }

  var headers = [
    'id',
    'phase',
    'area',
    'category',
    'name',
    'booking_req',
    'dec_notice',
    'maps_url',
    'source_url',
    'status',
    'notes',
  ];

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  sheet.setFrozenRows(1);
  sheet.setTabColor('#173E32');
  styleHeaderRow_(sheet, headers.length, '#173E32');

  // 欄寬設定
  var widths = [95, 85, 115, 105, 220, 105, 220, 220, 200, 95, 280];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }

  var maxRows = Math.max(sheet.getMaxRows() - 1, 200);

  // 下拉選單 Data Validation
  applyDropdown_(sheet.getRange(2, 2, maxRows, 1), SETUP_CFG_.OPTIONS.PHASES, false);
  applyDropdown_(sheet.getRange(2, 3, maxRows, 1), SETUP_CFG_.OPTIONS.AREAS, true);
  applyDropdown_(sheet.getRange(2, 4, maxRows, 1), SETUP_CFG_.OPTIONS.CATEGORIES, true);
  applyDropdown_(sheet.getRange(2, 6, maxRows, 1), SETUP_CFG_.OPTIONS.BOOKING, true);
  applyDropdown_(sheet.getRange(2, 10, maxRows, 1), SETUP_CFG_.OPTIONS.STATUS, false);

  // 條件格式
  var rules = [];
  var bookingRange = sheet.getRange(2, 6, maxRows, 1);
  var decNoticeRange = sheet.getRange(2, 7, maxRows, 1);
  var phaseRange = sheet.getRange(2, 2, maxRows, 1);
  var fullRowRange = sheet.getRange(2, 1, maxRows, headers.length);

  // booking_req 含「需預約」→ 朱紅警示
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('需預約')
      .setBackground('#FCE8E6')
      .setFontColor('#A50E0E')
      .setBold(true)
      .setRanges([bookingRange])
      .build()
  );

  // dec_notice 非空 → 琥珀黃警示
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenCellNotEmpty()
      .setBackground('#FEF7E0')
      .setFontColor('#B06000')
      .setBold(true)
      .setRanges([decNoticeRange])
      .build()
  );

  // phase = Solo → 靛青底
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Solo')
      .setBackground('#E7EEF7')
      .setFontColor('#203F64')
      .setBold(true)
      .setRanges([phaseRange])
      .build()
  );

  // phase = Family → 墨綠底
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Family')
      .setBackground('#ECF0E7')
      .setFontColor('#173E32')
      .setBold(true)
      .setRanges([phaseRange])
      .build()
  );

  // status = 淘汰 → 整列灰字刪除線
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$J2="淘汰"')
      .setBackground('#F1F3F4')
      .setFontColor('#80868B')
      .setStrikethrough(true)
      .setRanges([fullRowRange])
      .build()
  );

  // status = 備案 → 淡藍標記
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=$J2="備案"')
      .setBackground('#E8F0FE')
      .setFontColor('#174EA6')
      .setRanges([sheet.getRange(2, 10, maxRows, 1)])
      .build()
  );

  sheet.setConditionalFormatRules(rules);
  return sheet;
}

/**
 * 建立與設定 03_Itinerary（含 14 天骨架與 XLOOKUP 自動帶入）
 */
function setupItinerarySheet_(ss) {
  var sheet = ss.getSheetByName(SETUP_CFG_.SHEETS.ITINERARY);
  if (!sheet) {
    sheet = ss.insertSheet(SETUP_CFG_.SHEETS.ITINERARY);
  }

  var headers = [
    'day',
    'date',
    'phase',
    'time_slot',
    'spot_id',
    'spot_name',
    'area',
    'category',
    'maps_url',
    'booking_req',
    'dec_notice',
    'transport',
    'memo',
  ];

  var isNew = sheet.getLastRow() === 0;
  if (isNew) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    // 預填 14 天 × 3 個主要時段（上午 / 下午 / 晚上）
    var rows = [];
    var startDate = new Date(SETUP_CFG_.DEFAULT_START_DATE + 'T00:00:00');
    var defaultSlots = ['上午', '下午', '晚上'];

    for (var d = 1; d <= SETUP_CFG_.TOTAL_DAYS; d++) {
      var cur = new Date(startDate.getTime());
      cur.setDate(startDate.getDate() + (d - 1));
      var dateStr = Utilities.formatDate(cur, 'Asia/Taipei', 'yyyy-MM-dd');
      var phase = d <= SETUP_CFG_.SOLO_DAYS ? 'Solo' : 'Family';

      for (var s = 0; s < defaultSlots.length; s++) {
        var r = rows.length + 2; // 1-indexed sheet row
        rows.push([
          d,
          dateStr,
          phase,
          defaultSlots[s],
          '',
          buildXlookupFormula_(r, 'E'), // name
          buildXlookupFormula_(r, 'C'), // area
          buildXlookupFormula_(r, 'D'), // category
          buildXlookupFormula_(r, 'H'), // maps_url
          buildXlookupFormula_(r, 'F'), // booking_req
          buildXlookupFormula_(r, 'G'), // dec_notice
          '',
          '',
        ]);
      }
    }
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }

  sheet.setFrozenRows(1);
  sheet.setTabColor('#BD9B56');
  styleHeaderRow_(sheet, headers.length, '#173E32');

  // 標示 XLOOKUP 自動欄位表頭為深青灰，提醒勿手動覆寫
  sheet.getRange(1, 6, 1, 6).setBackground('#335C52');

  var widths = [55, 105, 80, 80, 95, 200, 110, 100, 200, 105, 210, 200, 260];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }

  var maxRows = Math.max(sheet.getMaxRows() - 1, 200);
  var spotsSheet = ss.getSheetByName(SETUP_CFG_.SHEETS.SPOTS);

  // Data Validation
  applyDropdown_(sheet.getRange(2, 3, maxRows, 1), ['Solo', 'Family'], false);
  applyDropdown_(sheet.getRange(2, 4, maxRows, 1), SETUP_CFG_.OPTIONS.TIME_SLOTS, true);
  if (spotsSheet) {
    var spotIdRule = SpreadsheetApp.newDataValidation()
      .requireValueInRange(spotsSheet.getRange('A2:A500'), true)
      .setAllowInvalid(true)
      .build();
    sheet.getRange(2, 5, maxRows, 1).setDataValidation(spotIdRule);
  }

  // 條件格式
  var rules = [];
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextContains('需預約')
      .setBackground('#FCE8E6')
      .setFontColor('#A50E0E')
      .setBold(true)
      .setRanges([sheet.getRange(2, 10, maxRows, 1)])
      .build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenCellNotEmpty()
      .setBackground('#FEF7E0')
      .setFontColor('#B06000')
      .setBold(true)
      .setRanges([sheet.getRange(2, 11, maxRows, 1)])
      .build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Solo')
      .setBackground('#E7EEF7')
      .setFontColor('#203F64')
      .setBold(true)
      .setRanges([sheet.getRange(2, 3, maxRows, 1)])
      .build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Family')
      .setBackground('#ECF0E7')
      .setFontColor('#173E32')
      .setBold(true)
      .setRanges([sheet.getRange(2, 3, maxRows, 1)])
      .build()
  );
  sheet.setConditionalFormatRules(rules);

  return sheet;
}

/**
 * 建立與設定 04_Private（機密留存，絕不對外同步）
 */
function setupPrivateSheet_(ss) {
  var sheet = ss.getSheetByName(SETUP_CFG_.SHEETS.PRIVATE);
  if (!sheet) {
    sheet = ss.insertSheet(SETUP_CFG_.SHEETS.PRIVATE);
  }

  var headers = [
    'category',
    'item_name',
    'booking_code',
    'date_or_period',
    'contact_or_url',
    'notes',
  ];

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet
      .getRange(1, 1)
      .setNote('⚠️ 內部機密分頁：同步腳本 sync-to-github.gs 已強制白名單隔離，絕對不會讀取或輸出此分頁。');

    var sampleRows = [
      ['住宿', '基地飯店：京都二條城南（待填入飯店名稱）', 'RES-XXXXX', '2027-12-11 ~ 2027-12-24', '', '僅供內部查閱，不會公開至網頁'],
      ['票券', '關西機場 HARUKA / ICOCA / 新幹線憑證', '', '2027-12-11', '', ''],
      ['緊急聯絡', '台北駐大阪經濟文化辦事處（緊急救助）', '+81-90-8794-4568', '全旅程', 'https://www.roc-taiwan.org/jposa/', '日本報警 110 / 救護車 119'],
    ];
    sheet.getRange(2, 1, sampleRows.length, headers.length).setValues(sampleRows);
  }

  sheet.setFrozenRows(1);
  sheet.setTabColor('#B71C1C');
  styleHeaderRow_(sheet, headers.length, '#8B1E24');

  var widths = [110, 260, 170, 160, 240, 280];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }

  return sheet;
}

/**
 * 產生 XLOOKUP 公式字串（依 spot_id 自動從 02_Spots_DB 帶入欄位）
 */
function buildXlookupFormula_(rowNum, targetColLetter) {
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

/**
 * 套用表頭統一視覺樣式
 */
function styleHeaderRow_(sheet, colCount, bgHex) {
  var range = sheet.getRange(1, 1, 1, colCount);
  range
    .setBackground(bgHex)
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 34);
}

/**
 * 套用欄位下拉選單驗證
 */
function applyDropdown_(range, values, allowInvalid) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(Boolean(allowInvalid))
    .build();
  range.setDataValidation(rule);
}
