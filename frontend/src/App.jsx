import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import { ALL_PAGES } from './data/pages.js'
import Chat from './pages/Chat.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import Home from './pages/Home.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'

/** Pages that are ready. The rest of the menu shows ComingSoon. */
const READY = { '/dashboard': <Home />, '/chat': <Chat /> }

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route element={<AppLayout />}>
        {ALL_PAGES.map(({ path }) => (
          <Route key={path} path={path} element={READY[path] ?? <ComingSoon />} />
        ))}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
