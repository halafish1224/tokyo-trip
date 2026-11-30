const FIELD_MINUTES = {
  "sheet-2026-12-14-r6": 40,
  "sheet-2026-12-14-r8": 40,
  "sheet-2026-12-15-r5": 45,
  "sheet-2026-12-15-r10": 25,
  "sheet-2026-12-16-r5": 60,
  "sheet-2026-12-16-r11": 45,
  "sheet-2026-12-17-r5": 45,
  "sheet-2026-12-18-r6": 40,
  "plan-2026-12-20-1100": 30,
  "plan-1220-blue-1800": 25,
  "plan-2026-12-21-0940": 40,
  "plan-2026-12-21-1230": 60,
  "plan-2026-12-21-1545": 20,
  "plan-2026-12-21-1700": 15,
  "sheet-2026-12-22-r5": 45,
  "plan-2026-12-22-lunch": 50,
  "plan-2026-12-22-1445": 20,
  "plan-2026-12-22-1600": 25,
  "sheet-2026-12-23-r5": 20,
  "sheet-2026-12-23-r6": 45,
  "plan-2026-12-23-1400": 20,
  "plan-2026-12-23-1500": 20,
  "plan-2026-12-23-1600": 35,
  "sheet-2026-12-23-r13": 30,
  "plan-2026-12-24-1030": 45,
  "plan-2026-12-24-1130": 60,
  "plan-2026-12-25-1000": 45
};
const FIELD_STOPS = {
  "sheet-2026-12-13-r11": {
    "title": "NEX來回票購買",
    "dest": "空港第2ビル駅 JR東日本",
    "note": "出關後再購票。N’EX 來回票限 JR，12/26 搭京成回機場時，先比較 JR 去程單程。",
    "url": "https://www.jreast.co.jp/tc/pass/nex_round.html"
  },
  "sheet-2026-12-13-r12": {
    "title": "大眾交通規劃:成田機場>搭NEX>藤澤住宿據點",
    "dest": "大船駅 JR東海道線",
    "note": "搭往大船的車廂，到大船轉東海道線往藤澤。實際班次依通關時間。",
    "url": "https://timetables.jreast.co.jp/2612/train/030/031251.html"
  },
  "sheet-2026-12-13-r14": {
    "title": "湘南GATE / OK Store 物資採買",
    "dest": "オーケー藤沢店 南藤沢6-23",
    "note": "晚抵達可直接到 OK 補給，通常 08:30–21:30。",
    "url": "https://ok-corporation.jp/shop/fujisawa.html"
  },
  "sheet-2026-12-13-r16": {
    "title": "晚餐 (名代 富士蕎麥麵)",
    "dest": "名代 富士そば 藤沢店 南藤沢3-1",
    "note": "藤澤站南口圓環 KD 大樓 1F，當日晚間營業待確認。",
    "url": "https://www.fujisoba.co.jp/shop/kanagawa.html"
  },
  "sheet-2026-12-14-r6": {
    "title": "江之島全島徒步 (朝日堂 / 紀之國屋)",
    "dest": "江の島エスカー 1区",
    "note": "Escar 僅上行，下山要走階梯。濕滑時在仲見世通折返。",
    "url": "https://www.fujisawa-kanko.jp/spot/enoshima/04.html"
  },
  "sheet-2026-12-14-r8": {
    "title": "稚兒之淵與岩屋海蝕洞 (魚見亭)",
    "dest": "江の島岩屋 入口",
    "note": "營業隨季節和風浪調整，前晚及到島當日查看公告。",
    "url": "https://www.fujisawa-kanko.jp/spot/enoshima/17.html"
  },
  "sheet-2026-12-14-r13": {
    "title": "蕎麦兄 Sobanii (15:00休息，17:00開始)",
    "dest": "蕎麦兄 鵠沼海岸4-8-11",
    "note": "週一通常 11:30–15:00、17:00–21:00，晚餐最後點餐 20:30。",
    "url": "https://sobanii.com/faq/"
  },
  "sheet-2026-12-14-r14": {
    "title": "Mr Max Shonan Fujisawa Shopping Center",
    "dest": "MrMax湘南藤沢 フードコート",
    "note": "美食廣場 10:00–21:00，上一站滿座可在這裡用餐。",
    "url": "https://shounanfujisawa.mrmax.co.jp/floorguide/"
  },
  "sheet-2026-12-15-r5": {
    "title": "大船觀音寺參拜 (觀音食堂)",
    "dest": "大船観音寺 山門",
    "note": "09:00–16:00，大船西口步行約 5–10 分鐘，最後一段上坡並有階梯。",
    "url": "https://oofuna-kannon.or.jp/access/"
  },
  "sheet-2026-12-15-r10": {
    "title": "Joraku-ji",
    "dest": "常楽寺 大船5-8-29",
    "note": "09:00–16:00。若午餐延誤，先參拜再逛書店。",
    "url": "https://www.trip-kamakura.com/facility/detail.php?id=43"
  },
  "sheet-2026-12-15-r12": {
    "title": "BOOKOFF SUPER BAZAAR Kamakura Ofuna Store",
    "dest": "BOOKOFF SUPER BAZAAR 鎌倉大船店",
    "note": "10:00–21:00，適合安排在寺院關門後。",
    "url": "https://www.bookoff.co.jp/shop/shop20421.html"
  },
  "sheet-2026-12-16-r4": {
    "title": "小田原城晨間散策",
    "dest": "小田原城址公園 本丸広場",
    "note": "08:30 先看城外，天守與常盤木門館 09:00 才開館。",
    "url": "https://odawaracastle.com/info/"
  },
  "sheet-2026-12-16-r5": {
    "title": "小田原城與常盤木門",
    "dest": "小田原城天守閣 入口",
    "note": "兩館 17:00 關門，天守最晚 16:30，常盤木門館最晚 16:45 入館。",
    "url": "https://odawaracastle.com/info/"
  },
  "sheet-2026-12-16-r10": {
    "title": "UIROU Main Store（外郎博物館與和菓子屋）",
    "dest": "",
    "note": "12/16 週三固定休館。略過外郎本店及博物館，提早前往文學館。",
    "url": "https://www.odawara-kankou.com/spot/spot_area/uirou.html"
  },
  "sheet-2026-12-16-r11": {
    "title": "Odawara Museum of Literature 文學館",
    "dest": "小田原文学館 本館",
    "note": "石井富之助企畫展當期展出，10:00–16:30，最後入館 16:00。",
    "url": "https://www.city.odawara.kanagawa.jp/public-i/facilities/literature-museum/p42075.html"
  },
  "sheet-2026-12-17-r5": {
    "title": "藤澤宿歷史老街漫步",
    "dest": "ふじさわ宿交流館",
    "note": "09:00–17:00，週一休。藤澤站北口 5 號乘車處搭到藤沢橋，步行約 1 分鐘。",
    "url": "https://fujisawashuku-kouryukan.com/information.html"
  },
  "sheet-2026-12-18-r6": {
    "title": "光明寺與材木座海岸 (海邊咖啡)",
    "dest": "光明寺 山門 鎌倉市材木座6-17-19",
    "note": "冬季 07:00–16:00。鎌倉站東口 7 號搭經小坪方向巴士，光明寺前下車走約 1 分鐘。",
    "url": "https://komyoji-kamakura.or.jp/アクセス/"
  },
  "sheet-2026-12-19-r6": {
    "title": "退房前往東京市區 (大船搭NEX)",
    "dest": "大船駅 6番ホーム",
    "note": "獨旅者可選大船 11:10 的 N’EX 23 號，東京 11:57 抵達；入站先看月台顯示。",
    "url": "https://timetables.jreast.co.jp/"
  },
  "sheet-2026-12-19-r13": {
    "title": "優選為搭地鐵至飯店附近站（轉乘一次）",
    "dest": "浜町駅 明治座方面 地上エレベーター",
    "note": "B2 月台搭電梯至 B1 改札，沿明治座／A2 方向找獨立地面電梯。改札層有無障礙洗手間。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/stations/hamacho.html"
  },
  "sheet-2026-12-19-r14": {
    "title": "晚餐 薩莉亞 Saizeriya 日本橋濱町店/Jonathan's () / 成城石井或周邊超市採買",
    "dest": "サイゼリヤ 日本橋浜町店 Fタワープラザ2F",
    "note": "薩莉亞候位久可改至久松町 9-9 的 Jonathan’s，週六通常 07:00–23:30。",
    "url": "https://store-info.skylark.co.jp/map/020370/"
  },
  "sheet-2026-12-19-r16": {
    "title": "薩莉亞 Saizeriya 日本橋濱町店",
    "dest": "サイゼリヤ 日本橋浜町店 Fタワープラザ2F",
    "note": "11:00–23:00。18:00 與 20:00 為同一餐的彈性時段，依家人抵達時間決定。",
    "url": "https://shop.saizeriya.co.jp/sz_restaurant/spot/detail?code=0809"
  },
  "sheet-2026-12-20-r3": {
    "title": "飯店早餐",
    "dest": "水天宮前駅 4番出口",
    "note": "走到水天宮前 4 號口搭電梯，半藏門線往澀谷免轉車。",
    "url": "https://www.tokyometro.jp/safety/barrierfree/progress/hanzomon/index.html"
  },
  "plan-2026-12-20-1100": {
    "title": "自選｜澀谷 LOFT",
    "dest": "渋谷ロフト",
    "note": "11:00–21:00；午餐前建議只逛一層。",
    "url": "https://www.loft.co.jp/shop_list/detail.php?shop_id=189"
  },
  "sheet-2026-12-20-r8": {
    "title": "敘敘苑澀谷店｜已訂位",
    "dest": "叙々苑 渋谷店 宇田川町26-2",
    "note": "保留 12:00 訂位；週日午餐 11:30–14:30，餐廳在サンルイビル 8F。",
    "url": "https://www.jojoen.co.jp/shop/jojoen/shibuya/"
  },
  "plan-1220-blue-1800": {
    "title": "自選｜青之洞窟，人多時只看入口",
    "dest": "代々木公園 ケヤキ並木 渋谷側",
    "note": "2026 點燈已公告 12/11–27，每日 17:00–22:00。18:00 可到場，擁擠時入口拍照即折返。",
    "url": "https://shibuya-aonodokutsu.jp/"
  },
  "plan-2026-12-21-0910": {
    "title": "東橫 INN 東京站新大橋前搭免費接駁至八重洲",
    "dest": "東横INN東京駅新大橋前",
    "note": "09:10 班次先到飯店大廳等候；滿座可能提早發車。",
    "url": "https://www.toyoko-inn.com/campaign/pickup/tokyo/"
  },
  "plan-2026-12-21-0940": {
    "title": "東京駅一番街 B1｜先認路，10:00 起逛角色街",
    "dest": "東京キャラクターストリート 東京駅一番街 B1",
    "note": "09:40 先認路，角色街通常 10:00–20:30。",
    "url": "https://www.tokyoeki-1bangai.co.jp/serviceguide/"
  },
  "plan-2026-12-21-1030": {
    "title": "八重洲地下街｜3COINS、Standard Products／THREEPPY",
    "dest": "3COINS ヤエチカ店",
    "note": "3COINS 10:00–21:00，Standard Products／THREEPPY 10:00–20:00。",
    "url": "https://www.yaechika.com/opening-hours/"
  },
  "plan-2026-12-21-1130": {
    "title": "走北地下自由通路到丸之內｜UNIQLO Echika fit 東京",
    "dest": "ユニクロ Echika fit 東京 丸の内地下中央口",
    "note": "B1 丸之內地下中央口改札外，週一 08:00–22:00。走地下自由通路，無須進站。",
    "url": "https://shop.jr-cross.co.jp/eki/spot/detail?code=1015195"
  },
  "plan-2026-12-21-1230": {
    "title": "KITTE 5F 根室花丸午餐｜候位久改同棟餐廳",
    "dest": "回転寿司 根室花まる KITTE丸の内店 5F",
    "note": "11:00–22:00，最後點餐 21:30，不能訂位。先看取號進度，久候改同館餐廳。",
    "url": "https://www.sushi-hanamaru.com/store/details/s11.html?p=a"
  },
  "plan-2026-12-21-1400": {
    "title": "KITTE｜MUJI to GO、1F 中庭與咖啡座；博物館週一休館",
    "dest": "MUJI to GO KITTE丸の内 3F",
    "note": "12/21 週一博物館休館，改逛 MUJI 或在中庭休息。",
    "url": "https://www.intermediatheque.jp/ja/calendar/index/y/2026/m/12"
  },
  "plan-2026-12-21-1545": {
    "title": "KITTE 6F 屋頂庭園｜俯看東京車站",
    "dest": "KITTEガーデン 丸の内 6F",
    "note": "週一通常 11:00–23:00。風雨改到 4F 舊郵局長室隔窗看東京站。",
    "url": "https://marunouchi.jp-kitte.jp/guide/facilities.jsp"
  },
  "plan-2026-12-21-1730": {
    "title": "丸大樓餐廳樓層晚餐",
    "dest": "丸ビル 5F レストラン",
    "note": "5F 有無障礙洗手間與茶房，1F 服務台可詢問館內輪椅。",
    "url": "https://www.marunouchi.com/information/barrierfree/"
  },
  "plan-2026-12-21-1855": {
    "title": "八重洲地下街 19 號出口集合｜約 19:15 搭接駁回飯店",
    "dest": "八重洲地下街 19番出口 八重洲通り",
    "note": "18:55 地面集合。可從八重洲中央口走地面過路口，免走 19 號出口階梯。晚班接駁車數問飯店。",
    "url": "https://www.toyoko-inn.com/campaign/pickup/tokyo/"
  },
  "sheet-2026-12-22-r4": {
    "title": "人形町搭日比谷線至築地",
    "dest": "築地駅 1番出口 エレベーター",
    "note": "人形町搭日比谷線往中目黑，築地站本願寺側剪票口走 1 號電梯。",
    "url": "https://www.tokyometro.jp/station/tsukiji/accessibility/index.html"
  },
  "sheet-2026-12-22-r5": {
    "title": "築地本願寺與場外市場",
    "dest": "築地本願寺 本堂",
    "note": "本堂 06:00–16:00，有坡道和電梯；參拜後再逛場外各攤。",
    "url": "https://tsukijihongwanji.jp/access/"
  },
  "plan-2026-12-22-lunch": {
    "title": "築地魚河岸食堂午餐",
    "dest": "築地魚河岸 小田原橋棟 3F",
    "note": "搭電梯到 3F。各店獨立營業，東都グリル週二通常 10:00–18:00。",
    "url": "https://www.tsukiji.or.jp/shoplist/cat-uogashi/cat-uo12/3204/"
  },
  "plan-2026-12-22-1410": {
    "title": "築地市場站搭大江戶線一站至汐留",
    "dest": "築地市場駅 A3 エレベーター",
    "note": "A3 地面電梯，搭大江戶線往大門、六本木方向一站至汐留。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/barrierfree_guide.pdf"
  },
  "plan-2026-12-22-1445": {
    "title": "日テレ大時計集合｜約 14:57 開演，15:00 報時",
    "dest": "日テレ大時計 汐留",
    "note": "14:45 集合，週二 15:00 場約 14:57 開始，強風暴雨可能停演。",
    "url": "https://www.ntv.co.jp/oo-dokei/"
  },
  "plan-2026-12-22-1520": {
    "title": "全員｜汐留前往東京鐵塔周邊",
    "dest": "赤羽橋駅 中之橋口 エレベーター",
    "note": "汐留搭大江戶線經大門到赤羽橋。搭地面電梯走中之橋口。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/kanren/pdf/barrierfree_guide.pdf"
  },
  "plan-2026-12-22-1600": {
    "title": "全員｜東京鐵塔周邊合照・短程散策",
    "dest": "東京タワー フットタウン 正面入口",
    "note": "全員外觀合照。赤羽橋交叉點可取景；風雨時到塔下 FootTown 休息。",
    "url": "https://www.tokyotower.co.jp/access/"
  },
  "sheet-2026-12-23-r5": {
    "title": "八十八淺草｜依當日開店時間",
    "dest": "八十八浅草 台東区花川戸2-14-3",
    "note": "官網可確認地址，12/23 09:30 營業待確認。未開就先去淺草寺，保留午餐時間。",
    "url": "https://www.8108kyoto.com/"
  },
  "sheet-2026-12-23-r6": {
    "title": "淺草寺與雷門",
    "dest": "浅草寺 本堂",
    "note": "冬季本堂 06:30–17:00，可搭電梯；雷門至本堂人多時留出步行緩衝。",
    "url": "https://www.senso-ji.jp/access/"
  },
  "plan-2026-12-23-1135": {
    "title": "淺草站搭銀座線直達上野",
    "dest": "浅草駅 銀座線 1番出入口 エレベーター",
    "note": "1 號出入口有電梯，銀座線往澀谷直達上野。",
    "url": "https://www.tokyometro.jp/station/asakusa/accessibility/index.html"
  },
  "sheet-2026-12-23-r8": {
    "title": "敘敘苑上野丸井店午餐",
    "dest": "叙々苑 上野マルイ店 9F",
    "note": "午餐 11:00–15:00，近 JR 廣小路口。候位久可選同樓美食區。",
    "url": "https://www.jojoen.co.jp/shop/jojoen/marui/"
  },
  "plan-2026-12-23-1400": {
    "title": "Domremy 上野站前甜點 Outlet",
    "dest": "ドンレミーアウトレット上野駅前店 上野6-15-8",
    "note": "現址上野 6-15-8 1F，全年 11:00–20:00。從丸井步行前往。",
    "url": "https://www.domremy.com/outlet/uenoshinobazu/"
  },
  "plan-2026-12-23-1500": {
    "title": "OS Drug 上野店",
    "dest": "OSドラッグ 上野店 上野6-11-5",
    "note": "地址依台東區登記。當日營業時間待確認，休息就直接去二木。",
    "url": "https://www.city.taito.lg.jp/kenkohukusi/kenkokikikanrieisei/imuyakujieisei/oshirase/iryoshisetsu_ichiran.files/R8tenponnendomatu.pdf"
  },
  "plan-2026-12-23-1600": {
    "title": "二木菓子｜伴手禮採買",
    "dest": "二木の菓子 ビック館 上野4-6-1",
    "note": "商店街名錄列 10:00–20:00；採買後再決定是否逛市集。",
    "url": "https://www.ueno-ameyoko.jp/shop/shop_186/"
  },
  "sheet-2026-12-23-r13": {
    "title": "自選｜上野公園聖誕市集，或返回飯店",
    "dest": "上野公園 袴腰広場 京成上野正面口",
    "note": "12/23 袴腰廣場 12:00–23:00、不忍池 15:00–22:00；短程只走京成上野正面口旁的袴腰廣場。",
    "url": "https://christmas-advent.jp/tokyo-ueno/"
  },
  "plan-2026-12-24-0900": {
    "title": "出發前往 JR 越谷 LakeTown 站",
    "dest": "越谷レイクタウン駅 北口",
    "note": "依北口、kaze 指標前進，可先開 JR 站內設備圖。",
    "url": "https://www.jreast.co.jp/estation/stations/1722.html"
  },
  "plan-2026-12-24-1030": {
    "title": "kaze 館集合｜商場自由逛",
    "dest": "イオンレイクタウン kaze 2F 駅側入口",
    "note": "10:30 集合，專門店與美食區一般 10:00–21:00。",
    "url": "https://laketown.aeonmall.jp/guide/hours"
  },
  "plan-2026-12-24-1130": {
    "title": "館內午餐｜一汁五穀或美食街",
    "dest": "五穀 イオンレイクタウンmori店 1F",
    "note": "11:00–22:00，最後點餐 21:00。腿累的家人可留 kaze 美食區。",
    "url": "https://www.pierthirty.co.jp/brand.php?brand=1&shop=90"
  },
  "plan-2026-12-24-1300": {
    "title": "自選｜LakeTown Outlet，或留商場坐下休息",
    "dest": "レイクタウンアウトレット インフォメーション",
    "note": "Outlet 10:00–20:00。雨天或腿累留在 kaze，先約好回程會合時間。",
    "url": "https://laketown.aeonmall.jp/guide/hours"
  },
  "plan-2026-12-24-1500": {
    "title": "自選｜mori 食品賣場採買；咖啡座會合",
    "dest": "イオンスタイルレイクタウン mori",
    "note": "先用樓層圖定位最近電梯與洗手間，再選咖啡座會合。",
    "url": "https://laketown.aeonmall.jp/floormap"
  },
  "plan-2026-12-25-1000": {
    "title": "自選｜柴又老街、帝釋天參道與高木屋",
    "dest": "高木屋老舗 柴又7-7-4",
    "note": "高木屋喫茶 10:00–16:00。先坐下喝茶，再決定是否走到帝釋天。",
    "url": "https://www.takagiya.co.jp/access2.html"
  },
  "plan-2026-12-26-1130": {
    "title": "取行李，步行到都營淺草線東日本橋站",
    "dest": "東日本橋駅 A4出口 エレベーター",
    "note": "A4 地面電梯通往押上方向第 2 月台，站內有無障礙洗手間。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/stations/higashi-nihombashi.html"
  },
  "plan-2026-12-26-1218": {
    "title": "首選｜往成田空港的エアポート快特，押上直通 Access 特急",
    "dest": "空港第2ビル駅 成田空港",
    "note": "12/26 週六班表為 12:18 東日本橋發，押上後直通 Access 特急，約 13:30 下車。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/timetable/asakusa/A15NH.html"
  },
  "plan-2026-12-26-1257": {
    "title": "備班｜錯過首選才搭，空港第2ビル約 14:10 下車",
    "dest": "空港第2ビル駅 成田空港",
    "note": "錯過首選才搭 12:57 直通班，約 14:10 下車。當天仍須查運行狀況。",
    "url": "https://www.kotsu.metro.tokyo.jp/subway/timetable/asakusa/A15NH.html"
  },
  "sheet-2026-12-26-r10": {
    "title": "報到目標｜成田 T2 出境大廳，辦理托運與安檢",
    "dest": "成田空港第2ターミナル 3F 国際線出発",
    "note": "空港第2ビル下車，循 T2 指標搭電梯至國際線 3F。櫃台號碼看當天看板。",
    "url": "https://www.narita-airport.jp/ja/flight/airline-search/cal/"
  }
};
const FIELD_DAYS = [
  [
    "中",
    "入境與兩段鐵路轉乘",
    "晚抵達先入住，OK 超市與晚餐依時間擇一。",
    "藤沢駅 南口"
  ],
  [
    "高負擔且須評估",
    "島上階梯、海風與原路折返",
    "只逛參道；岩屋封閉時改到 MrMax 用餐。",
    "MrMax 湘南藤沢 フードコート"
  ],
  [
    "中",
    "大船觀音上坡，商店街分布在車站另一側",
    "午餐前留在仲通，疲倦則省略單軌拍攝點。",
    "大船駅 仲通商店街 喫茶店"
  ],
  [
    "高",
    "城址到文學館及海岸多段步行",
    "略過週三休館的外郎；遇雨留文學館，取消海邊。",
    "報徳二宮神社 きんじろうカフェ"
  ],
  [
    "低",
    "交流館可作巴士下車後的折返點",
    "下雨留交流館；有餘力再順遊遊行寺。",
    "ふじさわ宿交流館"
  ],
  [
    "高",
    "材木座、腰越、藤澤跨區移動",
    "腰越用餐後須搭車回藤澤，14:00 遊行寺時間太緊。延誤就省略該站。",
    "鎌倉駅 東口 カフェ"
  ],
  [
    "高負擔且須評估",
    "兩組各自抵達、入境與行李轉乘",
    "家人從成田、獨旅者從藤澤出發，在浜町飯店會合。晚餐依實際抵達時間。",
    "東横INN東京駅新大橋前"
  ],
  [
    "中",
    "公園通上坡，燈區需站立",
    "保留 12:00 午餐訂位；午後留澀谷，17:30 公園通會合，累了只看燈區入口。",
    "渋谷PARCO カフェ"
  ],
  [
    "中",
    "八重洲與丸之內分處車站兩側",
    "不進閘門，走北地下自由通路。雨天選 KITTE 4F 拍站舍，18:55 回八重洲會合。",
    "丸ビル 5F 椿屋茶房"
  ],
  [
    "高",
    "築地市場擁擠，汐留看鐘後還要步行到鐵塔",
    "魚河岸午餐後坐下休息；14:45 集合看鐘，再全員拍鐵塔。疲累即省略芝公園。",
    "東京タワー フットタウン"
  ],
  [
    "中",
    "商店街人多，採買後手提行李增加",
    "八十八未開就先參拜。上野午餐後依序甜點、藥妝、二木；聖誕市集可自由分流。",
    "上野マルイ 9F"
  ],
  [
    "中",
    "跨館步行長，原路回車站",
    "10:30 在 kaze 集合；疲倦可留 kaze 吃午餐，同行者自行逛 mori 或 Outlet。",
    "イオンレイクタウン kaze フードコート"
  ],
  [
    "低",
    "自由日，柴又參道可隨時折返",
    "只走參道與高木屋；雨天可留浜町。體力充足再去帝釋天庭園。",
    "柴又 高木屋老舗"
  ],
  [
    "中",
    "拖行李，須選對地面電梯與候車方向",
    "10:00 前退房；11:30 取行李，先搭 12:18，錯過才用 12:57。運行異常優先查到機場時間。",
    "成田空港第2ターミナル"
  ]
];
const fieldState = {mode:null,stop:""};
function fieldRecord(e) {
 const fact=FIELD_STOPS[e.id];
 return !e.edited && fact?.title===e.title ? fact : null;
}

