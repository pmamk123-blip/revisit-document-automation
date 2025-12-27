import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    collecting: '서류 수집 중',
    completed: '서류 완료',
    contracting: '계약 진행 중'
};

const documentLabels = {
    none: '미제출',
    partial: '일부 제출',
    complete: '완료'
};

const contractLabels = {
    not_sent: '미전달',
    sent: '전달 완료',
    signed: '날인 완료'
};

function Dashboard() {
    const [stats, setStats] = useState(null);
    const [recentHospitals, setRecentHospitals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [statsRes, hospitalsRes] = await Promise.all([
                fetch('/api/hospitals/stats'),
                fetch('/api/hospitals')
            ]);

            const statsData = await statsRes.json();
            const hospitalsData = await hospitalsRes.json();

            setStats(statsData);
            setRecentHospitals(hospitalsData.slice(0, 5));
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div>
            <header className="page-header">
                <h1 className="page-title">대시보드</h1>
                <p className="page-subtitle">리비짓 도입 현황을 한눈에 확인하세요</p>
            </header>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{stats?.total || 0}</div>
                    <div className="stat-label">전체 병원</div>
                </div>
                <div className="stat-card info">
                    <div className="stat-value">{stats?.byStage?.collecting || 0}</div>
                    <div className="stat-label">서류 수집 중</div>
                </div>
                <div className="stat-card success">
                    <div className="stat-value">{stats?.byDocumentStatus?.complete || 0}</div>
                    <div className="stat-label">서류 완료</div>
                </div>
                <div className="stat-card warning">
                    <div className="stat-value">{stats?.byContractStatus?.signed || 0}</div>
                    <div className="stat-label">계약 완료</div>
                </div>
            </div>

            {/* Stage Overview */}
            <div className="card mb-lg">
                <div className="card-header">
                    <h3 className="card-title">도입 단계별 현황</h3>
                </div>
                <div className="stats-grid">
                    {Object.entries(stageLabels).map(([key, label]) => (
                        <div key={key} className="stat-card">
                            <div className="stat-value">{stats?.byStage?.[key] || 0}</div>
                            <div className="stat-label">{label}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Document Status */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📄 서류 제출 현황</h3>
                    </div>
                    <div className="stats-grid">
                        {Object.entries(documentLabels).map(([key, label]) => (
                            <div key={key} className="stat-card">
                                <div className="stat-value">{stats?.byDocumentStatus?.[key] || 0}</div>
                                <div className="stat-label">{label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📋 계약 현황</h3>
                    </div>
                    <div className="stats-grid">
                        {Object.entries(contractLabels).map(([key, label]) => (
                            <div key={key} className="stat-card">
                                <div className="stat-value">{stats?.byContractStatus?.[key] || 0}</div>
                                <div className="stat-label">{label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Hospitals */}
            <div className="card mt-lg">
                <div className="card-header">
                    <h3 className="card-title">🏥 최근 등록 병원</h3>
                    <Link to="/hospitals" className="btn btn-secondary btn-sm">
                        전체 보기 →
                    </Link>
                </div>

                {recentHospitals.length > 0 ? (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>병원명</th>
                                    <th>담당자</th>
                                    <th>도입 단계</th>
                                    <th>서류 상태</th>
                                    <th>계약 상태</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentHospitals.map(hospital => (
                                    <tr key={hospital.id}>
                                        <td>
                                            <Link to={`/hospitals/${hospital.id}`} style={{ color: 'var(--color-primary-light)', textDecoration: 'none' }}>
                                                {hospital.name}
                                            </Link>
                                        </td>
                                        <td>{hospital.cx_manager || '-'}</td>
                                        <td>
                                            <span className={`badge badge-${hospital.adoption_stage}`}>
                                                {stageLabels[hospital.adoption_stage] || hospital.adoption_stage}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge badge-${hospital.document_status}`}>
                                                {documentLabels[hospital.document_status] || hospital.document_status}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge badge-${hospital.contract_status}`}>
                                                {contractLabels[hospital.contract_status] || hospital.contract_status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">🏥</div>
                        <p className="empty-state-text">등록된 병원이 없습니다</p>
                        <Link to="/hospitals" className="btn btn-primary mt-md">
                            병원 등록하기
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Dashboard;
