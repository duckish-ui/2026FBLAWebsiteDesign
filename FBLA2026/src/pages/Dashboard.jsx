import { useState, useEffect, useCallback } from 'react';
import { collection, query, where, getDocs, limit, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './Dashboard.css';

function Dashboard() {
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const [upcomingSessions, setUpcomingSessions] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [starredResources, setStarredResources] = useState([]);
  const [recentlyViewedResources, setRecentlyViewedResources] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!currentUser) return;

    try {
      // Fetch upcoming sessions — no status filter so all sessions show up
      const sessionsSnapshot = await getDocs(collection(db, 'sessions'));
      const allSessions = sessionsSnapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      // Only show sessions the user has joined or created that are in the future
      const now = new Date();
      const upcomingFiltered = allSessions
        .filter(s => {
          const isParticipant = s.participants?.includes(currentUser.uid);
          const isCreator = s.createdBy === currentUser.uid;
          const sessionDate = s.date?.toDate ? s.date.toDate() : new Date(s.date);
          return (isParticipant || isCreator) && sessionDate >= now;
        })
        .sort((a, b) => {
          const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
          const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
          return dateA - dateB;
        })
        .slice(0, 3);

      setUpcomingSessions(upcomingFiltered);

      // Fetch all resources
      const resourcesSnapshot = await getDocs(collection(db, 'resources'));
      const allResources = resourcesSnapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      // Sort by created date for recent resources
      const sortedResources = [...allResources].sort((a, b) => {
        const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      setRecentResources(sortedResources.slice(0, 3));

      // Fetch user's starred and recently viewed
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();

        if (userData.starredResources && userData.starredResources.length > 0) {
          const starred = allResources
            .filter(r => userData.starredResources.includes(r.id))
            .slice(0, 3);
          setStarredResources(starred);
        }

        if (userData.recentlyViewed && userData.recentlyViewed.length > 0) {
          const recentlyViewed = userData.recentlyViewed
            .map(id => allResources.find(r => r.id === id))
            .filter(Boolean)
            .slice(0, 3);
          setRecentlyViewedResources(recentlyViewed);
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  }, [currentUser]);

  // Initial fetch
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Re-fetch whenever the tab/window regains focus (covers navigating back)
  useEffect(() => {
    const handleFocus = () => {
      fetchDashboardData();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchDashboardData]);

  // Re-fetch on visibility change (covers mobile & tab switching)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchDashboardData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchDashboardData]);

  function navigateToResource(resourceId) {
    navigate(`/resources?id=${resourceId}`);
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading your dashboard...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="dashboard-container">
        <header className="dashboard-header">
          <h1>Welcome back, {currentUser?.displayName}! 👋</h1>
          <p>Here's your learning overview</p>
        </header>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">🏆</div>
            <div className="stat-content">
              <h3>{userProfile?.points || 0}</h3>
              <p>Total Points</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-content">
              <h3>{userProfile?.weeklyPoints || 0}</h3>
              <p>This Week</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">✔️</div>
            <div className="stat-content">
              <h3>{userProfile?.completedQuizzes || 0}</h3>
              <p>Quizzes Done</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">🎒</div>
            <div className="stat-content">
              <h3>{userProfile?.attendedSessions || 0}</h3>
              <p>Sessions Attended</p>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <div className="card-header-with-link">
              <h2>Upcoming Study Sessions</h2>
              <button className="btn-view-all-inline" onClick={() => navigate('/sessions')}>
                View All →
              </button>
            </div>
            {upcomingSessions.length > 0 ? (
              <div className="sessions-list">
                {upcomingSessions.map(session => (
                  <div
                    key={session.id}
                    className="session-item clickable"
                    onClick={() => navigate('/sessions')}
                  >
                    <div className="session-info">
                      <h4>{session.title}</h4>
                      <p>with {session.createdByName}</p>
                      {session.participants && (
                        <span className="participant-count">
                          👥 {session.participants.length}/{session.maxParticipants}
                        </span>
                      )}
                    </div>
                    <div className="session-time">
                      <span className="session-date">
                        {session.date?.toDate
                          ? session.date.toDate().toLocaleDateString()
                          : new Date(session.date).toLocaleDateString()}
                      </span>
                      <span className="session-hour">{session.time}</span>
                      {session.participants?.includes(currentUser?.uid) && (
                        <span className="joined-badge">✓ Joined</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="empty-state">No upcoming sessions. Create one!</p>
            )}
          </div>

          <div className="dashboard-card">
            <div className="card-header-with-link">
              <h2>⭐ Your Starred Resources</h2>
              <button className="btn-view-all-inline" onClick={() => navigate('/resources')}>
                View All →
              </button>
            </div>
            {starredResources.length > 0 ? (
              <div className="resources-list">
                {starredResources.map(resource => (
                  <div
                    key={resource.id}
                    className="resource-item clickable"
                    onClick={() => navigateToResource(resource.id)}
                  >
                    <div className="resource-item-header">
                      <span className={`resource-type type-${resource.type}`}>{resource.type}</span>
                      <span className="star-small">⭐</span>
                    </div>
                    <h4>{resource.title}</h4>
                    <p>📐 {resource.mathLevel}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No starred resources yet.</p>
                <button className="btn-cta" onClick={() => navigate('/resources')}>
                  Browse Resources →
                </button>
              </div>
            )}
          </div>
        </div>

        {recentlyViewedResources.length > 0 && (
          <div className="dashboard-section">
            <h2>Recently Viewed</h2>
            <div className="resources-grid-mini">
              {recentlyViewedResources.map(resource => (
                <div
                  key={resource.id}
                  className="resource-card-mini clickable"
                  onClick={() => navigateToResource(resource.id)}
                >
                  <div className="resource-mini-header">
                    <span className={`resource-type type-${resource.type}`}>{resource.type}</span>
                    <span className={`resource-difficulty diff-${resource.difficulty?.toLowerCase()}`}>
                      {resource.difficulty}
                    </span>
                  </div>
                  <h4>{resource.title}</h4>
                  <p className="resource-mini-level">📐 {resource.mathLevel}</p>
                  <p className="resource-mini-author">by {resource.uploadedByName}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Dashboard;