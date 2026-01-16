import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function PaymentManagement() {
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [formData, setFormData] = useState({
    user_id: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    note: ''
  });
  const [loading, setLoading] = useState(false);

  // 初始化加载数据
  useEffect(() => {
    fetchPayments();
    fetchStudents();
  }, []);

  // 获取缴费记录（关联学生姓名）
  const fetchPayments = async () => {
    const { data } = await supabase
      .from('payment_records')
      .select(`
        *,
        users:user_id (id, name, username)
      `)
      .order('payment_date', { ascending: false });
    setPayments(data || []);
  };

  // 获取学生列表
  const fetchStudents = async () => {
    const { data } = await supabase
      .from('users')
      .select('id, name, username')
      .eq('role', 'student')
      .order('name');
    setStudents(data || []);
  };

  // 表单输入变更
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 提交缴费记录
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.user_id || !formData.amount) return alert('请填写必填项');
    
    setLoading(true);
    try {
      // 1. 添加缴费记录
      await supabase.from('payment_records').insert({
        user_id: formData.user_id,
        amount: parseFloat(formData.amount),
        payment_date: formData.payment_date,
        note: formData.note || '-'
      });

      // 2. 更新班费总额
      const { data: feeData } = await supabase.from('fee_info').select('*').single();
      await supabase
        .from('fee_info')
        .update({
          total_amount: (feeData?.total_amount || 0) + parseFloat(formData.amount),
          remaining_amount: (feeData?.remaining_amount || 0) + parseFloat(formData.amount)
        })
        .eq('id', feeData?.id || 1);

      // 3. 重置表单 + 刷新数据
      setFormData({
        user_id: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        note: ''
      });
      fetchPayments();
      alert('缴费记录添加成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 表单区域：统一标题+间距 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">添加缴费记录</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
          <div className="space-y-2">
            <label className="form-label" htmlFor="user_id">学生姓名</label>
            <select
              id="user_id"
              name="user_id"
              value={formData.user_id}
              onChange={handleChange}
              className="form-input"
              required
            >
              <option value="">请选择学生</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}（{student.username}）
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="amount">缴费金额（元）</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              className="form-input"
              placeholder="请输入缴费金额"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="payment_date">缴费日期</label>
            <input
              type="date"
              id="payment_date"
              name="payment_date"
              value={formData.payment_date}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="note">备注（选填）</label>
            <input
              type="text"
              id="note"
              name="note"
              value={formData.note}
              onChange={handleChange}
              className="form-input"
              placeholder="例：9月班费、活动缴费、补交费用等"
            />
          </div>
          <div className="md:col-span-2 pt-2">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '提交中...' : '添加缴费记录'}
            </button>
            <p className="text-xs text-neutral-600 mt-2">
              提示：添加后会自动更新班费总收入和剩余金额
            </p>
          </div>
        </form>
      </div>

      {/* 列表区域：统一标题+表格排版 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">缴费记录列表</h3>
        <div className="overflow-x-auto rounded-lg border border-neutral-200 card-shadow">
          <table className="min-w-full divide-y divide-neutral-200 bg-white">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">学生姓名</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">缴费金额（元）</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">缴费日期</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">备注</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 sm:px-6 py-8 text-center text-neutral-500">
                    暂无缴费记录，点击上方「添加缴费记录」创建第一条记录
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-800">
                      {payment.users?.name || '未知学生'}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm font-medium text-success-500">
                      ¥{payment.amount.toFixed(2)}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-700">
                      {payment.payment_date}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-600">
                      {payment.note}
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