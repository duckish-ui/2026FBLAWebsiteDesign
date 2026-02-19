import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, updateDoc, doc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './StudySessions.css';

// Placeholder sessions — shown only when Firestore has no real sessions yet.
// These are NEVER written to Firestore. They disappear the moment a real session is created.
const PLACEHOLDER_SESSIONS = [
  {
    id: 'placeholder-1',
    title: 'Algebra 1 Study Group',
    description: 'Working on linear equations and graphing. Great for beginners!',
    createdByName: 'Sarah Chen',
    time: '3:00 PM',
    maxParticipants: 10,
    participants: [],
    isPlaceholder: true,
    date: { toDate: () => new Date() }
  },
  {
    id: 'placeholder-2',
    title: 'Calculus 1 Problem Solving',
    description: 'Practice limits, derivatives, and applications. Bring your questions!',
    createdByName: 'Michael Torres',
    time: '4:30 PM',
    maxParticipants: 12,
    participants: [],
    isPlaceholder: true,
    date: { toDate: () => new Date() }
  },
  {
    id: 'placeholder-3',
    title: 'Geometry Proofs Workshop',
    description: 'Learn how to write clear and logical geometry proofs.',
    createdByName: 'Emma Davis',
    time: '2:00 PM',
    maxParticipants: 8,
    participants: [],
    isPlaceholder: true,
    date: { toDate: () => new Date() }
  },
  {
    id: 'placeholder-4',
    title: 'Precalculus Trig Review',
    description: 'Unit circle, trig identities, and solving trig equations.',
    createdByName: 'Jessica Wong',
    time: '5:00 PM',
    maxParticipants: 10,
    participants: [],
    isPlaceholder: true,
    date: { toDate: () => new Date() }
  },
];

