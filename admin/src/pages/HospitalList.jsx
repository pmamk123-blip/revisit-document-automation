import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    completed: '서류 완료'
};

const documentLabels = {
    none: '미제출',
    partial: '일부 제출',
    complete: '완료'
};



const getBadgeClass = (status) => {
    switch (status) {
        case 'decision': return 'badge-decision';
        case 'completed': return 'badge-completed';
        case 'contracting': return 'badge-contracting';

        case 'operating': return 'badge-operating';
        case 'upcoming': return 'badge-upcoming';

        case 'complete': return 'badge-complete';
        case 'partial': return 'badge-partial';
        case 'none': return 'badge status-gray';



        default: return 'badge status-gray';
    }
};

function HospitalList() {
    const navigate = useNavigate();
    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterDocument, setFilterDocument] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [newHospital, setNewHospital] = useState({
        name: '',
        cx_manager: '황소명',
        opening_status: 'operating',
        notes: ''
    });
    const [filterReminder, setFilterReminder] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);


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
                setNewHospital({ name: '', cx_manager: '황소명', opening_status: 'operating', notes: '' });
                fetchHospitals();
            }
        } catch (error) {
            console.error('Error creating hospital:', error);
        }
    };

    const handleStatusChange = async (e, id, field) => {
        e.stopPropagation(); // Prevent row click
        const newValue = e.target.value;

        // Optimistic update
        setHospitals(prev => prev.map(h =>
            h.id === id ? { ...h, [field]: newValue } : h
        ));

        try {
            const res = await fetch(`/api/hospitals/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ [field]: newValue })
            });

            if (!res.ok) {
                throw new Error('Update failed');
            }
        } catch (err) {
            console.error(err);
            alert('상태 업데이트 중 오류가 발생했습니다.');
            fetchHospitals(); // Revert on error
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
        const matchesDocument = !filterDocument || h.document_status === filterDocument;

        // 날짜 필터 - 문자열 비교로 시간대 문제 해결
        const hospitalDateStr = h.created_at ? h.created_at.split('T')[0] : '';
        const matchesStartDate = !startDate || hospitalDateStr >= startDate;
        const matchesEndDate = !endDate || hospitalDateStr <= endDate;

        // 리마인더 필터
        const matchesReminder = !filterReminder || (h.reminder_date && h.reminder_date >= new Date().toISOString().slice(0, 10));

        return matchesSearch && matchesDocument && matchesStartDate && matchesEndDate && matchesReminder;
    });

    // 페이지네이션 계산
    const totalPages = Math.ceil(filteredHospitals.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedHospitals = filteredHospitals.slice(startIndex, startIndex + itemsPerPage);

    // 필터 변경 시 페이지 초기화
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterDocument, startDate, endDate, filterReminder, itemsPerPage]);

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;

    return (
        <div>
            <div className="flex-between" style={{ marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>병원 관리</h1>
                    <h3 className="text-lg font-semibold">전체 병원 목록 및 관리</h3>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        새 병원 등록
                    </button>
                </div>
            </div>

            {/* Toolbar */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                    type="text"
                    className="input"
                    placeholder="병원명 검색..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ maxWidth: '200px' }}
                />
                <select
                    className="select"
                    value={filterDocument}
                    onChange={(e) => setFilterDocument(e.target.value)}
                    style={{ width: '160px' }}
                >
                    <option value="">서류 상태 (전체)</option>
                    {Object.entries(documentLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                    ))}
                </select>
                <button
                    className={`btn ${filterReminder ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => setFilterReminder(!filterReminder)}
                >
                    🔔 {filterReminder ? '리마인더 필터 해제' : '리마인더만 보기'}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '8px' }}>
                    <span className="text-sm text-muted">등록일:</span>
                    <input
                        type="date"
                        className="input"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        style={{ width: '160px', padding: '8px 12px' }}
                    />
                    <span className="text-muted">~</span>
                    <input
                        type="date"
                        className="input"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        style={{ width: '160px', padding: '8px 12px' }}
                    />
                    {(startDate || endDate) && (
                        <button
                            className="btn btn-ghost"
                            style={{ padding: '8px 12px', fontSize: '0.8rem' }}
                            onClick={() => { setStartDate(''); setEndDate(''); }}
                        >
                            초기화
                        </button>
                    )}
                </div>
            </div>

            {/* Filter Result Summary */}
            {(startDate || endDate || filterDocument || searchTerm) && (
                <div style={{
                    marginBottom: '16px',
                    padding: '12px 16px',
                    backgroundColor: '#f0f9ff',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ color: '#0369a1', fontWeight: 600 }}>
                        📊 검색 결과: {filteredHospitals.length}개 병원
                    </span>
                    {startDate && endDate && (
                        <span className="text-sm" style={{ color: '#0369a1' }}>
                            ({startDate} ~ {endDate})
                        </span>
                    )}
                </div>
            )}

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

                                    <th>등록일</th>
                                    <th style={{ textAlign: 'center' }}>관리</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedHospitals.map(hospital => (
                                    <tr
                                        key={hospital.id}
                                        onClick={() => navigate(`/hospitals/${hospital.id}`)}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                {hospital.reminder_date && (
                                                    <span
                                                        title={`리마인더: ${hospital.reminder_date}`}
                                                        style={{
                                                            fontSize: '1rem',
                                                            color: hospital.reminder_date === new Date().toISOString().slice(0, 10) ? '#F59E0B' : '#9CA3AF'
                                                        }}
                                                    >
                                                        {hospital.reminder_date === new Date().toISOString().slice(0, 10) ? '🔔' : '📅'}
                                                    </span>
                                                )}
                                                <Link
                                                    to={`/hospitals/${hospital.id}`}
                                                    style={{ fontWeight: 600, color: 'inherit', textDecoration: 'none' }}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {hospital.name}
                                                </Link>
                                            </div>
                                        </td>
                                        <td>{hospital.cx_manager || '-'}</td>
                                        <td>
                                            <select
                                                className={`badge ${getBadgeClass(hospital.opening_status)}`}
                                                style={{ border: 'none', cursor: 'pointer', appearance: 'none', paddingRight: '1rem', textAlign: 'center' }}
                                                value={hospital.opening_status}
                                                onChange={(e) => handleStatusChange(e, hospital.id, 'opening_status')}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <option value="operating">운영 중</option>
                                                <option value="upcoming">개원 예정</option>
                                            </select>
                                        </td>
                                        <td>
                                            <select
                                                className={`badge ${getBadgeClass(hospital.adoption_stage)}`}
                                                style={{ border: 'none', cursor: 'pointer', appearance: 'none', paddingRight: '1rem', textAlign: 'center' }}
                                                value={hospital.adoption_stage}
                                                onChange={(e) => handleStatusChange(e, hospital.id, 'adoption_stage')}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {Object.entries(stageLabels).map(([key, label]) => (
                                                    <option key={key} value={key}>{label}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td>
                                            <select
                                                className={`badge ${getBadgeClass(hospital.document_status)}`}
                                                style={{ border: 'none', cursor: 'pointer', appearance: 'none', paddingRight: '1rem', textAlign: 'center' }}
                                                value={hospital.document_status}
                                                onChange={(e) => handleStatusChange(e, hospital.id, 'document_status')}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {Object.entries(documentLabels).map(([key, label]) => (
                                                    <option key={key} value={key}>{label}</option>
                                                ))}
                                            </select>
                                        </td>

                                        <td className="text-muted text-sm">
                                            {new Date(hospital.created_at).toLocaleDateString('ko-KR')}
                                        </td>
                                        <td style={{ textAlign: 'center' }}>
                                            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary"
                                                    style={{ height: '32px', padding: '0 12px', fontSize: '0.8rem' }}
                                                >
                                                    상세
                                                </button>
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

            {/* 페이지네이션 */}
            {filteredHospitals.length > 0 && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '20px',
                    padding: '16px',
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span className="text-sm text-muted">페이지당</span>
                        <select
                            className="select"
                            value={itemsPerPage}
                            onChange={(e) => setItemsPerPage(Number(e.target.value))}
                            style={{ width: '100px' }}
                        >
                            <option value={10}>10개</option>
                            <option value={20}>20개</option>
                        </select>
                        <span className="text-sm text-muted">
                            전체 {filteredHospitals.length}개 중 {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredHospitals.length)}
                        </span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px' }}
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                        >
                            «
                        </button>
                        <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px' }}
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            이전
                        </button>
                        <span style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0 16px',
                            fontWeight: 500
                        }}>
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px' }}
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                        >
                            다음
                        </button>
                        <button
                            className="btn btn-secondary"
                            style={{ padding: '8px 16px' }}
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                        >
                            »
                        </button>
                    </div>
                </div>
            )}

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
                                <select
                                    className="select"
                                    value={newHospital.cx_manager}
                                    onChange={(e) => setNewHospital({ ...newHospital, cx_manager: e.target.value })}
                                    style={{ width: '100%' }}
                                >
                                    <option value="한기훈">한기훈</option>
                                    <option value="박민아">박민아</option>
                                    <option value="황소명">황소명</option>
                                </select>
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
