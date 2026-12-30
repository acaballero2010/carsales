"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Send,
  ArrowLeft,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { VEHICLES } from "@/lib/mock-data";
import { cn, formatPrice } from "@/lib/utils";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatMessage {
  id: string;
  sender: "buyer" | "seller";
  senderName: string;
  text: string;
  timestamp: string;
}

interface ChatThread {
  id: string;
  isRemote?: boolean;
  vehicleId: string;
  vehicleTitle: string;
  vehiclePrice: number;
  vehicleImage: string;
  sellerName: string;
  inquiryType: string;
  messages: ChatMessage[];
}

const SAMPLE_THREADS: ChatThread[] = [
  {
    id: "sample-fortuner",
    vehicleId: VEHICLES[0].id,
    vehicleTitle: `${VEHICLES[0].year} ${VEHICLES[0].make} ${VEHICLES[0].model} ${VEHICLES[0].trim}`,
    vehiclePrice: VEHICLES[0].price,
    vehicleImage: VEHICLES[0].images[0],
    sellerName: VEHICLES[0].seller.name,
    inquiryType: "Test Drive",
    messages: [
      {
        id: "m-1",
        sender: "buyer",
        senderName: "You",
        text: "Hi! Is the 2023 Fortuner LTD still available for viewing in Alabang this weekend?",
        timestamp: "Yesterday, 4:15 PM",
      },
      {
        id: "m-2",
        sender: "seller",
        senderName: VEHICLES[0].seller.name,
        text: "Hello! Yes, it's available and ready for test drive. Complete Toyota Alabang casa records and original LTO OR/CR are on hand. What time works best for you?",
        timestamp: "Yesterday, 4:28 PM",
      },
    ],
  },
  {
    id: "sample-vios",
    vehicleId: VEHICLES[1].id,
    vehicleTitle: `${VEHICLES[1].year} ${VEHICLES[1].make} ${VEHICLES[1].model} ${VEHICLES[1].trim}`,
    vehiclePrice: VEHICLES[1].price,
    vehicleImage: VEHICLES[1].images[0],
    sellerName: VEHICLES[1].seller.name,
    inquiryType: "Offer",
    messages: [
      {
        id: "m-3",
        sender: "buyer",
        senderName: "You",
        text: "Good day! Is the price slightly negotiable for cash buyers?",
        timestamp: "2h ago",
      },
      {
        id: "m-4",
        sender: "seller",
        senderName: VEHICLES[1].seller.name,
        text: "Hi! We can discuss a small cash discount upon viewing at our Las Piñas showroom. We can also assist with fast bank financing approval.",
        timestamp: "1h ago",
      },
    ],
  },
];