function fieldDestination(e,day){
 const fact=fieldRecord(e);
 if(fact)return fact.dest;
 if(e.edited||e.origin==='custom')return e.map||'';
 if(/住宿$|住宿據點$|入住/.test(e.title))return fieldHotel(day).ja;
 if(/未確認|場所未/.test(e.navigation||''))return '';
 if(e.navigation && e.navigation!==e.title && e.kind==='place')return e.navigation;
 return '';
}

function fieldHotel(day){return TRIP.venues.find(v=>v.id===(day.number<7?'hotel-fujisawa':'hotel-hamacho'));}

function fieldEvents(day){return day.events.filter(e=>e.time&&!e.inherited&&!/^網路抓|^地址/.test(e.title));}

function fieldInfo(e){
 const f=fieldRecord(e);
 if(f)return (FIELD_MINUTES[e.id]?'<p>建議停留約 '+FIELD_MINUTES[e.id]+' 分鐘（規劃估時，可縮短）。</p>':'')+'<p>'+h(f.note)+'</p>'+ext(f.url,'11/30 查核來源');
 const venues=(e.edited?[]:e.venueIds||[]).map(id=>TRIP.venues.find(v=>v.id===id)).filter(Boolean);
 return (e.note?'<p>'+h(e.note)+'</p>':'')+venues.map(v=>'<p>'+h([v.ja,v.exit,v.hours].filter(Boolean).join(' · '))+'</p>'+ext(v.official,'既有資料 '+(v.checked||''))).join('')+'<p class="small">依原表安排，旅行當日營業及臨時異動待確認。</p>';
}

