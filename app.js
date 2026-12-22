App({
  globalData: {
    statusBarHeight: 20,
    navBarHeight: 44,
    safeBottom: 0,
    windowWidth: 375,
    historyLimit: 12
  },

  onLaunch: function () {
    var g = this.globalData;
    try {
      var win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      g.windowWidth = win.windowWidth || 375;
      g.statusBarHeight = win.statusBarHeight || 20;
      if (win.safeArea && win.screenHeight) {
        g.safeBottom = Math.max(0, win.screenHeight - win.safeArea.bottom);
      }
    } catch (e) {}

    try {
      var rect = wx.getMenuButtonBoundingClientRect();
      if (rect && rect.height) {
        g.navBarHeight = (rect.top - g.statusBarHeight) * 2 + rect.height;
      }
    } catch (e2) {}

    if (!g.navBarHeight || g.navBarHeight < 36) {
      g.navBarHeight = 44;
    }
  }
});
