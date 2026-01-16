import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import dayjs from 'dayjs';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// 操作日志记录函数
const logOperation = async (operation, details = '') => {
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return;
    
    const user = JSON.parse(userStr);
    await supabase.from('operation_logs').insert([
      {
        operator: user.name || '未知用户',
        operator_role: user.role || '未知角色',
        operation: operation,
        details: details,
        operation_time: new Date().toISOString()
      }
    ]);
  } catch (error) {
    console.error('记录操作日志失败:', error);
  }
};

// 初始化操作日志表（首次使用时执行）
const initOperationLogTable = async () => {
  try {
    const { error } = await supabase.from('operation_logs').select('*').limit(1);
    if (error && error.code === '42P01') {
      console.log('操作日志表不存在，请在Supabase后台创建表：operation_logs');
    }
  } catch (error) {
    console.error('初始化操作日志表失败:', error);
  }
};

export default function Tools({ refreshData }) {
  // 状态管理
  const [calculator, setCalculator] = useState({ totalAmount: '', studentCount: '', perPerson: '', remainder: '' });
  const [exportType, setExportType] = useState('all');
  const [chartData, setChartData] = useState([]);
  const [expenseCategoryData, setExpenseCategoryData] = useState([]);
  const [unpaidStudents, setUnpaidStudents] = useState([]);
  const [reminderText, setReminderText] = useState('');
  const [budgets, setBudgets] = useState({
    activity: { budget: 500, used: 0 },
    stationery: { budget: 200, used: 0 },
    other: { budget: 300, used: 0 }
  });
  const [operationLogs, setOperationLogs] = useState([]);
  const [selectedLogFilter, setSelectedLogFilter] = useState('all');
  const [allData, setAllData] = useState({ payments: [], expenses: [] });
  const [voucherFile, setVoucherFile] = useState(null);
  const [voucherRecordId, setVoucherRecordId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [serialType, setSerialType] = useState('income');

  // 初始化
  useEffect(() => {
    initOperationLogTable();
    loadAllData();
    loadUnpaidStudents();
    loadOperationLogs();
  }, []);

  // 加载所有数据 - 终极加固版
  const loadAllData = async () => {
    try {
      // 改用稳妥写法，避免解构失效导致 null
      const paymentResponse = await supabase.from('payments').select('*').order('pay_date');
      const expenseResponse = await supabase.from('expenses').select('*').order('expense_date');
      
      // 强制转为数组，彻底杜绝 null
      const payments = paymentResponse.data || [];
      const expenses = expenseResponse.data || [];
      
      setAllData({ payments, expenses });

      // 处理图表数据
      const dateMap = {};
      
      // 安全遍历 - 空数组不会报错
      payments.forEach(item => {
        const date = dayjs(item.pay_date).format('YYYY-MM-DD');
        if (!dateMap[date]) dateMap[date] = { 日期: date, 收入: 0, 支出: 0, 结余: 0 };
        dateMap[date].收入 += parseFloat(item.amount) || 0;
      });
      
      expenses.forEach(item => {
        const date = dayjs(item.expense_date).format('YYYY-MM-DD');
        if (!dateMap[date]) dateMap[date] = { 日期: date, 收入: 0, 支出: 0, 结余: 0 };
        dateMap[date].支出 += parseFloat(item.amount) || 0;
      });
      
      // 统计消费类别
      const categoryMap = {};
      expenses.forEach(item => {
        const category = item.category || '其他';
        categoryMap[category] = (categoryMap[category] || 0) + parseFloat(item.amount) || 0;
      });
      const categoryArray = Object.keys(categoryMap).map(key => ({
        name: key,
        value: categoryMap[key]
      }));
      setExpenseCategoryData(categoryArray);
      
      // 计算结余
      let balance = 0;
      const chartDataArray = Object.values(dateMap).sort((a, b) => dayjs(a.日期).diff(dayjs(b.日期)));
      chartDataArray.forEach(item => {
        balance += item.收入 - item.支出;
        item.结余 = balance;
      });
      
      setChartData(chartDataArray);

      // 计算预算使用情况
      const activityExpense = expenses.filter(item => item.category === '活动经费').reduce((sum, item) => sum + parseFloat(item.amount) || 0, 0);
      const stationeryExpense = expenses.filter(item => item.category === '文具采购').reduce((sum, item) => sum + parseFloat(item.amount) || 0, 0);
      const otherExpense = expenses.filter(item => !['活动经费', '文具采购'].includes(item.category)).reduce((sum, item) => sum + parseFloat(item.amount) || 0, 0);
      
      setBudgets({
        activity: { budget: 500, used: activityExpense },
        stationery: { budget: 200, used: stationeryExpense },
        other: { budget: 300, used: otherExpense }
      });

    } catch (error) {
      console.error('加载数据失败:', error);
      // 出错时强制设置空数组
      setAllData({ payments: [], expenses: [] });
      setChartData([]);
      setExpenseCategoryData([]);
    }
  };

  // 加载未缴费学生 - 终极修复版（彻底解决 null.map 问题）
  const loadUnpaidStudents = async () => {
    try {
      // 第一步：获取学生数据 - 改用更稳妥的写法，避免解构失效
      const studentResponse = await supabase.from('users').select('*').eq('role', 'student');
      // 强制转为数组，无论返回什么都不会是 null
      const students = studentResponse.data || [];
      
      // 第二步：获取缴费数据 - 同样改用稳妥写法
      const paymentResponse = await supabase.from('payments').select('*');
      // 强制转为数组，彻底杜绝 null
      let payments = paymentResponse.data || [];
      
      // 第三步：安全处理 - 双重保险
      if (!Array.isArray(payments)) {
        console.warn('payments 不是数组，强制转为空数组');
        payments = [];
      }
      
      // 现在 payments 100% 是数组，不会出现 null.map() 错误
      // 额外处理 student_id 为空的情况
      const paidStudentIds = payments.map(p => p.student_id || '');
      const unpaid = students.filter(student => !paidStudentIds.includes(student.id));
      
      setUnpaidStudents(unpaid);
      
      // 生成提醒文案 - 增加空值处理
      if (unpaid.length === 0) {
        setReminderText('🎉 所有学生都已完成缴费，无需发送提醒！');
        return;
      }
      
      const template = `【班费缴费提醒】
以下同学尚未缴纳${dayjs().format('YYYY')}学年第${Math.ceil((dayjs().month()+1)/3)}学期班费：
${unpaid.map(s => `- ${s.name || '未知学生'}（学号：${s.id || '未知学号'}）`).join('\n')}
缴费金额：50元，截止日期：${dayjs().add(7, 'day').format('YYYY-MM-DD')}
请尽快完成缴费，谢谢配合！`;
      
      setReminderText(template);
      
    } catch (error) {
      console.error('加载未缴费学生失败:', error);
      // 出错时强制设置为空数组，避免后续渲染错误
      setUnpaidStudents([]);
      setReminderText('获取未缴费学生信息失败，请稍后重试！');
    }
  };

  // 加载操作日志 - 增加空值处理
  const loadOperationLogs = async () => {
    try {
      const logResponse = await supabase.from('operation_logs').select('*').order('operation_time', { ascending: false }).limit(50);
      const logs = logResponse.data || [];
      setOperationLogs(logs);
    } catch (error) {
      console.error('加载操作日志失败:', error);
      setOperationLogs([]);
    }
  };

  // 费用均分计算
  const calculatePerPerson = () => {
    const total = parseFloat(calculator.totalAmount) || 0;
    const count = parseInt(calculator.studentCount) || 0;
    
    if (count <= 0) {
      alert('学生人数必须大于0');
      return;
    }

    const per = (total / count).toFixed(2);
    const remain = (total - per * count).toFixed(2);
    
    setCalculator({ ...calculator, perPerson: per, remainder: remain });
    logOperation('费用计算器使用', `计算${total}元均分${count}人，每人${per}元，尾差${remain}元`);
  };

  // 生成流水号
  const generateSerialNumber = () => {
    const date = dayjs();
    const year = date.format('YYYY');
    const month = date.format('MM');
    const day = date.format('DD');
    
    // 模拟从数据库获取当日最大序号（实际项目中需查询）
    const maxSerial = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    // 类型前缀：SR=收入，CF=支出
    const prefix = serialType === 'income' ? 'SR' : 'CF';
    const serial = `${prefix}${year}${month}${day}${maxSerial}`;
    
    setSerialNumber(serial);
    logOperation('生成流水号', `${serial}（类型：${serialType === 'income' ? '收入' : '支出'}）`);
  };

  // 复制提醒文案
  const copyReminder = () => {
    navigator.clipboard.writeText(reminderText);
    alert('提醒文案已复制到剪贴板！');
    logOperation('复制缴费提醒文案', `提醒${unpaidStudents.length}名未缴费学生`);
  };

  // 导出数据为Excel - 增加空数据处理
  const exportToExcel = async () => {
    try {
      let data = [];
      let fileName = '';

      // 改用稳妥写法获取数据
      const paymentResponse = await supabase.from('payments').select('*').order('pay_date', { ascending: false });
      const expenseResponse = await supabase.from('expenses').select('*').order('expense_date', { ascending: false });
      
      const paymentData = paymentResponse.data || [];
      const expenseData = expenseResponse.data || [];

      if (exportType === 'payment') {
        data = paymentData;
        fileName = `班费缴费记录_${dayjs().format('YYYYMMDD')}.xlsx`;
      } else if (exportType === 'expense') {
        data = expenseData;
        fileName = `班费消费记录_${dayjs().format('YYYYMMDD')}.xlsx`;
      } else {
        data = [
          { sheetName: '缴费记录', data: paymentData },
          { sheetName: '消费记录', data: expenseData }
        ];
        fileName = `班费管理全数据_${dayjs().format('YYYYMMDD')}.xlsx`;
      }

      // 空数据提示
      if (exportType !== 'all' && data.length === 0) {
        alert(`暂无${exportType === 'payment' ? '缴费' : '消费'}记录可导出！`);
        return;
      }
      
      const wb = XLSX.utils.book_new();
      if (exportType === 'all') {
        data.forEach(item => {
          const ws = XLSX.utils.json_to_sheet(item.data);
          XLSX.utils.book_append_sheet(wb, ws, item.sheetName);
        });
      } else {
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, exportType === 'payment' ? '缴费记录' : '消费记录');
      }

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      saveAs(blob, fileName);

      alert('数据导出成功！');
      logOperation('导出数据', `${exportType === 'all' ? '全部数据' : exportType === 'payment' ? '缴费记录' : '消费记录'}导出为Excel`);
    } catch (error) {
      console.error('导出失败:', error);
      alert('数据导出失败，请重试！');
    }
  };

  // 导入Excel数据
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        
        let importCount = 0;
        
        if (wb.SheetNames.includes('缴费记录')) {
          const ws = wb.Sheets['缴费记录'];
          const paymentData = XLSX.utils.sheet_to_json(ws);
          
          if (paymentData.length > 0) {
            const { error } = await supabase.from('payments').insert(paymentData);
            if (!error) importCount += paymentData.length;
          }
        }

        if (wb.SheetNames.includes('消费记录')) {
          const ws = wb.Sheets['消费记录'];
          const expenseData = XLSX.utils.sheet_to_json(ws);
          
          if (expenseData.length > 0) {
            const { error } = await supabase.from('expenses').insert(expenseData);
            if (!error) importCount += expenseData.length;
          }
        }

        alert(`数据导入成功！共导入 ${importCount} 条记录`);
        refreshData && refreshData();
        loadAllData();
        loadUnpaidStudents();
        e.target.value = '';
        logOperation('导入数据', `从Excel导入${importCount}条缴费/消费记录`);
      };
      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error('导入失败:', error);
      alert('数据导入失败，请检查文件格式！');
    }
  };

  // 生成账单模板
  const generateBillTemplate = () => {
    const templateData = [
      { 姓名: '', 学号: '', 缴费金额: '', 缴费日期: '', 备注: '' },
      { 姓名: '', 学号: '', 缴费金额: '', 缴费日期: '', 备注: '' },
      { 姓名: '', 学号: '', 缴费金额: '', 缴费日期: '', 备注: '' }
    ];

    const expenseTemplate = [
      { 消费项目: '', 金额: '', 消费日期: '', 消费人: '', 类别: '', 备注: '' },
      { 消费项目: '', 金额: '', 消费日期: '', 消费人: '', 类别: '', 备注: '' },
      { 消费项目: '', 金额: '', 消费日期: '', 消费人: '', 类别: '', 备注: '' }
    ];

    const wb = XLSX.utils.book_new();
    const paymentWs = XLSX.utils.json_to_sheet(templateData);
    const expenseWs = XLSX.utils.json_to_sheet(expenseTemplate);
    
    XLSX.utils.book_append_sheet(wb, paymentWs, '缴费记录');
    XLSX.utils.book_append_sheet(wb, expenseWs, '消费记录');
    
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/octet-stream' });
    saveAs(blob, `班费账单模板_${dayjs().format('YYYYMMDD')}.xlsx`);
    
    alert('账单模板生成成功！');
    logOperation('生成账单模板', '创建标准缴费/消费记录模板');
  };

  // 上传凭证 - 增加空值和错误处理
  const uploadVoucher = async () => {
    if (!voucherFile || !voucherRecordId) {
      alert('请选择凭证文件和关联记录ID！');
      return;
    }

    try {
      // 先验证记录ID是否存在
      const recordResponse = await supabase.from('expenses').select('*').eq('id', voucherRecordId).single();
      if (recordResponse.error || !recordResponse.data) {
        alert('该消费记录ID不存在，请检查！');
        return;
      }

      // 验证文件大小
      if (voucherFile.size > 5 * 1024 * 1024) {
        alert('文件大小超过5MB限制，请选择更小的文件！');
        return;
      }

      // 上传文件到Supabase Storage
      const fileExt = voucherFile.name.split('.').pop();
      const fileName = `${voucherRecordId}_${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('vouchers')
        .upload(fileName, voucherFile, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (uploadError) throw uploadError;

      // 获取文件URL
      const { data: urlData } = await supabase.storage
        .from('vouchers')
        .getPublicUrl(fileName);
      
      // 关联到消费记录
      await supabase.from('expenses')
        .update({ voucher_url: urlData.publicUrl })
        .eq('id', voucherRecordId);
      
      alert('凭证上传成功！');
      logOperation('上传消费凭证', `记录ID：${voucherRecordId}，文件：${fileName}`);
      setVoucherFile(null);
      setVoucherRecordId('');
    } catch (error) {
      console.error('上传凭证失败:', error);
      alert(`凭证上传失败：${error.message || '请重试！'}`);
    }
  };

  // 导出PDF报表
  const exportPDF = async () => {
    const input = document.getElementById('chart-container');
    if (!input || chartData.length === 0) {
      alert('图表数据尚未加载完成或暂无数据，无法导出PDF！');
      return;
    }

    try {
      const canvas = await html2canvas(input);
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('l', 'mm', 'a4');
      const imgWidth = 280;
      const imgHeight = canvas.height * imgWidth / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`班费收支报表_${dayjs().format('YYYYMMDD')}.pdf`);
      
      alert('PDF报表导出成功！');
      logOperation('导出PDF报表', '生成班费收支趋势PDF报表');
    } catch (error) {
      console.error('导出PDF失败:', error);
      alert('PDF报表导出失败，请重试！');
    }
  };

  // 预算进度条组件
  const BudgetProgress = ({ title, budget, used }) => {
    const progress = Math.min((used / budget) * 100, 100);
    const color = progress > 90 ? '#ef4444' : progress > 70 ? '#f59e0b' : '#10b981';
    
    return (
      <div style={{ margin: '16px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
          <span>{title}</span>
          <span>{used.toFixed(2)}/{budget} 元 ({progress.toFixed(1)}%)</span>
        </div>
        <div style={{ height: '8px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${progress}%`, backgroundColor: color, transition: 'width 0.3s' }} />
        </div>
        {progress > 100 && <p style={{ color: '#ef4444', fontSize: '12px', marginTop: '4px' }}>⚠️ 已超预算</p>}
      </div>
    );
  };

  // 图表颜色配置
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#6b7280'];

  // 筛选操作日志
  const filteredLogs = selectedLogFilter === 'all' 
    ? operationLogs 
    : operationLogs.filter(log => log.operation?.includes(selectedLogFilter));

  // 渲染组件
  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '20px', margin: '0 0 24px 0', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>🛠️ 班费管理实用工具</span>
      </h2>

      {/* 数据可视化区域 */}
      <div style={{ marginBottom: '32px', backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#3b82f6' }}>📊 数据可视化分析</h3>
        
        <div id="chart-container" style={{ marginBottom: '24px' }}>
          {/* 空数据提示 */}
          {chartData.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
              <p style={{ fontSize: '16px', margin: '0 0 8px 0' }}>暂无收支数据</p>
              <p style={{ fontSize: '14px', margin: '0' }}>添加缴费/消费记录后将显示图表</p>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '24px' }}>
                <h4 style={{ fontSize: '14px', margin: '0 0 8px 0', color: '#475569' }}>收支趋势图</h4>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <Tooltip formatter={(value) => [`${value} 元`, '']} />
                    <Legend />
                    <Line type="monotone" dataKey="收入" stroke="#10b981" activeDot={{ r: 8 }} />
                    <Line type="monotone" dataKey="支出" stroke="#ef4444" />
                    <Line type="monotone" dataKey="结余" stroke="#3b82f6" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <h4 style={{ fontSize: '14px', margin: '0 0 8px 0', color: '#475569' }}>消费类别占比</h4>
                  {expenseCategoryData.length === 0 ? (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>暂无消费数据</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={expenseCategoryData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {expenseCategoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value} 元`, '金额']} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
                
                <div>
                  <h4 style={{ fontSize: '14px', margin: '0 0 8px 0', color: '#475569' }}>预算使用情况</h4>
                  <BudgetProgress title="活动经费" budget={budgets.activity.budget} used={budgets.activity.used} />
                  <BudgetProgress title="文具采购" budget={budgets.stationery.budget} used={budgets.stationery.used} />
                  <BudgetProgress title="其他费用" budget={budgets.other.budget} used={budgets.other.used} />
                </div>
              </div>
            </>
          )}
        </div>
        
        <button 
          onClick={exportPDF}
          style={{ 
            padding: '8px 16px', 
            backgroundColor: chartData.length === 0 ? '#94a3b8' : '#3b82f6', 
            color: 'white', 
            border: 'none', 
            borderRadius: '6px', 
            fontSize: '14px', 
            cursor: chartData.length === 0 ? 'not-allowed' : 'pointer' 
          }}
          disabled={chartData.length === 0}
        >
          📄 导出PDF报表
        </button>
      </div>

      {/* 工具卡片容器 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        {/* 费用计算器 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🧮</span> 费用均分计算器
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>总金额（元）</label>
              <input
                type="number"
                value={calculator.totalAmount}
                onChange={(e) => setCalculator({...calculator, totalAmount: e.target.value})}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px' }}
                placeholder="输入需要均分的总金额"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>学生人数</label>
              <input
                type="number"
                value={calculator.studentCount}
                onChange={(e) => setCalculator({...calculator, studentCount: e.target.value})}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px' }}
                placeholder="输入参与均分的学生人数"
                min="1"
              />
            </div>
            <button
              onClick={calculatePerPerson}
              style={{ padding: '8px 16px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', fontSize: '14px', cursor: 'pointer' }}
            >
              计算均分
            </button>
            
            {calculator.perPerson && (
              <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '6px' }}>
                <p style={{ margin: '4px 0', fontSize: '14px', color: '#475569' }}>
                  <strong>每人应缴：</strong> {calculator.perPerson} 元
                </p>
                <p style={{ margin: '4px 0', fontSize: '14px', color: '#475569' }}>
                  <strong>尾差金额：</strong> {calculator.remainder} 元
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 缴费提醒工具 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🔔</span> 缴费提醒工具
          </h3>
          <div style={{ marginBottom: '16px' }}>
            <p style={{ fontSize: '14px', color: '#475569', margin: '0 0 8px 0' }}>未缴费学生：{unpaidStudents.length} 人</p>
            <textarea
              value={reminderText}
              onChange={(e) => setReminderText(e.target.value)}
              style={{ width: '100%', height: '120px', padding: '8px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px', resize: 'none' }}
              placeholder="提醒文案将自动生成..."
            />
          </div>
          <button
            onClick={copyReminder}
            style={{ 
              padding: '8px 16px', 
              backgroundColor: unpaidStudents.length === 0 && reminderText.includes('无需发送提醒') ? '#94a3b8' : '#f59e0b', 
              color: 'white', 
              border: 'none', 
              borderRadius: '6px', 
              fontSize: '14px', 
              cursor: unpaidStudents.length === 0 && reminderText.includes('无需发送提醒') ? 'not-allowed' : 'pointer' 
            }}
            disabled={unpaidStudents.length === 0 && reminderText.includes('无需发送提醒')}
          >
            📋 复制提醒文案
          </button>
        </div>

        {/* 流水号生成工具 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>🔢</span> 流水号生成工具
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>流水号类型</label>
              <select
                value={serialType}
                onChange={(e) => setSerialType(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px' }}
              >
                <option value="income">收入流水号</option>
                <option value="expense">支出流水号</option>
              </select>
            </div>
            <button
              onClick={generateSerialNumber}
              style={{ padding: '8px 16px', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '6px', fontSize: '14px', cursor: 'pointer' }}
            >
              生成流水号
            </button>
            
            {serialNumber && (
              <div style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px dashed #8b5cf6' }}>
                <p style={{ margin: '0', fontSize: '16px', fontWeight: 'bold', color: '#8b5cf6', textAlign: 'center' }}>
                  {serialNumber}
                </p>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(serialNumber);
                    alert('流水号已复制！');
                  }}
                  style={{ marginTop: '8px', width: '100%', padding: '4px', backgroundColor: 'transparent', border: '1px solid #8b5cf6', color: '#8b5cf6', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
                >
                  复制流水号
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 凭证管理工具 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#ec4899', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📎</span> 凭证管理工具
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>关联记录ID</label>
              <input
                type="text"
                value={voucherRecordId}
                onChange={(e) => setVoucherRecordId(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px' }}
                placeholder="输入消费记录ID"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>上传凭证文件</label>
              <input
                type="file"
                accept="image/*,.pdf,.jpg,.png"
                onChange={(e) => setVoucherFile(e.target.files[0])}
                style={{ width: '100%', padding: '8px', border: '1px dashed #e2e8f0', borderRadius: '6px', fontSize: '14px' }}
              />
              {voucherFile && (
                <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                  已选择文件：{voucherFile.name} ({(voucherFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>
            <button
              onClick={uploadVoucher}
              style={{ 
                padding: '8px 16px', 
                backgroundColor: !voucherFile || !voucherRecordId ? '#94a3b8' : '#ec4899', 
                color: 'white', 
                border: 'none', 
                borderRadius: '6px', 
                fontSize: '14px', 
                cursor: !voucherFile || !voucherRecordId ? 'not-allowed' : 'pointer' 
              }}
              disabled={!voucherFile || !voucherRecordId}
            >
              📤 上传凭证
            </button>
            <p style={{ margin: '0', fontSize: '12px', color: '#94a3b8' }}>
              支持格式：jpg、png、pdf，最大5MB
            </p>
          </div>
        </div>

        {/* 数据导出工具 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#10b981', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📤</span> 数据导出工具
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', marginBottom: '4px', color: '#475569' }}>导出数据类型</label>
              <select
                value={exportType}
                onChange={(e) => setExportType(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '14px' }}
              >
                <option value="all">全部数据（缴费+消费）</option>
                <option value="payment">仅缴费记录</option>
                <option value="expense">仅消费记录</option>
              </select>
            </div>
            <button
              onClick={exportToExcel}
              style={{ padding: '8px 16px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '6px', fontSize: '14px', cursor: 'pointer' }}
            >
              📥 导出为Excel文件
            </button>
          </div>
        </div>

        {/* 数据导入工具 */}
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#8b5cf6', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📥</span> 数据导入工具
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ border: '1px dashed #e2e8f0', borderRadius: '6px', padding: '24px', textAlign: 'center', cursor: 'pointer' }}>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
                id="file-upload"
              />
              <label htmlFor="file-upload" style={{ cursor: 'pointer', display: 'block' }}>
                <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px' }}>📁</span>
                <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#475569' }}>点击上传Excel文件</p>
                <p style={{ margin: '0', fontSize: '12px', color: '#94a3b8' }}>支持 .xlsx / .xls 格式</p>
              </label>
            </div>
            <button
              onClick={generateBillTemplate}
              style={{ padding: '8px 16px', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '6px', fontSize: '14px', cursor: 'pointer' }}
            >
              📋 生成标准账单模板
            </button>
          </div>
        </div>
      </div>

      {/* 操作日志区域 */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', margin: '0 0 16px 0', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>📜</span> 操作日志
        </h3>
        
        <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <select
            value={selectedLogFilter}
            onChange={(e) => setSelectedLogFilter(e.target.value)}
            style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '12px' }}
          >
            <option value="all">所有操作</option>
            <option value="导出">导出操作</option>
            <option value="导入">导入操作</option>
            <option value="计算器">计算器使用</option>
            <option value="流水号">生成流水号</option>
            <option value="凭证">上传凭证</option>
          </select>
          <button 
            onClick={loadOperationLogs}
            style={{ padding: '4px 8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}
          >
            刷新日志
          </button>
        </div>
        
        <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
          {operationLogs.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8' }}>暂无操作日志</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc' }}>
                  <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #e2e8f0', width: '15%' }}>操作人</th>
                  <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #e2e8f0', width: '15%' }}>操作类型</th>
                  <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #e2e8f0', width: '40%' }}>操作详情</th>
                  <th style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid #e2e8f0', width: '30%' }}>操作时间</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px', color: '#475569' }}>{log.operator || '-'}</td>
                    <td style={{ padding: '8px', color: '#3b82f6' }}>{log.operation || '-'}</td>
                    <td style={{ padding: '8px', color: '#64748b' }}>{log.details || '-'}</td>
                    <td style={{ padding: '8px', color: '#94a3b8', fontSize: '12px' }}>
                      {log.operation_time ? dayjs(log.operation_time).format('YYYY-MM-DD HH:mm:ss') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}