// 必须导入globals.css，否则Tailwind样式不会生效
import '@/styles/globals.css'

export default function App({ Component, pageProps }) {
  return <Component {...pageProps} />
}