import { useMemo } from "react";
import { AiChatInline } from "@tensorpass/aiconnect-react";
import type { T_Account, T_Invoice } from "@shared/types";
import { PaymentDetails } from "@/components/chat/PaymentDetails";
import {
  C_ChatApproval,
  C_ChatGuards,
  C_ChatSuggestions,
  C_ChatTitle,
  C_RecordPaymentTool,
  C_ToolLabels,
  chatInstructions,
} from "@/constants";
import { DeskTools } from "@/services/deskTools";

/** The chat, answered by the visitor's own AI account with the tools of this desk. */
export function InvoiceChat({
  account,
  invoices,
  onToolCalled,
}: {
  account: T_Account;
  invoices: T_Invoice[];
  onToolCalled: () => void;
}) {
  const tools = useMemo(() => new DeskTools(account.id, onToolCalled), [account.id, onToolCalled]);

  return (
    <AiChatInline
      title={C_ChatTitle}
      system={chatInstructions(account.name)}
      suggestions={C_ChatSuggestions}
      tools={tools}
      toolLabels={C_ToolLabels}
      guards={C_ChatGuards}
      approval={C_ChatApproval}
      approvalDetails={(call) =>
        call.name === C_RecordPaymentTool ? (
          <PaymentDetails call={call} invoices={invoices} />
        ) : undefined
      }
      credit
    />
  );
}
