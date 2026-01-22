import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    completed: '서류 완료'
};



const getBadgeClass = (status) => {
    switch (status) {
        case 'decision': return 'badge-decision';
        case 'completed': return 'badge-completed';
        default: return 'status-gray';
    }
};

function Dashboard() {
    const [stats, setStats] = useState(null);
    const [recentHospitals, setRecentHospitals] = useState([]);
    const [upcomingReminders, setUpcomingReminders] = useState([]);
    const [overdueHospitals, setOverdueHospitals] = useState([]);
    const [overdueDays, setOverdueDays] = useState(7);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        fetchOverdue();
    }, [overdueDays]);

    const fetchData = async () => {
        try {
            const [statsRes, hospitalsRes, remindersRes, overdueRes] = await Promise.all([
                fetch('/api/hospitals/stats'),
                fetch('/api/hospitals'),
                fetch('/api/hospitals/reminders/upcoming'),
                fetch(`/api/hospitals/overdue/documents?days=${overdueDays}`)
            ]);

            const statsData = await statsRes.json();
            const hospitalsData = await hospitalsRes.json();
            const remindersData = await remindersRes.json();
            const overdueData = await overdueRes.json();

            setStats(statsData);
            setRecentHospitals(hospitalsData.slice(0, 5));
            setUpcomingReminders(remindersData);
            setOverdueHospitals(overdueData);
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchOverdue = async () => {
        try {
            const res = await fetch(`/api/hospitals/overdue/documents?days=${overdueDays}`);
            const data = await res.json();
            setOverdueHospitals(data);
        } catch (error) {
            console.error('Error fetching overdue:', error);
        }
    };

    const handleNoteChange = async (hospitalId, newNotes) => {
        // Optimistic update
        setRecentHospitals(prev => prev.map(h =>
            h.id === hospitalId ? { ...h, notes: newNotes } : h
        ));
    };

    const handleNoteSave = async (hospitalId, notes) => {
        try {
            await fetch(`/api/hospitals/${hospitalId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ notes })
            });
        } catch (error) {
            console.error('Error updating notes:', error);
        }
    };

    const isToday = (dateStr) => {
        const today = new Date().toISOString().slice(0, 10);
        return dateStr === today;
    };

    if (loading) {
        return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
    }

    return (
        <div>
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>대시보드</h1>
                <h3 className="text-lg font-semibold">리비짓 도입 서류 현황</h3>
            </div>

            {/* Key Metrics - Clean & Bold */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>전체 병원</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1 }}>{stats?.total || 0}</div>
                </div>

                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>이번달 신규</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: '#2563EB', lineHeight: 1 }}>{stats?.newThisMonth || 0}</div>
                </div>

                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>서류 완료</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: '#059669', lineHeight: 1 }}>{stats?.byDocumentStatus?.complete || 0}</div>
                </div>

                <div className="card stat-card-clean" style={{ marginBottom: 0, alignItems: 'flex-start', padding: '32px' }}>
                    <div className="text-muted text-sm font-semibold" style={{ marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>서류 제출률</div>
                    <div style={{ fontSize: '3rem', fontWeight: 700, color: '#111827', lineHeight: 1 }}>
                        {stats?.total > 0 ? Math.round((stats?.byDocumentStatus?.complete || 0) / stats.total * 100) : 0}
                        <span style={{ fontSize: '0.5em', marginLeft: '2px', verticalAlign: 'baseline' }}>%</span>
                    </div>
                </div>
            </div>

            {/* Reminders Section */}
            {upcomingReminders.length > 0 && (
                <div style={{ marginBottom: '32px' }}>
                    <h3 className="text-lg font-semibold mb-4">📅 예정된 리마인더</h3>
                    <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                        {upcomingReminders.map((hospital, i) => (
                            <div key={hospital.id} style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '16px 24px',
                                borderBottom: i < upcomingReminders.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
                                backgroundColor: isToday(hospital.reminder_date) ? '#FEF3C7' : 'transparent'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    {isToday(hospital.reminder_date) && (
                                        <span style={{ fontSize: '1.2rem' }}>🔔</span>
                                    )}
                                    <Link to={`/hospitals/${hospital.id}`} style={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}>
                                        {hospital.name}
                                    </Link>
                                    <span className={`badge ${getBadgeClass(hospital.adoption_stage)}`} style={{ fontSize: '0.75rem' }}>
                                        {stageLabels[hospital.adoption_stage]}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <span className="text-muted text-sm">{hospital.cx_manager || '-'}</span>
                                    <span style={{
                                        fontWeight: isToday(hospital.reminder_date) ? 700 : 500,
                                        color: isToday(hospital.reminder_date) ? '#B45309' : '#6B7280'
                                    }}>
                                        {isToday(hospital.reminder_date) ? '오늘' : hospital.reminder_date}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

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
                                            <td style={{ minWidth: '200px' }}>
                                                <input
                                                    type="text"
                                                    className="input"
                                                    value={hospital.notes || ''}
                                                    placeholder="메모 입력..."
                                                    onChange={(e) => handleNoteChange(hospital.id, e.target.value)}
                                                    onBlur={(e) => handleNoteSave(hospital.id, e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    style={{
                                                        padding: '6px 10px',
                                                        fontSize: '0.85rem',
                                                        border: '1px solid transparent',
                                                        backgroundColor: 'transparent',
                                                        width: '100%',
                                                        borderRadius: '6px'
                                                    }}
                                                    onFocus={(e) => e.target.style.border = '1px solid #e5e7eb'}
                                                />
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

                    {/* 서류 미제출 경과 알림 - 단계별 현황 아래 */}
                    <div style={{ marginTop: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 className="text-lg font-semibold">⚠️ 서류 미제출 경과</h3>
                            <select
                                value={overdueDays}
                                onChange={(e) => setOverdueDays(Number(e.target.value))}
                                style={{
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #E5E7EB',
                                    fontSize: '0.8rem',
                                    color: '#374151',
                                    cursor: 'pointer'
                                }}
                            >
                                <option value={3}>3일 이상</option>
                                <option value={5}>5일 이상</option>
                                <option value={7}>7일 이상</option>
                                <option value={14}>14일 이상</option>
                                <option value={30}>30일 이상</option>
                            </select>
                        </div>
                        {overdueHospitals.length > 0 ? (
                            <div className="card" style={{ padding: '12px 16px', backgroundColor: 'white', maxHeight: '200px', overflowY: 'auto' }}>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {overdueHospitals.map(hospital => (
                                        <Link
                                            key={hospital.id}
                                            to={`/hospitals/${hospital.id}`}
                                            style={{
                                                display: 'inline-block',
                                                padding: '6px 12px',
                                                backgroundColor: '#FEE2E2',
                                                borderRadius: '16px',
                                                fontSize: '0.8rem',
                                                fontWeight: 600,
                                                color: '#DC2626',
                                                textDecoration: 'none',
                                                whiteSpace: 'nowrap'
                                            }}
                                        >
                                            {hospital.name}({hospital.days_elapsed}일)
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="card" style={{ padding: '20px', textAlign: 'center', color: '#6B7280' }}>
                                {overdueDays}일 이상 경과한 미제출 병원이 없습니다.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
