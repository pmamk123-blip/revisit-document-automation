import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';

const kakaoGuideMessages = {
    has_not_business: {
        title: '비즈니스 채널 전환 및 관리자 초대 안내',
        content: `1. 관리자 초대 방법
: 아래의 이미지를 참고하시어 두 계정을 관리자로 초대 부탁드립니다.
- 초대하실 계정 : khhan@motionlabs.kr, mapark@motionlabs.kr

2. 카카오톡 비즈니스 채널 전환 방법
- 카카오톡 비즈니스 채널 로그인
- 채널 > 비즈니스 심사 > 신청하기
* 비즈니스 채널 전환 신청 시 '채널명'은 의료기관 개설허가증에 기재된 명칭과 동일하게 기재 부탁드립니다.
예) '리비짓의원'까지 표기가 되어 있는 경우 '리비짓의원'으로 동일하게 기재해 주세요.`,
        showImage: true
    },
    has_business: {
        title: '관리자 초대 안내',
        content: `✅ 비즈니스 채널이 확인되었습니다. 이미지를 참고하시어 아래의 두 계정을 관리자로 초대 부탁드립니다.

초대하실 계정: khhan@motionlabs.kr, mapark@motionlabs.kr`,
        showImage: true
    },
    none: {
        title: '카카오톡 채널 생성 안내',
        content: `1. 카카오톡 채널 관리자센터에 접속해주세요.
https://center-pf.kakao.com/login

2. 새 채널 만드는 방법을 확인하여 비즈니스 채널을 생성해주세요.
https://kakaobusiness.gitbook.io/main/channel/start

3. 채널 정보 입력 시 아래의 내용을 꼭 확인해 주세요.
* 병원의 카카오 비즈니스 채널 생성을 위해서는 사업자등록증으로 인증이 필요하여, 원장님 명의의 카카오 계정으로 생성해 주세요.
* [채널명]은 의료기관 개설허가증에 있는 명칭으로 기재가 필요합니다.
예) 리비짓의원까지 기재가 되어 있는 경우 -> '리비짓의원' 까지 기재해 주세요.

4. 승인까지 영업일 기준 평균 1~3일 소요됩니다.

5. 비즈니스 채널 생성이 완료되면 아래 두 계정을 관리자로 초대해 주세요.
초대하실 계정: khhan@motionlabs.kr, mapark@motionlabs.kr

📌 비즈니스 채널 생성 → 관리자 초대 순서로 진행해주세요.`,
        showImage: true
    }
};

