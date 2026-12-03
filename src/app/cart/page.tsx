"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SidebarMenu from "@/components/SidebarMenu";
import LoginModal from "@/components/LoginModal";
import UserProfilePopover from "@/components/UserProfilePopover";
import WeeklyTimetable from "@/components/WeeklyTimetable";
import PayerInfoModal from "@/components/PayerInfoModal";
import AdminPasswordModal from "@/components/AdminPasswordModal";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { createClient } from "@/lib/supabase/client";
import { MAX_CREDITS } from "@/constants/courseRules";
import { loadTossPayments } from "@tosspayments/tosspayments-sdk";
import {
  ShoppingCart,
  LogIn,
  ClipboardList,
  Trash2,
  ArrowRight,
  Clock,
  Award,
  DollarSign,
  AlertCircle,
  AlertTriangle,
  CreditCard,
  CheckCircle2,
  Loader2,
  Shield,
} from "lucide-react";

export default function CartPage() {
  const router = useRouter();
  const { user, profile, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    totalCount,
    totalCredits,
    totalPrice,
    isLoading: cartLoading,
    removeFromCart,
    clearCart,
    refreshCart,
    getCourseWarningReasons,
    showToast,
  } = useCart();

  const supabase = createClient();

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const { isAdmin } = useIsAdmin();
  const [loginModalMessage, setLoginModalMessage] = useState<string | undefined>(undefined);

  // 삭제 확인 모달 대상 (단일 삭제 시 courseId / 전체 비우기 시 'all')
  const [deleteTarget, setDeleteTarget] = useState<number | "all" | null>(null);

  // 결제자 정보 입력 모달 열림 여부
  const [isPayerModalOpen, setIsPayerModalOpen] = useState(false);

  // 수강신청 확인 모달 열림 여부 및 로딩 상태
  const [isOrderConfirmOpen, setIsOrderConfirmOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // 로그인하지 않은 사용자가 /cart 에 진입 시 로그인 팝업 표시
  useEffect(() => {
    if (!authLoading && !user) {
      setIsLoginModalOpen(true);
    }
  }, [authLoading, user]);

  const handleConfirmDelete = async () => {
    if (deleteTarget === "all") {
      await clearCart();
    } else if (typeof deleteTarget === "number") {
      await removeFromCart(deleteTarget);
    }
    setDeleteTarget(null);
  };

  // 장바구니에 담긴 Course 객체 목록
  const coursesInCart = useMemo(() => {
    return cartItems
      .map((item) => item.course)
      .filter(Boolean) as any[];
  }, [cartItems]);

  // 수강 규칙 위반 검사: 시간표 충돌, 동일 교과목명 중복, 최대 신청 학점 초과
  const ruleViolationReason = useMemo(() => {
    if (totalCredits > MAX_CREDITS) {
      return `최대 신청 가능 학점(${MAX_CREDITS}학점)을 초과하여 신청할 수 없습니다. (현재: ${totalCredits}학점)`;
    }

    for (const item of cartItems) {
      if (!item.course) continue;
      const warnings = getCourseWarningReasons(item.course);
      if (warnings.length > 0) {
        return `'${item.course.교과목명}'에 ${warnings.join(", ")} 문제가 있어 신청할 수 없습니다.`;
      }
    }

    return null;
  }, [cartItems, totalCredits, getCourseWarningReasons]);

  // 토스페이먼츠 결제 진행 상태
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // 결제자 정보 입력 완료 시 토스페이먼츠 결제창 호출 핸들러
  const handlePayerSubmit = async (payerData: { name: string; email: string }) => {
    if (!user) {
      showToast("로그인이 필요합니다.", "error");
      return;
    }

    try {
      setIsProcessingPayment(true);

      const clientKey =
        process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ||
        "test_ck_c19AUci0OaIUxFe4t7LISZhXS3UITOZlEF";

      // 토스페이먼츠 SDK 로드
      const tossPayments = await loadTossPayments(clientKey);

      // customerKey는 영문, 숫자, 특수문자(-, _, =) 포함 22자~50자 UUID 형식 보장
      const formattedCustomerKey = user.id.replace(/[^a-zA-Z0-9_-]/g, "-");

      // 결제창 인스턴스 생성
      const payment = tossPayments.payment({
        customerKey: formattedCustomerKey,
      });

      // 주문 파라미터 생성
      const orderId = `INU-${Date.now()}`;
      const orderName = "인천대학교 기초교육원 교양 교과목 결제";
      const successUrl = `${window.location.origin}/payment/success`;
      const failUrl = `${window.location.origin}/payment/fail`;

      // 결제창 실행 (페이지 이동 / redirect 방식)
      await payment.requestPayment({
        method: "CARD",
        amount: {
          currency: "KRW",
          value: totalPrice,
        },
        orderId,
        orderName,
        customerName: payerData.name,
        customerEmail: payerData.email,
        successUrl,
        failUrl,
      });
    } catch (err: any) {
      console.error("토스페이먼츠 결제 오류:", err);
      showToast(err.message || "결제창을 실행하지 못했습니다.", "error");
    } finally {
      setIsProcessingPayment(false);
      setIsPayerModalOpen(false);
    }
  };

  // 실제 create_order() RPC 호출 핸들러
  const handleExecuteOrder = async () => {
    if (!user || isSubmittingOrder) return;

    try {
      setIsSubmittingOrder(true);
      const { data, error } = await supabase.rpc("create_order");

      if (error) {
        console.error("create_order error:", error);
        showToast(error.message || "수강신청 처리 중 오류가 발생했습니다.", "error");
        setIsSubmittingOrder(false);
        setIsOrderConfirmOpen(false);
        return;
      }

      // 장바구니 상태 다시 불러오기 (비워짐 반영)
      await refreshCart();
      showToast("수강신청이 성공적으로 완료되었습니다!", "success");
      setIsOrderConfirmOpen(false);

      // 주문 상세 페이지로 이동
      if (data && data.order_id) {
        router.push(`/orders/${data.order_id}`);
      } else {
        router.push("/cart");
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "수강신청 처리에 실패했습니다.", "error");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-[#070b14] text-slate-100 overflow-hidden font-sans">
      {/* 1. 왼쪽 사이드 메뉴 */}
      <SidebarMenu
        onSelectCategory={() => {
          router.push("/");
        }}
      />

      {/* 2. 오른쪽 메인 컨텐츠 영역 */}
      <main className="flex-1 my-4 mr-4 p-6 bg-[#0c1424] rounded-2xl border border-[#1e293b] shadow-2xl overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 flex flex-col">
        <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
          {/* 상단 헤더 */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1e293b]/80 min-h-[48px]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">
                인천대학교 수강신청 교과목 안내
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#131d31] text-cyan-400 border border-cyan-800/40">
                2026-1 학기
              </span>
            </div>

            {/* 오른쪽 상단: 관리자, 주문내역, 장바구니 & 로그인/프로필 영역 */}
            <div className="flex items-center gap-2.5">
              {/* 관리자 허용 계정일 때만 노출되는 '관리자' 버튼 */}
              {user && isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 hover:text-amber-200 text-xs font-semibold border border-amber-500/30 hover:border-amber-400/50 transition-all shadow-sm active:scale-95"
                  title="관리자 모드"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span>관리자</span>
                </button>
              )}

              {user ? (
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                  title="수강신청 주문내역"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>주문내역</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setLoginModalMessage("로그인 후 이용 가능합니다");
                    setIsLoginModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                  title="수강신청 주문내역"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>주문내역</span>
                </button>
              )}

              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/40 transition-all shadow-sm group"
                title="수강신청 장바구니"
              >
                <div className="relative">
                  <ShoppingCart className="w-3.5 h-3.5 text-cyan-400" />
                  {totalCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0c1424]">
                      {totalCount}
                    </span>
                  )}
                </div>
                <span>장바구니</span>
                {totalCount > 0 && (
                  <span className="text-[11px] font-bold text-cyan-400 ml-0.5">
                    ({totalCount})
                  </span>
                )}
              </Link>

              <div>
                {authLoading ? (
                  <div className="w-20 h-7 rounded-full bg-slate-800/60 animate-pulse" />
                ) : user ? (
                  <UserProfilePopover />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-cyan-500 text-slate-200 hover:text-slate-950 text-xs font-semibold border border-slate-700/80 hover:border-cyan-400 transition-all shadow-sm active:scale-95"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>로그인</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 비로그인 상태일 때: 장바구니 내용을 보여주지 않고 안내 카드 노출 */}
          {!user ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#131d31] border border-cyan-500/30 flex items-center justify-center mb-4 text-cyan-400 shadow-xl">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">로그인이 필요합니다</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-6">
                수강신청 장바구니 기능을 이용하시려면 인천대학교 구글 계정으로 먼저 로그인해 주세요.
              </p>
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>로그인하기</span>
              </button>
            </div>
          ) : cartItems.length === 0 ? (
            /* 장바구니가 비어 있을 때 */
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#131d31] border border-slate-700 flex items-center justify-center mb-4 text-slate-400 shadow-xl">
                <ShoppingCart className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">장바구니가 비어 있습니다</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-6">
                관심 있는 교과목을 찾아 장바구니에 담아보세요. (최대 {MAX_CREDITS}학점)
              </p>
              <Link
                href="/"
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
              >
                <span>교과목 보러가기</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            /* 장바구니 리스트 & 결제 요약 2단 그리드 */
            <div className="space-y-8 pb-10">
              <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* 왼쪽(넓은 영역): 담은 교과목 목록 */}
                <div className="flex-1 w-full space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>담은 교과목 목록</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800">
                        {totalCount}과목
                      </span>
                    </h2>
                    <span className="text-xs text-slate-400">
                      최대 신청 가능 학점: <span className="text-cyan-400 font-bold">{MAX_CREDITS}학점</span>
                    </span>
                  </div>

                  {/* 교과목 행 카드 리스트 */}
                  <div className="space-y-3">
                    {cartItems.map((item) => {
                      const c = item.course;
                      if (!c) return null;

                      // 시간표 충돌 및 규칙 위반 경고 검사
                      const warningReasons = getCourseWarningReasons(c);
                      const hasWarning = warningReasons.length > 0;

                      const schedule =
                        c["시간표(시간)"] || c["시간표(교시)"] || "시간표 미지정";
                      const priceText =
                        c.수강가격 !== undefined && c.수강가격 !== null
                          ? `${c.수강가격.toLocaleString()}원`
                          : "무료 / 포함";

                      return (
                        <div
                          key={item.id}
                          className={`bg-white text-zinc-900 rounded-xl p-5 border shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            hasWarning
                              ? "border-amber-300 bg-amber-50/20 ring-1 ring-amber-300"
                              : "border-slate-200"
                          }`}
                        >
                          {/* 과목 메인 정보 */}
                          <div className="flex-1 min-w-0">
                            {/* 배지 및 담당교수 + 규칙 경고 배지 */}
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200">
                                {c.이수구분 || "교양"}
                              </span>
                              {c.이수영역 && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {c.이수영역}
                                </span>
                              )}

                              {/* 규칙 위반 경고 배지 */}
                              {hasWarning && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
                                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                                  <span>{warningReasons.join(", ")}</span>
                                </span>
                              )}

                              <span className="text-xs text-slate-500 font-medium ml-1">
                                {c.담당교수 || "담당교수 미정"}
                              </span>
                            </div>

                            {/* 교과목명 */}
                            <h4 className="text-lg font-bold text-slate-900 truncate tracking-tight mb-2">
                              {c.교과목명}
                            </h4>

                            {/* 시간표, 학점, 수강가격 인라인 요약 */}
                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {schedule}
                              </span>
                              <span className="flex items-center gap-1 font-semibold text-slate-900">
                                <Award className="w-3.5 h-3.5 text-slate-400" />
                                {c.학점 !== undefined ? `${c.학점}학점` : "-"}
                              </span>
                              <span className="flex items-center gap-1 font-bold text-emerald-700">
                                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                                {priceText}
                              </span>
                            </div>
                          </div>

                          {/* 오른쪽: 검정 삭제 버튼 */}
                          <div className="shrink-0 flex items-center justify-end sm:justify-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c.순번)}
                              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-black active:scale-95 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-all"
                              title="장바구니에서 삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                              <span>삭제</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 오른쪽(좁은 영역, 스크롤해도 고정): 결제/수강신청 요약 카드 */}
                <div className="w-full lg:w-80 shrink-0 lg:sticky lg:top-4">
                  <div className="bg-white text-zinc-900 rounded-2xl p-6 border border-slate-200 shadow-xl space-y-5">
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                        <span>수강신청 요약</span>
                      </h3>
                    </div>

                    {/* 세부 항목 (담은 과목 수, 총 학점, 총 수강가격) */}
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>담은 과목 수</span>
                        <span className="font-bold text-slate-950 text-sm">
                          {totalCount}개
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-slate-600">
                        <span>총 신청 학점</span>
                        <div className="flex items-center gap-1">
                          <span
                            className={`font-bold text-sm ${
                              totalCredits > MAX_CREDITS
                                ? "text-rose-600 font-extrabold"
                                : "text-blue-700"
                            }`}
                          >
                            {totalCredits}학점
                          </span>
                          <span className="text-slate-400 text-[11px]">
                            / {MAX_CREDITS}학점
                          </span>
                        </div>
                      </div>

                      {/* 수강 규칙 위반 시 경고 안내 배너 */}
                      {ruleViolationReason && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-medium space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-rose-900">
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            <span>수강신청 불가 사유</span>
                          </div>
                          <p className="leading-tight">{ruleViolationReason}</p>
                        </div>
                      )}

                      <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                        <span className="font-semibold text-slate-700">총 수강가격</span>
                        <div className="text-right">
                          <span className="text-xl font-extrabold text-emerald-700">
                            {totalPrice.toLocaleString()}
                          </span>
                          <span className="text-xs font-bold text-emerald-800 ml-1">
                            원
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 액션 버튼들 */}
                    <div className="pt-2 space-y-2.5">
                      {/* 수강신청하기 버튼 */}
                      <button
                        type="button"
                        disabled={Boolean(ruleViolationReason) || totalCount === 0 || isSubmittingOrder}
                        onClick={() => setIsPayerModalOpen(true)}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all ${
                          ruleViolationReason || totalCount === 0
                            ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300"
                            : "bg-slate-900 hover:bg-black active:scale-[0.98] text-white cursor-pointer"
                        }`}
                        title={ruleViolationReason || "수강신청 진행"}
                      >
                        <CheckCircle2 className={`w-4 h-4 ${ruleViolationReason ? "text-slate-400" : "text-emerald-400"}`} />
                        <span>수강신청하기</span>
                      </button>

                      {/* 전체 비우기 버튼 */}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget("all")}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98] text-slate-600 text-xs font-semibold border border-slate-200 transition-all flex items-center justify-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>전체 비우기</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-400 text-center pt-1">
                      신청 전 아래 주간 시간표에서 중복을 확인하세요.
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. 하단 주간 시간표 그리드 */}
              <WeeklyTimetable courses={coursesInCart} />
            </div>
          )}
        </div>
      </main>

      {/* 로그인 팝업 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          setLoginModalMessage(undefined);
        }}
        message={loginModalMessage}
      />

      {/* 관리자 비밀번호 확인 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />

      {/* 결제자 정보 입력 모달 */}
      <PayerInfoModal
        isOpen={isPayerModalOpen}
        onClose={() => setIsPayerModalOpen(false)}
        defaultName={profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || ""}
        defaultEmail={profile?.email || user?.email || ""}
        totalCourses={totalCount}
        totalCredits={totalCredits}
        totalPrice={totalPrice}
        onSubmit={handlePayerSubmit}
      />

      {/* 수강신청 확인 모달 */}
      {isOrderConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => !isSubmittingOrder && setIsOrderConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl p-6 text-center text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto mb-4 text-cyan-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-white mb-2">수강신청 확인</h4>
            <p className="text-xs text-slate-400 mb-5">
              선택하신 과목으로 수강신청을 완료하시겠습니까?
            </p>

            {/* 신청 요약 내역 */}
            <div className="bg-[#131d31] p-3.5 rounded-xl border border-slate-800 text-xs space-y-2 mb-6 text-left">
              <div className="flex justify-between">
                <span className="text-slate-400">신청 과목 수</span>
                <span className="font-bold text-white">{totalCount}과목</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">총 신청 학점</span>
                <span className="font-bold text-blue-400">{totalCredits}학점</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-800 font-semibold">
                <span className="text-slate-300">총 수강가격</span>
                <span className="font-bold text-emerald-400">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSubmittingOrder}
                onClick={() => setIsOrderConfirmOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isSubmittingOrder}
                onClick={handleExecuteOrder}
                className="flex-1 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-95 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-75"
              >
                {isSubmittingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                    <span>신청 처리 중...</span>
                  </>
                ) : (
                  <span>확인 (신청)</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제/전체비우기 확인 팝업 모달 */}
      {deleteTarget !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl p-6 text-center text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto mb-4 text-rose-400">
              <Trash2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white mb-1.5">
              {deleteTarget === "all" ? "장바구니 전체 비우기" : "교과목 삭제"}
            </h4>
            <p className="text-xs text-slate-400 mb-6">
              {deleteTarget === "all"
                ? "장바구니에 담긴 모든 교과목을 비우시겠습니까?"
                : "선택하신 교과목을 장바구니에서 삭제하시겠습니까?"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-xs font-bold shadow-md transition-all"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
