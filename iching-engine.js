/**
 * 易经六爻铜钱起卦引擎
 *
 * 纯 JavaScript，零第三方依赖，浏览器/Node 双环境运行。
 * 定位：义理解读型（卦爻辞 + 白话），非京房纳甲预测型。
 *
 * 引擎只负责数理推演与卦象定位，不负责任何卦辞/爻辞/解读文本。
 * 文本由外部内容对象按卦序号注入。
 *
 * 出处链：
 *   起卦数理 → 《易传·系辞上》"大衍之数"章
 *   摇钱法   → 《火珠林》(以钱代蓍)
 *   卦象     → 《说卦传》八经卦
 *   卦序     → 通行本《周易》文王(后天)卦序 1-64，《序卦传》
 *   变占法   → 朱熹《周易本义》《易学启蒙·考变占》，本于《左传》《国语》筮例
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define(factory);
  } else {
    root.IChingEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ═══════════════════════════════════════════
  // 一、八经卦映射 · 依《说卦传》
  // ═══════════════════════════════════════════
  var TRIGRAM_MAP = {
    '111': { name: '乾', symbol: '☰', nature: '天' },
    '000': { name: '坤', symbol: '☷', nature: '地' },
    '100': { name: '震', symbol: '☳', nature: '雷' },
    '010': { name: '坎', symbol: '☵', nature: '水' },
    '001': { name: '艮', symbol: '☶', nature: '山' },
    '110': { name: '兑', symbol: '☱', nature: '泽' },
    '101': { name: '巽', symbol: '☴', nature: '风' },
    '011': { name: '离', symbol: '☲', nature: '火' }
  };

  // ═══════════════════════════════════════════
  // 二、六十四卦映射表 · 依通行本《周易》文王卦序，《序卦传》
  //    格式：binary(下→上) → { id, name, upper(binary), lower(binary) }
  // ═══════════════════════════════════════════
  var HEXAGRAM_TABLE = (function () {
    // 64 卦定义：上卦三爻(上→下读) + 下卦三爻(上→下读) = 六爻 binary(下→上)
    // binary 存储为下→上（初爻在左，上爻在右），与起卦排列一致
    var defs = [
      { id: 1, name: "乾", upper: "111", lower: "111" },
      { id: 2, name: "坤", upper: "000", lower: "000" },
      { id: 3, name: "屯", upper: "010", lower: "001" },
      { id: 4, name: "蒙", upper: "100", lower: "010" },
      { id: 5, name: "需", upper: "111", lower: "010" },
      { id: 6, name: "訟", upper: "010", lower: "111" },
      { id: 7, name: "師", upper: "010", lower: "000" },
      { id: 8, name: "比", upper: "000", lower: "010" },
      { id: 9, name: "小畜", upper: "111", lower: "011" },
      { id: 10, name: "履", upper: "110", lower: "111" },
      { id: 11, name: "泰", upper: "111", lower: "000" },
      { id: 12, name: "否", upper: "000", lower: "111" },
      { id: 13, name: "同人", upper: "101", lower: "111" },
      { id: 14, name: "大有", upper: "111", lower: "101" },
      { id: 15, name: "謙", upper: "100", lower: "000" },
      { id: 16, name: "豫", upper: "000", lower: "001" },
      { id: 17, name: "隨", upper: "001", lower: "110" },
      { id: 18, name: "蠱", upper: "011", lower: "100" },
      { id: 19, name: "臨", upper: "110", lower: "000" },
      { id: 20, name: "觀", upper: "000", lower: "011" },
      { id: 21, name: "噬嗑", upper: "001", lower: "101" },
      { id: 22, name: "賁", upper: "101", lower: "100" },
      { id: 23, name: "剝", upper: "000", lower: "100" },
      { id: 24, name: "復", upper: "001", lower: "000" },
      { id: 25, name: "无妄", upper: "001", lower: "111" },
      { id: 26, name: "大畜", upper: "111", lower: "100" },
      { id: 27, name: "頤", upper: "100", lower: "001" },
      { id: 28, name: "大過", upper: "011", lower: "110" },
      { id: 29, name: "坎", upper: "010", lower: "010" },
      { id: 30, name: "離", upper: "101", lower: "101" },
      { id: 31, name: "咸", upper: "100", lower: "110" },
      { id: 32, name: "恆", upper: "011", lower: "001" },
      { id: 33, name: "遯", upper: "100", lower: "111" },
      { id: 34, name: "大壯", upper: "111", lower: "001" },
      { id: 35, name: "晉", upper: "000", lower: "101" },
      { id: 36, name: "明夷", upper: "101", lower: "000" },
      { id: 37, name: "家人", upper: "101", lower: "011" },
      { id: 38, name: "睽", upper: "110", lower: "101" },
      { id: 39, name: "蹇", upper: "010", lower: "100" },
      { id: 40, name: "解", upper: "001", lower: "010" },
      { id: 41, name: "損", upper: "110", lower: "100" },
      { id: 42, name: "益", upper: "001", lower: "011" },
      { id: 43, name: "夬", upper: "111", lower: "110" },
      { id: 44, name: "姤", upper: "011", lower: "111" },
      { id: 45, name: "萃", upper: "000", lower: "110" },
      { id: 46, name: "升", upper: "011", lower: "000" },
      { id: 47, name: "困", upper: "010", lower: "110" },
      { id: 48, name: "井", upper: "011", lower: "010" },
      { id: 49, name: "革", upper: "101", lower: "110" },
      { id: 50, name: "鼎", upper: "011", lower: "101" },
      { id: 51, name: "震", upper: "001", lower: "001" },
      { id: 52, name: "艮", upper: "100", lower: "100" },
      { id: 53, name: "漸", upper: "100", lower: "011" },
      { id: 54, name: "歸妹", upper: "110", lower: "001" },
      { id: 55, name: "豐", upper: "101", lower: "001" },
      { id: 56, name: "旅", upper: "100", lower: "101" },
      { id: 57, name: "巽", upper: "011", lower: "011" },
      { id: 58, name: "兌", upper: "110", lower: "110" },
      { id: 59, name: "渙", upper: "010", lower: "011" },
      { id: 60, name: "節", upper: "110", lower: "010" },
      { id: 61, name: "中孚", upper: "110", lower: "011" },
      { id: 62, name: "小過", upper: "001", lower: "100" },
      { id: 63, name: "既濟", upper: "101", lower: "010" },
      { id: 64, name: "未濟", upper: "010", lower: "101" }
    ];

    var table = {};
    var byId = {};

    defs.forEach(function (d) {
      // binary 下→上：先写下卦三爻(下→上)，再写上卦三爻(下→上)
      // 下卦 low→high = 初爻→三爻，即 lower[0]=初爻, lower[2]=三爻
      // 但我们的 lower 字符串是"上→下"读的(如 '111' 表示 ☰)，需要反转为"下→上"
      var lowerFromBottom = d.lower[2] + d.lower[1] + d.lower[0]; // 下→上
      var upperFromBottom = d.upper[2] + d.upper[1] + d.upper[0]; // 下→上
      var binary = lowerFromBottom + upperFromBottom; // 六爻 下→上 = 初→上

      var entry = {
        id: d.id,
        name: d.name,
        upper: d.upper,
        lower: d.lower,
        binary: binary
      };

      table[binary] = entry;
      byId[d.id] = entry;
    });

    return { table: table, byId: byId };
  })();

  // Unicode 卦符号，对应 id 1-64
  var HEX_SYMBOLS = [
    '', '䷀','䷁','䷂','䷃','䷄','䷅','䷆','䷇','䷈','䷉',
    '䷊','䷋','䷌','䷍','䷎','䷏','䷐','䷑','䷒','䷓',
    '䷔','䷕','䷖','䷗','䷘','䷙','䷚','䷛','䷜','䷝',
    '䷞','䷟','䷠','䷡','䷢','䷣','䷤','䷥','䷦','䷧',
    '䷨','䷩','䷪','䷫','䷬','䷭','䷮','䷯','䷰','䷱',
    '䷲','䷳','䷴','䷵','䷶','䷷','䷸','䷹','䷺','䷻',
    '䷼','䷽','䷾','䷿'
  ];

  // ═══════════════════════════════════════════
  // 三、铜钱起卦 · 依《火珠林》以钱代蓍
  //    三钱法各爻概率 6:7:8:9 = 1:3:3:1（与古揲蓍法不同，注释中注明）
  // ═══════════════════════════════════════════

  /**
   * 抛一枚铜钱
   * 依《火珠林》：有字面记 2，花面（无字）记 3
   */
  function tossCoin() {
    return Math.random() < 0.5 ? 2 : 3;
  }

  /**
   * 抛三枚铜钱得一爻
   * @returns {number} 6(老阴)|7(少阳)|8(少阴)|9(老阳)
   */
  function coinLine() {
    return tossCoin() + tossCoin() + tossCoin();
  }

  /**
   * 蓍草法一爻 · 依《易传·系辞上》"大衍之数五十，其用四十有九"
   * 概率分布 6:7:8:9 = 1:5:7:3（与三钱法不同）
   */
  function yarrowLine() {
    var stalks = 49;
    var values = [];

    for (var op = 0; op < 3; op++) {
      // "分而为二以象两"
      var east = Math.floor(Math.random() * (stalks - 1)) + 1;
      var west = stalks - east;

      // "挂一以象三" — 从西组取一根
      var held = 1;

      // "揲之以四以象四时"
      var eastRem = east % 4;
      if (eastRem === 0) eastRem = 4;
      held += eastRem;

      var westRem = (west - 1) % 4;
      if (westRem === 0) westRem = 4;
      held += westRem;

      if (op === 0) {
        // 第一变：held 为 5 或 9
        values.push(held === 9 ? 2 : 3);
        stalks = 49 - held;
      } else {
        // 第二、三变：held 为 4 或 8
        values.push(held === 8 ? 2 : 3);
        stalks = stalks - held;
      }
    }

    // 三变得一爻：6/7/8/9
    return values[0] + values[1] + values[2];
  }

  /**
   * 随机种子生成器（简单的 LCG）
   * 可选传入种子以保证可复现
   */
  function createRNG(seed) {
    if (seed === undefined || seed === null) {
      return Math.random;
    }
    var s = seed | 0;
    return function () {
      s = (s * 1664525 + 1013904223) | 0;
      return (s >>> 0) / 4294967296;
    };
  }

  // ═══════════════════════════════════════════
  // 四、阴阳转换 · 依《系辞》老变少不变
  // ═══════════════════════════════════════════

  /** 老阴(6)、老阳(9)为动爻 */
  function isMoving(val) {
    return val === 6 || val === 9;
  }

  /** 动爻翻转：老阴(6)→阳(1)，老阳(9)→阴(0)；静爻不变 */
  function flipLine(val) {
    if (val === 6) return 1; // 老阴变阳
    if (val === 9) return 0; // 老阳变阴
    return val === 7 || val === 9 ? 1 : 0;
  }

  /** 值→阴阳（用于显示）：7/9→阳，6/8→阴 */
  function isYang(val) {
    return val === 7 || val === 9;
  }

  /**
   * 六爻值数组 → 本卦 binary
   * 本卦：6→8(阴), 7→7(阳), 8→8(阴), 9→9(阳) —— 值不变，但 binary 用阴阳
   * 老阴(6)在本卦中仍为阴，老阳(9)在本卦中仍为阳
   */
  function toPrimaryBinary(lines) {
    return lines.map(function (v) {
      return isYang(v) ? '1' : '0';
    }).join('');
  }

  /**
   * 六爻值数组 → 变卦 binary
   * 变卦：动爻翻转（老阴6→阳1，老阳9→阴0），静爻保持阴阳不变
   */
  function toDerivedBinary(lines) {
    return lines.map(function (v) {
      return flipLine(v) ? '1' : '0';
    }).join('');
  }

  // ═══════════════════════════════════════════
  // 五、定卦
  // ═══════════════════════════════════════════

  function lookupHexagram(binary) {
    return HEXAGRAM_TABLE.table[binary] || null;
  }

  // ═══════════════════════════════════════════
  // 六、动爻取断规则 · 依朱熹《周易本义》变占法
  //    本于《左传》《国语》筮例
  // ═══════════════════════════════════════════

  /**
   * 根据动爻数和动爻位置，判定取断规则
   * @param {number[]} lines — 六爻值 [6|7|8|9]，初→上
   * @param {object} primary — 本卦信息
   * @param {object|null} derived — 变卦信息（无动爻则为 null）
   * @returns {object} 取断规则
   */
  function determineDuanFa(lines, primary, derived) {
    // 收集动爻位置（1=初爻 ... 6=上爻）
    var movingPositions = [];
    for (var i = 0; i < 6; i++) {
      if (isMoving(lines[i])) {
        movingPositions.push(i + 1);
      }
    }
    var n = movingPositions.length;

    var result = {
      n: n,
      movingPositions: movingPositions,
      source: null,     // '本卦' | '变卦'
      target: null,     // '卦辞' | '爻辞' | '用九' | '用六'
      positions: [],    // 涉及的爻位
      primary: null,    // 主断位置标识
      secondary: null   // 辅断位置标识
    };

    // --- 规则 0：无动爻 ---
    // "六爻皆静，以本卦卦辞断" ——《周易本义》
    if (n === 0) {
      result.source = '本卦';
      result.target = '卦辞';
      result.primary = '本卦·卦辞';
      return result;
    }

    // --- 规则 1：一爻动 ---
    // "一爻动，以本卦动爻之辞断" ——《周易本义》
    if (n === 1) {
      result.source = '本卦';
      result.target = '爻辞';
      result.positions = [movingPositions[0]];
      result.primary = '本卦·' + positionLabel(movingPositions[0], lines[movingPositions[0] - 1]);
      return result;
    }

    // --- 规则 2：二爻动 ---
    // "二爻动，以本卦二动爻之辞断，以上爻为主" ——《周易本义》
    if (n === 2) {
      result.source = '本卦';
      result.target = '爻辞';
      result.positions = movingPositions;
      // 上爻为主（位高者）
      var upper = movingPositions[0] > movingPositions[1] ? movingPositions[0] : movingPositions[1];
      var lower = movingPositions[0] < movingPositions[1] ? movingPositions[0] : movingPositions[1];
      result.primary = '本卦·' + positionLabel(upper, lines[upper - 1]) + '（主）';
      result.secondary = '本卦·' + positionLabel(lower, lines[lower - 1]) + '（辅）';
      return result;
    }

    // --- 规则 3：三爻动 ---
    // "三爻动，以本卦卦辞为主(贞)、变卦卦辞为辅(悔)断" ——《周易本义》
    if (n === 3) {
      result.source = '本卦';
      result.target = '卦辞';
      result.primary = '本卦·卦辞（贞/主）';
      result.secondary = '变卦·卦辞（悔/辅）';
      return result;
    }

    // --- 规则 4：四爻动 ---
    // "四爻动，以变卦中二静爻之辞断，以下爻为主" ——《周易本义》
    if (n === 4) {
      // 找出两个静爻
      var staticPositions = [];
      for (var j = 0; j < 6; j++) {
        if (!isMoving(lines[j])) {
          staticPositions.push(j + 1);
        }
      }
      result.source = '变卦';
      result.target = '爻辞';
      result.positions = staticPositions;
      var up4 = staticPositions[0] > staticPositions[1] ? staticPositions[0] : staticPositions[1];
      var lo4 = staticPositions[0] < staticPositions[1] ? staticPositions[0] : staticPositions[1];
      result.primary = '变卦·' + positionLabel(lo4, lines[lo4 - 1]) + '（主/下）';
      result.secondary = '变卦·' + positionLabel(up4, lines[up4 - 1]) + '（辅/上）';
      return result;
    }

    // --- 规则 5：五爻动 ---
    // "五爻动，以变卦中唯一静爻之辞断" ——《周易本义》
    if (n === 5) {
      var onlyStatic = -1;
      for (var k = 0; k < 6; k++) {
        if (!isMoving(lines[k])) {
          onlyStatic = k + 1;
          break;
        }
      }
      result.source = '变卦';
      result.target = '爻辞';
      result.positions = [onlyStatic];
      result.primary = '变卦·' + positionLabel(onlyStatic, lines[onlyStatic - 1]);
      return result;
    }

    // --- 规则 6：六爻全动 ---
    // "六爻皆动，乾取用九、坤取用六，余卦以变卦卦辞断" ——《周易本义》
    if (n === 6) {
      if (primary.id === 1) {
        // 乾卦 → 用九
        result.source = '本卦';
        result.target = '用九';
        result.primary = '本卦·用九';
      } else if (primary.id === 2) {
        // 坤卦 → 用六
        result.source = '本卦';
        result.target = '用六';
        result.primary = '本卦·用六';
      } else {
        result.source = '变卦';
        result.target = '卦辞';
        result.primary = '变卦·卦辞';
      }
      return result;
    }

    return result;
  }

  /** 爻位标签：初九/九二/.../上六 */
  function positionLabel(pos, value) {
    var labels = ['', '初', '二', '三', '四', '五', '上'];
    return labels[pos] + (isYang(value) ? '九' : '六');
  }

  // ═══════════════════════════════════════════
  // 七、主 API
  // ═══════════════════════════════════════════

  /**
   * 起卦
   * @param {object} [opts]
   * @param {number[]} [opts.lines] — 六爻值数组(6/7/8/9)，不传则随机生成
   * @param {string} [opts.method='coin'] — 'coin'(三钱法) | 'yarrow'(蓍草法)
   * @param {number} [opts.seed] — 随机种子（可选，可复现）
   * @returns {object} 卦象结果（文本字段为 null，待注入）
   */
  function cast(opts) {
    opts = opts || {};
    var method = opts.method || 'coin';
    var rng = createRNG(opts.seed);
    var originalMathRandom = Math.random;

    // 如果指定了种子，临时替换 Math.random
    if (opts.seed !== undefined && opts.seed !== null) {
      Math.random = rng;
    }

    var lines;
    if (opts.lines && opts.lines.length === 6) {
      // 用户传入六爻值（用于复现/测试）
      lines = opts.lines.slice();
      // 校验
      for (var i = 0; i < 6; i++) {
        if ([6, 7, 8, 9].indexOf(lines[i]) === -1) {
          throw new Error('爻值必须为 6/7/8/9，第' + (i + 1) + '爻为 ' + lines[i]);
        }
      }
    } else {
      // 随机起卦
      lines = [];
      var lineFn = method === 'yarrow' ? yarrowLine : coinLine;
      for (var j = 0; j < 6; j++) {
        lines.push(lineFn());
      }
    }

    // 恢复 Math.random
    if (opts.seed !== undefined && opts.seed !== null) {
      Math.random = originalMathRandom;
    }

    // 本卦
    var primaryBinary = toPrimaryBinary(lines);
    var primary = lookupHexagram(primaryBinary);
    if (!primary) {
      throw new Error('未找到本卦: binary=' + primaryBinary + ' lines=' + lines.join(','));
    }

    // 动爻
    var movingPositions = [];
    for (var k = 0; k < 6; k++) {
      if (isMoving(lines[k])) {
        movingPositions.push(k + 1);
      }
    }

    // 变卦
    var derived = null;
    if (movingPositions.length > 0) {
      var derivedBinary = toDerivedBinary(lines);
      var derivedEntry = lookupHexagram(derivedBinary);
      if (derivedEntry) {
        // 如果本卦与变卦相同（动爻翻转后 binary 不变），说明无效动爻组合
        // 例如全动时 111111→000000，本卦乾变卦坤，不同，OK
        // 但乾全动 binary 变化：111111→000000，不同，OK
        if (derivedEntry.id !== primary.id || movingPositions.length === 0) {
          derived = {
            id: derivedEntry.id,
            name: derivedEntry.name,
            upper: derivedEntry.upper,
            lower: derivedEntry.lower,
            binary: derivedEntry.binary,
            symbol: HEX_SYMBOLS[derivedEntry.id]
          };
        }
      }
    }

    // 构建本卦 lines 数组
    var primaryLines = lines.map(function (v, idx) {
      return {
        position: idx + 1,              // 1=初爻 … 6=上爻
        value: v,                        // 6/7/8/9
        yinYang: isYang(v) ? '阳' : '阴',
        moving: isMoving(v),
        label: positionLabel(idx + 1, v)
      };
    });

    // 取断
    var duanFa = determineDuanFa(lines, primary, derived);

    return {
      benGua: {
        id: primary.id,
        name: primary.name,
        symbol: HEX_SYMBOLS[primary.id],
        binary: primary.binary,
        upper: primary.upper,
        lower: primary.lower,
        lines: primaryLines
      },
      bianGua: derived,
      movingLines: movingPositions,
      duanFa: duanFa,
      _raw: {
        lines: lines.slice(),
        method: method
      }
    };
  }

  /**
   * 注入内容文本
   * @param {object} result — cast() 的返回值
   * @param {object} contentObj — 64 卦内容对象，按卦序号索引
   *   格式：{ 1: { name, judgment, judgmentTrans, image, imageTrans, lines: [{text, trans}×6], yongJiu, yongLiu }, ... }
   * @returns {object} 注入文本后的结果（新对象，不修改原 result）
   */
  function injectContent(result, contentObj) {
    var out = JSON.parse(JSON.stringify(result)); // 深拷贝

    // 注入本卦文本
    var benContent = contentObj[out.benGua.id];
    if (benContent) {
      out.benGua.judgment = benContent.judgment || null;
      out.benGua.judgmentTrans = benContent.judgmentTrans || null;
      out.benGua.image = benContent.image || null;
      out.benGua.imageTrans = benContent.imageTrans || null;
      out.benGua.summary = benContent.summary || null;
      out.benGua.pinyin = benContent.pinyin || null;
      out.benGua.nameEn = benContent.nameEn || null;

      // 注入六爻文本
      out.benGua.lines.forEach(function (line) {
        var lineContent = benContent.lines && benContent.lines[line.position - 1];
        if (lineContent) {
          line.text = lineContent.text || null;
          line.trans = lineContent.trans || null;
        }
      });

      // 用九/用六
      if (benContent.yongJiu) out.benGua.yongJiu = benContent.yongJiu;
      if (benContent.yongLiu) out.benGua.yongLiu = benContent.yongLiu;
    }

    // 注入变卦文本
    if (out.bianGua && contentObj[out.bianGua.id]) {
      var bianContent = contentObj[out.bianGua.id];
      out.bianGua.judgment = bianContent.judgment || null;
      out.bianGua.judgmentTrans = bianContent.judgmentTrans || null;
      out.bianGua.summary = bianContent.summary || null;
      out.bianGua.pinyin = bianContent.pinyin || null;
      out.bianGua.nameEn = bianContent.nameEn || null;
    }

    return out;
  }

  // ═══════════════════════════════════════════
  // 八、自带测试
  // ═══════════════════════════════════════════

  function runTests() {
    var passed = 0;
    var failed = 0;
    var errors = [];

    function assert(condition, msg) {
      if (condition) { passed++; }
      else { failed++; errors.push(msg); }
    }

    // 测试 1：乾卦全动 → 用九
    (function () {
      var r = cast({ lines: [9, 9, 9, 9, 9, 9] });
      assert(r.benGua.id === 1, '全9 → 本卦应为乾(id=1)，实际：' + r.benGua.id);
      assert(r.bianGua !== null, '全9 → 应有变卦');
      assert(r.bianGua && r.bianGua.id === 2, '全9 → 变卦应为坤(id=2)，实际：' + (r.bianGua ? r.bianGua.id : 'null'));
      assert(r.duanFa.n === 6, '全9 → 动爻数应为6');
      assert(r.duanFa.target === '用九', '乾全动 → 应用九，实际：' + r.duanFa.target);
    })();

    // 测试 2：无动爻
    (function () {
      var r = cast({ lines: [7, 8, 7, 7, 8, 7] });
      assert(r.bianGua === null, '无6/9 → 变卦应为null');
      assert(r.duanFa.n === 0, '无6/9 → 动爻数应为0');
      assert(r.duanFa.target === '卦辞', '无动爻 → 应取本卦卦辞');
    })();

    // 测试 3：一爻动
    (function () {
      var r = cast({ lines: [7, 7, 6, 7, 7, 7] }); // 第三爻动
      assert(r.duanFa.n === 1, '一动爻 → n=1');
      assert(r.duanFa.target === '爻辞', '一动爻 → 应取爻辞');
      assert(r.duanFa.positions[0] === 3, '一动爻 → 位置应为3');
      assert(r.duanFa.source === '本卦', '一动爻 → 来源应为本卦');
    })();

    // 测试 4：二爻动 → 以上爻为主
    (function () {
      var r = cast({ lines: [6, 7, 7, 7, 7, 9] }); // 初爻+上爻动
      assert(r.duanFa.n === 2, '二动爻 → n=2');
      assert(r.duanFa.target === '爻辞', '二动爻 → 应取爻辞');
      assert(r.duanFa.primary.indexOf('上九') !== -1 || r.duanFa.primary.indexOf('上六') !== -1, '二动爻 → 上爻应为主');
    })();

    // 测试 5：三爻动 → 本卦卦辞(贞) + 变卦卦辞(悔)
    (function () {
      var r = cast({ lines: [6, 6, 7, 7, 7, 9] });
      assert(r.duanFa.n === 3, '三动爻 → n=3');
      assert(r.duanFa.target === '卦辞', '三动爻 → 应取卦辞');
      assert(r.duanFa.primary.indexOf('本卦') !== -1 && r.duanFa.secondary && r.duanFa.secondary.indexOf('变卦') !== -1,
        '三动爻 → 本卦贞+变卦悔');
    })();

    // 测试 6：四爻动 → 变卦静爻，以下爻为主
    (function () {
      var r = cast({ lines: [6, 6, 6, 7, 8, 9] }); // 四、五爻静
      assert(r.duanFa.n === 4, '四动爻 → n=4');
      assert(r.duanFa.source === '变卦', '四动爻 → 来源应为变卦');
      assert(r.duanFa.target === '爻辞', '四动爻 → 应取爻辞');
      assert(r.duanFa.primary.indexOf('主') !== -1 || r.duanFa.primary.indexOf('下') !== -1, '四动爻 → 下爻应为主');
    })();

    // 测试 7：五爻动 → 变卦唯一静爻
    (function () {
      var r = cast({ lines: [6, 6, 6, 6, 7, 9] }); // 仅第五爻静
      assert(r.duanFa.n === 5, '五动爻 → n=5');
      assert(r.duanFa.source === '变卦', '五动爻 → 来源应为变卦');
      assert(r.duanFa.positions.length === 1, '五动爻 → 应只有1个静爻位');
    })();

    // 测试 8：概率校验（三钱法 10000 次）
    (function () {
      var counts = { 6: 0, 7: 0, 8: 0, 9: 0 };
      for (var i = 0; i < 10000; i++) {
        for (var j = 0; j < 6; j++) {
          var v = coinLine();
          counts[v]++;
        }
      }
      var total = 60000;
      var ratio6 = counts[6] / total;
      var ratio7 = counts[7] / total;
      var ratio8 = counts[8] / total;
      var ratio9 = counts[9] / total;

      // 理论：6=1/8=0.125, 7=3/8=0.375, 8=3/8=0.375, 9=1/8=0.125
      assert(Math.abs(ratio6 - 0.125) < 0.02, '三钱法→6概率应≈0.125，实际：' + ratio6.toFixed(3));
      assert(Math.abs(ratio7 - 0.375) < 0.02, '三钱法→7概率应≈0.375，实际：' + ratio7.toFixed(3));
      assert(Math.abs(ratio8 - 0.375) < 0.02, '三钱法→8概率应≈0.375，实际：' + ratio8.toFixed(3));
      assert(Math.abs(ratio9 - 0.125) < 0.02, '三钱法→9概率应≈0.125，实际：' + ratio9.toFixed(3));
    })();

    // 测试 9：定卦校验
    (function () {
      // 下坎上离 = 既济(id=63)
      // 从 JSON 数据验证：既济 binary = "010101"
      var jiji = lookupHexagram('010101');
      assert(jiji !== null, '既济(010101)应能找到');
      assert(jiji && jiji.id === 63, 'binary=010101 → 既济 id=63，实际：' + (jiji ? jiji.id : 'null'));

      // 下离上坎 = 未济(id=64)
      // 从 JSON 数据验证：未济 binary = "101010"
      var weiji = lookupHexagram('101010');
      assert(weiji !== null, '未济(101010)应能找到');
      assert(weiji && weiji.id === 64, 'binary=101010 → 未济 id=64，实际：' + (weiji ? weiji.id : 'null'));
    })();

    // 测试 10：六十四卦映射表完整性
    (function () {
      var count = Object.keys(HEXAGRAM_TABLE.table).length;
      assert(count === 64, '六十四卦映射表应含64项，实际：' + count);
      for (var id = 1; id <= 64; id++) {
        assert(HEXAGRAM_TABLE.byId[id] !== undefined, '卦序号' + id + '应在byId表中');
      }
    })();

    return { passed: passed, failed: failed, total: passed + failed, errors: errors };
  }

  // ═══════════════════════════════════════════
  // 公开 API
  // ═══════════════════════════════════════════
  return {
    // 映射表
    TRIGRAM_MAP: TRIGRAM_MAP,
    HEXAGRAM_TABLE: HEXAGRAM_TABLE,
    HEX_SYMBOLS: HEX_SYMBOLS,

    // 起卦
    tossCoin: tossCoin,
    coinLine: coinLine,
    yarrowLine: yarrowLine,
    cast: cast,

    // 查询
    lookupHexagram: lookupHexagram,
    isMoving: isMoving,
    isYang: isYang,
    positionLabel: positionLabel,
    determineDuanFa: determineDuanFa,

    // 内容注入
    injectContent: injectContent,

    // 工具
    createRNG: createRNG,

    // 测试
    runTests: runTests
  };
}));
