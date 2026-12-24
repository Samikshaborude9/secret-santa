export type CircleType = 'COMPANY' | 'TEAM' | 'FRIENDS' | 'FAMILY';
export type Role = 'OWNER' | 'ADMIN' | 'MEMBER';
export type EventStatus = 'DRAFT' | 'OPEN' | 'MATCHED' | 'REVEALED' | 'CLOSED';

export interface Me { id: string; name: string; email: string; avatarUrl: string | null; remindersOn: boolean }

export interface Circle {
  id: string; name: string; type: CircleType; description: string | null; logoUrl: string | null; slug: string; myRole: Role;
  _count?: { members: number; events: number; memories: number };
}
export interface Member { userId: string; name: string; avatarUrl: string | null; role: Role }

export interface EventView {
  id: string; circleId: string; circleName?: string; title: string;
  budgetMin: number | null; budgetMax: number | null; currency: string;
  joinDeadline: string; exchangeDate: string | null; revealAt: string; timezone: string;
  status: EventStatus; matchedAt: string | null; allowEarlyReveal: boolean; isAdmin: boolean;
  counts: { participants: number; confirmed: number };
  me: { joined: boolean; confirmed: boolean; matched: boolean; opened: boolean; revealOpened: boolean };
}
export interface Participant { participantId: string; userId: string; name: string; avatarUrl: string | null; confirmed: boolean; opened?: boolean }

export type WishKind = 'GIFT_IDEA' | 'LIKE' | 'HOBBY' | 'LINK' | 'NOTE';
export interface Wish { id: string; kind: WishKind; text: string; url: string | null }

export interface Recipient { participantId: string; name: string; avatarUrl: string | null }
export interface Reveal {
  giver: { name: string; avatarUrl: string | null };
  guess: { guessedName: string; correct: boolean } | null;
  note: string | null;
}

export type MemoryKind = 'PHOTO' | 'GIFT_RECEIVED' | 'GIFT_GIVEN' | 'DECOR' | 'TEAM';
export interface Memory {
  id: string; url: string; kind: MemoryKind; caption: string | null; width: number | null; height: number | null;
  year: number; eventId: string | null; uploaderName?: string; canDelete: boolean; createdAt: string;
}
export interface Collage { id: string; title: string; layout: string; url: string; year: number; createdAt: string; createdByName?: string }

export const CIRCLE_META: Record<CircleType, { label: string; emoji: string; tint: string; blurb: string }> = {
  COMPANY: { label: 'Company', emoji: '🏢', tint: 'bg-ice', blurb: 'For offices and organisations' },
  TEAM: { label: 'Team', emoji: '🧝', tint: 'bg-mint', blurb: 'For one team or department' },
  FRIENDS: { label: 'Friends', emoji: '🎉', tint: 'bg-blush', blurb: 'College gangs and friend groups' },
  FAMILY: { label: 'Family', emoji: '🏡', tint: 'bg-[#fff1cc]', blurb: 'For the whole family' },
};
