# 🔮 Multimodal Content Analyzer

多模态内容分析工具 — 上传图片、视频、音频，AI 自动分析。

## ✨ 功能

- 🖼️ **图片分析**：OCR 文字提取、物体识别、场景描述、图表分析
- 🎬 **视频分析**：内容摘要、字幕提取、动作识别
- 🎵 **音频分析**：语音转录、说话人区分、内容总结
- 📊 **分析历史**：保留分析记录，支持导出

## 🚀 快速开始

### 方式一：本地运行

```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务
python app.py

# 访问 http://localhost:8080
```

### 方式二：Docker

```bash
docker build -t multimodal-analyzer .
docker run -p 8080:8080 multimodal-analyzer
```

### 方式三：在线演示

访问 [GitHub Pages Demo](https://your-username.github.io/multimodal-analyzer/)

## 📁 项目结构

```
multimodal-analyzer/
├── app.py                  # Flask 后端入口
├── requirements.txt        # Python 依赖
├── Dockerfile             # Docker 配置
├── static/
│   ├── css/style.css      # 样式
│   ├── js/app.js          # 前端逻辑
│   └── icons/             # 图标资源
├── templates/
│   └── index.html         # 主页面
└── backend/
    ├── analyzer.py        # 分析核心逻辑
    └── utils.py           # 工具函数
```

## 🛠️ 技术栈

- **前端**：HTML5 + CSS3 + Vanilla JS（零依赖）
- **后端**：Python Flask
- **AI**：支持 OpenAI / MiMo / 本地模型
- **部署**：支持 Docker、云函数、VPS

## 📄 License

MIT
