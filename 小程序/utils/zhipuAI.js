// 智谱AI API 调用工具
const API_KEY = '23c9fd677fc547169bd49fc6a32e55eb.teE28nrIsC0GpLdX';
const API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

/**
 * 调用智谱AI API
 * @param {Array} messages - 消息历史数组
 * @param {Object} options - 可选配置
 * @returns {Promise} API响应
 */
function callZhipuAI(messages, options = {}) {
  return new Promise((resolve, reject) => {
    // 构建请求数据 - 使用最简单的格式
    const requestData = {
      model: 'glm-4-flash',
      messages: messages
    };

    console.log('=== 智谱AI请求 ===');
    console.log('URL:', API_URL);
    console.log('Messages:', messages);

    wx.request({
      url: API_URL,
      method: 'POST',
      header: {
        'Authorization': 'Bearer ' + API_KEY,
        'Content-Type': 'application/json'
      },
      data: requestData,
      dataType: 'json',
      responseType: 'text',
      timeout: 60000,
      success: (res) => {
        console.log('=== 响应成功 ===');
        console.log('状态码:', res.statusCode);
        console.log('响应头:', res.header);
        console.log('响应体:', res.data);

        if (res.statusCode === 200) {
          if (res.data && res.data.choices && res.data.choices.length > 0) {
            console.log('✅ AI回复:', res.data.choices[0].message.content);
            resolve(res.data);
          } else {
            console.error('❌ 响应格式错误:', res.data);
            reject({
              code: res.statusCode,
              message: '响应格式错误',
              data: res.data
            });
          }
        } else {
          console.error('❌ HTTP错误:', res.statusCode);
          const errorMsg = res.data?.error?.message || res.data?.msg || `HTTP ${res.statusCode}`;
          reject({
            code: res.statusCode,
            message: errorMsg,
            data: res.data
          });
        }
      },
      fail: (err) => {
        console.error('=== 请求失败 ===');
        console.error('错误对象:', err);
        console.error('错误消息:', err.errMsg);
        
        let errorMessage = '网络请求失败';
        if (err.errMsg) {
          if (err.errMsg.includes('url not in domain list')) {
            errorMessage = '域名未配置白名单，请在开发者工具中关闭域名校验';
          } else if (err.errMsg.includes('timeout')) {
            errorMessage = '请求超时，请检查网络连接';
          } else {
            errorMessage = err.errMsg;
          }
        }
        
        reject({
          code: -1,
          message: errorMessage,
          error: err
        });
      }
    });
  });
}

/**
 * 流式调用智谱AI API
 * @param {Array} messages - 消息历史数组
 * @param {Function} onChunk - 接收数据块的回调函数
 * @param {Object} options - 可选配置
 */
function callZhipuAIStream(messages, onChunk, options = {}) {
  return new Promise((resolve, reject) => {
    const requestData = {
      model: options.model || 'glm-4-flash',
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.max_tokens || 1024,
      stream: true
    };

    const requestTask = wx.request({
      url: API_URL,
      method: 'POST',
      header: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      data: requestData,
      timeout: 60000,
      enableChunked: true,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data);
        } else {
          reject({
            code: res.statusCode,
            message: res.data.error?.message || '请求失败'
          });
        }
      },
      fail: (err) => {
        reject({
          code: -1,
          message: '网络请求失败',
          error: err
        });
      }
    });

    // 监听数据流
    if (requestTask.onChunkReceived) {
      requestTask.onChunkReceived((res) => {
        const text = arrayBufferToString(res.data);
        const lines = text.split('\n').filter(line => line.trim());
        
        lines.forEach(line => {
          if (line.startsWith('data: ')) {
            const data = line.substring(6);
            if (data === '[DONE]') {
              return;
            }
            try {
              const json = JSON.parse(data);
              const content = json.choices?.[0]?.delta?.content;
              if (content) {
                onChunk(content);
              }
            } catch (e) {
              console.error('解析流数据失败:', e);
            }
          }
        });
      });
    }
  });
}

/**
 * ArrayBuffer 转字符串
 */
function arrayBufferToString(buffer) {
  const uint8Array = new Uint8Array(buffer);
  let result = '';
  for (let i = 0; i < uint8Array.length; i++) {
    result += String.fromCharCode(uint8Array[i]);
  }
  return result;
}

/**
 * 构建系统提示词
 * @param {String} dataContext - 用户消费数据上下文（可选）
 */
function buildSystemPrompt(dataContext = '') {
  let prompt = `你是小微，微众银行的智能AI助手。你的职责是：
1. 帮助用户查询账单、余额和交易记录
2. 分析用户的消费习惯，提供理财建议
3. 推荐合适的理财产品
4. 进行风险评估和投资建议
5. 解答用户关于银行业务的问题

请用友好、专业的语气回答用户问题。回答要简洁明了，必要时可以使用emoji让对话更生动。`;

  if (dataContext) {
    prompt += `\n\n【用户消费数据】\n${dataContext}\n\n请基于以上真实数据回答用户的问题。`;
  }
  
  return prompt;
}

/**
 * 测试API连接
 */
function testAPI() {
  console.log('========================================');
  console.log('开始测试智谱AI API连接');
  console.log('========================================');
  
  const testMessages = [
    { role: 'user', content: '你好，请回复"测试成功"' }
  ];
  
  return callZhipuAI(testMessages).then(response => {
    console.log('========================================');
    console.log('✅ API测试成功！');
    console.log('AI回复:', response.choices[0].message.content);
    console.log('========================================');
    return { success: true, response };
  }).catch(error => {
    console.log('========================================');
    console.error('❌ API测试失败！');
    console.error('错误码:', error.code);
    console.error('错误信息:', error.message);
    console.log('========================================');
    return { success: false, error };
  });
}

module.exports = {
  callZhipuAI,
  callZhipuAIStream,
  buildSystemPrompt,
  testAPI
};
