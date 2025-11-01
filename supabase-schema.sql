-- ================================================================
-- コンディショニング管理アプリ - Supabaseデータベーススキーマ
-- ================================================================

-- 1. 選手テーブル
CREATE TABLE IF NOT EXISTS players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    number INTEGER NOT NULL,
    position TEXT NOT NULL,
    target_weight DECIMAL(5,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. コンディション記録テーブル
CREATE TABLE IF NOT EXISTS condition_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    record_date DATE NOT NULL,
    rpe INTEGER NOT NULL CHECK (rpe >= 0 AND rpe <= 10),
    weight DECIMAL(5,2) NOT NULL,
    sleep_hours DECIMAL(4,2) NOT NULL,
    condition INTEGER NOT NULL CHECK (condition >= 1 AND condition <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(player_id, record_date)
);

-- 3. チーム設定テーブル
CREATE TABLE IF NOT EXISTS team_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. インデックス作成（パフォーマンス向上）
CREATE INDEX IF NOT EXISTS idx_condition_records_player_id ON condition_records(player_id);
CREATE INDEX IF NOT EXISTS idx_condition_records_record_date ON condition_records(record_date);
CREATE INDEX IF NOT EXISTS idx_condition_records_player_date ON condition_records(player_id, record_date);
CREATE INDEX IF NOT EXISTS idx_players_is_active ON players(is_active);

-- 5. Row Level Security (RLS) を有効化
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_settings ENABLE ROW LEVEL SECURITY;

-- 6. RLSポリシー（全ユーザーが読み書き可能 - 本番環境では認証を追加推奨）
-- players テーブル
CREATE POLICY "Enable read access for all users" ON players FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON players FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON players FOR DELETE USING (true);

-- condition_records テーブル
CREATE POLICY "Enable read access for all users" ON condition_records FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON condition_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON condition_records FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON condition_records FOR DELETE USING (true);

-- team_settings テーブル
CREATE POLICY "Enable read access for all users" ON team_settings FOR SELECT USING (true);
CREATE POLICY "Enable insert access for all users" ON team_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update access for all users" ON team_settings FOR UPDATE USING (true);
CREATE POLICY "Enable delete access for all users" ON team_settings FOR DELETE USING (true);

-- 7. サンプルデータ挿入
INSERT INTO players (name, number, position, target_weight, is_active) VALUES
('山田太郎', 10, 'FW', 75.0, true),
('佐藤一郎', 7, 'MF', 72.0, true),
('田中二郎', 4, 'DF', 78.0, true),
('鈴木三郎', 1, 'GK', 82.0, true),
('伊藤四郎', 11, 'FW', 74.0, true);

INSERT INTO team_settings (setting_key, setting_value, description) VALUES
('team_target_weight', '76.0', 'チーム全体の目標平均体重');

-- 8. 更新日時自動更新のトリガー関数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 9. 各テーブルにトリガーを適用
CREATE TRIGGER update_players_updated_at BEFORE UPDATE ON players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_condition_records_updated_at BEFORE UPDATE ON condition_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_team_settings_updated_at BEFORE UPDATE ON team_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
