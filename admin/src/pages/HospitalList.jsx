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

const getBadgeClass = (status) => {
    switch (status) {
        case 'decision': return 'badge-decision';
        case 'collecting': return 'badge-collecting';
        case 'completed': return 'badge-completed';
        case 'contracting': return 'badge-contracting';

        case 'operating': return 'badge-operating';
        case 'upcoming': return 'badge-upcoming';

        case 'complete': return 'badge-complete';
        case 'partial': return 'badge-partial';
        case 'none': return 'badge status-gray';

        case 'signed': return 'badge-signed';
        case 'sent': return 'badge-contracting';
        case 'not_sent': return 'badge status-gray';

        default: return 'badge status-gray';
    }
};

function HospitalList() {
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStage, setFilterStage] = useState('');
    const [newHospital, setNewHospital] = useState({
        name: '',
        cx_manager: '',
        opening_status: 'operating',
        notes: ''
    });

    useEffect(() => {
        fetchHospitals();
    }, []);

    const fetchHospitals = async () => {
        try {
            const res = await fetch('/api/hospitals');
            const data = await res.json();
            setHospitals(data);
        } catch (error) {
            console.error('Error fetching hospitals:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/hospitals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newHospital)
            });

            if (res.ok) {
                setShowModal(false);
                setNewHospital({ name: '', cx_manager: '', opening_status: 'operating', notes: '' });
                fetchHospitals();
            }
        } catch (error) {
            console.error('Error creating hospital:', error);
        }
    };

    const handleDelete = async (e, id, name) => {
        e.stopPropagation();
        if (!confirm(`"${name}" 병원을 삭제하시겠습니까?`)) return;

        try {
            const res = await fetch(`/api/hospitals/${id}`, { method: 'DELETE' });
            if (res.ok) {
                fetchHospitals();
            }
        } catch (error) {
            console.error('Error deleting hospital:', error);
        }
    };

    const filteredHospitals = hospitals.filter(h => {
        const matchesSearch = h.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStage = !filterStage || h.adoption_stage === filterStage;
        return matchesSearch && matchesStage;
    });

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;

    return (
        <div>
            <div className="flex-between" style={{ marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>병원 관리</h1>
                    <p style={{ color: 'var(--color-text-secondary)' }}>전체 병원 목록 및 관리</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                    새 병원 등록
                </button>
            </div>

            {/* Toolbar */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                <input
                    type="text"
                    className="input"
                    placeholder="병원명 검색..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ maxWidth: '300px' }}
                />
                <select
                    className="select"
                    value={filterStage}
                    onChange={(e) => setFilterStage(e.target.value)}
                    style={{ width: '160px' }}
                >
                    <option value="">전체 단계</option>
                    {Object.entries(stageLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                    ))}
                </select>
            </div>

            {/* Hospital Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {filteredHospitals.length > 0 ? (
                    <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
                        <table style={{ width: '100%' }}>
                            <thead>
                                <tr>
                                    <th>병원명</th>
                                    <th>담당 CX</th>
                                    <th>개원 상태</th>
                                    <th>도입 단계</th>
                                    <th>서류 상태</th>
                                    <th>계약 상태</th>
                                    <th>등록일</th>
                                    <th style={{ textAlign: 'right' }}>관리</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredHospitals.map(hospital => (
                                    <tr key={hospital.id}>
                                        <td>
                                            <Link
                                                to={`/hospitals/${hospital.id}`}
                                                style={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}
                                            >
                                                {hospital.name}
                                            </Link>
                                        </td>
                                        <td>{hospital.cx_manager || '-'}</td>
                                        <td>
                                            <span className={`badge ${getBadgeClass(hospital.opening_status)}`}>
                                                {hospital.opening_status === 'operating' ? '운영 중' : '개원 예정'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge ${getBadgeClass(hospital.adoption_stage)}`}>
                                                {stageLabels[hospital.adoption_stage] || hospital.adoption_stage}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge ${getBadgeClass(hospital.document_status)}`}>
                                                {documentLabels[hospital.document_status] || hospital.document_status}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge ${getBadgeClass(hospital.contract_status)}`}>
                                                {contractLabels[hospital.contract_status] || hospital.contract_status}
                                            </span>
                                        </td>
                                        <td className="text-muted text-sm">
                                            {new Date(hospital.created_at).toLocaleDateString('ko-KR')}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <Link to={`/hospitals/${hospital.id}`} className="btn btn-secondary" style={{ height: '32px', padding: '0 12px', fontSize: '0.8rem' }}>
                                                    상세
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost"
                                                    style={{ height: '32px', padding: '0 12px', fontSize: '0.8rem', color: '#ef4444' }}
                                                    onClick={(e) => handleDelete(e, hospital.id, hospital.name)}
                                                >
                                                    삭제
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '16px' }}>🏥</div>
                        <p>등록된 병원이 없습니다.</p>
                    </div>
                )}
            </div>

            {/* Create Modal (Inline Styles) */}
            {showModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, backdropFilter: 'blur(4px)'
                }} onClick={() => setShowModal(false)}>
                    <div style={{
                        backgroundColor: 'white', borderRadius: '24px', padding: '40px', width: '100%', maxWidth: '600px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                    }} onClick={e => e.stopPropagation()}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '24px' }}>새 병원 등록</h3>
                        <form onSubmit={handleCreate}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>병원명 *</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="예: 리비짓의원"
                                    value={newHospital.name}
                                    onChange={(e) => setNewHospital({ ...newHospital, name: e.target.value })}
                                    required
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>담당 CX</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="담당자 이름"
                                    value={newHospital.cx_manager}
                                    onChange={(e) => setNewHospital({ ...newHospital, cx_manager: e.target.value })}
                                    style={{ width: '100%' }}
                                />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>개원 상태</label>
                                <select
                                    className="select"
                                    value={newHospital.opening_status}
                                    onChange={(e) => setNewHospital({ ...newHospital, opening_status: e.target.value })}
                                    style={{ width: '100%' }}
                                >
                                    <option value="operating">운영 중</option>
                                    <option value="upcoming">개원 예정</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>메모</label>
                                <textarea
                                    className="input"
                                    style={{ height: '100px', padding: '12px', borderRadius: '12px', width: '100%' }}
                                    placeholder="추가 메모"
                                    value={newHospital.notes}
                                    onChange={(e) => setNewHospital({ ...newHospital, notes: e.target.value })}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>취소</button>
                                <button type="submit" className="btn btn-primary">등록하기</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default HospitalList;
