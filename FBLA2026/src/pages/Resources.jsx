import { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import './Resources.css';

function Resources() {
  const { currentUser, addPoints, userProfile } = useAuth();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedResource, setSelectedResource] = useState(null);
  const [filterLevel, setFilterLevel] = useState('all');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  const [starredResources, setStarredResources] = useState([]);
  
  const [title, setTitle] = useState('');
  const [type, setType] = useState('notes');
  const [difficulty, setDifficulty] = useState('Medium');
  const [mathLevel, setMathLevel] = useState('Algebra 1');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const mathLevels = [
    'Pre-Algebra', 'Algebra 1', 'Algebra 2', 'Geometry', 'Trigonometry',
    'Precalculus', 'Calculus 1', 'Calculus 2', 'Calculus 3',
    'Statistics', 'Linear Algebra', 'Differential Equations'
  ];

  useEffect(() => {
    fetchResources();
    fetchStarredResources();
  }, [currentUser]);

  async function fetchStarredResources() {
    if (!currentUser) return;
    
    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists() && userDoc.data().starredResources) {
        setStarredResources(userDoc.data().starredResources);
      }
    } catch (error) {
      console.error('Error fetching starred resources:', error);
    }
  }

  async function toggleStar(resourceId, event) {
    event.stopPropagation(); // Prevent card click when clicking star
    
    if (!currentUser) return;
    
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      
      if (starredResources.includes(resourceId)) {
        // Unstar
        await updateDoc(userRef, {
          starredResources: arrayRemove(resourceId)
        });
        setStarredResources(prev => prev.filter(id => id !== resourceId));
      } else {
        // Star
        await updateDoc(userRef, {
          starredResources: arrayUnion(resourceId)
        });
        setStarredResources(prev => [...prev, resourceId]);
      }
    } catch (error) {
      console.error('Error toggling star:', error);
      
      // If field doesn't exist, create it
      if (error.code === 'not-found' || !starredResources) {
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          await updateDoc(userRef, {
            starredResources: [resourceId]
          });
          setStarredResources([resourceId]);
        } catch (err) {
          alert('Failed to update starred status');
        }
      }
    }
  }

  function isStarred(resourceId) {
    return starredResources.includes(resourceId);
  }

  async function fetchResources() {
    try {
      const querySnapshot = await getDocs(collection(db, 'resources'));
      const resourcesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      if (resourcesData.length === 0) {
        try {
          const local = await import('../../data/default-resources.json');
          const localResources = (local.default || local).map((r, i) => ({ 
            id: r.id || `default-${i}`, 
            ...r 
          }));
          setResources(localResources);
        } catch (err) {
          console.warn('No local resources found');
          setResources([]);
        }
      } else {
        setResources(resourcesData);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching resources:', error);
      setResources([]);
      setLoading(false);
    }
  }

  function handleFileChange(e) {
    const selectedFile = e.target.files[0];
    
    if (selectedFile) {
      const maxSize = 10 * 1024 * 1024;
      if (selectedFile.size > maxSize) {
        alert('File is too large! Maximum size is 10 MB.');
        e.target.value = '';
        return;
      }

      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/png',
        'image/jpeg',
        'image/jpg'
      ];

      if (!allowedTypes.includes(selectedFile.type)) {
        alert('Invalid file type! Please upload PDF, DOC, DOCX, PNG, or JPG files.');
        e.target.value = '';
        return;
      }

      setFile(selectedFile);
    }
  }

  async function uploadFile(file) {
    const timestamp = Date.now();
    const filename = `${timestamp}_${file.name}`;
    const storageRef = ref(storage, `resources/${currentUser.uid}/${filename}`);

    if (file.size < 2 * 1024 * 1024) {
      setUploadProgress(30);
      const snapshot = await uploadBytes(storageRef, file);
      setUploadProgress(70);
      const downloadURL = await getDownloadURL(snapshot.ref);
      setUploadProgress(100);
      return {
        fileUrl: downloadURL,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      };
    }

    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(Math.round(progress));
        },
        (error) => {
          console.error('Upload error:', error);
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({
            fileUrl: downloadURL,
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type
          });
        }
      );
    });
  }

  async function handleUpload(e) {
    e.preventDefault();
    setUploading(true);
    setUploadProgress(0);
    
    try {
      let fileData = null;

      if (file) {
        fileData = await uploadFile(file);
      }

      const newResource = {
        title,
        type,
        difficulty,
        mathLevel,
        description,
        url: url || '',
        uploadedBy: currentUser.uid,
        uploadedByName: currentUser.displayName,
        downloads: 0,
        createdAt: new Date(),
        ...(fileData && {
          fileUrl: fileData.fileUrl,
          fileName: fileData.fileName,
          fileSize: fileData.fileSize,
          fileType: fileData.fileType
        })
      };

      await addDoc(collection(db, 'resources'), newResource);
      await addPoints(20);
      
      fetchResources();
      setTitle('');
      setType('notes');
      setDifficulty('Medium');
      setMathLevel('Algebra 1');
      setDescription('');
      setUrl('');
      setFile(null);
      setUploadProgress(0);
      setShowUploadModal(false);
      setUploading(false);
      
      alert('Resource uploaded successfully! +20 points');
    } catch (error) {
      console.error('Error uploading resource:', error);
      alert('Failed to upload resource: ' + error.message);
      setUploading(false);
    }
  }

  function handleCardClick(resource) {
    setSelectedResource(resource);
    
    // Track recently viewed
    if (currentUser) {
      trackRecentlyViewed(resource.id);
    }
  }

  async function trackRecentlyViewed(resourceId) {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        let recentlyViewed = userDoc.data().recentlyViewed || [];
        
        // Remove if already exists (to move to front)
        recentlyViewed = recentlyViewed.filter(id => id !== resourceId);
        
        // Add to front
        recentlyViewed.unshift(resourceId);
        
        // Keep only last 10
        recentlyViewed = recentlyViewed.slice(0, 10);
        
        await updateDoc(userRef, {
          recentlyViewed: recentlyViewed
        });
      }
    } catch (error) {
      console.error('Error tracking recently viewed:', error);
    }
  }

  function closeModal() {
    setSelectedResource(null);
  }

  // Filter resources
  let filteredResources = resources;
  
  if (filterLevel !== 'all') {
    filteredResources = filteredResources.filter(r => r.mathLevel === filterLevel);
  }
  
  if (showStarredOnly) {
    filteredResources = filteredResources.filter(r => isStarred(r.id));
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading resources...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="resources-container">
        <header className="resources-header">
          <div>
            <h1>Math Resources</h1>
            <p>Study materials shared by the community</p>
          </div>
          <button className="btn-upload" onClick={() => setShowUploadModal(true)}>
            + Upload Resource (+20 pts)
          </button>
        </header>

        <div className="filter-section">
          <div className="filter-group">
            <label>Filter by Math Level:</label>
            <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
              <option value="all">All Levels</option>
              {mathLevels.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          
          <button 
            className={`btn-starred ${showStarredOnly ? 'active' : ''}`}
            onClick={() => setShowStarredOnly(!showStarredOnly)}
          >
            {showStarredOnly ? '⭐ Showing Starred' : '⭐ Show Starred Only'}
            {starredResources.length > 0 && ` (${starredResources.length})`}
          </button>
        </div>

        {filteredResources.length === 0 ? (
          <div className="empty-state-large">
            <p>
              {showStarredOnly 
                ? "No starred resources yet. Click the star icon on any resource to save it!" 
                : "No resources yet for this level. Upload the first one!"}
            </p>
          </div>
        ) : (
          <div className="resources-grid">
            {filteredResources.map(resource => (
              <div 
                key={resource.id} 
                className="resource-card"
                onClick={() => handleCardClick(resource)}
              >
                <button 
                  className={`star-button ${isStarred(resource.id) ? 'starred' : ''}`}
                  onClick={(e) => toggleStar(resource.id, e)}
                  title={isStarred(resource.id) ? "Remove from favorites" : "Add to favorites"}
                >
                  {isStarred(resource.id) ? '⭐' : '☆'}
                </button>
                
                <div className="resource-header">
                  <span className={`resource-type type-${resource.type}`}>
                    {resource.type}
                  </span>
                  <span className={`resource-difficulty diff-${resource.difficulty?.toLowerCase()}`}>
                    {resource.difficulty}
                  </span>
                </div>
                
                <h3>{resource.title}</h3>
                <p className="resource-level">📐 {resource.mathLevel}</p>
                <p className="resource-description">{resource.description}</p>
                <p className="resource-author">by {resource.uploadedByName}</p>
                <p className="resource-downloads">⬇️ {resource.downloads} downloads</p>
                
                {resource.fileName && (
                  <div className="file-info">
                    <span className="file-icon">📎</span>
                    <span className="file-name">{resource.fileName}</span>
                  </div>
                )}

                <div className="click-hint">Click to view details →</div>
              </div>
            ))}
          </div>
        )}

        {/* Resource Detail Modal */}
        {selectedResource && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
              <button className="modal-close" onClick={closeModal}>×</button>
              
              <div className="resource-detail-header">
                <button 
                  className={`star-button-large ${isStarred(selectedResource.id) ? 'starred' : ''}`}
                  onClick={(e) => toggleStar(selectedResource.id, e)}
                >
                  {isStarred(selectedResource.id) ? '⭐' : '☆'}
                </button>
                <h2>{selectedResource.title}</h2>
              </div>
              
              <div className="resource-detail-tags">
                <span className={`resource-type type-${selectedResource.type}`}>
                  {selectedResource.type}
                </span>
                <span className={`resource-difficulty diff-${selectedResource.difficulty?.toLowerCase()}`}>
                  {selectedResource.difficulty}
                </span>
                <span className="resource-level-tag">📐 {selectedResource.mathLevel}</span>
              </div>

              <div className="resource-detail-body">
                <div className="detail-section">
                  <h3>Description</h3>
                  <p>{selectedResource.description || 'No description provided.'}</p>
                </div>

                <div className="detail-section">
                  <h3>Details</h3>
                  <div className="detail-info">
                    <p><strong>Uploaded by:</strong> {selectedResource.uploadedByName}</p>
                    <p><strong>Downloads:</strong> {selectedResource.downloads}</p>
                    {selectedResource.fileName && (
                      <p><strong>File:</strong> {selectedResource.fileName}</p>
                    )}
                  </div>
                </div>

                <div className="resource-actions-modal">
                  {selectedResource.fileUrl && (
                    <a 
                      href={selectedResource.fileUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn-download-large"
                    >
                      👁️ Preview File
                    </a>
                  )}
                  {selectedResource.url && (
                    <a 
                      href={selectedResource.url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn-link-large"
                    >
                      🔗 Open External Link
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Modal (continuing in next message due to length) */}
        {showUploadModal && (
          <div className="modal-overlay" onClick={() => !uploading && setShowUploadModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Upload Resource</h2>
              <form onSubmit={handleUpload}>
                <div className="form-group">
                  <label>Resource Title *</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Calculus Formulas Sheet"
                    required
                    disabled={uploading}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Type *</label>
                    <select value={type} onChange={(e) => setType(e.target.value)} disabled={uploading}>
                      <option value="notes">Notes</option>
                      <option value="video">Video</option>
                      <option value="quiz">Quiz</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Difficulty *</label>
                    <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} disabled={uploading}>
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Math Level *</label>
                  <select value={mathLevel} onChange={(e) => setMathLevel(e.target.value)} disabled={uploading}>
                    {mathLevels.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of this resource..."
                    rows="3"
                    disabled={uploading}
                  />
                </div>

                <div className="form-group">
                  <label>Upload File (Optional)</label>
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    disabled={uploading}
                    className="file-input"
                  />
                  <p className="file-help">
                    PDF, DOC, DOCX, PNG, JPG • Max 10 MB
                  </p>
                  {file && (
                    <div className="selected-file">
                      <span className="file-icon">📎</span>
                      <span>{file.name}</span>
                      <span className="file-size">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    </div>
                  )}
                </div>

                {uploading && (
                  <div className="upload-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                    <p>{uploadProgress}% uploaded</p>
                  </div>
                )}

                <div className="form-group">
                  <label>External Link (Optional)</label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://..."
                    disabled={uploading}
                  />
                  <p className="file-help">
                    Add a YouTube link, Google Drive link, etc.
                  </p>
                </div>

                <div className="modal-buttons">
                  <button 
                    type="button" 
                    className="btn-cancel" 
                    onClick={() => setShowUploadModal(false)}
                    disabled={uploading}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn-submit"
                    disabled={uploading}
                  >
                    {uploading ? `Uploading... ${uploadProgress}%` : 'Upload (+20 pts)'}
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

export default Resources;