export function MessagesClient() {
  const { user, listings, showToast } = useMarketplace();
  const [remoteThreads, setRemoteThreads] = useState<ChatThread[]>([]);
  const [localThreads, setLocalThreads] = useState<ChatThread[]>(SAMPLE_THREADS);
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_THREADS[0].id);
  const [mobileViewingChat, setMobileViewingChat] = useState(false);
  const [draft, setDraft] = useState("");

  // Subscribe to Firestore inquiries for the signed-in user (or all for admin)
  useEffect(() => {
    if (!db || !user || !auth?.currentUser) return;

    const q =
      user.role === "admin"
        ? collection(db, "inquiries")
        : query(
            collection(db, "inquiries"),
            where("buyerUid", "==", auth.currentUser.uid)
          );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs: ChatThread[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const matchedCar = listings.find((v) => v.id === d.vehicleId);
          const initialText =
            d.type === "test-drive"
              ? `Requested a test drive for ${d.preferredDate || "upcoming date"}.`
              : d.type === "offer"
              ? `Submitted an offer of ${formatPrice(Number(d.offerAmount) || 0)}.`
              : d.message || "Sent an inquiry about this vehicle.";

          const existingMessages: ChatMessage[] = Array.isArray(d.threadMessages)
            ? d.threadMessages
            : [
                {
                  id: `init-${docSnap.id}`,
                  sender: "buyer",
                  senderName: d.buyerName || user.name,
                  text: initialText,
                  timestamp: d.createdAt
                    ? new Date(d.createdAt).toLocaleTimeString("en-PH", {
                        hour: "numeric",
                        minute: "2-digit",
                      })
                    : "Just now",
                },
              ];

          docs.push({
            id: docSnap.id,
            isRemote: true,
            vehicleId: d.vehicleId || VEHICLES[0].id,
            vehicleTitle: d.vehicleTitle || "Vehicle Inquiry",
            vehiclePrice: Number(d.vehiclePrice) || 0,
            vehicleImage: matchedCar?.images[0] || VEHICLES[0].images[0],
            sellerName: d.sellerName || "AutoTrust Seller",
            inquiryType:
              d.type === "test-drive"
                ? "Test Drive"
                : d.type === "offer"
                ? "Offer"
                : "Message",
            messages: existingMessages,
          });
        });
        setRemoteThreads(docs);
      },
      () => {
        // Ignore if offline or index not required
      }
    );

    return () => unsub();
  }, [user, listings]);

  const threads = useMemo(
    () => [...remoteThreads, ...localThreads],
    [remoteThreads, localThreads]
  );

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedId) || threads[0] || null,
    [threads, selectedId]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeThread) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: user?.role === "admin" ? "seller" : "buyer",
      senderName: user?.name || "You",
      text,
      timestamp: "Just now",
    };

    setDraft("");

    if (activeThread.isRemote && db) {
      const updatedMsgs = [...activeThread.messages, newMsg];
      setRemoteThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id ? { ...t, messages: updatedMsgs } : t
        )
      );
      try {
        await updateDoc(doc(db, "inquiries", activeThread.id), {
          threadMessages: updatedMsgs,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        showToast("Message saved locally (check Firestore connection)", "info");
      }
    } else {
      setLocalThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? { ...t, messages: [...t.messages, newMsg] }
            : t
        )
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Messages
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Direct two-way conversations for test drives, offers, and vehicle inquiries.
        </p>
      </div>

      <div className="mt-6 grid overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12 min-h-[540px]">
        {/* Left Thread List */}
        <aside
          className={cn(
            "border-r border-slate-200 lg:col-span-4",
            mobileViewingChat ? "hidden lg:block" : "block"
          )}
        >
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Conversations ({threads.length})
          </div>
          <div className="divide-y divide-slate-100">
            {threads.map((t) => {
              const last = t.messages[t.messages.length - 1];
              const isSelected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(t.id);
                    setMobileViewingChat(true);
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 p-4 text-left transition-colors cursor-pointer",
                    isSelected ? "bg-slate-50" : "hover:bg-slate-50/70"
                  )}
                >
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <Image
                      src={t.vehicleImage}
                      alt={t.vehicleTitle}
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {t.sellerName}
                      </p>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {last?.timestamp}
                      </span>
                    </div>
                    <p className="truncate text-xs font-medium text-slate-600">
                      {t.vehicleTitle}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {last?.text}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Active Conversation */}
        <section
          className={cn(
            "flex flex-col lg:col-span-8",
            mobileViewingChat ? "flex" : "hidden lg:flex"
          )}
        >
          {activeThread ? (
            <>
              {/* Thread Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileViewingChat(false)}
                    aria-label="Back to conversations"
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {activeThread.sellerName}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {activeThread.inquiryType}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500 tabular-nums">
                      {activeThread.vehicleTitle} · {formatPrice(activeThread.vehiclePrice)}
                    </p>
                  </div>
                </div>

                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href={`/cars/${activeThread.vehicleId}`}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">View Car</span>
                  </Link>
                </Button>
              </div>

              {/* Message Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6 bg-[#F9F9F8]">
                {activeThread.messages.map((msg) => {
                  const isMine =
                    user?.role === "admin"
                      ? msg.sender === "seller"
                      : msg.sender === "buyer";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col max-w-[82%]",
                        isMine ? "ml-auto items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-xl px-4 py-2.5 text-sm leading-relaxed",
                          isMine
                            ? "bg-slate-900 text-white"
                            : "border border-slate-200 bg-white text-slate-800"
                        )}
                      >
                        {msg.text}
                      </div>
                      <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {msg.senderName} · {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5 sm:px-6"
              >
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a reply about viewing, financing, or offer..."
                  className="flex-1 rounded-lg"
                />
                <Button type="submit" disabled={!draft.trim()}>
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <MessageSquare className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                Select a conversation to start messaging
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
