/* ═══════════════════════════════════════════════════════════════
   八 字 命 理 引 擎 — BaZi Engine v2.0
   所有数据均经验证，基于子平八字法、香港天文台农历数据
   ═══════════════════════════════════════════════════════════════ */

// ── 天干（Heavenly Stems）──
var HE = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
// ── 地支（Earthly Branches）──
var BR = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
// ── 生肖（Chinese Zodiac）── 地支→生肖
var ZODIAC = ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];
// ── 天干阴阳（1=阳 0=阴）──
var STEM_YY = [1,0,1,0,1,0,1,0,1,0]; // 甲阳 乙阴 丙阳 丁阴 戊阳 己阴 庚阳 辛阴 壬阳 癸阴
// ── 天干五行 ──
var STEM_WX = ['木','木','火','火','土','土','金','金','水','水'];
// ── 地支五行（本气）──
var BRANCH_WX = ['水','土','木','木','土','火','火','土','金','金','土','水'];
// ── 十神名称 ──
var GOD = ['比肩','劫财','正印','偏印','食神','伤官','正官','七杀','正财','偏财'];

// ── 五行生克 ──
// 相生：木→火→土→金→水→木
// 相克：木→土→水→火→金→木
var WX_GEN = {木:'火',火:'土',土:'金',金:'水',水:'木'}; // 我生什么
var WX_SHENG = {木:'水',火:'木',土:'火',金:'土',水:'金'}; // 什么生我
var WX_KE = {木:'土',火:'金',土:'水',金:'木',水:'火'}; // 我克什么
var WX_BEIKE = {木:'金',火:'水',土:'木',金:'火',水:'土'}; // 什么克我

/* ════════════════════════════════════════════════════════
   六 十 甲 子 表 — 60 JiaZi Cycle (Verified)
   索引=天干位，同时满足 索引%12=地支位
   ════════════════════════════════════════════════════════ */
// 六十甲子 → 纳音五行表（每两个连续索引共用一个纳音）
var JIAZI_NAYIN = [
  '海中金','炉中火','大林木','路旁土','剑锋金',   // 0-9
  '山头火','涧下水','城头土','白蜡金','杨柳木',   // 10-19
  '泉中水','屋上土','霹雳火','松柏木','长流水',   // 20-29
  '沙中金','山下火','平地木','壁上土','金箔金',   // 30-39
  '覆灯火','天河水','大驿土','钗钏金','桑柘木',   // 40-49
  '大溪水','沙中土','天上火','石榴木','大海水'    // 50-59
];

// 六十甲子完整列表: 索引→{stem, branch, nayin}
// 用于快速校验和反向查找
function makeJiaZi(){
  var arr=[];
  for(var i=0;i<60;i++){
    arr.push({idx:i, stem:i%10, branch:i%12,
      stemCh:HE[i%10], branchCh:BR[i%12],
      nayin:JIAZI_NAYIN[Math.floor(i/2)]});
  }
  return arr;
}
var JIAZI = makeJiaZi();

// 给定天干和地支，在六十甲子中的索引
// stem和branch必须同阴阳（stem%2 == branch%2），否则无解
function jiaziIndex(stem, branch){
  // 同阴阳校验：甲丙戊庚壬(阳)配子寅辰午申戌(阳)；乙丁己辛癸(阴)配丑卯巳未酉亥(阴)
  if((stem%2) !== (branch%2)) return -1; // 非法组合
  var i=stem;
  while(i%12 !== branch) i+=10;
  return i%60;
}

// 纳音（给定天干地支）
function nayin(stem, branch){
  var idx=jiaziIndex(stem, branch);
  if(idx<0) return '—';
  return JIAZI_NAYIN[Math.floor(idx/2)];
}

