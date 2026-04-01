'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  getDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/useAuth';
import { Message, Match } from '@/lib/types';
import toast from 'react-hot-toast';

export default function ChatPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const matchId = params.matchId as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [user, authLoading, router]);

  // Load match info
  useEffect(() => {
    if (!matchId) return;
    const loadMatch = async () => {
      try {
        const matchDoc = await getDoc(doc(db, 'matches', matchId));
        if (matchDoc.exists()) {
          setMatch({ id: matchDoc.id, ...matchDoc.data() } as Match);
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadMatch();
  }, [matchId]);

  // Real-time messages
  useEffect(() => {
    if (!matchId) return;

    const q = query(
      collection(db, 'messages'),
      where('matchId', '==', matchId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Message));
      setMessages(msgs);
      setLoading(false);
      scrollToBottom();
    });

    return () => unsubscribe();
  }, [matchId]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !user || sending) return;
    const text = newMessage.trim();
    setNewMessage('');
    setSending(true);

    try {
      await addDoc(collection(db, 'messages'), {
        matchId,
        senderUid: user.uid,
        text,
        createdAt: serverTimestamp(),
        read: false,
      });

      // Update last message on match
      await updateDoc(doc(db, 'matches', matchId), {
        lastMessage: text,
        lastMessageAt: serverTimestamp(),
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to send message');
      setNewMessage(text); // Restore the message
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getPartnerName = () => {
    if (!match || !user) return 'Movie Mate';
    const partnerUid = match.users.find(u => u !== user.uid);
    return partnerUid ? (match.userNames?.[partnerUid] || 'Movie Mate') : 'Movie Mate';
  };

  const formatMessageTime = (ts: any) => {
    if (!ts) return '';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const groupMessagesByDate = () => {
    const groups: { date: string; messages: Message[] }[] = [];
    let currentDate = '';

    messages.forEach(msg => {
      const ts = msg.createdAt as any;
      const date = ts?.toDate ? ts.toDate() : new Date();
      const dateStr = date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

      if (dateStr !== currentDate) {
        currentDate = dateStr;
        groups.push({ date: dateStr, messages: [msg] });
      } else {
        groups[groups.length - 1].messages.push(msg);
      }
    });

    return groups;
  };

  const partnerName = getPartnerName();

  return (
    <div className="flex flex-col h-screen bg-cinematic-bg">
      {/* Header */}
      <div className="flex-shrink-0 bg-cinematic-card border-b border-cinematic-border px-4 py-3 safe-top">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="text-cinematic-muted hover:text-cinematic-text transition-colors p-1"
          >
            ←
          </button>
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-base font-bold border-2 border-cinematic-accent/30 flex-shrink-0"
            style={{ background: `hsl(${partnerName.charCodeAt(0) * 10}, 40%, 25%)` }}
          >
            {partnerName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-cinematic-text truncate">{partnerName}</h2>
            {match && (
              <p className="text-xs text-cinematic-textSecondary truncate">
                📍 {match.city} • 🎬 {match.commonMovieTitles?.[0]}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Common movies banner */}
      {match?.commonMovieTitles && match.commonMovieTitles.length > 0 && (
        <div className="flex-shrink-0 bg-amber-500/10 border-b border-amber-500/20 px-4 py-2">
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {match.commonMovieTitles.map((title, i) => (
              <span key={i} className="whitespace-nowrap text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded-full flex-shrink-0">
                🎬 {title}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-cinematic-accent border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-cinematic-muted text-sm">Loading messages...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center px-6">
              <div className="text-5xl mb-3">👋</div>
              <h3 className="text-lg font-semibold text-cinematic-text mb-1">Say hello!</h3>
              <p className="text-cinematic-textSecondary text-sm">
                You matched over {match?.commonMovieTitles?.[0] || 'a movie'}. Start planning!
              </p>
            </div>
          </div>
        ) : (
          <>
            {groupMessagesByDate().map((group, gi) => (
              <div key={gi}>
                {/* Date separator */}
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-cinematic-border" />
                  <span className="text-xs text-cinematic-muted px-2">{group.date}</span>
                  <div className="flex-1 h-px bg-cinematic-border" />
                </div>

                {/* Messages in this group */}
                {group.messages.map((msg, mi) => {
                  const isSent = msg.senderUid === user?.uid;
                  const prevMsg = group.messages[mi - 1];
                  const showAvatar = !isSent && (!prevMsg || prevMsg.senderUid !== msg.senderUid);

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 mb-1 ${isSent ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isSent && (
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mb-1 ${showAvatar ? '' : 'opacity-0'}`}
                          style={{ background: `hsl(${partnerName.charCodeAt(0) * 10}, 40%, 25%)` }}
                        >
                          {partnerName.charAt(0)}
                        </div>
                      )}
                      <div className={`flex flex-col gap-0.5 max-w-[75%] ${isSent ? 'items-end' : 'items-start'}`}>
                        <div className={isSent ? 'bubble-sent' : 'bubble-received'}>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                        </div>
                        <span className="text-xs text-cinematic-muted px-1">
                          {formatMessageTime(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input bar */}
      <div className="flex-shrink-0 bg-cinematic-card border-t border-cinematic-border px-3 py-3 safe-bottom">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-cinematic-bg border border-cinematic-border rounded-2xl px-4 py-2.5 text-sm text-cinematic-text placeholder-cinematic-muted focus:border-cinematic-accent focus:outline-none transition-colors"
            maxLength={500}
            disabled={sending}
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim() || sending}
            className="w-10 h-10 rounded-full bg-cinematic-accent text-black flex items-center justify-center flex-shrink-0 disabled:opacity-50 active:scale-95 transition-transform"
          >
            {sending ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <span className="text-sm font-bold">→</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
