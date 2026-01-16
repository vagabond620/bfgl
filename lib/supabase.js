import { createClient } from '@supabase/supabase-js';

// 替换成你的 Supabase URL 和 anon key（从 Supabase 项目设置中复制）
const supabaseUrl = 'https://dcsqrhesgocaemsgizby.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjc3FyaGVzZ29jYWVtc2dpemJ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjgzOTMyMjcsImV4cCI6MjA4Mzk2OTIyN30.iPxWUiskpff9ymgC6iSjQAbxgm5HYD5sAs7nf2CaF-M';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);