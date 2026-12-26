const C_PaisePerRupee = 100;

/** Money is stored in whole paise, so no sum ever rounds, and leaves the server in rupees. */
export const toRupees = (paise: number) => paise / C_PaisePerRupee;
export const toPaise = (rupees: number) => Math.round(rupees * C_PaisePerRupee);
