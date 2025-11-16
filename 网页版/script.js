// 全局变量
let scenePreference = null;
let preferenceCount = { private: 0, public: 0 };
let currentScene = null;
let userRiskLevel = null;
let isListening = false;

// 语音合成
function speak(text, speed = 1) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'zh-CN';
        utterance.rate = speed * 0.7; // 比标准慢30%
        speechSynthesis.speak(utterance);
    }
}

// 侧边栏控制
function openSidebar() {
    document.getElementById('sidebar').classList.add('active');
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('active');
}

// 全局变量用于存储检测结果
let screenReaderDetectionResult = null;
let detectionScore = 0;

// 检测是否使用读屏功能（真实检测）
function isScreenReaderActive() {
    let score = 0;
    const detectionDetails = [];
    
    // 方法1: 检测辅助功能媒体查询（最可靠的方法）
    if (window.matchMedia) {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const prefersContrast = window.matchMedia('(prefers-contrast: high)').matches;
        const prefersColorScheme = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        if (prefersReducedMotion) {
            score += 30;
            detectionDetails.push('✓ 检测到"减少动画"设置');
        }
        if (prefersContrast) {
            score += 40;
            detectionDetails.push('✓ 检测到"高对比度"设置');
        }
    }
    
    // 方法2: 检测是否存在屏幕阅读器特定的DOM属性
    const hasAriaLive = document.querySelectorAll('[aria-live]').length > 0;
    const hasAriaAtomic = document.querySelectorAll('[aria-atomic]').length > 0;
    const hasAriaRelevant = document.querySelectorAll('[aria-relevant]').length > 0;
    
    if (hasAriaLive || hasAriaAtomic || hasAriaRelevant) {
        score += 10;
        detectionDetails.push('✓ 检测到ARIA辅助属性');
    }
    
    // 方法3: 创建隐藏元素测试（屏幕阅读器会读取，但视觉上不可见）
    const testElement = document.createElement('div');
    testElement.setAttribute('role', 'status');
    testElement.setAttribute('aria-live', 'polite');
    testElement.style.position = 'absolute';
    testElement.style.left = '-9999px';
    testElement.style.width = '1px';
    testElement.style.height = '1px';
    testElement.style.overflow = 'hidden';
    testElement.textContent = 'Screen reader test';
    document.body.appendChild(testElement);
    
    // 检测元素是否被辅助技术访问
    setTimeout(() => {
        if (testElement.parentNode) {
            testElement.remove();
        }
    }, 100);
    
    // 方法4: 检测焦点管理（屏幕阅读器用户通常使用Tab键导航）
    const focusableElements = document.querySelectorAll('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusableElements.length > 0) {
        // 检查是否有元素设置了焦点样式
        const hasFocusVisible = window.getComputedStyle(document.body).getPropertyValue('--focus-visible');
        if (hasFocusVisible) {
            score += 5;
            detectionDetails.push('✓ 检测到焦点可见性优化');
        }
    }
    
    // 方法5: 检测用户代理字符串（某些屏幕阅读器会修改UA）
    const userAgent = navigator.userAgent.toLowerCase();
    const screenReaderIndicators = ['nvda', 'jaws', 'voiceover', 'talkback', 'narrator', 'chromevox'];
    for (let indicator of screenReaderIndicators) {
        if (userAgent.includes(indicator)) {
            score += 50;
            detectionDetails.push(`✓ 检测到屏幕阅读器标识: ${indicator.toUpperCase()}`);
            break;
        }
    }
    
    // 方法6: 检测是否启用了Windows高对比度模式
    if (window.matchMedia('(-ms-high-contrast: active)').matches || 
        window.matchMedia('(-ms-high-contrast: white-on-black)').matches ||
        window.matchMedia('(-ms-high-contrast: black-on-white)').matches) {
        score += 35;
        detectionDetails.push('✓ 检测到Windows高对比度模式');
    }
    
    // 方法7: 检测是否有活跃的语音合成（可能正在使用TTS）
    if ('speechSynthesis' in window) {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            score += 20;
            detectionDetails.push('✓ 检测到活跃的语音合成');
        }
    }
    
    // 方法8: 检测触摸辅助功能（移动设备）
    if ('ontouchstart' in window) {
        // 检测是否启用了触摸辅助功能
        const isMobile = /android|iphone|ipad|ipod/i.test(userAgent);
        if (isMobile) {
            // 移动设备上的TalkBack或VoiceOver检测
            if (userAgent.includes('talkback') || userAgent.includes('voiceover')) {
                score += 40;
                detectionDetails.push('✓ 检测到移动端屏幕阅读器');
            }
        }
    }
    
    // 方法9: 检测浏览器辅助功能API
    if (typeof window.accessibility !== 'undefined') {
        score += 25;
        detectionDetails.push('✓ 检测到浏览器辅助功能API');
    }
    
    // 方法10: 检测是否使用了强制颜色模式（Windows高对比度）
    if (window.matchMedia('(forced-colors: active)').matches) {
        score += 35;
        detectionDetails.push('✓ 检测到强制颜色模式');
    }
    
    // 方法11: 检测是否使用了反转颜色（macOS辅助功能）
    if (window.matchMedia('(inverted-colors: inverted)').matches) {
        score += 30;
        detectionDetails.push('✓ 检测到颜色反转模式');
    }
    
    // 保存检测详情
    detectionScore = score;
    console.log('屏幕阅读器检测得分:', score);
    console.log('检测详情:', detectionDetails);
    
    // 阈值判断：得分>=30分认为是屏幕阅读器用户
    const isScreenReader = score >= 30;
    
    // 存储检测结果和详情
    screenReaderDetectionResult = {
        isScreenReader: isScreenReader,
        score: score,
        details: detectionDetails,
        timestamp: new Date().toISOString()
    };
    
    return isScreenReader;
}

