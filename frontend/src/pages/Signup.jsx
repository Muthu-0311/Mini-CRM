import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaEye, FaEyeSlash } from 'react-icons/fa';
import { useAuth } from '../hooks/useAuth';
import { validateSignup } from '../utils/validation';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setServerError('');

    const validationErrors = validateSignup(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);

    try {
      await signup(form.name, form.email, form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Signup failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create an account</h1>

        <p
          style={{
            color: 'var(--text-muted)',
            marginTop: 0,
          }}
        >
          Start managing your contacts
        </p>

        {serverError && (
          <div className="alert alert-error">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="name">Full Name</label>

            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
            />

            {errors.name && (
              <div className="field-error">
                {errors.name}
              </div>
            )}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email">Email</label>

            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
            />

            {errors.email && (
              <div className="field-error">
                {errors.email}
              </div>
            )}
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password">Password</label>

            <div className="password-input">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? 'Hide password' : 'Show password'
                }
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {errors.password && (
              <div className="field-error">
                {errors.password}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}// import { useState } from 'react';
// import { Link, useNavigate } from 'react-router-dom';
// import { useAuth } from '../hooks/useAuth';
// import { validateSignup } from '../utils/validation';

// export default function Signup() {
//   const { signup } = useAuth();
//   const navigate = useNavigate();

//   const [form, setForm] = useState({ name: '', email: '', password: '' });
//   const [errors, setErrors] = useState({});
//   const [serverError, setServerError] = useState('');
//   const [submitting, setSubmitting] = useState(false);

//   const handleChange = (e) => {
//     setForm({ ...form, [e.target.name]: e.target.value });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setServerError('');
//     const validationErrors = validateSignup(form);
//     setErrors(validationErrors);
//     if (Object.keys(validationErrors).length > 0) return;

//     setSubmitting(true);
//     try {
//       await signup(form.name, form.email, form.password);
//       navigate('/dashboard', { replace: true });
//     } catch (err) {
//       setServerError(err.response?.data?.message || 'Signup failed. Please try again.');
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="auth-page">
//       <div className="auth-card">
//         <h1>Create an account</h1>
//         <p style={{ color: 'var(--text-muted)', marginTop: 0 }}>Start managing your contacts</p>

//         {serverError && <div className="alert alert-error">{serverError}</div>}

//         <form onSubmit={handleSubmit} noValidate>
//           <div className="form-group">
//             <label htmlFor="name">Full name</label>
//             <input id="name" name="name" type="text" value={form.name} onChange={handleChange} autoComplete="name" />
//             {errors.name && <div className="field-error">{errors.name}</div>}
//           </div>

//           <div className="form-group">
//             <label htmlFor="email">Email</label>
//             <input
//               id="email"
//               name="email"
//               type="email"
//               value={form.email}
//               onChange={handleChange}
//               autoComplete="email"
//             />
//             {errors.email && <div className="field-error">{errors.email}</div>}
//           </div>

//           <div className="form-group">
//             <label htmlFor="password">Password</label>
//             <input
//               id="password"
//               name="password"
//               type="password"
//               value={form.password}
//               onChange={handleChange}
//               autoComplete="new-password"
//             />
//             {errors.password && <div className="field-error">{errors.password}</div>}
//           </div>

//           <button type="submit" className="btn btn-primary" disabled={submitting}>
//             {submitting ? 'Creating account...' : 'Sign Up'}
//           </button>
//         </form>

//         <p className="auth-switch">
//           Already have an account? <Link to="/login">Sign in</Link>
//         </p>
//       </div>
//     </div>
//   );
// }