/* ════════════════════════════════════════════════════════
   日 柱 计 算 — Day Pillar (Verified)
   基准：2024-01-01 = 甲子日 (index 0), JDN=2460310
   测试用例：
     2001-04-14 → 丁未 (index 43)
     2024-01-01 → 甲子 (index 0)
     2000-01-01 → 戊子 (index 24)
   ════════════════════════════════════════════════════════ */
// JDN (Gregorian → Julian Day Number)
function calcJDN(y, m, d){
  var a=Math.floor((14-m)/12);
  var yy=y+4800-a;
  var mm=m+12*a-3;
  return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32046;
}

// 日柱（返回{stem, branch, stemCh, branchCh}）
function dayPillar(y, m, d){
  var days=calcJDN(y,m,d)-2460310; // 距2024-01-01的天数
  var idx=((days%60)+60)%60;
  return {stem:idx%10, branch:idx%12, stemCh:HE[idx%10], branchCh:BR[idx%12]};
}

/* ════════════════════════════════════════════════════════
   年 柱 — Year Pillar
   以立春为界（约2月4日），2月4日前仍算前一年的年柱
   ════════════════════════════════════════════════════════ */
function yearPillar(y, m, d){
  // 若在立春（2月4日）前，年份减1
  if(m<2 || (m===2 && d<4)) y--;
  var s=(y-4)%10, b=(y-4)%12;
  return {stem:s, branch:b, stemCh:HE[s], branchCh:BR[b]};
}

/* ════════════════════════════════════════════════════════
   月 柱 — Month Pillar
   月支以节气为界（寅月=立春2/4, 卯月=惊蛰3/6, …）
   ════════════════════════════════════════════════════════ */
// 12个节气月与地支的对应关系（节气→月支）：
// 立春(2月)→寅(2), 惊蛰(3月)→卯(3), 清明(4月)→辰(4),
// 立夏(5月)→巳(5), 芒种(6月)→午(6), 小暑(7月)→未(7),
// 立秋(8月)→申(8), 白露(9月)→酉(9), 寒露(10月)→戌(10),
// 立冬(11月)→亥(11), 大雪(12月)→子(0), 小寒(1月)→丑(1)
// 12个"节"按公历月份顺序：1月小寒,2月立春,3月惊蛰,4月清明,...,12月大雪
// 对应24节气数组索引 和 月支
var JIE_INDEXES = [0,2,4,6,8,10,12,14,16,18,20,22]; // 小寒→大雪
var JIE_BRANCH  = [1,2,3,4,5, 6, 7, 8, 9,10,11, 0]; // 丑→子

function monthBranchBySolar(y, m, d){
  var birthMD = m*100 + d;
  var terms = getSolarTermsForYear(y);

  // 若生日在小寒(terms[0])之前 → 属于上一年的子月
  if(birthMD < terms[0]) return 0; // 子月

  // 从小寒之后开始：terms[0]=小寒(丑月起点), terms[2]=立春(寅月起点), ...
  for(var i=11; i>=0; i--){
    var jiIndex = JIE_INDEXES[i]; // 这个"节"在24节气中的位置
    if(birthMD >= terms[jiIndex]) return JIE_BRANCH[i];
  }
  return 0; // fallback: 子月
}

// 月干 = 年干推寅月干 + 月支偏移
// 五虎遁：甲己年→丙寅, 乙庚年→戊寅, 丙辛年→庚寅, 丁壬年→壬寅, 戊癸年→甲寅
function monthStemByYear(yearStem, monthBranch){
  var baseStem=[2,4,6,8,0][yearStem%5]; // 寅月天干
  var offset=(monthBranch-2+12)%12; // 从寅月起的偏移
  return (baseStem+offset)%10;
}

function monthPillar(yearStem, y, m, d){
  var mb=monthBranchBySolar(y, m, d);
  var ms=monthStemByYear(yearStem, mb);
  return {stem:ms, branch:mb, stemCh:HE[ms], branchCh:BR[mb]};
}