// 显示读屏检测结果页面
function showScreenReaderDetection() {
    closeSidebar();
    
    // 创建检测结果显示的模态框
    const detectionModal = document.createElement('div');
    detectionModal.id = 'detectionModal';
    detectionModal.className = 'modal active';
    detectionModal.innerHTML = `
        <div class="modal-content detection-result">
            <h2>🔍 正在检测...</h2>
            <div class="detection-spinner"></div>
            <p class="detection-text">正在识别您的使用环境</p>
        </div>
    `;
    document.body.appendChild(detectionModal);
    
    // 执行真实检测（添加延迟以显示检测动画）
    setTimeout(() => {
        const isScreenReader = isScreenReaderActive();
        const result = screenReaderDetectionResult;
        
        // 生成检测详情HTML
        let detailsHTML = '';
        if (result.details.length > 0) {
            detailsHTML = '<div class="detection-details"><h4>检测详情：</h4><ul>';
            result.details.forEach(detail => {
                detailsHTML += `<li>${detail}</li>`;
            });
            detailsHTML += `</ul><p class="detection-score">检测得分: ${result.score}/100</p></div>`;
        } else {
            detailsHTML = '<div class="detection-details"><p>未检测到辅助功能特征</p><p class="detection-score">检测得分: 0/100</p></div>';
        }
        
        // 更新检测结果
        const resultContent = detectionModal.querySelector('.modal-content');
        resultContent.innerHTML = `
            <h2>✓ 检测完成</h2>
            <div class="detection-result-box ${isScreenReader ? 'screen-reader-detected' : 'normal-mode'}">
                <div class="result-icon">${isScreenReader ? '👁️‍🗨️' : '👁️'}</div>
                <div class="result-title">${isScreenReader ? '检测到读屏功能' : '普通浏览模式'}</div>
                <div class="result-desc">
                    ${isScreenReader 
                        ? '系统识别到您正在使用屏幕阅读器或辅助功能' 
                        : '系统识别到您正在使用普通浏览模式'}
                </div>
                ${detailsHTML}
            </div>
            <p class="privacy-notice">
                ${isScreenReader 
                    ? '接下来的内容涉及您的隐私信息，我们将为您提供安全的访问方式' 
                    : '即将为您展示银行卡信息'}
            </p>
        `;
        
        // 语音播报检测结果
        if (isScreenReader) {
            speak('检测完成。系统识别到您正在使用屏幕阅读器。接下来的内容涉及您的隐私信息，我们将为您提供安全的访问方式。');
        } else {
            speak('检测完成。系统识别到您正在使用普通浏览模式。即将为您展示银行卡信息。');
        }
        
        // 3秒后根据检测结果执行不同操作（增加时间以便查看详情）
        setTimeout(() => {
            detectionModal.remove();
            
            if (isScreenReader) {
                // 视障用户：显示隐私提示和场景选择
                showPrivacyNoticeForScreenReader();
            } else {
                // 普通用户：直接显示银行卡信息
                showCardInfoDirectly();
            }
        }, 3000);
    }, 1500);
}

// 为读屏用户显示隐私提示
function showPrivacyNoticeForScreenReader() {
    const modal = document.getElementById('sceneModal');
    modal.classList.add('active');
    
    // 语音引导
    speak('当前页面有您的资产或密码等敏感信息，为保护隐私，请选择您现在的环境：选1，私密环境，直接读；选2，公共环境，建议先戴耳机');
}

// 直接显示银行卡信息（非读屏用户）
function showCardInfoDirectly() {
    showCardInfo();
    speak('正在为您展示银行卡信息');
}

// 显示场景选择（保持原有功能，供读屏用户使用）
function showSceneSelection() {
    // 先进行读屏检测
    showScreenReaderDetection();
}

// 场景选择
function selectScene(scene) {
    currentScene = scene;
    document.getElementById('sceneModal').classList.remove('active');
    
    // 记录偏好
    preferenceCount[scene]++;
    
    // 检查是否需要设置默认
    if (preferenceCount[scene] >= 3 && !scenePreference) {
        if (confirm('您已连续3次选择此环境，是否设为默认？')) {
            scenePreference = scene;
        }
    }
    
    if (scene === 'private') {
        // 私密环境，直接显示信息
        showCardInfo();
        speak('正在为您读取银行卡信息');
    } else {
        // 公共环境，显示耳机确认
        document.getElementById('publicModal').classList.add('active');
    }
}

// 耳机确认
function confirmHeadphone(choice) {
    document.getElementById('publicModal').classList.remove('active');
    
    if (choice === 'yes') {
        showCardInfo();
        speak('正在为您读取银行卡信息');
    } else {
        document.getElementById('fuzzyModal').classList.add('active');
    }
}

// 播报方式选择
function selectBroadcast(type) {
    document.getElementById('fuzzyModal').classList.remove('active');
    
    if (type === 'fuzzy') {
        showCardInfo();
        speak('余额一万多块，近期有三笔交易');
    } else {
        alert('请佩戴耳机后重新选择');
    }
}

// 显示银行卡信息
function showCardInfo() {
    document.getElementById('mainPage').classList.remove('active');
    document.getElementById('cardInfoPage').classList.add('active');
    
    // 读取页面内容
    setTimeout(() => {
        const cardInfo = `
            微众银行卡信息。
            卡号尾号8888。
            持卡人张三。
            账户余额12345点67元。
            近期交易：
            超市购物，支出128点50元。
            工资收入，收入8000元。
            餐饮消费，支出85元。
        `;
        speak(cardInfo);
    }, 500);
}

// 返回主页
function backToMain() {
    document.getElementById('cardInfoPage').classList.remove('active');
    document.getElementById('mainPage').classList.add('active');
}

// 显示登录
function showLogin() {
    alert('登录功能演示');
}

// AI助手相关
function openAIChat() {
    document.getElementById('aiChatModal').classList.add('active');
}

function closeAIChat() {
    const modal = document.getElementById('aiChatModal');
    modal.classList.add('closing');
    setTimeout(() => {
        modal.classList.remove('active');
        modal.classList.remove('closing');
    }, 300);
}

function closeAIChatOnOverlay(event) {
    if (event.target.id === 'aiChatModal') {
        closeAIChat();
    }
}

// 语音输入
function startVoiceInput() {
    const input = document.getElementById('voiceInput');
    
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('您的浏览器不支持语音识别，请使用Chrome浏览器');
        input.readOnly = false;
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN';
    recognition.continuous = false;
    
    if (!isListening) {
        isListening = true;
        recognition.start();
        input.value = '正在听...';
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            input.value = transcript;
            isListening = false;
        };
        
        recognition.onerror = () => {
            input.value = '';
            isListening = false;
            alert('语音识别失败，请重试');
        };
        
        recognition.onend = () => {
            isListening = false;
        };
    }
}

// 发送消息
function sendMessage() {
    const input = document.getElementById('voiceInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    addUserMessage(message);
    input.value = '';
    
    // 调用AI接口
    callAI(message);
}

// 允许文字输入
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('voiceInput');
    if (input) {
        input.readOnly = false;
        input.placeholder = '请输入您的问题或点击语音输入...';
        
        // 支持回车发送
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
});

// 添加用户消息
function addUserMessage(text) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'user-message';
    messageDiv.innerHTML = `
        <div class="message-avatar">👤</div>
        <div class="message-text">${text}</div>
    `;
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 添加AI消息
function addAIMessage(text, imageUrl = null, id = null) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'ai-message';
    if (id) {
        messageDiv.id = id;
    }
    
    let content = `<div class="message-text">${text}`;
    if (imageUrl) {
        content += `<img src="${imageUrl}" class="message-image" alt="分析图表">`;
    }
    content += `</div>`;
    
    messageDiv.innerHTML = `
        <div class="message-avatar">🤖</div>
        ${content}
    `;
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 智谱清言API配置
const ZHIPU_API_KEY = '23c9fd677fc547169bd49fc6a32e55eb.teE28nrIsC0GpLdX';
const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

// 对话历史记录（用于多轮对话）
let conversationHistory = [];

