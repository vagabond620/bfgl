import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Sidebar from '../components/Sidebar';
import FeeManagement from '../components/FeeManagement';
import PaymentManagement from '../components/PaymentManagement';
import ExpenseManagement from '../components/ExpenseManagement';
import StudentManagement from '../components/StudentManagement';
import Tools from '../components/Tools'; // 新增：导入工具组件
import { supabase } from '../lib/supabase';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('fee');
  const [user, setUser] = useState(null);
  const [feeData, setFeeData] = useState({ total: 0, remaining: 0 });
  const [stats, setStats] = useState({ studentCount: 0, expenseCount: 0 });
  const [sidebarWidth, setSidebarWidth] = useState(256); // 默认展开宽度
  const router = useRouter();

  // 初始化用户和数据
  useEffect(() => {
    const loadData = async () => {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        router.push('/');
        return;
      }

      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        
        // 加载统计数据
        const [feeRes, studentRes, expenseRes] = await Promise.all([
          supabase.from('fee_info').select('*').single(),
          supabase.from('users').select('id', { count: 'exact' }).eq('role', 'student'),
          supabase.from('expenses').select('id', { count: 'exact' })
        ]);

        setFeeData({
          total: feeRes.data?.total_amount || 0,
          remaining: feeRes.data?.remaining_amount || 0
        });

        setStats({
          studentCount: studentRes.count || 0,
          expenseCount: expenseRes.count || 0
        });
      } catch (error) {
        console.error('加载数据失败:', error);
      }
    };

    loadData();
  }, [router]);

  // 接收侧边栏宽度变化
  const handleSidebarWidthChange = (width) => {
    setSidebarWidth(width);
  };

  // 加载中状态
  if (!user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#3b82f6', fontSize: '2rem', marginBottom: '1rem' }}>⌛</div>
          <p style={{ color: '#475569' }}>加载中...</p>
        </div>
      </div>
    );
  }

  // 渲染主界面
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* 侧边栏 - 固定左侧，传递宽度变化 */}
      <Sidebar 
        user={user} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        onSidebarWidthChange={handleSidebarWidthChange}
      />

      {/* 主内容区 - 动态适配侧边栏宽度，绝对不被遮挡 */}
      <div style={{ 
        flex: 1, 
        marginLeft: `${sidebarWidth}px`, // 关键：跟随侧边栏宽度变化
        minHeight: '100vh', 
        display: 'flex', 
        justifyContent: 'center', 
        padding: '0 20px', 
        backgroundColor: '#f8fafc',
        transition: 'margin-left 0.3s ease', // 平滑过渡
        overflowY: 'auto' // 内容超出时滚动
      }}>
        <div style={{ width: '100%', maxWidth: '1200px', padding: '24px 0' }}>
          {/* 页面标题 */}
          <div style={{ marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1e293b', margin: '0 0 8px 0' }}>
              2025级人工智能班 · {
                activeTab === 'fee' ? '班费概览' :
                activeTab === 'payment' ? '缴费记录' :
                activeTab === 'expense' ? '消费记录' :
                activeTab === 'student' ? '学生管理' : '实用工具' // 新增：工具页面标题
              }
            </h1>
            <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>
              最后更新：{new Date().toLocaleString()} | 当前登录：{user.name}（{user.role === 'admin' ? '管理员' : '学生'}）
            </p>
          </div>

          {/* 数据卡片（仅班费概览显示） */}
          {activeTab === 'fee' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div style={{ padding: '20px', borderRadius: '8px', backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>💰</div>
                  <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>总收入（元）</div>
                </div>
                <div style={{ fontSize: '28px', fontWeight: '700', color: '#1e293b', marginBottom: '4px', color: '#10b981' }}>{feeData.total}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>2025级人工智能班累计缴费</div>
              </div>
              <div style={{ padding: '20px', borderRadius: '8px', backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>💵</div>
                  <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>剩余金额（元）</div>
                </div>
                <div style={{ fontSize: '28px', fontWeight: '700', color: '#1e293b', marginBottom: '4px', color: '#3b82f6' }}>{feeData.remaining}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>班级可支配金额</div>
              </div>
              <div style={{ padding: '20px', borderRadius: '8px', backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>👥</div>
                  <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>学生总数</div>
                </div>
                <div style={{ fontSize: '28px', fontWeight: '700', color: '#1e293b', marginBottom: '4px' }}>{stats.studentCount}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>2025级人工智能班在册人数</div>
              </div>
              <div style={{ padding: '20px', borderRadius: '8px', backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>📝</div>
                  <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>消费次数</div>
                </div>
                <div style={{ fontSize: '28px', fontWeight: '700', color: '#1e293b', marginBottom: '4px', color: '#ef4444' }}>{stats.expenseCount}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>班级累计消费记录数</div>
              </div>
            </div>
          )}

          {/* 功能模块容器 - 新增工具组件渲染 */}
          <div style={{ borderRadius: '12px', backgroundColor: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0', padding: '24px' }}>
            {activeTab === 'fee' && <FeeManagement refresh={() => loadData()} />}
            {activeTab === 'payment' && <PaymentManagement refresh={() => loadData()} />}
            {activeTab === 'expense' && <ExpenseManagement refresh={() => loadData()} />}
            {activeTab === 'student' && <StudentManagement />}
            {activeTab === 'tools' && <Tools refreshData={() => loadData()} />} {/* 新增：渲染工具组件 */}
          </div>
        </div>
      </div>
    </div>
  );
}