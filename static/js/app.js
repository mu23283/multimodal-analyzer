/**
 * 🔮 Multimodal Content Analyzer - Frontend
 */

(function () {
    'use strict';

    // ===== State =====
    const state = {
        file: null,
        fileType: null, // 'image' | 'video' | 'audio'
        selectedOption: null,
        analyzing: false,
        history: JSON.parse(localStorage.getItem('analyzer_history') || '[]'),
    };

    // ===== Analysis Options =====
    const optionsMap = {
        image: [
            { id: 'ocr', icon: '📝', label: '文字提取 (OCR)', desc: '提取图中所有文字' },
            { id: 'describe', icon: '🔍', label: '内容描述', desc: '详细描述图片内容' },
            { id: 'objects', icon: '📦', label: '物体识别', desc: '识别图中物体' },
            { id: 'chart', icon: '📊', label: '图表分析', desc: '分析图表数据和趋势' },
            { id: 'code', icon: '💻', label: '代码分析', desc: '分析截图中的代码' },
            { id: 'scene', icon: '🌄', label: '场景理解', desc: '理解场景和上下文' },
        ],
        video: [
            { id: 'summarize', icon: '📝', label: '内容摘要', desc: '概括视频核心内容' },
            { id: 'subtitle', icon: '💬', label: '字幕提取', desc: '提取视频中的文字' },
            { id: 'action', icon: '🏃', label: '动作识别', desc: '识别关键动作和事件' },
            { id: 'describe', icon: '🔍', label: '详细描述', desc: '逐帧描述视频内容' },
        ],
        audio: [
            { id: 'transcribe', icon: '📝', label: '语音转录', desc: '转录音频为文字' },
            { id: 'speaker', icon: '👥', label: '说话人区分', desc: '区分不同说话人' },
            { id: 'summarize', icon: '📋', label: '内容总结', desc: '概括音频核心内容' },
            { id: 'translate', icon: '🌐', label: '翻译', desc: '翻译音频内容' },
        ],
    };

    // ===== DOM Elements =====
    const $ = (sel) => document.querySelector(sel);
    const uploadArea = $('#uploadArea');
    const fileInput = $('#fileInput');
    const filePreview = $('#filePreview');
    const previewMedia = $('#previewMedia');
    const fileName = $('#fileName');
    const fileSize = $('#fileSize');
    const btnRemove = $('#btnRemove');
    const optionsSection = $('#optionsSection');
    const optionsGrid = $('#optionsGrid');
    const customPrompt = $('#customPrompt');
    const btnAnalyze = $('#btnAnalyze');
    const resultSection = $('#resultSection');
    const resultContent = $('#resultContent');
    const resultMeta = $('#resultMeta');
    const btnCopy = $('#btnCopy');
    const btnExport = $('#btnExport');
    const btnNew = $('#btnNew');
    const historySection = $('#historySection');
    const historyList = $('#historyList');
    const btnClearHistory = $('#btnClearHistory');
    const toast = $('#toast');

    // ===== Init =====
    function init() {
        renderHistory();
        bindEvents();
    }

    // ===== Events =====
    function bindEvents() {
        // Upload
        uploadArea.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', handleFileSelect);

        // Drag & Drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            if (e.dataTransfer.files.length) {
                handleFile(e.dataTransfer.files[0]);
            }
        });

        // Remove
        btnRemove.addEventListener('click', resetFile);

        // Analyze
        btnAnalyze.addEventListener('click', analyze);

        // Result actions
        btnCopy.addEventListener('click', copyResult);
        btnExport.addEventListener('click', exportResult);
        btnNew.addEventListener('click', resetAll);

        // History
        btnClearHistory.addEventListener('click', clearHistory);

        // Paste support
        document.addEventListener('paste', (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.kind === 'file') {
                    handleFile(item.getAsFile());
                    break;
                }
            }
        });
    }

    // ===== File Handling =====
    function handleFileSelect(e) {
        if (e.target.files.length) {
            handleFile(e.target.files[0]);
        }
    }

    function handleFile(file) {
        if (!file) return;

        // Detect type
        const type = file.type.split('/')[0];
        if (!['image', 'video', 'audio'].includes(type)) {
            showToast('⚠️ 不支持的文件类型，请上传图片、视频或音频');
            return;
        }

        // Check size (50MB)
        if (file.size > 50 * 1024 * 1024) {
            showToast('⚠️ 文件过大，最大支持 50MB');
            return;
        }

        state.file = file;
        state.fileType = type;
        state.selectedOption = null;

        // Show preview
        uploadArea.style.display = 'none';
        filePreview.style.display = 'block';
        fileName.textContent = file.name;
        fileSize.textContent = formatSize(file.size);

        // Render media preview
        previewMedia.innerHTML = '';
        const url = URL.createObjectURL(file);
        if (type === 'image') {
            const img = document.createElement('img');
            img.src = url;
            previewMedia.appendChild(img);
        } else if (type === 'video') {
            const video = document.createElement('video');
            video.src = url;
            video.controls = true;
            video.preload = 'metadata';
            previewMedia.appendChild(video);
        } else {
            const audio = document.createElement('audio');
            audio.src = url;
            audio.controls = true;
            previewMedia.appendChild(audio);
        }

        // Show options
        renderOptions(type);
        optionsSection.style.display = 'block';
        resultSection.style.display = 'none';
    }

    function resetFile() {
        state.file = null;
        state.fileType = null;
        state.selectedOption = null;
        fileInput.value = '';
        uploadArea.style.display = 'block';
        filePreview.style.display = 'none';
        optionsSection.style.display = 'none';
        resultSection.style.display = 'none';
        previewMedia.innerHTML = '';
    }

    function resetAll() {
        resetFile();
        customPrompt.value = '';
    }

    // ===== Options =====
    function renderOptions(type) {
        const options = optionsMap[type] || [];
        optionsGrid.innerHTML = '';
        options.forEach((opt) => {
            const card = document.createElement('div');
            card.className = 'option-card';
            card.dataset.id = opt.id;
            card.innerHTML = `
                <span class="option-icon">${opt.icon}</span>
                <div>
                    <div class="option-label">${opt.label}</div>
                    <div class="option-desc">${opt.desc}</div>
                </div>
            `;
            card.addEventListener('click', () => selectOption(card, opt.id));
            optionsGrid.appendChild(card);
        });
    }

    function selectOption(card, id) {
        document.querySelectorAll('.option-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        state.selectedOption = id;
    }

    // ===== Analysis =====
    async function analyze() {
        if (!state.file || state.analyzing) return;

        const prompt = customPrompt.value.trim() || getDefaultPrompt();
        state.analyzing = true;
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('file', state.file);
            formData.append('prompt', prompt);

            const resp = await fetch('/api/analyze', {
                method: 'POST',
                body: formData,
            });

            if (!resp.ok) {
                const err = await resp.json().catch(() => ({ error: '请求失败' }));
                throw new Error(err.error || `HTTP ${resp.status}`);
            }

            const data = await resp.json();
            showResult(data);

            // Save to history
            addHistory({
                name: state.file.name,
                type: state.fileType,
                option: state.selectedOption,
                result: data.content,
                time: Date.now(),
            });
        } catch (err) {
            showToast(`❌ 分析失败: ${err.message}`);
        } finally {
            state.analyzing = false;
            setLoading(false);
        }
    }

    function getDefaultPrompt() {
        const optionLabels = {
            // Image
            ocr: '提取图中所有文字，保持排版结构',
            describe: '详细描述这张图片的内容',
            objects: '识别图中所有物体并分类说明',
            chart: '分析图表中的数据、趋势和关键信息',
            code: '分析截图中的代码，说明其功能和逻辑',
            scene: '理解图片的场景和上下文，给出深入分析',
            // Video
            summarize: '用3-5句话概括视频核心内容',
            subtitle: '提取视频中出现的所有文字和字幕',
            action: '识别视频中的关键动作和事件',
            // Audio
            transcribe: '转录音频内容为文字',
            speaker: '转录并区分不同说话人',
            translate: '将音频内容翻译为中文',
        };
        return optionLabels[state.selectedOption] || '分析这个文件的内容';
    }

    // ===== Result =====
    function showResult(data) {
        resultContent.textContent = data.content;
        resultMeta.innerHTML = '';
        if (data.usage) {
            resultMeta.innerHTML = `
                <span>Tokens: ${data.usage.total_tokens || '-'}</span>
                <span>耗时: ${data.duration || '-'}</span>
            `;
        }
        resultSection.style.display = 'block';
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function copyResult() {
        const text = resultContent.textContent;
        navigator.clipboard.writeText(text).then(() => {
            showToast('✅ 已复制到剪贴板');
        }).catch(() => {
            // Fallback
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            showToast('✅ 已复制到剪贴板');
        });
    }

    function exportResult() {
        const text = resultContent.textContent;
        const name = state.file?.name || 'result';
        const md = `# 分析结果: ${name}\n\n${text}\n\n---\n*Generated by Multimodal Content Analyzer*\n`;
        downloadFile(md, `${name.replace(/\.[^.]+$/, '')}_analysis.md`, 'text/markdown');
        showToast('✅ 已导出 Markdown');
    }

    // ===== History =====
    function addHistory(item) {
        state.history.unshift(item);
        if (state.history.length > 50) state.history.pop();
        localStorage.setItem('analyzer_history', JSON.stringify(state.history));
        renderHistory();
    }

    function renderHistory() {
        if (!state.history.length) {
            historyList.innerHTML = '<p class="empty-state">暂无分析记录</p>';
            return;
        }
        historyList.innerHTML = state.history
            .slice(0, 10)
            .map((item, i) => {
                const icon = item.type === 'image' ? '🖼️' : item.type === 'video' ? '🎬' : '🎵';
                const time = new Date(item.time).toLocaleString('zh-CN', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                });
                return `
                    <div class="history-item" data-index="${i}">
                        <span class="history-icon">${icon}</span>
                        <div class="history-info">
                            <div class="history-name">${escapeHtml(item.name)}</div>
                            <div class="history-type">${item.option || '自定义分析'}</div>
                        </div>
                        <span class="history-time">${time}</span>
                    </div>
                `;
            })
            .join('');

        // Click to view
        historyList.querySelectorAll('.history-item').forEach((el) => {
            el.addEventListener('click', () => {
                const idx = parseInt(el.dataset.index);
                const item = state.history[idx];
                if (item) {
                    resultContent.textContent = item.result;
                    resultMeta.innerHTML = '';
                    resultSection.style.display = 'block';
                    resultSection.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }

    function clearHistory() {
        state.history = [];
        localStorage.removeItem('analyzer_history');
        renderHistory();
        showToast('✅ 历史已清空');
    }

    // ===== Helpers =====
    function setLoading(loading) {
        const text = btnAnalyze.querySelector('.btn-text');
        const load = btnAnalyze.querySelector('.btn-loading');
        btnAnalyze.disabled = loading;
        text.style.display = loading ? 'none' : 'inline';
        load.style.display = loading ? 'inline' : 'none';
    }

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }

    function formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function escapeHtml(str) {
        const d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ===== Start =====
    init();
})();
