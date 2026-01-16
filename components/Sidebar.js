import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Sidebar({ user, activeTab, setActiveTab, onSidebarWidthChange }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const router = useRouter();

  // 判断设备类型并通知父组件宽度变化
  useEffect(() => {
    const checkMobile = () => {
      const isMobileDevice = window.innerWidth < 768;
      setIsMobile(isMobileDevice);
      setIsExpanded(!isMobileDevice);
      setIsMobileOpen(false);
      // 通知父组件当前侧边栏宽度
      const width = isMobileDevice ? (isMobileOpen ? 256 : 0) : (isExpanded ? 256 : 64);
      onSidebarWidthChange(width);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [isMobileOpen, isExpanded, onSidebarWidthChange]);

  // 侧边栏展开/收起切换
  const toggleExpand = () => {
    if (!isMobile) {
      setIsExpanded(!isExpanded);
      // 通知父组件新宽度
      onSidebarWidthChange(!isExpanded ? 256 : 64);
    }
  };

  // 移动端菜单切换
  const toggleMobileMenu = () => {
    setIsMobileOpen(!isMobileOpen);
    // 通知父组件新宽度
    onSidebarWidthChange(!isMobileOpen ? 256 : 0);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    router.push('/');
  };

  // 菜单配置 - 新增「实用工具」选项（仅管理员可见）
  const menuItems = [
    { key: 'fee', label: '班费概览', icon: '📊' },
    { key: 'payment', label: '缴费记录', icon: '💰' },
    { key: 'expense', label: '消费记录', icon: '📝' },
    ...(user?.role === 'admin' ? [
      { key: 'student', label: '学生管理', icon: '👥' },
      { key: 'tools', label: '实用工具', icon: '🛠️' } // 新增工具菜单
    ] : [])
  ];

  return (
    <>
      {/* 移动端菜单按钮 */}
      <button 
        className="mobile-menu-btn"
        onClick={toggleMobileMenu}
        style={{ display: isMobile ? 'flex' : 'none' }}
      >
        {isMobileOpen ? '✕' : '☰'}
      </button>

      {/* 遮罩层 */}
      <div 
        className={`overlay ${isMobileOpen ? 'overlay-show' : ''}`}
        onClick={toggleMobileMenu}
        style={{ display: isMobile && isMobileOpen ? 'block' : 'none' }}
      />

      {/* 侧边栏主体 - 固定左侧，宽度动态变化 */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: isMobile ? (isMobileOpen ? 256 : 0) : (isExpanded ? 256 : 64),
          zIndex: 100,
          transition: 'width 0.3s ease',
          overflow: 'hidden'
        }}
      >
        <div style={{
          height: '100%',
          backgroundColor: '#1e293b',
          color: 'white',
          overflowY: 'auto',
          paddingBottom: '20px'
        }}>
          {/* 侧边栏头部 - 可点击展开/收起 */}
          <div style={{ padding: '16px', borderBottom: '1px solid #334155', cursor: 'pointer' }} onClick={toggleExpand}>
            {isExpanded && (
              <>
                <h2 style={{ fontSize: '18px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 8px 0' }}>
                  <span>🏫</span>
                  <span>2025级人工智能班</span>
                </h2>
                <p style={{ fontSize: '12px', color: '#cbd5e1', margin: '0 0 8px 0' }}>
                  班费管理系统 · v1.0
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', backgroundColor: '#334155', padding: '4px 8px', borderRadius: '4px' }}>
                  <span>👤</span>
                  <span>{user?.name}（{user?.role === 'admin' ? '管理员' : '学生'}）</span>
                </div>
              </>
            )}
            {!isExpanded && !isMobile && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
                <span>🏫</span>
              </div>
            )}
          </div>

          {/* 菜单列表 */}
          <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0' }}>
            {menuItems.map((item) => (
              <li key={item.key} style={{ margin: 0, padding: 0 }}>
                <button
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '12px 16px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: '#cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    fontSize: '14px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    ...(activeTab === item.key ? {
                      backgroundColor: 'rgba(59, 130, 246, 0.2)',
                      color: 'white',
                      fontWeight: '500',
                      borderLeft: '3px solid #3b82f6'
                    } : {})
                  }}
                  onClick={() => {
                    setActiveTab(item.key);
                    // 移动端点击后关闭菜单
                    if (isMobile) {
                      setIsMobileOpen(false);
                      onSidebarWidthChange(0);
                    }
                  }}
                >
                  <span>{item.icon}</span>
                  {isExpanded && <span>{item.label}</span>}
                </button>
              </li>
            ))}
          </ul>

          {/* 退出按钮 */}
          <div style={{ padding: '16px', borderTop: '1px solid #334155', marginTop: '16px' }}>
            <button
              onClick={handleLogout}
              style={{
                width: '100%',
                padding: '8px 16px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#334155',
                color: '#cbd5e1',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                e.target.style.backgroundColor = '#475569';
                e.target.style.color = 'white';
              }}
              onMouseOut={(e) => {
                e.target.style.backgroundColor = '#334155';
                e.target.style.color = '#cbd5e1';
              }}
            >
              <span>🚪</span>
              {isExpanded && <span>退出登录</span>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}