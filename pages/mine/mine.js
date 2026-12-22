var app = getApp();
var store = require('../../utils/store.js');
var speciesData = require('../../data/species.js');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    history: [],
    favorites: [],
    favCount: 0
  },

  onLoad: function () {
    var g = app.globalData;
    this.setData({
      statusBarHeight: g.statusBarHeight,
      navBarHeight: g.navBarHeight
    });
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
    this.refresh();
  },

  refresh: function () {
    var history = store.getHistory();
    var favIds = store.getFavorites();
    var favorites = [];
    for (var i = 0; i < favIds.length; i++) {
      var sp = speciesData.getById(favIds[i]);
      if (sp) {
        favorites.push({ id: sp.id, name: sp.name, latin: sp.latin, img: sp.img, difficulty: sp.difficulty });
      }
    }
    this.setData({
      history: history,
      favorites: favorites,
      favCount: favorites.length
    });
  },

  openSpecies: function (e) {
    var id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  removeOne: function (e) {
    var id = e.currentTarget.dataset.id;
    var that = this;
    wx.showModal({
      title: '删除这条记录？',
      content: '只删除本地记录，不影响图鉴内容。',
      confirmText: '删除',
      confirmColor: '#ff7b8a',
      success: function (res) {
        if (res.confirm) {
          store.removeRecord(id);
          that.refresh();
        }
      }
    });
  },

  clearAll: function () {
    var that = this;
    if (!that.data.history.length) return;
    wx.showModal({
      title: '清空识别记录？',
      content: '将删除全部本地记录与缓存的照片，无法恢复。',
      confirmText: '清空',
      confirmColor: '#ff7b8a',
      success: function (res) {
        if (res.confirm) {
          store.clearHistory();
          that.refresh();
          wx.showToast({ title: '已清空', icon: 'none' });
        }
      }
    });
  },

  goShoot: function () {
    wx.switchTab({ url: '/pages/index/index' });
  },

  goLibrary: function () {
    wx.switchTab({ url: '/pages/library/library' });
  }
});
