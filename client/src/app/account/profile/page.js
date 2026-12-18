"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/lib/api";
import { profileFieldErrors, profileReturnPath, profileSaveEnabled } from "@/lib/profileSettings";

function ProfileSettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [draft, setDraft] = useState({ firstName: "", lastName: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const returnTo = profileReturnPath(searchParams?.toString() || "");

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    setDraft({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      phone: user.phone || "",
    });
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--coffee-brown-light)] border-t-[var(--lime-green)]" />
      </div>
    );
  }

  const fieldErrors = profileFieldErrors(draft);
  const canSave = profileSaveEnabled(user, draft);
  const inputClass = (field) =>
    `w-full rounded-lg border px-4 py-2 focus:outline-none focus:ring-2 ${
      fieldErrors[field]
        ? "border-red-500 focus:ring-red-500"
        : "border-gray-300 focus:border-[var(--lime-green)] focus:ring-[var(--lime-green)]"
    }`;

  const onChange = (field) => (event) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }));
    setError("");
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!canSave || saving) return;
    setSaving(true);
    setError("");
    try {
      const updated = await authApi.updateProfile(draft);
      localStorage.setItem("user", JSON.stringify(updated));
      window.dispatchEvent(new Event("auth-state-changed"));
      if (returnTo) {
        router.push(returnTo);
      }
    } catch (err) {
      setError(err.message || "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12">
      <form
        onSubmit={onSubmit}
        className="mx-auto w-full max-w-md rounded-lg bg-white p-6 shadow-md"
      >
        <h1 className="mb-2 text-2xl font-semibold text-[var(--coffee-brown)]">
          Profile Settings
        </h1>
        <p className="mb-6 text-sm text-gray-600">
          Update the name and phone number used for your orders.
        </p>

        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-medium text-[var(--coffee-brown)]">
            First Name
          </span>
          <input
            type="text"
            value={draft.firstName}
            onChange={onChange("firstName")}
            className={inputClass("firstName")}
          />
          {fieldErrors.firstName && (
            <span className="mt-1 block text-sm text-red-600">{fieldErrors.firstName}</span>
          )}
        </label>

        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-medium text-[var(--coffee-brown)]">
            Last Name
          </span>
          <input
            type="text"
            value={draft.lastName}
            onChange={onChange("lastName")}
            className={inputClass("lastName")}
          />
          {fieldErrors.lastName && (
            <span className="mt-1 block text-sm text-red-600">{fieldErrors.lastName}</span>
          )}
        </label>

        <label className="mb-4 block">
          <span className="mb-2 block text-sm font-medium text-[var(--coffee-brown)]">
            Phone
          </span>
          <input
            type="tel"
            value={draft.phone}
            onChange={onChange("phone")}
            className={inputClass("phone")}
          />
          {fieldErrors.phone && (
            <span className="mt-1 block text-sm text-red-600">{fieldErrors.phone}</span>
          )}
        </label>

        <label className="mb-6 block">
          <span className="mb-2 block text-sm font-medium text-[var(--coffee-brown)]">
            Email
          </span>
          <input
            type="email"
            value={user.email || ""}
            readOnly
            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-gray-600"
          />
          <span className="mt-1 block text-xs text-gray-500">
            Email can’t be changed. A new email needs a new account.
          </span>
        </label>

        {error && (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <p className="mb-3 text-sm text-gray-600">
          Saving updates the name and phone we use for your orders. We do not
          use this form for marketing.
        </p>
        <button
          type="submit"
          disabled={!canSave || saving}
          className="w-full rounded-full bg-[var(--lime-green-ink)] px-6 py-3 font-semibold text-white transition-colors hover:bg-[var(--lime-green-ink-dark)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
}

export default function ProfileSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--coffee-brown-light)] border-t-[var(--lime-green)]" />
        </div>
      }
    >
      <ProfileSettingsContent />
    </Suspense>
  );
}
