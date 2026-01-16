import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function ExpenseManagement({ refresh }) {
  const [expenses, setExpenses] = useState([]);
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    amount: '',
    category: '',
    expense_date: new Date().toISOString().split('T')[0],
    note: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 仅读取当前登录用户，不处理标签切换
    setUser(JSON.parse(localStorage.getItem('user')));
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const { data } = await supabase
        .from('expenses')
        .select('*')
        .order('expense_date', { ascending: false });
      setExpenses(data || []);
    } catch (error) {
      console.error('获取消费记录失败:', error);
      alert('获取消费记录失败，请重试');
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.category) {
      return alert('请填写消费金额和分类');
    }
    
    setLoading(true);
    try {
      // 添加消费记录
      await supabase.from('expenses').insert([{
        amount: parseFloat(formData.amount),
        category: formData.category,
        expense_date: formData.expense_date,
        note: formData.note || '无',
        created_by: user?.id
      }]);

      // 更新剩余金额
      const { data: feeData } = await supabase.from('fee_info').select('*').single();
      const newRemaining = (feeData?.remaining_amount || 0) - parseFloat(formData.amount);
      if (newRemaining < 0) throw new Error('剩余班费不足，无法添加该消费记录');
      
      await supabase
        .from('fee_info')
        .update({ remaining_amount: newRemaining })
        .eq('id', 1);

      // 重置表单+刷新数据
      setFormData({
        amount: '',
        category: '',
        expense_date: new Date().toISOString().split('T')[0],
        note: ''
      });
      fetchExpenses();
      refresh();
      alert('2025级人工智能班消费记录添加成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 添加消费记录表单 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>📝</span> 2025级人工智能班 · 添加消费记录
        </h3>
        <form onSubmit={handleSubmit} className="space-y-0">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="amount">消费金额（元）</label>
              <input
                type="number"
                step="0.01"
                id="amount"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="form-input"
                placeholder="请输入消费金额"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="category">消费分类</label>
              <input
                type="text"
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="form-input"
                placeholder="例：文具、活动、聚餐、奖品等"
                required
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="expense_date">消费日期</label>
              <input
                type="date"
                id="expense_date"
                name="expense_date"
                value={formData.expense_date}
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
                placeholder="例：中秋活动采购、班会文具等"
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
              {loading ? '提交中...' : '添加消费记录'}
            </button>
            <p className="text-xs text-neutral-600 mt-2 ml-2">
              提示：添加后会自动扣减班费剩余金额，剩余金额不可为负数
            </p>
          </div>
        </form>
      </div>

      {/* 消费记录列表 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
          <span>📜</span> 2025级人工智能班 · 消费记录列表
        </h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>消费金额（元）</th>
                <th>消费分类</th>
                <th>消费日期</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="data-table-empty">
                    2025级人工智能班暂无消费记录，点击上方「添加消费记录」创建第一条记录
                  </td>
                </tr>
              ) : (
                expenses.map((expense, index) => (
                  <tr key={index}>
                    <td className="text-danger-500 font-medium">{expense.amount}</td>
                    <td>{expense.category}</td>
                    <td>{expense.expense_date}</td>
                    <td>{expense.note}</td>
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