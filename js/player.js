// グローバル変数
let playerId = null;
let playerData = null;
let todayRecord = null;
let weightChart = null;
let conditionChart = null;

// ページ初期化
document.addEventListener('DOMContentLoaded', async () => {
    // 認証チェック
    if (localStorage.getItem('userType') !== 'player') {
        window.location.href = 'index.html';
        return;
    }
    
    playerId = localStorage.getItem('playerId');
    if (!playerId) {
        window.location.href = 'index.html';
        return;
    }

    // 今日の日付表示
    document.getElementById('todayDate').textContent = formatDate(new Date());

    // 選手情報を取得
    await loadPlayerData();
    
    // 今日の記録をチェック
    await checkTodayRecord();

    // フォーム送信イベント
    document.getElementById('conditionForm').addEventListener('submit', handleFormSubmit);
});

// 選手データ読み込み
async function loadPlayerData() {
    try {
        playerData = await db.players.getById(playerId);
        
        document.getElementById('playerName').textContent = 
            `${playerData.number} - ${playerData.name} (${playerData.position})`;
        document.getElementById('targetWeight').textContent = playerData.target_weight || '--';
    } catch (error) {
        console.error('選手データ読み込みエラー:', error);
        alert('選手データの読み込みに失敗しました。');
    }
}

// 今日の記録チェック
async function checkTodayRecord() {
    try {
        const today = formatDateForAPI(new Date());
        todayRecord = await db.conditionRecords.getByPlayerIdAndDate(playerId, today);
        
        if (todayRecord) {
            // 既存の記録がある場合、フォームに値をセット
            document.getElementById('weight').value = todayRecord.weight;
            document.getElementById('rpe').value = todayRecord.rpe;
            document.getElementById('sleepHours').value = todayRecord.sleep_hours;
            document.getElementById('condition').value = todayRecord.condition;
            setCondition(todayRecord.condition);
            updateRPEDisplay();
            
            // 情報メッセージを表示
            document.getElementById('todayRecordInfo').style.display = 'block';
        }
    } catch (error) {
        console.error('今日の記録チェックエラー:', error);
    }
}

// フォーム送信処理
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const weight = parseFloat(document.getElementById('weight').value);
    const rpe = parseInt(document.getElementById('rpe').value);
    const sleepHours = parseFloat(document.getElementById('sleepHours').value);
    const condition = parseInt(document.getElementById('condition').value);
    
    const recordData = {
        player_id: playerId,
        record_date: formatDateForAPI(new Date()),
        weight: weight,
        rpe: rpe,
        sleep_hours: sleepHours,
        condition: condition
    };
    
    try {
        if (todayRecord) {
            // 更新
            await db.conditionRecords.update(todayRecord.id, recordData);
            alert('記録を更新しました！');
        } else {
            // 新規作成
            await db.conditionRecords.create(recordData);
            alert('記録を保存しました！');
        }
        
        // 記録を再チェック
        await checkTodayRecord();
        
    } catch (error) {
        console.error('記録保存エラー:', error);
        alert('記録の保存に失敗しました。');
    }
}

// タブ切り替え
function switchTab(tab) {
    if (tab === 'input') {
        document.getElementById('inputContent').style.display = 'block';
        document.getElementById('recordsContent').style.display = 'none';
        document.getElementById('inputTab').classList.add('border-blue-600', 'text-blue-600');
        document.getElementById('inputTab').classList.remove('text-gray-600', 'border-transparent');
        document.getElementById('recordsTab').classList.remove('border-blue-600', 'text-blue-600');
        document.getElementById('recordsTab').classList.add('text-gray-600', 'border-transparent');
    } else {
        document.getElementById('inputContent').style.display = 'none';
        document.getElementById('recordsContent').style.display = 'block';
        document.getElementById('recordsTab').classList.add('border-blue-600', 'text-blue-600');
        document.getElementById('recordsTab').classList.remove('text-gray-600', 'border-transparent');
        document.getElementById('inputTab').classList.remove('border-blue-600', 'text-blue-600');
        document.getElementById('inputTab').classList.add('text-gray-600', 'border-transparent');
        
        // 記録データを読み込んでグラフ表示
        loadRecordsAndDisplayCharts();
    }
}

