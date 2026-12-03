"use client";

import React, { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertCircle, RefreshCw, ShoppingCart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { createClient } from "@/lib/supabase/client";

function PaymentSuccessProcessor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    totalCredits,
    clearCart,
    refreshCart,
    showToast,
  } = useCart();
  const supabase = createClient();

  const [isProcessing, setIsProcessing] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 중복 실행 방지 Ref
  const isExecutedRef = useRef(false);

  const paymentKey = searchParams.get("paymentKey");
  const orderId = searchParams.get("orderId");
  const amountStr = searchParams.get("amount");
  const amount = amountStr ? Number(amountStr) : 0;

  useEffect(() => {
    // 1. 파라미터 또는 인증 로딩 대기
    if (authLoading) return;

    if (!paymentKey || !orderId || !amountStr) {
      setIsProcessing(false);
      setErrorMessage("결제 승인에 필요한 파라미터(paymentKey, orderId, amount)가 누락되었습니다.");
      return;
    }

    if (!user) {
      setIsProcessing(false);
      setErrorMessage("로그인 세션이 만료되었습니다. 다시 로그인해 주세요.");
      return;
    }

    // 중복 호출 방지
    if (isExecutedRef.current) return;
    isExecutedRef.current = true;

    const processPaymentApproval = async () => {
      try {
        setIsProcessing(true);
        setErrorMessage(null);

        // 2. 서버 API Route (/api/payment/confirm) 호출하여 토스페이먼츠 결제 승인 요청
        const confirmRes = await fetch("/api/payment/confirm", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount,
          }),
        });

        const confirmResult = await confirmRes.json();

        if (!confirmRes.ok) {
          console.error("Payment confirmation failed:", confirmResult);
          throw new Error(confirmResult.message || "토스페이먼츠 결제 승인에 실패했습니다.");
        }

        // 3. 결제 승인 성공 시 supabase 주문 데이터 저장
        // a. 현재 사용자의 장바구니 과목들 조회
        const { data: cartData, error: cartError } = await supabase
          .from("cart_items")
          .select(`
            id,
            user_id,
            course_id,
            courses (*)
          `)
          .eq("user_id", user.id);

        if (cartError) {
          console.error("Cart fetch error during payment success:", cartError);
        }

        const validCartItems = cartData || [];
        const orderCourses = validCartItems
          .map((item: any) => item.courses)
          .filter(Boolean);

        // b. orders 테이블에 주문 레코드 생성 (토스페이먼츠 연동 필드 포함)
        const { data: orderData, error: orderInsertError } = await supabase
          .from("orders")
          .insert({
            order_no: orderId,
            user_id: user.id,
            total_courses: orderCourses.length > 0 ? orderCourses.length : 1,
            total_credits: totalCredits || 0,
            total_price: amount,
            status: "completed",
            toss_payment_key: paymentKey,
            toss_order_id: orderId,
            created_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (orderInsertError || !orderData) {
          console.error("Order insertion error:", orderInsertError);
          throw new Error("주문 정보 저장에 실패했습니다.");
        }

        // c. order_items 테이블에 장바구니 각 교과목 일괄 삽입
        if (orderCourses.length > 0) {
          const orderItemsPayload = orderCourses.map((c: any) => ({
            order_id: orderData.id,
            course_id: c.순번,
            이수구분: c.이수구분 || null,
            이수영역: c.이수영역 || null,
            교과목명: c.교과목명 || "교과목",
            담당교수: c.담당교수 || null,
            시간표: c["시간표(시간)"] || c["시간표(교시)"] || null,
            학점: c.학점 || 0,
            수강가격: c.수강가격 || 0,
          }));

          const { error: itemsError } = await supabase
            .from("order_items")
            .insert(orderItemsPayload);

          if (itemsError) {
            console.error("Order items insertion error:", itemsError);
          }
        }

        // d. CartContext의 장바구니를 전체 비운다 (cart_items 테이블 삭제 포함)
        await clearCart();
        await refreshCart();

        // e. 토스트 메시지 표시
        showToast("수강 신청이 완료되었습니다!", "success");

        // f. 1.5초 후 /orders 페이지로 자동 이동
        setTimeout(() => {
          router.replace("/orders");
        }, 1500);
      } catch (err: any) {
        console.error("Payment process error:", err);
        setIsProcessing(false);
        setErrorMessage("결제 처리에 실패했습니다. 기초교육원으로 문의해주세요.");
      }
    };

    processPaymentApproval();
  }, [authLoading, user, paymentKey, orderId, amountStr]);

  // 로딩 중 UI
  if (isProcessing) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl p-8 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight mb-1">
              결제를 처리하고 있습니다...
            </h3>
            <p className="text-xs text-slate-400">
              잠시만 기다려 주세요. 결제 승인 및 수강신청을 완료하고 있습니다.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 오류 발생 시 UI
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c1424] border border-[#1e293b] rounded-2xl p-6 sm:p-8 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400 shadow-xl">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-lg font-bold text-white mb-2">
            결제 처리에 실패했습니다. 기초교육원으로 문의해주세요.
          </h3>
          {errorMessage && (
            <p className="text-xs text-rose-400/90 leading-relaxed bg-rose-950/30 p-3 rounded-xl border border-rose-900/40 font-mono">
              {errorMessage}
            </p>
          )}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href="/cart"
            className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>장바구니로 돌아가기</span>
          </Link>
          <Link
            href="/"
            className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <span>메인으로</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        </div>
      }
    >
      <PaymentSuccessProcessor />
    </Suspense>
  );
}
