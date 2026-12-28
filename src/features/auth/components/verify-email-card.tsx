"use client";

import Link from "next/link";
import { Mail } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function VerifyEmailCard() {
  const { t } = useLanguage();

  return (
    <Card className="w-full max-w-md border-border/60 shadow-lg">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
          <Mail className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">{t("auth.verifyTitle")}</CardTitle>
        <CardDescription>{t("auth.verifyBody")}</CardDescription>
      </CardHeader>
      <CardContent className="text-center text-sm text-muted-foreground">
        <p>
          {t("auth.verifySpam")}{" "}
          <a
            href="mailto:registration@example.com"
            className="text-primary hover:underline"
          >
            registration@example.com
          </a>
        </p>
      </CardContent>
      <CardFooter className="justify-center">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" asChild>
            <Link href="/login">{t("auth.backSignIn")}</Link>
          </Button>
          <Button asChild>
            <Link href="/login?redirect=%2Fregister%2Fschool">
              {t("auth.imAdvisor")}
            </Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
