export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBWkUzvhkCw99giyakQ_qe4cz-mZLYSyvc',
  authDomain: 'realmforged-game.firebaseapp.com',
  databaseURL: 'https://realmforged-game-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'realmforged-game',
  storageBucket: 'realmforged-game.firebasestorage.app',
  messagingSenderId: '355127702669',
  appId: '1:355127702669:web:f7f2ebdd65320cc3205ec4',
};

export const MULTIPLAYER_OPTIONS = {
  maxVisiblePlayers: 12,
  sendIntervalMs: 80,
  hostedWorlds: true,
  persistentProfiles: true,
};

export function hasFirebaseConfig() {
  return !!FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.includes('PASTE_') &&
    !!FIREBASE_CONFIG.projectId &&
    !FIREBASE_CONFIG.projectId.includes('PASTE_') &&
    !!FIREBASE_CONFIG.databaseURL &&
    !FIREBASE_CONFIG.databaseURL.includes('PASTE_');
}
