import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function PaymentManagement({ refresh }) {
  const [payments, setPayments] = useState([]);
  const [formData, setFormData] = useState({
    studentName: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    note: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      const { data } = await supabase
        .from('payments')
        .select('*')
        .order('date', { ascending: false });
      setPayments(data || []);
    } catch (error) {
      console.error('获取缴费记录失败:', error);
      alert('获取缴费记录失败，请重试');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.studentName || !formData.amount) {
      return alert('请填写学生姓名和缴费金额');
    }
    
    setLoading(true);
    try {
      // 添加缴费记录
      await supabase.from('payments').insert([{
        student_name: formData.studentName,
        amount: parseFloat(formData.amount),
        date: formData.date,
        note: formData.note || '无'
      }]);

      // 更新总收入
      const { data: feeData } = await supabase.from('fee_info').select('*').single();
      const newTotal = (feeData?.total_amount || 0) + parseFloat(formData.amount);
      await supabase
        .from('fee_info')
        .update({ total_amount: newTotal })
        .eq('id', 1);

      // 重置表单+刷新数据
      setFormData({
        studentName: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        note: ''
      });
      fetchPayments();
      refresh();
      alert('2025级人工智能班缴费记录添加成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 添加缴费记录表单 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>💰</span> 2025级人工智能班 · 添加缴费记录
        </h3>
        <form onSubmit={handleSubmit} className="space-y-0">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="studentName">学生姓名</label>
              <input
                type="text"
                id="studentName"
                name="studentName"
                value={formData.studentName}
                onChange={handleChange}
                className="form-input"
                placeholder="请输入学生姓名"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="amount">缴费金额（元）</label>
              <input
                type="number"
                step="0.01"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="form-input"
                placeholder="请输入缴费金额"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="date">缴费日期</label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="form-input"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="note">备注（选填）</label>
              <input
                type="text"
                id="note"
                name="note"
                value={formData.note}
                onChange={handleChange}
                className="form-input"
                placeholder="如：班费、活动费等"
                disabled={loading}
              />
            </div>
          </div>
          <div className="form-actions">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '提交中...' : '添加缴费记录'}
            </button>
          </div>
        </form>
      </div>

      {/* 缴费记录列表 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>📜</span> 2025级人工智能班 · 缴费记录列表
        </h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>学生姓名</th>
                <th>缴费金额（元）</th>
                <th>缴费日期</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="data-table-empty">
                    2025级人工智能班暂无缴费记录，点击上方「添加缴费记录」创建第一条记录
                  </td>
                </tr>
              ) : (
                payments.map((payment, index) => (
                  <tr key={index}>
                    <td>{payment.student_name}</td>
                    <td className="text-success-500 font-medium">{payment.amount}</td>
                    <td>{payment.date}</td>
                    <td>{payment.note}</td>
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