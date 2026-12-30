import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { ManagedVehicle } from "@/components/providers/marketplace-provider";

const LISTINGS_COLLECTION = "listings";

export function subscribeToListings(
  onData: (listings: ManagedVehicle[]) => void,
  onError?: (err: Error) => void
): Unsubscribe | null {
  if (!db) return null;
  const colRef = collection(db, LISTINGS_COLLECTION);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items: ManagedVehicle[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ManagedVehicle;
        items.push({ ...data, id: docSnap.id });
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function saveListingToFirestore(
  listing: ManagedVehicle
): Promise<void> {
  if (!db) return;
  const ref = doc(db, LISTINGS_COLLECTION, listing.id);
  await setDoc(ref, stripUndefined(listing), { merge: true });
}

export async function updateListingInFirestore(
  id: string,
  patch: Partial<ManagedVehicle>
): Promise<void> {
  if (!db) return;
  const ref = doc(db, LISTINGS_COLLECTION, id);
  await updateDoc(ref, stripUndefined(patch) as Record<string, unknown>);
}

export async function deleteListingFromFirestore(id: string): Promise<void> {
  if (!db) return;
  const ref = doc(db, LISTINGS_COLLECTION, id);
  await deleteDoc(ref);
}

export async function seedListingsToFirestore(
  listings: ManagedVehicle[]
): Promise<number> {
  if (!db || listings.length === 0) return 0;
  const batch = writeBatch(db);
  listings.forEach((item) => {
    const ref = doc(db!, LISTINGS_COLLECTION, item.id);
    batch.set(ref, stripUndefined(item), { merge: true });
  });
  await batch.commit();
  return listings.length;
}
