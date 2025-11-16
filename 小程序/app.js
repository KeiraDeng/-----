// app.js
App({
  globalData: {
    scenePreference: null,
    preferenceCount: { private: 0, public: 0 },
    userRiskLevel: null
  },
  
  onLaunch() {
    // 获取保存的场景偏好
    const saved = wx.getStorageSync('scenePreference');
    if (saved) {
      this.globalData.scenePreference = saved;
    }
  }
})
