import { ExpenseRound, Friend, Transfer, VenueCategory } from '../types/settlement';

export const VENUE_META: Record<
  VenueCategory,
  { label: string; defaultTitle: string; defaultMode: 'pub' | 'general' }
> = {
  pub: { label: '술집', defaultTitle: '술집', defaultMode: 'pub' },
  food: { label: '식사/밥', defaultTitle: '식당', defaultMode: 'general' },
  karaoke: { label: '노래방', defaultTitle: '노래방', defaultMode: 'general' },
  cafe: { label: '카페', defaultTitle: '카페', defaultMode: 'general' },
  pcbang: { label: 'PC방', defaultTitle: 'PC방', defaultMode: 'general' },
  taxi: { label: '택시/이동', defaultTitle: '택시비', defaultMode: 'general' },
  etc: { label: '기타', defaultTitle: '기타 지출', defaultMode: 'general' },
};

export function formatKRW(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function formatSignedKRW(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded > 0) return `+${rounded.toLocaleString('ko-KR')}원`;
  if (rounded < 0) return `-${Math.abs(rounded).toLocaleString('ko-KR')}원`;
  return '0원';
}

function splitEqually(
  total: number,
  participantIds: string[],
  allFriendIds: string[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of allFriendIds) {
    result[id] = 0;
  }
  const validParticipants = participantIds.filter((id) => allFriendIds.includes(id));
  if (total <= 0 || validParticipants.length === 0) {
    return result;
  }
  const count = validParticipants.length;
  const base = Math.floor(total / count);
  const remainder = total - base * count;

  validParticipants.forEach((id, idx) => {
    result[id] = base + (idx < remainder ? 1 : 0);
  });
  return result;
}

export interface RoundBreakdown {
  roundId: string;
  total: number;
  foodTotal: number;
  alcoholTotal: number;
  otherTotal: number;
  owedByFriend: Record<string, number>;
  foodOwedByFriend: Record<string, number>;
  alcoholOwedByFriend: Record<string, number>;
  otherOwedByFriend: Record<string, number>;
  paidByFriend: Record<string, number>;
}

export function calculateRoundBreakdown(
  round: ExpenseRound,
  friends: Friend[]
): RoundBreakdown {
  const friendIds = friends.map((f) => f.id);
  const emptyRecord = (): Record<string, number> =>
    Object.fromEntries(friendIds.map((id) => [id, 0]));

  const paidByFriend = emptyRecord();
  const foodOwedByFriend = emptyRecord();
  const alcoholOwedByFriend = emptyRecord();
  const otherOwedByFriend = emptyRecord();
  const owedByFriend = emptyRecord();

  if (round.mode === 'pub') {
    const foodTotal = Math.max(0, Math.round(round.foodAmount || 0));
    const foodSplit = splitEqually(foodTotal, round.foodParticipantIds, friendIds);

    let alcoholTotal = 0;
    let alcoholSplit = emptyRecord();

    if (round.alcoholSplitMode === 'individual') {
      for (const id of friendIds) {
        const val = Math.max(0, Math.round(round.alcoholIndividual[id] || 0));
        alcoholSplit[id] = val;
        alcoholTotal += val;
      }
    } else {
      alcoholTotal = Math.max(0, Math.round(round.alcoholTotalAmount || 0));
      alcoholSplit = splitEqually(alcoholTotal, round.alcoholDrinkerIds, friendIds);
    }

    const total = foodTotal + alcoholTotal;
    const foodPayer = friendIds.includes(round.foodPayerId)
      ? round.foodPayerId
      : friendIds[0];
    const alcoholPayer =
      round.alcoholSeparatePayer && friendIds.includes(round.alcoholPayerId)
        ? round.alcoholPayerId
        : foodPayer;

    paidByFriend[foodPayer] += foodTotal;
    paidByFriend[alcoholPayer] += alcoholTotal;

    for (const id of friendIds) {
      foodOwedByFriend[id] = foodSplit[id];
      alcoholOwedByFriend[id] = alcoholSplit[id];
      owedByFriend[id] = foodSplit[id] + alcoholSplit[id];
    }

    return {
      roundId: round.id,
      total,
      foodTotal,
      alcoholTotal,
      otherTotal: 0,
      owedByFriend,
      foodOwedByFriend,
      alcoholOwedByFriend,
      otherOwedByFriend,
      paidByFriend,
    };
  }

  // General mode (2차/3차 등)
  let total = 0;
  let split = emptyRecord();

  if (round.generalSplitMode === 'individual') {
    for (const id of friendIds) {
      const val = Math.max(0, Math.round(round.individualAmounts[id] || 0));
      split[id] = val;
      total += val;
    }
  } else {
    total = Math.max(0, Math.round(round.totalAmount || 0));
    split = splitEqually(total, round.participantIds, friendIds);
  }

  const payer = friendIds.includes(round.payerId) ? round.payerId : friendIds[0];
  paidByFriend[payer] += total;

  for (const id of friendIds) {
    otherOwedByFriend[id] = split[id];
    owedByFriend[id] = split[id];
  }

  return {
    roundId: round.id,
    total,
    foodTotal: 0,
    alcoholTotal: 0,
    otherTotal: total,
    owedByFriend,
    foodOwedByFriend,
    alcoholOwedByFriend,
    otherOwedByFriend,
    paidByFriend,
  };
}

export interface FriendSummary {
  friendId: string;
  owedTotal: number;
  owedFood: number;
  owedAlcohol: number;
  owedOther: number;
  paidTotal: number;
  netBalance: number; // positive = 받을 돈, negative = 보낼 돈
}

