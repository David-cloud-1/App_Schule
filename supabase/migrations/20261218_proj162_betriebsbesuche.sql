-- PROJ-162: Betriebe besuchen & reagieren.
-- Rein ergänzend: eine neue Tabelle, zwei Spalten an profiles, eine Zähl-Funktion.
-- Der bisherige Code läuft mit dieser Migration unverändert weiter.
-- Rückweg: 20261218_proj162_betriebsbesuche_down.sql

-- ─── 1. Besuche (ein Eintrag je Besucher, Betrieb und Berliner Tag) ─────────
-- Die Reaktion steht im selben Eintrag: So gibt es nie zwei Reaktionen am Tag,
-- und ein Besuch ohne Reaktion zählt trotzdem. Kein Freitext-Feld.
-- Beide Personen hängen an auth.users: Kontolöschung (PROJ-60) entfernt die
-- Einträge in beide Richtungen von selbst.
CREATE TABLE IF NOT EXISTS public.betrieb_besuche (
  besucher_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  besitzer_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tag              date        NOT NULL,
  reaktion         text,
  erster_besuch_at timestamptz NOT NULL DEFAULT now(),
  letzter_besuch_at timestamptz NOT NULL DEFAULT now(),
  reaktion_at      timestamptz,
  PRIMARY KEY (besucher_id, besitzer_id, tag),
  CONSTRAINT betrieb_besuche_reaktion_check CHECK (reaktion IS NULL OR reaktion IN ('daumen', 'feuer', 'wow', 'lkw')),
  CONSTRAINT betrieb_besuche_nicht_selbst CHECK (besucher_id <> besitzer_id)
);

COMMENT ON TABLE public.betrieb_besuche IS
  'PROJ-162: Besuche fremder Betriebe/Resorts mit fester Reaktion. Nur über den Server (Service-Schlüssel); nach 30 Tagen gelöscht.';

-- Besitzer-Karte und -Liste: Besuche der letzten 7 Tage, neueste zuerst
CREATE INDEX IF NOT EXISTS idx_betrieb_besuche_besitzer
  ON public.betrieb_besuche (besitzer_id, tag DESC, letzter_besuch_at DESC);

-- Aufräumen nach 30 Tagen
CREATE INDEX IF NOT EXISTS idx_betrieb_besuche_tag
  ON public.betrieb_besuche (tag);

-- Der Browser darf die Tabelle weder lesen noch schreiben (wie bei Duellen).
-- RLS an und keine Policy = für anon/authenticated ist alles gesperrt.
ALTER TABLE public.betrieb_besuche ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.betrieb_besuche FROM anon, authenticated;

-- ─── 2. Profil: Schalter und „Besucherliste zuletzt geöffnet“ ──────────────
-- Geschrieben nur über den Server; kein Spaltenrecht für angemeldete Nutzer.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS betrieb_besuche_erlaubt boolean NOT NULL DEFAULT true;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS betrieb_besucher_gesehen_at timestamptz;

COMMENT ON COLUMN public.profiles.betrieb_besuche_erlaubt IS
  'PROJ-162: Andere dürfen meinen Betrieb ansehen. Nur über /api/profile/betrieb-besuche (Service-Schlüssel).';
COMMENT ON COLUMN public.profiles.betrieb_besucher_gesehen_at IS
  'PROJ-162: Zeitpunkt, an dem die Besucherliste zuletzt geöffnet wurde (Marke „Neu“).';

-- ─── 3. Platzierte Gegenstände je Person zählen ────────────────────────────
-- Für „besuchbar ab 5 Gegenständen“ in der Rangliste, ohne alle Platzierungen
-- in den Server zu laden.
CREATE OR REPLACE FUNCTION public.betrieb_platziert_anzahl(p_ids uuid[])
RETURNS TABLE (user_id uuid, anzahl integer)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT bp.user_id, count(*)::integer
    FROM public.betrieb_platzierungen bp
   WHERE bp.user_id = ANY (p_ids)
   GROUP BY bp.user_id;
$$;

REVOKE ALL ON FUNCTION public.betrieb_platziert_anzahl(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.betrieb_platziert_anzahl(uuid[]) TO service_role;
