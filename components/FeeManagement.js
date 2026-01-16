import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function FeeManagement({ refresh }) {
  const [totalAmount, setTotalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // 初始化加载当前班费数据
    const fetchFeeData = async () => {
      const { data } = await supabase.from('fee_info').select('*').single();
      setTotalAmount(data?.total_amount || '');
      setRemainingAmount(data?.remaining_amount || '');
    };
    fetchFeeData();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await supabase
        .from('fee_info')
        .update({ 
          total_amount: parseFloat(totalAmount), 
          remaining_amount: parseFloat(remainingAmount) 
        })
        .eq('id', 1);
      refresh();
      alert('班费信息更新成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-6">班费信息管理</h3>
      <form onSubmit={handleUpdate} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <div className="space-y-2">
            <label className="form-label" htmlFor="totalAmount">总收入（元）</label>
            <input
              type="number"
              step="0.01"
              id="totalAmount"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="form-input"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="form-label" htmlFor="remainingAmount">剩余金额（元）</label>
            <input
              type="number"
              step="0.01"
              id="remainingAmount"
              value={remainingAmount}
              onChange={(e) => setRemainingAmount(e.target.value)}
              className="form-input"
              required
            />
          </div>
        </div>
        <div className="pt-2">
          <button
            type="submit"
            className={`btn btn-success ${loading ? 'btn-disabled' : ''}`}
            disabled={loading}
          >
            {loading ? '更新中...' : '更新班费信息'}
          </button>
          <p className="text-xs text-neutral-600 mt-2">
            提示：剩余金额会自动根据缴费/消费记录更新，手动修改仅用于特殊情况。
          </p>
        </div>
      </form>
    </div>
  );
}