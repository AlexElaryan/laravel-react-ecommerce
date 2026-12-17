import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

function AdminLayout({ children }) {
    const { user, logout } = useAuth();

    const [loggingOut, setLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    async function handleLogout() {
        if (loggingOut) return;

        setLoggingOut(true);
        setLogoutError('');

        try {
            await logout();
            window.location.hash = '/catalog';
        } catch (error) {
            setLogoutError(
                error.data?.message || error.message || 'Logout failed.'
            );
        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <div className="admin-shell">
            <header className="admin-header">
                <a className="brand" href="#/admin">
                    Store Admin
                </a>

                <nav className="main-nav" aria-label="Admin navigation">
                    <a href="#/admin">Dashboard</a>
                    <a href="#/admin/statistics">Statistics</a>
                    <a href="#/admin/products">Products</a>
                    <a href="#/admin/orders">Orders</a>
                    <a href="#/catalog">View Store</a>
                </nav>

                <div className="admin-user">
                    <span className="muted-text">
                        {user?.name}
                    </span>

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                    >
                        {loggingOut ? 'Logging out...' : 'Log out'}
                    </button>
                </div>
            </header>

            {logoutError && (
                <p role="alert" className="error-message">
                    {logoutError}
                </p>
            )}

            <main className="page-container admin-content">
                {children}
            </main>
        </div>
    );
}

export default AdminLayout;
