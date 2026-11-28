import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from "firebase/app-check";
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";
import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
  type RemoteConfig,
} from "firebase/remote-config";
import type { RemoteAppConfig } from "../types/privacy";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.includes("your-api-key"),
);

export const DEFAULT_REMOTE_CONFIG: RemoteAppConfig = {
  cloudModelName: "gemini-2.5-flash",
  preferOnDeviceRedaction: true,
  maxOnDeviceChars: 6000,
  defaultAnalysisFocus: "audit",
  source: "default",
};

let app: FirebaseApp | null = null;
let ai: AI | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let appCheck: AppCheck | null = null;
let remoteConfig: RemoteConfig | null = null;
let appCheckStatus: string = "not-configured";

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

function initFirebaseServices(): void {
  if (!isFirebaseConfigured) return;

  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

  // Configure App Check debug token strictly in local development before initializeAppCheck
  const debugTokenEnv = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
  if (import.meta.env.DEV && typeof debugTokenEnv === "string") {
    const trimmedToken = debugTokenEnv.trim();
    if (trimmedToken === "true") {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    } else if (trimmedToken.length > 0) {
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = trimmedToken;
    }
  }

  const recaptchaKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_ENTERPRISE_KEY;
  if (recaptchaKey && recaptchaKey.trim().length > 0) {
    try {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(recaptchaKey.trim()),
        isTokenAutoRefreshEnabled: true,
      });
      appCheckStatus = self.FIREBASE_APPCHECK_DEBUG_TOKEN
        ? "debug-token-active"
        : "recaptcha-enterprise-active";
    } catch (err) {
      console.warn("App Check initialization warning:", err);
      appCheckStatus = "init-warning";
    }
  } else {
    appCheckStatus = self.FIREBASE_APPCHECK_DEBUG_TOKEN
      ? "debug-flag-set-needs-site-key"
      : "missing-recaptcha-key";
  }

  // Initialize Firebase AI Logic with Gemini Developer API backend
  ai = getAI(app, { backend: new GoogleAIBackend() });

  auth = getAuth(app);

  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    db = getFirestore(app);
  }

  if (
    import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true" &&
    typeof window !== "undefined" &&
    window.location.hostname === "localhost"
  ) {
    connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "localhost", 8080);
  }

  remoteConfig = getRemoteConfig(app);
  remoteConfig.settings.minimumFetchIntervalMillis = import.meta.env.DEV ? 10_000 : 300_000;
  remoteConfig.defaultConfig = {
    cloud_model_name: DEFAULT_REMOTE_CONFIG.cloudModelName,
    prefer_on_device_redaction: DEFAULT_REMOTE_CONFIG.preferOnDeviceRedaction,
    max_on_device_chars: DEFAULT_REMOTE_CONFIG.maxOnDeviceChars,
    default_analysis_focus: DEFAULT_REMOTE_CONFIG.defaultAnalysisFocus,
  };
}

initFirebaseServices();

export { app, ai, auth, db, appCheck, remoteConfig, appCheckStatus };

export async function loadRemoteAppConfig(): Promise<RemoteAppConfig> {
  if (!remoteConfig) {
    return DEFAULT_REMOTE_CONFIG;
  }

  try {
    const activated = await fetchAndActivate(remoteConfig);
    const focusRaw = getValue(remoteConfig, "default_analysis_focus").asString();
    const focus =
      focusRaw === "summary" || focusRaw === "rewrite" ? focusRaw : "audit";

    return {
      cloudModelName:
        getValue(remoteConfig, "cloud_model_name").asString() ||
        DEFAULT_REMOTE_CONFIG.cloudModelName,
      preferOnDeviceRedaction: getValue(
        remoteConfig,
        "prefer_on_device_redaction",
      ).asBoolean(),
      maxOnDeviceChars:
        getValue(remoteConfig, "max_on_device_chars").asNumber() ||
        DEFAULT_REMOTE_CONFIG.maxOnDeviceChars,
      defaultAnalysisFocus: focus,
      source: activated ? "remote" : "default",
    };
  } catch {
    return DEFAULT_REMOTE_CONFIG;
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signInAsGuest(): Promise<User | null> {
  if (!auth) throw new Error("Firebase Auth is not configured.");
  const result = await signInAnonymously(auth);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function getFirebaseProjectInfo(): {
  configured: boolean;
  projectId: string;
  appCheckStatus: string;
} {
  return {
    configured: isFirebaseConfigured,
    projectId: firebaseConfig.projectId || "unconfigured",
    appCheckStatus,
  };
}
