import { HashRouter, Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import MyAvailability from './pages/MyAvailability';
import AdminHome from './pages/admin/AdminHome';

function Header() {
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="logo">C</span>
        <span>
          Cal Equestrian <span className="brand-sub">Lesson Scheduler</span>
        </span>
      </Link>
      <nav className="topnav">
        <NavLink to="/" end>
          My schedule
        </NavLink>
        <NavLink to="/admin">Admin</NavLink>
      </nav>
    </header>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<MyAvailability />} />
          <Route path="/admin/*" element={<AdminHome />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        Cal Equestrian Team, UC Berkeley · <a href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy Policy</a>
      </footer>
    </HashRouter>
  );
}
