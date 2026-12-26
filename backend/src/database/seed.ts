import type { Database, Transaction } from "./index.ts";

interface T_SampleInvoice {
  number: number;
  customer: string;
  paise: number;
  dueInDays: number;
}

interface T_SampleAccount {
  id: string;
  name: string;
  monthlyCallLimit: number;
  invoices: T_SampleInvoice[];
}

/** Two accounts, so one can be seen to never reach the other's invoices. */
const C_SampleAccounts: T_SampleAccount[] = [
  {
    id: "lotus",
    name: "Lotus Stationers",
    monthlyCallLimit: 200,
    invoices: [
      { number: 11, customer: "Meera Book House", paise: 1_850_000, dueInDays: -21 },
      { number: 12, customer: "Green Valley School", paise: 4_200_000, dueInDays: -6 },
      { number: 13, customer: "Kaveri Prints", paise: 725_050, dueInDays: 4 },
      { number: 14, customer: "Green Valley School", paise: 1_200_000, dueInDays: 9 },
      { number: 15, customer: "Anand Traders", paise: 3_180_000, dueInDays: 16 },
    ],
  },
  {
    id: "harbour",
    name: "Harbour Cafe Supplies",
    monthlyCallLimit: 200,
    invoices: [
      { number: 11, customer: "Blue Door Cafe", paise: 940_000, dueInDays: -3 },
      { number: 12, customer: "Corner Bakery", paise: 2_275_000, dueInDays: 12 },
    ],
  },
];

async function seedAccount(tx: Transaction, account: T_SampleAccount): Promise<void> {
  const { rowCount } = await tx.query(
    `INSERT INTO accounts (id, name, monthly_call_limit) VALUES ($1, $2, $3)
     ON CONFLICT (id) DO NOTHING`,
    [account.id, account.name, account.monthlyCallLimit],
  );
  if (rowCount === 0) {
    return;
  }
  for (const { number, customer, paise, dueInDays } of account.invoices) {
    await tx.query(
      `INSERT INTO invoices (account_id, number, customer, amount_paise, due_on)
       VALUES ($1, $2, $3, $4, current_date + $5::integer)`,
      [account.id, number, customer, paise, dueInDays],
    );
  }
}

/**
 * Adds the sample accounts that do not exist yet. Due dates count from today, so there are always
 * some overdue invoices to ask about.
 */
export async function seedSampleAccounts(database: Database): Promise<void> {
  await database.transaction(async (tx) => {
    for (const account of C_SampleAccounts) {
      await seedAccount(tx, account);
    }
  });
}
