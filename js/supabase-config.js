// ================================================================
// Supabase接続設定
// ================================================================

// ⚠️ 重要: 以下の値をあなたのSupabaseプロジェクトの値に置き換えてください
// Supabaseダッシュボード > Settings > API から取得できます

const SUPABASE_URL = 'https://nucqcbdkuejoinfnwdjz.supabase.co'; // 例: https://xxxxxxxxxxxxx.supabase.co
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51Y3FjYmRrdWVqb2luZm53ZGp6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5ODQ3MzgsImV4cCI6MjA3NzU2MDczOH0.iiBkrwPk_AlsKPFtZNtVlLSp2h8yYduJaTh3fbWDeC0'; // 例: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

// Supabaseクライアントの初期化
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ================================================================
// データベースヘルパー関数
// ================================================================

const db = {
    // 選手関連
    players: {
        // 全選手取得
        async getAll() {
            const { data, error } = await supabaseClient
                .from('players')
                .select('*')
                .order('number', { ascending: true });
            
            if (error) throw error;
            return data;
        },

        // 選手詳細取得
        async getById(id) {
            const { data, error } = await supabaseClient
                .from('players')
                .select('*')
                .eq('id', id)
                .single();
            
            if (error) throw error;
            return data;
        },

        // 選手情報更新
        async update(id, updates) {
            const { data, error } = await supabaseClient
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
        // 全記録取得
        async getAll(limit = 1000) {
            const { data, error } = await supabaseClient
                .from('condition_records')
                .select('*')
                .order('record_date', { ascending: false })
                .limit(limit);
            
            if (error) throw error;
            return data;
        },

        // 選手別記録取得
        async getByPlayerId(playerId) {
            const { data, error } = await supabaseClient
                .from('condition_records')
                .select('*')
                .eq('player_id', playerId)
                .order('record_date', { ascending: true });
            
            if (error) throw error;
            return data;
        },

        // 日付・選手で記録取得
        async getByPlayerIdAndDate(playerId, date) {
            const { data, error } = await supabaseClient
                .from('condition_records')
                .select('*')
                .eq('player_id', playerId)
                .eq('record_date', date)
                .maybeSingle();
            
            if (error) throw error;
            return data;
        },

        // 記録作成
        async create(record) {
            const { data, error } = await supabaseClient
                .from('condition_records')
                .insert([record])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        // 記録更新
        async update(id, updates) {
            const { data, error } = await supabaseClient
                .from('condition_records')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        // 記録削除
        async delete(id) {
            const { error } = await supabaseClient
                .from('condition_records')
                .delete()
                .eq('id', id);
            
            if (error) throw error;
        }
    },

    // チーム設定関連
    teamSettings: {
        // 全設定取得
        async getAll() {
            const { data, error } = await supabaseClient
                .from('team_settings')
                .select('*');
            
            if (error) throw error;
            return data;
        },

        // キーで設定取得
        async getByKey(key) {
            const { data, error } = await supabaseClient
                .from('team_settings')
                .select('*')
                .eq('setting_key', key)
                .maybeSingle();
            
            if (error) throw error;
            return data;
        },

        // 設定作成
        async create(setting) {
            const { data, error } = await supabaseClient
                .from('team_settings')
                .insert([setting])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        // 設定更新
        async update(id, updates) {
            const { data, error } = await supabaseClient
                .from('team_settings')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },

        // キーで設定更新または作成
        async upsert(key, value, description = '') {
            const { data, error } = await supabaseClient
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
