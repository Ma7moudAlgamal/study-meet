import { signOut } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

type SignOutButtonProps = {
  className?: string; // optional, so callers can leave it out
};

export default function SignOutButton({ className }: SignOutButtonProps) {
  return (
    <form action={signOut} className={className}>
      <Button type="submit" variant="destructive">
        Sign Out
      </Button>
    </form>
  );
}
