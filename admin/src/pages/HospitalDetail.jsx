import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

const stageLabels = {
    decision: '도입 결정',
    completed: '서류 완료'
};

const documentLabels = {
    none: '미제출',
    partial: '일부 제출',
    complete: '완료'
};



const kakaoLabels = {
    has_not_business: '채널 있음 / 비즈니스 채널 아님',
    has_business: '채널 있음 / 비즈니스 채널임',
    none: '채널 없음'
};

const kakaoGuides = {
    has_not_business: {
        title: '비즈니스 채널 전환 및 관리자 초대 안내',
        content: `
      <div style="margin-bottom: 24px;">
        <h4 style="margin: 0 0 12px 0; font-size: 1rem; font-weight: 600; color: #374151;">1. 관리자 초대 방법</h4>
        <p style="margin: 0 0 8px 0; color: #4b5563;">
          아래의 이미지를 참고하시어 두 계정을 관리자로 초대 부탁드립니다.
        </p>
        <p style="margin: 0; font-weight: 500; color: #374151;">
          초대하실 계정 : <br/>
          <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111;">khhan@motionlabs.kr</span>, 
          <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111; margin-left: 4px;">mapark@motionlabs.kr</span>
        </p>
        <div style="margin-top: 12px;">
          <img src="/kakao_admin_invite_guide.png" alt="관리자 초대 가이드" style="width: 100%; max-width: 600px; border-radius: 8px; border: 1px solid #e5e7eb; display: block;" />
        </div>
      </div>
      <div style="padding-top: 16px; border-top: 1px solid #e5e7eb;">
        <h4 style="margin: 0 0 12px 0; font-size: 1rem; font-weight: 600; color: #374151;">2. 카카오톡 비즈니스 채널 전환 방법</h4>
        <ul style="margin: 0; padding-left: 20px; color: #4b5563;">
          <li>카카오톡 비즈니스 채널 로그인</li>
          <li>채널 > 비즈니스 심사 > 신청하기</li>
        </ul>
        <p style="margin: 12px 0 0 0; font-size: 0.9em; color: #374151;">
          * 비즈니스 채널 전환 신청 시 '채널명'은 의료기관 개설허가증에 기재된 명칭과 동일하게 기재 부탁드립니다.<br/>
          <span style="color: #666;">예) '리비짓의원'까지 표기가 되어 있는 경우 '리비짓의원'으로 동일하게 기재해 주세요.</span>
        </p>
      </div>
    `
    },
    has_business: {
        title: '관리자 초대 안내',
        content: `
      <p style="margin: 0 0 16px 0; color: #059669; font-weight: 500;">
        ✅ 비즈니스 채널이 확인되었습니다. 이미지를 참고하시어 아래의 두 계정을 관리자로 초대 부탁드립니다.
      </p>
      <p style="margin: 0; font-weight: 500; color: #374151;">
        초대하실 계정 : <br/>
        <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111;">khhan@motionlabs.kr</span>, 
        <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111; margin-left: 4px;">mapark@motionlabs.kr</span>
      </p>
      <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
        <img src="/kakao_admin_invite_guide.png" alt="관리자 초대 가이드" style="width: 100%; max-width: 600px; border-radius: 8px; border: 1px solid #e5e7eb; display: block;" />
      </div>
    `
    },
    none: {
        title: '채널 생성 안내',
        content: `
      <ol style="margin: 0; padding-left: 20px;">
        <li>
            카카오톡 채널 관리자센터에 접속해주세요.<br/>
            <a href="https://center-pf.kakao.com/login" target="_blank" style="text-decoration: underline; color: inherit;">https://center-pf.kakao.com/login</a>
        </li>
        <li style="margin-top: 8px;">
            새 채널 만드는 방법을 확인하여 비즈니스 채널을 생성해주세요.<br/>
            <a href="https://kakaobusiness.gitbook.io/main/channel/start" target="_blank" style="text-decoration: underline; color: inherit;">https://kakaobusiness.gitbook.io/main/channel/start</a>
        </li>
        <li style="margin-top: 8px;">
            채널 정보 입력 시 아래의 내용을 꼭 확인해 주세요.
            <div style="font-size: 0.9em; color: #666; margin-top: 4px; line-height: 1.5;">
                * 병원의 카카오 비즈니스 채널 생성을 위해서는 사업자등록증으로 인증이 필요하여, 원장님 명의의 카카오 계정으로 생성해 주세요.<br/>
                * [채널명]은 의료기관 개설허가증에 있는 명칭으로 기재가 필요합니다.<br/>
                예) 리비짓의원까지 기재가 되어 있는 경우 -> '리비짓의원' 까지 기재해 주세요.
            </div>
        </li>
        <li style="margin-top: 8px;">승인까지 영업일 기준 평균 1~3일 소요됩니다.</li>
        <li style="margin-top: 8px;">비즈니스 채널 생성이 완료되면 아래의 이미지를 참고해서 두 계정을 관리자로 초대해 주세요.</li>
      </ol>
      <p style="margin-top: 12px; margin-bottom: 0; font-weight: 500; color: #374151;">
        📌 비즈니스 채널 생성 → 관리자 초대 순서로 진행해주세요.
      </p>
      
      <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid #e5e7eb;">
        <p style="font-weight: 500; margin-bottom: 8px; color: #374151;">
            * 초대하실 계정 : <br/>
            <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111;">khhan@motionlabs.kr</span>, 
            <span style="user-select: all; background: #f3f4f6; padding: 2px 4px; border-radius: 4px; color: #111; margin-left: 4px;">mapark@motionlabs.kr</span>
        </p>
        <img src="/kakao_admin_invite_guide.png" alt="관리자 초대 가이드" style="width: 100%; max-width: 600px; border-radius: 8px; border: 1px solid #e5e7eb; display: block; margin-top: 12px;" />
      </div>
    `
    }
};

