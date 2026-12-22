/** 本地存储：识别历史 + 收藏 */
var HISTORY_KEY = 'reef_history';
var FAV_KEY = 'reef_favorites';
var LIMIT = 12;

function getHistory() {
  try {
    var arr = wx.getStorageSync(HISTORY_KEY);
    return arr && arr.length ? arr : [];
  } catch (e) {
    return [];
  }
}

function setHistory(arr) {
  try {
    wx.setStorageSync(HISTORY_KEY, arr || []);
  } catch (e) {}
}

function removeFile(path) {
  if (!path || path.indexOf('http') === 0) return;
  try {
    wx.getFileSystemManager().unlink({ filePath: path, fail: function () {} });
  } catch (e) {}
}

/** 保存一张识别记录：把临时图固化到用户目录，避免重启后失效 */
function saveRecord(tempFilePath, record, callback) {
  var fs = wx.getFileSystemManager();
  function push(path) {
    var list = getHistory();
    var item = {
      id: 'r' + Date.now(),
      time: formatTime(new Date()),
      ts: Date.now(),
      path: path || '',
      speciesId: record.speciesId || '',
      name: record.name || '',
      latin: record.latin || '',
      match: record.match || 0,
      color: record.color || '#4fc3ff'
    };
    list.unshift(item);
    while (list.length > LIMIT) {
      var last = list.pop();
      removeFile(last.path);
    }
    setHistory(list);
    if (callback) callback(item);
  }

  if (!tempFilePath) {
    push('');
    return;
  }
  fs.saveFile({
    tempFilePath: tempFilePath,
    success: function (res) {
      push(res.savedFilePath);
    },
    fail: function () {
      push(tempFilePath);
    }
  });
}

function clearHistory() {
  var list = getHistory();
  for (var i = 0; i < list.length; i++) removeFile(list[i].path);
  setHistory([]);
}

function removeRecord(id) {
  var list = getHistory();
  var next = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      removeFile(list[i].path);
    } else {
      next.push(list[i]);
    }
  }
  setHistory(next);
  return next;
}

function getFavorites() {
  try {
    var arr = wx.getStorageSync(FAV_KEY);
    return arr && arr.length ? arr : [];
  } catch (e) {
    return [];
  }
}

function isFavorite(id) {
  return getFavorites().indexOf(id) >= 0;
}

function toggleFavorite(id) {
  var list = getFavorites();
  var idx = list.indexOf(id);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.unshift(id);
  }
  try {
    wx.setStorageSync(FAV_KEY, list);
  } catch (e) {}
  return idx < 0;
}

function formatTime(d) {
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  return pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

module.exports = {
  getHistory: getHistory,
  saveRecord: saveRecord,
  clearHistory: clearHistory,
  removeRecord: removeRecord,
  getFavorites: getFavorites,
  isFavorite: isFavorite,
  toggleFavorite: toggleFavorite
};
