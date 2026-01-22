import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newUsername, setNewUsername] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newName, setNewName] = useState('');
    const [newRole, setNewRole] = useState('admin');
    const [error, setError] = useState('');
    const { user } = useAuth();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/users');
            if (res.ok) {
                const data = await res.json();
                setUsers(data);
            }
        } catch (error) {
            console.error('Failed to fetch users', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: newUsername,
                    password: newPassword,
                    name: newName,
                    role: newRole
                })
            });

            if (res.ok) {
                setShowCreateModal(false);
                setNewUsername('');
                setNewPassword('');
                setNewName('');
                setNewRole('admin');
                fetchUsers();
            } else {
                const data = await res.json();
                setError(data.error || '사용자 생성 실패');
            }
        } catch (error) {
            setError('사용자 생성 실패');
        }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('이 사용자를 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
            if (res.ok) {
                fetchUsers();
            } else {
                alert('삭제 실패');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
        }
    };

    const handleResetPassword = async (id) => {
        const newPw = prompt('새 비밀번호를 입력하세요:');
        if (!newPw) return;

        try {
            const res = await fetch(`/api/users/${id}/reset-password`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newPassword: newPw })
            });

            if (res.ok) {
                alert('비밀번호가 변경되었습니다');
            } else {
                alert('비밀번호 변경 실패');
            }
        } catch (error) {
            console.error('Error resetting password:', error);
        }
    };

    if (loading) return <div>로딩 중...</div>;

    return (
        <div>
            <div className="flex-between" style={{ marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 600, marginBottom: '8px' }}>사용자 관리</h1>
                    <h3 className="text-lg font-semibold">관리자 계정 목록 및 관리</h3>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="btn btn-primary"
                >
                    사용자 생성
                </button>
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#F9FAFB' }}>
                        <tr>
                            <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '500', color: '#4B5563' }}>이름</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '500', color: '#4B5563' }}>아이디</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '500', color: '#4B5563' }}>권한</th>
                            <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '500', color: '#4B5563' }}>생성일</th>
                            <th style={{ padding: '1rem', textAlign: 'right', fontWeight: '500', color: '#4B5563' }}>관리</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u.id} style={{ borderTop: '1px solid #E5E7EB' }}>
                                <td style={{ padding: '1rem' }}>{u.name}</td>
                                <td style={{ padding: '1rem' }}>{u.username}</td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '9999px',
                                        fontSize: '0.75rem',
                                        backgroundColor: u.role === 'master' ? '#FEE2E2' : '#DBEAFE',
                                        color: u.role === 'master' ? '#991B1B' : '#1E40AF'
                                    }}>
                                        {u.role === 'master' ? '마스터' : '관리자'}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', color: '#6B7280' }}>
                                    {new Date(u.created_at).toLocaleDateString('ko-KR')}
                                </td>
                                <td style={{ padding: '1rem', textAlign: 'right' }}>
                                    {u.id !== user.id && (
                                        <>
                                            <button
                                                className="btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleResetPassword(u.id);
                                                }}
                                                style={{
                                                    marginRight: '8px',
                                                    padding: '6px 12px',
                                                    fontSize: '0.875rem',
                                                    backgroundColor: '#EFF6FF',
                                                    color: '#2563EB',
                                                    border: 'none',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                비밀번호 변경
                                            </button>
                                            <button
                                                className="btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteUser(u.id);
                                                }}
                                                style={{
                                                    padding: '6px 12px',
                                                    fontSize: '0.875rem',
                                                    backgroundColor: '#FEF2F2',
                                                    color: '#DC2626',
                                                    border: 'none',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                삭제
                                            </button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Create User Modal */}
            {showCreateModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center'
                }}>
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '8px', width: '400px' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>사용자 생성</h2>
                        {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
                        <form onSubmit={handleCreateUser}>
                            <div style={{ marginBottom: '12px' }}>
                                <input
                                    type="text"
                                    placeholder="이름"
                                    value={newName}
                                    onChange={e => setNewName(e.target.value)}
                                    style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <input
                                    type="text"
                                    placeholder="아이디"
                                    value={newUsername}
                                    onChange={e => setNewUsername(e.target.value)}
                                    style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <input
                                    type="password"
                                    placeholder="비밀번호"
                                    value={newPassword}
                                    onChange={e => setNewPassword(e.target.value)}
                                    style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                    required
                                />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <select
                                    value={newRole}
                                    onChange={e => setNewRole(e.target.value)}
                                    style={{ width: '100%', height: '48px', padding: '0 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', boxSizing: 'border-box' }}
                                >
                                    <option value="admin">관리자</option>
                                    <option value="master">마스터</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    style={{ height: '48px', padding: '0 24px', backgroundColor: '#E5E7EB', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem' }}
                                >
                                    취소
                                </button>
                                <button
                                    type="submit"
                                    style={{ height: '48px', padding: '0 24px', backgroundColor: '#2563EB', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 600 }}
                                >
                                    생성
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Users;
