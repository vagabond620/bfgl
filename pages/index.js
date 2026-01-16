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
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      return alert('请输入用户名和密码');
    }

    setLoading(true);
    try {
      // 查询用户
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('username', formData.username)
        .single();

      if (!data) throw new Error('用户名不存在');

      // 验证密码
      const isPasswordValid = await bcrypt.compare(formData.password, data.password);
      if (!isPasswordValid) throw new Error('密码错误');

      // 存储用户信息并跳转
      localStorage.setItem('user', JSON.stringify({
        id: data.id,
        username: data.username,
        name: data.name,
        role: data.role
      }));
      router.push('/dashboard');
    } catch (error) {
      alert('登录失败：' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-title">2025级人工智能班 · 班费管理系统</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-group">
            <label className="form-label" htmlFor="username">用户名</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="form-input"
              placeholder="请输入登录用户名"
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <label className="form-label" htmlFor="password">密码</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="form-input"
              placeholder="请输入登录密码"
              required
              disabled={loading}
            />
          </div>
          
          <button
            type="submit"
            className={`btn btn-primary w-full ${loading ? 'btn-disabled' : ''}`}
            disabled={loading}
          >
            {loading ? '登录中...' : '登录系统'}
          </button>
        </form>
        
        <p className="text-center text-xs text-neutral-600 mt-6">
          © 2026 2025级人工智能班 · 班费管理系统
        </p>
      </div>
    </div>
  );
}