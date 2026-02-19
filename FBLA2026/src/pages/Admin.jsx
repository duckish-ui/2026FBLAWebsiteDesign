import { useState } from 'react';
import Navbar from '../components/Navbar';
import { 
  importAllData, 
  importResourcesOnly, 
  importSessionsOnly, 
  importQuizzesOnly 
} from '../utils/importData';
import './Admin.css';

function Admin() {
  const [importing, setImporting] = useState(false);

  async function handleImportAll() {
    if (!window.confirm('This will import all default data (resources, sessions, quizzes). Continue?')) {
      return;
    }
    
    setImporting(true);
    await importAllData();
    setImporting(false);
  }

  async function handleImportResources() {
    if (!window.confirm('Import 12 default resources?')) {
      return;
    }
    
    setImporting(true);
    await importResourcesOnly();
    setImporting(false);
  }

  async function handleImportSessions() {
    if (!window.confirm('Import 10 study sessions?')) {
      return;
    }
    
    setImporting(true);
    await importSessionsOnly();
    setImporting(false);
  }

  async function handleImportQuizzes() {
    if (!window.confirm('Import 8 quizzes?')) {
      return;
    }
    
    setImporting(true);
    await importQuizzesOnly();
    setImporting(false);
  }

  return (
    <>
      <Navbar />
      <div className="admin-container">
        <header className="admin-header">
          <h1>🔧 Admin Panel</h1>
          <p>Import default data into your database</p>
        </header>

        <div className="admin-warning">
          <h3>⚠️ Important</h3>
          <p>Only run these imports ONCE! They will skip if data already exists.</p>
        </div>

        <div className="import-section">
          <h2>Quick Import</h2>
          <div className="import-card">
            <h3>🚀 Import Everything</h3>
            <p>Import all default data at once:</p>
            <ul>
              <li>12 Math Resources</li>
              <li>10 Study Sessions</li>
              <li>8 Quizzes with Questions</li>
            </ul>
            <button 
              className="btn-import-all"
              onClick={handleImportAll}
              disabled={importing}
            >
              {importing ? 'Importing...' : 'Import All Data'}
            </button>
          </div>
        </div>

        <div className="import-section">
          <h2>Individual Imports</h2>
          <p>Or import each category separately:</p>
          
          <div className="import-grid">
            <div className="import-item">
              <h3>📚 Resources</h3>
              <p>12 pre-loaded study materials</p>
              <ul>
                <li>Notes, videos, quizzes</li>
                <li>All math levels covered</li>
                <li>Easy, Medium, Hard difficulty</li>
              </ul>
              <button 
                className="btn-import"
                onClick={handleImportResources}
                disabled={importing}
              >
                Import Resources
              </button>
            </div>

            <div className="import-item">
              <h3>📅 Study Sessions</h3>
              <p>10 upcoming study sessions</p>
              <ul>
                <li>Various math levels</li>
                <li>Different days/times</li>
                <li>Ready to join</li>
              </ul>
              <button 
                className="btn-import"
                onClick={handleImportSessions}
                disabled={importing}
              >
                Import Sessions
              </button>
            </div>

            <div className="import-item">
              <h3>✅ Quizzes</h3>
              <p>8 complete quizzes</p>
              <ul>
                <li>5 questions each</li>
                <li>Multiple choice format</li>
                <li>All math levels</li>
              </ul>
              <button 
                className="btn-import"
                onClick={handleImportQuizzes}
                disabled={importing}
              >
                Import Quizzes
              </button>
            </div>
          </div>
        </div>

        <div className="admin-info">
          <h3>📋 What Gets Imported</h3>
          
          <div className="info-section">
            <h4>Resources (12 items):</h4>
            <ul>
              <li>Algebra 1 - Linear Equations & Factoring</li>
              <li>Algebra 2 - Quadratic Functions & Exponentials</li>
              <li>Geometry - Triangle Properties</li>
              <li>Precalculus - Trigonometry Unit Circle</li>
              <li>Calculus 1, 2, 3 - Various topics</li>
              <li>Statistics - Probability Basics</li>
              <li>Linear Algebra - Matrix Operations</li>
            </ul>
          </div>

          <div className="info-section">
            <h4>Study Sessions (10 items):</h4>
            <ul>
              <li>Algebra 1, 2 study groups</li>
              <li>Calculus 1, 2, 3 problem solving</li>
              <li>Geometry proofs workshop</li>
              <li>Precalculus trig review</li>
              <li>Statistics study session</li>
              <li>Linear Algebra basics</li>
              <li>Pre-Algebra fundamentals</li>
            </ul>
          </div>

          <div className="info-section">
            <h4>Quizzes (8 quizzes, 40 total questions):</h4>
            <ul>
              <li>Algebra 1 - Linear Equations (5 questions)</li>
              <li>Geometry - Triangle Properties (5 questions)</li>
              <li>Calculus 1 - Derivatives (5 questions)</li>
              <li>Algebra 2 - Quadratics (5 questions)</li>
              <li>Precalculus - Trigonometry (5 questions)</li>
              <li>Statistics - Probability (5 questions)</li>
              <li>Calculus 2 - Integration (5 questions)</li>
              <li>Pre-Algebra Fundamentals (5 questions)</li>
            </ul>
          </div>
        </div>

        <div className="admin-note">
          <h3>💡 After Importing</h3>
          <p><strong>Refresh the page</strong> to see your new data!</p>
          <p>Students can now:</p>
          <ul>
            <li>Browse and download resources</li>
            <li>Join study sessions</li>
            <li>Take quizzes and earn points</li>
          </ul>
        </div>
      </div>
    </>
  );
}

export default Admin;