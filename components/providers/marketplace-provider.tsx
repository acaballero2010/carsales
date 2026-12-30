"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { MotionConfig, AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info } from "lucide-react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  signOut as firebaseSignOut,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import {
  VEHICLES,
  Vehicle,
  ListingStatus,
  BodyType,
} from "@/lib/mock-data";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";
import {
  subscribeToListings,
  saveListingToFirestore,
  updateListingInFirestore,
  deleteListingFromFirestore,
  seedListingsToFirestore,
} from "@/lib/firestore-listings";

export type UserRole = "user" | "admin";
export type VerificationStatus = "unverified" | "pending" | "verified";

export interface KycInfo {
  idType: string;
  idLast4: string;
  mobile: string;
  submittedAt: string;
}

export interface SavedSearch {
  id: string;
  label: string;
  queryString: string;
  priceAlerts: boolean;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  location: string;
  phone: string;
  verificationStatus: VerificationStatus;
  kyc?: KycInfo;
  isDemo?: boolean;
}

export interface ManagedVehicle extends Vehicle {
  status: ListingStatus;
  ownerEmail: string;
  ownerUid?: string;
}

export interface NewListingInput {
  year: number;
  make: string;
  model: string;
  trim: string;
  bodyType: BodyType;
  price: number;
  mileage: number;
  location: string;
  vin: string;
  images: string[];
  sellerName: string;
  sellerEmail: string;
  sellerPhone: string;
  accidents: number;
  titleStatus: string;
  description?: string;
}

interface ToastMessage {
  id: number;
  text: string;
  tone?: "success" | "info";
}

interface AuthResult {
  ok: boolean;
  error?: string;
  role?: UserRole;
}

interface MarketplaceContextValue {
  // Firebase status
  firestoreConnected: boolean;
  firestoreDocCount: number;
  syncSeedToFirestore: () => Promise<void>;

  // Auth & KYC
  user: AuthUser | null;
  authLoading: boolean;
  allUsers: AuthUser[];
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (
    name: string,
    email: string,
    password: string,
    location?: string
  ) => Promise<AuthResult>;
  loginWithGoogle: () => Promise<AuthResult>;
  resetPassword: (email: string) => Promise<AuthResult>;
  loginAsDemo: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  submitVerification: (input: {
    idType: string;
    idNumber: string;
    mobile: string;
    location: string;
  }) => Promise<void>;
  reviewUserVerification: (
    userId: string,
    status: VerificationStatus
  ) => Promise<void>;

  // Listings CRUD
  listings: ManagedVehicle[];
  publishedListings: ManagedVehicle[];
  addListing: (input: NewListingInput) => ManagedVehicle;
  updateListing: (id: string, patch: Partial<ManagedVehicle>) => void;
  deleteListing: (id: string) => void;
  setListingStatus: (id: string, status: ListingStatus) => void;
  toggleFeatured: (id: string) => void;
  toggleVerified: (id: string) => void;
  getListingById: (id: string) => ManagedVehicle | undefined;

