var app = getApp();
var store = require('../../utils/store.js');
var speciesData = require('../../data/species.js');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    history: [],
    morphColors: [],
    picking: false,
    total: 0
  },

  onLoad: function () {
    var g = app.globalData;
    var zo = speciesData.getById('zoanthus');
    var colors = [];
    if (zo && zo.morphs) {
      for (var i = 0; i < zo.morphs.length && i < 8; i++) {
        colors.push(zo.morphs[i].color);
      }
    }
    this.setData({
      statusBarHeight: g.statusBarHeight,
      navBarHeight: g.navBarHeight,
      morphColors: colors,
      total: speciesData.SPECIES.length
    });
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    var list = store.getHistory();
    this.setData({ history: list.slice(0, 3) });
  },

  takePhoto: function () {
    this.pick('camera');
  },

  pickAlbum: function () {
    this.pick('album');
  },

  pick: function (source) {
    var that = this;
    if (that.data.picking) return;
    that.setData({ picking: true });

    function done(path) {
      that.setData({ picking: false });
      if (!path) return;
      wx.navigateTo({
        url: '/pages/result/result?src=' + encodeURIComponent(path)
      });
    }

    function fail() {
      that.setData({ picking: false });
    }

    if (wx.chooseMedia) {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: [source],
        sizeType: ['compressed'],
        camera: 'back',
        success: function (res) {
          var f = res.tempFiles && res.tempFiles[0];
          done(f && f.tempFilePath);
        },
        fail: fail
      });
    } else {
      wx.chooseImage({
        count: 1,
        sourceType: [source],
        sizeType: ['compressed'],
        success: function (res) {
          done(res.tempFilePaths && res.tempFilePaths[0]);
        },
        fail: fail
      });
    }
  },

  goZoanthid: function () {
    wx.navigateTo({ url: '/pages/detail/detail?id=zoanthus' });
  },

  goLibrary: function () {
    wx.switchTab({ url: '/pages/library/library' });
  },

  goMine: function () {
    wx.switchTab({ url: '/pages/mine/mine' });
  },

  openHistory: function (e) {
    var id = e.currentTarget.dataset.id;
    if (!id) return;
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  }
});