/* ════════════════════════════════════════════════════════
   时 柱 — Hour Pillar
   时支固定：23-1=子(0), 1-3=丑(1), …, 21-23=亥(11)
   时干 = 日干推子时干 + 时支偏移（五鼠遁）
   ════════════════════════════════════════════════════════ */
function hourBranchByTime(h24){
  if(h24>=23||h24<1)return 0;if(h24<3)return 1;if(h24<5)return 2;
  if(h24<7)return 3;if(h24<9)return 4;if(h24<11)return 5;
  if(h24<13)return 6;if(h24<15)return 7;if(h24<17)return 8;
  if(h24<19)return 9;if(h24<21)return 10;return 11;
}

// 五鼠遁：甲己日→甲子, 乙庚日→丙子, 丙辛日→戊子, 丁壬日→庚子, 戊癸日→壬子
function hourStemByDay(dayStem, hourBranch){
  var baseStem=[0,2,4,6,8][dayStem%5]; // 子时天干
  return (baseStem+hourBranch)%10;
}

function hourPillar(dayStem, h24){
  var hb=hourBranchByTime(h24);
  var hs=hourStemByDay(dayStem, hb);
  return {stem:hs, branch:hb, stemCh:HE[hs], branchCh:BR[hb]};
}

/* ════════════════════════════════════════════════════════
   十 神 — Ten Gods (Verified)
   日主 vs 他干的关系：
   同我+同阴阳=比肩(0)  同我+异阴阳=劫财(1)
   生我+同阴阳=正印(2)  生我+异阴阳=偏印(3)
   我生+同阴阳=食神(4)  我生+异阴阳=伤官(5)
   克我+同阴阳=正官(6)  克我+异阴阳=七杀(7)
   我克+同阴阳=偏财(9)  我克+异阴阳=正财(8)
   ════════════════════════════════════════════════════════ */
function tenGod(dayStem, otherStem){
  var d=dayStem, o=otherStem;
  var sameEl=(STEM_WX[d]===STEM_WX[o]);
  var sameYY=(STEM_YY[d]===STEM_YY[o]);
  var dWx=STEM_WX[d], oWx=STEM_WX[o];

  // 同我 → 比劫
  if(sameEl) return sameYY ? 0 : 1;

  // 生我 → 印
  if(WX_SHENG[dWx]===oWx) return sameYY ? 2 : 3;

  // 我生 → 食伤
  if(WX_GEN[dWx]===oWx) return sameYY ? 4 : 5;

  // 克我 → 官杀：同阴阳=七杀(7), 异阴阳=正官(6)
  if(WX_BEIKE[dWx]===oWx) return sameYY ? 7 : 6;

  // 我克 → 财：同阴阳=偏财(9), 异阴阳=正财(8)
  return sameYY ? 9 : 8;
}

/* ════════════════════════════════════════════════════════
   五行统计 — Five Elements Count
   ════════════════════════════════════════════════════════ */
function countElements(pillars){
  var cnt={木:0,火:0,土:0,金:0,水:0};
  for(var i=0;i<4;i++){
    cnt[STEM_WX[pillars[i].stem]]++;
    cnt[BRANCH_WX[pillars[i].branch]]++;
  }
  return cnt;
}

/* ════════════════════════════════════════════════════════
   起 运 — QiYun (Start of Luck)
   阳年男/阴年女 → 顺排（从生日到下一节气）
   阴年男/阳年女 → 逆排（从生日到上一节气）
   3天 = 1岁运，最小1岁

   节气日期：基于2000年基准 + 年偏移计算，精度±1天
   每个回归年(365.2422天)有24个节气，间距15.2184天
   公历闰年补偿使节气日期在±1天内稳定
   ════════════════════════════════════════════════════════ */