function SubmitPage() {
    const { hospitalId } = useParams();
    const [hospital, setHospital] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submitted, setSubmitted] = useState(false);
    const [uploading, setUploading] = useState(false);

    // File states
    const [businessFile, setBusinessFile] = useState(null);
    const [telecomFile, setTelecomFile] = useState(null);
    const [isWithin3Months, setIsWithin3Months] = useState(false);

    // Refs
    const businessInputRef = useRef(null);
    const telecomInputRef = useRef(null);

    useEffect(() => {
        fetchHospital();
    }, [hospitalId]);

    const fetchHospital = async () => {
        try {
            const res = await fetch(`/api/hospitals/${hospitalId}`);
            if (!res.ok) throw new Error('Hospital not found');
            const data = await res.json();
            setHospital(data);

            const hasBusinessReg = data.documents?.some(d => d.type === 'business_registration');
            const hasTelecom = data.documents?.some(d => d.type === 'telecom_certificate');
            if (hasBusinessReg && hasTelecom) {
                setSubmitted(true);
            }
        } catch (err) {
            setError('병원 정보를 찾을 수 없습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (type, file) => {
        if (!file) return;

        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!allowedTypes.includes(file.type)) {
            alert('PDF, JPG, PNG 파일만 업로드 가능합니다.');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            alert('파일 크기는 10MB 이하여야 합니다.');
            return;
        }

        if (type === 'business') {
            setBusinessFile(file);
        } else {
            setTelecomFile(file);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e, type) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelect(type, e.dataTransfer.files[0]);
        }
    };

    const handleSubmit = async () => {
        if (!businessFile || !telecomFile) {
            alert('모든 서류를 업로드해주세요.');
            return;
        }

        if (!isWithin3Months) {
            alert('통신서비스 이용증명원은 3개월 이내 발급분만 제출 가능합니다.');
            return;
        }

        setUploading(true);

        try {
            const businessFormData = new FormData();
            businessFormData.append('file', businessFile);
            businessFormData.append('type', 'business_registration');
            await fetch(`/api/documents/upload/${hospitalId}`, { method: 'POST', body: businessFormData });

            const telecomFormData = new FormData();
            telecomFormData.append('file', telecomFile);
            telecomFormData.append('type', 'telecom_certificate');
            telecomFormData.append('is_within_3months', isWithin3Months ? '1' : '0');
            await fetch(`/api/documents/upload/${hospitalId}`, { method: 'POST', body: telecomFormData });

            setSubmitted(true);
        } catch (err) {
            alert('업로드 중 오류가 발생했습니다.');
        } finally {
            setUploading(false);
        }
    };

    const renderKakaoGuide = () => {
        const status = hospital?.kakao_channel_status;
        if (!status || !kakaoGuideMessages[status]) return null;

        const guide = kakaoGuideMessages[status];
        return (
            <div className="card kakao-guide-card">
                <div className="kakao-guide-title">
                    <span>💬</span> {guide.title}
                </div>
                <div className="kakao-guide-content">
                    {guide.content.split('\n').map((line, i) => (
                        <div key={i} style={{ marginBottom: line.trim() === '' ? '0.5rem' : '0' }}>
                            {line.includes('https://') ? (
                                <>
                                    {line.split('https://')[0]}
                                    <a href={`https://${line.split('https://')[1]}`} target="_blank" rel="noopener noreferrer" className="kakao-link">
                                        https://{line.split('https://')[1]}
                                    </a>
                                </>
                            ) : line}
                        </div>
                    ))}
                    {guide.showImage && (
                        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
                            <img
                                src="/kakao_admin_invite_guide.png"
                                alt="관리자 초대 가이드"
                                style={{
                                    width: '100%',
                                    maxWidth: '600px',
                                    borderRadius: '8px',
                                    border: '1px solid #e5e7eb',
                                    display: 'block'
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>
        );
    };

    if (loading) return <div className="page-wrapper" style={{ justifyContent: 'center' }}>Loading...</div>;
    if (error) return <div className="page-wrapper" style={{ justifyContent: 'center' }}><p>{error}</p></div>;

    if (submitted) {
        return (
            <div className="page-wrapper">
                <main className="main-content">
                    <div className="hero-section">
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
                        <h1 className="hero-title">제출 완료</h1>
                        <p className="hero-subtitle">
                            서류가 성공적으로 제출되었습니다.<br />
                            담당자가 검토 후 연락드리겠습니다.
                        </p>
                        <div className="hospital-badge">{hospital?.name}</div>
                    </div>
                </main>
                <footer className="footer" style={{ marginTop: 'auto', padding: '2rem', color: '#9CA3AF', fontSize: '0.875rem' }}>© Revisit</footer>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="hero-section">
                <h1 className="hero-title">리비짓 도입 서류 제출</h1>
                <p className="hero-subtitle">서비스 도입을 위한 필수 서류를 업로드해주세요.</p>
                <div className="hospital-badge">{hospital?.name}</div>
            </div>

            <main className="main-content">
                {renderKakaoGuide()}

                {/* Business Registration */}
                <div className="upload-card">
                    <div className="flex-between mb-4">
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>사업자등록증</h3>
                        {businessFile ? (
                            <span className="badge" style={{ backgroundColor: '#ECFDF5', color: '#059669' }}>준비됨</span>
                        ) : (
                            <span className="badge" style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}>필수</span>
                        )}
                    </div>
                    <p style={{ color: '#4B5563', fontSize: '0.925rem', marginBottom: '1rem' }}>
                        사업자등록증 사본을 업로드해주세요.
                    </p>

                    <div
                        className={`dropzone ${businessFile ? 'has-file' : ''}`}
                        onClick={() => businessInputRef.current?.click()}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'business')}
                    >
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{businessFile ? '📄' : '📤'}</div>
                        {businessFile ? (
                            <div className="font-semibold">{businessFile.name}</div>
                        ) : (
                            <div>
                                <span className="font-semibold">클릭하여 업로드</span> 또는 드래그
                            </div>
                        )}
                    </div>
                    <input ref={businessInputRef} type="file" accept=".pdf,.jpg,.png" hidden onChange={e => handleFileSelect('business', e.target.files[0])} />
                </div>

                {/* Telecom Certificate */}
                <div className="upload-card">
                    <div className="flex-between mb-4">
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 600 }}>통신서비스 이용증명원</h3>
                        {telecomFile ? (
                            <span className="badge" style={{ backgroundColor: '#ECFDF5', color: '#059669' }}>준비됨</span>
                        ) : (
                            <span className="badge" style={{ backgroundColor: '#FEE2E2', color: '#EF4444' }}>필수</span>
                        )}
                    </div>
                    <p style={{ color: '#4B5563', fontSize: '0.925rem', marginBottom: '0.5rem' }}>
                        병원 유선 전화 가입 증명서입니다. 통신사(KT, SKT, 유플러스) 고객센터에 문의하시면 발급 가능합니다.
                    </p>
                    <ul style={{ color: '#4B5563', fontSize: '0.875rem', marginBottom: '1rem', paddingLeft: '1.2rem', lineHeight: 1.6 }}>
                        <li><strong>사업자명</strong> 및 <strong>식별번호</strong>가 <strong style={{ color: '#DC2626' }}>마스킹 없이</strong> 모두 기재되도록 요청</li>
                        <li><strong>최근 3개월 이내</strong> 발급분으로 준비</li>
                    </ul>

                    <div
                        className={`dropzone ${telecomFile ? 'has-file' : ''}`}
                        onClick={() => telecomInputRef.current?.click()}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, 'telecom')}
                    >
                        <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{telecomFile ? '📄' : '📤'}</div>
                        {telecomFile ? (
                            <div className="font-semibold">{telecomFile.name}</div>
                        ) : (
                            <div>
                                <span className="font-semibold">클릭하여 업로드</span> 또는 드래그
                            </div>
                        )}
                    </div>
                    <input ref={telecomInputRef} type="file" accept=".pdf,.jpg,.png" hidden onChange={e => handleFileSelect('telecom', e.target.files[0])} />

                    {telecomFile && (
                        <div style={{ marginTop: '16px', display: 'flex', gap: '12px', alignItems: 'center', padding: '12px', backgroundColor: '#F9FAFB', borderRadius: '8px' }}>
                            <input
                                type="checkbox"
                                id="check3m"
                                checked={isWithin3Months}
                                onChange={e => setIsWithin3Months(e.target.checked)}
                                style={{ width: '18px', height: '18px', accentColor: 'black', cursor: 'pointer' }}
                            />
                            <label htmlFor="check3m" style={{ fontSize: '0.9rem', color: '#374151', cursor: 'pointer', fontWeight: 500 }}>
                                3개월 이내 발급된 서류임을 확인합니다.
                            </label>
                        </div>
                    )}
                </div>

                <button
                    className="btn btn-primary"
                    style={{ marginTop: '1rem', height: '56px', fontSize: '1.1rem' }}
                    onClick={handleSubmit}
                    disabled={!businessFile || !telecomFile || !isWithin3Months || uploading}
                >
                    {uploading ? '제출 중...' : '서류 제출하기'}
                </button>
            </main>

            <footer className="footer" style={{ padding: '2rem', color: '#9CA3AF', fontSize: '0.875rem', textAlign: 'center' }}>© Revisit</footer>
        </div>
    );
}

export default SubmitPage;
