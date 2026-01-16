import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import bcrypt from 'bcryptjs';

export default function Login() {
  // 声明所有需要的变量（关键：补全 error 变量）
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(''); // 关键：声明 error 变量并初始化为空字符串
  const router = useRouter();

  // 表单输入变更
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(''); // 输入时清空错误提示
  };

  // 提交登录
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(''); // 提交前清空错误提示

    try {
      // 1. 查询用户
      const { data: user } = await supabase
        .from('users')
        .select('*')
        .eq('username', formData.username.trim())
        .single();

      // 2. 检查用户是否存在
      if (!user) throw new Error('用户名不存在，请检查');

      // 3. 验证密码（bcrypt 解密）
      const isPasswordValid = await bcrypt.compare(formData.password, user.password);
      if (!isPasswordValid) throw new Error('密码错误，请重新输入');

      // 4. 登录成功，存储用户信息并跳转
      localStorage.setItem('user', JSON.stringify(user));
      router.push('/dashboard');
    } catch (err) {
      // 捕获错误并设置到 error 变量中
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-green-50 p-4">
      {/* 登录卡片 */}
      <div className="w-full max-w-md card p-6 md:p-8 shadow-md animate-slide-up">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gradient">班费管理系统</h1>
          <p className="text-sm text-neutral-600 mt-2">专业版 · 安全登录</p>
        </div>

        {/* 错误提示（现在 error 变量已定义，可正常使用） */}
        {error && (
          <div className="bg-danger-500/10 text-danger-500 text-sm p-3 rounded-md mb-4 text-center animate-fade-in">
            {error}
          </div>
        )}

        {/* 登录表单 */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="form-label" htmlFor="username">用户名</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="form-input"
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
              className="form-input"
              placeholder="请输入密码"
              disabled={loading}
            />
          </div>
          <div>
            <button
              type="submit"
              className={`btn btn-primary w-full ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '登录中...' : '立即登录'}
            </button>
          </div>
        </form>

        {/* 底部提示 */}
        <div className="mt-6 text-center text-sm text-neutral-600">
          <p>管理员账号：admin / 密码：123456</p>
          <p className="mt-2">学生账号：请联系管理员创建</p>
        </div>
      </div>
    </div>
  );
}
<div className="text-center mb-8">
  {/* 主标题：班级+系统名称 */}
  <h1 className="text-2xl md:text-3xl font-bold text-gradient mb-2">
    2025级人工智能班费管理系统
  </h1>
  {/* 副标题：增强专业感 */}
  <p className="text-sm text-neutral-600 mt-2 flex items-center justify-center gap-2">
    <span>🎓</span> 专业版 · 安全管理 · 透明公开
  </p>
// 替换最外层 div
<div className="min-h-screen flex items-center justify-center login-bg p-4">
  {/* 登录卡片内新增班级徽章 */}
  <div className="w-full max-w-md card p-6 md:p-8 shadow-md animate-slide-up">
    <div className="text-center mb-8">
      <h1 className="text-2xl md:text-3xl font-bold text-gradient mb-2">
        2025级人工智能班费管理系统
      </h1>
      <div className="header-badge">
        <span>AI CLASS 2025</span>
      </div>
      <p className="text-sm text-neutral-600 mt-2 flex items-center justify-center gap-2">
        <span>🎓</span> 专业版 · 安全管理 · 透明公开
      </p>
    </div>
    {/* 其余内容不变 */}
  </div>
</div>
</div>
