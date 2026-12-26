import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { C_SampleAccounts, C_SignInFailed } from "@/constants";
import { signIn } from "@/services/desk";

export function SignInPage({ onSignedIn }: { onSignedIn: () => void }) {
  const [failed, setFailed] = useState(false);

  /**
   * Nobody is signed in and the chat is off the page, so what it kept in this tab goes. Clearing it
   * any earlier does not last, since the chat saves its conversation again as it leaves.
   */
  useEffect(() => sessionStorage.clear(), []);

  const open = (accountId: string) =>
    void signIn(accountId).then(onSignedIn, () => setFailed(true));

  return (
    <main className="mx-auto mt-[20vh] grid max-w-md gap-4 p-6">
      <h1 className="text-2xl font-bold">Invoice desk</h1>
      <p className="text-muted">Open a sample account. Each one sees only its own invoices.</p>
      {C_SampleAccounts.map(({ id, name }) => (
        <Button key={id} onClick={() => open(id)}>
          {name}
        </Button>
      ))}
      {failed && <Notice>{C_SignInFailed}</Notice>}
    </main>
  );
}
