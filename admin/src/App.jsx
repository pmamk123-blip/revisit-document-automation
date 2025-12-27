import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import HospitalList from './pages/HospitalList';
import HospitalDetail from './pages/HospitalDetail';

function App() {
    return (
        <BrowserRouter>
            <div className="app-container">
                {/* Sidebar */}
                <aside className="sidebar">
                    <div className="logo">
                        <div className="logo-icon">🏥</div>
                        <span className="logo-text">리비짓 관리</span>
                    </div>

                    <nav>
                        <ul className="nav-menu">
                            <li className="nav-item">
                                <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
                                    <span className="nav-icon">📊</span>
                                    <span>대시보드</span>
                                </NavLink>
                            </li>
                            <li className="nav-item">
                                <NavLink to="/hospitals" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                                    <span className="nav-icon">🏢</span>
                                    <span>병원 관리</span>
                                </NavLink>
                            </li>
                        </ul>
                    </nav>
                </aside>

                {/* Main Content */}
                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/hospitals" element={<HospitalList />} />
                        <Route path="/hospitals/:id" element={<HospitalDetail />} />
                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    );
}

export default App;
