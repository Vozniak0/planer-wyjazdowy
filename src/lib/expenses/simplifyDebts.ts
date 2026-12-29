import type { Expense, Participant, Settlement } from "@/types/trip";

export interface Transfer {
  fromParticipantId: string;
  toParticipantId: string;
  amountCents: number;
}

/**
 * Splits `amountCents` evenly among `participantIds`, distributing any remainder
 * grosze one by one so the sum always equals `amountCents`.
 */
export function buildEqualSplits(
  amountCents: number,
  participantIds: string[]
): { participant_id: string; amount_cents: number }[] {
  if (participantIds.length === 0) return [];
  const base = Math.floor(amountCents / participantIds.length);
  let remainder = amountCents - base * participantIds.length;
  return participantIds.map((pid) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return {
      participant_id: pid,
      amount_cents: base + extra,
    };
  });
}

/**
 * Computes net balance (in cents) per participant:
 * positive = others owe this person
 * negative = this person owes others
 */
export function computeBalances(
  participants: Participant[],
  expenses: Expense[],
  settlements: Settlement[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const p of participants) {
    balances[p.id] = 0;
  }

  for (const exp of expenses) {
    balances[exp.paid_by] = (balances[exp.paid_by] ?? 0) + exp.amount_cents;
    for (const s of exp.splits) {
      balances[s.participant_id] =
        (balances[s.participant_id] ?? 0) - s.amount_cents;
    }
  }

  for (const st of settlements) {
    // `from` paid `to`, so `from`'s debt decreases (balance goes up)
    // and `to`'s receivable decreases (balance goes down).
    balances[st.from_participant_id] =
      (balances[st.from_participant_id] ?? 0) + st.amount_cents;
    balances[st.to_participant_id] =
      (balances[st.to_participant_id] ?? 0) - st.amount_cents;
  }

  return balances;
}

/**
 * Greedy minimal-transfer debt simplification algorithm.
 * Returns the list of transfers that zeroes out all participant balances.
 */
export function simplifyDebts(
  participants: Participant[],
  expenses: Expense[],
  settlements: Settlement[]
): Transfer[] {
  const balances = computeBalances(participants, expenses, settlements);
  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  for (const [id, bal] of Object.entries(balances)) {
    if (bal < 0) debtors.push({ id, amount: -bal });
    else if (bal > 0) creditors.push({ id, amount: bal });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settle = Math.min(debtors[i].amount, creditors[j].amount);
    if (settle > 0) {
      transfers.push({
        fromParticipantId: debtors[i].id,
        toParticipantId: creditors[j].id,
        amountCents: settle,
      });
    }
    debtors[i].amount -= settle;
    creditors[j].amount -= settle;
    if (debtors[i].amount === 0) i += 1;
    if (creditors[j].amount === 0) j += 1;
  }

  return transfers;
}
