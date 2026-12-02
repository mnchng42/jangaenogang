import { Friend, HangoutSession } from '../types/settlement';

export const DEFAULT_FRIENDS: Friend[] = [
  {
    id: 'minchang',
    name: '강민창',
    shortName: '민창',
    accentHex: '#2563EB',
    badgeBgClass: 'bg-blue-50',
    badgeTextClass: 'text-blue-700',
    bankName: '',
    accountNumber: '',
  },
  {
    id: 'daehyun',
    name: '김대현',
    shortName: '대현',
    accentHex: '#059669',
    badgeBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-700',
    bankName: '',
    accountNumber: '',
  },
  {
    id: 'jaewoon',
    name: '서재운',
    shortName: '재운',
    accentHex: '#D97706',
    badgeBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-700',
    bankName: '',
    accountNumber: '',
  },
  {
    id: 'jihoo',
    name: '이지후',
    shortName: '지후',
    accentHex: '#4F46E5',
    badgeBgClass: 'bg-indigo-50',
    badgeTextClass: 'text-indigo-700',
    bankName: '',
    accountNumber: '',
  },
];

export function getTodayKoreanDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

export function createSampleSession(): HangoutSession {
  return {
    id: 'session-initial',
    title: '금요일 모임',
    date: getTodayKoreanDate(),
    completedTransferIds: [],
    rounds: [
      {
        id: 'round-1',
        title: '1차 술집',
        category: 'pub',
        mode: 'pub',
        foodAmount: 60000,
        foodPayerId: 'minchang',
        foodParticipantIds: ['minchang', 'daehyun', 'jaewoon', 'jihoo'],
        alcoholSplitMode: 'individual',
        alcoholTotalAmount: 0,
        alcoholDrinkerIds: ['minchang', 'daehyun', 'jihoo'],
        alcoholIndividual: {
          minchang: 12000,
          daehyun: 12000,
          jaewoon: 0,
          jihoo: 12000,
        },
        alcoholSeparatePayer: false,
        alcoholPayerId: 'minchang',
        totalAmount: 0,
        payerId: 'minchang',
        generalSplitMode: 'equal',
        participantIds: ['minchang', 'daehyun', 'jaewoon', 'jihoo'],
        individualAmounts: {
          minchang: 0,
          daehyun: 0,
          jaewoon: 0,
          jihoo: 0,
        },
        memo: '안주는 같이, 술값은 마신 사람만 따로',
        createdAt: Date.now() - 3600000,
      },
      {
        id: 'round-2',
        title: '노래방',
        category: 'karaoke',
        mode: 'general',
        foodAmount: 0,
        foodPayerId: 'daehyun',
        foodParticipantIds: ['minchang', 'daehyun', 'jaewoon', 'jihoo'],
        alcoholSplitMode: 'individual',
        alcoholTotalAmount: 0,
        alcoholDrinkerIds: [],
        alcoholIndividual: {
          minchang: 0,
          daehyun: 0,
          jaewoon: 0,
          jihoo: 0,
        },
        alcoholSeparatePayer: false,
        alcoholPayerId: 'daehyun',
        totalAmount: 32000,
        payerId: 'daehyun',
        generalSplitMode: 'equal',
        participantIds: ['minchang', 'daehyun', 'jaewoon', 'jihoo'],
        individualAmounts: {
          minchang: 0,
          daehyun: 0,
          jaewoon: 0,
          jihoo: 0,
        },
        memo: '2차 4명 같이 N빵',
        createdAt: Date.now() - 1800000,
      },
    ],
  };
}

export function createEmptySession(): HangoutSession {
  return {
    id: `session-${Date.now()}`,
    title: '오늘 모임',
    date: getTodayKoreanDate(),
    completedTransferIds: [],
    rounds: [],
  };
}
