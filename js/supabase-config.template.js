// ================================================================
// Supabase接続設定 - テンプレートファイル
// ================================================================
// このファイルをコピーして supabase-config.js として保存してください

// ⚠️ 重要: 以下の値をあなたのSupabaseプロジェクトの値に置き換えてください
// 
// 1. Supabaseダッシュボードにログイン: https://supabase.com/dashboard
// 2. プロジェクトを選択
// 3. 左サイドバーから Settings > API をクリック
// 4. 以下の情報をコピーして貼り付け:
//    - Project URL (例: https://xxxxxxxxxxxxx.supabase.co)
//    - anon public key (例: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)

const SUPABASE_URL = 'YOUR_SUPABASE_URL_HERE';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY_HERE';

// ================================================================
// ⚠️ 以下のコードは変更しないでください
// ================================================================

// Supabaseクライアントの初期化
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// データベースヘルパー関数
const db = {
    // 選手関連
    players: {
        async getAll() {
            const { data, error } = await supabase
                .from('players')
                .select('*')
                .order('number', { ascending: true });
            
            if (error) throw error;
            return data;
        },

        async getById(id) {
            const { data, error } = await supabase
                .from('players')
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) throw error;
            return data;
        },

        async update(id, updates) {
            const { data, error } = await supabase
                .from('players')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw error;
            return data;
        }
    },

    // コンディション記録関連
    conditionRecords: {
        async getAll(limit = 1000) {
            const { data, error } = await supabase
                .from('condition_records')
                .select('*')
                .order('record_date', { ascending: false })
                .limit(limit);
            
            if (error) throw error;
            return data;
        },

        async getByPlayerId(playerId) {
            const { data, error } = await supabase
                .from('condition_records')
                .select('*')
                .eq('player_id', playerId)
                .order('record_date', { ascending: true });
            
            if (error) throw error;
            return data;
        },

        async getByPlayerIdAndDate(playerId, date) {
            const { data, error } = await supabase
                .from('condition_records')
                .select('*')
                .eq('player_id', playerId)
                .eq('record_date', date)
                .maybeSingle();
            
            if (error) throw error;
            return data;
        },

        async create(record) {
            const { data, error } = await supabase
                .from('condition_records')
                .insert([record])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        async update(id, updates) {
            const { data, error } = await supabase
                .from('condition_records')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        async delete(id) {
            const { error } = await supabase
                .from('condition_records')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
        }
    },

    // チーム設定関連
    teamSettings: {
        async getAll() {
            const { data, error } = await supabase
                .from('team_settings')
                .select('*');
            
            if (error) throw error;
            return data;
        },

        async getByKey(key) {
            const { data, error } = await supabase
                .from('team_settings')
                .select('*')
                .eq('setting_key', key)
                .maybeSingle();
            
            if (error) throw error;
            return data;
        },

        async create(setting) {
            const { data, error } = await supabase
                .from('team_settings')
                .insert([setting])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        async update(id, updates) {
            const { data, error } = await supabase
                .from('team_settings')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        async upsert(key, value, description = '') {
            const { data, error } = await supabase
                .from('team_settings')
                .upsert([{
                    setting_key: key,
                    setting_value: value,
                    description: description
                }], {
                    onConflict: 'setting_key'
                })
                .select()
                .single();
            
            if (error) throw error;
            return data;
        }
    }
};
