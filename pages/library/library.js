var app = getApp();
var speciesData = require('../../data/species.js');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    groups: [],
    activeGroup: 'all',
    keyword: '',
    list: [],
    count: 0
  },

  onLoad: function () {
    var g = app.globalData;
    this.setData({
      statusBarHeight: g.statusBarHeight,
      navBarHeight: g.navBarHeight,
      groups: speciesData.GROUPS
    });
    this.refresh('all', '');
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
  },

  refresh: function (group, keyword) {
    var list = speciesData.filterByGroup(group, keyword);
    var view = [];
    for (var i = 0; i < list.length; i++) {
      var sp = list[i];
      view.push({
        id: sp.id,
        name: sp.name,
        latin: sp.latin,
        img: sp.img,
        color: sp.color,
        groupName: sp.groupName,
        difficulty: sp.difficulty,
        tag: sp.tags[0]
      });
    }
    this.setData({ list: view, count: view.length });
  },

  onChip: function (e) {
    var key = e.currentTarget.dataset.key;
    this.setData({ activeGroup: key });
    this.refresh(key, this.data.keyword);
  },

  onSearch: function (e) {
    var kw = e.detail.value || '';
    this.setData({ keyword: kw });
    this.refresh(this.data.activeGroup, kw);
  },

  clearSearch: function () {
    this.setData({ keyword: '' });
    this.refresh(this.data.activeGroup, '');
  },

  goDetail: function (e) {
    var id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/detail/detail?id=' + id });
  }
});
