// pages/index/index.js
const app = getApp();

Page({
  data: {
    currentTab: 0,
    sidebarVisible: false,
    sceneModalVisible: false,
    publicModalVisible: false,
    fuzzyModalVisible: false,
    detectionModalVisible: false,
    isDetecting: true,
    isScreenReaderEnabled: false,
    showRiskBadge: false,
    riskBadgeClass: '',
    riskBadgeText: '',
    currentScene: null
  },

  onLoad() {
    // 初始化
  },

  // 切换底部导航
  switchTab(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({ currentTab: index });
  },

  // 打开侧边栏
  openSidebar() {
    this.setData({ sidebarVisible: true });
  },

  // 关闭侧边栏
  closeSidebar() {
    this.setData({ sidebarVisible: false });
  },

  // 阻止事件冒泡
  stopPropagation() {},

  // 显示登录
  showLogin() {
    wx.showToast({
      title: '登录功能演示',
      icon: 'none'
    });
  },

  // 显示场景选择
  showSceneSelection() {
    this.closeSidebar();
    
    // 显示检测弹窗（检测中状态）
    this.setData({ 
      detectionModalVisible: true,
      isDetecting: true,
      isScreenReaderEnabled: false
    });
    
    // 模拟检测过程，延迟1秒后获取结果
    setTimeout(() => {
      // 检测是否开启了读屏功能（视障人群）
      wx.getSystemInfo({
        success: (res) => {
          // 检测是否开启了辅助功能/读屏功能
          // screenReader 为 true 表示开启了读屏功能
          const isScreenReaderEnabled = res.screenReader || false;
          
          // 显示检测结果
          this.setData({ 
            isDetecting: false,
            isScreenReaderEnabled 
          });
          
          // 显示结果1.5秒后继续
          setTimeout(() => {
            this.setData({ detectionModalVisible: false });
            
            if (isScreenReaderEnabled) {
              // 视障人群：显示隐私提示和场景选择
              this.setData({ sceneModalVisible: true });
              this.speak('当前页面有您的资产或密码等敏感信息，为保护隐私，请选择您现在的环境：选1，私密环境，直接读；选2，公共环境，建议先戴耳机');
            } else {
              // 非视障人群：直接显示银行卡信息
              this.showCardInfo();
            }
          }, 1500);
        },
        fail: () => {
          // 获取失败时，默认显示场景选择（保守策略）
          this.setData({ 
            detectionModalVisible: false,
            isDetecting: true,
            sceneModalVisible: true 
          });
          this.speak('当前页面有您的资产或密码等敏感信息，为保护隐私，请选择您现在的环境：选1，私密环境，直接读；选2，公共环境，建议先戴耳机');
        }
      });
    }, 1000);
  },

  // 场景选择
  selectScene(e) {
    const scene = e.currentTarget.dataset.scene;
    this.setData({ 
      currentScene: scene,
      sceneModalVisible: false 
    });
    
    // 记录偏好
    app.globalData.preferenceCount[scene]++;
    
    // 检查是否需要设置默认
    if (app.globalData.preferenceCount[scene] >= 3 && !app.globalData.scenePreference) {
      wx.showModal({
        title: '提示',
        content: '您已连续3次选择此环境，是否设为默认？',
        success: (res) => {
          if (res.confirm) {
            app.globalData.scenePreference = scene;
            wx.setStorageSync('scenePreference', scene);
          }
        }
      });
    }
    
    if (scene === 'private') {
      // 私密环境，直接显示信息
      this.showCardInfo();
      this.speak('正在为您读取银行卡信息');
    } else {
      // 公共环境，显示耳机确认
      this.setData({ publicModalVisible: true });
    }
  },

  // 耳机确认
  confirmHeadphone(e) {
    const choice = e.currentTarget.dataset.choice;
    this.setData({ publicModalVisible: false });
    
    if (choice === 'yes') {
      this.showCardInfo();
      this.speak('正在为您读取银行卡信息');
    } else {
      this.setData({ fuzzyModalVisible: true });
    }
  },

  // 播报方式选择
  selectBroadcast(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ fuzzyModalVisible: false });
    
    if (type === 'fuzzy') {
      this.showCardInfo();
      this.speak('余额一万多块，近期有三笔交易');
    } else {
      wx.showToast({
        title: '请佩戴耳机后重新选择',
        icon: 'none'
      });
    }
  },

  // 显示银行卡信息
  showCardInfo() {
    wx.navigateTo({
      url: '/pages/cardInfo/cardInfo'
    });
  },

  // 语音播报
  speak(text) {
    const innerAudioContext = wx.createInnerAudioContext();
    // 注意：小程序需要使用文字转语音插件或API
    // 这里仅作为示例，实际需要接入语音合成服务
    console.log('播报:', text);
  },

  // 打开AI聊天
  openAIChat() {
    wx.navigateTo({
      url: '/pages/aiChat/aiChat'
    });
  }
});
