-- Additive migration. Existing orders retain an unspecified payment method.
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS metodo_pago varchar(20);