const documentTypes = {
    business_registration: '사업자등록증',
    telecom_certificate: '통신서비스 이용증명원'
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


    // 리마인더 설정 헬퍼 함수
    const setReminderDays = async (days) => {
        const date = new Date();
        date.setDate(date.getDate() + days);
        const newDate = date.toISOString().slice(0, 10);
        setFormData({ ...formData, reminder_date: newDate });
        await fetch(`/api/hospitals/${id}/reminder`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reminder_date: newDate })
        });
        fetchHospital();
    };

    const copySubmitLink = async () => {
        const link = `${window.location.origin.replace(':5173', ':5174')}/submit/${id}`;

        // Fallback for non-HTTPS environments (local IP, etc.)
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(link).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            }).catch(() => {
                fallbackCopyText(link);
            });
        } else {
            fallbackCopyText(link);
        }

        // 서류가 없고 리마인더가 설정되어 있지 않으면 2일 후로 자동 설정
        if (hospital.document_status === 'none' && !hospital.reminder_date) {
            await setReminderDays(2);
        }
    };

    const fallbackCopyText = (text) => {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy:', err);
            alert('복사에 실패했습니다. 링크를 직접 선택해서 복사해주세요.');
        }
        document.body.removeChild(textArea);
    };

    const handleDownload = async (docId) => {
        console.log('handleDownload called with docId:', docId);
        if (!docId) {
            console.error('Document ID is undefined');
            alert('문서 ID가 없습니다.');
            return;
        }

        try {
            const response = await fetch(`/api/documents/file/${docId}`);
            if (!response.ok) {
                throw new Error('Download failed');
            }

            const blob = await response.blob();
            const disposition = response.headers.get('content-disposition');
            let filename = 'document';
            if (disposition) {
                const filenameMatch = disposition.match(/filename\*=UTF-8''(.+)/);
                if (filenameMatch) {
                    filename = decodeURIComponent(filenameMatch[1]);
                }
            }

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download error:', error);
            alert('다운로드 중 오류가 발생했습니다.');
        }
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
                    className={`btn ${editing ? 'btn-primary' : 'btn-secondary'} `}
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
                                    <span className={`badge ${hospital.document_status === 'complete' ? 'status-green' : 'status-gray'} `}>
                                        {documentLabels[hospital.document_status]}
                                    </span>
                                </div>


                                {/* Notes section - always editable */}
                                <div style={{ marginTop: '16px', borderTop: '1px solid #e5e7eb', paddingTop: '16px' }}>
                                    <label className="text-sm font-medium mb-2 block" style={{ color: '#374151' }}>📝 메모</label>
                                    <textarea
                                        className="input"
                                        style={{
                                            height: '80px',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            width: '100%',
                                            fontSize: '0.9rem',
                                            resize: 'vertical'
                                        }}
                                        placeholder="메모를 입력하세요..."
                                        value={formData.notes || ''}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        onBlur={(e) => {
                                            // Auto-save on blur
                                            if (e.target.value !== hospital.notes) {
                                                fetch(`/api/hospitals/${id}`, {
                                                    method: 'PUT',
                                                    headers: { 'Content-Type': 'application/json' },
                                                    body: JSON.stringify({ notes: e.target.value })
                                                }).then(() => fetchHospital());
                                            }
                                        }}
                                    />
                                    <p className="text-muted text-sm" style={{ marginTop: '4px' }}>메모 입력 후 다른 곳을 클릭하면 자동 저장됩니다.</p>
                                </div>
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
                            <span className={`badge ${hospital.document_status === 'complete' ? 'status-green' : 'status-gray'} `}>
                                {documentLabels[hospital.document_status]}
                            </span>
                        </div>

                        {hospital.documents && hospital.documents.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {hospital.documents.map(doc => (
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
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                e.preventDefault();
                                                handleDownload(doc.id);
                                            }}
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

                    {/* Reminder Section */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-4">🔔 리마인더</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {/* 빠른 일자 설정 버튼 */}
                            <div>
                                <label className="text-sm font-medium mb-2 block">빠른 설정</label>
                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    <button
                                        className="btn btn-secondary"
                                        style={{ fontSize: '0.85rem', padding: '6px 12px' }}
                                        onClick={() => setReminderDays(1)}
                                    >
                                        +1일
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        style={{ fontSize: '0.85rem', padding: '6px 12px' }}
                                        onClick={() => setReminderDays(2)}
                                    >
                                        +2일
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        style={{ fontSize: '0.85rem', padding: '6px 12px' }}
                                        onClick={() => setReminderDays(3)}
                                    >
                                        +3일
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        style={{ fontSize: '0.85rem', padding: '6px 12px' }}
                                        onClick={() => setReminderDays(7)}
                                    >
                                        +7일
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium mb-1 block">직접 선택</label>
                                <input
                                    type="date"
                                    className="input"
                                    value={formData.reminder_date || ''}
                                    onChange={(e) => {
                                        const newDate = e.target.value;
                                        setFormData({ ...formData, reminder_date: newDate });
                                        // Auto-save
                                        fetch(`/api/hospitals/${id}/reminder`, {
                                            method: 'PUT',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ reminder_date: newDate || null })
                                        }).then(() => fetchHospital());
                                    }}
                                    style={{ width: '100%' }}
                                />
                            </div>
                            {hospital.reminder_date && (
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px',
                                    backgroundColor: hospital.reminder_date === new Date().toISOString().slice(0, 10) ? '#FEF3C7' : '#f9fafb',
                                    borderRadius: '8px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span>{hospital.reminder_date === new Date().toISOString().slice(0, 10) ? '🔔' : '📅'}</span>
                                        <span style={{ fontWeight: 500 }}>
                                            {hospital.reminder_date === new Date().toISOString().slice(0, 10)
                                                ? '오늘 리마인더!'
                                                : hospital.reminder_date}
                                        </span>
                                    </div>
                                    <button
                                        className="btn btn-ghost"
                                        style={{ fontSize: '0.75rem', padding: '4px 8px', color: '#DC2626' }}
                                        onClick={() => {
                                            setFormData({ ...formData, reminder_date: null });
                                            fetch(`/api/hospitals/${id}/reminder`, {
                                                method: 'PUT',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ reminder_date: null })
                                            }).then(() => fetchHospital());
                                        }}
                                    >
                                        해제
                                    </button>
                                </div>
                            )}
                            <p className="text-muted text-sm">
                                링크 복사 시 서류 미제출 병원은 2일 후 리마인더가 자동 설정됩니다.
                            </p>
                        </div>
                    </div>


                </div>
            </div>
        </div >
    );
}

export default HospitalDetail;
