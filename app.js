// app.js
document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  // API 設定関連
  const accordionToggle = document.getElementById('accordion-toggle');
  const accordionArrow = document.getElementById('accordion-arrow');
  const accordionContent = document.getElementById('accordion-content');
  const apiKeyInput = document.getElementById('api-key-input');
  const apiStatusBadge = document.getElementById('api-status-badge');
  const saveApiBtn = document.getElementById('save-api-btn');
  const deleteApiBtn = document.getElementById('delete-api-btn');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  
  // 入力 & アップロード関連
  const lectureTitleInput = document.getElementById('lecture-title');
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const fileDetails = document.getElementById('file-details');
  const fileNameDisplay = document.getElementById('file-name-display');
  const fileSizeDisplay = document.getElementById('file-size-display');
  const removeFileBtn = document.getElementById('remove-file-btn');
  const generateBtn = document.getElementById('generate-btn');
  
  // ステータス & エラー関連
  const statusContainer = document.getElementById('status-container');
  const statusTitle = document.getElementById('status-title');
  const statusText = document.getElementById('status-text');
  const errorContainer = document.getElementById('error-container');
  const errorMessageText = document.getElementById('error-message-text');
  
  // 生成結果関連
  const resultsContainer = document.getElementById('results-container');
  const transcriptOut = document.getElementById('transcript-out');
  const summaryOut = document.getElementById('summary-out');
  const pointsOut = document.getElementById('points-out');
  const copyTranscriptBtn = document.getElementById('copy-transcript-btn');
  const copySummaryBtn = document.getElementById('copy-summary-btn');
  const copyPointsBtn = document.getElementById('copy-points-btn');
  const toastContainer = document.getElementById('toast-container');
  
  // --- グローバル状態管理 ---
  let selectedFile = null;
  let isProcessing = false;

  // アプリ起動時の初期化
  init();

  function init() {
    loadApiKey();
    setupEventListeners();
  }

  // --- APIキー管理機能 ---
  function loadApiKey() {
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      apiKeyInput.value = savedKey;
      updateApiStatusBadge(true);
      closeAccordion();
    } else {
      updateApiStatusBadge(false);
      openAccordion();
    }
  }

  function updateApiStatusBadge(isConfigured) {
    if (isConfigured) {
      apiStatusBadge.className = 'badge badge-success';
      apiStatusBadge.innerHTML = '<span style="width: 6px; height: 6px; background-color: var(--success); border-radius: 50%; display: inline-block;"></span> 設定済み';
      deleteApiBtn.disabled = false;
    } else {
      apiStatusBadge.className = 'badge badge-empty';
      apiStatusBadge.innerHTML = '<span style="width: 6px; height: 6px; background-color: var(--danger); border-radius: 50%; display: inline-block;"></span> 未設定';
      deleteApiBtn.disabled = true;
    }
    updateGenerateBtnState();
  }

  function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (!key) {
      showToast('APIキーを入力してください。', 'info');
      return;
    }
    if (!key.startsWith('AIzaSy')) {
      showToast('無効なAPIキーの形式です。正しいキーを入力してください。', 'info');
    }
    localStorage.setItem('gemini_api_key', key);
    updateApiStatusBadge(true);
    showToast('APIキーを保存しました。');
    setTimeout(closeAccordion, 500); // 0.5秒後にアコーディオンを閉じる
  }

  function deleteApiKey() {
    localStorage.removeItem('gemini_api_key');
    apiKeyInput.value = '';
    updateApiStatusBadge(false);
    showToast('APIキーを削除しました。', 'info');
    openAccordion();
  }

  // --- アコーディオン制御 ---
  function toggleAccordion() {
    const isOpen = accordionContent.classList.contains('open');
    if (isOpen) {
      closeAccordion();
    } else {
      openAccordion();
    }
  }

  function openAccordion() {
    accordionContent.classList.add('open');
    accordionArrow.classList.add('open');
  }

  function closeAccordion() {
    accordionContent.classList.remove('open');
    accordionArrow.classList.remove('open');
  }

  // --- イベントリスナー設定 ---
  function setupEventListeners() {
    // APIキー関連
    accordionToggle.addEventListener('click', toggleAccordion);
    saveApiBtn.addEventListener('click', saveApiKey);
    deleteApiBtn.addEventListener('click', deleteApiKey);
    
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = apiKeyInput.getAttribute('type') === 'password';
      apiKeyInput.setAttribute('type', isPassword ? 'text' : 'password');
    });

    // 講義名入力
    lectureTitleInput.addEventListener('input', updateGenerateBtnState);

    // ドラッグ＆ドロップ ドロップゾーン
    dropzone.addEventListener('click', () => fileInput.click());
    
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFileSelection(e.target.files[0]);
      }
    });

    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isProcessing) return;
        dropzone.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('dragover');
      }, false);
    });

    dropzone.addEventListener('drop', (e) => {
      if (isProcessing) return;
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        handleFileSelection(files[0]);
      }
    }, false);

    // ファイル削除
    removeFileBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // ドロップゾーンのクリックイベント発火防止
      clearSelectedFile();
    });

    // 生成実行ボタン
    generateBtn.addEventListener('click', generateLectureNotes);

    // コピーボタン
    copyTranscriptBtn.addEventListener('click', () => copyToClipboard(transcriptOut.value, '文字起こし全文をコピーしました'));
    copySummaryBtn.addEventListener('click', () => copyToClipboard(summaryOut.value, '3行要約をコピーしました'));
    copyPointsBtn.addEventListener('click', () => {
      const points = Array.from(pointsOut.querySelectorAll('li'))
        .map(li => `・ ${li.innerText.trim()}`)
        .join('\n');
      copyToClipboard(points, '重要ポイントをコピーしました');
    });
  }

  // --- ファイル選択ハンドリング ---
  function handleFileSelection(file) {
    if (!file) return;

    // 音声ファイルの簡易チェック
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|ogg|flac|aac|wma|caf|webm)$/i)) {
      showError('音声ファイル（MP3, WAV, M4A, CAF等）を選択してください。');
      clearSelectedFile();
      return;
    }

    // サイズ上限（20MB = 20 * 1024 * 1024 bytes）
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      showError('ファイルサイズが20MBを超えています。20MB以下のファイルを選択してください。');
      clearSelectedFile();
      return;
    }

    selectedFile = file;
    hideError();

    // ファイル詳細UIの更新
    fileNameDisplay.textContent = file.name;
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
    fileSizeDisplay.textContent = `${sizeMB} MB`;
    fileDetails.style.display = 'flex';

    updateGenerateBtnState();
  }

  function clearSelectedFile() {
    selectedFile = null;
    fileInput.value = '';
    fileDetails.style.display = 'none';
    updateGenerateBtnState();
  }

  // 生成ボタンの活性状態更新
  function updateGenerateBtnState() {
    const hasApiKey = !!localStorage.getItem('gemini_api_key');
    const hasLectureTitle = !!lectureTitleInput.value.trim();
    const hasFile = !!selectedFile;

    generateBtn.disabled = !(hasApiKey && hasLectureTitle && hasFile && !isProcessing);
  }

  // --- 音声ファイルからBase64への変換 ---
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // DataURL (data:audio/mp3;base64,xxxx...) から Base64部分のみ抽出
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  }

  // --- Gemini API連携 ＆ 音声解析 ---
  async function generateLectureNotes() {
    const apiKey = localStorage.getItem('gemini_api_key');
    const title = lectureTitleInput.value.trim();

    if (!apiKey || !title || !selectedFile) {
      showError('設定または入力に不備があります。確認のうえ再試行してください。');
      return;
    }

    setLoadingState(true);
    hideError();
    resultsContainer.style.display = 'none';

    try {
      updateStatusText('音声を読み込み中...', '音声ファイルをBase64データに変換しています。');
      const base64Data = await fileToBase64(selectedFile);
      const mimeType = selectedFile.type || getMimeTypeFromExtension(selectedFile.name);

      updateStatusText('Gemini AIに送信中...', '音声を送信してAI解析を実行しています。これには数十秒〜数分かかる場合があります。');

      // API エンドポイント (gemini-3.5-flash)
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;

      const prompt = `あなたは非常に優秀な大学の講義アシスタントです。
提供された音声ファイルを分析し、以下のフォーマットに沿って応答を生成してください。
講義名: 「${title}」

出力の要件:
1. transcript: 音声の文字起こし全文。不自然な言い淀み（「えーっと」「あの」など）やフィラー単語はすべて除去し、自然で読みやすい、かつ講義内容が正しく伝わる日本語で再現してください。
2. summary: 講義の要約を、必ず改行区切りの「厳密に3行（3つの文章）」で生成してください。
3. key_points: 講義で触れられている主要なトピック、定義、または重要概念を「3個〜5個」抽出してください。

出力は指定されたスキーマに従ってJSONオブジェクトとして生成してください。`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType,
                    data: base64Data
                  }
                },
                {
                  text: prompt
                }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                transcript: {
                  type: "STRING",
                  description: "講義音声の文字起こし全文"
                },
                summary: {
                  type: "STRING",
                  description: "改行で区切られた3行の要約テキスト"
                },
                key_points: {
                  type: "ARRAY",
                  items: {
                    type: "STRING"
                  },
                  description: "3〜5個の重要ポイントリスト"
                }
              },
              required: ["transcript", "summary", "key_points"]
            }
          }
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(parseApiError(response.status, errData));
      }

      const responseData = await response.json();
      
      // レスポンスの抽出とJSONパース
      const candidates = responseData.candidates;
      if (!candidates || candidates.length === 0 || !candidates[0].content || !candidates[0].content.parts || candidates[0].content.parts.length === 0) {
        throw new Error('Gemini APIから無効なデータが返されました。もう一度お試しください。');
      }

      const responseText = candidates[0].content.parts[0].text;
      const resultJson = JSON.parse(responseText);

      // 結果のレンダリング
      renderResults(resultJson);
      showToast('音声ノートの生成が完了しました！');

    } catch (err) {
      console.error(err);
      let errMsg = '通信エラーが発生しました。インターネット接続を確認して再度お試しください。';
      if (err instanceof SyntaxError) {
        errMsg = 'AIの返答データを正常に解析できませんでした。再度実行してみてください。';
      } else if (err.message) {
        errMsg = err.message;
      }
      showError(errMsg);
    } finally {
      setLoadingState(false);
    }
  }

  // --- APIエラー判定 ---
  function parseApiError(status, errData) {
    const details = errData.error?.message || '';
    if (status === 400) {
      return `リクエストが不正です。ファイル形式が非対応か、データサイズに問題がある可能性があります。(${details})`;
    } else if (status === 403) {
      return 'APIキーが無効です。APIキー設定パネルから正しいキーが保存されているか確認してください。';
    } else if (status === 429) {
      return 'APIの実行回数制限（Rate Limit）に達しました。しばらく待ってから再度お試しください。';
    } else if (status >= 500) {
      return `Geminiのサーバー側で一時的なエラーが発生しています。時間をおいてから再度お試しください。(${details})`;
    }
    return `エラーが発生しました (ステータスコード: ${status})。${details}`;
  }

  // 拡張子から簡易的にMIMEタイプを判別するヘルパー
  function getMimeTypeFromExtension(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const mimeMap = {
      'mp3': 'audio/mp3',
      'mpeg': 'audio/mpeg',
      'wav': 'audio/wav',
      'ogg': 'audio/ogg',
      'm4a': 'audio/m4a',
      'flac': 'audio/flac',
      'aac': 'audio/aac',
      'wma': 'audio/x-ms-wma',
      'caf': 'audio/x-caf',
      'webm': 'audio/webm'
    };
    return mimeMap[ext] || 'audio/mp3'; // デフォルトは mp3
  }

  // --- 結果描画 ---
  function renderResults(data) {
    transcriptOut.value = data.transcript || '';
    summaryOut.value = data.summary || '';
    
    // 重要ポイントのリストレンダリング
    pointsOut.innerHTML = '';
    const points = data.key_points || [];
    points.forEach(point => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="point-bullet">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </span>
        <div>${escapeHtml(point)}</div>
      `;
      pointsOut.appendChild(li);
    });

    resultsContainer.style.display = 'flex';
    // 結果表示位置までスムーススクロール
    resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // HTMLエスケープヘルパー
  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- ローディング状態管理 ---
  function setLoadingState(loading) {
    isProcessing = loading;
    generateBtn.disabled = loading;
    lectureTitleInput.disabled = loading;
    apiKeyInput.disabled = loading;
    saveApiBtn.disabled = loading;
    deleteApiBtn.disabled = loading && !localStorage.getItem('gemini_api_key');
    
    // ドロップゾーンのアクティブ状態制御
    if (loading) {
      dropzone.style.pointerEvents = 'none';
      dropzone.style.opacity = '0.5';
      removeFileBtn.style.display = 'none';
      statusContainer.style.display = 'flex';
      statusContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      dropzone.style.pointerEvents = 'auto';
      dropzone.style.opacity = '1';
      if (selectedFile) {
        removeFileBtn.style.display = 'flex';
      }
      statusContainer.style.display = 'none';
      updateGenerateBtnState();
    }
  }

  function updateStatusText(title, desc) {
    statusTitle.textContent = title;
    statusText.textContent = desc;
  }

  // --- クリップボードコピー & トースト通知 ---
  function copyToClipboard(text, successMsg) {
    if (!text) {
      showToast('コピーするコンテンツがありません。', 'info');
      return;
    }
    
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg || 'コピーしました！');
    }).catch(err => {
      console.error('コピー失敗: ', err);
      showToast('コピーに失敗しました。お手数ですが手動で選択してコピーしてください。', 'info');
    });
  }

  // トースト表示ロジック
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // アイコンの設定
    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
    } else {
      iconSvg = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      `;
    }

    toast.innerHTML = `
      <span class="toast-icon">${iconSvg}</span>
      <span>${escapeHtml(message)}</span>
    `;

    toastContainer.appendChild(toast);

    // アニメーション用に次の描画フレームでクラスを追加
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    // 2.5秒後にフェードアウトし、削除する
    setTimeout(() => {
      toast.classList.remove('show');
      toast.addEventListener('transitionend', () => {
        toast.remove();
      });
    }, 2500);
  }

  // --- エラー表示制御 ---
  function showError(msg) {
    errorMessageText.textContent = msg;
    errorContainer.style.display = 'flex';
    errorContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideError() {
    errorContainer.style.display = 'none';
  }
});
