import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import bcrypt from 'bcryptjs';

export default function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'student'
  });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const { data } = await supabase
        .from('users')
        .select('id, username, name, role')
        .order('name');
      setStudents(data || []);
    } catch (error) {
      console.error('获取学生列表失败:', error);
      alert('获取学生列表失败，请重试');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.name) {
      return alert('请填写用户名和学生姓名');
    }
    if (!editingId && !formData.password) {
      return alert('添加新学生时密码不能为空');
    }
    
    setLoading(true);

    try {
      const submitData = {
        username: formData.username.trim(),
        name: formData.name.trim(),
        role: formData.role
      };

      // 只有添加或修改密码时才处理密码
      if (formData.password) {
        submitData.password = await bcrypt.hash(formData.password, 10);
      }

      if (editingId) {
        // 更新学生信息
        await supabase
          .from('users')
          .update(submitData)
          .eq('id', editingId);
        alert('2025级人工智能班学生信息更新成功！');
      } else {
        // 检查用户名是否重复
        const { count } = await supabase
          .from('users')
          .select('id', { count: 'exact' })
          .eq('username', submitData.username);
        
        if (count > 0) throw new Error('用户名已存在，请更换');
        
        // 添加新学生
        await supabase.from('users').insert([submitData]);
        alert('2025级人工智能班学生添加成功！');
      }

      // 重置表单+刷新列表
      resetForm();
      fetchStudents();
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'student'
    });
    setEditingId(null);
  };

  const handleEdit = (student) => {
    setFormData({
      username: student.username,
      password: '',
      name: student.name,
      role: student.role
    });
    setEditingId(student.id);
  };

  const handleDelete = async (id, username) => {
    if (!window.confirm(`确定删除2025级人工智能班学生「${username}」吗？删除后无法恢复！`)) return;
    
    try {
      await supabase.from('users').delete().eq('id', id);
      fetchStudents();
      alert('学生删除成功！');
    } catch (err) {
      alert('删除失败：' + err.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* 添加/编辑学生表单 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>👥</span> {editingId ? '编辑学生信息' : '添加2025级人工智能班新学生'}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-0">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="username">用户名（登录账号）</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="form-input"
                placeholder="请输入登录用户名（字母/数字）"
                required
                disabled={editingId || loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password">
                {editingId ? '新密码（为空则不修改）' : '登录密码'}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="form-input"
                placeholder={editingId ? '留空则保持原密码' : '请设置登录密码'}
                required={!editingId}
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="name">学生姓名</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="form-input"
                placeholder="请输入学生真实姓名"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="role">用户角色</label>
              <select
                id="role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="form-select"
                disabled={loading}
              >
                <option value="student">学生</option>
                <option value="admin">管理员</option>
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '处理中...' : (editingId ? '更新学生' : '添加学生')}
            </button>
            {editingId && !loading && (
              <button
                type="button"
                onClick={resetForm}
                className="btn btn-default"
              >
                取消编辑
              </button>
            )}
          </div>
        </form>
      </div>

      {/* 学生列表 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>📋</span> 2025级人工智能班 · 学生/管理员列表
        </h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>用户名</th>
                <th>姓名</th>
                <th>角色</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="data-table-empty">
                    2025级人工智能班暂无用户信息，点击上方「添加新学生」创建第一条记录
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.username}</td>
                    <td>{student.name}</td>
                    <td>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        student.role === 'admin' 
                          ? 'bg-primary-500/10 text-primary-500' 
                          : 'bg-success-500/10 text-success-500'
                      }`}>
                        {student.role === 'admin' ? '管理员' : '学生'}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => handleEdit(student)}
                        className="text-primary-500 hover:text-primary-600 mr-4 transition-colors"
                        disabled={loading}
                      >
                        编辑
                      </button>
                      <button
                        onClick={() => handleDelete(student.id, student.username)}
                        className="text-danger-500 hover:text-danger-600 transition-colors"
                        disabled={loading}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}