const C_Rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  trailingZeroDisplay: "stripIfInteger",
});

/** Due dates have no time zone, so they are read and shown in UTC. */
const C_DueDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export const formatRupees = (amount: number) => C_Rupees.format(amount);
export const formatDueDate = (date: string) => C_DueDate.format(new Date(date));
