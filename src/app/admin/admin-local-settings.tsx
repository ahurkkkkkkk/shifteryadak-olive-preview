// Author: @mabae / ahura
"use client";

import { useEffect, useState } from "react";
import { Check, Database, Save } from "lucide-react";

export type LocalField = {
  key: string;
  label: string;
  help: string;
  kind?: "text" | "number" | "textarea" | "select" | "toggle";
  choices?: string[];
  suggested?: string;
  min?: number;
  max?: number;
  step?: number;
};

export default function AdminLocalSettings({
  storageKey,
  fields,
  saveLabel = "ذخیره تغییرات",
}: {
  storageKey: string;
  fields: LocalField[];
  saveLabel?: string;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, field.suggested ?? ""])),
  );
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let mounted = true;
    const pluginKey = storageKey.replace(/^shiftery[-_]/, "");
    const restoreLocalDraft = () => {
      try {
        const stored = window.localStorage.getItem(storageKey);
        if (stored && mounted) setValues((previous) => ({ ...previous, ...JSON.parse(stored) }));
      } catch {
        if (mounted) setSaved(false);
      }
    };
    const loadPersistedSettings = async () => {
      try {
        const params = new URLSearchParams({ section: storageKey, pluginKey });
        const response = await fetch(`/api/v1/admin/settings?${params.toString()}`, {
          cache: "no-store",
          credentials: "same-origin",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.settings || typeof result.settings !== "object") return restoreLocalDraft();
        if (mounted) {
          setValues((previous) => ({ ...previous, ...result.settings }));
          window.localStorage.setItem(storageKey, JSON.stringify(result.settings));
        }
      } catch {
        restoreLocalDraft();
      }
    };
    void loadPersistedSettings();
    return () => {
      mounted = false;
    };
  }, [storageKey]);

  function update(key: string, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
    setSaveError("");
  }

  async function save() {
    try {
      const response = await fetch("/api/v1/admin/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: storageKey,
          pluginKey: storageKey.replace(/^shiftery[-_]/, ""),
          settings: Object.fromEntries(fields.map((field) => [field.key, values[field.key] ?? ""])),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.saved !== true || result.persistedInPostgres !== true) {
        throw new Error(typeof result.message === "string" ? result.message : "سرور تغییرات را ذخیره نکرد");
      }
      window.localStorage.setItem(storageKey, JSON.stringify(values));
      setSaved(true);
      setSaveError("");
    } catch (error) {
      setSaved(false);
      setSaveError(error instanceof Error ? error.message : "ذخیره تنظیمات ناموفق بود");
    }
  }

  return (
    <section className="admin-card admin-local-form" aria-label="تنظیمات بخش">
      <header className="admin-card-head">
        <div>
          <h2>تنظیمات و پیکربندی</h2>
          <p>این فرم مقادیر را در پایگاه داده ثبت می‌کند. اعمال اجرایی فقط برای گزینه‌هایی فعال است که به سرویس مربوطه وصل شده باشند.</p>
        </div>
        <span className="admin-status green">
          <Database aria-hidden="true" size={14} /> ذخیره داده
        </span>
      </header>
      <form
        className="admin-local-form-body"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="admin-local-fields">
          {fields.map((field) => (
            <label className="admin-local-field" key={field.key}>
              <span className="admin-local-label">{field.label}</span>
              {field.kind === "textarea" ? (
                <textarea
                  value={values[field.key] ?? ""}
                  onChange={(event) => update(field.key, event.target.value)}
                  rows={3}
                />
              ) : field.kind === "select" ? (
                <select
                  value={values[field.key] ?? ""}
                  onChange={(event) => update(field.key, event.target.value)}
                >
                  <option value="">انتخاب کنید</option>
                  {(field.choices ?? []).map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.kind === "number" ? "number" : "text"}
                  min={field.kind === "number" ? field.min : undefined}
                  max={field.kind === "number" ? field.max : undefined}
                  step={field.kind === "number" ? field.step : undefined}
                  value={values[field.key] ?? ""}
                  onChange={(event) => update(field.key, event.target.value)}
                  placeholder="وارد کردن مقدار..."
                />
              )}
              <span className="admin-local-help">{field.help}</span>
            </label>
          ))}
        </div>
        <footer className="admin-local-form-footer">
          <span role="status" aria-live="polite">
              {saveError ? (
                <span className="admin-error">{saveError}</span>
              ) : saved ? (
              <>
                  <Check aria-hidden="true" /> در پایگاه داده ذخیره شد؛ این ذخیره به‌تنهایی تنظیمات runtime را تغییر نمی‌دهد.
              </>
            ) : (
              "پس از اعمال تغییرات، دکمه ذخیره را انتخاب کنید."
            )}
          </span>
          <button className="admin-button" type="submit">
            <Save aria-hidden="true" /> {saveLabel}
          </button>
        </footer>
      </form>
    </section>
  );
}
