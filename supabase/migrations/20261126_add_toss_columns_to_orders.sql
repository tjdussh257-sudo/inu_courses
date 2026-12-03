-- orders 테이블에 토스페이먼츠 연동을 위한 컬럼 추가 및 status default 변경
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS toss_payment_key TEXT,
ADD COLUMN IF NOT EXISTS toss_order_id TEXT;

-- status 제약조건에 pending 추가
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_status_check 
CHECK (status IN ('pending', 'completed', 'cancelled'));

-- status 기본값을 'pending'으로 변경
ALTER TABLE orders ALTER COLUMN status SET DEFAULT 'pending';

-- AGENTS.md 권한 정책 유지
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE orders TO anon, authenticated;
