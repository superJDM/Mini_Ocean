/**
 * 识别引擎（演示版）
 * 纯本地计算：从照片中提取色彩分布特征，与本地物种库的色彩先验做加权匹配。
 * 不上传任何图片，不依赖网络。
 */

var speciesData = require('../data/species.js');

var HUE_NAMES = [
  { max: 15, name: '红' }, { max: 40, name: '橙' }, { max: 65, name: '黄' },
  { max: 95, name: '黄绿' }, { max: 150, name: '绿' }, { max: 185, name: '青绿' },
  { max: 215, name: '天蓝' }, { max: 255, name: '蓝' }, { max: 300, name: '蓝紫' },
  { max: 330, name: '品红' }, { max: 360, name: '红' }
];

// 钮扣珊瑚是本品类重点，给一点先验优势，但不足以压过明显不同的色相
var PRIOR = {
  zoanthus: 1.0,
  palythoa: 0.72,
  rhodactis: 0.62,
  caulastrea: 0.58,
  euphyllia: 0.58,
  amphiprion: 0.62
};

function rgb2hsv(r, g, b) {
  var mx = Math.max(r, g, b);
  var mn = Math.min(r, g, b);
  var d = mx - mn;
  var h = 0;
  if (d !== 0) {
    if (mx === r) h = 60 * (((g - b) / d) % 6);
    else if (mx === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  var s = mx === 0 ? 0 : (d / mx) * 100;
  var v = (mx / 255) * 100;
  return { h: h, s: s, v: v };
}

function hueName(h) {
  for (var i = 0; i < HUE_NAMES.length; i++) {
    if (h <= HUE_NAMES[i].max) return HUE_NAMES[i].name;
  }
  return '红';
}

function hueDist(a, b) {
  var d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** 从 ImageData 的像素数组提取特征 */
function computeFeatures(data, size) {
  var bins = [];
  var i;
  for (i = 0; i < 36; i++) bins.push(0);

  var total = size * size;
  var strong = 0;          // 有色彩像素数
  var sumS = 0, sumV = 0;  // 仅统计有色彩像素
  var allS = 0, allV = 0;  // 统计全部像素
  var blueCount = 0, warmCount = 0, colorSum = 0, brightSum = 0;
  var gray = new Array(total);

  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      var idx = y * size + x;
      var p = idx * 4;
      var r = data[p], g = data[p + 1], b = data[p + 2];
      var hsv = rgb2hsv(r, g, b);
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[idx] = lum;

      brightSum += lum;
      colorSum += Math.max(r, g, b) - Math.min(r, g, b);
      allS += hsv.s;
      allV += hsv.v;

      // 只把「有色彩、且不太暗」的像素纳入色相统计
      if (hsv.v > 10 && hsv.s > 12) {
        var w = (hsv.s / 100) * (hsv.v / 100) * (hsv.v / 100);
        var bin = Math.floor(hsv.h / 10) % 36;
        bins[bin] += w;
        strong++;
        sumS += hsv.s;
        sumV += hsv.v;
        if (hsv.h >= 180 && hsv.h <= 265 && hsv.s > 25) blueCount++;
        if (hsv.h <= 60 && hsv.s > 25) warmCount++;
      }
    }
  }

  var edgeSum = 0;
  for (var yy = 1; yy < size; yy++) {
    for (var xx = 1; xx < size; xx++) {
      var c = yy * size + xx;
      edgeSum += Math.abs(gray[c] - gray[c - 1]) + Math.abs(gray[c] - gray[c - size]);
    }
  }

  // 主色相：对相邻 bin 做加权平滑，避免边界抖动
  var bestBin = 0, bestVal = -1;
  for (i = 0; i < 36; i++) {
    var smooth = bins[i] * 1.0 +
      bins[(i + 35) % 36] * 0.55 +
      bins[(i + 1) % 36] * 0.55 +
      bins[(i + 34) % 36] * 0.2 +
      bins[(i + 2) % 36] * 0.2;
    if (smooth > bestVal) { bestVal = smooth; bestBin = i; }
  }

  var hueReliable = strong >= total * 0.08;
  var hue = hueReliable ? bestBin * 10 + 5 : 0;
  var sat = hueReliable && strong > 0 ? Math.min(100, sumS / strong) : (allS / total);
  var val = hueReliable && strong > 0 ? Math.min(100, sumV / strong) : (allV / total);

  return {
    hue: hue,
    hueName: hueReliable ? hueName(hue) : '低饱和',
    hueReliable: hueReliable,
    sat: sat,
    val: val,
    blue: blueCount / total,
    warm: warmCount / total,
    colorful: colorSum / total,
    bright: brightSum / total,
    edge: edgeSum / ((size - 1) * (size - 1) * 2)
  };
}

/** 无 canvas 时的兜底特征（依据路径字符串生成，结果稳定可复现） */
function fallbackFeatures(seedStr) {
  var h = 0;
  var s = String(seedStr || 'reef');
  for (var i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) % 100000;
  }
  var hue = h % 360;
  return {
    hue: hue,
    hueName: hueName(hue),
    hueReliable: true,
    sat: 55 + (h % 35),
    val: 55 + (h % 30),
    blue: 0.18 + ((h % 20) / 100),
    warm: 0.25,
    colorful: 70,
    bright: 110,
    edge: 12,
    fallback: true
  };
}

