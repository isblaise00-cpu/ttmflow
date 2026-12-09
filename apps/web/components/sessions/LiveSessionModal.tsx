'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Mic, MicOff, Video, VideoOff, MonitorUp, MonitorOff, Send, Users } from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { useSession, useJoinSession, useSendChat } from '@/hooks/useSessions';
import { useCastVote, useVoteSummary } from '@/hooks/useVoting';
import { COMMITTEE_LABELS } from '@/lib/constants';

const MILESTONE_LABELS: Record<string, string> = {
  T_MINUS_1: 'T-1', T0: 'T0', T1: 'T1', T2: 'T2', T3: 'T3', T3C: 'T3C', T4: 'T4',
};

interface Props {
  sessionId: string;
  onClose: () => void;
}

function BlinkingDecision({ decision }: { decision: 'GO' | 'NOGO' | 'INPUTS' | undefined }) {
  if (!decision) return null;
  return (
    <div className={cn(
      'animate-pulse flex items-center gap-3 px-6 py-3 rounded-xl font-black text-lg tracking-widest border-2',
      decision === 'GO' && 'bg-green-500/20 border-green-400 text-green-300',
      decision === 'NOGO' && 'bg-red-500/20 border-red-400 text-red-300',
      decision === 'INPUTS' && 'bg-orange-500/20 border-orange-400 text-orange-300',
    )}>
      <span className={cn(
        'w-3 h-3 rounded-full animate-ping',
        decision === 'GO' && 'bg-green-400',
        decision === 'NOGO' && 'bg-red-400',
        decision === 'INPUTS' && 'bg-orange-400',
      )} />
      DÉCISION : {decision === 'NOGO' ? 'NO GO' : decision}
    </div>
  );
}

