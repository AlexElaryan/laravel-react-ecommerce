import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';

import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState(null);

    const refreshUser = useCallback(async () => {
        setLoading(true);
        setAuthError(null);

        try {
            const response = await apiRequest('/api/v1/user');

            const currentUser =
                response?.data?.user ??
                response?.user ??
                response?.data ??
                response;

            if (!currentUser || typeof currentUser !== 'object') {
                throw new Error('Invalid user response from server');
            }

            setUser(currentUser);

            return currentUser;
        } catch (error) {
            if (error.status === 401) {
                setUser(null);
                setAuthError(null);
                return null;
            }

            setAuthError(error);
            throw error;
        } finally {
            setLoading(false);
        }
    }, []);

    const login = useCallback(async (email, password) => {
        setAuthError(null);

        try {
            await apiRequest('/api/v1/login', {
                method: 'POST',
                body: {
                    email,
                    password,
                },
            });

            const authenticatedUser = await refreshUser();

            if (!authenticatedUser) {
                throw new Error('Unable to retrieve authenticated user');
            }

            return authenticatedUser;
        } catch (error) {
            setAuthError(error);
            throw error;
        }
    }, [refreshUser]);

    useEffect(() => {
        refreshUser().catch(() => {});
    }, [refreshUser]);

    const isAuthenticated = Boolean(user);

    const register = useCallback(async (formData) => {
        setAuthError(null);

        try {
            const response = await apiRequest('/api/v1/register', {
                method: 'POST',
                body: formData,
            });

            return response;
        } catch (error) {
            setAuthError(error);
            throw error;
        }
    }, []);

    const logout = useCallback(async () => {
        setAuthError(null);

        try {
            await apiRequest('/api/v1/logout', {
                method: 'POST',
            });

            setUser(null);
        } catch (error) {
            if (error.status === 401) {
                setUser(null);
                return;
            }

            setAuthError(error);
            throw error;
        }
    }, []);

    const contextValue = useMemo(() => ({
        user,
        loading,
        authError,
        isAuthenticated,
        refreshUser,
        login,
        register,
        logout
    }), [user, loading, authError, isAuthenticated, refreshUser, login, register, logout]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider');
    }

    return context;
}