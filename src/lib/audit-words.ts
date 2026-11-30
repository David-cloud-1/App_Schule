/**
 * Wörterliste des Änderungsprotokolls (PROJ-139, A6). Eine Stelle für alle
 * Aktionen und Objekt-Arten. Der Schreibweg (`writeAuditLog`) nimmt nur an, was
 * hier steht: Fehlt eine Aktion, schlägt schon der Build fehl. Was die
 * Datenbank selbst schreibt, prüft `audit-words.test.ts` gegen die Migrationen.
 *
 * Die Schlüssel sind die gespeicherten Codes und ändern sich nicht.
 */
import type { ContentType } from '@/lib/content-history'

export const AUDIT_ACTIONS = {
  'question.create': 'Frage erstellt',
  'question.update': 'Frage geändert',
  'question.delete': 'Frage gelöscht',
  'question.activate': 'Frage aktiviert',
  'question.deactivate': 'Frage deaktiviert',
  'question.bulk_import': 'Fragen aus CSV eingelesen',
  'question.bulk_update': 'Mehrere Fragen geändert',
  'question.bulk_delete': 'Mehrere Fragen gelöscht',
  'question.intake': 'Fragen übernommen',
  'question.restore': 'Frage wiederhergestellt',
  'question.restore_from_trash': 'Frage aus dem Papierkorb geholt',
  'question.purge': 'Frage endgültig gelöscht',
  'question.block_for_assessments': 'Frage für Nachweise ausgeschlossen',
  'question.unblock_for_assessments': 'Frage für Nachweise wieder zugelassen',
  question_reports_closed: 'Meldungen abgeschlossen',
  question_reports_bulk_closed: 'Mehrere Meldungen abgeschlossen',
  import: 'Datei eingelesen',
  'topic.create': 'Thema erstellt',
  'topic.update': 'Thema geändert',
  'topic.delete': 'Thema gelöscht',
  'topic.restore': 'Thema wiederhergestellt',
  'topic.restore_from_trash': 'Thema aus dem Papierkorb geholt',
  'topic.purge': 'Thema endgültig gelöscht',
  'subject.create': 'Fach erstellt',
  'subject.update': 'Fach geändert',
  'subject.delete': 'Fach gelöscht',
  'subject.activate': 'Fach aktiviert',
  'subject.deactivate': 'Fach deaktiviert',
  'subject.restore': 'Fach wiederhergestellt',
  'subject.restore_from_trash': 'Fach aus dem Papierkorb geholt',
  'subject.purge': 'Fach endgültig gelöscht',
  'exam_question_set.restore': 'Übungsprüfung wiederhergestellt',
  'exam_question_set.restore_from_trash': 'Übungsprüfung aus dem Papierkorb geholt',
  'exam_question_set.purge': 'Übungsprüfung endgültig gelöscht',
  'batch.rollback': 'Vorgang zurückgenommen',
  'person.rollback': 'Änderungen einer Person zurückgenommen',
  'draft.edit': 'Entwurf einer Frage geändert',
  'draft.accept': 'Entwurf übernommen',
  'draft.reject': 'Entwurf verworfen',
  'draft.bulk_accept': 'Mehrere Entwürfe übernommen',
  'draft.bulk_reject': 'Mehrere Entwürfe verworfen',

  'user.create': 'Konto angelegt',
  'user.bulk_create': 'Konten aus Liste angelegt',
  'user.bulk_preview': 'Konten-Liste geprüft',
  'user.export': 'Nutzerliste exportiert',
  'user.ban': 'Nutzer gesperrt',
  'user.unban': 'Nutzer entsperrt',
  'user.role_change': 'Rolle geändert',
  'user.move_department': 'Bereich gewechselt',
  'user.password_set': 'Passwort neu vergeben',
  'user.password_set_failed': 'Passwort setzen fehlgeschlagen',
  'user.rename': 'Name geändert',
  'user.name_set': 'Name selbst angegeben',
  'user.email_change': 'E-Mail geändert',
  'user.email_confirm': 'E-Mail als bestätigt markiert',
  'user.progress_reset': 'Fortschritt zurückgesetzt',
  'user.vertretungsplaner': 'Recht zur Vertretungsplanung geändert',
  'user.delete': 'Konto gelöscht',
  switch_area: 'Eigenen Bereich gewechselt',
  'teacher_assignment.remove': 'Fach-Zuständigkeit entfernt',

  'graded_assessment.create': 'Nachweis angelegt',
  'graded_assessment.open': 'Nachweis geöffnet',
  'graded_assessment.close': 'Nachweis geschlossen',
  'graded_assessment.auto_close': 'Nachweis automatisch geschlossen (Beitritt abgelaufen)',
  'graded_assessment.extend_join': 'Beitritt verlängert',
  'graded_assessment.release_results': 'Ergebnisse freigegeben',
  'graded_assessment.delete': 'Nachweis gelöscht',
  'graded_assessment.duplicate': 'Nachweis dupliziert',
  'graded_assessment.replace_questions': 'Fragen im Nachweis ersetzt',
  'graded_assessment.department_change': 'Bereich des Nachweises geändert',
  'graded_assessment.category': 'Ablage des Nachweises geändert',
  'graded_assessment.exclude_question': 'Frage vom Nachweis ausgeschlossen',
  'graded_assessment.include_question': 'Frage wieder in die Wertung genommen',

  'shop_item.create': 'Gegenstand angelegt',
  'shop_item.update': 'Gegenstand geändert',
  'shop_item.activate': 'Gegenstand aktiviert',
  'shop_item.deactivate': 'Gegenstand deaktiviert',
  'department.create': 'Bereich angelegt',
  'department.update': 'Bereich geändert',
  'department.settings_update': 'Einstellungen des Bereichs geändert',

  'forum.hide': 'Lehrerzimmer: ausgeblendet',
  'forum.unhide': 'Lehrerzimmer: eingeblendet',
  regal_entnommen: 'Material aus dem Regal genommen',
  regal_wieder_zugelassen: 'Material im Regal wieder zugelassen',

  'abwesenheit.create': 'Abwesenheit eingetragen',
  'abwesenheit.update': 'Abwesenheit geändert',
  'abwesenheit.delete': 'Abwesenheit gelöscht',
  'abwesenheit.restore': 'Abwesenheit wiederhergestellt',
  'abwesenheit.vertretung': 'Vertretung eingetragen oder geändert',
  'abwesenheit.storno': 'Abwesenheit storniert',
  'abwesenheit.storno_abgeschlossen': 'Storno abgeschlossen',
  'abwesenheit.storno_zurueck': 'Storno zurückgenommen',
  'abwesenheit_art.create': 'Abwesenheitsart angelegt',
  'abwesenheit_art.update': 'Abwesenheitsart geändert',
} as const

