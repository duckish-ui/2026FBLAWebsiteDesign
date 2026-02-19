import { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './Leaderboard.css';

function Leaderboard() {
  const { currentUser, userProfile } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  async function fetchLeaderboard() {
    try {
      const usersQuery = query(
        collection(db, 'users'),
        limit(50)
      );
      
      const snapshot = await getDocs(usersQuery);
      const users = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort by weekly points on client side
      users.sort((a, b) => (b.weeklyPoints || 0) - (a.weeklyPoints || 0));
      
      // Take top 10
      setLeaderboard(users.slice(0, 10));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading leaderboard...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="leaderboard-container">
        <header className="leaderboard-header">
          <h1>🏆 Weekly Leaderboard</h1>
          <p>Top students this week - Winner gets extra credit!</p>
        </header>

        <div className="prize-banner">
          <h2>🎁 This Week's Prize</h2>
          <div className="prize-amount">10 Points Extra Credit</div>
          <p>Resets every Sunday at midnight</p>
        </div>

        <div className="your-rank">
          <h3>Your Position</h3>
          <div className="rank-card">
            <div className="rank-position">
              #{leaderboard.findIndex(u => u.id === currentUser?.uid) + 1 || '—'}
            </div>
            <div className="rank-info">
              <p className="rank-name">{currentUser?.displayName}</p>
              <p className="rank-points">{userProfile?.weeklyPoints || 0} points this week</p>
            </div>
          </div>
        </div>

        <div className="leaderboard-list">
          <h3>Top 10 Students</h3>
          
          {leaderboard.length === 0 ? (
            <p className="empty-state">No rankings yet. Be the first!</p>
          ) : (
            <div className="rankings">
              {leaderboard.map((user, index) => (
                <div 
                  key={user.id} 
                  className={`rank-item ${user.id === currentUser?.uid ? 'current-user' : ''} ${index < 3 ? 'top-three' : ''}`}
                >
                  <div className="rank-number">
                    {index === 0 && '🥇'}
                    {index === 1 && '🥈'}
                    {index === 2 && '🥉'}
                    {index > 2 && `#${index + 1}`}
                  </div>
                  
                  <div className="rank-details">
                    <p className="user-name">{user.displayName}</p>
                    <p className="user-stats">
                      {user.weeklyPoints || 0} points • {user.completedQuizzes || 0} quizzes • {user.attendedSessions || 0} sessions
                    </p>
                  </div>

                  <div className="rank-badge">
                    {user.weeklyPoints || 0} pts
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="leaderboard-info">
          <h3>How to Climb the Leaderboard</h3>
          <div className="info-grid">
            <div className="info-card">
              <span className="info-icon">📚</span>
              <h4>Create Sessions</h4>
              <p>+25 points each</p>
            </div>
            <div className="info-card">
              <span className="info-icon">🤝</span>
              <h4>Join Sessions</h4>
              <p>+15 points each</p>
            </div>
            <div className="info-card">
              <span className="info-icon">📖</span>
              <h4>Upload Resources</h4>
              <p>+20 points each</p>
            </div>
            <div className="info-card">
              <span className="info-icon">✅</span>
              <h4>Complete Quizzes</h4>
              <p>+10 points each</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Leaderboard;