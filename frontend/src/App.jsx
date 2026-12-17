import { useEffect, useState } from 'react';

import { useAuth } from './contexts/AuthContext.jsx';

import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminOrderDetailsPage from './pages/admin/AdminOrderDetailsPage.jsx';
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx';
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx';
import StatisticsPage from './pages/admin/StatisticsPage.jsx';
import ProductFormPage from './pages/admin/ProductFormPage.jsx';

import CartPage from './pages/customer/CartPage.jsx';
import CatalogPage from './pages/customer/CatalogPage.jsx';
import CheckoutPage from './pages/customer/CheckoutPage.jsx';
import CustomerOrderDetailsPage from './pages/customer/CustomerOrderDetailsPage.jsx';
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage.jsx';
import LoginPage from './pages/customer/LoginPage.jsx';
import ProductDetailsPage from './pages/customer/ProductDetailsPage.jsx';
import RegisterPage from './pages/customer/RegisterPage.jsx';

function App() {
    const [route, setRoute] = useState(
        () => window.location.hash.slice(1) || '/catalog'
    );

    const { user, loading } = useAuth();

    useEffect(() => {
        const updateRoute = () => {
            setRoute(window.location.hash.slice(1) || '/catalog');
        };

        window.addEventListener('hashchange', updateRoute);

        return () => {
            window.removeEventListener('hashchange', updateRoute);
        };
    }, []);

    const isAdminRoute =
        route === '/admin' || route.startsWith('/admin/');

    const isCustomerRoute =
        route === '/cart' ||
        route === '/checkout' ||
        route === '/orders' ||
        route.startsWith('/orders/');

    const isGuestRoute =
        route === '/login' || route === '/register';

    const requiresAuthentication =
        isAdminRoute || isCustomerRoute || isGuestRoute;

    function getHomeRoute(authenticatedUser) {
        return authenticatedUser?.role === 'admin'
            ? '/admin'
            : '/catalog';
    }

    let redirectTo = null;

    if (!loading) {
        if (isAdminRoute) {
            if (!user) {
                redirectTo = '/login';
            } else if (user.role !== 'admin') {
                redirectTo = getHomeRoute(user);
            }
        } else if (isCustomerRoute) {
            if (!user) {
                redirectTo = '/login';
            } else if (user.role !== 'customer') {
                redirectTo = getHomeRoute(user);
            }
        } else if (isGuestRoute && user) {
            redirectTo = getHomeRoute(user);
        }
    }

    useEffect(() => {
        if (redirectTo && redirectTo !== route) {
            window.location.hash = redirectTo;
        }
    }, [redirectTo, route]);

    if (requiresAuthentication && loading) {
        return (
            <main className="page-container">
                <p>Checking authentication...</p>
            </main>
        );
    }

    if (redirectTo) {
        return (
            <main className="page-container">
                <p>Redirecting...</p>
            </main>
        );
    }

    if (route === '/cart') return <CartPage />;
    if (route === '/checkout') return <CheckoutPage />;
    if (route === '/orders') return <CustomerOrdersPage />;

    if (route.startsWith('/orders/')) {
        return <CustomerOrderDetailsPage />;
    }

    if (route === '/login') return <LoginPage />;
    if (route === '/register') return <RegisterPage />;

    if (route.startsWith('/products/')) {
        return <ProductDetailsPage />;
    }

    if (route === '/admin') return <AdminDashboardPage />;
    if (route === '/admin/statistics') return <StatisticsPage />;
    if (route === '/admin/products') return <AdminProductsPage />;

    if (
        route === '/admin/products/new' ||
        route.startsWith('/admin/products/edit/')
    ) {
        return <ProductFormPage />;
    }

    if (route === '/admin/orders') return <AdminOrdersPage />;

    if (route.startsWith('/admin/orders/')) {
        return <AdminOrderDetailsPage />;
    }

    return <CatalogPage />;
}

export default App;