import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const actionLabels = {
    CREATE: '생성',
    UPDATE: '수정',
    DELETE: '삭제',
    UPLOAD: '업로드'
};

const entityLabels = {
    hospital: '병원',
    document: '서류',
    user: '사용자'
};

function AuditLogs() {
    const { user } = useAuth();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterAction, setFilterAction] = useState('');
    const [filterEntity, setFilterEntity] = useState('');
    const [selectedLog, setSelectedLog] = useState(null);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    useEffect(() => {
        fetchLogs();
    }, [filterAction, filterEntity, startDate, endDate]);

    const fetchLogs = async () => {
        try {
            let url = '/api/audit-logs?limit=500';
            if (filterAction) url += `&action=${filterAction}`;
            if (filterEntity) url += `&entity_type=${filterEntity}`;

            const res = await fetch(url);
            if (res.ok) {
                let data = await res.json();

                // 날짜 범위 필터 적용 (클라이언트 사이드)
                if (startDate) {
                    const start = new Date(startDate);
                    start.setHours(0, 0, 0, 0);
                    data = data.filter(log => new Date(log.created_at) >= start);
                }
                if (endDate) {
                    const end = new Date(endDate);
                    end.setHours(23, 59, 59, 999);
                    data = data.filter(log => new Date(log.created_at) <= end);
                }

                setLogs(data);
            }
        } catch (error) {
            console.error('감사 로그 조회 실패:', error);
        } finally {
            setLoading(false);
        }
    };

    const getActionBadgeStyle = (action) => {
        switch (action) {
            case 'CREATE': return { backgroundColor: '#D1FAE5', color: '#065F46' };
            case 'UPDATE': return { backgroundColor: '#DBEAFE', color: '#1E40AF' };
            case 'DELETE': return { backgroundColor: '#FEE2E2', color: '#DC2626' };
            case 'UPLOAD': return { backgroundColor: '#EDE9FE', color: '#5B21B6' };
            default: return { backgroundColor: '#F3F4F6', color: '#6B7280' };
        }
    };

    const handleDeleteAll = async () => {
        try {
            const res = await fetch('/api/audit-logs/all', {
                method: 'DELETE',
                credentials: 'include'
            });
            if (res.ok) {
                setLogs([]);
                setShowDeleteConfirm(false);
                alert('모든 운영 로그가 삭제되었습니다.');
            } else {
                alert('삭제 실패. 권한을 확인해주세요.');
            }
        } catch (error) {
            console.error('로그 삭제 실패:', error);
            alert('삭제 중 오류가 발생했습니다.');
        }
    };



    const clearFilters = () => {
        setFilterAction('');
        setFilterEntity('');
        setStartDate('');
        setEndDate('');
    };

    const hasActiveFilters = filterAction || filterEntity || startDate || endDate;

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>로딩 중...</div>;

    return (
        <div>
            <div className="flex-between" style={{ marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>운영 로그</h1>
                    <h3 className="text-lg font-semibold">시스템 활동 기록</h3>
                </div>
                {user?.role === 'master' && (
                    <button
                        className="btn"
                        onClick={() => setShowDeleteConfirm(true)}
                        style={{ backgroundColor: '#DC2626', color: 'white' }}
                    >
                        🗑️ 전체 삭제
                    </button>
                )}
            </div>

            {/* 필터 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '16px', alignItems: 'center' }}>
                <select
                    className="select"
                    value={filterAction}
                    onChange={(e) => setFilterAction(e.target.value)}
                    style={{ width: '150px' }}
                >
                    <option value="">동작 (전체)</option>
                    {Object.entries(actionLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                    ))}
                </select>
                <select
                    className="select"
                    value={filterEntity}
                    onChange={(e) => setFilterEntity(e.target.value)}
                    style={{ width: '150px' }}
                >
                    <option value="">대상 (전체)</option>
                    {Object.entries(entityLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                    ))}
                </select>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#6B7280', fontSize: '0.875rem' }}>기간:</span>
                    <input
                        type="date"
                        className="input"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        style={{ width: '150px', height: '40px' }}
                    />
                    <span style={{ color: '#6B7280' }}>~</span>
                    <input
                        type="date"
                        className="input"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        style={{ width: '150px', height: '40px' }}
                    />
                </div>

                {hasActiveFilters && (
                    <button
                        className="btn btn-ghost"
                        onClick={clearFilters}
                    >
                        필터 초기화
                    </button>
                )}

                <span style={{ color: '#6B7280', fontSize: '0.875rem', marginLeft: 'auto' }}>
                    총 {logs.length}건
                </span>
            </div>

            {/* 로그 목록 */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {logs.length > 0 ? (
                    <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                        <table style={{ width: '100%' }}>
                            <thead>
                                <tr>
                                    <th>시간</th>
                                    <th>아이디</th>
                                    <th>동작</th>
                                    <th>대상</th>
                                    <th>병원명</th>
                                    <th>상세</th>
                                    <th style={{ width: '50px', textAlign: 'center' }}>보기</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map(log => (
                                    <tr key={log.id}>
                                        <td className="text-muted text-sm" style={{ whiteSpace: 'nowrap' }}>
                                            {new Date(log.created_at).toLocaleString('ko-KR')}
                                        </td>
                                        <td>{log.user_name || '-'}</td>
                                        <td>
                                            <span style={{
                                                ...getActionBadgeStyle(log.action),
                                                padding: '4px 10px',
                                                borderRadius: '12px',
                                                fontSize: '0.75rem',
                                                fontWeight: 500
                                            }}>
                                                {actionLabels[log.action] || log.action}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="text-muted">
                                                {entityLabels[log.entity_type] || log.entity_type}
                                            </span>
                                        </td>
                                        <td style={{ fontWeight: 500 }}>{log.entity_name || '-'}</td>
                                        <td className="text-sm text-muted">{log.details || '-'}</td>
                                        <td style={{ textAlign: 'center' }}>
                                            <button
                                                onClick={() => setSelectedLog(log)}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    cursor: 'pointer',
                                                    opacity: 0.5,
                                                    padding: '4px'
                                                }}
                                                title="상세 보기"
                                            >
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                                    <circle cx="12" cy="12" r="3"></circle>
                                                </svg>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '16px' }}>📋</div>
                        <p>기록된 활동이 없습니다.</p>
                    </div>
                )}
            </div>

            {/* 상세 보기 모달 */}
            {selectedLog && (
                <DetailModal
                    log={selectedLog}
                    onClose={() => setSelectedLog(null)}
                    actionLabels={actionLabels}
                    entityLabels={entityLabels}
                />
            )}

            {/* 삭제 확인 모달 */}
            {showDeleteConfirm && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        backgroundColor: 'white',
                        padding: '24px',
                        borderRadius: '12px',
                        width: '100%',
                        maxWidth: '400px',
                        textAlign: 'center'
                    }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '16px' }}>⚠️ 전체 삭제 확인</h3>
                        <p style={{ color: '#6B7280', marginBottom: '24px' }}>
                            모든 운영 로그가 영구적으로 삭제됩니다.<br />
                            이 작업은 되돌릴 수 없습니다.
                        </p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <button
                                className="btn"
                                onClick={() => setShowDeleteConfirm(false)}
                                style={{ backgroundColor: '#E5E7EB', color: '#374151' }}
                            >
                                취소
                            </button>
                            <button
                                className="btn"
                                onClick={handleDeleteAll}
                                style={{ backgroundColor: '#DC2626', color: 'white' }}
                            >
                                삭제
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// 상세 보기 모달 컴포넌트
function DetailModal({ log, onClose, actionLabels, entityLabels }) {
    if (!log) return null;

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
        }}>
            <div style={{
                backgroundColor: 'white',
                padding: '24px',
                borderRadius: '12px',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '80vh',
                overflow: 'auto'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>📝 운영 로그 상세</h2>
                    <button
                        onClick={onClose}
                        style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', opacity: 0.6 }}
                    >
                        ×
                    </button>
                </div>

                <div style={{ display: 'grid', gap: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '8px', alignItems: 'start' }}>
                        <span style={{ color: '#6B7280', fontWeight: 500 }}>시간</span>
                        <span>{new Date(log.created_at).toLocaleString('ko-KR')}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>아이디</span>
                        <span>{log.user_name || 'System'}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>동작</span>
                        <span>{actionLabels[log.action] || log.action}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>대상 유형</span>
                        <span>{entityLabels[log.entity_type] || log.entity_type}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>대상 ID</span>
                        <span style={{ fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>{log.entity_id}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>병원명</span>
                        <span style={{ fontWeight: 500 }}>{log.entity_name || '-'}</span>

                        <span style={{ color: '#6B7280', fontWeight: 500 }}>상세 정보</span>
                        <span>{log.details || '-'}</span>
                    </div>
                </div>

                <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        onClick={onClose}
                        style={{
                            padding: '10px 24px',
                            backgroundColor: '#E5E7EB',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '1rem'
                        }}
                    >
                        닫기
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AuditLogs;