function fieldTravelMode(a,b,day){
 if([20,21,23,25].includes(Number(day.date.slice(-2)))&&!/住宿|飯店|搭|接駁|銀座線/.test(a.title+b.title))return 'walking';
 if(day.date.endsWith('24')&&/館|Outlet|mori|kaze/.test(a.title)&&/館|Outlet|mori|kaze/.test(b.title))return 'walking';
 return 'transit';
}

function renderFieldGuide(day){
 const box=$('field-guide');
 if(!box)return;
 box.hidden=viewMode==='journal';
 if(box.hidden)return;
 const plan=FIELD_DAYS[Number(day.date.slice(-2))-13], events=fieldEvents(day);
 if(!plan||!events.length){box.hidden=true;return;}
 const mode=fieldState.mode||(viewMode==='today'?'now':'before');
 const options=(items,value,label)=>items.map(item=>'<option value="'+h(item.id)+'"'+(item.id===value?' selected':'')+'>'+h(label(item))+'</option>').join('');
 const candidates=events.filter(e=>fieldDestination(e,day));
 const timed=day.date===todayJapan()?candidates.find(e=>timeMinutes(e.time)>=japanMinutes()):null;
 const current=events.find(e=>e.id===fieldState.stop)||timed||events[0];
 const index=events.indexOf(current),dest=fieldDestination(current,day);
 const next=events.slice(index+1).find(e=>fieldDestination(e,day)&&fieldDestination(e,day)!==dest&&!/備班/.test(e.title));
 const link=(url,label)=>ext(url,label,'btn');
 const home=fieldHotel(day);
 const modeButton=(key,label)=>'<button class="btn" type="button" data-field-mode="'+key+'" aria-pressed="'+(mode===key)+'">'+label+'</button>';
 const dateLabel=d=>d.date.slice(5).replace('-','/')+' '+d.guide.area;
 const stopLabel=e=>e.time+' '+e.title;
 const hotelLink=day.number===14?link(directionsUrl('成田空港第2ターミナル'),'前往成田 T2'):home?link(directionsUrl(home.ja+' '+home.address),'從目前位置回飯店'):'';
 const nearby=dest?link(mapUrl(dest+' 周辺 公衆トイレ'),'搜尋這站附近洗手間'):'';
 let panel;
 if(mode==='now'){
  panel='<label>選擇站點<select id="field-stop">'+options(events,current.id,stopLabel)+'</select></label><h4>'+h(stopLabel(current))+'</h4>'+fieldInfo(current)+'<div class="field-links">'+(dest?link(directionsUrl(dest),'從目前位置前往這站'):'')+(next&&dest?link(directionsUrl(fieldDestination(next,day),dest,fieldTravelMode(current,next,day)),'從這裡到 '+next.title):'')+nearby+link(mapUrl(plan[3]),'休息點地圖')+hotelLink+'</div>'+(index<events.length-1?'<button class="btn" type="button" data-field-next>查看下一張站點卡</button>':'<p>已到本日最後一站。</p>');
 }else{
  const first=events.find(e=>!/早餐/.test(e.title))||events[0];
  panel='<p><strong>首項安排</strong> '+h(stopLabel(first))+'。依交通時間倒推出門時間。</p><p>前晚查看氣溫、風雨，準備外層衣物與雨具。核對訂位、票券、臨休與隔日班次。</p><div class="field-links">'+link('https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code='+(day.number<7?'140000':day.number===12?'110000':'130000'),'查看當地天氣')+link('https://traininfo.jreast.co.jp/train_info/kanto.aspx','JR 運行資訊')+link('https://www.tokyometro.jp/unkou/','Metro 運行資訊')+link('https://www.kotsu.metro.tokyo.jp/subway/schedule/','都營運行資訊')+link('https://www.keisei.co.jp/','京成運行資訊')+'</div><details><summary>逐站校正與待確認事項</summary>'+events.map(e=>'<h4>'+h(stopLabel(e))+'</h4>'+fieldInfo(e)).join('')+'</details>';
 }
 box.innerHTML='<h3>家族旅行行動指南</h3><label>行程日期<select id="field-day">'+options(familyMode?[day]:parsed.days,day.id,dateLabel)+'</select></label><div class="field-links">'+modeButton('before','前一天準備')+modeButton('now','行程當下')+'</div><p><strong>體力 · '+h(plan[0].length===1?plan[0]+'負擔':plan[0])+'</strong>　'+h(plan[1])+'</p><p>'+h(plan[2])+'</p>'+panel;
}

function fieldChange(ev){
 if(ev.target.id==='field-day'&&!familyMode){activeDay=ev.target.value;pinnedDate=true;fieldState.stop='';renderApp();$('field-day').focus();}
 if(ev.target.id==='field-stop'){fieldState.stop=ev.target.value;renderFieldGuide(selectedDay());$('field-stop').focus();}
}

function fieldClick(ev){
 const el=ev.target.closest('[data-field-mode],[data-field-next]');
 if(!el)return;
 if(el.dataset.fieldMode){fieldState.mode=el.dataset.fieldMode;renderFieldGuide(selectedDay());$('field-guide').querySelector('[aria-pressed="true"]').focus();}
 else{const sel=$('field-stop');if(sel.selectedIndex+1<sel.options.length){fieldState.stop=sel.options[sel.selectedIndex+1].value;renderFieldGuide(selectedDay());$('field-stop').focus();}}
}
document.addEventListener('change',fieldChange);
document.addEventListener('click',fieldClick);
