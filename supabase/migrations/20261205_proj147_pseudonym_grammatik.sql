-- PROJ-147 (B100): Fantasienamen grammatisch richtig
--
-- 1. Jeder Bereich speichert zu seinen Nomen das Geschlecht
--    (departments.pseudonym_noun_genders: {"Lieferung": "f", ...}).
--    Ein Nomen ohne Geschlecht wird nicht vergeben.
-- 2. generate_unique_pseudonym() beugt das Adjektiv passend:
--    männlich „-er“, weiblich „-e“, sächlich „-es“.
-- 3. Protokoll-Tabelle pseudonym_corrections und Funktion
--    correct_pseudonym_grammar(p_apply) für die einmalige Korrektur.
--    Diese Datei ändert KEINEN vergebenen Namen; das macht erst
--    20261205b_proj147_pseudonym_korrektur.sql nach Freigabe.
--
-- Quelle der Geschlechter: supabase/data/pseudonym-genders.json
-- Rückweg: 20261205_proj147_pseudonym_grammatik_down.sql

BEGIN;

-- ── 1. Geschlecht je Nomen ──────────────────────────────────────────────────
ALTER TABLE departments
  ADD COLUMN pseudonym_noun_genders jsonb NOT NULL DEFAULT '{}'::jsonb
  CONSTRAINT departments_pseudonym_noun_genders_object CHECK (jsonb_typeof(pseudonym_noun_genders) = 'object');

COMMENT ON COLUMN departments.pseudonym_noun_genders IS
  'PROJ-147: Geschlecht je Nomen aus pseudonym_nouns (m, f, n). Nomen ohne Eintrag werden nicht vergeben.';

