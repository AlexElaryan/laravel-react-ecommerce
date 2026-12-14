import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

function Header() {
    const { user, loading, isAuthenticated, logout } = useAuth();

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
        <header className="site-header">
            <div className="header-inner">
                <a className="brand" href="#/catalog">
                    Store
                </a>

                <nav className="main-nav" aria-label="Main navigation">
                    <a href="#/catalog">Shop</a>

                    {!loading && user?.role === 'customer' && (
                        <>
                            <a href="#/orders">My Orders</a>
                            <a href="#/cart">Cart</a>
                        </>
                    )}

                    {!loading && user?.role === 'admin' && (
                        <a href="#/admin">Admin</a>
                    )}

                    {!loading && !isAuthenticated && (
                        <>
                            <a href="#/login">Log in</a>
                            <a href="#/register">Register</a>
                        </>
                    )}

                    {!loading && isAuthenticated && (
                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                        >
                            {loggingOut ? 'Logging out...' : 'Log out'}
                        </button>
                    )}
                </nav>

                {logoutError && (
                    <p role="alert" className="error-message">
                        {logoutError}
                    </p>
                )}
            </div>
        </header>
    );
}

export default Header;
