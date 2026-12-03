-- create_order() RPC 함수: 하나의 트랜잭션 안에서 장바구니 데이터를 주문 및 주문 항목으로 변환하고 장바구니를 비움
CREATE OR REPLACE FUNCTION public.create_order()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_no TEXT;
  v_total_courses INT4 := 0;
  v_total_credits NUMERIC := 0;
  v_total_price INT8 := 0;
  v_today_str TEXT;
  v_seq INT4;
  v_item RECORD;
BEGIN
  -- 1) 현재 로그인된 사용자 확인 (SECURITY INVOKER 환경)
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2) 현재 사용자의 cart_items 개수 확인
  SELECT COUNT(*) INTO v_total_courses
  FROM public.cart_items
  WHERE user_id = v_user_id;

  IF v_total_courses = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3) 총 과목 수, 총 학점, 총 수강가격 계산
  SELECT
    COUNT(ci.id),
    COALESCE(SUM(c."학점"), 0),
    COALESCE(SUM(c."수강가격"), 0)
  INTO
    v_total_courses,
    v_total_credits,
    v_total_price
  FROM public.cart_items ci
  JOIN public.courses c ON c."순번" = ci.course_id
  WHERE ci.user_id = v_user_id;

  -- 4) order_no 생성 (형식: INU-YYYYMMDD-0001)
  v_today_str := TO_CHAR(NOW() AT TIME ZONE 'Asia/Seoul', 'YYYYMMDD');
  
  -- 오늘 날짜의 주문 개수를 기반으로 시퀀스 번호 부여
  SELECT COUNT(*) + 1 INTO v_seq
  FROM public.orders
  WHERE order_no LIKE 'INU-' || v_today_str || '-%';

  v_order_no := 'INU-' || v_today_str || '-' || LPAD(v_seq::TEXT, 4, '0');

  -- 만에 하나 중복 발생 시 루프로 중복 회피
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'INU-' || v_today_str || '-' || LPAD(v_seq::TEXT, 4, '0');
  END LOOP;

  -- 5) orders 테이블에 1건 삽입
  INSERT INTO public.orders (
    order_no,
    user_id,
    total_courses,
    total_credits,
    total_price,
    status,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    v_total_courses,
    v_total_credits,
    v_total_price,
    'completed',
    NOW()
  )
  RETURNING id INTO v_order_id;

  -- 6) order_items 에 각 과목의 스냅샷 저장
  INSERT INTO public.order_items (
    order_id,
    course_id,
    "이수구분",
    "이수영역",
    "교과목명",
    "담당교수",
    "시간표",
    "학점",
    "수강가격"
  )
  SELECT
    v_order_id,
    c."순번",
    c."이수구분",
    c."이수영역",
    c."교과목명",
    c."담당교수",
    COALESCE(c."시간표(시간)", c."시간표(교시)"),
    c."학점",
    c."수강가격"
  FROM public.cart_items ci
  JOIN public.courses c ON c."순번" = ci.course_id
  WHERE ci.user_id = v_user_id;

  -- 7) 해당 사용자의 cart_items 전체 삭제
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 8) 생성된 order id와 order_no 반환
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_courses', v_total_courses,
    'total_credits', v_total_credits,
    'total_price', v_total_price
  );
END;
$$;

-- authenticated 역할에 EXECUTE 권한 부여
GRANT EXECUTE ON FUNCTION public.create_order() TO authenticated;
