"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";

function PaymentFailProcessor() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const code = searchParams.get("code") || "PAYMENT_FAILED";
  const message = searchParams.get("message") || "결제가 취소되었거나 처리 중 오류가 발생했습니다.";

  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    // 마운트 시 상단 토스트 슬라이드 다운 애니메이션 트리거
    const showTimer = setTimeout(() => {
      setShowToast(true);
    }, 100);

    // 3초 후 토스트 숨김 및 장바구니(/cart) 페이지로 자동 이동
    const redirectTimer = setTimeout(() => {
      setShowToast(false);
      router.replace("/cart");
    }, 3000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <div className="relative min-h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center p-4 overflow-hidden font-sans">
      {/* 1. 상단 가운데 슬라이드 다운 토스트 알림 */}
      <div
        className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ease-out ${
          showToast
            ? "translate-y-0 opacity-100 scale-100"
            : "-translate-y-12 opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-rose-950/95 border border-rose-500/80 text-rose-200 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md max-w-md w-max">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
          <span className="leading-tight">
            결제에 실패했습니다: {message}
          </span>
        </div>
      </div>

      {/* 2. 화면 중앙: 메인 디자인 컨셉 카드 & 장바구니 복귀 안내 */}
      <div className="w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl p-8 text-center shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400 shadow-lg">
          <Loader2 className="w-7 h-7 animate-spin text-rose-400" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-white tracking-tight mb-1.5">
            잠시 후 장바구니로 돌아갑니다...
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            결제가 정상적으로 완료되지 않았습니다. 장바구니에서 내역을 확인해 주세요.
          </p>
        </div>

        {code && (
          <div className="pt-2">
            <span className="inline-block text-[11px] font-mono px-2.5 py-1 rounded-lg bg-[#131d31] border border-slate-800 text-slate-400">
              코드: {code}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-rose-400" />
        </div>
      }
    >
      <PaymentFailProcessor />
    </Suspense>
  );
}
