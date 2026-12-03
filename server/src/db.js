import 'dotenv/config';
import { applicationDefault, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = String(process.env.FIREBASE_PROJECT_ID || '').trim();

function getFirebaseApp() {
  if (!projectId) throw new Error('Set FIREBASE_PROJECT_ID in server/.env before starting the Firestore backend.');
  if (getApps().length) return getApp();
  return initializeApp({ credential: applicationDefault(), projectId });
}

export function getDb() {
  return getFirestore(getFirebaseApp());
}

export async function checkFirestore() {
  const db = getDb();
  await db.collection('schools').limit(1).get();
  return true;
}