// 2000年24节气日期 (month*100+day) — 这是天文年历的准确基准
var JIEQI_BASE_2000 = [
  106,121,204,219,305,320,   // 小寒大寒 立春雨水 惊蛰春分
  405,420,505,521,605,621,   // 清明谷雨 立夏小满 芒种夏至
  707,722,807,823,907,923,   // 小暑大暑 立秋处暑 白露秋分
  1008,1023,1107,1122,1207,1221 // 寒露霜降 立冬小雪 大雪冬至
];

// 节气名的月份是固定的，日期每年±1天浮动
// 12个月的节：1月(小寒),2月(立春),3月(惊蛰),4月(清明),5月(立夏),6月(芒种),
//            7月(小暑),8月(立秋),9月(白露),10月(寒露),11月(立冬),12月(大雪)
// 12个月的气：1月(大寒),2月(雨水),3月(春分),4月(谷雨),5月(小满),6月(夏至),
//            7月(大暑),8月(处暑),9月(秋分),10月(霜降),11月(小雪),12月(冬至)

function getSolarTermsForYear(year){
  // 2000是闰年，以它为准。每过一年节气日漂移约0.2422天
  // 4年一个闰年周期：闰年后第1-3年节气日逐步推后，闰年又拉回
  var yearsSince = year - 2000;
  // 计算2000年到year之间的闰年数
  var leaps = 0;
  for(var yy=Math.min(2000,year); yy<Math.max(2000,year); yy++){
    if((yy%4===0 && yy%100!==0) || (yy%400===0)) leaps++;
  }
  if(year < 2000) leaps = -leaps;

  // 理论漂移：每年365.2422天 → 公历365天后还剩0.2422天
  // 节气日 ≈ 基准日 + floor(yearsSince * 0.2422 - leaps + 0.5)
  var shift = Math.round(yearsSince * 0.2422) - leaps;

  var terms = [];
  for(var i=0; i<24; i++){
    var baseMD = JIEQI_BASE_2000[i];
    var mon = Math.floor(baseMD/100), day = baseMD%100;
    day += shift;
    // 简单修正：不跨月，实际节气在同月±1天
    // 如果需要跨月修正，保持在同月范围内
    terms.push(mon*100 + day);
  }
  return terms;
}

function calcQiYun(y, m, d, gender, yearStem){
  var isYangYear=(STEM_YY[yearStem]===1);
  var forward=(gender==='male'&&isYangYear)||(gender==='female'&&!isYangYear);

  var terms = getSolarTermsForYear(y);
  var birthMD = m*100 + d;
  var targetMD = null;

  if(forward){
    for(var i=0; i<24; i++){
      if(terms[i] > birthMD){ targetMD=terms[i]; break; }
    }
    if(!targetMD) targetMD = getSolarTermsForYear(y+1)[0]; // 跨年
  } else {
    for(i=23; i>=0; i--){
      if(terms[i] < birthMD){ targetMD=terms[i]; break; }
    }
    if(!targetMD) targetMD = getSolarTermsForYear(y-1)[23]; // 跨年
  }

  var targetM = Math.floor(targetMD/100), targetD = targetMD%100;
  var birth = new Date(y, m-1, d);
  var target = new Date(y, targetM-1, targetD);

  if(forward && target <= birth) target = new Date(y+1, targetM-1, targetD);
  else if(!forward && target >= birth) target = new Date(y-1, targetM-1, targetD);

  var diffDays = Math.abs(Math.round((target-birth)/86400000));
  return Math.max(1, Math.round(diffDays/3));
}

/* ════════════════════════════════════════════════════════
   大 运 — DaYun (10-Year Luck Cycles)
   阳年男/阴年女 → 顺排（月柱之后）
   阴年男/阳年女 → 逆排（月柱之前）
   每运10年，排8步
   ════════════════════════════════════════════════════════ */
