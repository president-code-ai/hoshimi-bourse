"use strict";

const Boards = (() => {
  // A～Hは地区、0～3は太陽・月・葉・雪。@ は銀行、+ は取引所、* は祭り、? はカード。
  // 通りの上下左右にあるマス同士はすべて行き来できる。
  const streets = [
    ["花潮みなと市", 6500, [
      "AAA0BB?1CCC",
      "A....B....C",
      "?....B....C",
      "DDDDD@EEEEE",
      "+....F....*",
      "G....F....H",
      "GGG3?FF2HHH"
    ]],
    ["苺坂と水車小径", 6700, [
      "A0BBB....",
      "A...B....",
      "A...@CCCC",
      "A...D...2",
      "1?DDD...E",
      "....*...E",
      "....+?3EE"
    ]],
    ["夕映えレンガ街", 7000, [
      "AAAAA1BBCCC",
      "0..?...B..C",
      "D..E...B..2",
      "D..E...+..F",
      "D..E...G..F",
      "D..E...G..F",
      "*?+@HHHGG3F"
    ]],
    ["白樺の湯けむり街", 7100, [
      "..0AAAABB..",
      "..C.....B..",
      "CCCDDDDDB?+",
      "1.*.....?.3",
      "EEEEE@FFFFF",
      "..G.....?..",
      "..GGHHHH2.."
    ]],
    ["銀河の二重環", 7400, [
      "A0BBBB?1C",
      "A.......C",
      "A.DD@EE.C",
      "A+D...E*C",
      "F.DD?EE.G",
      "F.......G",
      "F3HHHH?2G"
    ]],
    ["鯨島の三つ橋", 7500, [
      "AAAA?.BB3CC",
      "0...DDB...C",
      "E...D.B...C",
      "E...@FF...+",
      "E...G.F...?",
      "E...GFF...2",
      "E*1GG.?HHHH"
    ]],
    ["ひばりの風車丘", 7700, [
      "AAAA?BBCCCC",
      "0....B....3",
      "D....B....E",
      "DDD*?@FFFEE",
      "..+.....F..",
      "..?.....F..",
      "..1GGGGG2.."
    ]],
    ["茜雲の坂道", 8000, [
      "AAAAA?BBBB",
      "0.C......1",
      "D.C......E",
      "D.CC@+FF.E",
      "D......F.E",
      "3......F.2",
      "?GGGGG*F?+"
    ]],
    ["雪灯りの三連湖", 8200, [
      "0AAA.......",
      "B..AA@CC...",
      "B..?...C...",
      "B1DD...CC2E",
      "...D...+..E",
      "...D*FFF..E",
      ".......F??3"
    ]],
    ["流星大通り", 8500, [
      "..AA0BB..",
      "..A...B..",
      "?+ACCCBB?",
      "*.?...+.?",
      "3.@...D.1",
      "E.F...D.G",
      "EEF?DDDGG",
      "..F...H..",
      "..FF2HH.."
    ]],
    ["南風の島めぐり", 8700, [
      "AAA........",
      "0.A.BBB....",
      "C.?.+.B.2DD",
      "C.EEE@FFF.D",
      "CC1.E.F.?.*",
      "....E?F.G.3",
      "........GGG"
    ]],
    ["木漏れ日の並木町", 9000, [
      "0AAAABBB?1",
      "+......B.C",
      "DD?EE..F.C",
      "D.G.E..F.C",
      "D.G.E@FF*C",
      "D.G......C",
      "3?GG+HHHH2"
    ]],
    ["黄昏の劇場広場", 9400, [
      "...AABBB...",
      "C0AA...BB2D",
      "C..?...+..D",
      "C..EE@FF..D",
      "C..E...F..D",
      "?1GG...HH3*",
      "...GG?HH..."
    ]],
    ["氷晶の大回廊", 9900, [
      "A0BBCCDDDD",
      "A.B..C...3",
      "A.B..C...E",
      "AFFFF@GG?E",
      "?....+.G.E",
      "1....?.G.E",
      "*HHHHH+G2E"
    ]],
    ["星見の大祝祭", 10500, [
      "..AAA3B..",
      "..?.A.B..",
      "CCCC@BB+?",
      "0.*.D.E.2",
      "FFFDD?EEE",
      "..F.G.G..",
      "..F1GGG.."
    ]]
  ];

  // 各街区には、同じ通りに並ぶ五つの店名候補がある。
  const quarters = [
    [
      "桜波通り 桜餅屋 花見茶屋 浮世絵店 花びら文具 春風写真館",
      "灯台坂 望遠鏡店 灯りの工房 油絵画廊 岬の食堂 灯台文庫",
      "帆船町 帆布屋 マスト工房 潮読み堂 錨の酒場 船大工",
      "魚市場 朝獲れ鮮魚 干物屋 網元食堂 磯焼き屋 鯛めし亭",
      "青貝浜 真珠工房 貝殻細工 海色ガラス 珊瑚小箱 波音カフェ",
      "風待埠頭 風見鶏店 港の郵便局 海図工房 航海用品店 船乗りの宿",
      "白砂浜 泳ぎ屋 麦わら店 砂糖菓子舗 潮風ベーカリー 貸しボート",
      "南船渠 造船所 クレーン工房 釣り道具店 汽笛楽器店 旧船倉ホテル"
    ],
    [
      "苺の丘 苺狩り園 練乳工房 苺ソーダ店 ジャム工房 苺タルト店",
      "若葉道 苗木屋 風鈴店 森の本屋 木の葉便箋 楓の宿",
      "水車前 粉挽き小屋 ライ麦パン 小川の茶房 水車修理店 胡桃クッキー",
      "麦穂町 小麦問屋 麦茶屋 牧草店 麦芽工房 収穫食堂",
      "蜂蜜谷 養蜂園 蜂の巣菓子 蜜蝋ろうそく 蜂蜜トースト 花粉商店",
      "風見台 凧の工房 風車小屋 丘の喫茶 気球乗り場 野鳥観察舎",
      "牧場前 チーズ工房 羊毛店 乗馬クラブ しぼりたて乳 ソフトクリーム",
      "樫の森 きのこ堂 木靴工房 鳥笛の店 森の雑貨屋 樫の木家具"
    ],
    [
      "紅茶坂 香茶専門店 角砂糖堂 銀の匙店 紅茶サロン 夕映え喫茶",
      "西劇場 仕立て屋 花束店 舞台照明店 道化師の店 仮面工房",
      "燕小路 活版印刷所 夕刊販売所 つばめ文庫 古地図店 レコード店",
      "赤煉瓦 窯焼きパン 陶器工房 煙突掃除店 煉瓦食堂 街角写真館",
      "金時計 歯車工房 懐中時計店 からくり堂 銅細工店 鐘楼楽器店",
      "夕凪橋 橋の屋台 串団子屋 蓄音機店 橙色雑貨店 渡し船茶屋",
      "杏の庭 杏飴屋 夕陽画廊 庭師の店 果樹園食堂 杏のケーキ屋",
      "錦通り 糸巻屋 染め物工房 絨毯店 織物商会 錦の旅館"
    ],
    [
      "粉雪坂 手袋屋 結晶ガラス 雪見饅頭 そり工房 氷彫刻館",
      "白樺町 薪割り小屋 木彫り工房 白樺かご店 絵本屋 森のロッジ",
      "湯の里 温泉卵屋 手ぬぐい店 湯上がり牛乳 湯けむり食堂 雪見温泉",
      "銀氷浜 氷上釣具店 氷菓子屋 砕氷船工房 凍り豆腐店 氷湖の宿",
      "針葉林 毛糸問屋 樅の木市 針仕事店 雪靴工房 森の時計店",
      "雪灯り 灯籠工房 蝋燭屋 雪うさぎ店 火鉢商店 かまくら茶房",
      "霧氷台 珈琲焙煎所 石炭商会 毛布店 雪原写真館 霧氷ホテル",
      "冬空市 林檎煮屋 煮込み食堂 冬野菜店 氷柱飴屋 炭焼き工房"
    ],
    [
      "宵星町 星図屋 夜光時計 月見団子屋 宵の古書店 星影劇場",
      "天の川 銀砂ガラス 星屑雑貨 彗星文庫 銀河画廊 川辺の楽団",
      "夜市通り 光る飴屋 夜店の焼菓子 玩具屋台 星の風船店 屋台食堂",
      "月の門 月桂樹店 銀細工工房 満月茶房 夜行馬車 三日月ホテル",
      "星見台 天体望遠鏡 星座手帳店 星空写真館 星雲標本店 天文ドーム",
      "花火浜 火花菓子店 金魚すくい 藍染め工房 花火問屋 浜の料理亭",
      "流星橋 隕石工房 流れ星パン 星占い館 天球儀店 流星百貨店",
      "祝祭広場 紙吹雪屋 仮装衣装店 祝祭楽器店 星花の店 大祝祭ホール"
    ]
  ].map(theme => theme.map(quarter => quarter.split(" ")));

  const facilities = {
    "@": ["bank", "星見銀行"],
    "+": ["exchange", "証券取引所"],
    "*": ["festival", "お祭り広場"],
    "?": ["chance", "チャンス"]
  };
  const seals = ["太陽", "月", "葉", "雪"];
  const prices = [140, 190, 240, 285, 330];

  function build([name, target, map], id) {
    const cols = map[0].length;
    const rows = map.length;
    const theme = quarters[id % quarters.length];
    const tier = Math.floor(id / quarters.length);
    const districts = [];
    const shopCounts = Array(theme.length).fill(0);
    const tiles = [];
    const positions = map.map(() => Array(cols).fill(-1));
    const facilityCount = { "@": 0, "+": 0, "*": 0, "?": 0 };

    map.forEach((row, y) => {
      [...row].forEach((symbol, x) => {
        if (symbol === ".") return;
        const tile = { x, y, kind: "", name: "", district: -1, base: 0, seal: -1 };
        if (facilities[symbol]) {
          const [kind, title] = facilities[symbol];
          tile.kind = kind;
          const count = ++facilityCount[symbol];
          tile.name = count === 1 ? title : title + count;
        } else if (/[0-3]/.test(symbol)) {
          tile.kind = "seal";
          tile.seal = Number(symbol);
          tile.name = seals[tile.seal] + "の紋章";
        } else {
          const district = "ABCDEFGH".indexOf(symbol);
          const group = theme[(district + tier * 3) % theme.length];
          const slot = shopCounts[district]++;
          districts[district] = group[0];
          tile.kind = "shop";
          tile.district = district;
          tile.name = group[1 + (slot + tier) % 5];
          tile.base = prices[(slot * 2 + district + id) % prices.length] + 15 * tier + 5 * (district % 4);
        }
        positions[y][x] = tiles.length;
        tiles.push(tile);
      });
    });

    const links = tiles.map(({x, y}) => [
      positions[y - 1]?.[x], positions[y][x + 1],
      positions[y + 1]?.[x], positions[y][x - 1]
    ].filter(index => index >= 0));
    const bank = tiles.findIndex(tile => tile.kind === "bank");
    return { id, name, cols, rows, tiles, links, bank, districts, target };
  }
  return streets.map(build);
})();
