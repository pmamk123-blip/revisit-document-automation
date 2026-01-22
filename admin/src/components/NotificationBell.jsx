import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

function NotificationBell() {
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [loading, setLoading] = useState(false);
    const [readNotifications, setReadNotifications] = useState(() => {
        const saved = localStorage.getItem('readNotifications');
        return saved ? JSON.parse(saved) : [];
    });
    const [dismissedNotifications, setDismissedNotifications] = useState(() => {
        const saved = localStorage.getItem('dismissedNotifications');
        return saved ? JSON.parse(saved) : [];
    });
    const dropdownRef = useRef(null);

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        localStorage.setItem('readNotifications', JSON.stringify(readNotifications));
    }, [readNotifications]);

    useEffect(() => {
        localStorage.setItem('dismissedNotifications', JSON.stringify(dismissedNotifications));
    }, [dismissedNotifications]);

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const [remindersRes, overdueRes] = await Promise.all([
                fetch('/api/hospitals/reminders/today'),
                fetch('/api/hospitals/overdue/documents')
            ]);

            const reminders = await remindersRes.json();
            const overdue = await overdueRes.json();

            const allNotifications = [];

            reminders.forEach(hospital => {
                allNotifications.push({
                    id: `reminder-${hospital.id}`,
                    type: 'reminder',
                    title: '📅 리마인더 알림',
                    message: `${hospital.name} - 오늘 리마인더 예정`,
                    hospitalId: hospital.id,
                    priority: 'high'
                });
            });

            overdue.forEach(hospital => {
                allNotifications.push({
                    id: `overdue-${hospital.id}`,
                    type: 'overdue',
                    title: '⚠️ 서류 미제출 경과',
                    message: `${hospital.name} - ${hospital.days_elapsed}일 경과`,
                    hospitalId: hospital.id,
                    priority: 'medium'
                });
            });

            setNotifications(allNotifications);
        } catch (error) {
            console.error('Error fetching notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = (notificationId) => {
        if (!readNotifications.includes(notificationId)) {
            setReadNotifications([...readNotifications, notificationId]);
        }
    };

    const dismissNotification = (e, notificationId) => {
        e.preventDefault();
        e.stopPropagation();
        setDismissedNotifications([...dismissedNotifications, notificationId]);
    };

    const clearAllDismissed = () => {
        setDismissedNotifications([]);
        setReadNotifications([]);
    };

    // 삭제되지 않은 알림만 필터링
    const visibleNotifications = notifications.filter(n => !dismissedNotifications.includes(n.id));
    // 읽지 않은 알림 수
    const unreadCount = visibleNotifications.filter(n => !readNotifications.includes(n.id)).length;
    const highPriorityUnread = visibleNotifications.filter(n => n.priority === 'high' && !readNotifications.includes(n.id)).length;

    return (
        <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
                onClick={() => setShowDropdown(!showDropdown)}
                style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '8px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                }}
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {unreadCount > 0 && (
                    <span style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        backgroundColor: highPriorityUnread > 0 ? '#DC2626' : '#F59E0B',
                        color: 'white',
                        borderRadius: '50%',
                        width: '18px',
                        height: '18px',
                        fontSize: '0.7rem',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {showDropdown && (
                <div style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: '8px',
                    width: '360px',
                    maxHeight: '400px',
                    overflowY: 'auto',
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                    zIndex: 1000,
                    border: '1px solid #E5E7EB'
                }}>
                    <div style={{
                        padding: '16px',
                        borderBottom: '1px solid #E5E7EB',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span style={{ fontWeight: 600, fontSize: '1rem' }}>알림</span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                onClick={fetchNotifications}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#6B7280',
                                    fontSize: '0.75rem'
                                }}
                            >
                                {loading ? '로딩...' : '새로고침'}
                            </button>
                            {dismissedNotifications.length > 0 && (
                                <button
                                    onClick={clearAllDismissed}
                                    style={{
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#2563EB',
                                        fontSize: '0.75rem'
                                    }}
                                >
                                    초기화
                                </button>
                            )}
                        </div>
                    </div>

                    {visibleNotifications.length === 0 ? (
                        <div style={{
                            padding: '40px 20px',
                            textAlign: 'center',
                            color: '#6B7280'
                        }}>
                            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔔</div>
                            <p>새로운 알림이 없습니다.</p>
                        </div>
                    ) : (
                        <div>
                            {visibleNotifications.map(notification => {
                                const isRead = readNotifications.includes(notification.id);
                                return (
                                    <Link
                                        key={notification.id}
                                        to={`/hospitals/${notification.hospitalId}`}
                                        onClick={() => {
                                            markAsRead(notification.id);
                                            setShowDropdown(false);
                                        }}
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '12px 16px',
                                            borderBottom: '1px solid #F3F4F6',
                                            textDecoration: 'none',
                                            color: 'inherit',
                                            backgroundColor: isRead ? 'white' : (notification.priority === 'high' ? '#FEF3C7' : '#F0F9FF'),
                                            opacity: isRead ? 0.7 : 1
                                        }}
                                    >
                                        <div style={{ flex: 1 }}>
                                            <div style={{
                                                fontSize: '0.75rem',
                                                color: notification.type === 'reminder' ? '#B45309' : '#DC2626',
                                                fontWeight: 600,
                                                marginBottom: '4px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}>
                                                {notification.title}
                                                {!isRead && (
                                                    <span style={{
                                                        width: '6px',
                                                        height: '6px',
                                                        borderRadius: '50%',
                                                        backgroundColor: '#2563EB'
                                                    }}></span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '0.875rem', color: '#374151' }}>
                                                {notification.message}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => dismissNotification(e, notification.id)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                padding: '4px 8px',
                                                color: '#9CA3AF',
                                                fontSize: '1rem'
                                            }}
                                            title="알림 삭제"
                                        >
                                            ✕
                                        </button>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {visibleNotifications.length > 0 && (
                        <div style={{
                            padding: '12px 16px',
                            borderTop: '1px solid #E5E7EB',
                            textAlign: 'center'
                        }}>
                            <Link
                                to="/"
                                onClick={() => setShowDropdown(false)}
                                style={{
                                    color: '#2563EB',
                                    textDecoration: 'none',
                                    fontSize: '0.875rem',
                                    fontWeight: 500
                                }}
                            >
                                대시보드에서 모두 보기
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default NotificationBell;
