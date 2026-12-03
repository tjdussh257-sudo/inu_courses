-- cart_items 테이블 생성: 장바구니 정보 저장
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses("순번") ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cart_items_user_course_unique UNIQUE (user_id, course_id)
);

-- 1. AGENTS.md 규칙: anon, authenticated 역할에 대한 명시적 GRANT 권한 부여
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated;

-- 2. AGENTS.md 규칙: RLS(Row Level Security) 활성화
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- 3. Policy: 인증된 사용자(authenticated)는 본인 데이터(auth.uid() = user_id)만 SELECT, INSERT, DELETE 가능
CREATE POLICY "Users can select own cart items"
ON public.cart_items
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cart items"
ON public.cart_items
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items"
ON public.cart_items
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
