// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import TaskEditModal, { type TaskEditModalProps, type TaskFormValue } from './TaskEditModal.tsx'

vi.mock('../../palette/hooks/usePalette.ts', () => ({ usePalette: () => ({ palette: [] }) }))

const deepWork = { id: 't1', name: 'Deep work', startTime: '09:00', durationMinutes: 120 }
const emptySlot = { name: '', startTime: '16:05', durationMinutes: 30 }

function renderForm(draftTask: TaskFormValue = emptySlot, props: Partial<TaskEditModalProps> = {}) {
  const onSubmitTask = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()
  render(
    <MemoryRouter>
      <TaskEditModal
        isOpen
        mode={draftTask.id ? 'edit' : 'create'}
        draftTask={draftTask}
        tasks={[deepWork]}
        onClose={onClose}
        onSubmitTask={onSubmitTask}
        onSaved={() => {}}
        {...props}
      />
    </MemoryRouter>,
  )
  return { onSubmitTask, onClose, user: userEvent.setup() }
}

const field = (name: string) => screen.getByRole('textbox', { name })
const save = () => screen.getByRole('button', { name: 'Save task' })

async function retype(user: ReturnType<typeof userEvent.setup>, name: string, text: string) {
  await user.clear(field(name))
  await user.type(field(name), text)
}

const timeButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name} `) })
const option = (column: 'Hour' | 'Minute', name: string) => within(screen.getByRole('group', { name: column })).getByRole('radio', { name })

async function pickTime(user: ReturnType<typeof userEvent.setup>, name: string, hour: string, minute: string) {
  await user.click(timeButton(name))
  await user.click(option('Hour', hour))
  await user.click(option('Minute', minute))
}

describe('TaskEditModal', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('opens on a slot with the name focused and saves on Enter', async () => {
    const { user, onSubmitTask } = renderForm()
    expect(field('Task name')).toHaveFocus()
    expect(timeButton('Starts')).toHaveAccessibleName('Starts 16:05')
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 16:35')
    expect(screen.getByRole('button', { name: '30m' })).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard('Walk{Enter}')
    expect(onSubmitTask).toHaveBeenCalledWith('create', expect.objectContaining({ name: 'Walk', startTime: '16:05', durationMinutes: 30 }))
  })

  it('keeps the length when Starts changes; opening Ends closes Starts', async () => {
    const { user } = renderForm()
    await pickTime(user, 'Starts', '13', '05')
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 13:35')
    await user.click(timeButton('Ends'))
    expect(timeButton('Starts')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('group', { name: 'Hour' })).toHaveLength(1)
  })

  it('shows a length outside the quick picks on Custom, and offers no end before the start', async () => {
    const { user } = renderForm()
    await pickTime(user, 'Ends', '17', '35')
    expect(screen.getByRole('button', { name: 'Custom length, 1h 30m' })).toHaveAttribute('aria-pressed', 'true')
    await pickTime(user, 'Starts', '16', '50')
    await pickTime(user, 'Ends', '18', '20')
    await user.click(timeButton('Ends'))
    expect(option('Hour', '15')).toBeDisabled()
    await user.click(option('Hour', '16'))
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 16:51')
    expect(option('Minute', '50')).toBeDisabled()
  })

  it('closes the time popup, not the dialog, on a picked minute, Escape and Enter', async () => {
    const { user, onClose, onSubmitTask } = renderForm({ ...emptySlot, name: 'Walk' })
    await pickTime(user, 'Starts', '16', '10')
    expect(screen.queryByRole('group', { name: 'Hour' })).not.toBeInTheDocument()
    expect(timeButton('Starts')).toHaveFocus()
    for (const key of ['{Escape}', '{Enter}']) {
      await user.click(timeButton('Starts'))
      expect(option('Hour', '16')).toHaveFocus()
      await user.keyboard(key)
      expect(screen.queryByRole('group', { name: 'Hour' })).not.toBeInTheDocument()
    }
    expect(onClose).not.toHaveBeenCalled()
    expect(onSubmitTask).not.toHaveBeenCalled()
  })

  it('uses the system time picker on touch devices; midnight as an end is 24:00', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(pointer: coarse)', addEventListener: () => {}, removeEventListener: () => {} }))
    const { user, onSubmitTask } = renderForm({ ...emptySlot, name: 'Walk' })
    const ends = screen.getByLabelText(/^Ends/)
    expect(ends).toHaveAttribute('type', 'time')
    fireEvent.change(ends, { target: { value: '15:00' } })
    fireEvent.blur(ends)
    expect(ends).toHaveValue('16:35')
    fireEvent.change(ends, { target: { value: '00:00' } })
    expect(screen.getByText('24:00')).toBeInTheDocument()
    await user.click(save())
    expect(onSubmitTask).toHaveBeenCalledWith('create', expect.objectContaining({ startTime: '16:05', durationMinutes: 475 }))
  })

  it('takes minutes under Custom; Enter only closes that field', async () => {
    const { user, onSubmitTask } = renderForm()
    await user.click(screen.getByRole('button', { name: 'Custom length' }))
    await user.type(field('Length in minutes'), '75')
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 17:20')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Custom length, 1h 15m' })).toHaveFocus()
    expect(onSubmitTask).not.toHaveBeenCalled()
  })

  it('ends at 24:00 but not later', async () => {
    const { user, onSubmitTask } = renderForm({ ...emptySlot, name: 'Late', startTime: '23:30' })
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 24:00')
    await user.click(timeButton('Ends'))
    expect(option('Hour', '24')).toBeChecked()
    expect(option('Minute', '01')).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '45m' }))
    expect(screen.getByRole('status')).toHaveTextContent('The task must end by 24:00.')
    await user.click(save())
    expect(onSubmitTask).not.toHaveBeenCalled()
  })

  it('leaves an overnight task overnight', async () => {
    const { user, onSubmitTask } = renderForm({ id: 't9', name: 'Sleep', startTime: '22:00', durationMinutes: 480 })
    expect(timeButton('Ends')).toHaveAccessibleName('Ends 06:00')
    expect(screen.getByText('Ends 06:00 (next day)')).toBeInTheDocument()
    await pickTime(user, 'Ends', '07', '00')
    await user.click(save())
    expect(onSubmitTask).toHaveBeenCalledWith('edit', expect.objectContaining({ durationMinutes: 540 }))
  })

  it('refuses a clash until the task may overlap', async () => {
    const { user, onSubmitTask } = renderForm({ ...emptySlot, name: 'Walk', startTime: '10:00' })
    expect(screen.getByRole('status')).toHaveTextContent('This runs into Deep work, 09:00 to 11:00. Pick another time or let it overlap.')
    expect(save()).toHaveAttribute('aria-disabled', 'true')
    await user.click(save())
    expect(onSubmitTask).not.toHaveBeenCalled()
    expect(timeButton('Starts')).toHaveFocus()
    await user.click(screen.getByRole('switch', { name: 'Can overlap other tasks' }))
    await user.click(save())
    expect(onSubmitTask).toHaveBeenCalledWith('create', expect.objectContaining({ overlay: true }))
  })

  it('saves a task that already overlaps when its time is untouched, notes kept', async () => {
    const stored = { id: 't2', name: 'Walk', startTime: '10:00', durationMinutes: 30, description: ' two laps ' }
    const { user, onSubmitTask } = renderForm(stored)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    await retype(user, 'Task name', 'Stroll')
    await user.click(save())
    expect(onSubmitTask).toHaveBeenCalledWith('edit', expect.objectContaining({ name: 'Stroll', description: ' two laps ' }))
  })

  it('does not check Reality tasks', () => {
    renderForm({ ...emptySlot, startTime: '10:00' }, { showOverlay: false })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('asks for a name and stays open', async () => {
    const { user, onSubmitTask } = renderForm()
    await user.click(save())
    expect(screen.getByRole('alert')).toHaveTextContent('Give this task a name.')
    expect(field('Task name')).toHaveFocus()
    expect(onSubmitTask).not.toHaveBeenCalled()
  })

  it('shows the server refusal and keeps what was typed', async () => {
    const onSubmitTask = vi.fn().mockRejectedValue(new ApiError(409, 'A time slot can hold at most 3 tasks.'))
    const { user, onClose } = renderForm(emptySlot, { onSubmitTask })
    await user.type(field('Task name'), 'Walk{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('at most 3 tasks')
    expect(field('Task name')).toHaveValue('Walk')
    expect(onClose).not.toHaveBeenCalled()
  })

  it('asks before deleting', async () => {
    const onDeleteTask = vi.fn()
    const { user } = renderForm(deepWork, { onDeleteTask })
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const confirm = screen.getByRole('alertdialog')
    expect(onDeleteTask).not.toHaveBeenCalled()
    await user.click(screen.getAllByRole('button', { name: 'Delete' }).find((button) => confirm.contains(button))!)
    expect(onDeleteTask).toHaveBeenCalledWith(deepWork)
  })
})
