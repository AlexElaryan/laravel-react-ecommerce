import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { apiRequest } from '../services/api.js';

const CartContext = createContext(null);

export function CartProvider({ children }) {
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const refreshCart = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await apiRequest('/api/v1/cart');

            const cartData =
                response?.data?.cart ??
                response?.data ??
                response;

            setCart(cartData);

            return cartData;
        } catch (error) {
            if (error.status === 401) {
                setCart(null);
                setError('');
                return null;
            }

            setError(
                error.data?.message ||
                error.message ||
                'Failed to load cart.'
            );

            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const addItem = useCallback(async (productId, quantity = 1) => {
        setError('');

        try {
            const response = await apiRequest('/api/v1/cart/items', {
                method: 'POST',
                body: {
                    product_id: productId,
                    quantity,
                },
            });

            await refreshCart();

            return response;
        } catch (error) {
            setError(
                error.data?.message ||
                error.message ||
                'Failed to add product to cart.'
            );

            throw error;
        }
    }, [refreshCart]);

    useEffect(() => {
        refreshCart().catch(() => {});
    }, [refreshCart]);

    const contextValue = useMemo(() => ({
        cart,
        loading,
        error,
        refreshCart,
        addItem,
    }), [cart, loading, error, refreshCart, addItem]);

    return (
        <CartContext.Provider value={contextValue}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error('useCart must be used inside CartProvider');
    }

    return context;
}