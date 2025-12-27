import { BrowserRouter, Routes, Route } from 'react-router-dom';
import SubmitPage from './pages/SubmitPage';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/submit/:hospitalId" element={<SubmitPage />} />
                <Route path="*" element={
                    <div className="page-wrapper">
                        <section className="hero-section">
                            <div className="hero-content">
                                <div className="hero-icon">📄</div>
                                <h1 className="hero-title">리비짓 서류 제출</h1>
                                <p className="hero-subtitle">
                                    병원 전용 링크를 통해 접속해주세요
                                </p>
                            </div>
                        </section>
                        <main className="main-content">
                            <div className="card" style={{ textAlign: 'center' }}>
                                <div className="error-icon">🔗</div>
                                <h2 style={{ marginBottom: '0.5rem' }}>잘못된 접근입니다</h2>
                                <p style={{ color: 'var(--color-text-secondary)' }}>
                                    담당자로부터 받은 전용 링크를 통해 접속해주세요.
                                </p>
                            </div>
                        </main>
                    </div>
                } />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
