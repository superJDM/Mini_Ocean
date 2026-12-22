var app = getApp();
var recognize = require('../../utils/recognize.js');
var store = require('../../utils/store.js');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    src: '',
    analyzing: true,
    progressText: '读取画面…',
    main: null,
    others: [],
    hint: '',
    featureTags: [],
    methodNote: '演示版引擎：本地色彩特征匹配，不上传图片',
    saved: false
  },

  onLoad: function (options) {
    var g = app.globalData;
    var src = '';
    if (options && options.src) {
      try {
        src = decodeURIComponent(options.src);
      } catch (e) {
        src = options.src;
      }
    }
    this.setData({
      statusBarHeight: g.statusBarHeight,
      navBarHeight: g.navBarHeight,
      src: src
    });
    if (src) {
      this.run(src, 260);
    } else {
      this.setData({ analyzing: false, progressText: '' });
    }
  },

  onUnload: function () {
    if (this.timer) clearTimeout(this.timer);
    if (this.textTimer) clearTimeout(this.textTimer);
  },

  run: function (src, delay) {
    var that = this;
    that.setData({ analyzing: true, main: null, others: [], progressText: '读取画面…', src: src, saved: false });

    this.timer = setTimeout(function () {
      that.setData({ progressText: '提取色彩特征…' });
      recognize.analyze(that, 'probe', src).then(function (features) {
        that.setData({ progressText: '与图鉴比对…' });
        that.finish(features, src);
      }).catch(function () {
        var fb = recognize.fallbackFeatures(src);
        that.finish(fb, src);
      });
    }, delay || 220);
  },

  finish: function (features, src) {
    var result = recognize.rank(features);
    var main = result.results[0];
    var others = result.results.slice(1, 4);

    var tags = [];
    tags.push({ k: '主色', v: features.hueName });
    tags.push({ k: '饱和度', v: Math.round(features.sat) + '%' });
    tags.push({ k: '蓝调', v: Math.round(features.blue * 100) + '%' });

    var that = this;
    setTimeout(function () {
      that.setData({
        analyzing: false,
        progressText: '',
        main: main,
        others: others,
        hint: result.hint,
        featureTags: tags
      });
      that.save(src, main);
    }, 420);
  },

  save: function (src, main) {
    var that = this;
    if (!main || that.data.saved) return;
    store.saveRecord(src, {
      speciesId: main.id,
      name: main.name,
      latin: main.latin,
      match: main.confidence,
      color: main.color
    }, function () {
      that.setData({ saved: true });
    });
  },

  pickAgain: function () {
    var that = this;
    function done(path) {
      if (!path) return;
      that.run(path, 60);
    }
    function fail() {}
    if (wx.chooseMedia) {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['camera', 'album'],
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
        sourceType: ['camera', 'album'],
        sizeType: ['compressed'],
        success: function (res) { done(res.tempFilePaths && res.tempFilePaths[0]); },
        fail: fail
      });
    }
  },

  openDetail: function (e) {
    var id = (e && e.currentTarget && e.currentTarget.dataset.id) || (this.data.main && this.data.main.id);
    if (!id) return;
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  },

  openMainDetail: function () {
    if (this.data.main) this.openDetail({ currentTarget: { dataset: { id: this.data.main.id } } });
  },

  goBack: function () {
    var pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
    } else {
      wx.switchTab({ url: '/pages/index/index' });
    }
  }
});
