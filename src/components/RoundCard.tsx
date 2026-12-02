import { Pencil, Trash2 } from 'lucide-react';
import { ExpenseRound, Friend } from '../types/settlement';
import { formatKRW, RoundBreakdown, VENUE_META } from '../utils/calculator';

interface RoundCardProps {
  index: number;
  round: ExpenseRound;
  breakdown: RoundBreakdown;
  friends: Friend[];
  highlightedFriendId: string | null;
  onEdit: (round: ExpenseRound) => void;
  onDelete: (roundId: string) => void;
}

export function RoundCard({
  index,
  round,
  breakdown,
  friends,
  highlightedFriendId,
  onEdit,
  onDelete,
}: RoundCardProps) {
  const friendMap = Object.fromEntries(friends.map((f) => [f.id, f]));
  const categoryLabel = VENUE_META[round.category]?.label ?? '기타';

  const payerLabel =
    round.mode === 'pub'
      ? round.alcoholSeparatePayer && round.alcoholPayerId !== round.foodPayerId
        ? `안주 ${friendMap[round.foodPayerId]?.name ?? ''} · 술 ${friendMap[round.alcoholPayerId]?.name ?? ''}`
        : `${friendMap[round.foodPayerId]?.name ?? ''} 결제`
      : `${friendMap[round.payerId]?.name ?? ''} 결제`;

  const highlightedOwed = highlightedFriendId
    ? breakdown.owedByFriend[highlightedFriendId] ?? 0
    : null;

  return (
    <article className="p-5 sm:p-6 transition-colors hover:bg-slate-50/40">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span className="font-semibold text-blue-600">{index + 1}차</span>
            <span aria-hidden="true">·</span>
            <span>{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{payerLabel}</span>
          </div>

          <h3 className="text-lg font-semibold text-slate-900 break-words">
            {round.title}
          </h3>

          {round.memo && (
            <p className="mt-1 text-sm text-slate-500">{round.memo}</p>
          )}
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
          <div className="text-left sm:text-right">
            <div className="text-xl font-bold text-slate-900 font-num">
              {formatKRW(breakdown.total)}
            </div>
            {highlightedFriendId && highlightedOwed !== null && (
              <div className="text-xs font-medium text-blue-600 font-num mt-0.5">
                {friendMap[highlightedFriendId]?.name} 부담 {formatKRW(highlightedOwed)}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(round)}
              aria-label={`${round.title} 수정`}
              className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>수정</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(round.id)}
              aria-label={`${round.title} 삭제`}
              className="min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {round.mode === 'pub' ? (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-600">
                안주·공통 (같이 계산)
              </span>
              <span className="text-sm font-semibold text-slate-900 font-num">
                {formatKRW(breakdown.foodTotal)}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
              {friends.map((f) => {
                const share = breakdown.foodOwedByFriend[f.id] ?? 0;
                const isHighlighted = highlightedFriendId === f.id;
                return (
                  <span
                    key={f.id}
                    className={
                      share === 0
                        ? 'text-slate-400 line-through'
                        : isHighlighted
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-600'
                    }
                  >
                    {f.shortName}{' '}
                    <span className="font-num">{formatKRW(share)}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="md:border-l md:border-slate-100 md:pl-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-amber-700">
                술값 (따로 계산)
              </span>
              <span className="text-sm font-semibold text-slate-900 font-num">
                {formatKRW(breakdown.alcoholTotal)}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
              {friends.map((f) => {
                const share = breakdown.alcoholOwedByFriend[f.id] ?? 0;
                const isHighlighted = highlightedFriendId === f.id;
                return (
                  <span
                    key={f.id}
                    className={
                      share === 0
                        ? 'text-slate-400'
                        : isHighlighted
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-700 font-medium'
                    }
                  >
                    {f.shortName}{' '}
                    <span className="font-num">
                      {share === 0 ? '안 마심' : formatKRW(share)}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {round.generalSplitMode === 'equal'
              ? `참여 ${round.participantIds.length}명 N빵`
              : '인원별 개별 계산'}
          </span>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {friends.map((f) => {
              const share = breakdown.owedByFriend[f.id] ?? 0;
              const isHighlighted = highlightedFriendId === f.id;
              return (
                <span
                  key={f.id}
                  className={
                    share === 0
                      ? 'text-slate-400'
                      : isHighlighted
                      ? 'text-blue-700 font-semibold'
                      : 'text-slate-600'
                  }
                >
                  {f.shortName}{' '}
                  <span className="font-num">
                    {share === 0 ? '불참' : formatKRW(share)}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}
