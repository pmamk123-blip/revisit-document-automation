import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    completed: '서류 완료',
    contract_signed: '계약서 날인 완료'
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
      <ol style="margin: 0; padding-left: 20px;">
        <li>카카오톡 채널 관리자센터 로그인</li>
        <li>설정 > 채널 정보 > 비즈니스 채널 전환 클릭</li>
        <li>사업자 정보 입력 후 신청</li>
        <li>승인까지 영업일 기준 1~3일 소요</li>
      </ol>
      <p style="margin-top: 12px; color: #b45309; font-weight: 500;">
        ⚠️ 비즈니스 채널 전환 후 리비짓 관리자를 채널에 초대해주세요.
      </p>
    `
    },
    has_business: {
        title: '관리자 초대 안내',
        content: `
      <ol style="margin: 0; padding-left: 20px;">
        <li>카카오톡 채널 관리자센터 > 설정 > 멤버 관리</li>
        <li>'멤버 초대' 클릭</li>
        <li>리비짓 관리자 계정 검색하여 초대</li>
        <li>권한: '운영자' 이상 권한 부여</li>
      </ol>
      <p style="margin-top: 12px; color: #059669; font-weight: 500;">
        ✅ 비즈니스 채널이 확인되었습니다. 관리자 초대만 완료해주세요.
      </p>
    `
    },
    none: {
        title: '채널 생성 안내',
        content: `
      <ol style="margin: 0; padding-left: 20px;">
        <li><a href="https://center-pf.kakao.com" target="_blank" style="text-decoration: underline; color: inherit;">카카오톡 채널 관리자센터</a> 접속</li>
        <li>새 채널 만들기</li>
        <li>채널 정보 입력 (병원명, 프로필 이미지 등)</li>
        <li>채널 생성 후 '비즈니스 채널' 전환 신청</li>
        <li>승인까지 영업일 기준 1~3일 소요</li>
      </ol>
      <p style="margin-top: 12px; color: #4b5563;">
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

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
    if (!hospital) return <div style={{ padding: '40px', textAlign: 'center' }}>병원을 찾을 수 없습니다.</div>;

    const submitLink = `${window.location.origin.replace(':5173', ':5174')}/submit/${id}`;

    return (
        <div>
            {/* Header */}
            <header style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <Link to="/hospitals" className="text-muted text-sm" style={{ textDecoration: 'none', marginBottom: '8px', display: 'inline-block' }}>
                        ← 목록으로
                    </Link>
                    <h1 style={{ fontSize: '2rem', fontWeight: 600, margin: '4px 0 8px' }}>{hospital.name}</h1>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                        <span>담당: {hospital.cx_manager || '미지정'}</span>
                        <span>•</span>
                        <span>등록일: {new Date(hospital.created_at).toLocaleDateString('ko-KR')}</span>
                    </div>
                </div>
                <button
                    className={`btn ${editing ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={editing ? handleUpdate : () => setEditing(true)}
                >
                    {editing ? '저장' : '수정'}
                </button>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '32px' }}>
                {/* Left Column */}
                <div>
                    {/* Basic Info */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-4">기본 정보</h3>

                        {editing ? (
                            <div style={{ display: 'grid', gap: '16px' }}>
                                <div>
                                    <label className="text-sm font-medium mb-1 block">병원명</label>
                                    <input
                                        type="text"
                                        className="input"
                                        value={formData.name || ''}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                    <div>
                                        <label className="text-sm font-medium mb-1 block">담당 CX</label>
                                        <input
                                            type="text"
                                            className="input"
                                            value={formData.cx_manager || ''}
                                            onChange={(e) => setFormData({ ...formData, cx_manager: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium mb-1 block">개원 상태</label>
                                        <select
                                            className="select"
                                            value={formData.opening_status || 'operating'}
                                            onChange={(e) => setFormData({ ...formData, opening_status: e.target.value })}
                                            style={{ width: '100%' }}
                                        >
                                            <option value="operating">운영 중</option>
                                            <option value="upcoming">개원 예정</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-sm font-medium mb-1 block">도입 단계</label>
                                    <select
                                        className="select"
                                        value={formData.adoption_stage || 'decision'}
                                        onChange={(e) => setFormData({ ...formData, adoption_stage: e.target.value })}
                                        style={{ width: '100%' }}
                                    >
                                        {Object.entries(stageLabels).map(([key, label]) => (
                                            <option key={key} value={key}>{label}</option>
                                        ))}
                                    </select>

                                </div>

                                <div>
                                    <label className="text-sm font-medium mb-1 block">메모</label>
                                    <textarea
                                        className="input"
                                        style={{ height: '80px', padding: '12px', borderRadius: '12px' }}
                                        value={formData.notes || ''}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    />
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <button className="btn btn-ghost" onClick={() => setEditing(false)}>취소</button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '16px' }}>
                                <div className="flex-between">
                                    <span className="text-muted">병원명</span>
                                    <span className="font-medium">{hospital.name}</span>
                                </div>
                                <div className="flex-between">
                                    <span className="text-muted">담당 CX</span>
                                    <span>{hospital.cx_manager || '-'}</span>
                                </div>
                                <div className="flex-between">
                                    <span className="text-muted">개원 상태</span>
                                    <span className="badge status-gray">
                                        {hospital.opening_status === 'operating' ? '운영 중' : '개원 예정'}
                                    </span>
                                </div>
                                <div className="flex-between">
                                    <span className="text-muted">서류 제출 현황</span>
                                    <span className={`badge ${hospital.document_status === 'complete' ? 'status-green' : 'status-gray'}`}>
                                        {documentLabels[hospital.document_status]}
                                    </span>
                                </div>
                                <div className="flex-between">
                                    <span className="text-muted">계약서 상태</span>
                                    <span className="badge status-gray">
                                        {contractLabels[hospital.contract_status]}
                                    </span>
                                </div>

                                {hospital.notes && (
                                    <div style={{ marginTop: '8px', padding: '16px', backgroundColor: '#f9fafb', borderRadius: '8px', fontSize: '0.9rem' }}>
                                        {hospital.notes}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Kakao Channel Status */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-4">💬 카카오톡 채널 상태</h3>

                        <div style={{ marginBottom: '24px' }}>
                            <select
                                className="select"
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
                                style={{ width: '100%' }}
                            >
                                <option value="">상태 선택...</option>
                                {Object.entries(kakaoLabels).map(([key, label]) => (
                                    <option key={key} value={key}>{label}</option>
                                ))}
                            </select>
                        </div>

                        {hospital.kakao_channel_status && kakaoGuides[hospital.kakao_channel_status] && (
                            <div style={{
                                backgroundColor: '#f9fafb',
                                border: '1px solid var(--color-border)',
                                borderRadius: '12px',
                                padding: '24px'
                            }}>
                                <div style={{ fontWeight: 600, marginBottom: '12px' }}>
                                    {kakaoGuides[hospital.kakao_channel_status].title}
                                </div>
                                <div
                                    style={{ fontSize: '0.925rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}
                                    dangerouslySetInnerHTML={{ __html: kakaoGuides[hospital.kakao_channel_status].content }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Submit Link */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-2">🔗 서류 제출 링크</h3>
                        <p className="text-sm text-muted mb-4">
                            아래 링크를 병원에 전달하여 서류를 제출받으세요.
                        </p>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type="text"
                                className="input"
                                value={submitLink}
                                readOnly
                                style={{ backgroundColor: '#f9fafb' }}
                            />
                            <button className="btn btn-primary" style={{ width: '100px' }} onClick={copySubmitLink}>
                                {copied ? '✓ 복사됨' : '복사'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Column */}
                <div>
                    {/* Document Status */}
                    <div className="card">
                        <div className="flex-between mb-4">
                            <h3 className="text-lg font-semibold">📄 서류 현황</h3>
                            <span className={`badge ${hospital.document_status === 'complete' ? 'status-green' : 'status-gray'}`}>
                                {documentLabels[hospital.document_status]}
                            </span>
                        </div>

                        {hospital.documents && hospital.documents.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {hospital.documents.filter(d => d.type !== 'contract').map(doc => (
                                    <div key={doc.id} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '12px',
                                        backgroundColor: '#f9fafb',
                                        borderRadius: '8px'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{documentTypes[doc.type]}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                {new Date(doc.uploaded_at).toLocaleDateString('ko-KR')}
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-secondary"
                                            style={{ height: '32px', fontSize: '0.75rem', padding: '0 12px' }}
                                            onClick={() => handleDownload(doc.id)}
                                        >
                                            다운로드
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                                제출된 서류가 없습니다
                            </div>
                        )}
                    </div>

                    {/* Contract Status (Restored to Right Column) */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-4">📋 계약서 상태</h3>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px' }}>
                            {Object.entries(contractLabels).map(([key, label]) => (
                                <button
                                    key={key}
                                    className={`btn ${hospital.contract_status === key ? 'btn-primary' : 'btn-secondary'}`}
                                    style={{ height: '32px', fontSize: '0.8rem', flex: 1 }}
                                    onClick={() => handleContractStatusChange(key)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {/* Contract Documents */}
                        {hospital.documents && hospital.documents.filter(d => d.type === 'contract').length > 0 && (
                            <div>
                                <div className="text-sm font-medium mb-2">계약서 파일</div>
                                {hospital.documents.filter(d => d.type === 'contract').map(doc => (
                                    <div key={doc.id} style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '12px',
                                        backgroundColor: '#f9fafb',
                                        borderRadius: '8px'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>계약서</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                                                {new Date(doc.uploaded_at).toLocaleDateString('ko-KR')}
                                            </div>
                                        </div>
                                        <button
                                            className="btn btn-secondary"
                                            style={{ height: '32px', fontSize: '0.75rem', padding: '0 12px' }}
                                            onClick={() => handleDownload(doc.id)}
                                        >
                                            다운로드
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div >
    );
}

export default HospitalDetail;
