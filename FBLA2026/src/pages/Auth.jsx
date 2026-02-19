import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Auth.css';

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { signup, login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        navigate('/dashboard');
      } else {
        if (!displayName) {
          setError('Please enter your name');
          setLoading(false);
          return;
        }
        await signup(email, password, displayName);
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Email already in use');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address');
      } else if (err.code === 'auth/user-not-found') {
        setError('No account found with this email');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password');
      } else {
        setError('Failed to ' + (isLogin ? 'login' : 'create account'));
      }
    }

    setLoading(false);
  }

  return (
    <div className="auth-container">
      <div className="auth-split">
        {/* Left Side - Branding */}
        <div className="auth-branding">
          <div className="branding-content">
            <div className="logo-large">📐</div>
            <h1>MathLink Hub</h1>
            <p className="tagline">Master mathematics through peer-to-peer learning</p>
            
            <div className="features-list">
              <div className="feature-item">
                <span className="feature-icon">🫂</span>
                <div className="feature-text">
                  <h3>Interactive Study Sessions</h3>
                  <p>Join live sessions with peers and tutors</p>
                </div>
              </div>
              
              <div className="feature-item">
                <span className="feature-icon">🎒</span>
                <div className="feature-text">
                  <h3>Comprehensive Resources</h3>
                  <p>Access notes, videos, and practice quizzes</p>
                </div>
              </div>
              
              <div className="feature-item">
                <span className="feature-icon">🏆</span>
                <div className="feature-text">
                  <h3>Track Your Progress</h3>
                  <p>Earn points and compete on the leaderboard</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Form */}
        <div className="auth-form-side">
          <div className="auth-box">
            <div className="auth-header">
              <h2>{isLogin ? 'Welcome Back' : 'Get Started'}</h2>
              <p>{isLogin ? 'Login to continue learning' : 'Create your free account'}</p>
            </div>

            <div className="auth-tabs">
              <button 
                className={isLogin ? 'tab active' : 'tab'}
                onClick={() => setIsLogin(true)}
              >
                Login
              </button>
              <button 
                className={!isLogin ? 'tab active' : 'tab'}
                onClick={() => setIsLogin(false)}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {error && <div className="error-message">{error}</div>}

              {!isLogin && (
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Average Joe"
                    required={!isLogin}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                {!isLogin && (
                  <span className="input-hint">Must be at least 6 characters</span>
                )}
              </div>

              <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? (
                  <span className="btn-loading">
                    <span className="spinner"></span>
                    Please wait...
                  </span>
                ) : (
                  isLogin ? 'Login' : 'Create Account'
                )}
              </button>
            </form>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <div className="auth-footer">
              {isLogin ? (
                <p>Don't have an account? <button onClick={() => setIsLogin(false)}>Sign up</button></p>
              ) : (
                <p>Already have an account? <button onClick={() => setIsLogin(true)}>Login</button></p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Auth;