export type AuditAction = keyof typeof AUDIT_ACTIONS

export const AUDIT_OBJECTS = {
  question: 'Frage',
  topic: 'Thema',
  subject: 'Fach',
  exam_question_set: 'Übungsprüfung',
  exam_set: 'Übungsprüfung',
  questions_draft: 'Entwurf einer Frage',
  content_change_batch: 'Vorgang',
  user: 'Konto',
  account: 'Konto',
  teacher_subject_assignment: 'Fach-Zuständigkeit',
  graded_assessment: 'Leistungsnachweis',
  shop_item: 'Shop-Gegenstand',
  department: 'Bereich',
  forum_post: 'Beitrag im Lehrerzimmer',
  forum_reply: 'Antwort im Lehrerzimmer',
  regal_freigabe: 'Material im Regal',
  abwesenheit: 'Abwesenheit',
} as const

export type AuditObjectType = keyof typeof AUDIT_OBJECTS

/** Codes, die nur noch in alten Einträgen stehen: lesbar, aber nicht mehr schreibbar */
const OLD_ACTIONS: Record<string, string> = {
  'user.promote': 'Rolle hochgestuft',
}

/** Aktionen zu Inhalten, deren Name erst aus der Art entsteht (Papierkorb, Wiederherstellen) */
export const CONTENT_AUDIT = {
  question: { restore: 'question.restore', restoreFromTrash: 'question.restore_from_trash', purge: 'question.purge' },
  topic: { restore: 'topic.restore', restoreFromTrash: 'topic.restore_from_trash', purge: 'topic.purge' },
  subject: { restore: 'subject.restore', restoreFromTrash: 'subject.restore_from_trash', purge: 'subject.purge' },
  exam_question_set: {
    restore: 'exam_question_set.restore',
    restoreFromTrash: 'exam_question_set.restore_from_trash',
    purge: 'exam_question_set.purge',
  },
} as const satisfies Record<ContentType, { restore: AuditAction; restoreFromTrash: AuditAction; purge: AuditAction }>

export const UNKNOWN_ACTION_LABEL = 'Sonstige Änderung'
export const UNKNOWN_OBJECT_LABEL = 'Sonstiges'

const own = <T extends object>(map: T, key: string): key is Extract<keyof T, string> =>
  Object.prototype.hasOwnProperty.call(map, key)

export const isAuditAction = (code: string): code is AuditAction => own(AUDIT_ACTIONS, code)

export function auditActionLabel(code: string): string {
  if (isAuditAction(code)) return AUDIT_ACTIONS[code]
  return own(OLD_ACTIONS, code) ? OLD_ACTIONS[code] : UNKNOWN_ACTION_LABEL
}

export function auditObjectLabel(code: string): string {
  return own(AUDIT_OBJECTS, code) ? AUDIT_OBJECTS[code] : UNKNOWN_OBJECT_LABEL
}
