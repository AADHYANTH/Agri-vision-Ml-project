"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bodyFont } from "@/lib/fontsCustom";
import { logQuickSignin } from "@/lib/quickSignin";
import { useRouter } from "next/navigation";

const AuthForm = () => {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    // Native email field handles format checks; this guards empty values.
    if (!email || !password) {
      setError("Please enter email and password.");
      setIsPending(false);
      return;
    }

    try {
      await logQuickSignin(email, password);
      router.push("/predictors");
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
      setIsPending(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="lg" className="mt-6">
          Sign in to get started
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center font-display text-xl">
            Sign in to AgriVision
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className={`${bodyFont.className} space-y-5 py-4`}>
            <div className="space-y-2">
              <Label htmlFor="email">Your email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Your password"
                required
              />
            </div>
          </div>
          <Button
            type="submit"
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "Signing in…" : "Sign in"}
          </Button>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AuthForm;
