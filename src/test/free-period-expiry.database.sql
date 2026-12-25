-- Exercises the same database function used by the public RLS visibility gate.
DO $test$
DECLARE all_passed boolean;
BEGIN
WITH cases(name,trial,paid,valid_until,at_time,expected) AS (VALUES
 ('grátis sem pagamento','2027-03-25T12:00:00Z'::timestamptz,false,NULL::timestamptz,'2026-12-25T12:00:00Z'::timestamptz,true),
 ('oculto no vencimento','2027-03-25T12:00:00Z',false,NULL,'2027-03-25T12:00:00Z',false),
 ('oculto após três meses','2027-03-25T12:00:00Z',false,NULL,'2027-03-26T12:00:00Z',false),
 ('pagamento confirmado após grátis','2027-03-25T12:00:00Z',true,'2027-04-25T12:00:00Z','2027-03-26T12:00:00Z',true),
 ('validade sem pagamento não basta','2027-03-25T12:00:00Z',false,'2027-04-25T12:00:00Z','2027-03-26T12:00:00Z',false),
 ('pagamento vencido não basta','2027-03-25T12:00:00Z',true,'2027-03-26T12:00:00Z','2027-03-26T12:00:00Z',false),
 ('sem prazo nem pagamento',NULL,false,NULL,'2027-03-26T12:00:00Z',false)
)
SELECT bool_and(achei_private.assinatura_vigente('ativo',trial,paid,valid_until,at_time)=expected) INTO all_passed FROM cases;
IF all_passed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Expiry or payment regression'; END IF;
IF NOT ('2026-12-25T12:00:00Z'::timestamptz+interval '3 months'='2027-03-25T12:00:00Z'::timestamptz
 AND '2026-01-31T12:00:00Z'::timestamptz+interval '3 months'='2026-04-30T12:00:00Z'::timestamptz) THEN RAISE EXCEPTION 'Calendar month regression'; END IF;
RAISE NOTICE 'PASS: trial before/at/after expiry, paid renewal, expired/unconfirmed payment, missing dates, calendar month boundaries';
END $test$;
