export type Label = 'Family' | 'Friends' | 'Professional';

export type Person = {
  id: string;
  name: string;
  label: Label;
  rhythmDays: number;
  phone?: string;
  photo?: number; // bundled image module; real Contacts photos replace this
  priorContext: string;
  addedOn: string; // yyyy-mm-dd
  snoozedUntil?: string; // yyyy-mm-dd; hidden from Today until this day
};

export type Conversation = {
  id: string;
  personId: string;
  date: string; // yyyy-mm-dd
  note: string;
};

const DAY = 86_400_000;

export function isoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(new Date(y, m - 1, d).getTime() / DAY);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return dayNumber(toIso) - dayNumber(fromIso);
}

export function shiftDay(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDay(new Date(y, m - 1, d + days));
}

export function lastConversation(person: Person, conversations: Conversation[]): Conversation | undefined {
  let last: Conversation | undefined;
  for (const c of conversations) {
    if (c.personId === person.id && (!last || c.date > last.date)) last = c;
  }
  return last;
}

export type Standing = {
  person: Person;
  last?: Conversation;
  dueOn: string;
  daysOver: number; // negative when not yet due
  snoozed: boolean;
};

export function standing(person: Person, conversations: Conversation[], today: string): Standing {
  const last = lastConversation(person, conversations);
  const dueOn = last ? shiftDay(last.date, person.rhythmDays) : person.addedOn;
  const snoozed = person.snoozedUntil !== undefined && person.snoozedUntil > today;
  return { person, last, dueOn, daysOver: daysBetween(dueOn, today), snoozed };
}

// Recommendations: everyone due or overdue and not Snoozed, most overdue first.
export function queue(people: Person[], conversations: Conversation[], today: string): Standing[] {
  return upcoming(people, conversations, today).filter((s) => !s.snoozed && s.daysOver >= 0);
}

// Everyone, most overdue first, Snoozed People last.
export function upcoming(people: Person[], conversations: Conversation[], today: string): Standing[] {
  return people
    .map((p) => standing(p, conversations, today))
    .sort(
      (a, b) =>
        Number(a.snoozed) - Number(b.snoozed) ||
        b.daysOver - a.daysOver ||
        a.person.name.localeCompare(b.person.name),
    );
}

/** The one phrasing for where a Person stands: "due 18 days ago", "due today", "due in 4 days". */
export function dueText(daysOver: number): string {
  const n = Math.abs(daysOver);
  const days = `${n} ${n === 1 ? 'day' : 'days'}`;
  return daysOver > 0 ? `due ${days} ago` : daysOver === 0 ? 'due today' : `due in ${days}`;
}

