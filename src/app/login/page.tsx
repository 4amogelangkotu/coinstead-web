"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, FormError } from "@/components/ui/field-error";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/context/auth-context";
import { ApiClientError } from "@/lib/api-client";
import { looksLikeEmail, useFormErrors } from "@/lib/form-errors";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({ email: "email", password: "password" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      email: !email.trim()
        ? "Enter your email address."
        : !looksLikeEmail(email)
          ? "Enter an email address like name@example.com."
          : undefined,
      password: password ? undefined : "Enter your password.",
    });
    if (invalid) return;

    setSubmitting(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      errors.setFormError(err instanceof ApiClientError ? err.message : "Couldn't log in. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <BrandMark className="mb-2" />
          <CardTitle>
            <h1>Welcome back</h1>
          </CardTitle>
          <CardDescription>Log in to your budgeting dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                {...errors.fieldProps("email")}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  errors.clear("email");
                }}
              />
              <FieldError fieldId="email">{errors.fieldErrors.email}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                {...errors.fieldProps("password")}
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  errors.clear("password");
                }}
              />
              <FieldError fieldId="password">{errors.fieldErrors.password}</FieldError>
            </div>
            <FormError>{errors.formError}</FormError>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Logging in..." : "Log in"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link href="/register" className="underline">
              Register
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
