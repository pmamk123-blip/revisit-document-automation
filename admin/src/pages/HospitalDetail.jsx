import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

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

const kakaoLabels = {
    has_not_business: '채널 있음 / 비즈니스 채널 아님',
    has_business: '채널 있음 / 비즈니스 채널임',
    none: '채널 없음'
};

const kakaoGuides = {
    has_not_business: {
        title: '비즈니스 채널 전환 안내',
        content: `
      <ol>
        <li>카카오톡 채널 관리자센터 로그인</li>
        <li>설정 > 채널 정보 > 비즈니스 채널 전환 클릭</li>
        <li>사업자 정보 입력 후 신청</li>
        <li>승인까지 영업일 기준 1~3일 소요</li>
      </ol>
      <p style="margin-top: 16px; color: var(--color-warning);">
        ⚠️ 비즈니스 채널 전환 후 리비짓 관리자를 채널에 초대해주세요.
      </p>
    `
    },
    has_business: {
        title: '관리자 초대 안내',
        content: `
      <ol>
        <li>카카오톡 채널 관리자센터 > 설정 > 멤버 관리</li>
        <li>'멤버 초대' 클릭</li>
        <li>리비짓 관리자 계정 검색하여 초대</li>
        <li>권한: '운영자' 이상 권한 부여</li>
      </ol>
      <p style="margin-top: 16px; color: var(--color-success);">
        ✅ 비즈니스 채널이 확인되었습니다. 관리자 초대만 완료해주세요.
      </p>
    `
    },
    none: {
        title: '채널 생성 안내',
        content: `
      <ol>
        <li><a href="https://center-pf.kakao.com" target="_blank" style="color: var(--color-primary-light);">카카오톡 채널 관리자센터</a> 접속</li>
        <li>새 채널 만들기</li>
        <li>채널 정보 입력 (병원명, 프로필 이미지 등)</li>
        <li>채널 생성 후 '비즈니스 채널' 전환 신청</li>
        <li>승인까지 영업일 기준 1~3일 소요</li>
      </ol>
      <p style="margin-top: 16px; color: var(--color-info);">
        ℹ️ 채널 생성 → 비즈니스 전환 → 관리자 초대 순서로 진행해주세요.
      </p>
    `
    }
};

const documentTypes = {
    business_registration: '사업자등록증',
    telecom_certificate: '통신서비스 이용증명원',
    contract: '계약서'
};

function HospitalDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [hospital, setHospital] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [formData, setFormData] = useState({});
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        fetchHospital();
    }, [id]);

    const fetchHospital = async () => {
        try {
            const res = await fetch(`/api/hospitals/${id}`);
            if (!res.ok) throw new Error('Not found');
            const data = await res.json();
            setHospital(data);
            setFormData(data);
        } catch (error) {
            console.error('Error fetching hospital:', error);
            navigate('/hospitals');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async () => {
        try {
            const res = await fetch(`/api/hospitals/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (res.ok) {
                const updated = await res.json();
                setHospital({ ...hospital, ...updated });
                setEditing(false);
            }
        } catch (error) {
            console.error('Error updating hospital:', error);
        }
    };

    const handleContractStatusChange = async (status) => {
        try {
            const res = await fetch(`/api/contracts/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contract_status: status })
            });

            if (res.ok) {
                fetchHospital();
            }
        } catch (error) {
            console.error('Error updating contract status:', error);
        }
    };

    const copySubmitLink = () => {
        const link = `${window.location.origin.replace(':5173', ':5174')}/submit/${id}`;
        navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = (docId) => {
        window.open(`/api/documents/file/${docId}`, '_blank');
    };

    if (loading) {
        return (
            <div className="loading">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!hospital) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">❌</div>
                <p className="empty-state-text">병원을 찾을 수 없습니다</p>
            </div>
        );
    }

    const submitLink = `${window.location.origin.replace(':5173', ':5174')}/submit/${id}`;

    return (
        <div>
            {/* Header */}
            <header className="page-header">
                <div className="flex-between">
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-sm)' }}>
                            <Link to="/hospitals" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>
                                ← 목록으로
                            </Link>
                        </div>
                        <h1 className="page-title">{hospital.name}</h1>
                        <p className="page-subtitle">
                            담당: {hospital.cx_manager || '미지정'} •
                            등록일: {new Date(hospital.created_at).toLocaleDateString('ko-KR')}
                        </p>
                    </div>
                    <button
                        className={`btn ${editing ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={editing ? handleUpdate : () => setEditing(true)}
                    >
                        {editing ? '💾 저장' : '✏️ 수정'}
                    </button>
                </div>
            </header>

            <div className="detail-grid">
                {/* Left Column */}
                <div>
                    {/* Basic Info */}
                    <div className="card mb-lg">
                        <h3 className="detail-section-title">📋 기본 정보</h3>

                        {editing ? (
                            <div>
                                <div className="form-group">
                                    <label className="form-label">병원명</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.name || ''}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">담당 CX</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={formData.cx_manager || ''}
                                        onChange={(e) => setFormData({ ...formData, cx_manager: e.target.value })}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">개원 상태</label>
                                    <select
                                        className="form-select"
                                        value={formData.opening_status || 'operating'}
                                        onChange={(e) => setFormData({ ...formData, opening_status: e.target.value })}
                                    >
                                        <option value="operating">운영 중</option>
                                        <option value="upcoming">개원 예정</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">도입 단계</label>
                                    <select
                                        className="form-select"
                                        value={formData.adoption_stage || 'decision'}
                                        onChange={(e) => setFormData({ ...formData, adoption_stage: e.target.value })}
                                    >
                                        {Object.entries(stageLabels).map(([key, label]) => (
                                            <option key={key} value={key}>{label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">메모</label>
                                    <textarea
                                        className="form-textarea"
                                        value={formData.notes || ''}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    />
                                </div>
                                <button className="btn btn-secondary" onClick={() => setEditing(false)}>
                                    취소
                                </button>
                            </div>
                        ) : (
                            <div>
                                <div className="detail-row">
                                    <span className="detail-label">병원명</span>
                                    <span className="detail-value">{hospital.name}</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">담당 CX</span>
                                    <span className="detail-value">{hospital.cx_manager || '-'}</span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">개원 상태</span>
                                    <span className="detail-value">
                                        <span className={`badge ${hospital.opening_status === 'operating' ? 'badge-complete' : 'badge-collecting'}`}>
                                            {hospital.opening_status === 'operating' ? '운영 중' : '개원 예정'}
                                        </span>
                                    </span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">도입 단계</span>
                                    <span className="detail-value">
                                        <span className={`badge badge-${hospital.adoption_stage}`}>
                                            {stageLabels[hospital.adoption_stage]}
                                        </span>
                                    </span>
                                </div>
                                {hospital.notes && (
                                    <div className="detail-row">
                                        <span className="detail-label">메모</span>
                                        <span className="detail-value">{hospital.notes}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Kakao Channel Status */}
                    <div className="card mb-lg">
                        <h3 className="detail-section-title">💬 카카오톡 채널 상태</h3>

                        <div className="form-group">
                            <select
                                className="form-select"
                                value={formData.kakao_channel_status || ''}
                                onChange={(e) => {
                                    setFormData({ ...formData, kakao_channel_status: e.target.value });
                                    // Auto-save
                                    fetch(`/api/hospitals/${id}`, {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ kakao_channel_status: e.target.value })
                                    }).then(() => fetchHospital());
                                }}
                            >
                                <option value="">상태 선택...</option>
                                {Object.entries(kakaoLabels).map(([key, label]) => (
                                    <option key={key} value={key}>{label}</option>
                                ))}
                            </select>
                        </div>

                        {hospital.kakao_channel_status && kakaoGuides[hospital.kakao_channel_status] && (
                            <div className="kakao-guide">
                                <div className="kakao-guide-title">
                                    {kakaoGuides[hospital.kakao_channel_status].title}
                                </div>
                                <div
                                    className="kakao-guide-content"
                                    dangerouslySetInnerHTML={{ __html: kakaoGuides[hospital.kakao_channel_status].content }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Submit Link */}
                    <div className="card mb-lg">
                        <h3 className="detail-section-title">🔗 서류 제출 링크</h3>
                        <p className="text-sm text-muted mb-md">
                            아래 링크를 병원에 전달하여 서류를 제출받으세요.
                        </p>
                        <div className="link-box">
                            <input type="text" value={submitLink} readOnly />
                            <button className="btn btn-primary btn-sm" onClick={copySubmitLink}>
                                {copied ? '✓ 복사됨' : '📋 복사'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div>
                    {/* Document Status */}
                    <div className="card mb-lg">
                        <h3 className="detail-section-title">📄 서류 현황</h3>

                        <div className="detail-row">
                            <span className="detail-label">서류 상태</span>
                            <span className={`badge badge-${hospital.document_status}`}>
                                {documentLabels[hospital.document_status]}
                            </span>
                        </div>

                        {hospital.documents && hospital.documents.length > 0 ? (
                            <ul className="document-list mt-md">
                                {hospital.documents.filter(d => d.type !== 'contract').map(doc => (
                                    <li key={doc.id} className="document-item">
                                        <div className="document-info">
                                            <span className="document-icon">📎</span>
                                            <div>
                                                <div className="document-name">{documentTypes[doc.type]}</div>
                                                <div className="document-meta">
                                                    {new Date(doc.uploaded_at).toLocaleString('ko-KR')}
                                                    {doc.is_within_3months ? ' • 3개월 이내 ✓' : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => handleDownload(doc.id)}
                                        >
                                            다운로드
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="empty-state" style={{ padding: 'var(--spacing-lg)' }}>
                                <p className="text-muted">제출된 서류가 없습니다</p>
                            </div>
                        )}
                    </div>

                    {/* Contract Status */}
                    <div className="card">
                        <h3 className="detail-section-title">📋 계약 상태</h3>

                        <div className="detail-row mb-md">
                            <span className="detail-label">현재 상태</span>
                            <span className={`badge badge-${hospital.contract_status}`}>
                                {contractLabels[hospital.contract_status]}
                            </span>
                        </div>

                        <div className="form-group">
                            <label className="form-label">상태 변경</label>
                            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
                                {Object.entries(contractLabels).map(([key, label]) => (
                                    <button
                                        key={key}
                                        className={`btn btn-sm ${hospital.contract_status === key ? 'btn-primary' : 'btn-secondary'}`}
                                        onClick={() => handleContractStatusChange(key)}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Contract Documents */}
                        {hospital.documents && hospital.documents.filter(d => d.type === 'contract').length > 0 && (
                            <div className="mt-md">
                                <label className="form-label">업로드된 계약서</label>
                                <ul className="document-list">
                                    {hospital.documents.filter(d => d.type === 'contract').map(doc => (
                                        <li key={doc.id} className="document-item">
                                            <div className="document-info">
                                                <span className="document-icon">📎</span>
                                                <div>
                                                    <div className="document-name">계약서</div>
                                                    <div className="document-meta">
                                                        {new Date(doc.uploaded_at).toLocaleString('ko-KR')}
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => handleDownload(doc.id)}
                                            >
                                                다운로드
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default HospitalDetail;
