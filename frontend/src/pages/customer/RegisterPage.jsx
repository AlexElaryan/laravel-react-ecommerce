import { useState } from 'react';

import FormInput from '../../components/FormInput.jsx';
import CustomerLayout from '../../layouts/CustomerLayout.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function RegisterPage() {
    const { register } = useAuth();

    const [formData, setFormData] = useState({
        name: '',
        surname: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const [fieldErrors, setFieldErrors] = useState({});
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: [],
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setFieldErrors({});
        setSubmitting(true);

        try {
            await register(formData);

            window.location.hash = '/login';
        } catch (error) {
            setError(
                error.data?.message ||
                error.message ||
                'Registration failed.'
            );

            if (error.data?.errors) {
                setFieldErrors(error.data.errors);
            }
        } finally {
            setSubmitting(false);
        }
    }

    function getFieldError(field) {
        return fieldErrors[field]?.[0] || '';
    }

    return (
        <CustomerLayout>
            <section className="auth-panel panel">
                <h1>Create an account</h1>

                <p className="muted-text">
                    Enter your information to create an account.
                </p>

                <form onSubmit={handleSubmit}>
                    <FormInput
                        id="name"
                        name="name"
                        label="First name"
                        autoComplete="given-name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                    />
                    {getFieldError('name') && (
                        <p className="error-message" role="alert">
                            {getFieldError('name')}
                        </p>
                    )}

                    <FormInput
                        id="surname"
                        name="surname"
                        label="Surname"
                        autoComplete="family-name"
                        value={formData.surname}
                        onChange={handleChange}
                        required
                    />
                    {getFieldError('surname') && (
                        <p className="error-message" role="alert">
                            {getFieldError('surname')}
                        </p>
                    )}

                    <FormInput
                        id="email"
                        name="email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />
                    {getFieldError('email') && (
                        <p className="error-message" role="alert">
                            {getFieldError('email')}
                        </p>
                    )}

                    <FormInput
                        id="password"
                        name="password"
                        label="Password"
                        type="password"
                        autoComplete="new-password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                    {getFieldError('password') && (
                        <p className="error-message" role="alert">
                            {getFieldError('password')}
                        </p>
                    )}

                    <FormInput
                        id="password_confirmation"
                        name="password_confirmation"
                        label="Confirm password"
                        type="password"
                        autoComplete="new-password"
                        value={formData.password_confirmation}
                        onChange={handleChange}
                        required
                    />

                    {error && (
                        <p className="error-message" role="alert">
                            {error}
                        </p>
                    )}

                    <button type="submit" disabled={submitting}>
                        {submitting ? 'Creating account...' : 'Create account'}
                    </button>
                </form>

                <p className="auth-switch">
                    Already registered? <a href="#/login">Log in</a>
                </p>
            </section>
        </CustomerLayout>
    );
}

export default RegisterPage;
