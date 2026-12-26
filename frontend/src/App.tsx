import { Notice } from "@/components/ui/Notice";
import { C_DeskUnreadable } from "@/constants";
import { useDesk } from "@/hooks";
import { DeskPage } from "@/page/DeskPage";
import { SignInPage } from "@/page/SignInPage";

/** Shows the desk to a signed in account, and the sample accounts to anyone else. */
export function App() {
  const { desk, status, refresh } = useDesk();

  return (
    <>
      {status === "failed" && <Notice>{C_DeskUnreadable}</Notice>}
      {status === "signed-out" && <SignInPage onSignedIn={refresh} />}
      {desk && <DeskPage desk={desk} onChanged={refresh} />}
    </>
  );
}
