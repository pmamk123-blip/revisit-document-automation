import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    completed: '서류 완료',
    contract_signed: '계약서 날인 완료'
};

const contractLabels = {
    not_sent: '미전달',
    sent: '전달 완료',
    signed: '날인 완료'
};



const getBadgeClass = (status) => {
    switch (status) {
        case 'decision': return 'badge-decision';
        case 'completed': return 'badge-completed';
        case 'contract_signed': return 'badge-completed';

        // Contract status
        case 'not_sent': return 'status-gray';
        case 'sent': return 'status-orange';
        case 'signed': return 'status-blue';

        default: return 'status-gray';
    }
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
        return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
    }

    return (
        <div>
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>대시보드</h1>
                <h3 className="text-lg font-semibold">리비짓 도입 및 운영 현황</h3>
            </div>

            {/* Key Metrics - Clean & Bold */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>전체 병원</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1 }}>{stats?.total || 0}</div>
                </div>

                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>서류 완료</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: '#059669', lineHeight: 1 }}>{stats?.byDocumentStatus?.complete || 0}</div>
                </div>
                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>계약 완료</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: '#2563EB', lineHeight: 1 }}>{stats?.byContractStatus?.signed || 0}</div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
                {/* Recent Hospitals Table */}
                <div>
                    <div className="flex-between mb-4">
                        <h3 className="text-lg font-semibold">최근 등록 병원</h3>
                        <Link to="/hospitals" className="btn btn-ghost" style={{ fontSize: '0.875rem' }}>
                            전체 보기 →
                        </Link>
                    </div>

                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                        <div className="table-container">
                            <table style={{ margin: 0 }}>
                                <thead>
                                    <tr>
                                        <th style={{ backgroundColor: '#fff' }}>병원명</th>
                                        <th style={{ backgroundColor: '#fff' }}>담당자</th>
                                        <th style={{ backgroundColor: '#fff' }}>상태</th>
                                        <th style={{ backgroundColor: '#fff' }}>등록일</th>
                                        <th style={{ backgroundColor: '#fff' }}>메모</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentHospitals.map(hospital => (
                                        <tr key={hospital.id}>
                                            <td>
                                                <Link to={`/hospitals/${hospital.id}`} style={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}>
                                                    {hospital.name}
                                                </Link>
                                            </td>
                                            <td>{hospital.cx_manager || '-'}</td>
                                            <td>
                                                <span className={`badge ${getBadgeClass(hospital.adoption_stage)}`}>
                                                    {stageLabels[hospital.adoption_stage]}
                                                </span>
                                            </td>
                                            <td className="text-muted text-sm">
                                                {new Date(hospital.created_at).toLocaleDateString('ko-KR')}
                                            </td>
                                            <td className="text-muted text-sm">
                                                {hospital.notes || '-'}
                                            </td>
                                        </tr>
                                    ))}
                                    {recentHospitals.length === 0 && (
                                        <tr>
                                            <td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>데이터가 없습니다.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Status Breakdown List */}
                <div>
                    <div className="flex-between mb-4">
                        <h3 className="text-lg font-semibold">단계별 현황</h3>
                        {/* Invisible spacer to align with 'View All' button */}
                        <div className="btn btn-ghost" style={{ fontSize: '0.875rem', visibility: 'hidden', height: '40px' }}>
                            전체 보기 →
                        </div>
                    </div>
                    <div className="card" style={{ padding: '0' }}>
                        {Object.entries(stageLabels).map(([key, label], i) => (
                            <div key={key} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '16px 24px',
                                borderBottom: i < Object.keys(stageLabels).length - 1 ? '1px solid var(--color-border-subtle)' : 'none'
                            }}>
                                <span className={stats?.byStage?.[key] > 0 ? 'font-medium' : 'text-muted'}>{label}</span>
                                <span className="font-semibold">{stats?.byStage?.[key] || 0}</span>
                            </div>
                        ))}
                    </div>

                    <h3 className="text-lg font-semibold mb-4 mt-8">계약 현황</h3>
                    <div className="card" style={{ padding: '0' }}>
                        {Object.entries(contractLabels).map(([key, label], i) => (
                            <div key={key} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '16px 24px',
                                borderBottom: i < Object.keys(contractLabels).length - 1 ? '1px solid var(--color-border-subtle)' : 'none'
                            }}>
                                <span className={stats?.byContractStatus?.[key] > 0 ? 'font-medium' : 'text-muted'}>{label}</span>
                                <span className="font-semibold">{stats?.byContractStatus?.[key] || 0}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
