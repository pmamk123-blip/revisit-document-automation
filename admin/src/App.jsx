import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HospitalList from './pages/HospitalList';
import HospitalDetail from './pages/HospitalDetail';
import Login from './pages/Login';
import Users from './pages/Users';
import Profile from './pages/Profile';
import AuditLogs from './pages/AuditLogs';
import NotificationBell from './components/NotificationBell';
import { AuthProvider, useAuth } from './context/AuthContext';

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', marginTop: '50px' }}>Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children;
}

function Layout() {
    const { user, logout } = useAuth();

    return (
        <div className="app-container">
            {/* Header (Top Navigation) */}
            <header className="header">
                <div className="header-content">
                    <NavLink to="/" className="logo">
                        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="logo_gradient" x1="16" y1="0" x2="16" y2="32" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#60A5FA" />
                                    <stop offset="1" stopColor="#2563EB" />
                                </linearGradient>
                                <filter id="shadow_soft" x="-4" y="-4" width="40" height="40" filterUnits="userSpaceOnUse">
                                    <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#1D4ED8" floodOpacity="0.3" />
                                </filter>
                            </defs>
                            {/* Base BG with Gradient & Shadow */}
                            <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#logo_gradient)" />

                            {/* White Cross */}
                            <path d="M13 8h6v6h6v6h-6v6h-6v-6h-6v-6h6v-6z" fill="white" fillOpacity="0.9" />

                            {/* Shield with Checkmark */}
                            <g filter="url(#shadow_soft)">
                                <path d="M21.5 14C21.5 14 26 15.5 26 20C26 24.5 21.5 27 21.5 27C21.5 27 17 24.5 17 20C17 15.5 21.5 14 21.5 14Z" fill="#3B82F6" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                                <path d="M19.5 20.5L21 22L24 19" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </g>
                        </svg>
                        <span>리비짓 서류 관리</span>
                    </NavLink>

                    <nav className="nav-menu flex-gap-4">
                        <NavLink
                            to="/"
                            className={({ isActive }) => isActive ? 'btn btn-primary' : 'btn btn-ghost'}
                            end
                        >
                            대시보드
                        </NavLink>
                        <NavLink
                            to="/hospitals"
                            className={({ isActive }) => isActive ? 'btn btn-primary' : 'btn btn-ghost'}
                        >
                            병원 관리
                        </NavLink>
                        {user?.role === 'master' && (
                            <NavLink
                                to="/users"
                                className={({ isActive }) => isActive ? 'btn btn-primary' : 'btn btn-ghost'}
                            >
                                사용자 관리
                            </NavLink>
                        )}
                        {user?.role === 'master' && (
                            <NavLink
                                to="/audit-logs"
                                className={({ isActive }) => isActive ? 'btn btn-primary' : 'btn btn-ghost'}
                            >
                                운영 로그
                            </NavLink>
                        )}
                    </nav>

                    {/* User Profile / Logout */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <NotificationBell />
                        <NavLink to="/profile" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#E5E7EB', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#4B5563', fontWeight: 'bold' }}>
                                {user?.name.charAt(0)}
                            </div>
                            <span style={{ fontSize: '0.9rem', color: '#4B5563' }}>{user?.name}</span>
                        </NavLink>
                        <button onClick={logout} className="btn btn-ghost" style={{ padding: '0 8px', fontSize: '0.9rem', color: '#DC2626' }}>
                            로그아웃
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="main-content">
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/hospitals" element={<HospitalList />} />
                    <Route path="/hospitals/:id" element={<HospitalDetail />} />
                    <Route path="/users" element={<Users />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/audit-logs" element={<AuditLogs />} />
                </Routes>
            </main>
        </div >
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/*" element={
                        <ProtectedRoute>
                            <Layout />
                        </ProtectedRoute>
                    } />
                </Routes>
            </BrowserRouter >
        </AuthProvider>
    );
}

export default App;
