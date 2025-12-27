import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';

// 카카오 채널 상태별 안내 메시지
const kakaoGuideMessages = {
    has_not_business: {
        title: '📢 카카오톡 비즈니스 채널 전환 및 관리자 초대 안내',
        content: `우리 병원 카카오톡 채널과 리비짓 연동을 위해 
첨부드린 이미지 참고하시어 아래 계정을 관리자로 초대 부탁드립니다.

📧 초대하실 계정:
• khhan@motionlabs.kr
• mapark@motionlabs.kr

카카오채널 전환 및 관리자를 초대하는 것이 빠른 설치를 위해 중요하여 먼저 진행해주시면 좋습니다!

관련하여 도움이 필요하신 경우에는 카카오톡 방으로 말씀해주세요.`
    },
    has_business: {
        title: '📢 카카오톡 채널 관리자 초대 안내',
        content: `우리 병원 카카오톡 채널과 리비짓 연동을 위해 첨부드린 이미지 참고하시어 아래 계정을 관리자로 초대 부탁드립니다.

📧 초대하실 계정:
• khhan@motionlabs.kr
• mapark@motionlabs.kr

카카오채널 관리자를 초대하는 것이 빠른 설치를 위해 중요하여 먼저 진행해주시면 좋습니다!

관련하여 도움이 필요하신 경우에는 카카오톡 방으로 말씀해주세요.`
    },
    none: {
        title: '📢 카카오톡 채널 생성 안내',
        content: `우리 병원 카카오톡 채널 생성을 위해서는 PC로 아래 보내드린 링크로 접속하셔서 우리 병원 채널 생성해주시면 됩니다.

🔗 카카오채널 관리자센터: https://center-pf.kakao.com/login

카카오채널 개설하는 것이 빠른 설치를 위해 중요하여, 가장 먼저 진행해주시는 것이 좋습니다.

⚠️ 참고: 병원의 카카오 비즈니스 채널 생성을 위해서는 사업자등록증으로 인증이 필요하여, 원장님 명의의 카카오 계정으로 생성해 주시면 감사하겠습니다.`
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

    // Drag states
    const [dragOverBusiness, setDragOverBusiness] = useState(false);
    const [dragOverTelecom, setDragOverTelecom] = useState(false);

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

            // Check if already submitted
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

        // Validate file type
        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
        if (!allowedTypes.includes(file.type)) {
            alert('PDF, JPG, PNG 파일만 업로드 가능합니다.');
            return;
        }

        // Validate file size (10MB)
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

    const handleDrop = (type, e) => {
        e.preventDefault();
        if (type === 'business') {
            setDragOverBusiness(false);
        } else {
            setDragOverTelecom(false);
        }

        const file = e.dataTransfer.files[0];
        handleFileSelect(type, file);
    };

    const handleDragOver = (type, e) => {
        e.preventDefault();
        if (type === 'business') {
            setDragOverBusiness(true);
        } else {
            setDragOverTelecom(true);
        }
    };

    const handleDragLeave = (type) => {
        if (type === 'business') {
            setDragOverBusiness(false);
        } else {
            setDragOverTelecom(false);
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
            // Upload business registration
            const businessFormData = new FormData();
            businessFormData.append('file', businessFile);
            businessFormData.append('type', 'business_registration');

            const res1 = await fetch(`/api/documents/upload/${hospitalId}`, {
                method: 'POST',
                body: businessFormData
            });

            if (!res1.ok) throw new Error('사업자등록증 업로드 실패');

            // Upload telecom certificate
            const telecomFormData = new FormData();
            telecomFormData.append('file', telecomFile);
            telecomFormData.append('type', 'telecom_certificate');
            telecomFormData.append('is_within_3months', isWithin3Months ? '1' : '0');

            const res2 = await fetch(`/api/documents/upload/${hospitalId}`, {
                method: 'POST',
                body: telecomFormData
            });

            if (!res2.ok) throw new Error('통신서비스 이용증명원 업로드 실패');

            setSubmitted(true);
        } catch (err) {
            alert(err.message || '업로드 중 오류가 발생했습니다.');
        } finally {
            setUploading(false);
        }
    };

    // 카카오 채널 안내 메시지 렌더링
    const renderKakaoGuide = () => {
        const status = hospital?.kakao_channel_status;
        if (!status || !kakaoGuideMessages[status]) return null;

        const guide = kakaoGuideMessages[status];
        return (
            <div className="card kakao-guide-card">
                <div className="card-title">
                    <span>💬</span>
                    {guide.title}
                </div>
                <div className="kakao-guide-content">
                    {guide.content.split('\n').map((line, i) => (
                        <p key={i}>
                            {line.includes('https://') ? (
                                <>
                                    {line.split('https://')[0]}
                                    <a
                                        href={`https://${line.split('https://')[1]}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="guide-link"
                                    >
                                        https://{line.split('https://')[1]}
                                    </a>
                                </>
                            ) : (
                                line || <br />
                            )}
                        </p>
                    ))}
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="page-wrapper">
                <section className="hero-section">
                    <div className="hero-content">
                        <div className="hero-icon">📄</div>
                        <h1 className="hero-title">서류 제출</h1>
                    </div>
                </section>
                <main className="main-content">
                    <div className="loading-screen">
                        <div className="spinner"></div>
                        <p>정보를 불러오는 중...</p>
                    </div>
                </main>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-wrapper">
                <section className="hero-section">
                    <div className="hero-content">
                        <div className="hero-icon">⚠️</div>
                        <h1 className="hero-title">오류 발생</h1>
                    </div>
                </section>
                <main className="main-content">
                    <div className="card error-screen">
                        <div className="error-icon">❌</div>
                        <h2 className="error-title">접근할 수 없습니다</h2>
                        <p className="error-message">{error}</p>
                    </div>
                </main>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="page-wrapper">
                <section className="hero-section">
                    <div className="hero-content">
                        <div className="hero-icon">✨</div>
                        <h1 className="hero-title">서류 제출 완료</h1>
                        <div className="hospital-name">{hospital?.name}</div>
                    </div>
                </section>
                <main className="main-content">
                    <div className="card success-screen">
                        <div className="success-icon">✅</div>
                        <h2 className="success-title">제출이 완료되었습니다!</h2>
                        <p className="success-message">
                            서류가 성공적으로 제출되었습니다.<br />
                            리비짓 담당자가 검토 후 연락드리겠습니다.<br />
                            <br />
                            감사합니다! 🙏
                        </p>
                    </div>
                </main>
                <footer className="footer">
                    <p>© 2024 리비짓. All rights reserved.</p>
                </footer>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="hero-content">
                    <div className="hero-icon">📄</div>
                    <h1 className="hero-title">리비짓 도입 서류 제출</h1>
                    <p className="hero-subtitle">
                        아래 서류를 업로드해주세요
                    </p>
                    <div className="hospital-name">{hospital?.name}</div>
                </div>
            </section>

            {/* Main Content */}
            <main className="main-content">
                {/* Kakao Channel Guide - 카카오 채널 상태에 따른 안내 */}
                {renderKakaoGuide()}

                {/* Progress Steps */}
                <div className="progress-steps">
                    <div className={`progress-step ${businessFile ? 'completed' : 'active'}`}>
                        <span className="step-number">{businessFile ? '✓' : '1'}</span>
                        <span>사업자등록증</span>
                    </div>
                    <div className={`progress-step ${telecomFile ? 'completed' : businessFile ? 'active' : ''}`}>
                        <span className="step-number">{telecomFile ? '✓' : '2'}</span>
                        <span>통신서비스 이용증명원</span>
                    </div>
                </div>

                {/* Info Alert */}
                <div className="alert alert-info">
                    💡 PDF, JPG, PNG 파일만 업로드 가능합니다. (최대 10MB)
                </div>

                {/* Business Registration */}
                <div className="card">
                    <div className="card-title">
                        <span>📋</span>
                        사업자등록증
                        {businessFile ? (
                            <span className="status-badge uploaded">업로드 완료</span>
                        ) : (
                            <span className="status-badge required">필수</span>
                        )}
                    </div>
                    <p className="card-description">
                        사업자등록증 사본을 업로드해주세요.
                    </p>

                    <div
                        className={`upload-zone ${dragOverBusiness ? 'dragover' : ''} ${businessFile ? 'has-file' : ''}`}
                        onClick={() => businessInputRef.current?.click()}
                        onDrop={(e) => handleDrop('business', e)}
                        onDragOver={(e) => handleDragOver('business', e)}
                        onDragLeave={() => handleDragLeave('business')}
                    >
                        <div className="upload-icon">{businessFile ? '✅' : '📁'}</div>
                        {businessFile ? (
                            <>
                                <p className="upload-text">파일이 선택되었습니다</p>
                                <div className="file-name">
                                    📎 {businessFile.name}
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="upload-text">클릭하거나 파일을 드래그하세요</p>
                                <p className="upload-hint">PDF, JPG, PNG (최대 10MB)</p>
                            </>
                        )}
                    </div>
                    <input
                        ref={businessInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }}
                        onChange={(e) => handleFileSelect('business', e.target.files[0])}
                    />
                </div>

                {/* Telecom Certificate */}
                <div className="card">
                    <div className="card-title">
                        <span>📱</span>
                        통신서비스 이용증명원
                        {telecomFile ? (
                            <span className="status-badge uploaded">업로드 완료</span>
                        ) : (
                            <span className="status-badge required">필수</span>
                        )}
                    </div>
                    <p className="card-description">
                        통신서비스 이용증명원을 업로드해주세요. (3개월 이내 발급분)
                    </p>

                    <div
                        className={`upload-zone ${dragOverTelecom ? 'dragover' : ''} ${telecomFile ? 'has-file' : ''}`}
                        onClick={() => telecomInputRef.current?.click()}
                        onDrop={(e) => handleDrop('telecom', e)}
                        onDragOver={(e) => handleDragOver('telecom', e)}
                        onDragLeave={() => handleDragLeave('telecom')}
                    >
                        <div className="upload-icon">{telecomFile ? '✅' : '📁'}</div>
                        {telecomFile ? (
                            <>
                                <p className="upload-text">파일이 선택되었습니다</p>
                                <div className="file-name">
                                    📎 {telecomFile.name}
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="upload-text">클릭하거나 파일을 드래그하세요</p>
                                <p className="upload-hint">PDF, JPG, PNG (최대 10MB)</p>
                            </>
                        )}
                    </div>
                    <input
                        ref={telecomInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }}
                        onChange={(e) => handleFileSelect('telecom', e.target.files[0])}
                    />

                    {telecomFile && (
                        <div className="checkbox-group">
                            <input
                                type="checkbox"
                                id="within3months"
                                checked={isWithin3Months}
                                onChange={(e) => setIsWithin3Months(e.target.checked)}
                            />
                            <label htmlFor="within3months" className="checkbox-label">
                                본 서류는 <strong>3개월 이내에 발급</strong>된 통신서비스 이용증명원임을 확인합니다.
                            </label>
                        </div>
                    )}
                </div>

                {/* Submit Button */}
                <button
                    className="btn btn-primary btn-lg"
                    onClick={handleSubmit}
                    disabled={!businessFile || !telecomFile || !isWithin3Months || uploading}
                >
                    {uploading ? (
                        <>
                            <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }}></span>
                            업로드 중...
                        </>
                    ) : (
                        <>
                            📤 서류 제출하기
                        </>
                    )}
                </button>
            </main>

            {/* Footer */}
            <footer className="footer">
                <p>© 2024 리비짓. All rights reserved.</p>
            </footer>
        </div>
    );
}

export default SubmitPage;
