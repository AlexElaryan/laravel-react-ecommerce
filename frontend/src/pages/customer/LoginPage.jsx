import FormInput from '../../components/FormInput.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'

function LoginPage() {
  return (
    <CustomerLayout>
      <section className="auth-panel panel">
        <h1>Log in</h1>
        <p className="muted-text">Sign-in is a visual placeholder and is not connected.</p>
        <form onSubmit={(event) => event.preventDefault()}>
          <FormInput id="email" label="Email" type="email" autoComplete="email" required />
          <FormInput id="password" label="Password" type="password" autoComplete="current-password" required />
          <button type="submit">Log in</button>
        </form>
        <p className="auth-switch">New here? <a href="#/register">Create an account</a></p>
      </section>
    </CustomerLayout>
  )
}

export default LoginPage
