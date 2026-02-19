import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

// Import JSON data
import resourcesData from '../../data/default-resources.json';
import sessionsData from '../../data/default-sessions.json';
import quizzesData from '../../data/default-quizzes.json';

/**
 * Import all default data into Firebase
 * NOTE: Does NOT import sessions — sessions should be created by real users only.
 */
export async function importAllData() {
  try {
    console.log('Starting data import...');

    await importResources();
    await importQuizzes();
    // Sessions are intentionally excluded — they should be created by real users

    console.log('✅ All data imported successfully!');
    alert('Data imported successfully! Refresh the page to see it.');

  } catch (error) {
    console.error('Error importing data:', error);
    alert('Error importing data: ' + error.message);
  }
}

/**
 * Import Resources
 */
async function importResources() {
  console.log('Importing resources...');

  for (const resource of resourcesData) {
    await addDoc(collection(db, 'resources'), {
      ...resource,
      uploadedBy: 'system',
      createdAt: new Date(),
      downloads: 0
    });
  }

  console.log(`✅ Imported ${resourcesData.length} resources`);
}

/**
 * Import Quizzes
 */
async function importQuizzes() {
  console.log('Importing quizzes...');

  for (const quiz of quizzesData) {
    await addDoc(collection(db, 'quizzes'), {
      ...quiz,
      createdBy: 'system',
      createdAt: new Date(),
      timesAttempted: 0
    });
  }

  console.log(`✅ Imported ${quizzesData.length} quizzes`);
}

/**
 * Import only Resources
 */
export async function importResourcesOnly() {
  try {
    await importResources();
    alert('Resources imported! Refresh the page.');
  } catch (error) {
    console.error('Error:', error);
    alert('Error: ' + error.message);
  }
}

/**
 * Import only Quizzes
 */
export async function importQuizzesOnly() {
  try {
    await importQuizzes();
    alert('Quizzes imported! Refresh the page.');
  } catch (error) {
    console.error('Error:', error);
    alert('Error: ' + error.message);
  }
}

/**
 * Import Sessions — DISABLED intentionally.
 * Sessions should only be created by real users through the app.
 * If you need to seed sessions for testing, use importSessionsForTesting() below.
 */
export async function importSessionsOnly() {
  alert('Session import is disabled. Sessions should be created by real users in the app.');
}

/**
 * For development/testing only — imports sessions tagged so they can be
 * easily identified and deleted later.
 */
export async function importSessionsForTesting() {
  console.log('Importing test sessions...');

  for (const session of sessionsData) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + sessionsData.indexOf(session) + 1);

    await addDoc(collection(db, 'sessions'), {
      ...session,
      date: futureDate,
      createdBy: 'system',
      createdByName: session.createdByName,
      participants: [],
      createdAt: new Date(),
      isTestData: true  // ← tag so you can bulk delete later
    });
  }

  console.log(`✅ Imported ${sessionsData.length} test sessions`);
  alert('Test sessions imported. Remember to delete them before going live!');
}