Component({
  data: {
    selected: 0,
    list: [
      { pagePath: '/pages/index/index', text: '识别' },
      { pagePath: '/pages/library/library', text: '图鉴' },
      { pagePath: '/pages/mine/mine', text: '我的' }
    ]
  },
  methods: {
    onTap: function (e) {
      var index = Number(e.currentTarget.dataset.index);
      var item = this.data.list[index];
      if (!item) return;
      if (index === this.data.selected) return;
      wx.switchTab({ url: item.pagePath });
      this.setData({ selected: index });
    }
  }
});
