import { createContext, use, useState, type ReactNode } from 'react';

import { isoDay, LABEL_RHYTHMS, samplePeople, type Conversation, type Label, type Person } from '@/domain/people';

type State = {
  today: string;
  people: Person[];
  conversations: Conversation[];
  openCheck?: string; // person id with an unanswered "Did you talk?"
  undoable?: Undoable; // the last Save or Snooze, while it can be undone
  labelRhythms: Record<Label, number>;
  /** How the User last answered a Recap; the next one opens the same way. A setting, but not in Settings. */
  inputMode: InputMode;
};

export type InputMode = 'voice' | 'keyboard';

/** A Save or Snooze that can still be taken back, with the Person fields it changed (`prev`). */
export type Undoable =
  // A Save's Recap may add a line to Prior context (`added`), which its undo takes out again.
  | { kind: 'saved'; personId: string; conversationId: string; prev: { snoozedUntil?: string }; added?: string }
  | { kind: 'snoozed'; personId: string; until: string; prev: { snoozedUntil?: string } };

type Store = State & {
  refreshToday: () => void;
  startCheck: (personId: string) => void;
  clearCheck: () => void;
  /** Records today's Conversation the moment the User says they talked; returns its id so the note can follow. */
  confirmConversation: (personId: string) => string;
  undo: () => void;
  dismissUndo: () => void;
  editConversation: (id: string, note: string) => void;
  deleteConversation: (id: string) => void;
  editPriorContext: (personId: string, priorContext: string) => void;
  /**
   * Writes a Recap's answers: the note onto its Conversation, and `next` on a new line at the end
   * of the Person's Prior context (never replacing it; empty text adds nothing). Does nothing once
   * the Conversation is gone, such as after the Save was undone.
   */
  saveRecap: (conversationId: string, note: string, next: string) => void;
  setPhone: (personId: string, phone: string) => void;
  snooze: (personId: string, until: string | undefined) => void;
  /** Changes a Label's Rhythm. People with their own Rhythm keep it. */
  setLabelRhythm: (label: Label, days: number) => void;
  setInputMode: (mode: InputMode) => void;
  resetSample: () => void;
  startEmpty: () => void;
};

/** Takes out a line a Recap added to Prior context, keeping anything added after it. */
const without = (priorContext: string, added: string) => {
  const i = `\n${priorContext}\n`.lastIndexOf(`\n${added}\n`);
  return i < 0 ? priorContext : (priorContext.slice(0, i) + priorContext.slice(i + added.length + 1)).trim();
};

const StoreContext = createContext<Store | null>(null);

function initial(): State {
  const today = isoDay(new Date());
  return { today, ...samplePeople(today), labelRhythms: LABEL_RHYTHMS, inputMode: 'voice' };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  const store: Store = {
    ...state,
    refreshToday: () =>
      setState((s) => {
        const today = isoDay(new Date());
        return today === s.today ? s : { ...s, today };
      }),
    startCheck: (personId) => setState((s) => ({ ...s, openCheck: personId })),
    clearCheck: () => setState((s) => ({ ...s, openCheck: undefined })),
    confirmConversation: (personId) => {
      const id = `c${Date.now()}`;
      setState((s) => {
        const saved = { id, personId, date: s.today, note: '' };
        const person = s.people.find((p) => p.id === personId)!;
        return {
          ...s,
          // A logged Conversation answers only this Person's open check.
          openCheck: s.openCheck === personId ? undefined : s.openCheck,
          undoable: { kind: 'saved', personId, conversationId: id, prev: { snoozedUntil: person.snoozedUntil } },
          // Talking ends a Snooze.
          people: s.people.map((p) => (p.id === personId ? { ...p, snoozedUntil: undefined } : p)),
          conversations: [...s.conversations, saved],
        };
      });
      return id;
    },
    // Puts the Person back as they were: a Snooze lifts (or the old one returns), and a Save's
    // Recap addition to Prior context comes off. An answered check stays answered; reopening it
    // would force the check dialog up again.
    undo: () =>
      setState((s) => {
        const u = s.undoable;
        if (!u) return s;
        return {
          ...s,
          undoable: undefined,
          people: s.people.map((p) =>
            p.id !== u.personId
              ? p
              : { ...p, ...u.prev, ...(u.kind === 'saved' && u.added && { priorContext: without(p.priorContext, u.added) }) },
          ),
          conversations: u.kind === 'saved' ? s.conversations.filter((c) => c.id !== u.conversationId) : s.conversations,
        };
      }),
    dismissUndo: () => setState((s) => ({ ...s, undoable: undefined })),
    editConversation: (id, note) =>
      setState((s) => ({
        ...s,
        conversations: s.conversations.map((c) => (c.id === id ? { ...c, note: note.trim() } : c)),
      })),
    deleteConversation: (id) =>
      setState((s) => ({
        ...s,
        undoable: s.undoable?.kind === 'saved' && s.undoable.conversationId === id ? undefined : s.undoable,
        conversations: s.conversations.filter((c) => c.id !== id),
      })),
    editPriorContext: (personId, priorContext) =>
      setState((s) => ({
        ...s,
        people: s.people.map((p) => (p.id === personId ? { ...p, priorContext: priorContext.trim() } : p)),
      })),
    saveRecap: (conversationId, note, next) =>
      setState((s) => {
        const conversation = s.conversations.find((c) => c.id === conversationId);
        if (!conversation) return s;
        const added = next.trim();
        const u = s.undoable;
        return {
          ...s,
          undoable: u?.kind === 'saved' && u.conversationId === conversationId && added ? { ...u, added } : u,
          // The Recap's note lands only on a note still empty: one the User wrote meanwhile stays.
          conversations: s.conversations.map((c) => (c.id === conversationId && c.note === '' ? { ...c, note: note.trim() } : c)),
          people: s.people.map((p) =>
            p.id === conversation.personId && added
              ? { ...p, priorContext: p.priorContext ? `${p.priorContext}\n${added}` : added }
              : p,
          ),
        };
      }),
    setPhone: (personId, phone) =>
      setState((s) => ({ ...s, people: s.people.map((p) => (p.id === personId ? { ...p, phone } : p)) })),
    snooze: (personId, until) =>
      setState((s) => {
        const person = s.people.find((p) => p.id === personId);
        return {
          ...s,
          // Snoozing answers the open check: the call didn't land, try again later.
          openCheck: until && s.openCheck === personId ? undefined : s.openCheck,
          // Ending a Snooze is its own undo, so only a new Snooze offers one.
          undoable: until
            ? { kind: 'snoozed', personId, until, prev: { snoozedUntil: person?.snoozedUntil } }
            : s.undoable,
          people: s.people.map((p) => (p.id === personId ? { ...p, snoozedUntil: until } : p)),
        };
      }),
    setLabelRhythm: (label, days) =>
      setState((s) => ({
        ...s,
        labelRhythms: { ...s.labelRhythms, [label]: days },
        people: s.people.map((p) => (p.label === label && !p.ownRhythm ? { ...p, rhythmDays: days } : p)),
      })),
    setInputMode: (inputMode) => setState((s) => ({ ...s, inputMode })),
    resetSample: () => setState(initial),
    startEmpty: () => setState((s) => ({ today: s.today, people: [], conversations: [], labelRhythms: s.labelRhythms, inputMode: s.inputMode })),
  };

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
