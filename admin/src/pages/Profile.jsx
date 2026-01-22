import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function Profile() {
    const { user } = useAuth();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');

        if (newPassword !== confirmPassword) {
            setError('새 비밀번호가 일치하지 않습니다');
            return;
        }

        try {
            const res = await fetch('/api/users/me/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword, newPassword })
            });

            if (res.ok) {
                setMessage('비밀번호가 변경되었습니다');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            } else {
                const data = await res.json();
                setError(data.error || '비밀번호 변경 실패');
            }
        } catch (error) {
            setError('비밀번호 변경 실패');
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '2rem' }}>내 프로필</h1>

            <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div style={{ marginBottom: '2rem' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>사용자 정보</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '1rem', alignItems: 'center' }}>
                        <div style={{ color: '#4B5563', fontWeight: '500' }}>이름:</div>
                        <div>{user?.name}</div>
                        <div style={{ color: '#4B5563', fontWeight: '500' }}>아이디:</div>
                        <div>{user?.username}</div>
                        <div style={{ color: '#4B5563', fontWeight: '500' }}>권한:</div>
                        <div>
                            <span style={{
                                padding: '0.25rem 0.5rem',
                                borderRadius: '9999px',
                                fontSize: '0.75rem',
                                backgroundColor: user?.role === 'master' ? '#FEE2E2' : '#DBEAFE',
                                color: user?.role === 'master' ? '#991B1B' : '#1E40AF'
                            }}>
                                {user?.role === 'master' ? '마스터' : '관리자'}
                            </span>
                        </div>
                    </div>
                </div>

                <hr style={{ border: '0', borderTop: '1px solid #E5E7EB', margin: '2rem 0' }} />

                <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>비밀번호 변경</h2>
                    {message && <div style={{ color: '#059669', marginBottom: '1rem', backgroundColor: '#ECFDF5', padding: '0.75rem', borderRadius: '4px' }}>{message}</div>}
                    {error && <div style={{ color: '#DC2626', marginBottom: '1rem', backgroundColor: '#FEE2E2', padding: '0.75rem', borderRadius: '4px' }}>{error}</div>}

                    <form onSubmit={handleChangePassword}>
                        <div style={{ marginBottom: '12px' }}>
                            <input
                                type="password"
                                placeholder="현재 비밀번호"
                                value={currentPassword}
                                onChange={e => setCurrentPassword(e.target.value)}
                                style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: '12px' }}>
                            <input
                                type="password"
                                placeholder="새 비밀번호"
                                value={newPassword}
                                onChange={e => setNewPassword(e.target.value)}
                                style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ marginBottom: '20px' }}>
                            <input
                                type="password"
                                placeholder="새 비밀번호 확인"
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                required
                            />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <button
                                type="submit"
                                style={{ height: '48px', padding: '0 24px', backgroundColor: '#2563EB', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 600 }}
                            >
                                비밀번호 변경
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default Profile;
