import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './Progress.css';

function Progress() {
  const { userProfile } = useAuth();

  return (
    <>
      <Navbar />
      <div className="progress-container">
        <header className="progress-header">
          <h1>Your Progress</h1>
          <p>Track your math learning journey</p>
        </header>

        <div className="stats-overview">
          <div className="overview-card">
            <div className="overview-icon">🏆</div>
            <div className="overview-content">
              <h3>{userProfile?.points || 0}</h3>
              <p>Total Points Earned</p>
            </div>
          </div>

          <div className="overview-card">
            <div className="overview-icon">🔥</div>
            <div className="overview-content">
              <h3>{userProfile?.streak || 1}</h3>
              <p>Day Login Streak</p>
            </div>
          </div>

          <div className="overview-card">
            <div className="overview-icon">✔️</div>
            <div className="overview-content">
              <h3>{userProfile?.completedQuizzes || 0}</h3>
              <p>Quizzes Completed</p>
            </div>
          </div>

          <div className="overview-card">
            <div className="overview-icon">🎒</div>
            <div className="overview-content">
              <h3>{userProfile?.attendedSessions || 0}</h3>
              <p>Sessions Attended</p>
            </div>
          </div>
        </div>

        <div className="progress-grid">
          <div className="progress-card">
            <h2>📊 Activity Summary</h2>
            <div className="activity-stats">
              <div className="activity-row">
                <span className="activity-label">Account Created</span>
                <span className="activity-value">
                  {userProfile?.createdAt?.toDate().toLocaleDateString() || 'N/A'}
                </span>
              </div>
              <div className="activity-row">
                <span className="activity-label">Last Login</span>
                <span className="activity-value">
                  {userProfile?.lastLoginDate?.toDate().toLocaleDateString() || 'N/A'}
                </span>
              </div>
              <div className="activity-row">
                <span className="activity-label">Sessions Hosted</span>
                <span className="activity-value">
                  {userProfile?.sessionsHosted || 0}
                </span>
              </div>
              <div className="activity-row">
                <span className="activity-label">Resources Uploaded</span>
                <span className="activity-value">
                  {userProfile?.resourcesUploaded || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="progress-card">
            <h2>🎯 Achievement Progress</h2>
            <div className="achievements-list">
              <div className={userProfile?.points >= 50 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">⭐</span>
                <div className="achievement-info">
                  <h4>First Steps</h4>
                  <p>Earn 50 points</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.points >= 50 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.points >= 100 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">💫</span>
                <div className="achievement-info">
                  <h4>Rising Star</h4>
                  <p>Earn 100 points</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.points >= 100 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.completedQuizzes >= 5 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">🎯</span>
                <div className="achievement-info">
                  <h4>Quiz Master</h4>
                  <p>Complete 5 quizzes</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.completedQuizzes >= 5 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.attendedSessions >= 3 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">👥</span>
                <div className="achievement-info">
                  <h4>Team Player</h4>
                  <p>Attend 3 study sessions</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.attendedSessions >= 3 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.sessionsHosted >= 1 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">🎓</span>
                <div className="achievement-info">
                  <h4>Session Leader</h4>
                  <p>Host your first study session</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.sessionsHosted >= 1 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.resourcesUploaded >= 1 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">📤</span>
                <div className="achievement-info">
                  <h4>Contributor</h4>
                  <p>Upload your first resource</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.resourcesUploaded >= 1 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.streak >= 7 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">🔥</span>
                <div className="achievement-info">
                  <h4>On Fire</h4>
                  <p>Reach a 7 day login streak</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.streak >= 7 ? '✓' : '🔒'}
                </span>
              </div>

              <div className={userProfile?.points >= 500 ? 'achievement unlocked' : 'achievement locked'}>
                <span className="achievement-icon">👑</span>
                <div className="achievement-info">
                  <h4>Math Champion</h4>
                  <p>Earn 500 points</p>
                </div>
                <span className="achievement-status">
                  {userProfile?.points >= 500 ? '✓' : '🔒'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Progress;