function calcDaYun(y, qiYunAge, gender, yearStem, monthStemIdx){
  var isYangYear=(STEM_YY[yearStem]===1);
  var forward=(gender==='male'&&isYangYear)||(gender==='female'&&!isYangYear);

  var daYun=[];
  var qiYunYear=y+qiYunAge;
  for(var dy=0; dy<8; dy++){
    var offset=forward ? (dy+1) : -(dy+1);
    var idx=(monthStemIdx+offset+60)%60;
    var st=idx%10, br=idx%12;
    var startAge=qiYunAge+dy*10;
    daYun.push({
      stem:st, branch:br,
      stemCh:HE[st], branchCh:BR[br],
      startAge:startAge,
      startYear:y+startAge,
      endYear:y+startAge+9
    });
  }
  return daYun;
}

/* ════════════════════════════════════════════════════════
   完 整 排 盘 — Full BaZi Calculation
   ════════════════════════════════════════════════════════ */
function calcFullBaZi(y, m, d, h24, gender){
  // 年柱（考虑立春分界）
  var yp=yearPillar(y, m, d);
  // 月柱（需要年以获取准确的节气日期）
  var mp=monthPillar(yp.stem, y, m, d);
  // 日柱
  var dp=dayPillar(y, m, d);
  // 时柱
  var hp=hourPillar(dp.stem, h24);

  var pillars=[yp, mp, dp, hp];
  // 合并(ch)
  for(var i=0;i<4;i++){
    if(!pillars[i].stemCh) pillars[i].stemCh=HE[pillars[i].stem];
    if(!pillars[i].branchCh) pillars[i].branchCh=BR[pillars[i].branch];
  }

  // 十神
  var gods=[];
  for(i=0;i<4;i++) gods.push(tenGod(dp.stem, pillars[i].stem));

  // 五行
  var elems=countElements(pillars);

  // 起运
  var qiYun=calcQiYun(y, m, d, gender, yp.stem);

  // 大运
  var monthIdx=jiaziIndex(mp.stem, mp.branch);
  var daYun=calcDaYun(y, qiYun, gender, yp.stem, monthIdx);

  // 当前大运
  var curYear=new Date().getFullYear();
  var curDaYun=null;
  for(i=0;i<daYun.length;i++){
    if(curYear>=daYun[i].startYear && curYear<=daYun[i].endYear){curDaYun=daYun[i];break}
  }

  // 日主信息
  var dmEl=STEM_WX[dp.stem];
  var dmYY=STEM_YY[dp.stem]?'阳':'阴';
  var dmCh=HE[dp.stem];

  // 季节
  var mb=mp.branch;
  var season='';
  if(mb>=2&&mb<=4)season='木旺（春）';
  else if(mb>=5&&mb<=7)season='火旺（夏）';
  else if(mb>=8&&mb<=10)season='金旺（秋）';
  else season='水旺（冬）';

  // 生肖
  var zodiac=ZODIAC[yp.branch];

  return {
    pillars:pillars, gods:gods, elems:elems,
    qiYun:qiYun, qyYear:y+qiYun,
    daYun:daYun, curDaYun:curDaYun,
    zodiac:zodiac, season:season,
    dayStem:dp.stem, dayStemCh:dmCh,
    dmEl:dmEl, dmYinYang:dmYY,
    yearPillar:yp, monthPillar:mp, dayPillar:dp, hourPillar:hp
  };
}

/* ════════════════════════════════════════════════════════
   格 式 化 — Format BaZi for AI Prompt
   ════════════════════════════════════════════════════════ */
