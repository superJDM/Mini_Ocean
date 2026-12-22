var app = getApp();
var speciesData = require('../../data/species.js');
var store = require('../../utils/store.js');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    item: null,
    params: [],
    extras: [],
    similar: [],
    fav: false,
    missing: false
  },

  onLoad: function (options) {
    var g = app.globalData;
    var id = options && options.id;
    var sp = speciesData.getById(id);

    this.setData({
      statusBarHeight: g.statusBarHeight,
      navBarHeight: g.navBarHeight
    });

    if (!sp) {
      this.setData({ missing: true });
      return;
    }

    var params = [
      { k: '光照', v: sp.light },
      { k: '水流', v: sp.flow },
      { k: '水温', v: sp.temp },
      { k: '盐度', v: sp.salinity },
      { k: 'KH', v: sp.kh },
      { k: '难度', v: sp.difficulty }
    ];

    var extras = [];
    if (sp.size) extras.push({ k: '体型', v: sp.size });
    if (sp.diet) extras.push({ k: '食性', v: sp.diet });
    if (sp.temperament) extras.push({ k: '性格', v: sp.temperament });
    if (sp.reefSafe) extras.push({ k: '珊瑚兼容', v: sp.reefSafe });

    var similar = [];
    if (sp.similar) {
      for (var i = 0; i < sp.similar.length; i++) {
        var s = speciesData.getById(sp.similar[i]);
        if (s) {
          similar.push({ id: s.id, name: s.name, latin: s.latin, img: s.img, color: s.color });
        }
      }
    }

    this.setData({
      item: sp,
      params: params,
      extras: extras,
      similar: similar,
      fav: store.isFavorite(sp.id)
    });

    wx.setNavigationBarTitle({ title: sp.name });
  },

  toggleFav: function () {
    if (!this.data.item) return;
    var on = store.toggleFavorite(this.data.item.id);
    this.setData({ fav: on });
    wx.showToast({
      title: on ? '已收藏' : '已取消收藏',
      icon: 'none',
      duration: 1200
    });
  },

  goBack: function () {
    var pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
    } else {
      wx.switchTab({ url: '/pages/index/index' });
    }
  },

  goSimilar: function (e) {
    var id = e.currentTarget.dataset.id;
    wx.redirectTo({ url: '/pages/detail/detail?id=' + id });
  },

  goShoot: function () {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