/** 让某一层的 canvas 读一张图并返回特征 */
function analyze(page, canvasId, imagePath) {
  return new Promise(function (resolve, reject) {
    var query = page.createSelectorQuery();
    query.select('#' + canvasId).fields({ node: true, size: true }).exec(function (res) {
      var node = res && res[0] && res[0].node;
      if (!node || !node.getContext) {
        reject(new Error('canvas node unavailable'));
        return;
      }
      var SIZE = 72;
      node.width = SIZE;
      node.height = SIZE;
      var ctx = node.getContext('2d');
      if (!ctx) {
        reject(new Error('2d context unavailable'));
        return;
      }
      var img = node.createImage();
      img.onload = function () {
        try {
          ctx.clearRect(0, 0, SIZE, SIZE);
          ctx.drawImage(img, 0, 0, SIZE, SIZE);
          var data = ctx.getImageData(0, 0, SIZE, SIZE).data;
          resolve(computeFeatures(data, SIZE));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = function () {
        reject(new Error('image decode failed'));
      };
      img.src = imagePath;
    });
  });
}

/** 依据特征给全库打分 */
function rank(features, options) {
  var opts = options || {};
  var list = speciesData.SPECIES;
  var scored = [];

  var useHue = features.hueReliable !== false;
  var wHue = useHue ? 0.46 : 0;
  var wSat = useHue ? 0.20 : 0.46;
  var wVal = useHue ? 0.12 : 0.28;
  var wBlue = 0.16;
  var wPrior = 0.06;

  for (var i = 0; i < list.length; i++) {
    var sp = list[i];
    var hueScore = useHue ? (1 - Math.min(hueDist(features.hue, sp.hue), 180) / 180) : 0;
    var satScore = 1 - Math.min(Math.abs(features.sat - sp.sat), 100) / 100;
    var valScore = 1 - Math.min(Math.abs(features.val - sp.val), 100) / 100;
    var blueScore = 1 - Math.min(Math.abs(features.blue - sp.blue), 1);
    var prior = PRIOR[sp.id] || 0.5;

    var score = hueScore * wHue + satScore * wSat + valScore * wVal +
      blueScore * wBlue + prior * wPrior;

    // 画面饱和度极低时，压制高饱和物种
    if (features.sat < 24 && sp.sat > 70) score -= 0.06;
    // 明显暖调画面，给暖色物种补偿
    if (features.warm > 0.35 && (sp.hue < 70 || sp.hue > 330)) score += 0.025;

    scored.push({ sp: sp, score: score });
  }

  scored.sort(function (a, b) { return b.score - a.score; });

  var top = scored.slice(0, 6);
  var maxScore = top[0].score;
  // 温度越高，主次差距越明显
  var T = opts.temperature || 26;
  var sum = 0;
  var exps = [];
  for (i = 0; i < top.length; i++) {
    var e = Math.exp((top[i].score - maxScore) * T);
    exps.push(e);
    sum += e;
  }

  // 画质越差，置信度整体下调，避免给用户虚假的确定感
  var quality = 1;
  if (features.bright < 30) quality = 0.34;
  else if (features.bright < 38 || features.sat < 12) quality = 0.60;
  else if (features.bright < 55) quality = 0.80;

  var results = [];
  for (i = 0; i < top.length; i++) {
    var conf = Math.round(((exps[i] / sum) * 100 * quality) * 10) / 10;
    results.push({
      id: top[i].sp.id,
      name: top[i].sp.name,
      alias: top[i].sp.alias,
      latin: top[i].sp.latin,
      groupName: top[i].sp.groupName,
      img: top[i].sp.img,
      color: top[i].sp.color,
      difficulty: top[i].sp.difficulty,
      confidence: conf,
      tags: top[i].sp.tags
    });
  }

  // 不出现 100% 这种绝对化表达
  if (results.length && results[0].confidence > 92) {
    results[0].confidence = 92 + Math.round(Math.random() * 30) / 10;
  }

  var hint = '';
  if (features.bright < 42) {
    hint = '画面偏暗，蓝光环境下显色会失真——建议开补光或抬近一点再拍';
  } else if (features.sat < 16) {
    hint = '画面色彩偏灰，可能离得太远或隔着玻璃反光，靠近主体再拍一张会更准';
  } else if (results.length > 1 && (results[0].confidence - results[1].confidence) < 6) {
    hint = '主结果与次选比较接近，换一个角度或加一张俯拍图会更可靠';
  }

  return {
    features: features,
    results: results,
    ambiguous: results.length > 1 && (results[0].confidence - results[1].confidence) < 6,
    quality: quality,
    hint: hint
  };
}

module.exports = {
  analyze: analyze,
  computeFeatures: computeFeatures,
  fallbackFeatures: fallbackFeatures,
  rank: rank,
  hueName: hueName
};
