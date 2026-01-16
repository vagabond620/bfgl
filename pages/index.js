import { useRouter } from 'next/router';
import { useEffect } from 'react';

export default function Home() {
  const router = useRouter();

  // 自动跳转到登录页
  useEffect(() => {
    router.push('/login');
  }, [router]);

  return <div>正在跳转到登录页...</div>;
}