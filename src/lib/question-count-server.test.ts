import { describe, expect, it, vi } from 'vitest'
import { chainMock } from '@/test/supabase-chain-mock'
import { loadCountableQuestions } from './question-count-server'
import { countBySubject } from './question-count'
import { buildContentTree } from './content-tree'

const einzeln = [
  { topic_id: 't1', class_level: 10, is_active: true, question_subjects: [{ subject_id: 's1' }] },
  { topic_id: 't1', class_level: 10, is_active: true, question_subjects: [{ subject_id: 's1' }] },
  { topic_id: 't1', class_level: 10, is_active: false, question_subjects: [{ subject_id: 's1' }] },
  { topic_id: null, class_level: null, is_active: true, question_subjects: [{ subject_id: 's1' }, { subject_id: 's2' }] },
]

function mitRpc(rpc: ReturnType<typeof vi.fn>) {
  const mock = chainMock(() => ({ count: einzeln.length, data: einzeln }), { rpc })
  return mock
}

describe('loadCountableQuestions (PROJ-145)', () => {
  it('nimmt die Summen der Datenbank und reicht den Bereich weiter', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        { topic_id: 't1', class_level: 10, is_active: true, subject_ids: ['s1'], n: '2' },
        { topic_id: 't1', class_level: 10, is_active: false, subject_ids: ['s1'], n: 1 },
        { topic_id: null, class_level: null, is_active: true, subject_ids: ['s1', 's2'], n: 1 },
      ],
      error: null,
    })
    const mock = mitRpc(rpc)
    const rows = await loadCountableQuestions(mock.client, { subjectIds: ['s1', 's2'], isSuperAdmin: false })
    expect(rpc).toHaveBeenCalledWith('content_question_counts', { p_subject_ids: ['s1', 's2'] })
    expect(mock.from).not.toHaveBeenCalled()

    // Summen ergeben dieselben Zahlen wie die Einzelzeilen
    expect(countBySubject(rows)).toEqual(countBySubject(einzeln))
    const input = {
      subjects: ['s1', 's2'].map((id) => ({
        id, name: id, code: id, is_active: true, department_id: 'd', version_number: 1, departments: { id: 'd', name: 'D', code: 'D' },
      })),
      topics: [{ id: 't1', name: 'T', subject_id: 's1', version_number: 1 }],
    }
    expect(buildContentTree({ ...input, questions: rows })).toEqual(buildContentTree({ ...input, questions: einzeln }))
  })

  it('lädt wie bisher Einzelzeilen, wenn die Funktion fehlt', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: 'PGRST202' } })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const mock = mitRpc(rpc)
    const rows = await loadCountableQuestions(mock.client, { subjectIds: null, isSuperAdmin: true })
    expect(rows).toHaveLength(einzeln.length)
    expect(mock.from).toHaveBeenCalledWith('questions')
    warn.mockRestore()
  })

  it('wirft bei anderen Datenbankfehlern', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { code: '42501', message: 'denied' } })
    await expect(
      loadCountableQuestions(mitRpc(rpc).client, { subjectIds: null, isSuperAdmin: false }),
    ).rejects.toMatchObject({ code: '42501' })
  })
})
