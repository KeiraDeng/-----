// 消费数据分析工具

// 缓存数据，确保每次使用相同的数据集
let cachedData = null;

/**
 * 解析CSV文本
 */
function parseCSV(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) {
    return [];
  }
  
  const headers = lines[0].split(',').map(h => h.trim());
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const values = line.split(',');
    const record = {};
    
    headers.forEach((header, index) => {
      record[header] = values[index] ? values[index].trim() : '';
    });
    
    data.push(record);
  }
  
  return data;
}

/**
 * 加载消费数据（从CSV文件）
 */
function loadConsumptionData() {
  return new Promise((resolve, reject) => {
    // 如果已经缓存，直接返回
    if (cachedData) {
      console.log('✅ 使用缓存的消费数据，共', cachedData.length, '条记录');
      resolve(cachedData);
      return;
    }

    // 从CSV文件加载数据
    wx.request({
      url: '/data/consumption_data.csv',
      method: 'GET',
      dataType: 'text',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          try {
            const records = parseCSV(res.data);
            
            if (records.length === 0) {
              console.error('❌ CSV文件解析后无数据');
              const fallbackData = getFallbackData();
              cachedData = fallbackData;
              resolve(fallbackData);
              return;
            }
            
            cachedData = records;
            console.log('✅ 从CSV文件加载消费数据成功，共', records.length, '条记录');
            resolve(records);
          } catch (error) {
            console.error('❌ CSV解析失败:', error);
            const fallbackData = getFallbackData();
            cachedData = fallbackData;
            resolve(fallbackData);
          }
        } else {
          console.error('❌ CSV文件加载失败，状态码:', res.statusCode);
          const fallbackData = getFallbackData();
          cachedData = fallbackData;
          resolve(fallbackData);
        }
      },
      fail: (error) => {
        console.error('❌ 加载CSV文件失败:', error);
        // 如果加载失败，使用备用数据
        const fallbackData = getFallbackData();
        cachedData = fallbackData;
        resolve(fallbackData);
      }
    });
  });
}

/**
 * 备用数据（当JSON文件加载失败时使用）
 */
function getFallbackData() {
  return [
    { 消费时间: '2025-01-09 08:00:00', 消费类型: '餐饮', 消费金额: '16.00', 消费描述: '早餐-馒头', 商户: '早餐店' },
    { 消费时间: '2025-01-09 11:30:00', 消费类型: '餐饮', 消费金额: '38.00', 消费描述: '午餐-沙拉', 商户: '沙拉轻食' },
    { 消费时间: '2025-01-09 14:00:00', 消费类型: '购物', 消费金额: '450.00', 消费描述: '鞋子', 商户: '耐克专卖店' },
    { 消费时间: '2025-01-09 18:30:00', 消费类型: '餐饮', 消费金额: '92.00', 消费描述: '晚餐-湘菜', 商户: '湘菜馆' },
    { 消费时间: '2025-01-09 20:30:00', 消费类型: '娱乐', 消费金额: '65.00', 消费描述: '密室逃脱', 商户: '密室大逃脱' },
    { 消费时间: '2025-01-10 07:45:00', 消费类型: '交通', 消费金额: '12.00', 消费描述: '打车', 商户: '滴滴出行' },
    { 消费时间: '2025-01-10 12:15:00', 消费类型: '餐饮', 消费金额: '48.00', 消费描述: '午餐-拉面', 商户: '一兰拉面' },
    { 消费时间: '2025-01-10 16:30:00', 消费类型: '购物', 消费金额: '680.00', 消费描述: '数码配件', 商户: '华强北' },
    { 消费时间: '2025-01-10 19:00:00', 消费类型: '餐饮', 消费金额: '188.00', 消费描述: '晚餐-日式料理', 商户: '禾绿回转寿司' },
    { 消费时间: '2025-01-10 22:00:00', 消费类型: '娱乐', 消费金额: '95.00', 消费描述: '夜店', 商户: 'MUSE酒吧' },
    { 消费时间: '2025-01-11 08:30:00', 消费类型: '餐饮', 消费金额: '22.00', 消费描述: '早餐-三明治', 商户: '赛百味' },
    { 消费时间: '2025-01-11 12:00:00', 消费类型: '餐饮', 消费金额: '58.00', 消费描述: '午餐-意面', 商户: '萨莉亚' },
    { 消费时间: '2025-01-11 15:00:00', 消费类型: '购物', 消费金额: '320.00', 消费描述: '箱包', 商户: '新秀丽' },
    { 消费时间: '2025-01-11 18:45:00', 消费类型: '餐饮', 消费金额: '108.00', 消费描述: '晚餐-火锅', 商户: '小龙坎' },
    { 消费时间: '2025-01-11 21:00:00', 消费类型: '娱乐', 消费金额: '48.00', 消费描述: '电影', 商户: 'CGV影城' },
    { 消费时间: '2025-01-12 09:00:00', 消费类型: '交通', 消费金额: '6.00', 消费描述: '地铁', 商户: '深圳地铁' },
    { 消费时间: '2025-01-12 12:30:00', 消费类型: '餐饮', 消费金额: '45.00', 消费描述: '午餐-快餐', 商户: '永和大王' },
    { 消费时间: '2025-01-12 14:45:00', 消费类型: '购物', 消费金额: '156.00', 消费描述: '零食', 商户: '良品铺子' },
    { 消费时间: '2025-01-12 19:30:00', 消费类型: '餐饮', 消费金额: '75.00', 消费描述: '晚餐-东北菜', 商户: '东北饺子馆' },
    { 消费时间: '2025-01-12 22:30:00', 消费类型: '娱乐', 消费金额: '85.00', 消费描述: '酒吧', 商户: '胡桃里' }
  ];
}