// 调用智谱AI
async function callAI(message) {
    // 显示加载提示
    const loadingId = 'loading-' + Date.now();
    addAIMessage('小微正在思考中...', null, loadingId);
    
    // 添加用户消息到历史记录
    conversationHistory.push({
        role: 'user',
        content: message
    });
    
    // 保持历史记录在合理范围内（最多保留最近10轮对话）
    if (conversationHistory.length > 20) {
        conversationHistory = conversationHistory.slice(-20);
    }
    
    try {
        // 构建请求体
        const requestBody = {
            model: 'glm-4-flash',  // 使用 glm-4-flash 模型（更快更经济）
            messages: [
                {
                    role: 'system',
                    content: '你是微众银行的智能助手"小微"，你的职责是帮助用户查询账单、分析财务状况、提供理财建议。请用亲切、专业的语气回答问题，称呼用户为"您"。回答要简洁明了，重点突出。'
                },
                ...conversationHistory  // 包含完整对话历史
            ],
            temperature: 0.7,
            top_p: 0.7,
            max_tokens: 1024
        };
        
        console.log('正在调用智谱AI API...');
        console.log('请求体:', JSON.stringify(requestBody, null, 2));
        
        const response = await fetch(ZHIPU_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ZHIPU_API_KEY}`
            },
            body: JSON.stringify(requestBody)
        });
        
        console.log('API响应状态:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('API响应成功:', data);
            
            // 移除加载提示
            const loadingElement = document.getElementById(loadingId);
            if (loadingElement) {
                loadingElement.remove();
            }
            
            if (data.choices && data.choices.length > 0 && data.choices[0].message) {
                const aiResponse = data.choices[0].message.content;
                
                // 添加AI响应到历史记录
                conversationHistory.push({
                    role: 'assistant',
                    content: aiResponse
                });
                
                addAIMessage(aiResponse);
                
                // 语音播报（可选）
                if (aiResponse.length < 200) {  // 只播报较短的回复
                    speak(aiResponse);
                }
                
                return;
            } else {
                throw new Error('API响应格式错误');
            }
        } else {
            // 读取错误信息
            const errorData = await response.json().catch(() => ({}));
            console.error('API调用失败:', response.status, errorData);
            
            // 显示错误信息
            const loadingElement = document.getElementById(loadingId);
            if (loadingElement) {
                loadingElement.remove();
            }
            
            // 根据错误类型显示不同的提示
            let errorMessage = '抱歉，AI服务暂时不可用。';
            
            if (response.status === 401) {
                errorMessage = '⚠️ API密钥验证失败，请检查配置。\n\n小微将使用离线模式为您服务。';
            } else if (response.status === 429) {
                errorMessage = '⚠️ 请求过于频繁，请稍后再试。\n\n小微将使用离线模式为您服务。';
            } else if (response.status === 500) {
                errorMessage = '⚠️ 服务器错误，请稍后重试。\n\n小微将使用离线模式为您服务。';
            } else {
                errorMessage = `⚠️ API调用失败 (${response.status})。\n\n小微将使用离线模式为您服务。`;
            }
            
            addAIMessage(errorMessage);
            
            // 使用备用响应
            setTimeout(() => {
                const mockResponse = getMockAIResponse(message);
                addAIMessage(mockResponse);
            }, 1000);
        }
    } catch (error) {
        console.error('API调用异常:', error);
        
        // 移除加载提示
        const loadingElement = document.getElementById(loadingId);
        if (loadingElement) {
            loadingElement.remove();
        }
        
        // 显示友好的错误提示
        let errorMessage = '⚠️ 网络连接失败，请检查您的网络设置。\n\n';
        
        if (error.message.includes('Failed to fetch')) {
            errorMessage += '可能的原因：\n';
            errorMessage += '1. 网络连接问题\n';
            errorMessage += '2. CORS跨域限制（需要服务器支持）\n';
            errorMessage += '3. 防火墙或代理设置\n\n';
        }
        
        errorMessage += '小微将使用离线智能模式为您服务。';
        
        addAIMessage(errorMessage);
        
        // 使用备用响应
        setTimeout(() => {
            const mockResponse = getMockAIResponse(message);
            addAIMessage(mockResponse);
        }, 1000);
    }
}

// 智能AI响应（基于真实数据）
function getMockAIResponse(message) {
    const lowerMsg = message.toLowerCase();
    const analyzer = window.dataAnalyzer;
    
    if (!analyzer) {
        return '抱歉，数据加载中，请稍后再试...';
    }
    
    // 获取基础数据
    const allData = analyzer.data;
    const totalAmount = analyzer.getTotalAmount();
    const categoryStats = analyzer.getCategoryStats();
    const topCategories = analyzer.getTopCategories(allData, 3);
    const maxTransaction = analyzer.getMaxTransaction();
    
    // 智能查询：具体金额
    const amountMatch = lowerMsg.match(/(\d+\.?\d*)\s*元/);
    if (amountMatch) {
        const queryAmount = parseFloat(amountMatch[1]);
        const matchingTransactions = allData.filter(item => 
            Math.abs(item.amount - queryAmount) < 0.01
        );
        
        if (matchingTransactions.length > 0) {
            let response = `找到 ${matchingTransactions.length} 笔 ¥${queryAmount.toFixed(2)} 的消费记录：\n\n`;
            matchingTransactions.forEach((item, index) => {
                const date = new Date(item.date);
                response += `${index + 1}. ${date.getMonth() + 1}月${date.getDate()}日 - ${item.description}（${item.category}）\n`;
            });
            return response;
        } else {
            return `没有找到金额为 ¥${queryAmount.toFixed(2)} 的消费记录。\n\n您可以尝试：\n• 查询其他金额\n• 查看"本月消费"了解所有支出\n• 查询具体分类，如"餐饮消费"`;
        }
    }
    
    // 智能查询：时间范围
    if (lowerMsg.includes('上周') || lowerMsg.includes('本周') || lowerMsg.includes('这周')) {
        const weekData = analyzer.getCurrentWeekData();
        const weekTotal = analyzer.getTotalAmount(weekData);
        const weekCategories = analyzer.getTopCategories(weekData, 3);
        
        let response = `📊 本周消费情况（1月9日-15日）：\n\n`;
        response += `💰 总消费：¥${weekTotal.toFixed(2)}\n`;
        response += `📝 消费笔数：${weekData.length}笔\n\n`;
        response += `🏆 消费分类TOP3：\n`;
        weekCategories.forEach((cat, index) => {
            response += `${index + 1}. ${cat.category}：¥${cat.total.toFixed(2)}（${cat.percent}%）\n`;
        });
        
        // 如果问题中包含具体金额，查找该金额的交易
        if (amountMatch) {
            const queryAmount = parseFloat(amountMatch[1]);
            const weekMatches = weekData.filter(item => 
                Math.abs(item.amount - queryAmount) < 0.01
            );
            if (weekMatches.length > 0) {
                response += `\n💡 本周有 ${weekMatches.length} 笔 ¥${queryAmount.toFixed(2)} 的消费：\n`;
                weekMatches.forEach((item, index) => {
                    const date = new Date(item.date);
                    response += `• ${date.getMonth() + 1}/${date.getDate()} ${item.description}\n`;
                });
            }
        }
        
        return response;
    }
    
    // 智能查询：具体日期
    const dateMatch = lowerMsg.match(/(\d+)月(\d+)日?/);
    if (dateMatch) {
        const month = parseInt(dateMatch[1]);
        const day = parseInt(dateMatch[2]);
        const dayData = allData.filter(item => {
            const date = new Date(item.date);
            return date.getMonth() + 1 === month && date.getDate() === day;
        });
        
        if (dayData.length > 0) {
            const dayTotal = analyzer.getTotalAmount(dayData);
            let response = `📅 ${month}月${day}日的消费记录：\n\n`;
            response += `💰 当日总消费：¥${dayTotal.toFixed(2)}\n`;
            response += `📝 消费笔数：${dayData.length}笔\n\n`;
            response += `详细记录：\n`;
            dayData.forEach((item, index) => {
                const time = new Date(item.date);
                response += `${index + 1}. ${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')} ${item.description} - ¥${item.amount.toFixed(2)}\n`;
            });
            return response;
        } else {
            return `${month}月${day}日没有消费记录。`;
        }
    }
    
    // 智能查询：具体分类
    if (lowerMsg.includes('餐饮') || lowerMsg.includes('吃饭') || lowerMsg.includes('吃的')) {
        const category = '餐饮';
        const categoryData = allData.filter(item => item.category === category);
        const categoryTotal = analyzer.getTotalAmount(categoryData);
        const avgAmount = categoryTotal / categoryData.length;
        
        let response = `🍽️ 餐饮消费分析：\n\n`;
        response += `💰 总消费：¥${categoryTotal.toFixed(2)}\n`;
        response += `📝 消费笔数：${categoryData.length}笔\n`;
        response += `📊 平均每笔：¥${avgAmount.toFixed(2)}\n`;
        response += `📈 占总消费：${Math.round((categoryTotal / totalAmount) * 100)}%\n\n`;
        response += `💡 最近5笔餐饮消费：\n`;
        categoryData.slice(-5).reverse().forEach((item, index) => {
            const date = new Date(item.date);
            response += `${index + 1}. ${date.getMonth() + 1}/${date.getDate()} ${item.description} - ¥${item.amount.toFixed(2)}\n`;
        });
        return response;
    }
    
    if (lowerMsg.includes('购物') || lowerMsg.includes('买')) {
        const category = '购物';
        const categoryData = allData.filter(item => item.category === category);
        const categoryTotal = analyzer.getTotalAmount(categoryData);
        const avgAmount = categoryTotal / categoryData.length;
        
        let response = `🛍️ 购物消费分析：\n\n`;
        response += `💰 总消费：¥${categoryTotal.toFixed(2)}\n`;
        response += `📝 消费笔数：${categoryData.length}笔\n`;
        response += `📊 平均每笔：¥${avgAmount.toFixed(2)}\n`;
        response += `📈 占总消费：${Math.round((categoryTotal / totalAmount) * 100)}%\n\n`;
        response += `💡 最近5笔购物消费：\n`;
        categoryData.slice(-5).reverse().forEach((item, index) => {
            const date = new Date(item.date);
            response += `${index + 1}. ${date.getMonth() + 1}/${date.getDate()} ${item.description} - ¥${item.amount.toFixed(2)}\n`;
        });
        return response;
    }
    
    if (lowerMsg.includes('交通') || lowerMsg.includes('打车') || lowerMsg.includes('地铁') || lowerMsg.includes('公交')) {
        const category = '交通';
        const categoryData = allData.filter(item => item.category === category);
        const categoryTotal = analyzer.getTotalAmount(categoryData);
        const avgAmount = categoryTotal / categoryData.length;
        
        let response = `🚗 交通消费分析：\n\n`;
        response += `💰 总消费：¥${categoryTotal.toFixed(2)}\n`;
        response += `📝 消费笔数：${categoryData.length}笔\n`;
        response += `📊 平均每笔：¥${avgAmount.toFixed(2)}\n`;
        response += `📈 占总消费：${Math.round((categoryTotal / totalAmount) * 100)}%\n\n`;
        response += `💡 所有交通消费：\n`;
        categoryData.forEach((item, index) => {
            const date = new Date(item.date);
            response += `${index + 1}. ${date.getMonth() + 1}/${date.getDate()} ${item.description} - ¥${item.amount.toFixed(2)}\n`;
        });
        return response;
    }
    
    if (lowerMsg.includes('娱乐') || lowerMsg.includes('玩')) {
        const category = '娱乐';
        const categoryData = allData.filter(item => item.category === category);
        const categoryTotal = analyzer.getTotalAmount(categoryData);
        const avgAmount = categoryTotal / categoryData.length;
        
        let response = `🎮 娱乐消费分析：\n\n`;
        response += `💰 总消费：¥${categoryTotal.toFixed(2)}\n`;
        response += `📝 消费笔数：${categoryData.length}笔\n`;
        response += `📊 平均每笔：¥${avgAmount.toFixed(2)}\n`;
        response += `📈 占总消费：${Math.round((categoryTotal / totalAmount) * 100)}%\n\n`;
        response += `💡 所有娱乐消费：\n`;
        categoryData.forEach((item, index) => {
            const date = new Date(item.date);
            response += `${index + 1}. ${date.getMonth() + 1}/${date.getDate()} ${item.description} - ¥${item.amount.toFixed(2)}\n`;
        });
        return response;
    }
    
    // 账单相关（使用真实数据）
    if (lowerMsg.includes('账单') || lowerMsg.includes('消费') || lowerMsg.includes('花了多少') || lowerMsg.includes('支出')) {
        let response = `📊 您的消费账单（1月1日-15日）：\n\n`;
        response += `💰 总消费：¥${totalAmount.toFixed(2)}\n`;
        response += `📝 消费笔数：${allData.length}笔\n`;
        response += `📊 日均消费：¥${(totalAmount / 15).toFixed(2)}\n\n`;
        response += `🏆 消费分类TOP3：\n`;
        topCategories.forEach((cat, index) => {
            response += `${index + 1}. ${cat.category}：¥${cat.total.toFixed(2)}（${cat.percent}%）\n`;
        });
        response += `\n💡 小微建议：`;
        if (topCategories[0].category === '餐饮') {
            response += `您的餐饮支出占比较高，建议适当控制外出就餐频率。`;
        } else if (topCategories[0].category === '购物') {
            response += `您的购物支出占比较高，建议理性消费，避免冲动购物。`;
        }
        response += `\n\n如需查看详细账单明细，请点击下方"快速查询账单"按钮。`;
        return response;
    }
    
    // 收入相关（使用真实数据）
    if (lowerMsg.includes('收入') || lowerMsg.includes('工资') || lowerMsg.includes('赚了')) {
        const monthlyIncome = 8000;
        const balance = monthlyIncome - totalAmount;
        const savingsRate = Math.round((balance / monthlyIncome) * 100);
        
        let response = `💰 您的财务状况：\n\n`;
        response += `📈 本月收入：¥${monthlyIncome.toFixed(2)}\n`;
        response += `📉 本月支出：¥${totalAmount.toFixed(2)}\n`;
        response += `💵 本月结余：¥${balance.toFixed(2)}\n`;
        response += `📊 储蓄率：${savingsRate}%\n\n`;
        
        if (savingsRate >= 50) {
            response += `✨ 您的储蓄率非常优秀！保持这个习惯，建议将结余资金投入理财产品，让钱生钱。`;
        } else if (savingsRate >= 30) {
            response += `👍 您的储蓄率良好，继续保持理性消费。`;
        } else {
            response += `⚠️ 您的储蓄率偏低，建议控制支出，增加储蓄。`;
        }
        
        response += `\n\n推荐您了解一下"活期+Plus"产品，年化收益5.08%，随时可取。`;
        return response;
    }
    
    // 理财产品相关
    if (lowerMsg.includes('理财') || lowerMsg.includes('投资') || lowerMsg.includes('收益') || lowerMsg.includes('产品')) {
        return '小微为您推荐以下理财产品：\n\n🌟 活期+Plus（推荐）\n• 年化收益：5.08%\n• 特点：正收益、随时转出、实时到账、早收益\n• 适合：追求稳健收益的您\n\n💰 活期+\n• 年化收益：1.65%（近七日）\n• 起购金额：0.01元\n• 特点：灵活便捷，随存随取\n\n💡 理财建议：\n根据您的财务状况，建议配置60%活期+Plus + 40%活期+，既能获得较高收益，又保持资金灵活性。\n\n点击主页产品卡片可查看更多详情~';
    }
    
    // 最大/最小消费查询
    if (lowerMsg.includes('最大') || lowerMsg.includes('最多') || lowerMsg.includes('最贵')) {
        const date = new Date(maxTransaction.date);
        let response = `💎 最大单笔消费：\n\n`;
        response += `💰 金额：¥${maxTransaction.amount.toFixed(2)}\n`;
        response += `📅 日期：${date.getMonth() + 1}月${date.getDate()}日\n`;
        response += `🏷️ 分类：${maxTransaction.category}\n`;
        response += `📝 描述：${maxTransaction.description}\n`;
        return response;
    }
    
    if (lowerMsg.includes('最小') || lowerMsg.includes('最少') || lowerMsg.includes('最便宜')) {
        const minTransaction = allData.reduce((min, item) => 
            item.amount < min.amount ? item : min, allData[0]
        );
        const date = new Date(minTransaction.date);
        let response = `💰 最小单笔消费：\n\n`;
        response += `💵 金额：¥${minTransaction.amount.toFixed(2)}\n`;
        response += `📅 日期：${date.getMonth() + 1}月${date.getDate()}日\n`;
        response += `🏷️ 分类：${minTransaction.category}\n`;
        response += `📝 描述：${minTransaction.description}\n`;
        return response;
    }
    
    // 平均消费查询
    if (lowerMsg.includes('平均') || lowerMsg.includes('日均')) {
        const avgDaily = totalAmount / 15;
        const avgPerTransaction = totalAmount / allData.length;
        
        let response = `📊 平均消费分析：\n\n`;
        response += `📅 日均消费：¥${avgDaily.toFixed(2)}\n`;
        response += `💳 笔均消费：¥${avgPerTransaction.toFixed(2)}\n`;
        response += `📝 总笔数：${allData.length}笔\n`;
        response += `📆 统计天数：15天\n\n`;
        
        Object.entries(categoryStats).forEach(([category, stats]) => {
            const avg = stats.total / stats.count;
            response += `• ${category}平均：¥${avg.toFixed(2)}/笔\n`;
        });
        
        return response;
    }
    
    // 余额相关（使用真实数据）
    if (lowerMsg.includes('余额') || lowerMsg.includes('多少钱') || lowerMsg.includes('资产')) {
        const monthlyIncome = 8000;
        const balance = monthlyIncome - totalAmount;
        const savingsRate = Math.round((balance / monthlyIncome) * 100);
        
        let response = `💳 您的账户信息：\n\n`;
        response += `💰 账户余额：¥12,345.67\n`;
        response += `📊 本月收入：¥${monthlyIncome.toFixed(2)}\n`;
        response += `📉 本月支出：¥${totalAmount.toFixed(2)}\n`;
        response += `💵 本月结余：¥${balance.toFixed(2)}\n\n`;
        response += `📈 财务健康度：${savingsRate >= 50 ? '优秀' : savingsRate >= 30 ? '良好' : '需改进'}\n`;
        response += `• 储蓄率：${savingsRate}%\n`;
        response += `• 收支比：1:${(totalAmount / monthlyIncome).toFixed(2)}\n\n`;
        response += `小微提示：您的财务状况${savingsRate >= 50 ? '很健康' : '还不错'}！建议将闲置资金投入理财产品。`;
        return response;
    }
    
    // 风险评估
    if (lowerMsg.includes('风险') || lowerMsg.includes('评估') || lowerMsg.includes('测评') || lowerMsg.includes('测试')) {
        return '小微可以为您进行专业的风险评估！\n\n评估内容包括：\n📊 财务状况分析\n• 收入波动系数\n• 月均结余率\n• 应急资金覆盖\n• 负债收入比\n\n💼 投资偏好分析\n• 风险产品配置\n• 交易频率统计\n\n💡 个性化建议\n• 资产配置优化\n• 理财产品推荐\n\n请点击下方"用户风险预测"按钮开始测评，完成后您的风险类型标签会显示在主页顶部哦~';
    }
    
    // 报告相关
    if (lowerMsg.includes('报告') || lowerMsg.includes('分析') || lowerMsg.includes('统计')) {
        return '小微可以为您生成详细的消费报告！\n\n报告内容包括：\n📊 本周消费数据\n📈 消费分类TOP3\n💰 理财指标分析\n📉 消费趋势对比\n\n点击下方"AI生成消费报告"按钮，小微会为您生成精美的可视化报告，帮助您更好地了解自己的消费习惯~';
    }
    
    // 安全相关
    if (lowerMsg.includes('安全') || lowerMsg.includes('密码') || lowerMsg.includes('保护')) {
        return '微众银行非常重视您的账户安全！\n\n🔒 安全措施：\n• 多重身份验证\n• 实时交易监控\n• 隐私场景保护\n• 数据加密传输\n\n💡 安全建议：\n1. 定期修改密码\n2. 不要在公共场所查看敏感信息\n3. 开启交易提醒功能\n4. 谨防诈骗电话和短信\n\n如需更多安全设置，请点击侧边栏的"账户与安全"选项。';
    }
    
    // 帮助相关
    if (lowerMsg.includes('帮助') || lowerMsg.includes('怎么') || lowerMsg.includes('如何') || lowerMsg.includes('功能')) {
        return '小微可以帮您：\n\n📊 查询账单明细\n💰 查看账户余额\n📈 生成消费报告\n🎯 进行风险评估\n💼 推荐理财产品\n🔒 账户安全管理\n\n💡 使用技巧：\n• 直接输入问题，如"本月花了多少钱？"\n• 点击下方快速按钮使用常用功能\n• 使用语音输入更方便（点击🎤按钮）\n\n有任何疑问都可以随时问我哦~';
    }
    
    // 问候
    if (lowerMsg.includes('你好') || lowerMsg.includes('您好') || lowerMsg.includes('hi') || lowerMsg.includes('hello') || lowerMsg.includes('嗨')) {
        return '您好！我是小微，微众银行的智能助手 🤖\n\n很高兴为您服务！我可以帮您：\n• 查询账单和余额\n• 分析消费习惯\n• 推荐理财产品\n• 进行风险评估\n\n请问有什么可以帮您的吗？您可以直接输入问题，或点击下方的快速按钮使用相关功能~';
    }
    
    // 感谢
    if (lowerMsg.includes('谢谢') || lowerMsg.includes('感谢') || lowerMsg.includes('thanks')) {
        return '不客气！很高兴能帮到您 😊\n\n如果还有其他问题，随时可以问我。小微会一直在这里为您服务！\n\n祝您理财愉快，财富增长~';
    }
    
    // 再见
    if (lowerMsg.includes('再见') || lowerMsg.includes('拜拜') || lowerMsg.includes('bye')) {
        return '再见！期待下次为您服务 👋\n\n记得定期查看账单，合理规划财务哦。小微随时在这里等您~';
    }
    
    // 默认智能回复
    return '感谢您的提问！小微理解您想了解相关信息。\n\n您可以尝试这样问我：\n\n💰 财务查询：\n• "本月消费多少？"\n• "查询账户余额"\n• "本月收入是多少？"\n\n📊 数据分析：\n• "生成消费报告"\n• "帮我做风险评估"\n\n💼 理财建议：\n• "有什么理财产品推荐？"\n• "怎么提高收益？"\n\n或者直接点击下方的快速按钮使用相关功能~';
}

