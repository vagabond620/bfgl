import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function FeeManagement({ refresh }) {
  const [totalAmount, setTotalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [loading, setLoading] = useState(false);

  // 仅首次加载获取班费数据
  useEffect(() => {
    const fetchFeeData = async () => {
      try {
        const { data } = await supabase.from('fee_info').select('*').single();
        setTotalAmount(data?.total_amount || '');
        setRemainingAmount(data?.remaining_amount || '');
      } catch (error) {
        console.error('获取班费数据失败:', error);
        alert('获取班费信息失败，请重试');
      }
    };
    fetchFeeData();
  }, []);

  // 更新班费信息的提交逻辑
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!totalAmount || !remainingAmount) {
      return alert('请填写完整的金额信息');
    }

    setLoading(true);
    try {
      await supabase
        .from('fee_info')
        .update({ 
          total_amount: parseFloat(totalAmount), 
          remaining_amount: parseFloat(remainingAmount) 
        })
        .eq('id', 1);
      
      // 刷新父组件的统计数据
      refresh();
      alert('2025级人工智能班班费信息更新成功！');
    } catch (err) {
      alert('操作失败：' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 标题 */}
      <h3 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4 flex items-center gap-2">
        <span>💵</span> 2025级人工智能班 · 班费信息管理
      </h3>
      
      {/* 表单 */}
      <form onSubmit={handleUpdate} className="space-y-0">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="totalAmount">总收入（元）</label>
            <input
              type="number"
              step="0.01"
              id="totalAmount"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="form-input"
              placeholder="请输入班级总收入金额"
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="remainingAmount">剩余金额（元）</label>
            <input
              type="number"
              step="0.01"
              id="remainingAmount"
              value={remainingAmount}
              onChange={(e) => setRemainingAmount(e.target.value)}
              className="form-input"
              placeholder="请输入班级剩余金额"
              required
              disabled={loading}
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button
            type="submit"
            className={`btn btn-success ${loading ? 'btn-disabled' : ''}`}
            disabled={loading}
          >
            {loading ? '更新中...' : '更新班费信息'}
          </button>
          <p className="text-xs text-neutral-600 mt-2 ml-2">
            提示：剩余金额会自动根据缴费/消费记录更新，手动修改仅用于特殊情况。
          </p>
        </div>
      </form>
    </div>
  );
}