  // Saved, Compare, Recently Viewed & Analytics
  savedIds: string[];
  savedSearches: SavedSearch[];
  compareIds: string[];
  recentlyViewedIds: string[];
  recordVehicleView: (id: string) => void;
  getListingMetrics: (id: string) => { views: number; saves: number; inquiries: number };
  recordInquiryMetric: (id: string) => void;
  isSaved: (id: string) => boolean;
  toggleSave: (id: string, label?: string) => void;
  saveSearch: (label: string, queryString: string) => void;
  deleteSavedSearch: (id: string) => void;
  toggleSearchAlert: (id: string) => void;
  isComparing: (id: string) => boolean;
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  showToast: (text: string, tone?: "success" | "info") => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const GUEST_SAVED_STORAGE_KEY = "autotrust_ph_guest_saved_v2";
const GUEST_SEARCHES_STORAGE_KEY = "autotrust_ph_guest_searches_v1";
const RECENTLY_VIEWED_STORAGE_KEY = "autotrust_ph_recent_v1";
const METRICS_STORAGE_KEY = "autotrust_ph_metrics_v1";
const COMPARE_STORAGE_KEY = "autotrust_ph_compare_cars_v1";
const DEMO_AUTH_STORAGE_KEY = "autotrust_ph_demo_auth_v1";
const LISTINGS_STORAGE_KEY = "autotrust_ph_listings_v1";

const DEMO_SAVED_SAMPLE = [
  "2023-toyota-fortuner-ltd-4x2",
  "2023-toyota-vios-xle-cvt",
];

export const DEMO_USERS: Record<UserRole, AuthUser> = {
  user: {
    id: "usr-miguel",
    name: "Miguel Santos",
    email: "miguel@autotrust.ph",
    role: "user",
    location: "Las Piñas, Metro Manila",
    phone: "+63 918 555 0129",
    verificationStatus: "verified",
    kyc: {
      idType: "LTO Driver's License",
      idLast4: "4821",
      mobile: "+63 918 555 0129",
      submittedAt: "2026-12-15",
    },
    isDemo: true,
  },
  admin: {
    id: "usr-admin",
    name: "Elena Cruz (Admin)",
    email: "admin@autotrust.ph",
    role: "admin",
    location: "Makati, Metro Manila",
    phone: "+63 917 555 0100",
    verificationStatus: "verified",
    isDemo: true,
  },
};

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please double-check and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    case "auth/operation-not-allowed":
      return "This sign-in provider is not enabled in Firebase Console yet.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return "Authentication failed. Please try again.";
  }
}

function buildInitialListings(): ManagedVehicle[] {
  const base: ManagedVehicle[] = VEHICLES.map((v) => ({
    ...v,
    status: "published" as ListingStatus,
    ownerEmail:
      v.id === "2022-toyota-innova-28e-diesel"
        ? DEMO_USERS.user.email
        : v.sellerType === "Private"
        ? "private@autotrust.ph"
        : "dealer@autotrust.ph",
  }));

  const pendingSeed: ManagedVehicle = {
    id: "2021-toyota-vios-g-cvt-pending",
    year: 2021,
    make: "Toyota",
    model: "Vios",
    trim: "1.5 G CVT",
    bodyType: "Sedan",
    price: 625000,
    marketAvgPrice: 660000,
    mileage: 33400,
    transmission: "CVT",
    fuelType: "Gasoline",
    drivetrain: "FWD",
    exteriorColor: "White Pearl Crystal Shine",
    interiorColor: "Black Fabric",
    engine: "1.5L Dual VVT-i 4-Cyl",
    horsepower: 106,
    fuelEconomy: "12.8 km/L city / 18.6 km/L hwy",
    vin: "PA1B13F39M4091288",
    stockNumber: "AT-PH9401",
    location: "Las Piñas, Metro Manila",
    sellerType: "Private",
    seller: {
      name: "Miguel Santos (Verified Private Seller)",
      rating: 5.0,
      reviewCount: 3,
      verified: true,
      responseTime: "Usually replies in 30 mins",
      address: "BF Resort Village, Las Piñas City",
      phone: "+63 918 555 0129",
    },
    badges: ["1-Owner"],
    featured: false,
    listedDaysAgo: 1,
    images: [
      "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=85",
    ],
    features: [
      "Push-Start Button & Smart Entry",
      "7-inch Touchscreen + Apple CarPlay",
      "Paddle Shifters & Eco/Sport Modes",
      "Complete Casa PMS Records",
    ],
    inspection: {
      score: 148,
      date: "Pending Final Review",
      inspector: "Assigned — AutoTrust Mobile South",
      categories: VEHICLES[0].inspection.categories,
    },
    history: {
      accidents: 0,
      owners: 1,
      serviceRecords: 6,
      titleStatus: "Clean LTO OR/CR",
      personalUse: true,
      lastServiceDate: "Oct 2026",
    },
    description:
      "First-owned 2021 Toyota Vios 1.5 G CVT kept in BF Resort Village, Las Piñas. Complete LTO OR/CR, flood-free, awaiting final admin approval.",
    status: "pending",
    ownerEmail: DEMO_USERS.user.email,
  };

  return [pendingSeed, ...base];
}