const WEEKDAYS =['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function weekday(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

/** Snooze choices from today: tomorrow, the coming Saturday (weekdays only), next Monday. */
export function snoozeChoices(today: string): { label: string; until: string }[] {
  const dow = weekday(today);
  const choices = [{ label: 'Tomorrow', until: shiftDay(today, 1) }];
  if (dow >= 1 && dow <= 5) choices.push({ label: 'This weekend', until: shiftDay(today, 6 - dow) });
  choices.push({ label: 'Next week', until: shiftDay(today, (8 - dow) % 7 || 7) });
  return choices;
}

/** "Fri, Nov 20" */
export function dayDate(iso: string): string {
  return `${WEEKDAYS[weekday(iso)]}, ${shortDate(iso)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Nov 20" */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`;
}

/**
 * "Friends · every 30 days · last talked Oct 2". The Rhythm and date parts hold
 * together with no-break spaces, so the line wraps at a " · " and never strands a date.
 */
export function metaLine(person: Person, last?: Conversation): string {
  const parts = [`every ${person.rhythmDays} days`];
  if (last) parts.push(`last talked ${shortDate(last.date)}`);
  return [person.label, ...parts.map((part) => part.replaceAll(' ', ' '))].join(' · ');
}

/** How a Person is addressed on buttons: the full name when short ("Coach Tom"), else the first name. */
export function callName(name: string): string {
  return name.length <= 14 ? name : name.split(' ')[0];
}

// Sample data for the prototype. Phone numbers use the 555-01xx fictional range.
export function samplePeople(today: string): { people: Person[]; conversations: Conversation[] } {
  const ago = (n: number) => shiftDay(today, -n);
  const people: Person[] = [
    {
      id: 'maya',
      name: 'Maya Chen',
      label: 'Friends',
      rhythmDays: 30,
      phone: '+14125550101',
      photo: require('../../assets/sample/maya.jpg'),
      // PROTOTYPE: deliberately long to test the line cap on Today.
      priorContext:
        "Started the new job at Duolingo in October on the learning science team, and she's still figuring out whether she likes the hybrid schedule. Her dad's knee surgery was Oct 20; ask how recovery is going and whether her mom needs help driving him to PT. She's thinking about adopting a dog in the spring, probably a rescue greyhound. Wants a Pittsburgh food rec for when her college roommate visits in January. Still owes you the Lisbon photos. Her birthday is coming up in late December and she mentioned wanting a quiet dinner rather than a party.",
      addedOn: ago(200),
    },
    {
      id: 'dad',
      name: 'Dad',
      label: 'Family',
      rhythmDays: 14,
      phone: '+14125550102',
      priorContext: 'Pirates season tickets decision by December. Wants help setting up the new laptop.',
      addedOn: ago(200),
    },
    {
      id: 'jordan',
      name: 'Jordan Ellis',
      label: 'Professional',
      rhythmDays: 60,
      phone: '+14125550103',
      photo: require('../../assets/sample/jordan.jpg'),
      // PROTOTYPE: deliberately long to test the line cap on Today.
      priorContext:
        'Introduced you to the data platform team, especially Priya on infrastructure. Follow up on the Q1 analytics role and whether the hiring manager changed. He is moving to Chicago in March and asked for neighborhood advice. Two kids now, the youngest started kindergarten. Mentioned he might start a small consulting practice next year and could use a sounding board.',
      addedOn: ago(200),
    },
    {
      id: 'priya',
      name: 'Priya Raman',
      label: 'Friends',
      rhythmDays: 30,
      phone: '+14125550104',
      priorContext: 'Training for the Pittsburgh half marathon in May.',
      addedOn: ago(200),
    },
    {
      id: 'tom',
      name: 'Coach Tom',
      label: 'Friends',
      rhythmDays: 30,
      priorContext: '',
      addedOn: ago(200),
    },
    {
      id: 'ruth',
      name: 'Grandma Ruth',
      label: 'Family',
      rhythmDays: 7,
      phone: '+14125550106',
      priorContext: 'Loves hearing about work trips. Her book club is reading Lessons in Chemistry.',
      addedOn: ago(200),
    },
    {
      id: 'alex',
      name: 'Alexandra Okonkwo-Hartley',
      label: 'Professional',
      rhythmDays: 90,
      phone: '+14125550107',
      priorContext: 'Former manager. Now VP at a health-tech startup in Austin.',
      addedOn: ago(200),
    },
  ];
  const conversations: Conversation[] = [
    { id: 'c1', personId: 'maya', date: ago(48), note: 'Got the Duolingo offer, starts in two weeks. Dad has knee surgery Oct 20, she is nervous about it.' },
    { id: 'c2', personId: 'maya', date: ago(95), note: 'Back from Lisbon. Thinking about leaving her job.' },
    { id: 'c3', personId: 'dad', date: ago(23), note: 'Laptop is too slow. Pirates tickets: wants to split a package with Uncle Jim.' },
    { id: 'c4', personId: 'jordan', date: ago(66), note: 'Coffee at Commonplace. Offered an intro to the data platform team.' },
    { id: 'c5', personId: 'priya', date: ago(32), note: 'Signed up for the half marathon. New apartment in Lawrenceville.' },
    { id: 'c6', personId: 'tom', date: ago(30), note: '' },
    { id: 'c7', personId: 'ruth', date: ago(3), note: 'Book club pick is Lessons in Chemistry. Asked about the Denver trip.' },
    { id: 'c8', personId: 'alex', date: ago(40), note: 'She is hiring two analysts. Said to send anyone good her way.' },
  ];
  return { people, conversations };
}
