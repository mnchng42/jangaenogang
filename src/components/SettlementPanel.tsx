import { ArrowRight, Check, Copy } from 'lucide-react';
import { Friend } from '../types/settlement';
import { formatKRW, formatSignedKRW, SettlementResult } from '../utils/calculator';

interface SettlementPanelProps {
  friends: Friend[];
  settlement: SettlementResult;
  completedTransferIds: string[];
  onToggleTransferComplete: (transferId: string) => void;
  kakaoText: string;
  onCopySummary: () => void;
  copied: boolean;
}

export function SettlementPanel({
  friends,
  settlement,
  completedTransferIds,
  onToggleTransferComplete,
  kakaoText,
  onCopySummary,
  copied,
}: SettlementPanelProps) {
  const friendMap = Object.fromEntries(friends.map((f) => [f.id, f]));

  return (
    <div className="space-y-6">
      {/* 1. 이체 송금 안내 */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              이체 송금 안내
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {settlement.transfers.length > 0
                ? `총 ${settlement.transfers.length}번의 송금으로 정산이 끝납니다.`
                : '지출 내역을 추가하면 누가 누구에게 보낼지 자동으로 계산됩니다.'}
            </p>
          </div>
          {settlement.transfers.length > 0 && (
            <span className="text-xs font-medium text-slate-500 font-num whitespace-nowrap shrink-0">
              완료 {completedTransferIds.filter((id) => settlement.transfers.some((t) => t.id === id)).length}/{settlement.transfers.length}
            </span>
          )}
        </div>

        {settlement.transfers.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            정산할 이체 내역이 없습니다.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {settlement.transfers.map((transfer) => {
              const from = friendMap[transfer.fromId];
              const to = friendMap[transfer.toId];
              const isDone = completedTransferIds.includes(transfer.id);
              const hasAccount = Boolean(to?.accountNumber.trim());

              return (
                <div
                  key={transfer.id}
                  className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-3 transition-colors ${
                    isDone ? 'bg-slate-50/80' : 'bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm sm:text-base font-semibold text-slate-900">
                      <span className={isDone ? 'line-through text-slate-400' : ''}>
                        {from?.name}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className={isDone ? 'line-through text-slate-400' : 'text-blue-700'}>
                        {to?.name}
                      </span>
                    </div>

                    {hasAccount && (
                      <div className="mt-1 text-xs text-slate-500 font-mono-num truncate">
                        {to.bankName ? `${to.bankName} ` : ''}
                        {to.accountNumber}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-base sm:text-lg font-bold font-num ${
                        isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {formatKRW(transfer.amount)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onToggleTransferComplete(transfer.id)}
                      aria-pressed={isDone}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        isDone
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isDone ? '송금 완료' : '완료 체크'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. 카카오톡 공유용 정산서 */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">카카오톡 공유용 정산서</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              복사해서 단톡방에 바로 붙여넣기 하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onCopySummary}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? '복사됨' : '내용 복사'}</span>
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <pre className="whitespace-pre-wrap break-words text-xs sm:text-sm leading-relaxed text-slate-700 font-sans bg-slate-50 border border-slate-200 rounded-xl p-4">
            {kakaoText}
          </pre>
        </div>
      </section>

      {/* 3. 인원별 상세 정산표 */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-slate-900">인원별 상세 정산표</h2>
          <span className="text-xs text-slate-500 font-num">
            총 {formatKRW(settlement.totalAmount)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                <th className="py-3 pl-5 pr-2 whitespace-nowrap">이름</th>
                <th className="py-3 px-2 text-right whitespace-nowrap">총 부담</th>
                <th className="py-3 px-2 text-right whitespace-nowrap">결제한 금액</th>
                <th className="py-3 pl-2 pr-5 text-right whitespace-nowrap">정산 차액</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {friends.map((f) => {
                const s = settlement.friendSummaries[f.id];
                const net = s?.netBalance ?? 0;
                return (
                  <tr key={f.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 pl-5 pr-2 font-semibold text-slate-900 whitespace-nowrap">
                      {f.name}
                    </td>
                    <td className="py-3.5 px-2 text-right font-semibold text-slate-900 font-num whitespace-nowrap">
                      {formatKRW(s?.owedTotal ?? 0)}
                    </td>
                    <td className="py-3.5 px-2 text-right text-slate-600 font-num whitespace-nowrap">
                      {formatKRW(s?.paidTotal ?? 0)}
                    </td>
                    <td
                      className={`py-3.5 pl-2 pr-5 text-right font-bold font-num whitespace-nowrap ${
                        net > 0
                          ? 'text-emerald-700'
                          : net < 0
                          ? 'text-rose-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {formatSignedKRW(net)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