// 記録データ読み込みとグラフ表示
async function loadRecordsAndDisplayCharts() {
    try {
        const myRecords = await db.conditionRecords.getByPlayerId(playerId);
        
        if (myRecords.length === 0) {
            alert('まだ記録がありません。データを入力してください。');
            return;
        }

        // サマリー計算（過去7日間）
        const last7Days = myRecords.slice(-7);
        const latestRecord = myRecords[myRecords.length - 1];
        
        document.getElementById('latestWeight').textContent = latestRecord.weight.toFixed(1);
        
        const weightDiff = latestRecord.weight - (playerData.target_weight || 0);
        const diffElement = document.getElementById('weightDiff');
        diffElement.textContent = (weightDiff >= 0 ? '+' : '') + weightDiff.toFixed(1);
        diffElement.style.color = weightDiff > 0 ? '#ef4444' : weightDiff < 0 ? '#3b82f6' : '#6b7280';
        
        const avgSleep = (last7Days.reduce((sum, r) => sum + r.sleep_hours, 0) / last7Days.length).toFixed(1);
        document.getElementById('avgSleep').textContent = avgSleep + 'h';
        
        const avgRPE = (last7Days.reduce((sum, r) => sum + r.rpe, 0) / last7Days.length).toFixed(1);
        document.getElementById('avgRPE').textContent = avgRPE;

        // グラフ描画
        drawWeightChart(myRecords);
        drawConditionChart(myRecords);
        
    } catch (error) {
        console.error('記録データ読み込みエラー:', error);
        alert('記録データの読み込みに失敗しました。');
    }
}

// 体重グラフ描画
function drawWeightChart(records) {
    const ctx = document.getElementById('weightChart');
    
    if (weightChart) {
        weightChart.destroy();
    }
    
    const dates = records.map(r => formatDate(new Date(r.record_date)));
    const weights = records.map(r => r.weight);
    const targetWeights = records.map(() => playerData.target_weight);
    
    weightChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: '体重',
                    data: weights,
                    borderColor: 'rgb(59, 130, 246)',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.3,
                    fill: true
                },
                {
                    label: '目標体重',
                    data: targetWeights,
                    borderColor: 'rgb(239, 68, 68)',
                    borderDash: [5, 5],
                    pointRadius: 0,
                    tension: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    title: {
                        display: true,
                        text: '体重 (kg)'
                    }
                }
            }
        }
    });
}

// コンディショングラフ描画
function drawConditionChart(records) {
    const ctx = document.getElementById('conditionChart');
    
    if (conditionChart) {
        conditionChart.destroy();
    }
    
    const dates = records.map(r => formatDate(new Date(r.record_date)));
    const rpes = records.map(r => r.rpe);
    const sleeps = records.map(r => r.sleep_hours);
    const conditions = records.map(r => r.condition);
    
    conditionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'RPE',
                    data: rpes,
                    borderColor: 'rgb(249, 115, 22)',
                    backgroundColor: 'rgba(249, 115, 22, 0.1)',
                    yAxisID: 'y',
                    tension: 0.3
                },
                {
                    label: '睡眠時間',
                    data: sleeps,
                    borderColor: 'rgb(99, 102, 241)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    yAxisID: 'y1',
                    tension: 0.3
                },
                {
                    label: '体調',
                    data: conditions,
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    yAxisID: 'y2',
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'RPE'
                    },
                    min: 0,
                    max: 10
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: '睡眠時間 (h)'
                    },
                    grid: {
                        drawOnChartArea: false
                    }
                },
                y2: {
                    type: 'linear',
                    display: false,
                    min: 1,
                    max: 5
                }
            }
        }
    });
}

// RPE表示更新
function updateRPEDisplay() {
    const value = document.getElementById('rpe').value;
    document.getElementById('rpeValue').textContent = value;
}

// 体調選択
function setCondition(value) {
    document.getElementById('condition').value = value;
    
    // すべてのボタンのスタイルをリセット
    document.querySelectorAll('.condition-btn').forEach(btn => {
        btn.classList.remove('border-blue-500', 'bg-blue-50');
        btn.classList.add('border-gray-300');
    });
    
    // 選択されたボタンのスタイルを変更
    const selectedBtn = document.querySelector(`[data-condition="${value}"]`);
    selectedBtn.classList.add('border-blue-500', 'bg-blue-50');
    selectedBtn.classList.remove('border-gray-300');
}

// ログアウト
function logout() {
    localStorage.removeItem('userType');
    localStorage.removeItem('playerId');
    window.location.href = 'index.html';
}

// 日付フォーマット (表示用)
function formatDate(date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}/${day}`;
}

// 日付フォーマット (API用)
function formatDateForAPI(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
