import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Sidebar({ user, activeTab, setActiveTab }) {
  const [isOpen, setIsOpen] = useState(true); // PC端默认展开
  const [isMobile, setIsMobile] = useState(false); // 判断是否为移动端
  const router = useRouter();

  // 监听屏幕尺寸，判断是否为移动端
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setIsMobile(width < 768); // 768px以下为移动端
      // 移动端默认收起侧边栏，PC端默认展开
      if (width < 768) {
        setIsOpen(false);
      } else {
        setIsOpen(true);
      }
    };

    // 初始化执行
    handleResize();
    // 监听窗口大小变化
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 退出登录
  const handleLogout = () => {
    localStorage.removeItem('user');
    router.push('/login');
  };

  // 侧边栏菜单列表
  const menuItems = [
    { key: 'fee', label: '班费概览', icon: '📊' },
    { key: 'payment', label: '缴费记录', icon: '💰' },
    { key: 'expense', label: '消费记录', icon: '📝' },
    // 仅管理员可见学生管理
    ...(user?.role === 'admin' ? [{ key: 'student', label: '学生管理', icon: '👥' }] : [])
  ];

  return (
    <>
      {/* 移动端侧边栏触发按钮 */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden btn btn-primary rounded-full w-10 h-10 flex items-center justify-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✕' : '☰'}
      </button>

      {/* 侧边栏主体：PC端固定显示，移动端悬浮展开 */}
      <div 
        className={`
          fixed top-0 left-0 h-full bg-neutral-800 text-white z-40
          transition-all duration-300 ease-in-out
          ${isMobile ? (isOpen ? 'w-64' : 'w-0') : 'w-64 md:block'} // PC端固定宽度，移动端根据状态切换
          ${isMobile && !isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}
        `}
        style={{ boxShadow: '2px 0 10px rgba(0,0,0,0.1)' }}
      >
        {/* 侧边栏头部 */}
        <div className="p-4 border-b border-neutral-700">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span>🏫</span>
            <span className={isMobile && !isOpen ? 'hidden' : ''}>班费管理系统</span>
          </h2>
          <p className="text-xs text-neutral-300 mt-1">
            {user?.name}（{user?.role === 'admin' ? '管理员' : '学生'}）
          </p>
        </div>

        {/* 侧边栏菜单 */}
        <div className="py-4">
          {menuItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`
                w-full text-left px-4 py-3 flex items-center gap-3
                transition-colors
                ${activeTab === item.key ? 'bg-neutral-700 text-white font-medium' : 'text-neutral-300 hover:bg-neutral-700'}
              `}
            >
              <span>{item.icon}</span>
              <span className={isMobile && !isOpen ? 'hidden' : ''}>{item.label}</span>
            </button>
          ))}
        </div>

        {/* 侧边栏底部（退出登录） */}
        <div className="absolute bottom-4 w-full px-4">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2 flex items-center justify-center gap-2 text-sm text-neutral-300 hover:bg-neutral-700 rounded-md transition-colors"
          >
            <span>🚪</span>
            <span className={isMobile && !isOpen ? 'hidden' : ''}>退出登录</span>
          </button>
        </div>
      </div>

      {/* PC端主内容区偏移（适配侧边栏宽度） */}
      {!isMobile && (
        <div className="fixed inset-0 ml-64 pointer-events-none bg-transparent z-0" />
      )}
    </>
  );
}