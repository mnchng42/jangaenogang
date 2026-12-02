import { Friend } from '../types/settlement';
import { FriendSummary, formatKRW, formatSignedKRW } from '../utils/calculator';

interface MemberStripProps {
  friends: Friend[];
  summaries: Record<string, FriendSummary>;
  selectedFriendId: string | null;
  onSelectFriend: (friendId: string | null) => void;
}

export function MemberStrip({
  friends,
  summaries,
  selectedFriendId,
  onSelectFriend,
}: MemberStripProps) {
  return (
    <section
      aria-label="멤버별 정산 요약"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 -mb-px -mr-px">
        {friends.map((friend) => {
          const summary = summaries[friend.id];
          const net = summary?.netBalance ?? 0;
          const owed = summary?.owedTotal ?? 0;
          const paid = summary?.paidTotal ?? 0;
          const isSelected = selectedFriendId === friend.id;

          const statusText =
            net > 0 ? '받을 돈' : net < 0 ? '보낼 돈' : '정산 완료';
          const netColorClass =
            net > 0
              ? 'text-emerald-700'
              : net < 0
              ? 'text-rose-700'
              : 'text-slate-600';

          return (
            <button
              key={friend.id}
              type="button"
              onClick={() => onSelectFriend(isSelected ? null : friend.id)}
              className={`w-full text-left p-5 border-b border-r border-slate-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${friend.badgeBgClass} ${friend.badgeTextClass}`}
                  >
                    {friend.shortName}
                  </span>
                  <span className="text-base font-semibold text-slate-900 truncate">
                    {friend.name}
                  </span>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${netColorClass}`}
                >
                  {statusText}
                </span>
              </div>

              <div
                className={`text-xl font-bold font-num tracking-tight ${netColorClass}`}
              >
                {formatSignedKRW(net)}
              </div>

              <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                <span className="whitespace-nowrap">
                  부담{' '}
                  <strong className="font-medium text-slate-700 font-num">
                    {formatKRW(owed)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  결제{' '}
                  <strong className="font-medium text-slate-700 font-num">
                    {formatKRW(paid)}
                  </strong>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
