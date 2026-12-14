import FormInput from '../../components/FormInput.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useState } from 'react';


function LoginPage() {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setSubmitting(true);

        try {
            const user = await login(email, password);

            if (user.role === 'admin') {
                window.location.hash = '/admin';
            } else {
                window.location.hash = '/catalog';
            }
        } catch (error) {
            setError(error.data?.message || error.message || 'Login failed');
        } finally {
            setSubmitting(false);
        }
    }

  return (
    <CustomerLayout>
      <section className="auth-panel panel">
        <h1>Log in</h1>
        <p className="muted-text">Sign-in is a visual placeholder and is not connected.</p>
        <form
            onSubmit={handleSubmit}
          >
          <FormInput id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <FormInput id="password" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />

          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">New here? <a href="#/register">Create an account</a></p>
      </section>
    </CustomerLayout>
  )
}

export default LoginPage
