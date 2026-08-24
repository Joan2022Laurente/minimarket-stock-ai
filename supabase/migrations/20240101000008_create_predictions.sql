-- Migration: 20240101000008_create_predictions.sql
-- Description: Create prediction_alerts table for AI-generated stockout forecasts

CREATE TABLE IF NOT EXISTS public.prediction_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    alert_type alert_type NOT NULL DEFAULT 'stockout_risk',
    estimated_stockout_date DATE,
    days_until_stockout INT,
    confidence_score NUMERIC(3,2) NOT NULL DEFAULT 0.85 CHECK (confidence_score >= 0 AND confidence_score <= 1),
    ai_reasoning TEXT NOT NULL,
    recommended_action TEXT,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Performance indices
CREATE INDEX IF NOT EXISTS idx_alerts_store_resolved ON public.prediction_alerts(store_id, is_resolved, generated_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_product_id ON public.prediction_alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON public.prediction_alerts(alert_type);

COMMENT ON TABLE public.prediction_alerts IS 'Alertas predictivas generadas por OpenRouter sobre quiebres de stock y merma.';
