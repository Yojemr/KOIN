function formatAmount(amount) {
  return amount.toString();
}

export function serializeTransaction(transaction) {
  return {
    id: transaction.id,
    type: transaction.type,
    amount: formatAmount(transaction.amount),
    description: transaction.description,
    date: transaction.date.toISOString().slice(0, 10),
    category: {
      id: transaction.category.id,
      name: transaction.category.name,
    },
    createdAt: transaction.createdAt.toISOString(),
    updatedAt: transaction.updatedAt.toISOString(),
  };
}