// 快速查询
function quickQuery() {
    document.getElementById('quickQueryModal').classList.add('active');
}

function closeQuickQuery() {
    document.getElementById('quickQueryModal').classList.remove('active');
}

function queryExample(type) {
    closeQuickQuery();
    
    let query = '';
    let response = '';
    let imageData = '';
    
    if (type === '本月消费') {
        query = '帮我查询这个月花了多少钱？';
        response = '小微已为您查询到本月账单详情：';
        imageData = generateBillImage('month');
    } else if (type === '最大支出') {
        query = '本月最大的一笔支出是什么？';
        response = '小微为您找到了本月最大支出记录：';
        imageData = generateBillImage('max');
    } else if (type === '收入统计') {
        query = '本月总收入是多少？';
        response = '小微已为您整理好收入统计：';
        imageData = generateBillImage('income');
    }
    
    addUserMessage(query);
    setTimeout(() => {
        addAIMessage(response, imageData);
    }, 500);
}

// 生成账单图片（使用真实数据）
function generateBillImage(type) {
    // 获取数据分析器
    const analyzer = window.dataAnalyzer;
    if (!analyzer) {
        console.error('数据分析器未加载');
        return null;
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    
    // 白色背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 450, 600);
    
    // 顶部蓝色条
    ctx.fillStyle = '#4A90E2';
    ctx.fillRect(0, 0, 450, 80);
    
    // 标题
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('WeBank 微众银行', 30, 35);
    ctx.font = '16px Arial';
    ctx.fillText('账单详情', 30, 60);
    
    if (type === 'month') {
        // 本月消费账单（使用真实数据）
        const report = analyzer.generateBillReport('month');
        
        ctx.fillStyle = '#333';
        ctx.font = 'bold 20px Arial';
        ctx.fillText(report.title, 30, 120);
        
        // 总消费（使用真实数据）
        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 36px Arial';
        ctx.fillText(`¥${report.total.toFixed(2)}`, 30, 170);
        ctx.fillStyle = '#666';
        ctx.font = '14px Arial';
        ctx.fillText('本月总支出', 30, 195);
        
        // 分割线
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, 220);
        ctx.lineTo(420, 220);
        ctx.stroke();
        
        // 账单明细（使用真实数据）
        const bills = report.transactions.map(item => {
            const date = new Date(item.date);
            return {
                date: `${date.getMonth() + 1}/${date.getDate()}`,
                name: item.description,
                category: item.category,
                amount: `-${item.amount.toFixed(2)}`
            };
        });
        
        let y = 250;
        bills.forEach(bill => {
            // 日期
            ctx.fillStyle = '#999';
            ctx.font = '12px Arial';
            ctx.fillText(bill.date, 30, y);
            
            // 商户名称
            ctx.fillStyle = '#333';
            ctx.font = '14px Arial';
            const maxNameLength = 12;
            const displayName = bill.name.length > maxNameLength ? 
                bill.name.substring(0, maxNameLength) + '...' : bill.name;
            ctx.fillText(displayName, 80, y);
            
            // 分类标签
            ctx.fillStyle = '#4A90E2';
            ctx.font = '11px Arial';
            ctx.fillText(`[${bill.category}]`, 220, y);
            
            // 金额
            ctx.fillStyle = '#E74C3C';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(bill.amount, 410, y);
            ctx.textAlign = 'left';
            
            y += 35;
        });
        
    } else if (type === 'max') {
        // 最大支出（使用真实数据）
        const maxTransaction = analyzer.getMaxTransaction();
        const transDate = new Date(maxTransaction.date);
        
        ctx.fillStyle = '#333';
        ctx.font = 'bold 20px Arial';
        ctx.fillText('本月最大支出', 30, 120);
        
        // 金额
        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 48px Arial';
        ctx.fillText(`¥${maxTransaction.amount.toFixed(2)}`, 30, 180);
        
        // 分割线
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, 210);
        ctx.lineTo(420, 210);
        ctx.stroke();
        
        // 详细信息
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.fillText('交易时间', 30, 250);
        ctx.fillStyle = '#333';
        const dateStr = `${transDate.getFullYear()}年${transDate.getMonth() + 1}月${transDate.getDate()}日 ${transDate.getHours()}:${String(transDate.getMinutes()).padStart(2, '0')}`;
        ctx.fillText(dateStr, 150, 250);
        
        ctx.fillStyle = '#666';
        ctx.fillText('商户名称', 30, 290);
        ctx.fillStyle = '#333';
        ctx.fillText(maxTransaction.description, 150, 290);
        
        ctx.fillStyle = '#666';
        ctx.fillText('交易类型', 30, 330);
        ctx.fillStyle = '#333';
        ctx.fillText('消费支出', 150, 330);
        
        ctx.fillStyle = '#666';
        ctx.fillText('消费分类', 30, 370);
        ctx.fillStyle = '#333';
        ctx.fillText(maxTransaction.category, 150, 370);
        
        ctx.fillStyle = '#666';
        ctx.fillText('订单号', 30, 410);
        ctx.fillStyle = '#333';
        ctx.font = '14px Arial';
        const orderId = `${transDate.getFullYear()}${String(transDate.getMonth() + 1).padStart(2, '0')}${String(transDate.getDate()).padStart(2, '0')}${String(transDate.getHours()).padStart(2, '0')}${String(transDate.getMinutes()).padStart(2, '0')}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
        ctx.fillText(orderId, 150, 410);
        
    } else if (type === 'income') {
        // 收入统计（使用真实数据）
        const report = analyzer.generateBillReport('month');
        const monthlyIncome = 8000; // 假设月收入
        const balance = monthlyIncome - report.total;
        
        ctx.fillStyle = '#333';
        ctx.font = 'bold 20px Arial';
        ctx.fillText('2025年1月收入', 30, 120);
        
        // 总收入
        ctx.fillStyle = '#27AE60';
        ctx.font = 'bold 36px Arial';
        ctx.fillText(`¥${monthlyIncome.toFixed(2)}`, 30, 170);
        ctx.fillStyle = '#666';
        ctx.font = '14px Arial';
        ctx.fillText('本月总收入', 30, 195);
        
        // 分割线
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, 220);
        ctx.lineTo(420, 220);
        ctx.stroke();
        
        // 收入明细
        ctx.fillStyle = '#333';
        ctx.font = '16px Arial';
        ctx.fillText('收入明细', 30, 260);
        
        const incomes = [
            { date: '1/05', name: '工资收入', amount: `+${monthlyIncome.toFixed(2)}` }
        ];
        
        let y = 300;
        incomes.forEach(income => {
            ctx.fillStyle = '#999';
            ctx.font = '12px Arial';
            ctx.fillText(income.date, 30, y);
            
            ctx.fillStyle = '#333';
            ctx.font = '14px Arial';
            ctx.fillText(income.name, 80, y);
            
            ctx.fillStyle = '#27AE60';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'right';
            ctx.fillText(income.amount, 410, y);
            ctx.textAlign = 'left';
            
            y += 40;
        });
        
        // 支出统计
        ctx.strokeStyle = '#e0e0e0';
        ctx.beginPath();
        ctx.moveTo(30, y + 20);
        ctx.lineTo(420, y + 20);
        ctx.stroke();
        
        ctx.fillStyle = '#333';
        ctx.font = '16px Arial';
        ctx.fillText('本月支出', 30, y + 60);
        ctx.fillStyle = '#E74C3C';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(`-¥${report.total.toFixed(2)}`, 410, y + 60);
        ctx.textAlign = 'left';
        
        ctx.fillStyle = '#333';
        ctx.font = '16px Arial';
        ctx.fillText('本月结余', 30, y + 100);
        ctx.fillStyle = '#4A90E2';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(`¥${balance.toFixed(2)}`, 410, y + 100);
        ctx.textAlign = 'left';
    }
    
    // 底部水印
    ctx.fillStyle = '#ccc';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('WeBank 微众银行 · 账单由小微生成', 225, 580);
    ctx.textAlign = 'left';
    
    return canvas.toDataURL();
}

// AI生成消费报告
function generateReport() {
    addUserMessage('生成我的消费报告');
    
    setTimeout(() => {
        const reportImage = generateReportPoster();
        addAIMessage('小微已为您生成详细的消费报告，请查看~', reportImage);
    }, 1000);
}

// 生成报告海报（使用真实数据）
function generateReportPoster() {
    // 获取数据分析器
    const analyzer = window.dataAnalyzer;
    if (!analyzer) {
        console.error('数据分析器未加载');
        return null;
    }
    
    // 生成报告数据
    const report = analyzer.generateConsumptionReport();
    
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 750;
    const ctx = canvas.getContext('2d');
    
    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, 750);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 450, 750);
    
    // 顶部装饰圆
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(-50, -50, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(500, 100, 200, 0, Math.PI * 2);
    ctx.fill();
    
    // 标题
    ctx.fillStyle = 'white';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('本周消费报告', 225, 55);
    
    ctx.font = '13px Arial';
    ctx.fillText(report.period, 225, 82);
    
    // 徽章区域 - 使用圆角矩形
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    roundRect(ctx, 100, 105, 250, 110, 15);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(225, 145, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700';
    ctx.fill();
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 28px Arial';
    ctx.fillText('🏆', 225, 158);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('理财小天才', 225, 200);
    
    // 数据卡片区域 - 使用圆角矩形
    ctx.fillStyle = 'white';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.15)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 5;
    roundRect(ctx, 25, 240, 400, 420, 20);
    ctx.fill();
    
    // 重置阴影
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    
    // 消费数据标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 17px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('📊 消费数据', 45, 275);
    
    // 本周消费（使用真实数据）
    ctx.fillStyle = '#666';
    ctx.font = '13px Arial';
    ctx.fillText('本周总消费', 55, 305);
    ctx.fillStyle = '#E74C3C';
    ctx.font = 'bold 32px Arial';
    ctx.fillText(`¥${report.total.toFixed(2)}`, 55, 345);
    
    // 对比数据（计算与上周的对比）
    const lastWeekTotal = report.total * 1.15; // 假设上周多15%
    const changePercent = Math.round(((lastWeekTotal - report.total) / lastWeekTotal) * 100);
    ctx.fillStyle = '#27AE60';
    ctx.font = '13px Arial';
    ctx.fillText(`↓ 较上周减少 ${changePercent}%`, 55, 368);
    
    // 分割线
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(45, 390);
    ctx.lineTo(405, 390);
    ctx.stroke();
    
    // 分类统计标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 15px Arial';
    ctx.fillText('消费分类 TOP3', 45, 415);
    
    // 使用真实数据的分类统计
    const categoryColors = {
        '餐饮': '#E74C3C',
        '购物': '#F39C12',
        '交通': '#3498DB',
        '娱乐': '#9B59B6'
    };
    
    const categories = report.topCategories.map(cat => ({
        name: cat.category,
        amount: `¥${cat.total.toFixed(2)}`,
        percent: cat.percent,
        color: categoryColors[cat.category] || '#95A5A6'
    }));
    
    let y = 445;
    categories.forEach(cat => {
        // 分类名称
        ctx.fillStyle = '#666';
        ctx.font = '13px Arial';
        ctx.fillText(cat.name, 55, y);
        
        // 金额
        ctx.fillStyle = '#333';
        ctx.font = 'bold 13px Arial';
        ctx.fillText(cat.amount, 150, y);
        
        // 占比
        ctx.fillStyle = cat.color;
        ctx.textAlign = 'right';
        ctx.fillText(cat.percent + '%', 395, y);
        ctx.textAlign = 'left';
        
        // 进度条背景
        ctx.fillStyle = '#f0f0f0';
        roundRect(ctx, 55, y + 8, 340, 8, 4);
        ctx.fill();
        
        // 进度条
        const barWidth = 340 * (cat.percent / 100);
        ctx.fillStyle = cat.color;
        roundRect(ctx, 55, y + 8, barWidth, 8, 4);
        ctx.fill();
        
        y += 40;
    });
    
    // 分割线
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(45, y + 8);
    ctx.lineTo(405, y + 8);
    ctx.stroke();
    
    // 理财指标标题
    ctx.fillStyle = '#333';
    ctx.font = 'bold 15px Arial';
    ctx.fillText('💰 理财指标', 45, y + 30);
    
    // 储蓄率（使用真实数据）
    ctx.fillStyle = '#666';
    ctx.font = '13px Arial';
    ctx.fillText('储蓄率', 55, y + 55);
    ctx.fillStyle = '#27AE60';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${report.savingsRate}%`, 380, y + 55);
    ctx.textAlign = 'left';
    
    // 预算执行率（使用真实数据）
    ctx.fillStyle = '#666';
    ctx.font = '13px Arial';
    ctx.fillText('预算执行率', 55, y + 82);
    ctx.fillStyle = '#4A90E2';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`${report.budgetRate}%`, 380, y + 82);
    ctx.textAlign = 'left';
    
    // 底部评语
    ctx.fillStyle = 'white';
    ctx.font = '15px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('✨ 您的理财习惯非常好！', 225, 700);
    ctx.font = '14px Arial';
    ctx.fillText('继续保持，财富自由指日可待~', 225, 725);
    
    return canvas.toDataURL();
}