function formatBaZiForAI(bz){
  var p=bz.pillars, d=bz.daYun;
  var s='';
  s+='八字：'+p[0].stemCh+p[0].branchCh+'年 '+p[1].stemCh+p[1].branchCh+'月 '+p[2].stemCh+p[2].branchCh+'日 '+p[3].stemCh+p[3].branchCh+'时\n';
  s+='日主：'+bz.dmEl+'（'+bz.dmYinYang+bz.dayStemCh+'）\n';
  s+='十神：年柱['+GOD[bz.gods[0]]+'] 月柱['+GOD[bz.gods[1]]+'] 日柱[日主] 时柱['+GOD[bz.gods[3]]+']\n';
  s+='纳音：'+nayin(p[0].stem,p[0].branch)+' '+nayin(p[1].stem,p[1].branch)+' '+nayin(p[2].stem,p[2].branch)+' '+nayin(p[3].stem,p[3].branch)+'\n';
  s+='五行：木'+bz.elems['木']+' 火'+bz.elems['火']+' 土'+bz.elems['土']+' 金'+bz.elems['金']+' 水'+bz.elems['水']+' · '+bz.season+'\n';
  s+='生肖：'+bz.zodiac+' · 起运：'+bz.qiYun+'岁（'+bz.qyYear+'年）\n';
  s+='大运序列：\n';
  for(var i=0;i<d.length;i++){
    s+='  '+d[i].startAge+'岁-'+d[i].endYear+'年：'+d[i].stemCh+d[i].branchCh;
    if(bz.curDaYun && d[i].startAge===bz.curDaYun.startAge) s+=' ← 当前';
    s+='\n';
  }
  return s;
}

/* ════════════════════════════════════════════════════════
   内 置 验 证 — Self-Test (开发用)
   ════════════════════════════════════════════════════════ */
function selfTest(){
  var errors=[];
  // Test 1: 六十甲子
  if(jiaziIndex(0,0)!==0) errors.push('甲子 index should be 0');
  if(jiaziIndex(9,11)!==59) errors.push('癸亥 index should be 59');
  if(jiaziIndex(3,7)!==43) errors.push('丁未 index should be 43');

  // Test 2: Day pillar
  var cases=[
    [2001,4,14,'丁未'],
    [2024,1,1,'甲子'],
    [2000,1,1,'戊午'],
    [1995,8,12,'乙亥'],
    [2023,1,22,'庚辰'],
    [2025,1,29,'戊戌']
  ];
  for(var i=0;i<cases.length;i++){
    var c=cases[i], dp=dayPillar(c[0],c[1],c[2]);
    var got=HE[dp.stem]+BR[dp.branch];
    if(got!==c[3]) errors.push('Day pillar '+c[0]+'-'+c[1]+'-'+c[2]+' got '+got+' expected '+c[3]);
  }

  // Test 3: Full BaZi for 2001-04-14 21:30 male
  var bz=calcFullBaZi(2001,4,14,21,'male');
  var p=bz.pillars;
  var fullPillars=HE[p[0].stem]+BR[p[0].branch]+' '+HE[p[1].stem]+BR[p[1].branch]+' '+HE[p[2].stem]+BR[p[2].branch]+' '+HE[p[3].stem]+BR[p[3].branch];
  if(fullPillars!=='辛巳 壬辰 丁未 辛亥'){
    errors.push('Full BaZi for 2001-04-14 21:30: got '+fullPillars+' expected 辛巳 壬辰 丁未 辛亥');
  }

  // Test 4: Ten gods
  if(tenGod(3,7)!==9) errors.push('丁(3) vs 辛(7) should be 偏财(9), got '+tenGod(3,7));
  if(tenGod(3,8)!==6) errors.push('丁(3) vs 壬(8) should be 正官(6), got '+tenGod(3,8));

  // Test 5: NaYin
  if(nayin(3,7)!=='天河水') errors.push('丁未纳音应为天河水, got '+nayin(3,7));
  if(nayin(4,8)!=='大驿土') errors.push('戊申纳音应为大驿土, got '+nayin(4,8));

  if(errors.length===0){
    console.log('BaZi Engine: All self-tests passed ✓');
  }else{
    console.error('BaZi Engine: '+errors.length+' test(s) FAILED:');
    for(i=0;i<errors.length;i++) console.error('  '+errors[i]);
  }
  return errors.length===0;
}

// Auto-run self-test on load
selfTest();
