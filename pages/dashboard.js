import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabase';
import ExcelJS from 'exceljs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

import Sidebar from '../components/Sidebar';
import StudentManagement from '../components/StudentManagement';
import FeeManagement from '../components/FeeManagement';
import PaymentManagement from '../components/PaymentManagement';
import ExpenseManagement from '../components/ExpenseManagement';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('fee');
  const [feeData, setFeeData] = useState({ total: 0, remaining: 0 });
  const [expenseData, setExpenseData] = useState([]);
  const [stats, setStats] = useState({
    studentCount: 0,
    paymentCount: 0,
    expenseCount: 0
  });
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(storedUser));
    fetchAllData();
  }, [router]);

  const fetchAllData = async () => {
    // 班费数据
    const { data: feeData } = await supabase.from('fee_info').select('*').single();
    setFeeData({ total: feeData?.total_amount || 0, remaining: feeData?.remaining_amount || 0 });

    // 消费统计
    const { data: expenseData } = await supabase.from('expense_records').select('*');
    const categorySum = {};
    expenseData?.forEach(item => {
      categorySum[item.category] = (categorySum[item.category] || 0) + Number(item.amount);
    });
    setExpenseData(Object.entries(categorySum).map(([name, value]) => ({ name, value })));

    // 统计数据（学生数/缴费数/消费数）
    const [studentRes, paymentRes, expenseRes] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact' }).eq('role', 'student'),
      supabase.from('payment_records').select('*', { count: 'exact' }),
      supabase.from('expense_records').select('*', { count: 'exact' })
    ]);
    setStats({
      studentCount: studentRes.count || 0,
      paymentCount: paymentRes.count || 0,
      expenseCount: expenseRes.count || 0
    });
  };

  const exportExcel = async () => {
    const { data } = await supabase.from('expense_records').select('*');
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('消费记录');
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 30 },
      { header: '金额', key: 'amount', width: 10 },
      { header: '分类', key: 'category', width: 15 },
      { header: '日期', key: 'expense_date', width: 15 },
      { header: '备注', key: 'note', width: 30 },
    ];
    data?.forEach(item => worksheet.addRow(item));
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `班费消费记录_${new Date().toLocaleDateString()}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return (
    <div className="flex justify-center items-center min-h-screen bg-neutral-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
        <p className="text-neutral-700">加载中...</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50">
      {/* 左侧导航栏 */}
      <Sidebar user={user} activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* 右侧主内容区域：统一内边距+响应式适配 */}
      <div className="flex-1 md:ml-64 p-4 sm:p-6 lg:p-8">
        {/* 页面头部：flex布局+响应式间距 */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 lg:mb-8 gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-neutral-800">
              {activeTab === 'fee' ? '班费概览' : 
               activeTab === 'payment' ? '缴费记录' : 
               activeTab === 'expense' ? '消费记录' : '学生管理'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1">
              最后更新时间：{new Date().toLocaleString()}
            </p>
          </div>
          <div className="flex gap-3">
            {activeTab === 'expense' && (
              <button 
                onClick={exportExcel}
                className="btn btn-primary flex items-center gap-2 whitespace-nowrap"
              >
                <span>📤</span>
                <span>导出Excel</span>
              </button>
            )}
          </div>
        </div>

        {/* 数据概览卡片：响应式栅格布局 */}
        {activeTab === 'fee' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-6 lg:mb-8">
            {/* 总收入卡片 */}
            <div className="card p-4 sm:p-5 h-full">
              <p className="text-xs sm:text-sm text-neutral-600">总收入（元）</p>
              <p className="text-xl sm:text-2xl font-bold text-success-500 mt-1">{feeData.total}</p>
              <p className="text-xs text-neutral-600 mt-2">累计所有缴费金额</p>
            </div>
            {/* 剩余金额卡片 */}
            <div className="card p-4 sm:p-5 h-full">
              <p className="text-xs sm:text-sm text-neutral-600">剩余金额（元）</p>
              <p className="text-xl sm:text-2xl font-bold text-primary-500 mt-1">{feeData.remaining}</p>
              <p className="text-xs text-neutral-600 mt-2">可支配金额</p>
            </div>
            {/* 学生数量卡片 */}
            <div className="card p-4 sm:p-5 h-full">
              <p className="text-xs sm:text-sm text-neutral-600">学生总数</p>
              <p className="text-xl sm:text-2xl font-bold text-neutral-800 mt-1">{stats.studentCount}</p>
              <p className="text-xs text-neutral-600 mt-2">已录入系统的学生</p>
            </div>
            {/* 消费次数卡片 */}
            <div className="card p-4 sm:p-5 h-full">
              <p className="text-xs sm:text-sm text-neutral-600">消费次数</p>
              <p className="text-xl sm:text-2xl font-bold text-danger-500 mt-1">{stats.expenseCount}</p>
              <p className="text-xs text-neutral-600 mt-2">累计消费记录数</p>
            </div>
          </div>
        )}

        {/* 图表+功能区域：响应式栅格 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* 消费统计图表（仅班费概览显示） */}
          {activeTab === 'fee' && (
            <div className="card p-4 sm:p-6 lg:p-8 lg:col-span-3">
              <h2 className="text-lg sm:text-xl font-semibold text-neutral-800 mb-4">消费分类统计</h2>
              <div className="h-64 sm:h-72 lg:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={expenseData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fill: '#334155' }} />
                    <YAxis tick={{ fill: '#334155' }} />
                    <Tooltip 
                      formatter={(value) => [`¥${value}`, '消费金额']}
                      contentStyle={{ borderRadius: '6px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                    />
                    <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* 主功能区域：占满宽度 */}
          <div className="card p-4 sm:p-6 lg:p-8 lg:col-span-3">
            {activeTab === 'fee' && <FeeManagement refresh={fetchAllData} />}
            {activeTab === 'payment' && <PaymentManagement />}
            {activeTab === 'expense' && <ExpenseManagement refresh={fetchAllData} />}
            {activeTab === 'student' && user.role === 'admin' && <StudentManagement />}
          </div>
        </div>
      </div>
    </div>
  );
}
// 找到主内容区域的div，确认包含 `md:ml-64` 类
<div className="flex-1 md:ml-64 p-4 sm:p-6 lg:p-8">
  {/* 原有内容不变 */}
</div>