UPDATE departments SET pseudonym_noun_genders = '{"Abfertigung": "f", "Abfertigungshalle": "f", "Akkreditiv": "n", "Anker": "m", "Anleger": "m", "Autofrachter": "m", "Autotransporter": "m", "Außenlager": "n", "Bahnhof": "m", "Bake": "f", "Barge": "f", "Binnenhafen": "m", "Blocklager": "n", "Bootsmann": "m", "Brückenkran": "m", "Bulkcarrier": "m", "Cargo": "n", "Charter": "f", "Charterer": "m", "Chartermaschine": "f", "Container": "m", "Containerschiff": "n", "Containerterminal": "n", "Depot": "n", "Direktdienst": "m", "Disponent": "m", "Disposition": "f", "Dock": "n", "Drohne": "f", "Eilgut": "n", "Eisbrecher": "m", "Entladung": "f", "Express": "m", "Expressversand": "m", "Feederschiff": "n", "Flughafen": "m", "Fracht": "f", "Frachtbrief": "m", "Frachter": "m", "Frachtflieger": "m", "Frachtflugzeug": "n", "Frachtführer": "m", "Frachtmakler": "m", "Frachtrate": "f", "Freihafen": "m", "Freizone": "f", "Funker": "m", "Fähre": "f", "Förderband": "n", "Gabelstapler": "m", "Gastanker": "m", "Gefahrgut": "n", "Gliederzug": "m", "Güterbahnhof": "m", "Güterhalle": "f", "Güterwaggon": "m", "Güterzug": "m", "Hafen": "m", "Hafenmeister": "m", "Hangar": "m", "Hochregallager": "n", "Hochseeschlepper": "m", "Hub": "m", "Hubgerüst": "n", "Hubschrauber": "m", "Hubstapler": "m", "Hubwagen": "m", "Hängerzug": "m", "Kai": "m", "Kanal": "m", "Kapitän": "m", "Katamaran": "m", "Kettenzug": "m", "Klampe": "f", "Kommissionierlager": "n", "Kompass": "m", "Konossement": "n", "Konsolidierung": "f", "Korridor": "m", "Kran": "m", "Kranwagen": "m", "Kurier": "m", "Kurierdienst": "m", "Kutter": "m", "Kühlfahrzeug": "n", "Kühlgut": "n", "Kühlhaus": "n", "Kühlschiff": "n", "Küstenfahrer": "m", "Küstenmotorschiff": "n", "Ladebordwand": "f", "Ladebrücke": "f", "Ladehof": "m", "Ladung": "f", "Lager": "n", "Lagerist": "m", "Langgut": "n", "Leine": "f", "Leuchtturm": "m", "Lieferung": "f", "Liniendienst": "m", "Linienfracht": "f", "Logistikzentrum": "n", "Lokomotive": "f", "Lotse": "m", "Lotsenboot": "n", "Luftfrachter": "m", "Makler": "m", "Manifest": "n", "Massengut": "n", "Massengutfrachter": "m", "Mast": "m", "Matrose": "m", "Mehrzweckfrachter": "m", "Mole": "f", "Motorschiff": "n", "Muldenkipper": "m", "Nachtsprung": "m", "Navigator": "m", "Palette": "f", "Patrouillenboot": "n", "Pier": "m", "Portalkran": "m", "Prüfer": "m", "Pufferlager": "n", "Radar": "n", "Radlader": "m", "Rampe": "f", "Rangierbahnhof": "m", "Rangierlokomotive": "f", "Rangiermotor": "m", "Reachstacker": "m", "Reeder": "m", "Rollfeld": "n", "Rolltor": "n", "Rollwagen": "m", "Route": "f", "Routing": "n", "Sammeldienst": "m", "Sammelgut": "n", "Sattelzug": "m", "Scanner": "m", "Schienenfahrzeug": "n", "Schienenweiche": "f", "Schiffsmakler": "m", "Schlepper": "m", "Schleppkahn": "m", "Schleuse": "f", "Schnellboot": "n", "Schnelldienst": "m", "Schubboot": "n", "Schubleichter": "m", "Schwenkkran": "m", "Schwergut": "n", "Schwergutschiff": "n", "Schwimmkran": "m", "Schüttgut": "n", "Seehafen": "m", "Seilzug": "m", "Sendung": "f", "Shuttle": "m", "Signalhorn": "n", "Silowagen": "m", "Spediteur": "m", "Sperrgut": "n", "Spreader": "m", "Stafette": "f", "Stapler": "m", "Stauer": "m", "Steuermann": "m", "Stückgut": "n", "Stückgutfrachter": "m", "Tanker": "m", "Tankschiff": "n", "Tankwagen": "m", "Tankzug": "m", "Terminal": "n", "Tieflader": "m", "Tour": "f", "Trailer": "m", "Transit": "m", "Transponder": "m", "Transporter": "m", "Transportflugzeug": "n", "Trosse": "f", "Umlauf": "m", "Umschlag": "m", "Umschlagbahnhof": "m", "Umschlaghalle": "f", "Umschlagzentrum": "n", "Verladebahnhof": "m", "Verlader": "m", "Verladung": "f", "Verteilzentrum": "n", "Waggon": "m", "Winde": "f", "Zeppelin": "m", "Zoll": "m", "Zollager": "n", "Zöllner": "m"}'::jsonb WHERE code = 'SPED';
UPDATE departments SET pseudonym_noun_genders = '{"Abenteuerreise": "f", "Adapter": "m", "Aktivurlaub": "m", "Animateur": "m", "Anlegestelle": "f", "Ausflugsboot": "n", "Badeort": "m", "Ballon": "m", "Bergresort": "n", "Bildungsreise": "f", "Boardingbereich": "m", "Boardingpass": "m", "Buchungsservice": "m", "Campingplatz": "m", "Charterflug": "m", "Charterservice": "m", "Checkin": "m", "Checkout": "m", "Concierge": "m", "Destination": "f", "Destinationsmanager": "m", "Direktflug": "m", "Dolmetscher": "m", "Eventmanager": "m", "Ferienanlage": "f", "Ferienclub": "m", "Ferieninsel": "f", "Fernglas": "n", "Fernreise": "f", "Flugbegleiter": "m", "Flugservice": "m", "Flusskreuzer": "m", "Fremdenführer": "m", "Frühbucher": "m", "Fähre": "f", "Gate": "n", "Gepäckband": "n", "Gepäckstück": "n", "Geschäftsreise": "f", "Gondel": "f", "Gruppenreise": "f", "Guide": "m", "Gästebetreuer": "m", "Gästehaus": "n", "Gästeservice": "m", "Hafen": "m", "Halbpension": "f", "Handgepäck": "n", "Hotel": "n", "Hotelmanager": "m", "Hotelservice": "m", "Incentivereise": "f", "Individualreise": "f", "Jugendherberge": "f", "Kapitän": "m", "Katamaran": "m", "Koffer": "m", "Kompass": "m", "Kreuzfahrt": "f", "Kreuzfahrtschiff": "n", "Kurort": "m", "Kurzurlaub": "m", "Landkarte": "f", "Layover": "m", "Liegestuhl": "m", "Linienflug": "m", "Lobby": "f", "Lounge": "f", "Mietwagen": "m", "Panoramazug": "m", "Pauschalangebot": "n", "Pauschalreise": "f", "Pension": "f", "Pilot": "m", "Pool": "m", "Promenade": "f", "Reisebegleiter": "m", "Reiseberater": "m", "Reisebus": "m", "Reisebüro": "n", "Reiseführer": "m", "Reisekatalog": "m", "Reisekissen": "n", "Reiseleiter": "m", "Reisepaket": "n", "Reisepass": "m", "Reiseroute": "f", "Reiseservice": "m", "Reisetasche": "f", "Reiseveranstalter": "m", "Reiseversicherung": "f", "Resort": "n", "Rezeption": "f", "Rezeptionist": "m", "Rucksack": "m", "Rundreise": "f", "Safari": "f", "Schnellfähre": "f", "Segelboot": "n", "Seilbahn": "f", "Shuttlebus": "m", "Shuttleservice": "m", "Sicherheitskontrolle": "f", "Sonderzug": "m", "Sonnenschirm": "m", "Souvenir": "n", "Spa": "n", "Steward": "m", "Stewardess": "f", "Stopover": "m", "Strand": "m", "Studienreise": "f", "Städtereise": "f", "Terminal": "n", "Ticket": "n", "Tourmanager": "m", "Transfer": "m", "Transferservice": "m", "Trekkingtour": "f", "Visaservice": "m", "Visum": "n", "Vollpension": "f", "Wartehalle": "f", "Wellnessoase": "f", "Wellnessurlaub": "m", "Yacht": "f", "Zeppelin": "m", "Zimmerservice": "m", "Zollschalter": "m"}'::jsonb WHERE code = 'TOUR';