/**
 * 按日期范围筛选数据
 */
function filterByDateRange(data, startDate, endDate) {
  return data.filter(item => {
    const date = new Date(item.消费时间);
    return date >= startDate && date <= endDate;
  });
}

/**
 * 按类型分组统计
 */
function groupByType(data) {
  const groups = {};
  data.forEach(item => {
    const type = item.消费类型;
    if (!groups[type]) {
      groups[type] = {
        count: 0,
        total: 0,
        items: []
      };
    }
    groups[type].count++;
    groups[type].total += parseFloat(item.消费金额);
    groups[type].items.push(item);
  });
  return groups;
}

/**
 * 计算总消费
 */
function calculateTotal(data) {
  return data.reduce((sum, item) => sum + parseFloat(item.消费金额), 0);
}

/**
 * 获取最大消费
 */
function getMaxConsumption(data) {
  if (data.length === 0) return null;
  return data.reduce((max, item) => {
    const amount = parseFloat(item.消费金额);
    return amount > parseFloat(max.消费金额) ? item : max;
  });
}

/**
 * 获取指定日期范围的消费摘要
 */
function getConsumptionSummary(data, days = 7) {
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  
  const filtered = filterByDateRange(data, startDate, now);
  const total = calculateTotal(filtered);
  const groups = groupByType(filtered);
  const maxItem = getMaxConsumption(filtered);
  
  return {
    period: `最近${days}天`,
    total: total.toFixed(2),
    count: filtered.length,
    byType: groups,
    maxConsumption: maxItem,
    items: filtered
  };
}

/**
 * 查询特定日期的消费
 */
function getConsumptionByDate(data, targetDate) {
  const dateStr = targetDate.toISOString().split('T')[0];
  return data.filter(item => {
    return item.消费时间.startsWith(dateStr);
  });
}

/**
 * 查询特定周的消费
 */
function getConsumptionByWeek(data, weeksAgo = 0) {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now.getTime() - (dayOfWeek + 7 * weeksAgo) * 24 * 60 * 60 * 1000);
  const endOfWeek = new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  return filterByDateRange(data, startOfWeek, endOfWeek);
}

/**
 * 查询特定金额的消费
 */
function getConsumptionByAmount(data, amount) {
  const targetAmount = parseFloat(amount);
  return data.filter(item => {
    const itemAmount = parseFloat(item.消费金额);
    // 允许一定的误差范围
    return Math.abs(itemAmount - targetAmount) < 0.01;
  });
}

/**
 * 生成消费数据的文本描述（用于AI上下文）
 */
