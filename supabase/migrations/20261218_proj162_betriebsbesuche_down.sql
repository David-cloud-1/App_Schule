-- Rückweg zu 20261218_proj162_betriebsbesuche.sql (löscht alle Besuche und Reaktionen).
DROP FUNCTION IF EXISTS public.betrieb_besuch_eintragen(uuid, uuid, date, timestamptz, integer, boolean, text);
DROP FUNCTION IF EXISTS public.betrieb_platziert_anzahl(uuid[]);
ALTER TABLE public.profiles DROP COLUMN IF EXISTS betrieb_besucher_gesehen_at;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS betrieb_besuche_erlaubt;
DROP TABLE IF EXISTS public.betrieb_besuche;
