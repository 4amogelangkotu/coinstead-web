"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { useAuth } from "@/context/auth-context";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProfilePage() {
  const { user, updateUser, replaceToken, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  async function handleSaveName(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingName(true);
    try {
      const updated = await api.patch<User>("/users/me", { name: name.trim() });
      updateUser(updated);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to update profile");
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords don't match");
      return;
    }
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
      toast.error(err instanceof ApiClientError ? err.message : "Failed to change password");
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
          <form onSubmit={handleSaveName} className="flex flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <div className="flex gap-2">
              <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Button type="submit" disabled={savingName || name.trim() === user?.name}>
                {savingName ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Choose a new password with at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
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