-- ── 2. Adjektiv beugen ──────────────────────────────────────────────────────
-- Die Adjektive sind in der männlichen Form gespeichert und enden alle auf
-- „-er“ (geprüft in src/lib/pseudonym-grammar.test.ts).
CREATE FUNCTION pseudonym_adjective(p_masculine text, p_gender text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE p_gender
    WHEN 'f' THEN left(p_masculine, -2) || 'e'
    WHEN 'n' THEN left(p_masculine, -2) || 'es'
    ELSE p_masculine
  END
$$;

CREATE OR REPLACE FUNCTION generate_unique_pseudonym(p_department_id uuid DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  adjectives TEXT[] := ARRAY[
    'Schneller','Stiller','Mutiger','Kühner','Flinker','Weiser','Starker','Treuer',
    'Wilder','Eiserner','Wacher','Freier','Stolzer','Rasender','Tapferer','Leiser',
    'Kluger','Edler','Beherzter','Furchtloser','Präziser','Fixer','Agiler','Dynamischer',
    'Stabiler','Robuster','Unerschrockener','Gewandter','Entschlossener','Erfahrener',
    'Cleverer','Geschickter','Wendiger','Ausdauernder','Beharrlicher','Ehrgeiziger',
    'Fleißiger','Pünktlicher','Sorgfältiger','Tüchtiger','Tatkräftiger','Konzentrierter',
    'Effizienter','Schneidiger','Kerniger','Überlegener','Siegreicher','Unaufhaltsamer',
    'Stürmischer','Kraftvoller','Gewaltiger','Mächtiger','Majestätischer','Legendärer',
    'Ehrenhafter','Rüstiger','Wackerer','Feuriger','Leidenschaftlicher','Begeisterter',
    'Motivierter','Zielstrebiger','Fröhlicher','Frischer','Lebhafter','Schwungvoller',
    'Aufmerksamer','Gewissenhafter','Verlässlicher','Standhafter','Gewiefter',
    'Schlagfertiger','Trittsicherer','Seefester','Erprobter','Unverzagter',
    'Besonnener','Nachdenklicher','Behäbiger','Unermüdlicher'
  ];
  -- Neutraler Rückfall (alle männlich), falls ein Bereich kein vergebbares Nomen hat
  fallback_nouns TEXT[] := ARRAY[
    'Entdecker','Lerner','Planer','Profi','Stratege','Macher','Navigator','Kompass','Pionier','Tüftler','Denker','Könner','Aufsteiger','Champion'
  ];
  genders jsonb;
  nouns TEXT[];
  noun TEXT;
  gender TEXT;
  candidate TEXT;
  attempts INT := 0;
BEGIN
  SELECT d.pseudonym_noun_genders,
         ARRAY(SELECT x FROM unnest(d.pseudonym_nouns) AS x
               WHERE d.pseudonym_noun_genders ->> x IN ('m', 'f', 'n'))
    INTO genders, nouns
  FROM departments d
  WHERE d.id = COALESCE(p_department_id, fallback_department_id());

  IF nouns IS NULL OR array_length(nouns, 1) IS NULL THEN
    nouns := fallback_nouns;
    genders := '{}'::jsonb;
  END IF;

  LOOP
    attempts := attempts + 1;
    IF attempts > 200 THEN
      RAISE EXCEPTION 'Kein eindeutiger Pseudonym nach 200 Versuchen generierbar';
    END IF;
    noun := nouns[1 + floor(random() * array_length(nouns, 1))::int];
    gender := COALESCE(genders ->> noun, 'm');
    candidate := pseudonym_adjective(adjectives[1 + floor(random() * array_length(adjectives, 1))::int], gender)
                 || ' ' || noun;
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE pseudonym = candidate) THEN
      RETURN candidate;
    END IF;
  END LOOP;
END;
$$;

-- ── 3. Einmalige Korrektur: Protokoll und Funktion ──────────────────────────
CREATE TABLE pseudonym_corrections (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  profile_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  old_pseudonym text NOT NULL,
  new_pseudonym text NOT NULL,
  corrected_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX pseudonym_corrections_profile_id_idx ON pseudonym_corrections(profile_id);

ALTER TABLE pseudonym_corrections ENABLE ROW LEVEL SECURITY;

-- Lesen nur für Admins; Schreiben nur über die Funktion unten (kein Policy = verboten)
CREATE POLICY pseudonym_corrections_admin_select ON pseudonym_corrections
  FOR SELECT USING (is_admin());

COMMENT ON TABLE pseudonym_corrections IS
  'PROJ-147: Protokoll der einmaligen Grammatik-Korrektur der Fantasienamen (vorher → nachher).';

-- p_apply = false: nur Vorschau. p_apply = true: Namen ändern und protokollieren.
-- status: richtig | korrigiert | unbekannt (Name nicht zerlegbar oder Nomen ohne Geschlecht)
CREATE FUNCTION correct_pseudonym_grammar(p_apply boolean DEFAULT false)
RETURNS TABLE (profile_id uuid, old_pseudonym text, new_pseudonym text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  r RECORD;
  genders jsonb;
  adj TEXT;
  noun TEXT;
  gender TEXT;
  base TEXT;
  candidate TEXT;
  n INT;
  taken TEXT[] := ARRAY[]::TEXT[];
BEGIN
  -- Alle Geschlechter aller Bereiche (die Nomen sind bereichsübergreifend eindeutig gebeugt)
  SELECT COALESCE(jsonb_object_agg(e.key, e.value), '{}'::jsonb) INTO genders
  FROM departments d, jsonb_each(d.pseudonym_noun_genders) e;

  FOR r IN SELECT p.id, p.pseudonym FROM profiles p WHERE p.pseudonym IS NOT NULL ORDER BY p.created_at, p.id LOOP
    profile_id := r.id;
    old_pseudonym := r.pseudonym;
    adj := split_part(r.pseudonym, ' ', 1);
    -- Nomen ohne eine angehängte Zusatzzahl („Gewandte Lieferung 2“)
    noun := regexp_replace(substr(r.pseudonym, length(adj) + 2), ' [0-9]+$', '');
    gender := genders ->> noun;

    IF noun = '' OR gender IS NULL THEN
      new_pseudonym := r.pseudonym;
      status := 'unbekannt';
    ELSIF gender = 'm' OR (gender = 'f' AND right(adj, 1) = 'e') OR (gender = 'n' AND right(adj, 2) = 'es') THEN
      -- schon richtig gebeugt (auch nach einem früheren Lauf)
      new_pseudonym := r.pseudonym;
      status := 'richtig';
    ELSIF right(adj, 2) <> 'er' THEN
      new_pseudonym := r.pseudonym;
      status := 'unbekannt';
    ELSE
      base := pseudonym_adjective(adj, gender) || ' ' || noun;
      candidate := base;
      n := 2;
      -- Bleibt eindeutig: Zusatzzahl, wenn der korrigierte Name schon vergeben ist
      WHILE candidate = ANY (taken)
         OR EXISTS (SELECT 1 FROM profiles p2 WHERE p2.pseudonym = candidate AND p2.id <> r.id) LOOP
        candidate := base || ' ' || n;
        n := n + 1;
      END LOOP;
      taken := taken || candidate;
      new_pseudonym := candidate;
      status := 'korrigiert';
      IF p_apply THEN
        UPDATE profiles SET pseudonym = candidate WHERE id = r.id;
        INSERT INTO pseudonym_corrections (profile_id, old_pseudonym, new_pseudonym)
        VALUES (r.id, r.pseudonym, candidate);
      END IF;
    END IF;
    RETURN NEXT;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION correct_pseudonym_grammar(boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION correct_pseudonym_grammar(boolean) TO service_role;

COMMIT;
