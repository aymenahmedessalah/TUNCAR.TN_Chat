-- Store a readable order reference on shipment records for labels and support.
alter table public.shipment_records add column if not exists order_number bigint;
