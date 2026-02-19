import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './Quizzes.css';

function Quizzes() {
  const { currentUser, addPoints, incrementQuizzes } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('browse');
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [filterLevel, setFilterLevel] = useState('all');

  // Create quiz state
  const [quizTitle, setQuizTitle] = useState('');
  const [mathLevel, setMathLevel] = useState('Algebra 1');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questions, setQuestions] = useState([
    { question: '', options: ['', '', '', ''], correctAnswer: 0 }
  ]);

  // Take quiz state
  const [userAnswers, setUserAnswers] = useState([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  // Groq explanation state
  const [explanations, setExplanations] = useState({});
  const [loadingExplanation, setLoadingExplanation] = useState(null);

  const GROQ_API_KEY = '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'; // Replace with your Groq key

  const mathLevels = [
    'Pre-Algebra', 'Algebra 1', 'Algebra 2', 'Geometry', 'Trigonometry',
    'Precalculus', 'Calculus 1', 'Calculus 2', 'Calculus 3',
    'Statistics', 'Linear Algebra', 'Differential Equations'
  ];

  useEffect(() => {
    fetchQuizzes();
  }, []);

  async function fetchQuizzes() {
    try {
      const querySnapshot = await getDocs(collection(db, 'quizzes'));
      const quizzesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      if (quizzesData.length === 0) {
        try {
          const local = await import('../../data/default-quizzes.json');
          const localQuizzes = (local.default || local).map((q, i) => ({ id: q.id || `default-${i}`, ...q }));
          setQuizzes(localQuizzes);
        } catch (err) {
          console.warn('No local quizzes fallback found:', err.message || err);
          setQuizzes(quizzesData);
        }
      } else {
        setQuizzes(quizzesData);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching quizzes:', error);
      try {
        const local = await import('../../data/default-quizzes.json');
        const localQuizzes = (local.default || local).map((q, i) => ({ id: q.id || `default-${i}`, ...q }));
        setQuizzes(localQuizzes);
      } catch (err) {
        console.warn('No local quizzes fallback found:', err.message || err);
        setQuizzes([]);
      }
      setLoading(false);
    }
  }

  async function getExplanation(question, correctAnswer, userAnswer, questionIndex) {
    setLoadingExplanation(questionIndex);
    try {
      const prompt = `A student got this math question wrong.
Question: ${question}
Correct answer: ${correctAnswer}
Student's answer: ${userAnswer}

Please give a clear, concise explanation of:
1. Why the correct answer is right
2. How to solve it step by step
3. A tip to avoid this mistake in future

Keep it friendly and under 150 words.`;

      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 300
          })
        }
      );

      const data = await response.json();
      console.log('Groq response:', data);

      if (data.error) {
        setExplanations(prev => ({ ...prev, [questionIndex]: `Error: ${data.error.message}` }));
        return;
      }

      const explanation = data.choices?.[0]?.message?.content || 'Could not generate explanation.';
      setExplanations(prev => ({ ...prev, [questionIndex]: explanation }));
    } catch (error) {
      console.error('Groq error:', error);
      setExplanations(prev => ({ ...prev, [questionIndex]: 'Failed to load explanation. Please try again.' }));
    } finally {
      setLoadingExplanation(null);
    }
  }

  function addQuestion() {
    setQuestions([...questions, { question: '', options: ['', '', '', ''], correctAnswer: 0 }]);
  }

  function updateQuestion(index, field, value) {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  }

  function updateOption(qIndex, oIndex, value) {
    const newQuestions = [...questions];
    newQuestions[qIndex].options[oIndex] = value;
    setQuestions(newQuestions);
  }

  function removeQuestion(index) {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  }

  async function handleCreateQuiz(e) {
    e.preventDefault();
    
    const valid = questions.every(q => 
      q.question.trim() && 
      q.options.every(o => o.trim())
    );

    if (!valid) {
      alert('Please fill in all questions and options');
      return;
    }

    try {
      const newQuiz = {
        title: quizTitle,
        mathLevel,
        difficulty,
        questions,
        createdBy: currentUser.uid,
        createdByName: currentUser.displayName,
        createdAt: new Date(),
        timesAttempted: 0
      };

      await addDoc(collection(db, 'quizzes'), newQuiz);
      await addPoints(25);
      
      alert('Quiz created successfully! +25 points');
      setView('browse');
      fetchQuizzes();
      
      setQuizTitle('');
      setMathLevel('Algebra 1');
      setDifficulty('Medium');
      setQuestions([{ question: '', options: ['', '', '', ''], correctAnswer: 0 }]);
    } catch (error) {
      console.error('Error creating quiz:', error);
      alert('Failed to create quiz');
    }
  }

  function startQuiz(quiz) {
    setSelectedQuiz(quiz);
    setUserAnswers(new Array(quiz.questions.length).fill(-1));
    setQuizSubmitted(false);
    setScore(0);
    setExplanations({});
    setView('take');
  }

  function handleAnswerSelect(questionIndex, optionIndex) {
    const newAnswers = [...userAnswers];
    newAnswers[questionIndex] = optionIndex;
    setUserAnswers(newAnswers);
  }

  async function submitQuiz() {
    if (userAnswers.includes(-1)) {
      alert('Please answer all questions before submitting');
      return;
    }

    let correctCount = 0;
    selectedQuiz.questions.forEach((q, i) => {
      if (userAnswers[i] === q.correctAnswer) {
        correctCount++;
      }
    });

    const percentage = Math.round((correctCount / selectedQuiz.questions.length) * 100);
    setScore(percentage);
    setQuizSubmitted(true);

    try {
      await addDoc(collection(db, 'quiz_results'), {
        quizId: selectedQuiz.id,
        quizTitle: selectedQuiz.title,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        score: correctCount,
        totalQuestions: selectedQuiz.questions.length,
        percentage,
        completedAt: new Date(),
        mathLevel: selectedQuiz.mathLevel
      });

      await addPoints(10);
      await incrementQuizzes();
      
      alert(`Quiz completed! Score: ${percentage}% - You earned +10 points`);
    } catch (error) {
      console.error('Error saving quiz result:', error);
    }
  }

  const filteredQuizzes = filterLevel === 'all' 
    ? quizzes 
    : quizzes.filter(q => q.mathLevel === filterLevel);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading quizzes...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="quizzes-container">
        {view === 'browse' && (
          <>
            <header className="quizzes-header">
              <div>
                <h1>Math Quizzes</h1>
                <p>Test your knowledge and earn points</p>
              </div>
              <button className="btn-create-quiz" onClick={() => setView('create')}>
                + Create Quiz (+25 pts)
              </button>
            </header>

            <div className="filter-section">
              <label>Filter by Math Level:</label>
              <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                <option value="all">All Levels</option>
                {mathLevels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>

            {filteredQuizzes.length === 0 ? (
              <div className="empty-state-large">
                <p>No quizzes yet. Create the first one!</p>
              </div>
            ) : (
              <div className="quizzes-grid">
                {filteredQuizzes.map(quiz => (
                  <div key={quiz.id} className="quiz-card">
                    <div className="quiz-header">
                      <span className={`quiz-difficulty diff-${quiz.difficulty?.toLowerCase()}`}>
                        {quiz.difficulty}
                      </span>
                      <span className="quiz-questions">
                        {quiz.questions.length} Questions
                      </span>
                    </div>
                    
                    <h3>{quiz.title}</h3>
                    <p className="quiz-level">📐 {quiz.mathLevel}</p>
                    <p className="quiz-author">Created by {quiz.createdByName}</p>
                    <p className="quiz-attempts">👥 {quiz.timesAttempted || 0} attempts</p>
                    
                    <button 
                      className="btn-take-quiz"
                      onClick={() => startQuiz(quiz)}
                    >
                      Take Quiz (+10 pts)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {view === 'create' && (
          <div className="create-quiz-view">
            <header className="create-header">
              <h1>Create New Quiz</h1>
              <button className="btn-back" onClick={() => setView('browse')}>
                ← Back to Quizzes
              </button>
            </header>

            <form onSubmit={handleCreateQuiz} className="create-quiz-form">
              <div className="form-group">
                <label>Quiz Title *</label>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="e.g., Algebra 1 Practice Quiz"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Math Level *</label>
                  <select value={mathLevel} onChange={(e) => setMathLevel(e.target.value)}>
                    {mathLevels.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Difficulty *</label>
                  <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="questions-section">
                <h3>Questions</h3>
                {questions.map((q, qIndex) => (
                  <div key={qIndex} className="question-block">
                    <div className="question-header">
                      <h4>Question {qIndex + 1}</h4>
                      {questions.length > 1 && (
                        <button 
                          type="button" 
                          className="btn-remove"
                          onClick={() => removeQuestion(qIndex)}
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                      placeholder="Enter your question"
                      required
                    />

                    <div className="options-grid">
                      {q.options.map((option, oIndex) => (
                        <div key={oIndex} className="option-row">
                          <input
                            type="radio"
                            name={`correct-${qIndex}`}
                            checked={q.correctAnswer === oIndex}
                            onChange={() => updateQuestion(qIndex, 'correctAnswer', oIndex)}
                          />
                          <input
                            type="text"
                            value={option}
                            onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                            placeholder={`Option ${oIndex + 1}`}
                            required
                          />
                          <label>(Correct)</label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <button type="button" className="btn-add-question" onClick={addQuestion}>
                  + Add Another Question
                </button>
              </div>

              <button type="submit" className="btn-create-submit">
                Create Quiz (+25 pts)
              </button>
            </form>
          </div>
        )}

        {view === 'take' && selectedQuiz && (
          <div className="take-quiz-view">
            <header className="take-header">
              <h1>{selectedQuiz.title}</h1>
              <button className="btn-back" onClick={() => setView('browse')}>
                ← Back to Quizzes
              </button>
            </header>

            <div className="quiz-info">
              <span>📐 {selectedQuiz.mathLevel}</span>
              <span>• {selectedQuiz.difficulty}</span>
              <span>• {selectedQuiz.questions.length} Questions</span>
            </div>

            {!quizSubmitted ? (
              <>
                <div className="quiz-questions">
                  {selectedQuiz.questions.map((q, qIndex) => (
                    <div key={qIndex} className="quiz-question">
                      <h3>Question {qIndex + 1}</h3>
                      <p className="question-text">{q.question}</p>
                      
                      <div className="answer-options">
                        {q.options.map((option, oIndex) => (
                          <label key={oIndex} className="answer-option">
                            <input
                              type="radio"
                              name={`answer-${qIndex}`}
                              checked={userAnswers[qIndex] === oIndex}
                              onChange={() => handleAnswerSelect(qIndex, oIndex)}
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <button className="btn-submit-quiz" onClick={submitQuiz}>
                  Submit Quiz
                </button>
              </>
            ) : (
              <div className="quiz-results">
                <h2>Quiz Complete!</h2>
                <div className="score-display">
                  <div className="score-circle">
                    <span className="score-number">{score}%</span>
                  </div>
                  <p>You got {score}% correct!</p>
                  <p className="points-earned">+10 points earned 🎉</p>
                </div>

                <div className="results-breakdown">
                  <h3>Review Your Answers</h3>
                  {selectedQuiz.questions.map((q, qIndex) => {
                    const isCorrect = userAnswers[qIndex] === q.correctAnswer;
                    return (
                      <div key={qIndex} className={`result-item ${isCorrect ? 'correct' : 'incorrect'}`}>
                        <h4>Question {qIndex + 1}: {q.question}</h4>
                        <p>Your answer: {q.options[userAnswers[qIndex]]}</p>
                        {!isCorrect && (
                          <>
                            <p className="correct-answer">Correct answer: {q.options[q.correctAnswer]}</p>
                            <button
                              className="btn-explain"
                              onClick={() => getExplanation(
                                q.question,
                                q.options[q.correctAnswer],
                                q.options[userAnswers[qIndex]],
                                qIndex
                              )}
                              disabled={loadingExplanation === qIndex}
                            >
                              {loadingExplanation === qIndex ? '⏳ Getting explanation...' : '💡 Explain this answer'}
                            </button>
                            {explanations[qIndex] && (
                              <div className="explanation-box">
                                <h5>💡 Explanation</h5>
                                <p>{explanations[qIndex]}</p>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button className="btn-back-browse" onClick={() => setView('browse')}>
                  Back to All Quizzes
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default Quizzes;