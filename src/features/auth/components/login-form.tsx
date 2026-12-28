"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { signInAction, type AuthActionState } from "@/actions/auth";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const initialState: AuthActionState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "";
  const [state, formAction, pending] = useActionState(signInAction, initialState);
  const { t } = useLanguage();

  return (
    <Card className="w-full max-w-md border-border/60 shadow-lg">
      <CardHeader className="text-center">
        <SicmunLogo size="lg" className="mx-auto mb-4 justify-center" />
        <CardTitle className="text-2xl">{t("auth.welcomeBack")}</CardTitle>
        <CardDescription>{t("auth.signInSubtitle")}</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
          {redirect ? <input type="hidden" name="redirect" value={redirect} /> : null}
          {redirect.startsWith("/register/school") ? (
            <div className="rounded-2xl border border-border/60 bg-muted/40 px-4 py-3 text-sm">
              <p className="font-medium text-foreground">
                {t("auth.continueAdvisor")}
              </p>
              <p className="mt-1 text-muted-foreground">
                {t("auth.continueAdvisorBody")}
              </p>
            </div>
          ) : null}
          {state.error && (
            <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {state.error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@school.edu"
              required
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? t("auth.signingIn") : t("auth.signIn")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("auth.noAccount")}{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">
              {t("auth.createOne")}
            </Link>
          </p>
          <p className="text-center text-sm text-muted-foreground">
            {t("auth.schoolAdvisor")}{" "}
            <Link
              href="/login?redirect=%2Fregister%2Fschool"
              className="font-medium text-primary hover:underline"
            >
              {t("auth.signInDelegation")}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