function QuorumBar({ total, needed, go, nogo, inputs }: {
  total: number; needed: number; go: number; nogo: number; inputs: number;
}) {
  const pct = needed > 0 ? Math.min((total / needed) * 100, 100) : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs text-slate-400">
        <span>Quorum</span>
        <span className={cn('font-semibold', total >= needed ? 'text-green-400' : 'text-orange-400')}>
          {total}/{needed} {total >= needed ? '✓ Atteint' : '— En attente'}
        </span>
      </div>
      <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500',
            total >= needed ? 'bg-green-500' : 'bg-blue-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2 pt-1">
        {[
          { label: 'GO', count: go, color: 'bg-green-500/20 text-green-300 border-green-600' },
          { label: 'NO GO', count: nogo, color: 'bg-red-500/20 text-red-300 border-red-600' },
          { label: 'INPUTS', count: inputs, color: 'bg-orange-500/20 text-orange-300 border-orange-600' },
        ].map(({ label, count, color }) => (
          <div key={label} className={cn('rounded-lg border p-2 text-center', color)}>
            <p className="text-xl font-black">{count}</p>
            <p className="text-xs font-semibold">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveSessionModal({ sessionId, onClose }: Props) {
  const { user } = useAuthStore();
  const { data: session, isLoading } = useSession(sessionId);
  const { data: summary } = useVoteSummary(session?.milestone?.id ?? '');
  const { mutate: joinSession } = useJoinSession(sessionId);
  const { mutate: sendChatMutate } = useSendChat(sessionId);
  const { mutate: castVote, isPending: voting } = useCastVote(session?.milestone?.id ?? '');

  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [myVote, setMyVote] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // ── Socket + WebRTC screen sharing ──────────────────────────────────────
  const socketRef = useRef<Socket | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [remoteSharerName, setRemoteSharerName] = useState<string | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  // Map from peerSocketId → RTCPeerConnection
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  const getOrCreatePC = useCallback((peerSocketId: string): RTCPeerConnection => {
    if (pcsRef.current.has(peerSocketId)) return pcsRef.current.get(peerSocketId)!;
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pcsRef.current.set(peerSocketId, pc);

    pc.onicecandidate = (e) => {
      if (e.candidate && socketRef.current) {
        socketRef.current.emit('webrtc-ice', {
          sessionId,
          targetSocketId: peerSocketId,
          data: e.candidate,
        });
      }
    };

    pc.ontrack = (e) => {
      if (remoteVideoRef.current && e.streams[0]) {
        remoteVideoRef.current.srcObject = e.streams[0];
      }
    };

    return pc;
  }, [sessionId]);

  const stopSharing = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    if (socketRef.current) {
      socketRef.current.emit('screen-share-stop', { sessionId });
    }
    setIsSharing(false);
  }, [sessionId]);

  const startSharing = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
      });

      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // When user stops via browser native stop button
      stream.getVideoTracks()[0].onended = () => stopSharing();

      setIsSharing(true);

      if (socketRef.current) {
        socketRef.current.emit('screen-share-start', {
          sessionId,
          sharerName: user?.fullName ?? 'Inconnu',
        });
      }
    } catch {
      // User cancelled the dialog — no error shown
    }
  }, [sessionId, user, stopSharing]);

  // Connect socket once
  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') ?? 'http://localhost:3001';
    const socket = io(`${apiBase}/sessions`, {
      auth: { userId: user?.id },
      transports: ['websocket'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join-session', { sessionId });
    });

    // Another participant started sharing → as viewer, request offer
    socket.on('screen-share-start', ({ sharerSocketId, sharerName }: { sharerSocketId: string; sharerName: string }) => {
      setRemoteSharerName(sharerName);
      // Ask the sharer to send us an offer
      socket.emit('request-screen', { sessionId, sharerSocketId });
    });

    socket.on('screen-share-stop', () => {
      setRemoteSharerName(null);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      pcsRef.current.forEach((pc) => pc.close());
      pcsRef.current.clear();
    });

    // A new viewer joined → sharer sends them an offer
    socket.on('new-viewer', async ({ viewerSocketId }: { viewerSocketId: string }) => {
      if (!localStreamRef.current) return;
      const pc = getOrCreatePC(viewerSocketId);
      localStreamRef.current.getTracks().forEach((t) => pc.addTrack(t, localStreamRef.current!));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc-offer', { sessionId, targetSocketId: viewerSocketId, data: offer });
    });

    // Viewer receives offer → sends answer
    socket.on('webrtc-offer', async ({ fromSocketId, data }: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
      const pc = getOrCreatePC(fromSocketId);
      await pc.setRemoteDescription(new RTCSessionDescription(data));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc-answer', { sessionId, targetSocketId: fromSocketId, data: answer });
    });

    // Sharer receives answer
    socket.on('webrtc-answer', async ({ fromSocketId, data }: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
      const pc = pcsRef.current.get(fromSocketId);
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(data));
    });

    // ICE candidates
    socket.on('webrtc-ice', async ({ fromSocketId, data }: { fromSocketId: string; data: RTCIceCandidateInit }) => {
      const pc = pcsRef.current.get(fromSocketId);
      if (pc) {
        try { await pc.addIceCandidate(new RTCIceCandidate(data)); } catch { /* ignore */ }
      }
    });

    return () => {
      socket.emit('leave-session', { sessionId });
      socket.disconnect();
      stopSharing();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Join via REST on mount
  useEffect(() => {
    joinSession();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.chatMessages]);

  function handleVote(decision: string) {
    if (!session?.milestone?.id) return;
    castVote({ decision }, { onSuccess: () => setMyVote(decision) });
  }

  function handleSendChat() {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    sendChatMutate(trimmed);
    setChatInput('');
  }

  if (isLoading || !session) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#0a0f1e] flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const committeeLabel = session.milestone?.committeeType
    ? (COMMITTEE_LABELS as Record<string, string>)[session.milestone.committeeType] ?? session.milestone.committeeType
    : '';
  const milestoneLabel = session.milestone?.code
    ? (MILESTONE_LABELS[session.milestone.code] ?? session.milestone.code)
    : '';
  const projectName = session.project?.name ?? session.projectName ?? '';
  const ownerName = session.project?.owner?.fullName ?? '';

  const isCommitteeMember = user?.role === 'COMMITTEE_MEMBER' || user?.role === 'ADMIN';
  const canVote = isCommitteeMember && !!session.milestone?.id;

  const participants: Array<{ id: string; user: { id: string; fullName: string }; joinedAt?: string; leftAt?: string }> =
    session.participants ?? [];
  const messages: Array<{ id: string; content: string; senderName: string; senderId: string; sentAt: string }> =
    session.chatMessages ?? [];

  return (
    <div className="fixed inset-0 z-[100] bg-[#07111f] flex flex-col" style={{ fontFamily: 'system-ui, sans-serif' }}>

      {/* ── BANDEAU DÉCISION CLIGNOTANT ── */}
      {summary?.currentDecision && (
        <div className="flex justify-center pt-3 pb-1">
          <BlinkingDecision decision={summary.currentDecision} />
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="flex-shrink-0 bg-[#0d1b2e] border-b border-white/10 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            {committeeLabel && (
              <span className="text-blue-300 font-black text-xs tracking-widest uppercase bg-blue-500/10 border border-blue-500/30 rounded px-2 py-1">
                {committeeLabel}
              </span>
            )}
            {milestoneLabel && (
              <span className="text-white font-black text-sm tracking-wider">Jalon {milestoneLabel}</span>
            )}
            {projectName && (
              <>
                <span className="text-white/30">|</span>
                <span className="text-white font-semibold text-sm uppercase tracking-wide">{projectName}</span>
              </>
            )}
            {ownerName && (
              <>
                <span className="text-white/30">_</span>
                <span className="text-slate-300 text-sm">{ownerName}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Connected user badge */}
            {user && (
              <div className="flex items-center gap-2 bg-white/5 rounded-lg px-3 py-1.5">
                <div className="w-5 h-5 rounded-full bg-[#2E75B6] flex items-center justify-center text-white text-[10px] font-bold">
                  {user.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                </div>
                <span className="text-white text-xs font-medium">{user.fullName}</span>
              </div>
            )}
            <span className="flex items-center gap-1.5 text-xs text-green-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              TTM LIVE SESSION
            </span>
            <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>
        {session.title && (
          <p className="text-white/40 text-xs mt-1 tracking-wide">{session.title}</p>
        )}
      </div>

      {/* ── CORPS ── */}
      <div className="flex-1 flex overflow-hidden">

        {/* GAUCHE — Participants */}
        <div className="w-56 flex-shrink-0 bg-[#0d1b2e]/60 border-r border-white/10 flex flex-col">
          <div className="px-4 py-3 border-b border-white/10">
            <p className="text-xs font-semibold text-white/50 uppercase tracking-widest flex items-center gap-2">
              <Users size={12} />
              Participants ({participants.length})
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {participants.length === 0 ? (
              <p className="text-xs text-white/30 text-center mt-4">Aucun participant</p>
            ) : (
              participants.map((p) => {
                const isPresent = !!p.joinedAt && !p.leftAt;
                return (
                  <div key={p.id} className="flex items-center gap-2.5">
                    <div className="relative flex-shrink-0">
                      <div className="w-7 h-7 rounded-full bg-slate-600 flex items-center justify-center text-white text-xs font-bold">
                        {p.user.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                      </div>
                      <span className={cn(
                        'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d1b2e]',
                        isPresent ? 'bg-green-400' : 'bg-slate-500',
                      )} />
                    </div>
                    <div className="min-w-0">
                      <p className={cn('text-xs font-medium truncate', isPresent ? 'text-white' : 'text-white/40')}>
                        {p.user.fullName}
                      </p>
                      <p className="text-[10px] text-white/30">{isPresent ? 'Connecté' : 'Absent'}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CENTRE — Écran partagé OU Vote + Quorum */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-6 overflow-auto">

          {/* Écran partagé reçu */}
          {remoteSharerName && (
            <div className="w-full max-w-4xl">
              <p className="text-xs text-white/40 mb-2 text-center">
                Écran partagé par <span className="text-white font-semibold">{remoteSharerName}</span>
              </p>
              <div className="rounded-xl overflow-hidden border border-white/10 bg-black">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full max-h-[50vh] object-contain"
                />
              </div>
            </div>
          )}

          {/* Prévisualisation locale du partage */}
          {isSharing && (
            <div className="w-full max-w-sm">
              <p className="text-xs text-green-400 mb-1 text-center font-semibold">Vous partagez votre écran</p>
              <div className="rounded-xl overflow-hidden border border-green-500/30 bg-black">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full max-h-32 object-contain opacity-60"
                />
              </div>
            </div>
          )}

          {/* Quorum */}
          <div className="w-full max-w-md bg-[#0d1b2e] rounded-2xl border border-white/10 p-6">
            <QuorumBar
              total={summary?.total ?? 0}
              needed={summary?.quorumNeeded ?? 1}
              go={summary?.go ?? 0}
              nogo={summary?.nogo ?? 0}
              inputs={summary?.inputs ?? 0}
            />
          </div>

          {/* Boutons de vote */}
          {canVote && (
            <div className="w-full max-w-md space-y-4">
              <p className="text-center text-xs text-white/40 uppercase tracking-widest font-semibold">
                Votre décision
              </p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { d: 'GO', label: 'GO', ring: 'ring-green-400', bg: 'bg-green-500/20 hover:bg-green-500/40 border-green-500', text: 'text-green-300', activeBg: 'bg-green-500' },
                  { d: 'NOGO', label: 'NO GO', ring: 'ring-red-400', bg: 'bg-red-500/20 hover:bg-red-500/40 border-red-500', text: 'text-red-300', activeBg: 'bg-red-500' },
                  { d: 'INPUTS', label: 'INPUTS', ring: 'ring-orange-400', bg: 'bg-orange-500/20 hover:bg-orange-500/40 border-orange-500', text: 'text-orange-300', activeBg: 'bg-orange-500' },
                ].map(({ d, label, bg, text, activeBg, ring }) => (
                  <button
                    key={d}
                    disabled={voting}
                    onClick={() => handleVote(d)}
                    className={cn(
                      'py-5 rounded-xl border-2 font-black text-sm tracking-widest transition-all duration-200',
                      myVote === d
                        ? cn(activeBg, 'text-white border-transparent scale-105 shadow-lg', `ring-2 ${ring}`)
                        : cn(bg, text, 'border-opacity-50'),
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {myVote && (
                <p className="text-center text-xs text-white/40">
                  Vote enregistré : <span className="font-bold text-white">{myVote === 'NOGO' ? 'NO GO' : myVote}</span>
                  {' '}· Cliquez à nouveau pour modifier
                </p>
              )}
            </div>
          )}

          {!canVote && !remoteSharerName && (
            <p className="text-white/40 text-sm text-center">
              Vous observez la session en tant que {user?.role === 'OWNER' ? 'Porteur de projet' : 'Observateur'}
            </p>
          )}
        </div>

        {/* DROITE — Chat */}
        <div className="w-72 flex-shrink-0 bg-[#0d1b2e]/60 border-l border-white/10 flex flex-col">
          <div className="px-4 py-3 border-b border-white/10">
            <p className="text-xs font-semibold text-white/50 uppercase tracking-widest">Chat</p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 && (
              <p className="text-xs text-white/20 text-center mt-4">Aucun message</p>
            )}
            {messages.map((m) => {
              const isMe = m.senderId === user?.id;
              return (
                <div key={m.id} className={cn('flex flex-col', isMe ? 'items-end' : 'items-start')}>
                  <span className="text-[10px] text-white/30 mb-0.5">{m.senderName}</span>
                  <div className={cn(
                    'px-3 py-2 rounded-xl text-xs max-w-[90%] break-words',
                    isMe ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-white/10 text-white/80 rounded-bl-sm',
                  )}>
                    {m.content}
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-white/10">
            <div className="flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                placeholder="Message…"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-white/20 outline-none focus:border-blue-500"
              />
              <button
                onClick={handleSendChat}
                disabled={!chatInput.trim()}
                className="p-2 rounded-lg bg-blue-600 text-white disabled:opacity-30 hover:bg-blue-500 transition-colors"
              >
                <Send size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── PIED — Contrôles ── */}
      <div className="flex-shrink-0 bg-[#0d1b2e] border-t border-white/10 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              title={micOn ? 'Couper le micro' : 'Activer le micro'}
              onClick={() => setMicOn(!micOn)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                micOn ? 'bg-blue-600 text-white' : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white',
              )}
            >
              {micOn ? <Mic size={13} /> : <MicOff size={13} />}
              {micOn ? 'Micro actif' : 'Micro coupé'}
            </button>
            <button
              title={camOn ? 'Couper la caméra' : 'Activer la caméra'}
              onClick={() => setCamOn(!camOn)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                camOn ? 'bg-blue-600 text-white' : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white',
              )}
            >
              {camOn ? <Video size={13} /> : <VideoOff size={13} />}
              {camOn ? 'Caméra active' : 'Caméra coupée'}
            </button>
            <button
              title={isSharing ? 'Arrêter le partage' : 'Partager l\'écran'}
              onClick={isSharing ? stopSharing : startSharing}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                isSharing
                  ? 'bg-green-600 text-white hover:bg-red-600'
                  : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white',
              )}
            >
              {isSharing ? <MonitorOff size={13} /> : <MonitorUp size={13} />}
              {isSharing ? 'Arrêter le partage' : 'Partager l\'écran'}
            </button>
          </div>

          {/* User identity in footer */}
          <div className="flex items-center gap-3">
            {user && (
              <span className="text-white/30 text-xs hidden md:block">
                Connecté en tant que <span className="text-white/60 font-semibold">{user.fullName}</span>
              </span>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-white/5 text-white/60 hover:bg-red-500/20 hover:text-red-300 text-xs font-medium transition-colors border border-white/10"
            >
              Quitter la session
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
