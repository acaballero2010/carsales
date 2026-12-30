import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { signInAnonymously } from "firebase/auth";
import { auth, storage } from "@/lib/firebase";

export async function uploadListingPhoto(file: File): Promise<{
  url: string;
  persisted: boolean;
}> {
  // Always create an immediate preview URL fallback
  const localUrl = URL.createObjectURL(file);

  if (!storage || !auth) {
    return { url: localUrl, persisted: false };
  }

  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uid = auth.currentUser?.uid || "guest";
    const storageRef = ref(
      storage,
      `listings/${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`
    );

    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type || "image/jpeg",
    });
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return { url: downloadUrl, persisted: true };
  } catch {
    // Graceful fallback if Firebase Storage bucket isn't provisioned on Spark plan yet
    return { url: localUrl, persisted: false };
  }
}
