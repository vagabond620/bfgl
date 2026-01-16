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

  // 初始化加载学生列表
  useEffect(() => {
    fetchStudents();
  }, []);

  // 获取所有用户（含管理员）
  const fetchStudents = async () => {
    const { data } = await supabase
      .from('users')
      .select('id, username, name, role')
      .order('name');
    setStudents(data || []);
  };

  // 表单输入变更
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 提交添加/编辑学生
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        username: formData.username.trim(),
        name: formData.name.trim(),
        role: formData.role
      };

      // 添加时必须填密码，编辑时密码为空则不修改
      if (!editingId && !formData.password) throw new Error('添加学生时密码不能为空');
      if (formData.password) {
        submitData.password = await bcrypt.hash(formData.password, 10);
      }

      if (editingId) {
        // 编辑学生
        await supabase
          .from('users')
          .update(submitData)
          .eq('id', editingId);
        alert('学生信息更新成功！');
      } else {
        // 检查用户名是否重复
        const { count } = await supabase
          .from('users')
          .select('id', { count: 'exact' })
          .eq('username', submitData.username);
        
        if (count > 0) throw new Error('用户名已存在，请更换');
        
        // 添加新学生
        await supabase.from('users').insert(submitData);
        alert('学生添加成功！');
      }

      // 重置表单 + 刷新列表
      resetForm();
      fetchStudents();
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // 重置表单
  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'student'
    });
    setEditingId(null);
  };

  // 编辑学生
  const handleEdit = (student) => {
    setFormData({
      username: student.username,
      password: '', // 编辑时密码为空，避免展示加密密码
      name: student.name,
      role: student.role
    });
    setEditingId(student.id);
  };

  // 删除学生
  const handleDelete = async (id, username) => {
    if (!window.confirm(`确定删除学生「${username}」吗？删除后无法恢复！`)) return;
    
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
      {/* 表单区域 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">
          {editingId ? '编辑学生信息' : '添加新学生'}
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-2">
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
              disabled={editingId || loading} // 用户名不允许修改 + 加载时禁用
            />
          </div>
          <div className="space-y-2">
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
          <div className="space-y-2">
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
          <div className="space-y-2">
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
          <div className="md:col-span-2 pt-2 flex gap-3">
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

      {/* 列表区域 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">学生/管理员列表</h3>
        <div className="overflow-x-auto rounded-lg border border-neutral-200 card-shadow">
          <table className="min-w-full divide-y divide-neutral-200 bg-white">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">用户名</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">姓名</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">角色</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 sm:px-6 py-8 text-center text-neutral-500">
                    暂无用户信息，点击上方「添加新学生」创建第一条记录
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-800">
                      {student.username}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-800">
                      {student.name}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        student.role === 'admin' 
                          ? 'bg-primary-50 text-primary-500' 
                          : 'bg-success-50 text-success-500'
                      }`}>
                        {student.role === 'admin' ? '管理员' : '学生'}
                      </span>
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm">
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