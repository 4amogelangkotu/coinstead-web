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

const MIN_PASSWORD = 8;
const EMAIL_TAKEN = "An account with this email already exists.";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const errors = useFormErrors({ name: "name", email: "email", password: "password" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const invalid = errors.report({
      name: name.trim() ? undefined : "Enter your name.",
      email: !email.trim()
        ? "Enter your email address."
        : !looksLikeEmail(email)
          ? "Enter an email address like name@example.com."
          : undefined,
      password: !password
        ? "Choose a password."
        : password.length < MIN_PASSWORD
          ? `Use at least ${MIN_PASSWORD} characters. This one has ${password.length}.`
          : undefined,
    });
    if (invalid) return;

    setSubmitting(true);
    try {
      await register(email, password, name);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        // The one error that belongs to a field: the email is taken.
        errors.report({ email: EMAIL_TAKEN });
      } else {
        errors.setFormError(
          err instanceof ApiClientError ? err.message : "Couldn't create your account. Check your connection and try again."
        );
      }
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
            <h1>Create an account</h1>
          </CardTitle>
          <CardDescription>Start tracking your budget</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                {...errors.fieldProps("name")}
                autoComplete="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  errors.clear("name");
                }}
              />
              <FieldError fieldId="name">{errors.fieldErrors.name}</FieldError>
            </div>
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
              <FieldError fieldId="email">
                {errors.fieldErrors.email}
                {errors.fieldErrors.email === EMAIL_TAKEN && (
                  <>
                    {" "}
                    <Link href="/login" className="underline">
                      Log in instead
                    </Link>
                  </>
                )}
              </FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                {...errors.fieldProps("password", errors.fieldErrors.password ? undefined : "password-hint")}
                type="password"
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  errors.clear("password");
                }}
              />
              {errors.fieldErrors.password ? (
                <FieldError fieldId="password">{errors.fieldErrors.password}</FieldError>
              ) : (
                <p id="password-hint" className="text-sm text-muted-foreground">
                  At least {MIN_PASSWORD} characters.
                </p>
              )}
            </div>
            <FormError>{errors.formError}</FormError>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Creating account..." : "Register"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="underline">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
