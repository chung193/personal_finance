export function calculateBalances(event) {
  const { members, expenses } = event;
  if (!members.length) return { shares: {}, paid: {}, balances: {}, transfers: [] };
  const total = Math.round(expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0));
  const baseShare = Math.floor(total / members.length);
  let remaining = total - baseShare * members.length;
  const shares = {};
  const paid = Object.fromEntries(members.map((member) => [member.id, 0]));
  members.forEach((member) => {
    shares[member.id] = baseShare + (remaining > 0 ? 1 : 0);
    remaining -= remaining > 0 ? 1 : 0;
  });
  expenses.forEach((expense) => {
    if (members.some((member) => member.id === expense.payerId))
      paid[expense.payerId] += Number(expense.amount || 0);
  });
  const balances = Object.fromEntries(
    members.map((member) => [member.id, Math.round(paid[member.id] - shares[member.id])]),
  );
  const creditors = members
    .filter((member) => balances[member.id] > 0)
    .map((member) => ({ id: member.id, remaining: balances[member.id] }));
  const debtors = members
    .filter((member) => balances[member.id] < 0)
    .map((member) => ({ id: member.id, remaining: -balances[member.id] }));
  const transfers = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const amount = Math.min(creditors[creditorIndex].remaining, debtors[debtorIndex].remaining);
    transfers.push({ from: debtors[debtorIndex].id, to: creditors[creditorIndex].id, amount });
    creditors[creditorIndex].remaining -= amount;
    debtors[debtorIndex].remaining -= amount;
    if (!creditors[creditorIndex].remaining) creditorIndex += 1;
    if (!debtors[debtorIndex].remaining) debtorIndex += 1;
  }
  return { shares, paid, balances, transfers };
}
