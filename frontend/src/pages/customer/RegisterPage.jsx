import FormInput from '../../components/FormInput.jsx'
import CustomerLayout from '../../layouts/CustomerLayout.jsx'

function RegisterPage() {
  return (
    <CustomerLayout>
      <section className="auth-panel panel">
        <h1>Create an account</h1>
        <p className="muted-text">Registration is a visual placeholder and is not connected.</p>
        <form onSubmit={(event) => event.preventDefault()}>
          <FormInput id="name" label="First name" autoComplete="given-name" required />
          <FormInput id="surname" label="Surname" autoComplete="family-name" required />
          <FormInput id="email" label="Email" type="email" autoComplete="email" required />
          <FormInput id="password" label="Password" type="password" autoComplete="new-password" required />
          <button type="submit">Create account</button>
        </form>
        <p className="auth-switch">Already registered? <a href="#/login">Log in</a></p>
      </section>
    </CustomerLayout>
  )
}

export default RegisterPage
