/**
 * 智谱AI API 代理服务器示例
 * 
 * 这个示例展示如何创建一个简单的Node.js代理服务器来解决CORS问题
 * 
 * 使用方法：
 * 1. 安装Node.js (https://nodejs.org/)
 * 2. 安装依赖: npm install express cors node-fetch
 * 3. 运行服务器: node api-proxy-example.js
 * 4. 修改前端代码中的API_URL为: http://localhost:3000/api/chat
 */

const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = 3000;

// 智谱AI配置
const ZHIPU_API_KEY = '23c9fd677fc547169bd49fc6a32e55eb.teE28nrIsC0GpLdX';
const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

// 启用CORS（允许前端跨域访问）
app.use(cors());

// 解析JSON请求体
app.use(express.json());

// API代理端点
app.post('/api/chat', async (req, res) => {
    try {
        console.log('收到聊天请求:', req.body);
        
        // 构建请求体
        const requestBody = {
            model: req.body.model || 'glm-4-flash',
            messages: req.body.messages || [],
            temperature: req.body.temperature || 0.7,
            top_p: req.body.top_p || 0.7,
            max_tokens: req.body.max_tokens || 1024
        };
        
        // 调用智谱AI API
        const response = await fetch(ZHIPU_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${ZHIPU_API_KEY}`
            },
            body: JSON.stringify(requestBody)
        });
        
        console.log('智谱AI响应状态:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('智谱AI响应成功');
            res.json(data);
        } else {
            const errorData = await response.json().catch(() => ({}));
            console.error('智谱AI API错误:', errorData);
            res.status(response.status).json({
                error: '智谱AI API调用失败',
                details: errorData
            });
        }
    } catch (error) {
        console.error('代理服务器错误:', error);
        res.status(500).json({
            error: '服务器内部错误',
            message: error.message
        });
    }
});

// 健康检查端点
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        message: '智谱AI代理服务器运行正常',
        timestamp: new Date().toISOString()
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 智谱AI代理服务器已启动                                  ║
║                                                            ║
║   📍 服务地址: http://localhost:${PORT}                      ║
║   🔗 API端点: http://localhost:${PORT}/api/chat             ║
║   ❤️  健康检查: http://localhost:${PORT}/health             ║
║                                                            ║
║   💡 使用提示:                                              ║
║   1. 前端代码中将API_URL改为上述API端点                      ║
║   2. 确保前端应用正在运行                                    ║
║   3. 现在可以正常调用智谱AI了！                              ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n正在关闭服务器...');
    process.exit(0);
});
