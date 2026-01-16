import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import bcrypt from 'bcryptjs';

export default function Login() {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(''); // 输入时清空错误提示
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      setError('请填写用户名和密码');
      return;
    }

    setLoading(true);
    try {
      // 查询用户
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('username', formData.username)
        .single();

      if (!data) {
        throw new Error('用户名不存在');
      }

      // 验证密码
      const isPasswordValid = await bcrypt.compare(formData.password, data.password);
      if (!isPasswordValid) {
        throw new Error('密码错误');
      }

      // 登录成功，存储用户信息
      localStorage.setItem('user', JSON.stringify(data));
      router.push('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // 外层容器：全屏适配，小屏增加顶部内边距
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4 sm:pt-10 md:pt-0">
      {/* 登录卡片：响应式宽度+间距 */}
      <div className="w-full sm:max-w-sm md:max-w-md card 
                    p-5 sm:p-6 md:p-8 
                    shadow-md 
                    sm:rounded-xl">
        {/* 标题区域：响应式字体 */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-800">班费管理系统</h1>
          <p className="text-xs sm:text-sm text-neutral-600 mt-2">专业版 · 安全登录</p>
        </div>

        {/* 错误提示：响应式内边距 */}
        {error && (
          <div className="bg-danger-500/10 text-danger-500 text-sm p-2 sm:p-3 rounded-md mb-4 text-center">
            {error}
          </div>
        )}

        {/* 登录表单：响应式间距+输入框尺寸 */}
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div>
            <label className="form-label" htmlFor="username">用户名</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="form-input py-2 sm:py-3" // 小屏输入框更高，适配触摸
              placeholder="请输入用户名"
              disabled={loading}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="password">密码</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="form-input py-2 sm:py-3"
              placeholder="请输入密码"
              disabled={loading}
            />
          </div>
          <div>
            <button
              type="submit"
              className={`btn btn-primary w-full py-2 sm:py-3 text-sm sm:text-base ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '登录中...' : '立即登录'}
            </button>
          </div>
        </form>

        {/* 底部提示：响应式字体+间距 */}
        <div className="mt-5 sm:mt-6 text-center text-xs sm:text-sm text-neutral-600">
          <p>管理员账号：admin / 密码：123456</p>
          <p className="mt-1 sm:mt-2">学生账号：请联系管理员创建</p>
        </div>
      </div>
    </div>
  );
}