export interface Friend {
  id: string;
  name: string;
  shortName: string;
  accentHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
  bankName: string;
  accountNumber: string;
}

export type VenueCategory =
  | 'pub'
  | 'food'
  | 'karaoke'
  | 'cafe'
  | 'pcbang'
  | 'taxi'
  | 'etc';

export type AlcoholSplitMode = 'individual' | 'equal_drinkers';
export type GeneralSplitMode = 'equal' | 'individual';

export interface ExpenseRound {
  id: string;
  title: string;
  category: VenueCategory;
  mode: 'pub' | 'general';

  // 술집 모드 (안주·공통 같이 + 술값 따로)
  foodAmount: number;
  foodPayerId: string;
  foodParticipantIds: string[];
  alcoholSplitMode: AlcoholSplitMode;
  alcoholTotalAmount: number;
  alcoholDrinkerIds: string[];
  alcoholIndividual: Record<string, number>;
  alcoholSeparatePayer: boolean;
  alcoholPayerId: string;

  // 일반 모드 (2차/3차 등)
  totalAmount: number;
  payerId: string;
  generalSplitMode: GeneralSplitMode;
  participantIds: string[];
  individualAmounts: Record<string, number>;

  memo?: string;
  createdAt: number;
}

export interface Transfer {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
}

export interface HangoutSession {
  id: string;
  title: string;
  date: string;
  rounds: ExpenseRound[];
  completedTransferIds: string[];
}

export interface ArchivedSession extends HangoutSession {
  savedAt: number;
  totalAmount: number;
}
