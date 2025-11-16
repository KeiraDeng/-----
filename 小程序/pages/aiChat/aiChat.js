// pages/aiChat/aiChat.js
const app = getApp();
const { callZhipuAI, buildSystemPrompt, testAPI } = require('../../utils/zhipuAI.js');
const { loadConsumptionData, generateDataContext } = require('../../utils/dataAnalyzer.js');

Page({
  data: {
    messages: [
      { type: 'ai', text: '您好！我是小微，微众银行的智能AI助手🤖\n\n我可以帮您：\n• 查询账单和余额\n• 分析消费习惯\n• 推荐理财产品\n• 进行风险评估\n\n请问有什么可以帮您的吗？' }
    ],
    inputValue: '',
    scrollToView: '',
    quickQueryVisible: false,
    conversationHistory: [],
    consumptionData: [] // 存储用户消费数据
  },

  onLoad() {
    // 加载消费数据
    this.loadUserData();

    // 测试API连接
    console.log('页面加载，准备测试API...');
    testAPI().then(result => {
      if (result.success) {
        console.log('✅ API连接正常');
        wx.showToast({
          title: 'AI服务已就绪',
          icon: 'success',
          duration: 2000
        });
      } else {
        console.error('❌ API连接失败');
        wx.showModal({
          title: 'API连接失败',
          content: `错误信息: ${result.error.message}\n\n请检查：\n1. 网络连接\n2. 域名白名单配置\n3. API Key是否有效`,
          showCancel: false
        });
      }
    });
  },

  // 加载用户消费数据
  loadUserData() {
    loadConsumptionData().then(data => {
      console.log('✅ 消费数据加载成功，共', data.length, '条记录');
      this.setData({ consumptionData: data });
      
      // 初始化对话历史，添加系统提示词（不带数据上下文）
      this.setData({
        conversationHistory: [
          { role: 'system', content: buildSystemPrompt() }
        ]
      });
    }).catch(error => {
      console.error('❌ 消费数据加载失败:', error);
      // 即使数据加载失败，也初始化对话历史
      this.setData({
        conversationHistory: [
          { role: 'system', content: buildSystemPrompt() }
        ]
      });
    });
  },

  // 输入框变化
  onInput(e) {
    this.setData({ inputValue: e.detail.value });
  },

  // 发送消息
  sendMessage() {
    const message = this.data.inputValue.trim();
    if (!message) return;
    
    const messages = this.data.messages;
    messages.push({ type: 'user', text: message });
    
    this.setData({ 
      messages,
      inputValue: '',
      scrollToView: `msg${messages.length - 1}`
    });
    
    this.callAI(message);
  },

  // 调用AI
  callAI(message) {
    console.log('========================================');
    console.log('用户消息:', message);
    
    const messages = this.data.messages;
    const thinkingIndex = messages.length;
    messages.push({ type: 'ai', text: '小微正在思考中...' });
    this.setData({ messages });
    
    // 生成数据上下文
    const dataContext = this.data.consumptionData.length > 0 
      ? generateDataContext(this.data.consumptionData, message)
      : '';
    
    console.log('数据上下文:', dataContext);
    
    // 构建对话历史 - 只保留最近5轮对话避免token过多
    let conversationHistory = [...this.data.conversationHistory];
    
    // 如果有数据上下文，更新系统提示词
    if (dataContext && conversationHistory.length > 0) {
      conversationHistory[0] = {
        role: 'system',
        content: buildSystemPrompt(dataContext)
      };
    }
    
    // 添加用户消息
    conversationHistory.push({
      role: 'user',
      content: message
    });
    
    // 如果对话太长，只保留系统提示词和最近的对话
    if (conversationHistory.length > 11) {
      const systemPrompt = conversationHistory[0];
      const recentMessages = conversationHistory.slice(-10);
      conversationHistory = [systemPrompt, ...recentMessages];
    }
    
    console.log('发送对话历史:', conversationHistory);
    
    // 调用智谱AI API
    callZhipuAI(conversationHistory).then(response => {
      console.log('✅ AI回复成功');
      const aiMessage = response.choices[0].message.content;
      console.log('AI回复内容:', aiMessage);
      
      // 添加AI回复到对话历史（不包含数据上下文，避免重复）
      const historyToSave = [...this.data.conversationHistory];
      historyToSave.push({
        role: 'user',
        content: message
      });
      historyToSave.push({
        role: 'assistant',
        content: aiMessage
      });
      
      // 更新显示的消息
      messages[thinkingIndex] = { type: 'ai', text: aiMessage };
      this.setData({ 
        messages,
        conversationHistory: historyToSave,
        scrollToView: `msg${thinkingIndex}`
      });
      
      console.log('========================================');
    }).catch(error => {
      console.error('========================================');
      console.error('❌ AI调用失败');
      console.error('错误码:', error.code);
      console.error('错误信息:', error.message);
      console.error('========================================');
      
      // 失败时使用备用回复
      const fallbackResponse = this.getMockAIResponse(message);
      messages[thinkingIndex] = { 
        type: 'ai', 
        text: `⚠️ AI服务暂时不可用\n\n错误: ${error.message}\n\n为您提供基础回复：\n\n${fallbackResponse}` 
      };
      this.setData({ 
        messages,
        scrollToView: `msg${thinkingIndex}`
      });
      
      // 显示详细错误信息
      wx.showModal({
        title: 'AI调用失败',
        content: error.message,
        showCancel: false
      });
    });
  },

  // 模拟AI响应
  getMockAIResponse(message) {
    const lowerMsg = message.toLowerCase();
    
    if (lowerMsg.includes('账单') || lowerMsg.includes('消费') || lowerMsg.includes('花了多少') || lowerMsg.includes('支出')) {
      return '您好！根据您的账单记录，本月总消费为 ¥3,245.80。\n\n主要支出分类：\n• 餐饮美食：¥1,280.50（39%）\n• 生活购物：¥1,125.30（35%）\n• 交通出行：¥540.00（17%）\n• 其他消费：¥300.00（9%）\n\n💡 小微建议：您的餐饮支出占比较高，建议适当控制外出就餐频率，可以尝试自己做饭，既健康又省钱哦~';
    }
    
    if (lowerMsg.includes('收入') || lowerMsg.includes('工资')) {
      return '根据您的账户记录：\n\n本月收入：¥8,000.00\n本月支出：¥3,245.80\n本月结余：¥4,754.20\n\n储蓄率：59.4%\n\n✨ 您的储蓄率非常优秀！保持这个习惯，建议将结余资金投入理财产品，让钱生钱。推荐您了解一下"活期+Plus"产品，年化收益5.08%，随时可取。';
    }
    
    if (lowerMsg.includes('理财') || lowerMsg.includes('投资')) {
      return '小微为您推荐以下理财产品：\n\n🌟 活期+Plus（推荐）\n• 年化收益：5.08%\n• 特点：正收益、随时转出、实时到账、早收益\n\n💰 活期+\n• 年化收益：1.65%（近七日）\n• 起购金额：0.01元';
    }
    
    if (lowerMsg.includes('你好') || lowerMsg.includes('您好') || lowerMsg.includes('hi')) {
      return '您好！我是小微，微众银行的智能助手 🤖\n\n很高兴为您服务！我可以帮您：\n• 查询账单和余额\n• 分析消费习惯\n• 推荐理财产品\n• 进行风险评估\n\n请问有什么可以帮您的吗？';
    }
    
    return '感谢您的提问！您可以尝试这样问我：\n\n💰 "本月消费多少？"\n📊 "生成消费报告"\n🎯 "帮我做风险评估"';
  },

  // 快速查询
  quickQuery() {
    this.setData({ quickQueryVisible: true });
  },

  closeQuickQuery() {
    this.setData({ quickQueryVisible: false });
  },

  // 查询示例
  queryExample(e) {
    const type = e.currentTarget.dataset.type;
    this.closeQuickQuery();
    
    const messages = this.data.messages;
    let query = '';
    
    if (type === '本月消费') {
      query = '帮我查询这个月花了多少钱？';
      messages.push({ type: 'user', text: query });
      this.setData({ messages, scrollToView: `msg${messages.length - 1}` });
      
      setTimeout(() => {
        this.generateBillImageFromData('month');
      }, 500);
    } else if (type === '最大支出') {
      query = '本月最大的一笔支出是什么？';
      messages.push({ type: 'user', text: query });
      this.setData({ messages, scrollToView: `msg${messages.length - 1}` });
      
      setTimeout(() => {
        this.generateBillImageFromData('max');
      }, 500);
    } else if (type === '收入统计') {
      query = '本月总收入是多少？';
      messages.push({ type: 'user', text: query });
      this.setData({ messages, scrollToView: `msg${messages.length - 1}` });
      
      setTimeout(() => {
        this.generateBillImageFromData('income');
      }, 500);
    }
  },

  // 生成报告
  generateReport() {
    const messages = this.data.messages;
    messages.push({ type: 'user', text: '生成我的消费报告' });
    this.setData({ messages, scrollToView: `msg${messages.length - 1}` });
    
    setTimeout(() => {
      this.generateReportPosterFromData();
    }, 500);
  },

  // 风险预测
  riskPrediction() {
    const messages = this.data.messages;
    messages.push({ type: 'user', text: '帮我做风险预测' });
    this.setData({ messages });
    
    setTimeout(() => {
      this.generateRiskPoster();
    }, 500);
  },

  // 从真实数据生成账单图片
  generateBillImageFromData(type) {
    const { calculateTotal, getMaxConsumption, groupByType, filterByDateRange } = require('../../utils/dataAnalyzer.js');
    const data = this.data.consumptionData;
    
    if (!data || data.length === 0) {
      wx.showToast({
        title: '数据加载中，请稍后',
        icon: 'none'
      });
      return;
    }

    // 计算本月数据（1月份）
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2025-01-31');
    const monthData = filterByDateRange(data, startDate, endDate);
    
    const ctx = wx.createCanvasContext('billCanvas', this);
    const width = 450;
    const height = 600;
    
    // 白色背景
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, width, height);
    
    // 顶部蓝色条
    ctx.setFillStyle('#4A90E2');
    ctx.fillRect(0, 0, width, 80);
    
    // 标题
    ctx.setFillStyle('white');
    ctx.setFontSize(24);
    ctx.setTextAlign('left');
    ctx.fillText('WeBank 微众银行', 30, 50);
    ctx.setFontSize(16);
    ctx.fillText('账单详情', 30, 70);
    
    if (type === 'month') {
      this.drawMonthBillFromData(ctx, monthData);
    } else if (type === 'max') {
      this.drawMaxBillFromData(ctx, monthData);
    } else if (type === 'income') {
      this.drawIncomeBillFromData(ctx, monthData);
    }
    
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'billCanvas',
          success: (res) => {
            const messages = this.data.messages;
            messages.push({ 
              type: 'ai', 
              text: '小微已为您查询到账单详情：',
              image: res.tempFilePath 
            });
            this.setData({ 
              messages,
              scrollToView: `msg${messages.length - 1}`
            });
          }
        }, this);
      }, 200);
    });
  },

  // 绘制本月账单（使用真实数据）
  drawMonthBillFromData(ctx, data) {
    const { calculateTotal, groupByType } = require('../../utils/dataAnalyzer.js');
    const total = calculateTotal(data);
    const groups = groupByType(data);
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('2025年1月账单', 30, 120);
    
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(36);
    ctx.fillText(`¥${total.toFixed(2)}`, 30, 170);
    ctx.setFillStyle('#666');
    ctx.setFontSize(14);
    ctx.fillText('本月总支出', 30, 195);
    
    // 分割线
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 220);
    ctx.lineTo(420, 220);
    ctx.stroke();
    
    // 账单明细（显示最近8条）
    const recentBills = data.slice(-8).reverse();
    
    let y = 250;
    recentBills.forEach(bill => {
      const date = bill.消费时间.substring(5, 10).replace('-', '/');
      
      ctx.setFillStyle('#999');
      ctx.setFontSize(12);
      ctx.fillText(date, 30, y);
      
      ctx.setFillStyle('#333');
      ctx.setFontSize(14);
      ctx.fillText(bill.消费描述, 80, y);
      
      ctx.setFillStyle('#4A90E2');
      ctx.setFontSize(11);
      ctx.fillText(`[${bill.消费类型}]`, 220, y);
      
      ctx.setFillStyle('#E74C3C');
      ctx.setFontSize(14);
      ctx.setTextAlign('right');
      ctx.fillText(`-${bill.消费金额}`, 410, y);
      ctx.setTextAlign('left');
      
      y += 35;
    });
    
    // 底部水印
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 绘制最大支出（使用真实数据）
  drawMaxBillFromData(ctx, data) {
    const { getMaxConsumption } = require('../../utils/dataAnalyzer.js');
    const maxItem = getMaxConsumption(data);
    
    if (!maxItem) {
      ctx.setFillStyle('#333');
      ctx.setFontSize(20);
      ctx.fillText('暂无消费记录', 30, 120);
      return;
    }
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('本月最大支出', 30, 120);
    
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(48);
    ctx.fillText(`¥${maxItem.消费金额}`, 30, 180);
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 210);
    ctx.lineTo(420, 210);
    ctx.stroke();
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(16);
    ctx.fillText('交易时间', 30, 250);
    ctx.setFillStyle('#333');
    ctx.fillText(maxItem.消费时间, 150, 250);
    
    ctx.setFillStyle('#666');
    ctx.fillText('商户名称', 30, 290);
    ctx.setFillStyle('#333');
    ctx.fillText(maxItem.商户 || maxItem.消费描述, 150, 290);
    
    ctx.setFillStyle('#666');
    ctx.fillText('消费分类', 30, 330);
    ctx.setFillStyle('#333');
    ctx.fillText(maxItem.消费类型, 150, 330);
    
    ctx.setFillStyle('#666');
    ctx.fillText('消费描述', 30, 370);
    ctx.setFillStyle('#333');
    ctx.fillText(maxItem.消费描述, 150, 370);
    
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 绘制收入统计（使用真实数据）
  drawIncomeBillFromData(ctx, data) {
    const { calculateTotal } = require('../../utils/dataAnalyzer.js');
    const totalExpense = calculateTotal(data);
    const income = 8000.00; // 模拟收入
    const balance = income - totalExpense;
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('2025年1月收入', 30, 120);
    
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(36);
    ctx.fillText(`¥${income.toFixed(2)}`, 30, 170);
    ctx.setFillStyle('#666');
    ctx.setFontSize(14);
    ctx.fillText('本月总收入', 30, 195);
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 220);
    ctx.lineTo(420, 220);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('收入明细', 30, 260);
    
    ctx.setFillStyle('#999');
    ctx.setFontSize(12);
    ctx.fillText('01/05', 30, 300);
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('工资收入', 80, 300);
    
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(14);
    ctx.setTextAlign('right');
    ctx.fillText(`+${income.toFixed(2)}`, 410, 300);
    ctx.setTextAlign('left');
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.beginPath();
    ctx.moveTo(30, 360);
    ctx.lineTo(420, 360);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('本月支出', 30, 400);
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(16);
    ctx.setTextAlign('right');
    ctx.fillText(`-¥${totalExpense.toFixed(2)}`, 410, 400);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('本月结余', 30, 440);
    ctx.setFillStyle('#4A90E2');
    ctx.setFontSize(20);
    ctx.setTextAlign('right');
    ctx.fillText(`¥${balance.toFixed(2)}`, 410, 440);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 生成账单图片（旧版本，保留兼容）
  generateBillImage(type) {
    const ctx = wx.createCanvasContext('billCanvas', this);
    const width = 450;
    const height = 600;
    
    // 白色背景
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, width, height);
    
    // 顶部蓝色条
    ctx.setFillStyle('#4A90E2');
    ctx.fillRect(0, 0, width, 80);
    
    // 标题
    ctx.setFillStyle('white');
    ctx.setFontSize(24);
    ctx.setTextAlign('left');
    ctx.fillText('WeBank 微众银行', 30, 50);
    ctx.setFontSize(16);
    ctx.fillText('账单详情', 30, 70);
    
    if (type === 'month') {
      this.drawMonthBill(ctx);
    } else if (type === 'max') {
      this.drawMaxBill(ctx);
    } else if (type === 'income') {
      this.drawIncomeBill(ctx);
    }
    
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'billCanvas',
          success: (res) => {
            const messages = this.data.messages;
            messages.push({ 
              type: 'ai', 
              text: '小微已为您查询到账单详情：',
              image: res.tempFilePath 
            });
            this.setData({ 
              messages,
              scrollToView: `msg${messages.length - 1}`
            });
          }
        }, this);
      }, 200);
    });
  },

  // 绘制本月账单
  drawMonthBill(ctx) {
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('2025年11月账单', 30, 120);
    
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(36);
    ctx.fillText('¥3,245.80', 30, 170);
    ctx.setFillStyle('#666');
    ctx.setFontSize(14);
    ctx.fillText('本月总支出', 30, 195);
    
    // 分割线
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 220);
    ctx.lineTo(420, 220);
    ctx.stroke();
    
    // 账单明细
    const bills = [
      { date: '11/14', name: '星巴克咖啡', category: '餐饮', amount: '-85.00' },
      { date: '11/13', name: '滴滴出行', category: '交通', amount: '-28.50' },
      { date: '11/12', name: '盒马鲜生', category: '购物', amount: '-256.80' },
      { date: '11/11', name: '天猫超市', category: '购物', amount: '-868.50' },
      { date: '11/10', name: '美团外卖', category: '餐饮', amount: '-45.00' },
      { date: '11/09', name: '地铁充值', category: '交通', amount: '-100.00' },
      { date: '11/08', name: '必胜客', category: '餐饮', amount: '-158.00' },
      { date: '11/07', name: '优衣库', category: '购物', amount: '-399.00' }
    ];
    
    let y = 250;
    bills.forEach(bill => {
      ctx.setFillStyle('#999');
      ctx.setFontSize(12);
      ctx.fillText(bill.date, 30, y);
      
      ctx.setFillStyle('#333');
      ctx.setFontSize(14);
      ctx.fillText(bill.name, 80, y);
      
      ctx.setFillStyle('#4A90E2');
      ctx.setFontSize(11);
      ctx.fillText(`[${bill.category}]`, 220, y);
      
      ctx.setFillStyle('#E74C3C');
      ctx.setFontSize(14);
      ctx.setTextAlign('right');
      ctx.fillText(bill.amount, 410, y);
      ctx.setTextAlign('left');
      
      y += 35;
    });
    
    // 底部水印
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 绘制最大支出
  drawMaxBill(ctx) {
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('本月最大支出', 30, 120);
    
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(48);
    ctx.fillText('¥868.50', 30, 180);
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 210);
    ctx.lineTo(420, 210);
    ctx.stroke();
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(16);
    ctx.fillText('交易时间', 30, 250);
    ctx.setFillStyle('#333');
    ctx.fillText('2025年11月11日 14:23', 150, 250);
    
    ctx.setFillStyle('#666');
    ctx.fillText('商户名称', 30, 290);
    ctx.setFillStyle('#333');
    ctx.fillText('天猫超市', 150, 290);
    
    ctx.setFillStyle('#666');
    ctx.fillText('交易类型', 30, 330);
    ctx.setFillStyle('#333');
    ctx.fillText('在线支付', 150, 330);
    
    ctx.setFillStyle('#666');
    ctx.fillText('消费分类', 30, 370);
    ctx.setFillStyle('#333');
    ctx.fillText('购物', 150, 370);
    
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 绘制收入统计
  drawIncomeBill(ctx) {
    ctx.setFillStyle('#333');
    ctx.setFontSize(20);
    ctx.fillText('2025年11月收入', 30, 120);
    
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(36);
    ctx.fillText('¥8,000.00', 30, 170);
    ctx.setFillStyle('#666');
    ctx.setFontSize(14);
    ctx.fillText('本月总收入', 30, 195);
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(30, 220);
    ctx.lineTo(420, 220);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('收入明细', 30, 260);
    
    ctx.setFillStyle('#999');
    ctx.setFontSize(12);
    ctx.fillText('11/05', 30, 300);
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('工资收入', 80, 300);
    
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(14);
    ctx.setTextAlign('right');
    ctx.fillText('+8,000.00', 410, 300);
    ctx.setTextAlign('left');
    
    ctx.setStrokeStyle('#e0e0e0');
    ctx.beginPath();
    ctx.moveTo(30, 360);
    ctx.lineTo(420, 360);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('本月支出', 30, 400);
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(16);
    ctx.setTextAlign('right');
    ctx.fillText('-¥3,245.80', 410, 400);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.fillText('本月结余', 30, 440);
    ctx.setFillStyle('#4A90E2');
    ctx.setFontSize(20);
    ctx.setTextAlign('right');
    ctx.fillText('¥4,754.20', 410, 440);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
  },

  // 从真实数据生成报告海报
  generateReportPosterFromData() {
    const { calculateTotal, groupByType, filterByDateRange } = require('../../utils/dataAnalyzer.js');
    const data = this.data.consumptionData;
    
    if (!data || data.length === 0) {
      wx.showToast({
        title: '数据加载中，请稍后',
        icon: 'none'
      });
      return;
    }

    // 使用数据中的最后一周作为"本周"（1月9-15日）
    const weekStart = new Date('2025-01-09');
    const weekEnd = new Date('2025-01-15 23:59:59');
    const weekData = filterByDateRange(data, weekStart, weekEnd);
    const weekTotal = calculateTotal(weekData);
    const weekGroups = groupByType(weekData);
    
    console.log('本周数据:', weekData.length, '条，总金额:', weekTotal);
    
    // 获取上周数据用于对比（1月2-8日）
    const lastWeekStart = new Date('2025-01-02');
    const lastWeekEnd = new Date('2025-01-08 23:59:59');
    const lastWeekData = filterByDateRange(data, lastWeekStart, lastWeekEnd);
    const lastWeekTotal = calculateTotal(lastWeekData);
    const changePercent = lastWeekTotal > 0 ? ((weekTotal - lastWeekTotal) / lastWeekTotal * 100).toFixed(0) : 0;
    const isDecrease = changePercent < 0;
    
    console.log('上周数据:', lastWeekData.length, '条，总金额:', lastWeekTotal, '变化:', changePercent + '%');
    
    const ctx = wx.createCanvasContext('reportCanvas', this);
    const width = 450;
    const height = 750;
    
    // 渐变背景（用纯色代替）
    ctx.setFillStyle('#667eea');
    ctx.fillRect(0, 0, width, height);
    
    // 装饰圆
    ctx.setFillStyle('rgba(255, 255, 255, 0.1)');
    ctx.beginPath();
    ctx.arc(-50, -50, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(500, 100, 200, 0, Math.PI * 2);
    ctx.fill();
    
    // 标题
    ctx.setFillStyle('white');
    ctx.setFontSize(28);
    ctx.setTextAlign('center');
    ctx.fillText('本周消费报告', 225, 50);
    
    // 显示数据周期
    const dateRange = '1.09 - 1.15';
    
    ctx.setFontSize(13);
    ctx.fillText(dateRange, 225, 75);
    
    // 徽章区域
    ctx.setFillStyle('rgba(255, 255, 255, 0.15)');
    this.roundRect(ctx, 100, 95, 250, 110, 15);
    ctx.fill();
    
    // 绘制奖杯图标
    ctx.setFillStyle('#FFD700');
    ctx.setFontSize(50);
    ctx.fillText(isDecrease ? '🏆' : '💪', 225, 145);
    
    ctx.setFillStyle('white');
    ctx.setFontSize(20);
    ctx.fillText(isDecrease ? '理财小天才' : '消费达人', 225, 185);
    
    // 数据卡片区域
    ctx.setFillStyle('white');
    this.roundRect(ctx, 25, 220, 400, 440, 20);
    ctx.fill();
    
    // 消费数据标题
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.setTextAlign('left');
    ctx.fillText('📊 消费数据', 45, 250);
    
    // 本周消费
    ctx.setFillStyle('#666');
    ctx.setFontSize(13);
    ctx.fillText('本周总消费', 55, 280);
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(30);
    ctx.fillText(`¥${weekTotal.toFixed(2)}`, 55, 315);
    
    ctx.setFillStyle(isDecrease ? '#27AE60' : '#E74C3C');
    ctx.setFontSize(12);
    ctx.fillText(`${isDecrease ? '↓' : '↑'} 较上周${isDecrease ? '减少' : '增加'} ${Math.abs(changePercent)}%`, 55, 335);
    
    // 分割线
    ctx.setStrokeStyle('#f0f0f0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(45, 355);
    ctx.lineTo(405, 355);
    ctx.stroke();
    
    // 分类统计
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('消费分类 TOP3', 45, 380);
    
    // 获取前3个消费类型
    const sortedTypes = Object.keys(weekGroups).sort((a, b) => weekGroups[b].total - weekGroups[a].total).slice(0, 3);
    const colors = ['#E74C3C', '#3498DB', '#F39C12'];
    
    console.log('消费分类:', sortedTypes, weekGroups);
    
    let y = 410;
    sortedTypes.forEach((type, index) => {
      const typeData = weekGroups[type];
      const percent = weekTotal > 0 ? ((typeData.total / weekTotal) * 100).toFixed(0) : 0;
      
      ctx.setFillStyle('#666');
      ctx.setFontSize(12);
      ctx.fillText(type, 55, y);
      
      ctx.setFillStyle('#333');
      ctx.setFontSize(12);
      ctx.fillText(`¥${typeData.total.toFixed(2)}`, 140, y);
      
      ctx.setFillStyle(colors[index]);
      ctx.setTextAlign('right');
      ctx.fillText(percent + '%', 395, y);
      ctx.setTextAlign('left');
      
      // 进度条
      ctx.setFillStyle('#f0f0f0');
      this.roundRect(ctx, 55, y + 8, 340, 8, 4);
      ctx.fill();
      
      const barWidth = 340 * (percent / 100);
      ctx.setFillStyle(colors[index]);
      this.roundRect(ctx, 55, y + 8, barWidth, 8, 4);
      ctx.fill();
      
      y += 38;
    });
    
    // 理财指标
    ctx.setStrokeStyle('#f0f0f0');
    ctx.beginPath();
    ctx.moveTo(45, y + 8);
    ctx.lineTo(405, y + 8);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('💰 理财指标', 45, y + 33);
    
    const income = 8000;
    const savingRate = ((income - weekTotal * 4) / income * 100).toFixed(0);
    const budgetRate = (weekTotal / (income / 4) * 100).toFixed(0);
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(12);
    ctx.fillText('储蓄率', 55, y + 60);
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(18);
    ctx.setTextAlign('right');
    ctx.fillText(savingRate + '%', 380, y + 60);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(12);
    ctx.fillText('预算执行率', 55, y + 88);
    ctx.setFillStyle('#4A90E2');
    ctx.setFontSize(18);
    ctx.setTextAlign('right');
    ctx.fillText(budgetRate + '%', 380, y + 88);
    ctx.setTextAlign('left');
    
    // 底部评语
    ctx.setFillStyle('white');
    ctx.setFontSize(14);
    ctx.setTextAlign('center');
    ctx.fillText(isDecrease ? '✨ 您的理财习惯非常好！' : '💡 建议适当控制消费', 225, 695);
    ctx.setFontSize(13);
    ctx.fillText(isDecrease ? '继续保持，财富自由指日可待~' : '合理规划，让每一分钱都花得值~', 225, 720);
    
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'reportCanvas',
          success: (res) => {
            const messages = this.data.messages;
            messages.push({ 
              type: 'ai', 
              text: '小微已为您生成详细的消费报告，请查看~',
              image: res.tempFilePath 
            });
            this.setData({ 
              messages,
              scrollToView: `msg${messages.length - 1}`
            });
          }
        }, this);
      }, 200);
    });
  },

  // 生成报告海报（旧版本，保留兼容）
  generateReportPoster() {
    const ctx = wx.createCanvasContext('reportCanvas', this);
    const width = 450;
    const height = 750;
    
    // 渐变背景（用纯色代替）
    ctx.setFillStyle('#667eea');
    ctx.fillRect(0, 0, width, height);
    
    // 装饰圆
    ctx.setFillStyle('rgba(255, 255, 255, 0.1)');
    ctx.beginPath();
    ctx.arc(-50, -50, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(500, 100, 200, 0, Math.PI * 2);
    ctx.fill();
    
    // 标题
    ctx.setFillStyle('white');
    ctx.setFontSize(28);
    ctx.setTextAlign('center');
    ctx.fillText('本周消费报告', 225, 50);
    
    ctx.setFontSize(13);
    ctx.fillText('2025.11.09 - 2025.11.15', 225, 75);
    
    // 徽章区域
    ctx.setFillStyle('rgba(255, 255, 255, 0.15)');
    this.roundRect(ctx, 100, 95, 250, 110, 15);
    ctx.fill();
    
    // 绘制奖杯图标（使用文字emoji）
    ctx.setFillStyle('#FFD700');
    ctx.setFontSize(50);
    ctx.fillText('🏆', 225, 145);
    
    ctx.setFillStyle('white');
    ctx.setFontSize(20);
    ctx.fillText('理财小天才', 225, 185);
    
    // 数据卡片区域
    ctx.setFillStyle('white');
    this.roundRect(ctx, 25, 220, 400, 440, 20);
    ctx.fill();
    
    // 消费数据标题
    ctx.setFillStyle('#333');
    ctx.setFontSize(16);
    ctx.setTextAlign('left');
    ctx.fillText('📊 消费数据', 45, 250);
    
    // 本周消费
    ctx.setFillStyle('#666');
    ctx.setFontSize(13);
    ctx.fillText('本周总消费', 55, 280);
    ctx.setFillStyle('#E74C3C');
    ctx.setFontSize(30);
    ctx.fillText('¥856.20', 55, 315);
    
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(12);
    ctx.fillText('↓ 较上周减少 15%', 55, 335);
    
    // 分割线
    ctx.setStrokeStyle('#f0f0f0');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(45, 355);
    ctx.lineTo(405, 355);
    ctx.stroke();
    
    // 分类统计
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('消费分类 TOP3', 45, 380);
    
    const categories = [
      { name: '餐饮美食', amount: '¥385.50', percent: 45, color: '#E74C3C' },
      { name: '交通出行', amount: '¥268.70', percent: 31, color: '#3498DB' },
      { name: '生活购物', amount: '¥202.00', percent: 24, color: '#F39C12' }
    ];
    
    let y = 410;
    categories.forEach(cat => {
      ctx.setFillStyle('#666');
      ctx.setFontSize(12);
      ctx.fillText(cat.name, 55, y);
      
      ctx.setFillStyle('#333');
      ctx.setFontSize(12);
      ctx.fillText(cat.amount, 140, y);
      
      ctx.setFillStyle(cat.color);
      ctx.setTextAlign('right');
      ctx.fillText(cat.percent + '%', 395, y);
      ctx.setTextAlign('left');
      
      // 进度条
      ctx.setFillStyle('#f0f0f0');
      this.roundRect(ctx, 55, y + 8, 340, 8, 4);
      ctx.fill();
      
      const barWidth = 340 * (cat.percent / 100);
      ctx.setFillStyle(cat.color);
      this.roundRect(ctx, 55, y + 8, barWidth, 8, 4);
      ctx.fill();
      
      y += 38;
    });
    
    // 理财指标
    ctx.setStrokeStyle('#f0f0f0');
    ctx.beginPath();
    ctx.moveTo(45, y + 8);
    ctx.lineTo(405, y + 8);
    ctx.stroke();
    
    ctx.setFillStyle('#333');
    ctx.setFontSize(14);
    ctx.fillText('💰 理财指标', 45, y + 33);
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(12);
    ctx.fillText('储蓄率', 55, y + 60);
    ctx.setFillStyle('#27AE60');
    ctx.setFontSize(18);
    ctx.setTextAlign('right');
    ctx.fillText('68%', 380, y + 60);
    ctx.setTextAlign('left');
    
    ctx.setFillStyle('#666');
    ctx.setFontSize(12);
    ctx.fillText('预算执行率', 55, y + 88);
    ctx.setFillStyle('#4A90E2');
    ctx.setFontSize(18);
    ctx.setTextAlign('right');
    ctx.fillText('82%', 380, y + 88);
    ctx.setTextAlign('left');
    
    // 底部评语
    ctx.setFillStyle('white');
    ctx.setFontSize(14);
    ctx.setTextAlign('center');
    ctx.fillText('✨ 您的理财习惯非常好！', 225, 695);
    ctx.setFontSize(13);
    ctx.fillText('继续保持，财富自由指日可待~', 225, 720);
    
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'reportCanvas',
          success: (res) => {
            const messages = this.data.messages;
            messages.push({ 
              type: 'ai', 
              text: '小微已为您生成详细的消费报告，请查看~',
              image: res.tempFilePath 
            });
            this.setData({ 
              messages,
              scrollToView: `msg${messages.length - 1}`
            });
          }
        }, this);
      }, 200);
    });
  },

  // 生成风险评估海报
  generateRiskPoster() {
    // 随机选择一个风险等级数据集
    const riskFiles = ['risk_R1.csv', 'risk_R2.csv', 'risk_R3.csv', 'risk_R4.csv', 'risk_R5.csv'];
    const randomFile = riskFiles[Math.floor(Math.random() * riskFiles.length)];
    
    console.log('随机选择风险数据集:', randomFile);
    
    // 从CSV文件加载数据
    wx.request({
      url: `/data/${randomFile}`,
      method: 'GET',
      dataType: 'text',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          // 解析CSV数据
          const lines = res.data.trim().split('\n');
          const headers = lines[0].split(',');
          const values = lines[1].split(','); // 使用第一条数据
          
          const userData = {};
          headers.forEach((header, index) => {
            userData[header.trim()] = values[index] ? values[index].trim() : '';
          });
          
          console.log('加载的用户数据:', userData);
          
          // 根据risk_level确定风险等级
          this.drawRiskPosterFromData(userData);
        } else {
          console.error('加载风险数据失败');
          this.drawRiskPosterFromData(null); // 使用默认数据
        }
      },
      fail: (error) => {
        console.error('请求风险数据失败:', error);
        this.drawRiskPosterFromData(null); // 使用默认数据
      }
    });
  },

  // 根据真实数据绘制风险评估海报
  drawRiskPosterFromData(userData) {
    const riskLevels = [
      { code: 'R1', name: 'R1-谨慎型', color: '#2E7D32', desc: '追求稳健，注重本金安全' },
      { code: 'R2', name: 'R2-稳健型', color: '#1565C0', desc: '稳健为主，适度追求收益' },
      { code: 'R3', name: 'R3-平衡型', color: '#E65100', desc: '平衡风险与收益' },
      { code: 'R4', name: 'R4-进取型', color: '#C2185B', desc: '积极进取，追求较高收益' },
      { code: 'R5', name: 'R5-激进型', color: '#C62828', desc: '高风险高收益，承受力强' }
    ];
    
    // 如果有真实数据，使用真实数据；否则随机选择
    let risk;
    if (userData && userData.risk_level) {
      const riskLevel = parseInt(userData.risk_level);
      risk = riskLevels[riskLevel - 1];
    } else {
      risk = riskLevels[Math.floor(Math.random() * riskLevels.length)];
      // 生成默认数据
      userData = this.generateDefaultRiskData(risk.code);
    }
    
    app.globalData.userRiskLevel = risk;
    
    const ctx = wx.createCanvasContext('riskCanvas', this);
    const width = 450;
    const height = 750;
    
    // 白色背景
    ctx.setFillStyle('#ffffff');
    ctx.fillRect(0, 0, width, height);
    
    // 顶部色块
    ctx.setFillStyle(risk.color);
    ctx.fillRect(0, 0, width, 180);
    
    // 装饰圆
    ctx.setFillStyle('rgba(255, 255, 255, 0.1)');
    ctx.beginPath();
    ctx.arc(400, 50, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(50, 150, 60, 0, Math.PI * 2);
    ctx.fill();
    
    // 标题
    ctx.setFillStyle('white');
    ctx.setFontSize(24);
    ctx.setTextAlign('center');
    ctx.fillText('风险评估报告', 225, 38);
    
    // 风险等级徽章
    ctx.beginPath();
    ctx.arc(225, 100, 35, 0, Math.PI * 2);
    ctx.setFillStyle('white');
    ctx.fill();
    
    ctx.setFillStyle(risk.color);
    ctx.setFontSize(18);
    ctx.fillText(risk.code, 225, 107);
    
    ctx.setFillStyle('white');
    ctx.setFontSize(16);
    ctx.fillText(risk.name.split('-')[1], 225, 152);
    
    ctx.setFontSize(11);
    ctx.fillText(risk.desc, 225, 170);
    
    // 财务状况卡片
    ctx.setFillStyle('#E8F5E9');
    this.roundRect(ctx, 30, 220, 390, 160, 15);
    ctx.fill();
    
    ctx.setFillStyle('#2E7D32');
    ctx.setFontSize(18);
    ctx.setTextAlign('left');
    ctx.fillText('💰 财务状况分析', 50, 250);
    
    // 使用真实数据
    const incomeVolatility = parseFloat(userData.income_volatility || 0.15);
    const surplusRate = parseFloat(userData.surplus_rate || 0.42);
    const emergencyCoverage = parseFloat(userData.emergency_coverage || 6);
    const dti = parseFloat(userData.dti || 0);
    
    const financialData = [
      { 
        label: '收入波动系数', 
        value: incomeVolatility.toFixed(2), 
        status: incomeVolatility < 0.3 ? '稳定' : incomeVolatility < 0.6 ? '中等' : '较高' 
      },
      { 
        label: '月均结余率', 
        value: (surplusRate * 100).toFixed(0) + '%', 
        status: surplusRate > 0.3 ? '良好' : surplusRate > 0.15 ? '中等' : '偏低' 
      },
      { 
        label: '应急资金覆盖', 
        value: emergencyCoverage.toFixed(1) + '个月', 
        status: emergencyCoverage >= 3 ? '充足' : emergencyCoverage >= 1.5 ? '一般' : '不足' 
      },
      { 
        label: '负债收入比', 
        value: (dti * 100).toFixed(0) + '%', 
        status: dti < 0.3 ? '优秀' : dti < 0.5 ? '良好' : '偏高' 
      }
    ];
    
    let y = 280;
    financialData.forEach(item => {
      ctx.setFillStyle('#666');
      ctx.setFontSize(14);
      ctx.fillText(item.label, 60, y);
      
      ctx.setFillStyle('#333');
      ctx.setFontSize(16);
      ctx.setTextAlign('right');
      ctx.fillText(item.value, 300, y);
      
      ctx.setFillStyle('#27AE60');
      ctx.setFontSize(12);
      ctx.fillText(item.status, 380, y);
      ctx.setTextAlign('left');
      
      y += 30;
    });
    
    // 投资偏好卡片
    ctx.setFillStyle('#E3F2FD');
    this.roundRect(ctx, 30, 400, 390, 140, 15);
    ctx.fill();
    
    ctx.setFillStyle('#1565C0');
    ctx.setFontSize(18);
    ctx.fillText('📊 投资偏好分析', 50, 430);
    
    // 使用真实数据
    const r1r2Ratio = parseFloat(userData.r1_r2_holding_ratio || 0.65);
    const r4r5Ratio = parseFloat(userData.r4_r5_holding_ratio || 0.10);
    const r3Ratio = 1 - r1r2Ratio - r4r5Ratio;
    
    const investData = [
      { label: '低风险产品', percent: Math.round(r1r2Ratio * 100) },
      { label: '中风险产品', percent: Math.round(r3Ratio * 100) },
      { label: '高风险产品', percent: Math.round(r4r5Ratio * 100) }
    ];
    
    y = 460;
    investData.forEach(item => {
      ctx.setFillStyle('#333');
      ctx.setFontSize(13);
      ctx.fillText(item.label, 180, y);
      
      ctx.setFontSize(13);
      ctx.setTextAlign('right');
      ctx.fillText(item.percent + '%', 380, y);
      ctx.setTextAlign('left');
      
      y += 25;
    });
    
    // 优化建议卡片
    ctx.setFillStyle('#FFF3E0');
    this.roundRect(ctx, 30, 560, 390, 140, 15);
    ctx.fill();
    
    ctx.setFillStyle('#E65100');
    ctx.setFontSize(18);
    ctx.fillText('💡 优化建议', 50, 590);
    
    // 根据真实数据生成建议
    const suggestions = this.generateRiskSuggestions(userData);
    
    y = 620;
    suggestions.forEach(suggestion => {
      ctx.setFillStyle('#333');
      ctx.setFontSize(14);
      ctx.fillText(suggestion, 60, y);
      y += 30;
    });
    
    // 底部水印
    ctx.setFillStyle('#ccc');
    ctx.setFontSize(12);
    ctx.setTextAlign('center');
    ctx.fillText('WeBank 微众银行 · 风险评估由小微生成', 225, 730);
    
    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'riskCanvas',
          success: (res) => {
            const messages = this.data.messages;
            messages.push({ 
              type: 'ai', 
              text: '小微已为您完成风险评估分析，请查看详细报告~',
              image: res.tempFilePath 
            });
            this.setData({ 
              messages,
              scrollToView: `msg${messages.length - 1}`
            });
            
            // 通知首页更新风险标签
            const pages = getCurrentPages();
            if (pages.length > 1) {
              const prevPage = pages[pages.length - 2];
              prevPage.setData({
                showRiskBadge: true,
                riskBadgeClass: risk.code,
                riskBadgeText: `您的风险类型：${risk.name}`
              });
            }
            
            wx.showToast({
              title: '风险评估完成！',
              icon: 'success'
            });
          }
        }, this);
      }, 200);
    });
  },

  // 生成风险建议
  generateRiskSuggestions(userData) {
    const suggestions = [];
    
    const emergencyCoverage = parseFloat(userData.emergency_coverage || 3);
    const dti = parseFloat(userData.dti || 0);
    const concentration = parseFloat(userData.single_product_concentration || 0.3);
    const r4r5Ratio = parseFloat(userData.r4_r5_holding_ratio || 0);
    const riskLevel = parseInt(userData.risk_level || 3);
    
    // 应急资金建议
    if (emergencyCoverage < 3) {
      suggestions.push('✓ 建议优先储备至少3个月应急资金');
    } else if (emergencyCoverage >= 6) {
      suggestions.push('✓ 应急资金充足，财务安全性高');
    } else {
      suggestions.push('✓ 应急资金储备良好，继续保持');
    }
    
    // 负债建议
    if (dti > 0.5) {
      suggestions.push('✓ 负债压力较高，建议控制负债');
    } else if (dti < 0.3) {
      suggestions.push('✓ 负债水平健康，财务状况良好');
    } else {
      suggestions.push('✓ 负债水平合理，注意控制');
    }
    
    // 投资建议
    if (concentration > 0.5) {
      suggestions.push('✓ 投资过于集中，建议分散风险');
    } else if (riskLevel <= 2 && r4r5Ratio > 0.2) {
      suggestions.push('✓ 建议调整投资组合，增加稳健型产品');
    } else if (riskLevel >= 4 && r4r5Ratio < 0.4) {
      suggestions.push('✓ 可适当增加高收益投资产品');
    } else {
      suggestions.push('✓ 投资组合配置合理，继续保持');
    }
    
    // 确保至少有3条建议
    while (suggestions.length < 3) {
      suggestions.push('✓ 保持良好的理财习惯');
    }
    
    return suggestions.slice(0, 3);
  },

  // 生成默认风险数据
  generateDefaultRiskData(riskCode) {
    const defaults = {
      'R1': {
        income_volatility: 0.12,
        surplus_rate: 0.42,
        emergency_coverage: 6.5,
        dti: 0.22,
        repayment_pressure: 0.15,
        r1_r2_holding_ratio: 0.98,
        r4_r5_holding_ratio: 0.00,
        trading_frequency: 2,
        leverage_usage: 0,
        single_product_concentration: 0.22,
        rigid_expense_ratio: 0.55,
        risk_level: 1
      },
      'R2': {
        income_volatility: 0.22,
        surplus_rate: 0.32,
        emergency_coverage: 4.5,
        dti: 0.32,
        repayment_pressure: 0.22,
        r1_r2_holding_ratio: 0.85,
        r4_r5_holding_ratio: 0.05,
        trading_frequency: 8,
        leverage_usage: 0,
        single_product_concentration: 0.35,
        rigid_expense_ratio: 0.48,
        risk_level: 2
      },
      'R3': {
        income_volatility: 0.38,
        surplus_rate: 0.22,
        emergency_coverage: 2.8,
        dti: 0.42,
        repayment_pressure: 0.32,
        r1_r2_holding_ratio: 0.62,
        r4_r5_holding_ratio: 0.20,
        trading_frequency: 18,
        leverage_usage: 0,
        single_product_concentration: 0.38,
        rigid_expense_ratio: 0.35,
        risk_level: 3
      },
      'R4': {
        income_volatility: 0.62,
        surplus_rate: 0.15,
        emergency_coverage: 1.5,
        dti: 0.52,
        repayment_pressure: 0.42,
        r1_r2_holding_ratio: 0.35,
        r4_r5_holding_ratio: 0.55,
        trading_frequency: 32,
        leverage_usage: 1,
        single_product_concentration: 0.52,
        rigid_expense_ratio: 0.28,
        risk_level: 4
      },
      'R5': {
        income_volatility: 1.15,
        surplus_rate: 0.08,
        emergency_coverage: 0.8,
        dti: 0.62,
        repayment_pressure: 0.52,
        r1_r2_holding_ratio: 0.15,
        r4_r5_holding_ratio: 0.78,
        trading_frequency: 65,
        leverage_usage: 1,
        single_product_concentration: 0.68,
        rigid_expense_ratio: 0.22,
        risk_level: 5
      }
    };
    
    return defaults[riskCode] || defaults['R3'];
  },

  // 绘制圆角矩形
  roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
});