export interface SettlementResult {
  totalAmount: number;
  totalFood: number;
  totalAlcohol: number;
  totalOther: number;
  roundBreakdowns: Record<string, RoundBreakdown>;
  friendSummaries: Record<string, FriendSummary>;
  transfers: Transfer[];
}

export function calculateSettlement(
  rounds: ExpenseRound[],
  friends: Friend[]
): SettlementResult {
  const friendIds = friends.map((f) => f.id);
  const friendSummaries: Record<string, FriendSummary> = {};
  for (const id of friendIds) {
    friendSummaries[id] = {
      friendId: id,
      owedTotal: 0,
      owedFood: 0,
      owedAlcohol: 0,
      owedOther: 0,
      paidTotal: 0,
      netBalance: 0,
    };
  }

  let totalAmount = 0;
  let totalFood = 0;
  let totalAlcohol = 0;
  let totalOther = 0;
  const roundBreakdowns: Record<string, RoundBreakdown> = {};

  for (const round of rounds) {
    const rb = calculateRoundBreakdown(round, friends);
    roundBreakdowns[round.id] = rb;

    totalAmount += rb.total;
    totalFood += rb.foodTotal;
    totalAlcohol += rb.alcoholTotal;
    totalOther += rb.otherTotal;

    for (const id of friendIds) {
      friendSummaries[id].owedTotal += rb.owedByFriend[id];
      friendSummaries[id].owedFood += rb.foodOwedByFriend[id];
      friendSummaries[id].owedAlcohol += rb.alcoholOwedByFriend[id];
      friendSummaries[id].owedOther += rb.otherOwedByFriend[id];
      friendSummaries[id].paidTotal += rb.paidByFriend[id];
    }
  }

  for (const id of friendIds) {
    friendSummaries[id].netBalance =
      friendSummaries[id].paidTotal - friendSummaries[id].owedTotal;
  }

  // Greedy minimum transfer matching
  const debtors = friendIds
    .map((id) => ({ id, amount: -friendSummaries[id].netBalance }))
    .filter((d) => d.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const creditors = friendIds
    .map((id) => ({ id, amount: friendSummaries[id].netBalance }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const sendAmount = Math.min(debtor.amount, creditor.amount);

    if (sendAmount > 0) {
      transfers.push({
        id: `${debtor.id}->${creditor.id}`,
        fromId: debtor.id,
        toId: creditor.id,
        amount: sendAmount,
      });
    }

    debtor.amount -= sendAmount;
    creditor.amount -= sendAmount;

    if (debtor.amount === 0) i++;
    if (creditor.amount === 0) j++;
  }

  return {
    totalAmount,
    totalFood,
    totalAlcohol,
    totalOther,
    roundBreakdowns,
    friendSummaries,
    transfers,
  };
}

export function buildKakaoSummaryText(
  sessionTitle: string,
  dateStr: string,
  rounds: ExpenseRound[],
  settlement: SettlementResult,
  friends: Friend[]
): string {
  const friendMap = Object.fromEntries(friends.map((f) => [f.id, f]));
  const lines: string[] = [];

  lines.push(`[${sessionTitle || '모임 정산'}] (${dateStr})`);
  lines.push(`총 지출: ${formatKRW(settlement.totalAmount)}`);
  lines.push('');

  lines.push('■ 차수별 내역');
  rounds.forEach((round, index) => {
    const rb = settlement.roundBreakdowns[round.id];
    if (!rb) return;
    const order = `${index + 1}차`;
    if (round.mode === 'pub') {
      const payerName = friendMap[round.foodPayerId]?.name ?? '';
      lines.push(
        `${order} ${round.title} · ${formatKRW(rb.total)} (결제: ${payerName})`
      );
      lines.push(
        `  - 안주/공통: ${formatKRW(rb.foodTotal)} | 술값(따로): ${formatKRW(rb.alcoholTotal)}`
      );
    } else {
      const payerName = friendMap[round.payerId]?.name ?? '';
      lines.push(
        `${order} ${round.title} · ${formatKRW(rb.total)} (결제: ${payerName})`
      );
    }
  });

  lines.push('');
  lines.push('■ 인당 부담 금액');
  friends.forEach((f) => {
    const sum = settlement.friendSummaries[f.id];
    if (!sum) return;
    lines.push(`· ${f.name}: ${formatKRW(sum.owedTotal)}`);
  });

  lines.push('');
  lines.push('■ 송금 안내 (최소 이체)');
  if (settlement.transfers.length === 0) {
    lines.push('· 정산할 금액이 없습니다.');
  } else {
    const receiverIds = new Set<string>();
    settlement.transfers.forEach((t) => {
      const fromName = friendMap[t.fromId]?.name ?? '';
      const toName = friendMap[t.toId]?.name ?? '';
      receiverIds.add(t.toId);
      lines.push(`· ${fromName} → ${toName} : ${formatKRW(t.amount)}`);
    });

    const accountLines: string[] = [];
    receiverIds.forEach((id) => {
      const f = friendMap[id];
      if (f && f.accountNumber.trim()) {
        const bank = f.bankName.trim() ? `${f.bankName.trim()} ` : '';
        accountLines.push(`· ${f.name}: ${bank}${f.accountNumber.trim()}`);
      }
    });
    if (accountLines.length > 0) {
      lines.push('');
      lines.push('■ 입금 계좌');
      lines.push(...accountLines);
    }
  }

  return lines.join('\n');
}
