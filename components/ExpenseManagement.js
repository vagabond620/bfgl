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

  // 初始化加载数据
  useEffect(() => {
    setUser(JSON.parse(localStorage.getItem('user')));
    fetchExpenses();
  }, []);

  // 获取消费记录
  const fetchExpenses = async () => {
    const { data } = await supabase
      .from('expense_records')
      .select('*')
      .order('expense_date', { ascending: false });
    setExpenses(data || []);
  };

  // 表单输入变更
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 提交消费记录
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount || !formData.category) return alert('请填写必填项');
    
    setLoading(true);
    try {
      // 1. 添加消费记录
      await supabase.from('expense_records').insert({
        amount: parseFloat(formData.amount),
        category: formData.category,
        expense_date: formData.expense_date,
        note: formData.note || '-',
        created_by: user?.id
      });

      // 2. 更新班费剩余金额
      const { data: feeData } = await supabase.from('fee_info').select('*').single();
      const newRemaining = (feeData?.remaining_amount || 0) - parseFloat(formData.amount);
      if (newRemaining < 0) throw new Error('剩余班费不足，无法添加该消费记录');
      
      await supabase
        .from('fee_info')
        .update({ remaining_amount: newRemaining })
        .eq('id', feeData?.id || 1);

      // 3. 重置表单 + 刷新数据
      setFormData({
        amount: '',
        category: '',
        expense_date: new Date().toISOString().split('T')[0],
        note: ''
      });
      fetchExpenses();
      refresh && refresh(); // 刷新仪表盘数据
      alert('消费记录添加成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 表单区域 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">添加消费记录</h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-2">
            <label className="form-label" htmlFor="amount">消费金额（元）</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              className="form-input"
              placeholder="请输入消费金额"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="category">消费分类</label>
            <input
              type="text"
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="form-input"
              placeholder="例：文具、活动、聚餐、奖品、打印费等"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="expense_date">消费日期</label>
            <input
              type="date"
              id="expense_date"
              name="expense_date"
              value={formData.expense_date}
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
              placeholder="例：中秋活动采购、班会文具、打印复习资料等"
            />
          </div>
          <div className="md:col-span-2 pt-2">
            <button
              type="submit"
              className={`btn btn-primary ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '提交中...' : '添加消费记录'}
            </button>
            <p className="text-xs text-neutral-600 mt-2">
              提示：添加后会自动扣减班费剩余金额，剩余金额不可为负数
            </p>
          </div>
        </form>
      </div>

      {/* 列表区域 */}
      <div>
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">消费记录列表</h3>
        <div className="overflow-x-auto rounded-lg border border-neutral-200 card-shadow">
          <table className="min-w-full divide-y divide-neutral-200 bg-white">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">消费金额（元）</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">消费分类</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">消费日期</th>
                <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-neutral-600 uppercase tracking-wider">备注</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 sm:px-6 py-8 text-center text-neutral-500">
                    暂无消费记录，点击上方「添加消费记录」创建第一条记录
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm font-medium text-danger-500">
                      ¥{expense.amount.toFixed(2)}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-800">
                      {expense.category}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-700">
                      {expense.expense_date}
                    </td>
                    <td className="px-4 sm:px-6 py-3 whitespace-nowrap text-sm text-neutral-600">
                      {expense.note}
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