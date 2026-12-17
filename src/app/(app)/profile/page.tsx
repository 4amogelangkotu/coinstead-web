"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { useAuth } from "@/context/auth-context";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, FormError } from "@/components/ui/field-error";
import { requiredError, useFormErrors } from "@/lib/form-errors";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProfilePage() {
  const { user, updateUser, replaceToken, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);
  const nameErrors = useFormErrors({ name: "name" });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const passwordErrors = useFormErrors({ current: "current-password", next: "new-password", confirm: "confirm-password" });

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    if (nameErrors.report({ name: requiredError(name, "Enter your name.") })) return;
    setSavingName(true);
    try {
      const updated = await api.patch<User>("/users/me", { name: name.trim() });
      updateUser(updated);
      toast.success("Profile updated");
    } catch (err) {
      nameErrors.setFormError(
        err instanceof ApiClientError ? err.message : "Couldn't save your name. Check your connection and try again."
      );
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    const invalid = passwordErrors.report({
      current: currentPassword ? undefined : "Enter your current password.",
      next: !newPassword
        ? "Choose a new password."
        : newPassword.length < 8
          ? `Use at least 8 characters. This one has ${newPassword.length}.`
          : undefined,
      confirm: !confirmPassword
        ? "Enter the new password again."
        : confirmPassword !== newPassword
          ? "This doesn't match the new password."
          : undefined,
    });
    if (invalid) return;
    setChangingPassword(true);
    try {
      // Changing the password signs out every session; this tab carries on with the fresh token.
      const { token } = await api.post<{ token: string }>("/users/me/change-password", { currentPassword, newPassword });
      replaceToken(token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed. Other devices have been signed out.");
    } catch (err) {
      // 400: the current password is wrong.
      if (err instanceof ApiClientError && err.status === 400) passwordErrors.report({ current: `${err.message}.` });
      else
        passwordErrors.setFormError(
          err instanceof ApiClientError ? err.message : "Couldn't change your password. Check your connection and try again."
        );
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSignOutEverywhere() {
    setSigningOut(true);
    try {
      await api.post("/users/me/sign-out-everywhere");
      toast.success("Signed out on every device");
      logout();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to sign out everywhere");
      setSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Profile</h1>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Account details</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Email</Label>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Member since</Label>
            <p className="text-sm text-muted-foreground">{user?.createdAt ? formatDate(user.createdAt) : "-"}</p>
          </div>
          <form onSubmit={handleSaveName} noValidate className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <div className="flex gap-2">
              <Input
                {...nameErrors.fieldProps("name")}
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  nameErrors.clear("name");
                }}
                required
              />
              <Button type="submit" disabled={savingName || name.trim() === user?.name}>
                {savingName ? "Saving..." : "Save"}
              </Button>
            </div>
            <FieldError fieldId="name">{nameErrors.fieldErrors.name}</FieldError>
            <FormError>{nameErrors.formError}</FormError>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Choose a new password with at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                {...passwordErrors.fieldProps("current")}
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  passwordErrors.clear("current");
                }}
              />
              <FieldError fieldId="current-password">{passwordErrors.fieldErrors.current}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                {...passwordErrors.fieldProps("next")}
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  passwordErrors.clear("next");
                }}
              />
              <FieldError fieldId="new-password">{passwordErrors.fieldErrors.next}</FieldError>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                {...passwordErrors.fieldProps("confirm")}
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  passwordErrors.clear("confirm");
                }}
              />
              <FieldError fieldId="confirm-password">{passwordErrors.fieldErrors.confirm}</FieldError>
            </div>
            <FormError>{passwordErrors.formError}</FormError>
            <div>
              <Button type="submit" disabled={changingPassword}>
                {changingPassword ? "Changing..." : "Change password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>
            Signs you out on every browser and device, this one included. Use it if a device is lost or you signed in
            somewhere you shouldn&apos;t have. Changing your password does this too.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={handleSignOutEverywhere} disabled={signingOut}>
            {signingOut ? "Signing out..." : "Log out everywhere"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