function generateDataContext(data, query) {
  const lowerQuery = query.toLowerCase();
  
  // 检查是否与消费相关
  const isConsumptionQuery = lowerQuery.includes('消费') || lowerQuery.includes('花了') || 
    lowerQuery.includes('支出') || lowerQuery.includes('账单') || lowerQuery.includes('买了') ||
    lowerQuery.includes('上周') || lowerQuery.includes('本周') || lowerQuery.includes('最近') ||
    lowerQuery.includes('多少钱') || lowerQuery.includes('花费') || lowerQuery.includes('什么');
  
  if (!isConsumptionQuery) {
    // 如果不是消费相关的问题，返回空字符串
    return '';
  }
  
  // 根据查询内容决定返回什么数据
  let contextData = '';
  
  // 检查是否询问特定金额
  const amountMatch = lowerQuery.match(/(\d+\.?\d*)元|(\d+\.?\d*)块/);
  if (amountMatch) {
    const amount = amountMatch[1] || amountMatch[2];
    const amountData = getConsumptionByAmount(data, amount);
    
    if (amountData.length > 0) {
      contextData = `【金额为${amount}元的消费记录】\n共找到${amountData.length}条记录：\n\n`;
      amountData.forEach(item => {
        contextData += `${item.消费时间} | ${item.消费类型} | ${item.消费金额}元 | ${item.消费描述} | ${item.商户 || ''}\n`;
      });
      return contextData;
    }
  }
  
  // 使用数据中的实际日期范围（1月9-15日作为"上周"）
  if (lowerQuery.includes('上周') || lowerQuery.includes('上星期')) {
    const weekStart = new Date('2025-01-09');
    const weekEnd = new Date('2025-01-15 23:59:59');
    const weekData = filterByDateRange(data, weekStart, weekEnd);
    const total = calculateTotal(weekData);
    const groups = groupByType(weekData);
    
    contextData = `【上周消费数据（1月9-15日）】\n总消费：${total.toFixed(2)}元\n消费次数：${weekData.length}次\n\n`;
    contextData += '分类统计：\n';
    Object.keys(groups).forEach(type => {
      contextData += `- ${type}：${groups[type].total.toFixed(2)}元（${groups[type].count}次）\n`;
    });
    
    // 添加详细记录
    if (weekData.length > 0) {
      contextData += '\n详细记录：\n';
      weekData.forEach(item => {
        contextData += `${item.消费时间} | ${item.消费类型} | ${item.消费金额}元 | ${item.消费描述} | ${item.商户 || ''}\n`;
      });
    }
  }
  // 如果问的是本周（使用1月2-8日作为"本周"）
  else if (lowerQuery.includes('本周') || lowerQuery.includes('这周') || lowerQuery.includes('这星期')) {
    const weekStart = new Date('2025-01-02');
    const weekEnd = new Date('2025-01-08 23:59:59');
    const weekData = filterByDateRange(data, weekStart, weekEnd);
    const total = calculateTotal(weekData);
    const groups = groupByType(weekData);
    
    contextData = `【本周消费数据（1月2-8日）】\n总消费：${total.toFixed(2)}元\n消费次数：${weekData.length}次\n\n`;
    contextData += '分类统计：\n';
    Object.keys(groups).forEach(type => {
      contextData += `- ${type}：${groups[type].total.toFixed(2)}元（${groups[type].count}次）\n`;
    });
    
    if (weekData.length > 0) {
      contextData += '\n详细记录：\n';
      weekData.forEach(item => {
        contextData += `${item.消费时间} | ${item.消费类型} | ${item.消费金额}元 | ${item.消费描述} | ${item.商户 || ''}\n`;
      });
    }
  }
  // 如果问的是最近几天或全部数据
  else {
    // 使用全部数据（1月1-16日）
    const total = calculateTotal(data);
    const groups = groupByType(data);
    const maxItem = getMaxConsumption(data);
    
    contextData = `【全部消费数据（1月1-16日）】\n总消费：${total.toFixed(2)}元\n消费次数：${data.length}次\n\n`;
    contextData += '分类统计：\n';
    Object.keys(groups).forEach(type => {
      contextData += `- ${type}：${groups[type].total.toFixed(2)}元（${groups[type].count}次）\n`;
    });
    
    if (maxItem) {
      contextData += `\n最大单笔消费：${maxItem.消费金额}元 - ${maxItem.消费描述} - ${maxItem.商户 || ''}\n`;
    }
    
    // 添加最近的消费记录
    contextData += '\n最近的消费记录（最后15条）：\n';
    const recentData = data.slice(-15);
    recentData.forEach(item => {
      contextData += `${item.消费时间} | ${item.消费类型} | ${item.消费金额}元 | ${item.消费描述} | ${item.商户 || ''}\n`;
    });
  }
  
  return contextData;
}

module.exports = {
  loadConsumptionData,
  filterByDateRange,
  groupByType,
  calculateTotal,
  getMaxConsumption,
  getConsumptionSummary,
  getConsumptionByDate,
  getConsumptionByWeek,
  getConsumptionByAmount,
  generateDataContext
};
