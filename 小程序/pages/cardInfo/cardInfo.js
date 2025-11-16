// pages/cardInfo/cardInfo.js
Page({
  data: {},

  onLoad() {
    // 读取页面内容
    setTimeout(() => {
      const cardInfo = `微众银行卡信息。卡号尾号8888。持卡人张三。账户余额12345点67元。近期交易：超市购物，支出128点50元。工资收入，收入8000元。餐饮消费，支出85元。`;
      this.speak(cardInfo);
    }, 500);
  },

  // 返回主页
  backToMain() {
    wx.navigateBack();
  },

  // 语音播报
  speak(text) {
    // 注意：小程序需要使用文字转语音插件或API
    console.log('播报:', text);
  }
});
