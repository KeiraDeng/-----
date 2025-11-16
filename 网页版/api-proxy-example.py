"""
智谱AI API 代理服务器示例 (Python Flask版本)

这个示例展示如何创建一个简单的Flask代理服务器来解决CORS问题

使用方法：
1. 安装Python 3.7+ (https://www.python.org/)
2. 安装依赖: pip install flask flask-cors requests
3. 运行服务器: python api-proxy-example.py
4. 修改前端代码中的API_URL为: http://localhost:5000/api/chat
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import json
from datetime import datetime

app = Flask(__name__)
CORS(app)  # 启用CORS，允许前端跨域访问

# 智谱AI配置
ZHIPU_API_KEY = '23c9fd677fc547169bd49fc6a32e55eb.teE28nrIsC0GpLdX'
ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'


@app.route('/api/chat', methods=['POST'])
def chat():
    """API代理端点"""
    try:
        # 获取请求数据
        data = request.get_json()
        print(f'收到聊天请求: {json.dumps(data, ensure_ascii=False)}')
        
        # 构建请求体
        request_body = {
            'model': data.get('model', 'glm-4-flash'),
            'messages': data.get('messages', []),
            'temperature': data.get('temperature', 0.7),
            'top_p': data.get('top_p', 0.7),
            'max_tokens': data.get('max_tokens', 1024)
        }
        
        # 调用智谱AI API
        response = requests.post(
            ZHIPU_API_URL,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {ZHIPU_API_KEY}'
            },
            json=request_body,
            timeout=30
        )
        
        print(f'智谱AI响应状态: {response.status_code}')
        
        if response.ok:
            result = response.json()
            print('智谱AI响应成功')
            return jsonify(result)
        else:
            error_data = response.json() if response.text else {}
            print(f'智谱AI API错误: {error_data}')
            return jsonify({
                'error': '智谱AI API调用失败',
                'details': error_data
            }), response.status_code
            
    except requests.exceptions.Timeout:
        print('请求超时')
        return jsonify({
            'error': '请求超时',
            'message': '智谱AI API响应超时，请稍后重试'
        }), 504
        
    except Exception as e:
        print(f'代理服务器错误: {str(e)}')
        return jsonify({
            'error': '服务器内部错误',
            'message': str(e)
        }), 500


@app.route('/health', methods=['GET'])
def health():
    """健康检查端点"""
    return jsonify({
        'status': 'ok',
        'message': '智谱AI代理服务器运行正常',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/', methods=['GET'])
def index():
    """首页"""
    return '''
    <html>
    <head>
        <title>智谱AI代理服务器</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                max-width: 800px;
                margin: 50px auto;
                padding: 20px;
                background: #f5f5f5;
            }
            .card {
                background: white;
                padding: 30px;
                border-radius: 10px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            h1 { color: #333; }
            .endpoint {
                background: #f8f8f8;
                padding: 10px;
                border-radius: 5px;
                font-family: monospace;
                margin: 10px 0;
            }
            .status {
                color: #4CAF50;
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <div class="card">
            <h1>🚀 智谱AI代理服务器</h1>
            <p class="status">✅ 服务器运行正常</p>
            
            <h2>📍 API端点</h2>
            <div class="endpoint">POST http://localhost:5000/api/chat</div>
            
            <h2>❤️ 健康检查</h2>
            <div class="endpoint">GET http://localhost:5000/health</div>
            
            <h2>💡 使用说明</h2>
            <ol>
                <li>在前端代码中将API_URL改为上述API端点</li>
                <li>确保前端应用正在运行</li>
                <li>现在可以正常调用智谱AI了！</li>
            </ol>
        </div>
    </body>
    </html>
    '''


if __name__ == '__main__':
    print("""
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 智谱AI代理服务器已启动                                  ║
║                                                            ║
║   📍 服务地址: http://localhost:5000                        ║
║   🔗 API端点: http://localhost:5000/api/chat               ║
║   ❤️  健康检查: http://localhost:5000/health               ║
║                                                            ║
║   💡 使用提示:                                              ║
║   1. 前端代码中将API_URL改为上述API端点                      ║
║   2. 确保前端应用正在运行                                    ║
║   3. 现在可以正常调用智谱AI了！                              ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    """)
    
    app.run(host='0.0.0.0', port=5000, debug=True)
