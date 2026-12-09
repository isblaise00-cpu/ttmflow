import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma.service';

interface JoinSessionPayload {
  sessionId: string;
}

interface LeaveSessionPayload {
  sessionId: string;
}

interface SendMessagePayload {
  sessionId: string;
  content: string;
}

interface LiveVotePayload {
  sessionId: string;
  milestoneId: string;
  decision: 'GO' | 'NOGO' | 'INPUTS';
  comment?: string;
}

interface WebRtcSignalPayload {
  sessionId: string;
  targetSocketId: string;
  data: unknown;
}

interface ScreenShareStartPayload {
  sessionId: string;
  sharerSocketId: string;
  sharerName: string;
}

interface ScreenShareStopPayload {
  sessionId: string;
}

@WebSocketGateway({ cors: true, namespace: '/sessions' })
export class SessionsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(SessionsGateway.name);

  // Map sessionId -> Set of connected userIds
  private connectedParticipants = new Map<string, Set<string>>();

  constructor(private prisma: PrismaService) {}

  afterInit() {
    this.logger.log('SessionsGateway initialisé');
  }

  handleConnection(client: Socket) {
    this.logger.log(`Client connecté : ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client déconnecté : ${client.id}`);
    // Nettoyer les rooms au déconnect
    const rooms = Array.from(client.rooms);
    rooms.forEach((room) => {
      if (room !== client.id) {
        const participants = this.connectedParticipants.get(room);
        if (participants) {
          // On ne peut pas récupérer le userId ici sans contexte supplémentaire
          // Le frontend doit émettre leave-session avant de se déconnecter
          this.server.to(room).emit('participant-update', {
            sessionId: room,
            count: this.server.sockets.adapter.rooms.get(room)?.size ?? 0,
          });
        }
      }
    });
  }

  @SubscribeMessage('join-session')
  async handleJoinSession(
    @MessageBody() payload: JoinSessionPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const { sessionId } = payload;
    await client.join(sessionId);

    if (!this.connectedParticipants.has(sessionId)) {
      this.connectedParticipants.set(sessionId, new Set());
    }

    const participantCount = this.server.sockets.adapter.rooms.get(sessionId)?.size ?? 0;

    this.server.to(sessionId).emit('participant-update', {
      sessionId,
      count: participantCount,
    });

    this.logger.log(`Client ${client.id} a rejoint la session ${sessionId}`);

    return { event: 'joined', sessionId };
  }

  @SubscribeMessage('leave-session')
  async handleLeaveSession(
    @MessageBody() payload: LeaveSessionPayload,
    @ConnectedSocket() client: Socket,
  ) {
    const { sessionId } = payload;
    await client.leave(sessionId);

    const participantCount = this.server.sockets.adapter.rooms.get(sessionId)?.size ?? 0;

    this.server.to(sessionId).emit('participant-update', {
      sessionId,
      count: participantCount,
    });

    this.logger.log(`Client ${client.id} a quitté la session ${sessionId}`);

    return { event: 'left', sessionId };
  }

  @SubscribeMessage('send-message')
  async handleSendMessage(
    @MessageBody() payload: SendMessagePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const { sessionId, content } = payload;

    // Récupérer l'userId depuis les données d'authentification du socket si disponible
    const userId = (client.handshake.auth as { userId?: string }).userId;

    // Persister le message en base
    let message: {
      id: string;
      sessionId: string;
      userId: string;
      content: string;
      createdAt: Date;
      user?: { id: string; firstName: string; lastName: string; fullName: string; avatarUrl: string | null };
    } | null = null;

    if (userId) {
      try {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { fullName: true },
        });
        await this.prisma.sessionChatMessage.create({
          data: {
            sessionId,
            senderId: userId,
            senderName: user?.fullName ?? 'Inconnu',
            content,
          },
        });
        message = {
          id: `msg-${Date.now()}`,
          sessionId,
          userId,
          content,
          createdAt: new Date(),
        };
      } catch (err) {
        this.logger.error('Erreur lors de la persistance du message', err);
      }
    }

    const messageData = message ?? {
      id: `tmp-${Date.now()}`,
      sessionId,
      userId: userId ?? 'anonymous',
      content,
      createdAt: new Date(),
    };

    this.server.to(sessionId).emit('new-message', messageData);

    return { event: 'message-sent' };
  }

  /** WebRTC signaling — relay offer/answer/ICE to a specific peer */
  @SubscribeMessage('webrtc-offer')
  handleWebRtcOffer(
    @MessageBody() payload: WebRtcSignalPayload,
    @ConnectedSocket() client: Socket,
  ) {
    this.server.to(payload.targetSocketId).emit('webrtc-offer', {
      ...payload,
      fromSocketId: client.id,
    });
  }

  @SubscribeMessage('webrtc-answer')
  handleWebRtcAnswer(
    @MessageBody() payload: WebRtcSignalPayload,
    @ConnectedSocket() client: Socket,
  ) {
    this.server.to(payload.targetSocketId).emit('webrtc-answer', {
      ...payload,
      fromSocketId: client.id,
    });
  }

  @SubscribeMessage('webrtc-ice')
  handleWebRtcIce(
    @MessageBody() payload: WebRtcSignalPayload,
    @ConnectedSocket() client: Socket,
  ) {
    this.server.to(payload.targetSocketId).emit('webrtc-ice', {
      ...payload,
      fromSocketId: client.id,
    });
  }

  /** Notify room that a participant started screen sharing */
  @SubscribeMessage('screen-share-start')
  handleScreenShareStart(
    @MessageBody() payload: ScreenShareStartPayload,
    @ConnectedSocket() client: Socket,
  ) {
    // Broadcast to others in the room (not the sharer)
    client.to(payload.sessionId).emit('screen-share-start', {
      sharerSocketId: client.id,
      sharerName: payload.sharerName,
    });
    // Return own socket id so client can use it for WebRTC targeting
    return { event: 'screen-share-started', socketId: client.id };
  }

  /** Notify room that screen sharing stopped */
  @SubscribeMessage('screen-share-stop')
  handleScreenShareStop(
    @MessageBody() payload: ScreenShareStopPayload,
    @ConnectedSocket() client: Socket,
  ) {
    client.to(payload.sessionId).emit('screen-share-stop', { sharerSocketId: client.id });
    return { event: 'screen-share-stopped' };
  }

  /** When a new participant joins, broadcast their socket id to the sharer so they can send an offer */
  @SubscribeMessage('request-screen')
  handleRequestScreen(
    @MessageBody() payload: { sessionId: string; sharerSocketId: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.server.to(payload.sharerSocketId).emit('new-viewer', { viewerSocketId: client.id });
  }

  @SubscribeMessage('live-vote')
  async handleLiveVote(
    @MessageBody() payload: LiveVotePayload,
    @ConnectedSocket() client: Socket,
  ) {
    const { sessionId, milestoneId, decision, comment } = payload;
    const userId = (client.handshake.auth as { userId?: string }).userId;

    if (!userId) {
      return { event: 'error', message: 'Authentification requise' };
    }

    try {
      // Upsert du vote en base
      const vote = await this.prisma.vote.upsert({
        where: { milestoneId_userId: { milestoneId, userId } },
        update: { decision, comment, votedAt: new Date() },
        create: { milestoneId, userId, decision, comment },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              fullName: true,
              avatarUrl: true,
            },
          },
        },
      });

      // Calculer le résumé des votes
      const votes = await this.prisma.vote.findMany({ where: { milestoneId } });
      const summary = {
        go: votes.filter((v) => v.decision === 'GO').length,
        nogo: votes.filter((v) => v.decision === 'NOGO').length,
        inputs: votes.filter((v) => v.decision === 'INPUTS').length,
        total: votes.length,
      };

      this.server.to(sessionId).emit('vote-update', {
        sessionId,
        milestoneId,
        vote,
        summary,
      });

      return { event: 'vote-cast', vote };
    } catch (err) {
      this.logger.error('Erreur lors du vote live', err);
      return { event: 'error', message: 'Erreur lors du vote' };
    }
  }
}
