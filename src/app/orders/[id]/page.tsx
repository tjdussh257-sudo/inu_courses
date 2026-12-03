"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SidebarMenu from "@/components/SidebarMenu";
import LoginModal from "@/components/LoginModal";
import UserProfilePopover from "@/components/UserProfilePopover";
import WeeklyTimetable from "@/components/WeeklyTimetable";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { createClient } from "@/lib/supabase/client";
import { Course } from "@/types/course";
import {
  ClipboardList,
  ShoppingCart,
  LogIn,
  ArrowLeft,
  Calendar,
  Clock,
  Award,
  DollarSign,
  AlertCircle,
  CreditCard,
  CheckCircle2,
  XCircle,
  XSquare,
  Loader2,
} from "lucide-react";

interface OrderDetailData {
  id: string;
  order_no: string;
  user_id: string;
  total_courses: number;
  total_credits: number;
  total_price: number;
  status: "completed" | "cancelled";
  created_at: string;
  cancelled_at?: string | null;
}

interface OrderItemData {
  id: string;
  order_id: string;
  course_id?: number | null;
  이수구분?: string;
  이수영역?: string;
  교과목명: string;
  담당교수?: string;
  시간표?: string;
  학점?: number;
  수강가격?: number;
}

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { totalCount: cartTotalCount, showToast } = useCart();
  const supabase = createClient();

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [items, setItems] = useState<OrderItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorNotFound, setErrorNotFound] = useState(false);

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // 날짜 포맷팅: YYYY.MM.DD HH:mm
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
  };

  // 비로그인 검사
  useEffect(() => {
    if (!authLoading && !user) {
      setIsLoginModalOpen(true);
      setLoading(false);
    }
  }, [authLoading, user]);

  // 주문 상세 및 항목 데이터 조회
  const fetchOrderDetail = async () => {
    if (!user || !id) return;

    try {
      setLoading(true);
      setErrorNotFound(false);

      // 본인 주문만 조회 (RLS 및 user_id 조건)
      const { data: orderData, error: orderErr } = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

      if (orderErr || !orderData) {
        setErrorNotFound(true);
        setLoading(false);
        return;
      }

      // order_items 스냅샷 조회
      const { data: itemsData, error: itemsErr } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", id)
        .order("created_at", { ascending: true });

      if (itemsErr) {
        console.error("Error fetching order_items:", itemsErr);
      }

      setOrder(orderData as OrderDetailData);
      setItems((itemsData as OrderItemData[]) || []);
    } catch (err) {
      console.error("fetchOrderDetail error:", err);
      setErrorNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && id) {
      fetchOrderDetail();
    }
  }, [user, id]);

  // '신청 취소' 실행 핸들러
  const handleCancelOrder = async () => {
    if (!order || order.status !== "completed" || isCancelling) return;

    try {
      setIsCancelling(true);
      const now = new Date().toISOString();

      const { error } = await supabase
        .from("orders")
        .update({
          status: "cancelled",
          cancelled_at: now,
        })
        .eq("id", order.id)
        .eq("user_id", user?.id);

      if (error) {
        console.error("Cancel order error:", error);
        showToast(error.message || "수강신청 취소에 실패했습니다.", "error");
        return;
      }

      // 상태 즉시 갱신
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: "cancelled",
              cancelled_at: now,
            }
          : null
      );

      setIsCancelConfirmOpen(false);
      showToast("수강신청이 성공적으로 취소되었습니다.", "success");
    } catch (err: any) {
      console.error(err);
      showToast("수강신청 취소 중 오류가 발생했습니다.", "error");
    } finally {
      setIsCancelling(false);
    }
  };

  // WeeklyTimetable 에 넘길 가상 Course 객체 매핑 (스냅샷 기반)
  const coursesForTimetable: Course[] = useMemo(() => {
    return items.map((item, idx) => ({
      순번: item.course_id || idx + 1,
      교과목명: item.교과목명,
      담당교수: item.담당교수,
      "시간표(시간)": item.시간표,
      "시간표(교시)": item.시간표,
      학점: item.학점,
      수강가격: item.수강가격,
      이수구분: item.이수구분,
      이수영역: item.이수영역,
    }));
  }, [items]);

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
          {/* 상단 헤더: 메인/주문내역과 일치 */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#1e293b]/80 min-h-[48px]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">
                인천대학교 수강신청 교과목 안내
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#131d31] text-cyan-400 border border-cyan-800/40">
                2026-1 학기
              </span>
            </div>

            {/* 오른쪽 상단: 주문내역, 장바구니 & 로그인/프로필 영역 */}
            <div className="flex items-center gap-2.5">
              <Link
                href="/orders"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/40 transition-all shadow-sm group"
                title="수강신청 주문내역"
              >
                <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
                <span>주문내역</span>
              </Link>

              <Link
                href="/cart"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131d31] hover:bg-[#1e293b] text-slate-200 hover:text-white text-xs font-semibold border border-slate-700/80 hover:border-cyan-500/50 transition-all shadow-sm active:scale-95 group"
                title="수강신청 장바구니"
              >
                <div className="relative">
                  <ShoppingCart className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                  {cartTotalCount > 0 && (
                    <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold flex items-center justify-center ring-2 ring-[#0c1424]">
                      {cartTotalCount}
                    </span>
                  )}
                </div>
                <span>장바구니</span>
                {cartTotalCount > 0 && (
                  <span className="text-[11px] font-bold text-cyan-400 ml-0.5">
                    ({cartTotalCount})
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

          {/* 비로그인 상태일 때: 안내 카드 노출 */}
          {!user ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#131d31] border border-cyan-500/30 flex items-center justify-center mb-4 text-cyan-400 shadow-xl">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">로그인이 필요합니다</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-6">
                주문 상세 내역을 확인하시려면 인천대학교 구글 계정으로 먼저 로그인해 주세요.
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
          ) : loading ? (
            /* 로딩 중 스켈레톤 */
            <div className="space-y-6 animate-pulse">
              <div className="h-20 bg-slate-800/60 rounded-2xl" />
              <div className="flex gap-6">
                <div className="flex-1 space-y-3">
                  <div className="h-24 bg-slate-800/60 rounded-xl" />
                  <div className="h-24 bg-slate-800/60 rounded-xl" />
                </div>
                <div className="w-80 h-64 bg-slate-800/60 rounded-2xl" />
              </div>
            </div>
          ) : errorNotFound || !order ? (
            /* 주문을 찾을 수 없음 안내 */
            <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#131d31] border border-rose-500/30 flex items-center justify-center mb-4 text-rose-400 shadow-xl">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">주문을 찾을 수 없습니다</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-6">
                요청하신 주문이 존재하지 않거나 접근 권한이 없습니다.
              </p>
              <Link
                href="/orders"
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shadow-lg transition-all active:scale-95 flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>목록으로 돌아가기</span>
              </Link>
            </div>
          ) : (
            /* 주문 상세 본문 영역 */
            <div className="space-y-8 pb-10">
              {/* 상단 네비게이션 & 주문 상태 배너 */}
              <div>
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-3"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>주문 목록으로</span>
                </Link>

                <div className="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 mb-2">
                      <span className="font-mono text-base font-bold text-white">
                        {order.order_no}
                      </span>

                      {/* 상태 배지: 신청완료 = 검정, 신청취소 = 회색 */}
                      {order.status === "completed" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-slate-900 text-white border border-slate-700 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>신청완료</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-slate-200 text-slate-700">
                          <XCircle className="w-3.5 h-3.5 text-slate-500" />
                          <span>신청취소</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>신청일시: {formatDateTime(order.created_at)}</span>
                      </span>

                      {/* 취소된 주문이면 취소일시 표시 */}
                      {order.status === "cancelled" && order.cancelled_at && (
                        <span className="flex items-center gap-1 text-rose-400 font-medium">
                          <XSquare className="w-3.5 h-3.5" />
                          <span>취소일시: {formatDateTime(order.cancelled_at)}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href="/orders"
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors self-start sm:self-auto"
                  >
                    목록으로
                  </Link>
                </div>
              </div>

              {/* 본문 2단 그리드: 왼쪽(order_items 목록) + 오른쪽(요약 카드) */}
              <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* 왼쪽(넓은 영역): order_items 목록 (스냅샷 표시) */}
                <div className="flex-1 w-full space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#1e293b]">
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>신청 교과목 상세 목록</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800">
                        {items.length}과목
                      </span>
                    </h2>
                    <span className="text-xs text-slate-400">
                      신청 당시 스냅샷 정보로 유지됩니다.
                    </span>
                  </div>

                  {/* 교과목 행 카드 리스트 (흰색 카드, 검정 버튼 컨셉) */}
                  <div className="space-y-3">
                    {items.map((item, idx) => {
                      const priceText =
                        item.수강가격 !== undefined && item.수강가격 !== null
                          ? `${item.수강가격.toLocaleString()}원`
                          : "무료 / 포함";

                      return (
                        <div
                          key={item.id}
                          className="bg-white text-zinc-900 rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex-1 min-w-0">
                            {/* 배지 및 담당교수 */}
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200">
                                {item.이수구분 || "교양"}
                              </span>
                              {item.이수영역 && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {item.이수영역}
                                </span>
                              )}
                              <span className="text-xs text-slate-500 font-medium ml-1">
                                {item.담당교수 || "담당교수 미정"}
                              </span>
                            </div>

                            {/* 교과목명 */}
                            <h4 className="text-lg font-bold text-slate-900 truncate tracking-tight mb-2">
                              {idx + 1}. {item.교과목명}
                            </h4>

                            {/* 시간표, 학점, 수강가격 인라인 요약 */}
                            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {item.시간표 || "시간표 미지정"}
                              </span>
                              <span className="flex items-center gap-1 font-semibold text-slate-900">
                                <Award className="w-3.5 h-3.5 text-slate-400" />
                                {item.학점 !== undefined ? `${item.학점}학점` : "-"}
                              </span>
                              <span className="flex items-center gap-1 font-bold text-emerald-700">
                                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                                {priceText}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 오른쪽(좁은 영역, 스크롤해도 고정): 요약 카드 */}
                <div className="w-full lg:w-80 shrink-0 lg:sticky lg:top-4">
                  <div className="bg-white text-zinc-900 rounded-2xl p-6 border border-slate-200 shadow-xl space-y-5">
                    <div className="border-b border-slate-200 pb-3">
                      <h3 className="text-base font-bold text-slate-950 flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-blue-600" />
                        <span>수강신청 요약</span>
                      </h3>
                    </div>

                    {/* 세부 항목 (신청 과목 수, 총 학점, 총 수강가격) */}
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between text-slate-600">
                        <span>신청 과목 수</span>
                        <span className="font-bold text-slate-950 text-sm">
                          {order.total_courses}개
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-slate-600">
                        <span>총 신청 학점</span>
                        <span className="font-bold text-blue-700 text-sm">
                          {order.total_credits}학점
                        </span>
                      </div>

                      <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                        <span className="font-semibold text-slate-700">총 수강가격</span>
                        <div className="text-right">
                          <span className="text-xl font-extrabold text-emerald-700">
                            {order.total_price.toLocaleString()}
                          </span>
                          <span className="text-xs font-bold text-emerald-800 ml-1">
                            원
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 액션 버튼들 */}
                    <div className="pt-2 space-y-2.5">
                      {/* 신청 취소 버튼: status === 'completed' 인 경우에만 활성화 */}
                      <button
                        type="button"
                        disabled={order.status !== "completed" || isCancelling}
                        onClick={() => setIsCancelConfirmOpen(true)}
                        className={`w-full py-3 px-4 rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all ${
                          order.status === "completed"
                            ? "bg-rose-600 hover:bg-rose-700 text-white cursor-pointer active:scale-[0.98]"
                            : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                        }`}
                      >
                        <XCircle className="w-4 h-4" />
                        <span>
                          {order.status === "completed" ? "신청 취소" : "취소 완료된 주문"}
                        </span>
                      </button>

                      {/* 목록으로 버튼 (검정 버튼) */}
                      <Link
                        href="/orders"
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-black active:scale-[0.98] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all text-center"
                      >
                        <span>목록으로 돌아가기</span>
                      </Link>
                    </div>

                    {order.status === "cancelled" && (
                      <p className="text-[11px] text-rose-600 text-center font-medium pt-1">
                        이 수강신청은 이미 취소되었습니다.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. 하단 주간 시간표 그리드 (신청한 과목의 주간 시간표 재사용) */}
              <WeeklyTimetable courses={coursesForTimetable} />
            </div>
          )}
        </div>
      </main>

      {/* 로그인 팝업 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 신청 취소 확인 팝업 모달 */}
      {isCancelConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => !isCancelling && setIsCancelConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#0c1424] border border-[#1e293b] rounded-2xl shadow-2xl p-6 text-center text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto mb-4 text-rose-400">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-white mb-2">수강신청 취소 확인</h4>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              수강신청({order?.order_no})을 취소하시겠습니까?<br />
              취소 후에는 복구할 수 없습니다.
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setIsCancelConfirmOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                닫기
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleCancelOrder}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 disabled:opacity-75"
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>취소 처리 중...</span>
                  </>
                ) : (
                  <span>취소 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
