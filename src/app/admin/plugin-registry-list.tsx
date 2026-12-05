// Author: @mabae / ahura
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { pluginRegistry } from "@shiftery/contracts";

export default function PluginRegistryList() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("fa-IR");
    if (!q) return pluginRegistry;
      return pluginRegistry.filter((plugin) =>
      (plugin.title + " " + plugin.destination + " " + (plugin.description ?? "")).toLocaleLowerCase("fa-IR").includes(q),
    );
  }, [query]);

  return (
    <>
      <div className="admin-filter-row">
        <Search aria-hidden="true" />
        <input
          className="admin-settings-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجوی نام افزونه یا بخش مربوطه..."
          aria-label="جستجوی افزونه‌ها"
        />
      </div>
      <section className="admin-plugin-list" aria-label="فهرست افزونه‌ها">
        {results.length === 0 ? (
          <div className="empty-state">افزونه‌ای با این نام پیدا نشد.</div>
        ) : (
          results.map((plugin) => (
            <Link className="admin-plugin-row" key={plugin.key} href={plugin.destinationPath ?? ("/admin/plugins/" + plugin.key)}>
              <span className="admin-plugin-glyph" aria-hidden="true">
                ش
              </span>
              <span className="admin-plugin-copy">
                <strong>{plugin.title}</strong>
                <span>
                  {plugin.destination} · {plugin.description}
                </span>
              </span>
              <span
                className="admin-status blue"
              >
                {plugin.kind === "admin_module" ? "بخش مدیریت" : plugin.reviewStatus}
              </span>
            </Link>
          ))
        )}
      </section>
    </>
  );
}