function StudySessions() {
  const { currentUser, addPoints, incrementSessions, incrementSessionsHosted } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [joinEmail, setJoinEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [meetingLink, setMeetingLink] = useState('');
  const [meetingType, setMeetingType] = useState('zoom');

  useEffect(() => {
    fetchSessions();
  }, []);

  async function fetchSessions() {
    setError(null);
    try {
      const querySnapshot = await getDocs(collection(db, 'sessions'));
      const sessionsData = querySnapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      sessionsData.sort((a, b) => {
        const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return dateA - dateB;
      });

      setSessions(sessionsData);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching sessions from Firestore:', err);
      setError('Could not load sessions. Please check your connection.');
      setSessions([]);
      setLoading(false);
    }
  }

  // Show placeholders only when there are zero real sessions in Firestore
  const displayedSessions = sessions.length === 0 ? PLACEHOLDER_SESSIONS : sessions;

  async function handleCreateSession(e) {
    e.preventDefault();

    try {
      const newSession = {
        title,
        description,
        date: new Date(date),
        time,
        meetingLink: meetingLink || '',
        meetingType,
        createdBy: currentUser.uid,
        createdByName: currentUser.displayName,
        createdByEmail: currentUser.email,
        participants: [currentUser.uid],
        participantEmails: [],
        maxParticipants: parseInt(maxParticipants),
        status: 'upcoming',
        createdAt: new Date()
      };

      const docRef = await addDoc(collection(db, 'sessions'), newSession);
      console.log('Session created with ID:', docRef.id);

      await addPoints(25);
      await incrementSessionsHosted();

      await fetchSessions();

      setTitle('');
      setDescription('');
      setDate('');
      setTime('');
      setMaxParticipants(10);
      setMeetingLink('');
      setMeetingType('zoom');
      setShowCreateModal(false);

      alert('Session created! +25 points');
    } catch (err) {
      console.error('Error creating session:', err);
      alert('Failed to create session: ' + err.message);
    }
  }

  function openJoinModal(session) {
    if (session.isPlaceholder) return;
    setSelectedSession(session);
    setJoinEmail(currentUser.email || '');
    setShowJoinModal(true);
  }

  async function handleJoinSession(e) {
    e.preventDefault();

    if (selectedSession.participants?.includes(currentUser.uid)) {
      alert('You already joined this session!');
      setShowJoinModal(false);
      return;
    }

    try {
      const sessionRef = doc(db, 'sessions', selectedSession.id);
      await updateDoc(sessionRef, {
        participants: arrayUnion(currentUser.uid),
        participantEmails: arrayUnion(joinEmail)
      });

      await addPoints(15);
      await incrementSessions();

      await fetchSessions();
      setShowJoinModal(false);
      setJoinEmail('');
      setSelectedSession(null);
      alert('Joined session! +15 points. The host will use your email to add you to the meeting.');
    } catch (err) {
      console.error('Error joining session:', err);
      alert('Failed to join session: ' + err.message);
    }
  }

  function getMeetingIcon(type) {
    switch (type) {
      case 'zoom': return '📹';
      case 'discord': return '🎮';
      case 'meet': return '📞';
      default: return '🔗';
    }
  }

  function getMeetingLabel(type) {
    switch (type) {
      case 'zoom': return 'Zoom';
      case 'discord': return 'Discord';
      case 'meet': return 'Google Meet';
      default: return 'Meeting Link';
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading sessions...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="sessions-container">
        <header className="sessions-header">
          <div>
            <h1>Math Study Sessions</h1>
            <p>Join or create collaborative learning sessions</p>
          </div>
          <button className="btn-create" onClick={() => setShowCreateModal(true)}>
            + Create Session
          </button>
        </header>

        {error && (
          <div className="error-banner">
            ⚠️ {error}
          </div>
        )}

        {/* Only shown when displaying placeholder sessions */}
        {sessions.length === 0 && (
          <div className="placeholder-banner">
            🎓 No sessions yet — be the first to create one! The cards below are examples.
          </div>
        )}

        <div className="sessions-grid">
          {displayedSessions.map(session => (
            <div
              key={session.id}
              className={`session-card ${session.isPlaceholder ? 'session-card-placeholder' : ''}`}
            >
              {session.isPlaceholder && (
                <div className="placeholder-badge">Example</div>
              )}
              <h3>{session.title}</h3>
              <p className="session-description">{session.description}</p>

              <div className="session-details">
                <div className="detail-item">
                  <span className="detail-icon">👤</span>
                  <span>Host: {session.createdByName}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-icon">📅</span>
                  <span>
                    {session.date?.toDate
                      ? session.date.toDate().toLocaleDateString()
                      : new Date(session.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-icon">🕐</span>
                  <span>{session.time}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-icon">👥</span>
                  <span>{session.participants?.length || 0}/{session.maxParticipants} participants</span>
                </div>
                {session.meetingLink && (
                  <div className="detail-item">
                    <span className="detail-icon">{getMeetingIcon(session.meetingType)}</span>
                    <a
                      href={session.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="meeting-link"
                    >
                      Join {getMeetingLabel(session.meetingType)}
                    </a>
                  </div>
                )}
              </div>

              <button
                className="btn-join"
                onClick={() => openJoinModal(session)}
                disabled={
                  session.isPlaceholder ||
                  session.participants?.includes(currentUser.uid)
                }
              >
                {session.isPlaceholder
                  ? 'Example Session'
                  : session.participants?.includes(currentUser.uid)
                  ? 'Already Joined ✓'
                  : 'Join Session (+15 pts)'}
              </button>
            </div>
          ))}
        </div>

        {/* Create Session Modal */}
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Create New Study Session</h2>
              <form onSubmit={handleCreateSession}>
                <div className="form-group">
                  <label>Session Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus Study Group"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What will you study?"
                    rows="3"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Date</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Time</label>
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Max Participants</label>
                  <input
                    type="number"
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(e.target.value)}
                    min="2"
                    max="50"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Meeting Platform (Optional)</label>
                  <div className="meeting-type-selector">
                    {['zoom', 'discord', 'meet', 'other'].map(type => (
                      <button
                        key={type}
                        type="button"
                        className={`meeting-type-btn ${meetingType === type ? 'active' : ''}`}
                        onClick={() => setMeetingType(type)}
                      >
                        {getMeetingIcon(type)} {getMeetingLabel(type)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Meeting Link (Optional)</label>
                  <input
                    type="url"
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder={
                      meetingType === 'zoom' ? 'https://zoom.us/j/...' :
                      meetingType === 'discord' ? 'https://discord.gg/...' :
                      meetingType === 'meet' ? 'https://meet.google.com/...' :
                      'https://...'
                    }
                  />
                </div>

                <div className="modal-buttons">
                  <button type="button" className="btn-cancel" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-submit">
                    Create (+25 pts)
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Join Session Modal */}
        {showJoinModal && selectedSession && (
          <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Join Session</h2>
              <div className="join-session-info">
                <h3>{selectedSession.title}</h3>
                <p>{selectedSession.description}</p>
                <div className="join-details">
                  <span>
                    📅 {selectedSession.date?.toDate
                      ? selectedSession.date.toDate().toLocaleDateString()
                      : new Date(selectedSession.date).toLocaleDateString()}
                  </span>
                  <span>🕐 {selectedSession.time}</span>
                  <span>👤 Host: {selectedSession.createdByName}</span>
                </div>
              </div>

              <form onSubmit={handleJoinSession}>
                <div className="form-group">
                  <label>Your Email</label>
                  <input
                    type="email"
                    value={joinEmail}
                    onChange={(e) => setJoinEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                  <p className="field-hint">
                    The host will use this to add you to the{' '}
                    {getMeetingLabel(selectedSession.meetingType)} meeting.
                  </p>
                </div>

                {selectedSession.meetingLink && (
                  <div className="meeting-link-preview">
                    <p>{getMeetingIcon(selectedSession.meetingType)} Meeting link will be available after joining</p>
                  </div>
                )}

                <div className="modal-buttons">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => setShowJoinModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-submit">
                    Confirm Join (+15 pts)
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default StudySessions;