async function syncUserProfileToFirestore(
  uid: string,
  profile: AuthUser,
  savedIds?: string[]
) {
  if (!db) return;
  try {
    const payload: Record<string, unknown> = {
      name: profile.name,
      email: profile.email,
      role: profile.role,
      location: profile.location,
      phone: profile.phone,
      verificationStatus: profile.verificationStatus,
      updatedAt: new Date().toISOString(),
    };
    if (profile.kyc) payload.kyc = profile.kyc;
    if (Array.isArray(savedIds)) payload.savedIds = savedIds;
    await setDoc(doc(db, "users", uid), payload, { merge: true });
  } catch {
    // Ignore if offline
  }
}

export function MarketplaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(auth));
  const [allUsers, setAllUsers] = useState<AuthUser[]>([]);
  const [listings, setListings] = useState<ManagedVehicle[]>(buildInitialListings);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [metricsMap, setMetricsMap] = useState<
    Record<string, { views: number; saves: number; inquiries: number }>
  >({});
  const [hydrated, setHydrated] = useState(false);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [firestoreDocCount, setFirestoreDocCount] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Hydrate listings & compare from localStorage asynchronously after mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const rawListings = localStorage.getItem(LISTINGS_STORAGE_KEY);
        if (rawListings) {
          const parsed = JSON.parse(rawListings);
          if (Array.isArray(parsed) && parsed.length > 0) setListings(parsed);
        }
        const rawCompare = localStorage.getItem(COMPARE_STORAGE_KEY);
        if (rawCompare) {
          const parsed = JSON.parse(rawCompare);
          if (Array.isArray(parsed)) setCompareIds(parsed.slice(0, 3));
        }
        const rawRecent = localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY);
        if (rawRecent) {
          const parsed = JSON.parse(rawRecent);
          if (Array.isArray(parsed)) setRecentlyViewedIds(parsed.slice(0, 6));
        }
        const rawMetrics = localStorage.getItem(METRICS_STORAGE_KEY);
        if (rawMetrics) {
          const parsed = JSON.parse(rawMetrics);
          if (parsed && typeof parsed === "object") setMetricsMap(parsed);
        }
      } catch {}
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Real Firebase onAuthStateChanged listener + per-user savedIds & verificationStatus
  useEffect(() => {
    if (!auth) return;

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        // Load guest savedIds & searches (starts empty for fresh visitors)
        try {
          const rawGuest = localStorage.getItem(GUEST_SAVED_STORAGE_KEY);
          setSavedIds(rawGuest ? JSON.parse(rawGuest) : []);
          const rawSearches = localStorage.getItem(GUEST_SEARCHES_STORAGE_KEY);
          setSavedSearches(rawSearches ? JSON.parse(rawSearches) : []);
        } catch {
          setSavedIds([]);
          setSavedSearches([]);
        }
        setAuthLoading(false);
        return;
      }

      // Demo Anonymous session
      if (fbUser.isAnonymous) {
        let demoProfile: AuthUser = { ...DEMO_USERS.user, id: fbUser.uid };
        try {
          const rawDemo = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
          if (rawDemo) {
            demoProfile = { ...(JSON.parse(rawDemo) as AuthUser), id: fbUser.uid };
          }
        } catch {}

        if (db) {
          try {
            const snap = await getDoc(doc(db, "users", fbUser.uid));
            if (snap.exists()) {
              const data = snap.data();
              setSavedIds(
                Array.isArray(data.savedIds)
                  ? data.savedIds
                  : demoProfile.role === "user"
                  ? DEMO_SAVED_SAMPLE
                  : []
              );
            } else {
              const initialDemoSaved =
                demoProfile.role === "user" ? DEMO_SAVED_SAMPLE : [];
              setSavedIds(initialDemoSaved);
              await syncUserProfileToFirestore(
                fbUser.uid,
                demoProfile,
                initialDemoSaved
              );
            }
          } catch {
            setSavedIds(demoProfile.role === "user" ? DEMO_SAVED_SAMPLE : []);
          }
        }

        setUser(demoProfile);
        setAuthLoading(false);
        return;
      }

      // Real Email/Password or Google authenticated user
      let profileRole: UserRole = "user";
      let verificationStatus: VerificationStatus = "unverified";
      let kyc: KycInfo | undefined = undefined;
      let location = "Metro Manila";
      let phone = "";
      let userSaved: string[] = [];
      let name =
        fbUser.displayName ||
        (fbUser.email ? fbUser.email.split("@")[0] : "AutoTrust User");

      if (db) {
        try {
          const snap = await getDoc(doc(db, "users", fbUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            if (data.role === "admin" || data.role === "user") {
              profileRole = data.role;
            }
            if (
              data.verificationStatus === "unverified" ||
              data.verificationStatus === "pending" ||
              data.verificationStatus === "verified"
            ) {
              verificationStatus = data.verificationStatus;
            }
            if (data.kyc) kyc = data.kyc as KycInfo;
            if (data.name) name = data.name;
            if (data.location) location = data.location;
            if (data.phone) phone = data.phone;
            if (Array.isArray(data.savedIds)) userSaved = data.savedIds;
            if (Array.isArray(data.savedSearches)) {
              setSavedSearches(data.savedSearches as SavedSearch[]);
            } else {
              setSavedSearches([]);
            }
          } else {
            // Brand-new real user starts with 0 saved vehicles & unverified status
            await syncUserProfileToFirestore(
              fbUser.uid,
              {
                id: fbUser.uid,
                name,
                email: fbUser.email || "",
                role: "user",
                location,
                phone,
                verificationStatus: "unverified",
                isDemo: false,
              },
              []
            );
          }
        } catch {}
      }

      setSavedIds(userSaved);
      setUser({
        id: fbUser.uid,
        name,
        email: fbUser.email || "",
        role: profileRole,
        location,
        phone,
        verificationStatus,
        kyc,
        isDemo: false,
      });
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // Subscribe to live Firestore listings
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeToListings(
      (remoteListings) => {
        setFirestoreConnected(true);
        setFirestoreDocCount(remoteListings.length);
        if (remoteListings.length > 0) {
          setListings(remoteListings);
        }
      },
      () => {
        setFirestoreConnected(false);
      }
    );
    return () => {
      if (unsub) unsub();
    };
  }, []);

  // Subscribe to Firestore users collection when signed in as Admin (for KYC Review tab)
  useEffect(() => {
    if (!db || !user || user.role !== "admin") return;
    const unsub = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const list: AuthUser[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            name: d.name || "AutoTrust User",
            email: d.email || "",
            role: d.role === "admin" ? "admin" : "user",
            location: d.location || "Metro Manila",
            phone: d.phone || "",
            verificationStatus:
              d.verificationStatus === "verified" ||
              d.verificationStatus === "pending"
                ? d.verificationStatus
                : "unverified",
            kyc: d.kyc as KycInfo | undefined,
          });
        });
        setAllUsers(list);
      },
      () => {
        // Ignore permission error if admin doc not yet synced
      }
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LISTINGS_STORAGE_KEY, JSON.stringify(listings));
    } catch {}
  }, [listings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {}
  }, [compareIds, hydrated]);

  const showToast = useCallback(
    (text: string, tone: "success" | "info" = "success") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const syncSeedToFirestore = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      showToast("Firebase config missing in .env.local", "info");
      return;
    }
    try {
      let current = auth.currentUser;
      if (!current) {
        const cred = await signInAnonymously(auth);
        current = cred.user;
      }

      if (user) {
        await syncUserProfileToFirestore(current.uid, {
          ...user,
          id: current.uid,
        });
      }

      const count = await seedListingsToFirestore(listings);
      setFirestoreConnected(true);
      setFirestoreDocCount(count);
      showToast(`Synced ${count} vehicles to Cloud Firestore!`);
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      console.error("Firestore sync failed:", err);
      showToast(
        code
          ? `Firestore sync failed (${code}).`
          : "Could not sync to Firestore — check console for details.",
        "info"
      );
    }
  }, [listings, user, showToast]);

  // Real async Email/Password Login
  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password.trim()) {
        return { ok: false, error: "Please enter your email and password." };
      }
      if (!auth) {
        return { ok: false, error: "Firebase Auth is not configured." };
      }
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        let role: UserRole = "user";
        if (db) {
          const snap = await getDoc(doc(db, "users", cred.user.uid));
          if (snap.exists() && snap.data().role === "admin") {
            role = "admin";
          }
        }
        try {
          localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
        } catch {}
        showToast("Signed in successfully");
        return { ok: true, role };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      }
    },
    [showToast]
  );

  // Real async Email/Password Registration (starts unverified with 0 saved vehicles)
  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      location = "Las Piñas, Metro Manila"
    ): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!name.trim() || !cleanEmail || password.length < 6) {
        return {
          ok: false,
          error: "Please fill all fields (password must be at least 6 characters).",
        };
      }
      if (!auth) {
        return { ok: false, error: "Firebase Auth is not configured." };
      }
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() });
        const profile: AuthUser = {
          id: cred.user.uid,
          name: name.trim(),
          email: cleanEmail,
          role: "user",
          location,
          phone: "",
          verificationStatus: "unverified",
          isDemo: false,
        };
        await syncUserProfileToFirestore(cred.user.uid, profile, []);
        try {
          localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
        } catch {}
        setSavedIds([]);
        setUser(profile);
        showToast(`Account created — welcome, ${profile.name}!`);
        return { ok: true, role: "user" };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      }
    },
    [showToast]
  );

  // Google Sign-In (starts unverified with 0 saved vehicles if brand-new)
  const loginWithGoogle = useCallback(async (): Promise<AuthResult> => {
    if (!auth) {
      return { ok: false, error: "Firebase Auth is not configured." };
    }
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const profile: AuthUser = {
        id: cred.user.uid,
        name: cred.user.displayName || "AutoTrust User",
        email: cred.user.email || "",
        role: "user",
        location: "Metro Manila",
        phone: "",
        verificationStatus: "unverified",
        isDemo: false,
      };
      let loadedSaved: string[] = [];

      if (db) {
        const snap = await getDoc(doc(db, "users", cred.user.uid));
        if (snap.exists()) {
          const d = snap.data();
          if (d.role === "admin") profile.role = "admin";
          if (
            d.verificationStatus === "pending" ||
            d.verificationStatus === "verified"
          ) {
            profile.verificationStatus = d.verificationStatus;
          }
          if (d.kyc) profile.kyc = d.kyc as KycInfo;
          if (d.location) profile.location = d.location;
          if (d.phone) profile.phone = d.phone;
          if (Array.isArray(d.savedIds)) loadedSaved = d.savedIds;
        } else {
          await syncUserProfileToFirestore(cred.user.uid, profile, []);
        }
      }
      try {
        localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      } catch {}
      setSavedIds(loadedSaved);
      setUser(profile);
      showToast(`Signed in with Google as ${profile.name}`);
      return { ok: true, role: profile.role };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  }, [showToast]);

  // Password Reset
  const resetPassword = useCallback(
    async (email: string): Promise<AuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: "Enter your email address first." };
      }
      if (!auth) {
        return { ok: false, error: "Firebase Auth is not configured." };
      }
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        showToast("Password reset email sent! Check your inbox.");
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      }
    },
    [showToast]
  );

  // Instant Demo Login
  const loginAsDemo = useCallback(
    async (role: UserRole) => {
      const demo = DEMO_USERS[role];
      try {
        localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(demo));
      } catch {}

      const initialSaved = role === "user" ? DEMO_SAVED_SAMPLE : [];
      if (auth) {
        try {
          const cred = auth.currentUser?.isAnonymous
            ? { user: auth.currentUser }
            : await signInAnonymously(auth);
          const profile = { ...demo, id: cred.user.uid };
          await syncUserProfileToFirestore(cred.user.uid, profile, initialSaved);
          setSavedIds(initialSaved);
          setUser(profile);
        } catch {
          setSavedIds(initialSaved);
          setUser(demo);
        }
      } else {
        setSavedIds(initialSaved);
        setUser(demo);
      }

      showToast(
        role === "admin"
          ? "Signed in as Demo Platform Admin"
          : `Signed in as ${demo.name}`
      );
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    } catch {}
    setUser(null);
    setSavedIds([]);
    setSavedSearches([]);
    setCompareIds([]);
    if (auth) {
      await firebaseSignOut(auth).catch(() => {});
    }
    showToast("You have been signed out", "info");
  }, [showToast]);

  // User KYC Verification submission
  const submitVerification = useCallback(
    async (input: {
      idType: string;
      idNumber: string;
      mobile: string;
      location: string;
    }) => {
      if (!user) return;
      const digits = input.idNumber.replace(/\s+/g, "");
      const kyc: KycInfo = {
        idType: input.idType,
        idLast4: digits.slice(-4) || "0000",
        mobile: input.mobile.trim(),
        submittedAt: new Date().toISOString().slice(0, 10),
      };
      const updated: AuthUser = {
        ...user,
        phone: input.mobile.trim(),
        location: input.location.trim() || user.location,
        verificationStatus: "pending",
        kyc,
      };
      setUser(updated);
      if (auth?.currentUser) {
        await syncUserProfileToFirestore(auth.currentUser.uid, updated, savedIds);
      }
      showToast("Verification submitted! Pending Admin KYC review.");
    },
    [user, savedIds, showToast]
  );

  // Admin KYC Review
  const reviewUserVerification = useCallback(
    async (userId: string, status: VerificationStatus) => {
      setAllUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, verificationStatus: status } : u
        )
      );
      if (user?.id === userId) {
        setUser((prev) => (prev ? { ...prev, verificationStatus: status } : prev));
      }
      if (db) {
        try {
          await updateDoc(doc(db, "users", userId), {
            verificationStatus: status,
            updatedAt: new Date().toISOString(),
          });
        } catch {}
      }
      showToast(
        status === "verified"
          ? "User account verified!"
          : "User verification status updated",
        status === "verified" ? "success" : "info"
      );
    },
    [user, showToast]
  );

  // Listings CRUD
  const publishedListings = useMemo(
    () => listings.filter((v) => v.status === "published"),
    [listings]
  );

  const addListing = useCallback(
    (input: NewListingInput): ManagedVehicle => {
      const slug = `${input.year}-${input.make}-${input.model}-${Date.now()
        .toString()
        .slice(-4)}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");

      const fallbackImages = [
        "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=85",
        "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1200&q=85",
      ];

      const newVehicle: ManagedVehicle = {
        id: slug,
        year: input.year,
        make: input.make,
        model: input.model,
        trim: input.trim || "Standard",
        bodyType: input.bodyType,
        price: input.price,
        marketAvgPrice: Math.round(input.price * 1.06),
        mileage: input.mileage,
        transmission: "Automatic",
        fuelType: "Gasoline",
        drivetrain: input.bodyType === "Pickup" ? "4x4" : "FWD",
        exteriorColor: "Pearl White",
        interiorColor: "Black",
        engine: "1.5L 4-Cyl",
        horsepower: 120,
        fuelEconomy: "13.0 km/L city / 18.0 km/L hwy",
        vin: input.vin || `ATPH${Date.now().toString().slice(-10)}`,
        stockNumber: `AT-U${Date.now().toString().slice(-4)}`,
        location: input.location,
        sellerType: "Private",
        seller: {
          name: `${input.sellerName} (${
            user?.verificationStatus === "verified"
              ? "Verified Private Seller"
              : "Private Seller"
          })`,
          rating: 5.0,
          reviewCount: 1,
          verified: user?.verificationStatus === "verified",
          responseTime: "Usually replies in 1 hour",
          address: input.location,
          phone: input.sellerPhone,
        },
        badges: ["1-Owner"],
        featured: false,
        listedDaysAgo: 1,
        images: input.images.length > 0 ? input.images : fallbackImages,
        features: [
          "LTO OR/CR Ready for Transfer",
          "Well-Maintained Personal Unit",
          "Cold Air Conditioning",
          "Available for Viewing & Test Drive",
        ],
        inspection: {
          score: 145,
          date: "Scheduled",
          inspector: "Pending AutoTrust Verification",
          categories: VEHICLES[0].inspection.categories,
        },
        history: {
          accidents: input.accidents,
          owners: 1,
          serviceRecords: 4,
          titleStatus: input.titleStatus,
          personalUse: true,
          lastServiceDate: "Dec 2026",
        },
        description:
          input.description?.trim() ||
          `${input.year} ${input.make} ${input.model} ${input.trim} located in ${input.location}. Submitted directly by ${input.sellerName} via AutoTrust PH.`,
        status: "pending",
        ownerEmail: (user?.email || input.sellerEmail).toLowerCase(),
        ownerUid: auth?.currentUser?.uid || user?.id,
      };

      setListings((prev) => [newVehicle, ...prev]);

      if (auth?.currentUser) {
        saveListingToFirestore(newVehicle).catch(() => {});
      }

      return newVehicle;
    },
    [user]
  );

  const updateListing = useCallback(
    (id: string, patch: Partial<ManagedVehicle>) => {
      setListings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
      if (auth?.currentUser) {
        updateListingInFirestore(id, patch).catch(() => {});
      }
      showToast("Listing updated");
    },
    [showToast]
  );

  const deleteListing = useCallback(
    (id: string) => {
      setListings((prev) => prev.filter((item) => item.id !== id));
      setSavedIds((prev) => prev.filter((sid) => sid !== id));
      setCompareIds((prev) => prev.filter((cid) => cid !== id));
      if (auth?.currentUser) {
        deleteListingFromFirestore(id).catch(() => {});
      }
      showToast("Listing removed", "info");
    },
    [showToast]
  );

  const setListingStatus = useCallback(
    (id: string, status: ListingStatus) => {
      setListings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      if (auth?.currentUser) {
        updateListingInFirestore(id, { status }).catch(() => {});
      }
      const labels: Record<ListingStatus, string> = {
        published: "Listing approved & published",
        pending: "Listing moved to pending review",
        sold: "Listing marked as sold",
        rejected: "Listing rejected",
      };
      showToast(labels[status], status === "published" ? "success" : "info");
    },
    [showToast]
  );

  const toggleFeatured = useCallback(
    (id: string) => {
      let nextFeatured = false;
      setListings((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          nextFeatured = !item.featured;
          return { ...item, featured: nextFeatured };
        })
      );
      if (auth?.currentUser) {
        updateListingInFirestore(id, { featured: nextFeatured }).catch(() => {});
      }
      showToast("Updated featured placement", "info");
    },
    [showToast]
  );

  const toggleVerified = useCallback(
    (id: string) => {
      let nextPatch: Partial<ManagedVehicle> | null = null;
      setListings((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const hasVerified = item.badges.includes("Verified");
          const nextBadges = hasVerified
            ? item.badges.filter((b) => b !== "Verified")
            : (["Verified", ...item.badges] as Vehicle["badges"]);
          nextPatch = {
            badges: nextBadges,
            seller: { ...item.seller, verified: !hasVerified },
          };
          return { ...item, ...nextPatch };
        })
      );
      if (nextPatch && auth?.currentUser) {
        updateListingInFirestore(id, nextPatch).catch(() => {});
      }
      showToast("Updated 150-Pt Verified badge", "info");
    },
    [showToast]
  );

  const getListingById = useCallback(
    (id: string) => listings.find((item) => item.id === id),
    [listings]
  );

  // Per-user Saved & Compare (persists to Firestore users/{uid}.savedIds when signed in)
  const isSaved = useCallback((id: string) => savedIds.includes(id), [savedIds]);

  const toggleSave = useCallback(
    (id: string, label?: string) => {
      setSavedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];

        if (exists) {
          showToast(
            label ? `Removed ${label} from saved` : "Removed from saved cars",
            "info"
          );
          setCompareIds((c) => c.filter((cid) => cid !== id));
        } else {
          showToast(label ? `Saved ${label}` : "Added to saved cars", "success");
        }

        if (auth?.currentUser && db) {
          setDoc(
            doc(db, "users", auth.currentUser.uid),
            { savedIds: next, updatedAt: new Date().toISOString() },
            { merge: true }
          ).catch(() => {});
        } else {
          try {
            localStorage.setItem(GUEST_SAVED_STORAGE_KEY, JSON.stringify(next));
          } catch {}
        }

        return next;
      });
    },
    [showToast]
  );

  const persistSavedSearches = useCallback((next: SavedSearch[]) => {
    if (auth?.currentUser && db) {
      setDoc(
        doc(db, "users", auth.currentUser.uid),
        { savedSearches: next, updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch(() => {});
    } else {
      try {
        localStorage.setItem(GUEST_SEARCHES_STORAGE_KEY, JSON.stringify(next));
      } catch {}
    }
  }, []);

  const saveSearch = useCallback(
    (label: string, queryString: string) => {
      setSavedSearches((prev) => {
        if (prev.some((s) => s.queryString === queryString)) {
          showToast("This search is already saved", "info");
          return prev;
        }
        const entry: SavedSearch = {
          id: `srch-${Date.now()}`,
          label,
          queryString,
          priceAlerts: true,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        const next = [entry, ...prev].slice(0, 10);
        persistSavedSearches(next);
        showToast("Search saved — price-drop alerts enabled");
        return next;
      });
    },
    [persistSavedSearches, showToast]
  );

  const deleteSavedSearch = useCallback(
    (id: string) => {
      setSavedSearches((prev) => {
        const next = prev.filter((s) => s.id !== id);
        persistSavedSearches(next);
        return next;
      });
      showToast("Saved search removed", "info");
    },
    [persistSavedSearches, showToast]
  );

  const toggleSearchAlert = useCallback(
    (id: string) => {
      setSavedSearches((prev) => {
        const next = prev.map((s) =>
          s.id === id ? { ...s, priceAlerts: !s.priceAlerts } : s
        );
        persistSavedSearches(next);
        return next;
      });
    },
    [persistSavedSearches]
  );

  const isComparing = useCallback(
    (id: string) => compareIds.includes(id),
    [compareIds]
  );

  const toggleCompare = useCallback(
    (id: string) => {
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 3) {
          showToast("You can compare up to 3 vehicles side-by-side", "info");
          return prev;
        }
        return [...prev, id];
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const recordVehicleView = useCallback((id: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 6);
      try {
        localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setMetricsMap((prev) => {
      const current = prev[id] || { views: 0, saves: 0, inquiries: 0 };
      const next = {
        ...prev,
        [id]: { ...current, views: current.views + 1 },
      };
      try {
        localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const recordInquiryMetric = useCallback((id: string) => {
    setMetricsMap((prev) => {
      const current = prev[id] || { views: 0, saves: 0, inquiries: 0 };
      const next = {
        ...prev,
        [id]: { ...current, inquiries: current.inquiries + 1 },
      };
      try {
        localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const getListingMetrics = useCallback(
    (id: string) => {
      // Deterministic realistic baseline + live session increments
      let hash = 0;
      for (let i = 0; i < id.length; i++) {
        hash = (hash * 31 + id.charCodeAt(i)) % 1000;
      }
      const delta = metricsMap[id] || { views: 0, saves: 0, inquiries: 0 };
      return {
        views: 42 + (hash % 180) + delta.views,
        saves: 4 + (hash % 18) + (savedIds.includes(id) ? 1 : 0) + delta.saves,
        inquiries: 1 + (hash % 6) + delta.inquiries,
      };
    },
    [metricsMap, savedIds]
  );

  return (
    <MotionConfig reducedMotion="user">
      <MarketplaceContext.Provider
        value={{
          firestoreConnected,
          firestoreDocCount,
          syncSeedToFirestore,
          user,
          authLoading,
          allUsers: user?.role === "admin" ? allUsers : [],
          login,
          register,
          loginWithGoogle,
          resetPassword,
          loginAsDemo,
          logout,
          submitVerification,
          reviewUserVerification,
          listings,
          publishedListings,
          addListing,
          updateListing,
          deleteListing,
          setListingStatus,
          toggleFeatured,
          toggleVerified,
          getListingById,
          savedIds,
          savedSearches,
          compareIds,
          recentlyViewedIds,
          recordVehicleView,
          getListingMetrics,
          recordInquiryMetric,
          isSaved,
          toggleSave,
          saveSearch,
          deleteSavedSearch,
          toggleSearchAlert,
          isComparing,
          toggleCompare,
          clearCompare,
          showToast,
        }}
      >
        {children}
        {/* Accessible Toast Region */}
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6"
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-auto flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-900/15"
              >
                {toast.tone === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Info className="h-4 w-4 text-blue-400" />
                )}
                <span>{toast.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </MarketplaceContext.Provider>
    </MotionConfig>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error("useMarketplace must be used inside MarketplaceProvider");
  }
  return ctx;
}