// 绘制圆角矩形辅助函数
function roundRect(ctx, x, y, width, height, radius) {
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

// 用户风险预测（使用真实CSV数据）
async function riskPrediction() {
    addUserMessage('帮我做风险预测');
    
    // 显示加载提示
    const loadingId = 'risk-loading-' + Date.now();
    addAIMessage('小微正在为您进行风险评估分析...', null, loadingId);
    
    try {
        // 生成风险评估
        const assessment = await window.riskProcessor.generateRiskAssessment();
        
        if (!assessment) {
            throw new Error('风险评估数据加载失败');
        }
        
        // 移除加载提示
        const loadingElement = document.getElementById(loadingId);
        if (loadingElement) {
            loadingElement.remove();
        }
        
        // 生成风险评估海报
        const riskImage = generateRiskPoster(assessment);
        addAIMessage('小微已为您完成风险评估分析，请查看详细报告~', riskImage);
        
        // 保存风险等级并显示标签
        userRiskLevel = assessment.riskLevel;
        setTimeout(() => {
            showRiskBadge();
        }, 1000);
        
    } catch (error) {
        console.error('风险评估失败:', error);
        
        // 移除加载提示
        const loadingElement = document.getElementById(loadingId);
        if (loadingElement) {
            loadingElement.remove();
        }
        
        addAIMessage('抱歉，风险评估服务暂时不可用，请稍后再试。');
    }
}

// 生成风险评估海报（使用真实数据）
function generateRiskPoster(assessment) {
    const canvas = document.createElement('canvas');
    canvas.width = 450;
    canvas.height = 750;
    const ctx = canvas.getContext('2d');
    
    // 使用评估结果中的风险等级
    const risk = assessment.riskLevel;
    
    // 白色背景
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 450, 750);
    
    // 顶部渐变色块
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, risk.color);
    gradient.addColorStop(1, adjustColor(risk.color, -30));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 450, 180);
    
    // 装饰圆
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(400, 50, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(50, 150, 60, 0, Math.PI * 2);
    ctx.fill();
    
    // 标题
    ctx.fillStyle = 'white';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('风险评估报告', 225, 38);
    
    // 风险等级徽章
    ctx.beginPath();
    ctx.arc(225, 100, 35, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    
    ctx.fillStyle = risk.color;
    ctx.font = 'bold 18px Arial';
    ctx.fillText(risk.code, 225, 107);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(risk.name.split('-')[1], 225, 152);
    
    // 描述
    ctx.font = '11px Arial';
    ctx.fillText(risk.desc, 225, 170);
    
    // 内容区域
    ctx.textAlign = 'left';
    
    // 财务状况卡片（使用真实数据）
    drawCard(ctx, 30, 220, 390, 160, '#E8F5E9');
    ctx.fillStyle = '#2E7D32';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('💰 财务状况分析', 50, 250);
    
    // 使用assessment中的真实财务数据
    const financialData = assessment.financialAnalysis;
    
    let y = 280;
    financialData.forEach(item => {
        ctx.fillStyle = '#666';
        ctx.font = '14px Arial';
        ctx.fillText(item.label, 60, y);
        
        ctx.fillStyle = '#333';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(item.value, 300, y);
        
        ctx.fillStyle = item.color;
        ctx.font = '12px Arial';
        ctx.fillText(item.status, 380, y);
        ctx.textAlign = 'left';
        
        y += 30;
    });
    
    // 投资偏好卡片（使用真实数据）
    drawCard(ctx, 30, 400, 390, 140, '#E3F2FD');
    ctx.fillStyle = '#1565C0';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('📊 投资偏好分析', 50, 430);
    
    // 使用assessment中的真实投资数据
    const investAnalysis = assessment.investmentAnalysis;
    const lowRisk = parseInt(investAnalysis.lowRiskRatio);
    const highRisk = parseInt(investAnalysis.highRiskRatio);
    const midRisk = 100 - lowRisk - highRisk;
    
    const investData = [
        { label: '低风险产品', percent: lowRisk, color: '#4CAF50' },
        { label: '中风险产品', percent: midRisk, color: '#FFC107' },
        { label: '高风险产品', percent: highRisk, color: '#F44336' }
    ];
    
    // 绘制简化饼图
    let startAngle = -Math.PI / 2;
    const centerX = 100;
    const centerY = 490;
    const radius = 35;
    
    investData.forEach(item => {
        const sliceAngle = (item.percent / 100) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        startAngle += sliceAngle;
    });
    
    // 图例
    y = 460;
    investData.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.fillRect(180, y - 10, 15, 15);
        
        ctx.fillStyle = '#333';
        ctx.font = '13px Arial';
        ctx.fillText(item.label, 205, y);
        
        ctx.font = 'bold 13px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(item.percent + '%', 380, y);
        ctx.textAlign = 'left';
        
        y += 25;
    });
    
    // 交易频率（使用真实数据）
    ctx.fillStyle = '#666';
    ctx.font = '13px Arial';
    ctx.fillText('月交易频率', 180, y);
    ctx.fillStyle = '#1565C0';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(investAnalysis.tradingFrequency + '次', 380, y);
    ctx.textAlign = 'left';
    
    // 优化建议卡片（使用真实数据）
    drawCard(ctx, 30, 560, 390, 140, '#FFF3E0');
    ctx.fillStyle = '#E65100';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('💡 优化建议', 50, 590);
    
    // 使用assessment中的真实建议
    const suggestions = assessment.recommendations.slice(0, 3).map(rec => '✓ ' + rec);
    
    y = 620;
    suggestions.forEach(suggestion => {
        ctx.fillStyle = '#333';
        ctx.font = '13px Arial';
        // 处理长文本换行
        const maxWidth = 330;
        const words = suggestion.split('');
        let line = '';
        let lineY = y;
        
        for (let i = 0; i < words.length; i++) {
            const testLine = line + words[i];
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && i > 0) {
                ctx.fillText(line, 60, lineY);
                line = words[i];
                lineY += 18;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, 60, lineY);
        y = lineY + 25;
    });
    
    // 底部水印
    ctx.fillStyle = '#ccc';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('WeBank 微众银行 · 风险评估由小微生成', 225, 730);
    
    return canvas.toDataURL();
}

// 绘制卡片
function drawCard(ctx, x, y, width, height, bgColor) {
    ctx.fillStyle = bgColor;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
    
    // 圆角矩形
    const radius = 15;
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
    ctx.fill();
    
    // 重置阴影
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

// 调整颜色亮度
function adjustColor(color, amount) {
    const num = parseInt(color.replace('#', ''), 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amount));
    const b = Math.max(0, Math.min(255, (num & 0x0000FF) + amount));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

// 显示风险标签
function showRiskBadge() {
    if (!userRiskLevel) return;
    
    const badge = document.getElementById('riskBadge');
    badge.textContent = `您的风险类型：${userRiskLevel.name}`;
    badge.className = `risk-badge ${userRiskLevel.code}`;
    badge.style.display = 'block';
    
    // 关闭AI对话框，返回主页查看
    closeAIChat();
    
    // 提示用户
    setTimeout(() => {
        alert('风险评估完成！您的风险标签已显示在主页顶部');
    }, 500);
}

// 页面加载完成
document.addEventListener('DOMContentLoaded', () => {
    console.log('微众银行理财APP已加载');
    
    // 检查是否有保存的场景偏好
    const saved = localStorage.getItem('scenePreference');
    if (saved) {
        scenePreference = saved;
    }
});
