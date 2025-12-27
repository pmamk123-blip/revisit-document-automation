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

    const handleDelete = async (id, name) => {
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
                <h1 className="page-title">병원 관리</h1>
                <p className="page-subtitle">도입 중인 병원을 관리하세요</p>
            </header>

            {/* Toolbar */}
            <div className="card mb-lg">
                <div style={{ display: 'flex', gap: 'var(--spacing-md)', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                        type="text"
                        className="form-input"
                        placeholder="🔍 병원명 검색..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ flex: 1, minWidth: '200px' }}
                    />
                    <select
                        className="form-select"
                        value={filterStage}
                        onChange={(e) => setFilterStage(e.target.value)}
                        style={{ width: 'auto', minWidth: '150px' }}
                    >
                        <option value="">전체 단계</option>
                        {Object.entries(stageLabels).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        ➕ 새 병원 등록
                    </button>
                </div>
            </div>

            {/* Hospital Table */}
            {filteredHospitals.length > 0 ? (
                <div className="card">
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>병원명</th>
                                    <th>담당 CX</th>
                                    <th>개원 상태</th>
                                    <th>도입 단계</th>
                                    <th>서류 상태</th>
                                    <th>계약 상태</th>
                                    <th>등록일</th>
                                    <th>작업</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredHospitals.map(hospital => (
                                    <tr key={hospital.id}>
                                        <td>
                                            <Link
                                                to={`/hospitals/${hospital.id}`}
                                                style={{ color: 'var(--color-primary-light)', textDecoration: 'none', fontWeight: 500 }}
                                            >
                                                {hospital.name}
                                            </Link>
                                        </td>
                                        <td>{hospital.cx_manager || '-'}</td>
                                        <td>
                                            <span className={`badge ${hospital.opening_status === 'operating' ? 'badge-complete' : 'badge-collecting'}`}>
                                                {hospital.opening_status === 'operating' ? '운영 중' : '개원 예정'}
                                            </span>
                                        </td>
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
                                        <td className="text-sm text-muted">
                                            {new Date(hospital.created_at).toLocaleDateString('ko-KR')}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
                                                <Link to={`/hospitals/${hospital.id}`} className="btn btn-secondary btn-sm">
                                                    상세
                                                </Link>
                                                <button
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => handleDelete(hospital.id, hospital.name)}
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
                </div>
            ) : (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🏥</div>
                        <p className="empty-state-text">
                            {searchTerm || filterStage ? '검색 결과가 없습니다' : '등록된 병원이 없습니다'}
                        </p>
                        {!searchTerm && !filterStage && (
                            <button className="btn btn-primary mt-md" onClick={() => setShowModal(true)}>
                                첫 번째 병원 등록하기
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Create Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">새 병원 등록</h3>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">병원명 *</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="예: 리비짓의원"
                                        value={newHospital.name}
                                        onChange={(e) => setNewHospital({ ...newHospital, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">담당 CX</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="담당자 이름"
                                        value={newHospital.cx_manager}
                                        onChange={(e) => setNewHospital({ ...newHospital, cx_manager: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">개원 상태</label>
                                    <select
                                        className="form-select"
                                        value={newHospital.opening_status}
                                        onChange={(e) => setNewHospital({ ...newHospital, opening_status: e.target.value })}
                                    >
                                        <option value="operating">운영 중</option>
                                        <option value="upcoming">개원 예정</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">메모</label>
                                    <textarea
                                        className="form-textarea"
                                        placeholder="추가 메모 (선택)"
                                        value={newHospital.notes}
                                        onChange={(e) => setNewHospital({ ...newHospital, notes: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                                    취소
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    등록하기
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default HospitalList;
