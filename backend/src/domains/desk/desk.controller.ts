import type { FastifyRequest } from "fastify";
import type { T_Desk } from "../../../../shared/types.ts";
import type { InvoiceService } from "../invoice/invoice.service.ts";
import type { MeteringService } from "../metering/metering.service.ts";

export class DeskController {
  private readonly invoiceService: InvoiceService;
  private readonly meteringService: MeteringService;

  constructor(invoiceService: InvoiceService, meteringService: MeteringService) {
    this.invoiceService = invoiceService;
    this.meteringService = meteringService;
  }

  /** Everything the page shows. Reading it here is not an AI action, so it is not counted. */
  read = async ({ account }: FastifyRequest): Promise<T_Desk> => {
    const [invoices, usage] = await Promise.all([
      this.invoiceService.list(account.id),
      this.meteringService.readUsage(account.id),
    ]);
    return { account, invoices, usage };
  };
}
