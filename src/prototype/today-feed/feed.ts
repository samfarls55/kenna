// PROTOTYPE: throwaway data for the Today-as-a-feed variants. Not production code.
import { router } from 'expo-router';

import { daysBetween, queue, upcoming, type Conversation, type Person, type Standing } from '@/domain/people';
import { useStore } from '@/store';
import { useCall } from '@/use-call';

export type Memory = { conversation: Conversation; person: Person };

export function useFeed() {
  const { people, conversations, today, openCheck, photoOnToday } = useStore();
  const call = useCall();

  const due = queue(people, conversations, today);
  const later = upcoming(people, conversations, today).filter((s) => !s.snoozed && s.daysOver < 0);
  const memories: Memory[] = conversations
    .filter((c) => c.note)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((c) => {
      const person = people.find((p) => p.id === c.personId);
      return person ? [{ conversation: c, person }] : [];
    });
  const checking = openCheck ? people.find((p) => p.id === openCheck) : undefined;
  const talks = (personId: string) => conversations.filter((c) => c.personId === personId).length;
  const notesFor = (personId: string, n: number) =>
    conversations
      .filter((c) => c.personId === personId && c.note)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, n);

  return {
    today,
    people,
    conversations,
    due,
    later,
    memories,
    checking,
    talks,
    notesFor,
    photos: photoOnToday,
    /** Call, or add a number when there isn't one. */
    reach: (person: Person) =>
      person.phone ? call(person) : router.push({ pathname: '/number/[id]', params: { id: person.id } }),
    open: (person: Person) => router.push(`/person/${person.id}`),
    snooze: (person: Person) => router.push(`/snooze/${person.id}`),
    check: (person: Person) => router.push(`/check/${person.id}`),
  };
}

/** "today", "1d", "48d" */
export function ago(iso: string, today: string): string {
  const n = daysBetween(iso, today);
  return n === 0 ? 'today' : `${n}d`;
}

/** "48 days since you talked" or "No Conversations yet" */
export function since(s: Standing, today: string): string {
  if (!s.last) return 'No Conversations yet';
  const n = daysBetween(s.last.date, today);
  return `${n} ${n === 1 ? 'day' : 'days'} since you talked`;
}

export function firstName(name: string): string {
  return name.split(' ')[0];
}

/** "18d late", "Due today", "in 4d" */
export function late(daysOver: number): string {
  return daysOver > 0 ? `${daysOver}d late` : daysOver === 0 ? 'Due today' : `in ${-daysOver}d`;
}
