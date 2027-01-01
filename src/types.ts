export interface MessageInput {
  groupId: string;
  participantId: string;
  text: string;
  timestamp?: number;
}

export interface StyleProfile {
  messagesSeen: number;
  casual: number;
  humor: number;
  profanity: number;
  questionRate: number;
  avgLength: number;
  updatedAt: number;
}

export interface GroupProfile extends StyleProfile {
  groupId: string;
}

export interface ReplyDecision {
  shouldReply: boolean;
  reason: string;
}
