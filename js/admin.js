// グローバル変数
let players = [];
let allRecords = [];
let teamSettings = {};
let modalWeightChart = null;
let modalConditionChart = null;

// ページ初期化
document.addEventListener('DOMContentLoaded', async () => {
    // 認証チェック
    if (localStorage.getItem('userType') !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    await loadAllData();
    displayDashboard();
});

// 全データ読み込み
async function loadAllData() {
    try {
        // 選手データ取得
        const allPlayers = await db.players.getAll();
        players = allPlayers.filter(p => p.is_active);

        // コンディション記録取得
        allRecords = await db.conditionRecords.getAll(1000);

        // チーム設定取得
        const settings = await db.teamSettings.getAll();
        settings.forEach(setting => {
            teamSettings[setting.setting_key] = setting;
        });
    } catch (error) {
        console.error('データ読み込みエラー:', error);
        alert('データの読み込みに失敗しました。Supabaseの設定を確認してください。');
    }
}

// ダッシュボード表示
function displayDashboard() {
    const today = formatDateForAPI(new Date());
    
    // 今日の記録
    const todayRecords = allRecords.filter(r => r.record_date === today);
    
    // 過去7日間の記録
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const last7DaysRecords = allRecords.filter(r => new Date(r.record_date) >= sevenDaysAgo);

    // チーム平均体重（今日の記録から）
    if (todayRecords.length > 0) {
        const avgWeight = todayRecords.reduce((sum, r) => sum + r.weight, 0) / todayRecords.length;
        document.getElementById('teamAvgWeight').textContent = avgWeight.toFixed(1);
    } else {
        document.getElementById('teamAvgWeight').textContent = '--';
    }

    // チーム目標体重
    const teamTarget = teamSettings.team_target_weight?.setting_value || '--';
    document.getElementById('teamTargetWeight').textContent = teamTarget;

    // 今日の記録数
    document.getElementById('todayRecordCount').textContent = todayRecords.length;
    document.getElementById('activePlayers').textContent = players.length;

    // 過去7日間の平均RPE
    if (last7DaysRecords.length > 0) {
        const avgRPE = last7DaysRecords.reduce((sum, r) => sum + r.rpe, 0) / last7DaysRecords.length;
        document.getElementById('teamAvgRPE').textContent = avgRPE.toFixed(1);

        const avgSleep = last7DaysRecords.reduce((sum, r) => sum + r.sleep_hours, 0) / last7DaysRecords.length;
        document.getElementById('teamAvgSleep').textContent = avgSleep.toFixed(1) + 'h';
    }

    // 要注意選手リスト
    displayAlertPlayers(todayRecords, last7DaysRecords);

    // 今日のチーム状況テーブル
    displayTodayTeamTable(todayRecords);
}

// 要注意選手表示
function displayAlertPlayers(todayRecords, last7DaysRecords) {
    const alertPlayersList = document.getElementById('alertPlayersList');
    const alerts = [];

    players.forEach(player => {
        const playerTodayRecord = todayRecords.find(r => r.player_id === player.id);
        const playerLast7Days = last7DaysRecords.filter(r => r.player_id === player.id);

        // 本日の記録がない
        if (!playerTodayRecord) {
            alerts.push({
                player: player,
                type: 'no_record',
                message: '本日の記録なし',
                severity: 'high'
            });
            return;
        }

        // 体重が目標から大きく離れている（±3kg以上）
        if (player.target_weight) {
            const weightDiff = Math.abs(playerTodayRecord.weight - player.target_weight);
            if (weightDiff >= 3) {
                alerts.push({
                    player: player,
                    type: 'weight',
                    message: `体重が目標から${weightDiff.toFixed(1)}kg離れています`,
                    severity: 'medium'
                });
            }
        }

        // RPEが高い（8以上）
        if (playerTodayRecord.rpe >= 8) {
            alerts.push({
                player: player,
                type: 'rpe',
                message: `RPEが高い（${playerTodayRecord.rpe}）`,
                severity: 'medium'
            });
        }

        // 睡眠時間が少ない（6時間未満）
        if (playerTodayRecord.sleep_hours < 6) {
            alerts.push({
                player: player,
                type: 'sleep',
                message: `睡眠時間が少ない（${playerTodayRecord.sleep_hours}h）`,
                severity: 'medium'
            });
        }

        // 体調が悪い（2以下）
        if (playerTodayRecord.condition <= 2) {
            alerts.push({
                player: player,
                type: 'condition',
                message: `体調が悪い（${playerTodayRecord.condition}/5）`,
                severity: 'high'
            });
        }
    });

    if (alerts.length === 0) {
        alertPlayersList.innerHTML = '<p class="text-gray-500 text-center py-4">要注意選手はいません</p>';
    } else {
        alertPlayersList.innerHTML = alerts.map(alert => {
            const bgColor = alert.severity === 'high' ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200';
            const iconColor = alert.severity === 'high' ? 'text-red-600' : 'text-yellow-600';
            
            return `
                <div class="${bgColor} border rounded-lg p-4 flex items-center justify-between">
                    <div class="flex items-center space-x-3">
                        <i class="fas fa-exclamation-circle ${iconColor} text-xl"></i>
                        <div>
                            <p class="font-semibold text-gray-800">${alert.player.number} - ${alert.player.name}</p>
                            <p class="text-sm text-gray-600">${alert.message}</p>
                        </div>
                    </div>
                    <button onclick="showPlayerDetail('${alert.player.id}')" 
                            class="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50">
                        詳細
                    </button>
                </div>
            `;
        }).join('');
    }
}

// 今日のチーム状況テーブル表示
function displayTodayTeamTable(todayRecords) {
    const tbody = document.getElementById('todayTeamTableBody');
    
    const rows = players.map(player => {
        const record = todayRecords.find(r => r.player_id === player.id);
        
        if (!record) {
            return `
                <tr class="bg-gray-50">
                    <td class="px-4 py-3">
                        <div class="font-semibold text-gray-800">${player.number} - ${player.name}</div>
                        <div class="text-xs text-gray-500">${player.position}</div>
                    </td>
                    <td colspan="5" class="px-4 py-3 text-center text-gray-500">
                        記録なし
                    </td>
                    <td class="px-4 py-3 text-center">
                        <button onclick="showPlayerDetail('${player.id}')" 
                                class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm">
                            詳細
                        </button>
                    </td>
                </tr>
            `;
        }

        const weightDiff = record.weight - (player.target_weight || 0);
        const diffColor = weightDiff > 0 ? 'text-red-600' : weightDiff < 0 ? 'text-blue-600' : 'text-gray-600';
        const conditionEmoji = ['', '😫', '😟', '😐', '🙂', '😄'][record.condition];

        return `
            <tr class="hover:bg-gray-50">
                <td class="px-4 py-3">
                    <div class="font-semibold text-gray-800">${player.number} - ${player.name}</div>
                    <div class="text-xs text-gray-500">${player.position}</div>
                </td>
                <td class="px-4 py-3 text-center font-semibold">${record.weight.toFixed(1)} kg</td>
                <td class="px-4 py-3 text-center">
                    <span class="font-semibold ${diffColor}">
                        ${weightDiff >= 0 ? '+' : ''}${weightDiff.toFixed(1)} kg
                    </span>
                </td>
                <td class="px-4 py-3 text-center">
                    <span class="px-2 py-1 rounded-full text-sm font-semibold ${record.rpe >= 8 ? 'bg-red-100 text-red-800' : record.rpe >= 5 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}">
                        ${record.rpe}
                    </span>
                </td>
                <td class="px-4 py-3 text-center">
                    <span class="${record.sleep_hours < 6 ? 'text-red-600 font-semibold' : ''}">${record.sleep_hours} h</span>
                </td>
                <td class="px-4 py-3 text-center text-2xl">${conditionEmoji}</td>
                <td class="px-4 py-3 text-center">
                    <button onclick="showPlayerDetail('${player.id}')" 
                            class="text-indigo-600 hover:text-indigo-800 font-semibold text-sm">
                        詳細
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rows;
}

// タブ切り替え
function switchTab(tab) {
    // コンテンツの切り替え
    document.getElementById('dashboardContent').style.display = tab === 'dashboard' ? 'block' : 'none';
    document.getElementById('playersContent').style.display = tab === 'players' ? 'block' : 'none';
    document.getElementById('settingsContent').style.display = tab === 'settings' ? 'block' : 'none';

    // タブスタイルの切り替え
    ['dashboardTab', 'playersTab', 'settingsTab'].forEach(tabId => {
        const element = document.getElementById(tabId);
        if (tabId === tab + 'Tab') {
            element.classList.add('border-indigo-600', 'text-indigo-600');
            element.classList.remove('text-gray-600', 'border-transparent');
        } else {
            element.classList.remove('border-indigo-600', 'text-indigo-600');
            element.classList.add('text-gray-600', 'border-transparent');
        }
    });

    // タブごとの処理
    if (tab === 'players') {
        displayPlayersList();
    } else if (tab === 'settings') {
        displaySettings();
    }
}

// 選手一覧表示
function displayPlayersList() {
    const container = document.getElementById('playerCardsList');
    
    const cards = players.map(player => {
        const playerRecords = allRecords.filter(r => r.player_id === player.id);
        const recordCount = playerRecords.length;
        const latestRecord = playerRecords.sort((a, b) => new Date(b.record_date) - new Date(a.record_date))[0];

        return `
            <div class="border rounded-lg p-5 hover:shadow-lg transition-shadow cursor-pointer" onclick="showPlayerDetail('${player.id}')">
                <div class="flex items-start justify-between mb-3">
                    <div>
                        <h4 class="text-lg font-bold text-gray-800">${player.name}</h4>
                        <p class="text-sm text-gray-500">No.${player.number} - ${player.position}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-2xl font-bold text-indigo-600">${player.number}</p>
                    </div>
                </div>
                <div class="space-y-2 text-sm">
                    <div class="flex justify-between">
                        <span class="text-gray-600">目標体重:</span>
                        <span class="font-semibold">${player.target_weight ? player.target_weight + ' kg' : '未設定'}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-600">記録数:</span>
                        <span class="font-semibold">${recordCount} 件</span>
                    </div>
                    ${latestRecord ? `
                        <div class="flex justify-between">
                            <span class="text-gray-600">最終記録:</span>
                            <span class="font-semibold">${formatDate(new Date(latestRecord.record_date))}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = cards;
}

// 目標設定表示
function displaySettings() {
    // チーム目標体重
    const teamTarget = teamSettings.team_target_weight?.setting_value || '';
    document.getElementById('teamTargetInput').value = teamTarget;

    // 個人目標体重
    const container = document.getElementById('playerTargetsList');
    
    const items = players.map(player => `
        <div class="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
            <div class="flex-1">
                <p class="font-semibold text-gray-800">${player.number} - ${player.name}</p>
                <p class="text-sm text-gray-500">${player.position}</p>
            </div>
            <div class="flex items-center space-x-2">
                <input type="number" step="0.1" value="${player.target_weight || ''}" 
                       id="target_${player.id}"
                       class="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                       placeholder="kg">
                <button onclick="savePlayerTarget('${player.id}')" 
                        class="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors">
                    保存
                </button>
            </div>
        </div>
    `).join('');

    container.innerHTML = items;
}

// チーム目標体重保存
async function saveTeamTarget() {
    const value = document.getElementById('teamTargetInput').value;
    
    if (!value) {
        alert('目標体重を入力してください。');
        return;
    }

    try {
        await db.teamSettings.upsert('team_target_weight', value, 'チーム全体の目標平均体重');
        
        alert('チーム目標体重を保存しました！');
        await loadAllData();
        displayDashboard();
        
    } catch (error) {
        console.error('保存エラー:', error);
        alert('保存に失敗しました。');
    }
}

// 個人目標体重保存
async function savePlayerTarget(playerId) {
    const value = document.getElementById(`target_${playerId}`).value;
    
    if (!value) {
        alert('目標体重を入力してください。');
        return;
    }

    try {
        const player = players.find(p => p.id === playerId);
        
        await db.players.update(playerId, {
            target_weight: parseFloat(value)
        });
        
        alert(`${player.name} の目標体重を保存しました！`);
        await loadAllData();
        
    } catch (error) {
        console.error('保存エラー:', error);
        alert('保存に失敗しました。');
    }
}

// 選手詳細表示
async function showPlayerDetail(playerId) {
    const player = players.find(p => p.id === playerId);
    const playerRecords = allRecords
        .filter(r => r.player_id === playerId)
        .sort((a, b) => new Date(a.record_date) - new Date(b.record_date));

    // モーダルに情報を表示
    document.getElementById('modalPlayerName').textContent = player.name;
    document.getElementById('modalPlayerNumber').textContent = player.number;
    document.getElementById('modalPlayerPosition').textContent = player.position;
    document.getElementById('modalPlayerTarget').textContent = player.target_weight ? player.target_weight + ' kg' : '未設定';

    // グラフ描画
    drawModalWeightChart(playerRecords, player.target_weight);
    drawModalConditionChart(playerRecords);

    // モーダル表示
    document.getElementById('playerDetailModal').style.display = 'flex';
}

// モーダル閉じる
function closePlayerDetail() {
    document.getElementById('playerDetailModal').style.display = 'none';
}

// モーダル体重グラフ
function drawModalWeightChart(records, targetWeight) {
    const ctx = document.getElementById('modalWeightChart');
    
    if (modalWeightChart) {
        modalWeightChart.destroy();
    }
    
    const dates = records.map(r => formatDate(new Date(r.record_date)));
    const weights = records.map(r => r.weight);
    const targets = records.map(() => targetWeight);
    
    modalWeightChart = new Chart(ctx, {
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
                    data: targets,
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

// モーダルコンディショングラフ
function drawModalConditionChart(records) {
    const ctx = document.getElementById('modalConditionChart');
    
    if (modalConditionChart) {
        modalConditionChart.destroy();
    }
    
    const dates = records.map(r => formatDate(new Date(r.record_date)));
    const rpes = records.map(r => r.rpe);
    const sleeps = records.map(r => r.sleep_hours);
    const conditions = records.map(r => r.condition);
    
    modalConditionChart = new Chart(ctx, {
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
