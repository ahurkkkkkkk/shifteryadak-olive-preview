// Author: @mabae / ahura
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatPriceToman, toPersianDigits } from "@/lib/persian-format";
import { formatPublicOrderNumber } from "@/lib/order-number";
import AdminLocalSettings, { type LocalField } from "./admin-local-settings";
import ImportPreview from "./import-preview";
import { InteractiveAnalyticsStudio } from "./interactive-analytics";
import { DiscountCampaignStudio, OrderStageTemplatesPanel } from "./product-studio";
import { AhuraWorkerLiveConsole } from "./rust-live-ops-console";
import SearchSimulation from "./search-simulation";

const API_BASE =
  process.env.NEXT_PUBLIC_SHIFTERY_API_BASE_URL || "";

function Header({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="admin-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="admin-heading-actions">{action}</div>}
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-demo-notice" role="note">
      <span aria-hidden="true">ⓘ</span>
      <span>{children}</span>
    </div>
  );
}

export function OrderMessagesScreen() {
  return (
    <>
      <Header
        title="تنظیمات پویا متن ارسالی"
        description="قالب ایمیل و پیامک خودکار را برای هر مرحله سفارش مدیریت کنید"
      />
      <OrderStageTemplatesPanel />
    </>
  );
}

function WritableSectionRecordsStudio({
  section,
  title,
  subtitle,
  columns,
  newRecordTemplate,
}: {
  section: string;
  title: string;
  subtitle: string;
  columns: { key: string; label: string }[];
  newRecordTemplate: Record<string, string>;
}) {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [formState, setFormState] = useState<Record<string, string>>(newRecordTemplate);
  const [showAdd, setShowAdd] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const loadRecords = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/records/${encodeURIComponent(section)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.items)) setRows(json.items);
        setLoadError(false);
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    }
  }, [section]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/records/${encodeURIComponent(section)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message || "رکورد جدید با موفقیت ذخیره شد.");
        setShowAdd(false);
        setFormState(newRecordTemplate);
        await loadRecords();
      }
    } catch {
      setNotice("خطا در ذخیره رکورد.");
    }
  };

  const handleDeleteRecord = async (id: string) => {
    try {
      await fetch(
        `${API_BASE}/api/v1/admin/records/${encodeURIComponent(section)}/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      setRows((prev) => prev.filter((r) => String(r.id) !== id));
      setNotice("رکورد حذف شد.");
    } catch {
      // ignore
    }
  };

  return (
    <section className="admin-card">
      <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button
          type="button"
          className="admin-button"
          onClick={() => setShowAdd((v) => !v)}
        >
          {showAdd ? "بستن فرم" : "+ افزودن مورد جدید"}
        </button>
      </header>

      {notice ? (
        <div style={{ padding: "10px 16px" }}>
          <div
            className="admin-demo-notice"
            style={{
              margin: 0,
              background: "#ecfdf5",
              borderColor: "#6ee7b7",
              color: "#065f46",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{notice}</span>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setNotice(null)}
            >
              بستن
            </button>
          </div>
        </div>
      ) : null}

      {showAdd ? (
        <form className="admin-local-form-body" onSubmit={handleSaveRecord}>
          <div className="admin-local-fields">
            {columns.map((col) => (
              <label key={col.key} className="admin-local-field">
                <span className="admin-local-label">{col.label}</span>
                <input
                  required
                  value={formState[col.key] ?? ""}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, [col.key]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
          <div className="admin-local-form-footer">
            <button type="submit" className="admin-button">
              ثبت و ذخیره در سرور
            </button>
          </div>
        </form>
      ) : null}

      {loadError ? (
        <div className="admin-demo-notice" role="status">
          دریافت اطلاعات زنده این بخش از سرور انجام نشد. بعداً دوباره تلاش کنید.
        </div>
      ) : null}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const rowId = String(row.id ?? `row-${idx}`);
              return (
                <tr key={rowId}>
                  {columns.map((col) => (
                    <td key={col.key} style={{ whiteSpace: "normal" }}>
                      {String(row[col.key] ?? "-")}
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="admin-button secondary"
                      style={{ minHeight: "26px", padding: "3px 8px" }}
                      onClick={() => handleDeleteRecord(rowId)}
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && !loadError ? (
              <tr><td colSpan={columns.length + 1}>هنوز رکوردی در این بخش ثبت نشده است</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ContentScreen() {
  return (
    <>
      <Header
        title="برگه‌ها و نوشته‌ها"
        description="مدیریت برگه‌های فروشگاه، مقالات آموزشی مجله تخصصی موتورسیکلت و محتوای صفحات ثابت."
      />
      <WritableSectionRecordsStudio
        section="content"
        title="برگه‌ها و نوشته‌های منتشرشده سایت"
        subtitle="می‌توانید برگه یا مقاله آموزشی جدید ثبت کنید یا برگه‌های موجود را مدیریت نمایید"
        columns={[
          { key: "title", label: "عنوان برگه / مقاله" },
          { key: "kind", label: "نوع محتوا" },
          { key: "slug", label: "نامک (Slug)" },
          { key: "status", label: "وضعیت انتشار" },
        ]}
        newRecordTemplate={{
          title: "",
          kind: "مقاله مجله",
          slug: "",
          status: "منتشر شده",
        }}
      />
    </>
  );
}

export function MediaScreen() {
  return (
    <>
      <Header
        title="کتابخانه رسانه و نمایه جستجوی تصویری"
        description="مدیریت تصاویر محصولات، بنرها و پیوست‌های چندرسانه‌ای فروشگاه."
      />
      <div className="admin-card admin-info-card" style={{ marginBottom: "15px" }}>
        <h2>وضعیت فایل‌های رسانه و امضاهای بصری</h2>
        <p>
          وضعیت نمایه و فایل‌ها را در بخش جستجوی تصویری بررسی کنید. این فهرست فقط رسانه‌هایی را نشان می‌دهد که در مخزن مدیریتی ثبت شده‌اند.
        </p>
        <footer>
          <Link className="admin-button secondary" href="/admin/search">
            مدیریت نمایه تصاویر و جستجوی بصری
          </Link>
        </footer>
      </div>
      <WritableSectionRecordsStudio
        section="media"
        title="فایل‌های رسانه و بنرهای ثبت‌شده اخیر"
        subtitle="ثبت تصویر یا بنر جدید در کتابخانه رسانه فروشگاه"
        columns={[
          { key: "title", label: "عنوان رسانه" },
          { key: "url", label: "مسیر فایل (URL)" },
          { key: "kind", label: "فرمت" },
          { key: "status", label: "وضعیت" },
        ]}
        newRecordTemplate={{
          title: "",
          url: "/wp-content/uploads/",
          kind: "image/webp",
          status: "فعال",
        }}
      />
    </>
  );
}

export function TaxonomyScreen() {
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string; parent: string; count: number }>>([]);
  const [categoryLoad, setCategoryLoad] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/v1/catalog/categories`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("category read failed");
        const data = await response.json();
        if (!Array.isArray(data.items)) throw new Error("category response is invalid");
        if (mounted) {
          setCategories(data.items.map((item: Record<string, unknown>) => ({
            id: String(item.id ?? ""),
            name: String(item.name ?? ""),
            slug: String(item.slug ?? ""),
            parent: String(item.parent ?? "0"),
            count: Number(item.count ?? 0),
          })));
          setCategoryLoad("ready");
        }
      })
      .catch(() => { if (mounted) setCategoryLoad("error"); });
    return () => { mounted = false; };
  }, []);

  return (
    <>
      <Header
        title="دسته‌ها و برندها"
        description="دسته‌بندی زنده کاتالوگ فروشگاه از سرویس Rust خوانده می‌شود."
      />
      <div className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>دسته‌بندی‌های واقعی کاتالوگ</h2>
            <p>این فهرست مستقیم از کاتالوگ زنده خوانده می‌شود و در این پنل فعلاً فقط‌خواندنی است</p>
          </div>
          {categoryLoad === "ready" ? <span className="admin-status blue">{toPersianDigits(categories.length)} دسته</span> : null}
        </header>
        {categoryLoad === "loading" ? <p className="admin-demo-notice" role="status">در حال دریافت دسته‌ها از سرویس کاتالوگ…</p> : null}
        {categoryLoad === "error" ? <p className="admin-demo-notice" role="alert">دریافت دسته‌بندی‌های زنده انجام نشد</p> : null}
        {categoryLoad === "ready" ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>شناسه</th><th>نام دسته</th><th>نامک</th><th>دسته مادر</th><th>تعداد کالا</th></tr></thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>{toPersianDigits(category.id)}</td>
                    <td>{category.name || "-"}</td>
                    <td dir="ltr">{category.slug || "-"}</td>
                    <td>{category.parent === "0" ? "ریشه" : toPersianDigits(category.parent)}</td>
                    <td>{toPersianDigits(category.count)}</td>
                  </tr>
                ))}
                {categories.length === 0 ? <tr><td colSpan={5}>دسته‌ای در کاتالوگ ثبت نشده است</td></tr> : null}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
      <div className="admin-card">
        <header className="admin-card-head"><div><h2>برندها</h2><p>سرویس فعلی API فهرست برندهای کاتالوگ را ارائه نمی‌کند</p></div></header>
        <p className="admin-demo-notice" role="note">برای مدیریت برندها باید خواندن و ویرایش taxonomy برند در سرویس کاتالوگ پیاده‌سازی شود. این صفحه فعلاً برند نمونه نشان نمی‌دهد.</p>
      </div>
    </>
  );
}

type NotificationDeliveryState = {
  ok?: boolean;
  emailDelivery?: Array<Record<string, unknown>>;
  smsDelivery?: Array<Record<string, unknown>>;
  deliverySemantics?: { email?: string; sms?: string };
};

export function NotificationDeliveryLog() {
  const [data, setData] = useState<NotificationDeliveryState | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/v1/admin/notifications/deliveries`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("notification log read failed");
        const result = await response.json();
        if (mounted) setData(result);
      })
      .catch(() => { if (mounted) setError(true); });
    return () => { mounted = false; };
  }, []);

  const email = data?.emailDelivery ?? [];
  const sms = data?.smsDelivery ?? [];
  const renderRows = (items: Array<Record<string, unknown>>, keys: Array<[string, string]>) => items.map((item, index) => (
    <tr key={String(item.id ?? `${String(item.template ?? "row")}-${index}`)}>
      {keys.map(([key]) => <td key={key} style={{ whiteSpace: "normal" }}>{String(item[key] ?? "-")}</td>)}
    </tr>
  ));

  return (
    <section className="admin-card" style={{ marginBottom: 15 }}>
      <header className="admin-card-head">
        <div><h2>گزارش اعلان‌های سفارش</h2><p>فقط اعلان‌های مدیر فروشگاه؛ شماره‌ها به‌صورت پوشیده نمایش داده می‌شوند</p></div>
      </header>
      {error ? <p className="admin-demo-notice" role="alert">گزارش اعلان‌ها از سرویس دریافت نشد</p> : null}
      {!data && !error ? <p className="admin-demo-notice" role="status">در حال دریافت گزارش اعلان‌ها…</p> : null}
      {data ? <>
        <p className="admin-demo-notice" role="note">پذیرش SMTP یعنی سرور ایمیل پیام را گرفته است و رسیدن به صندوق ورودی را ثابت نمی‌کند. پذیرش پیامک توسط ارائه‌دهنده نیز رسیدن به گوشی را ثابت نمی‌کند.</p>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>موضوع ایمیل سفارش</th><th>وضعیت</th><th>گیرندگان</th><th>پذیرفته‌شده توسط SMTP</th><th>زمان ثبت</th></tr></thead>
            <tbody>{renderRows(email, [["subject", "موضوع"], ["status", "وضعیت"], ["recipientCount", "گیرندگان"], ["smtpAcceptedCount", "پذیرفته‌شده"], ["sentAt", "زمان"]])}{email.length === 0 ? <tr><td colSpan={5}>هنوز اعلان ایمیل سفارشی در گزارش ثبت نشده است</td></tr> : null}</tbody>
          </table>
        </div>
        <div className="admin-table-wrap" style={{ marginTop: 14 }}>
          <table className="admin-table">
            <thead><tr><th>شماره پوشیده</th><th>ارائه‌دهنده</th><th>الگو</th><th>وضعیت پذیرش</th><th>جزئیات</th><th>زمان ثبت</th></tr></thead>
            <tbody>{renderRows(sms, [["phoneMasked", "شماره"], ["provider", "ارائه‌دهنده"], ["template", "الگو"], ["status", "وضعیت"], ["detail", "جزئیات"], ["sentAt", "زمان"]])}{sms.length === 0 ? <tr><td colSpan={6}>هنوز رویداد پیامکی در گزارش ثبت نشده است</td></tr> : null}</tbody>
          </table>
        </div>
      </> : null}
    </section>
  );
}

// ============================================================================
// REAL MIGRATED CUSTOMERS, EMAIL DATABASE & BULK CAMPAIGN STUDIO (/admin/customers)
// ============================================================================

interface MigratedCustomerRecord {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  userLogin: string;
  role: string;
  city: string;
  registeredAt: string;
  lastOrderAt: string;
  loyaltyPoints: number;
  orderCount: number;
  totalSpentToman: number;
  notes?: string;
  addresses: {
    id?: string;
    title?: string;
    recipientName?: string;
    phone?: string;
    province?: string;
    city?: string;
    postalCode?: string;
    address?: string;
  }[];
  orders: {
    id: string;
    orderNumber?: string;
    status: string;
    totalToman: number;
    createdAt: string;
    items?: { name?: string; quantity?: number; unitPriceToman?: number }[];
  }[];
}

interface EmailStudioTemplate {
  id: string;
  title: string;
  subject: string;
  heading?: string;
  bodyHtml: string;
  kind?: string;
}

interface EmailMailingListRecord {
  id: string;
  name: string;
  description: string;
  customerIds: string[];
  emails: string[];
  createdAt: string;
  updatedAt: string;
}

interface EmailCampaignRecord {
  id: string;
  subject: string;
  bodyHtml: string;
  campaignType: string;
  offerCode: string | null;
  offerDiscountPercent: number | null;
  recipientCount: number;
  recipientsPreview: string[];
  listId: string | null;
  status: string;
  sentAt: string;
}

interface EmailSubscriberRecord {
  id?: string;
  email: string;
  fullName?: string;
  phone?: string;
  city?: string;
  source?: string;
  subscribedAt?: string;
}

export function CustomerScreen() {
  const [customers, setCustomers] = useState<MigratedCustomerRecord[]>([]);
  const [summary, setSummary] = useState<{
    totalRegisteredUsers: number;
    customersWithOrders: number;
    totalOrdersHistory: number;
    customersWithEmail?: number;
    totalEmailSubscribers?: number;
    mailingListsCount?: number;
    sentCampaignsCount?: number;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [q, setQ] = useState("");
  const [filterMode, setFilterMode] = useState("with_orders");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Selected customers for mailing lists / bulk email
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);

  // Customer Profile View & Full Edit State
  const [selectedCustomer, setSelectedCustomer] = useState<MigratedCustomerRecord | null>(null);
  const [editCustName, setEditCustName] = useState("");
  const [editCustPhone, setEditCustPhone] = useState("");
  const [editCustEmail, setEditCustEmail] = useState("");
  const [editCustCity, setEditCustCity] = useState("");
  const [editCustPostalCode, setEditCustPostalCode] = useState("");
  const [editCustAddress, setEditCustAddress] = useState("");
  const [editCustPoints, setEditCustPoints] = useState("0");
  const [editCustRole, setEditCustRole] = useState("customer");
  const [editCustNotes, setEditCustNotes] = useState("");
  const [savingCustomer, setSavingCustomer] = useState(false);

  // Create Customer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCity, setNewCity] = useState("تهران");
  const [newPostalCode, setNewPostalCode] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newPoints, setNewPoints] = useState("50");

  // Email Studio & Bulk Campaign State
  const [emailTab, setEmailTab] = useState<"customers" | "bulk_email" | "lists" | "subscribers">(
    "customers",
  );
  const [emailTemplates, setEmailTemplates] = useState<EmailStudioTemplate[]>([]);
  const [mailingLists, setMailingLists] = useState<EmailMailingListRecord[]>([]);
  const [sentCampaigns, setSentCampaigns] = useState<EmailCampaignRecord[]>([]);
  const [subscribers, setSubscribers] = useState<EmailSubscriberRecord[]>([]);
  const [smtpInfo, setSmtpInfo] = useState<{
    fromEmail?: string;
    fromName?: string;
    unsubscribeHeader?: string;
  } | null>(null);

  // Direct / Bulk Email Composer State
  const [mailTargetMode, setMailTargetMode] = useState<
    "single" | "selected" | "list" | "all_subscribers"
  >("all_subscribers");
  const [mailSingleCustomer, setMailSingleCustomer] = useState<MigratedCustomerRecord | null>(null);
  const [mailListId, setMailListId] = useState("");
  const [mailCampaignType, setMailCampaignType] = useState<"offer" | "newsletter" | "direct">(
    "offer",
  );
  const [mailSubject, setMailSubject] = useState(
    "پیشنهاد ویژه و کد تخفیف اختصاصی فروشگاه شیفتر یدک",
  );
  const [mailBody, setMailBody] = useState(
    "<p>مشتری گرامی شیفتر یدک،</p><p>از همراهی شما سپاسگزاریم. برای خرید بعدی قطعات موتورسیکلت می‌توانید از پیشنهاد ویژه و کد تخفیف اختصاصی زیر استفاده نمایید:</p>",
  );
  const [mailOfferCode, setMailOfferCode] = useState("OFFER15");
  const [mailOfferPercent, setMailOfferPercent] = useState("15");
  const [sendingMail, setSendingMail] = useState(false);

  // Mailing List Builder Form State
  const [newListId, setNewListId] = useState("");
  const [newListName, setNewListName] = useState("");
  const [newListDesc, setNewListDesc] = useState("");
  const [newListEmailsText, setNewListEmailsText] = useState("");
  const [savingList, setSavingList] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "30",
        filter: filterMode,
      });
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`${API_BASE}/api/v1/admin/customers?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setCustomers(Array.isArray(json.items) ? json.items : []);
        if (json.summary) setSummary(json.summary);
        if (json.pagination) {
          setTotalPages(json.pagination.totalPages || 1);
          setTotalFiltered(json.pagination.totalFiltered || 0);
        }
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [page, q, filterMode]);

  const loadEmailStudio = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/emails/studio`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setEmailTemplates(Array.isArray(json.templates) ? json.templates : []);
        setMailingLists(
          Array.isArray(json.lists)
            ? json.lists
            : Array.isArray(json.mailingLists)
              ? json.mailingLists
              : [],
        );
        setSentCampaigns(
          Array.isArray(json.campaigns)
            ? json.campaigns
            : Array.isArray(json.sentCampaigns)
              ? json.sentCampaigns
              : [],
        );
        setSubscribers(Array.isArray(json.subscribers) ? json.subscribers : []);
        if (json.smtpConfig) setSmtpInfo(json.smtpConfig);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
    void loadEmailStudio();
  }, [loadCustomers, loadEmailStudio]);

  const openCustomerModal = (c: MigratedCustomerRecord) => {
    setSelectedCustomer(c);
    setEditCustName(c.fullName || "");
    setEditCustPhone(c.phone || "");
    setEditCustEmail(c.email || "");
    setEditCustCity(c.city || "تهران");
    const firstAddr = c.addresses && c.addresses.length > 0 ? c.addresses[0] : undefined;
    setEditCustPostalCode(firstAddr?.postalCode || "");
    setEditCustAddress(firstAddr?.address || "");
    setEditCustPoints(String(c.loyaltyPoints || 0));
    setEditCustRole(c.role || "customer");
    setEditCustNotes(c.notes || "");
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setSavingCustomer(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/customers/${encodeURIComponent(selectedCustomer.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: editCustName,
            phone: editCustPhone,
            email: editCustEmail,
            city: editCustCity,
            postalCode: editCustPostalCode,
            address: editCustAddress,
            loyaltyPoints: Number(editCustPoints) || 0,
            role: editCustRole,
            notes: editCustNotes,
          }),
        },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        if (json.customer) setSelectedCustomer(json.customer);
        await loadCustomers();
        await loadEmailStudio();
      } else {
        setNotice(json.message || "خطا در ویرایش اطلاعات مشتری.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName,
          phone: newPhone,
          email: newEmail,
          city: newCity,
          postalCode: newPostalCode,
          address: newAddress,
          loyaltyPoints: Number(newPoints) || 25,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setShowAddModal(false);
        setNewName("");
        setNewPhone("");
        setNewEmail("");
        setNewPostalCode("");
        setNewAddress("");
        await loadCustomers();
        await loadEmailStudio();
      }
    } catch {
      setNotice("خطا در ثبت مشتری.");
    }
  };

  const openDirectEmailForCustomer = (c: MigratedCustomerRecord) => {
    setMailSingleCustomer(c);
    setMailTargetMode("single");
    setMailCampaignType("offer");
    setMailSubject(`پیشنهاد ویژه اختصاصی برای ${c.fullName} از شیفتر یدک`);
    setMailBody(
      `<p>سلام <strong>${c.fullName}</strong> عزیز،</p><p>از همراهی شما با فروشگاه اینترنتی شیفتر یدک سپاسگزاریم. برای سفارش بعدی شما کد تخفیف اختصاصی زیر فعال شده است:</p>`,
    );
    setEmailTab("bulk_email");
  };

  const handleApplyTemplate = (tpl: EmailStudioTemplate) => {
    setMailSubject(tpl.subject);
    setMailBody(tpl.bodyHtml);
  };

  const handleSendEmailCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingMail(true);
    try {
      const payload: Record<string, unknown> = {
        subject: mailSubject,
        bodyHtml: mailBody,
        campaignType: mailCampaignType,
        offerCode:
          mailCampaignType === "offer" && mailOfferCode.trim()
            ? mailOfferCode.trim().toUpperCase()
            : undefined,
        offerDiscountPercent:
          mailCampaignType === "offer" && Number(mailOfferPercent) > 0
            ? Number(mailOfferPercent)
            : undefined,
      };

      if (mailTargetMode === "single" && mailSingleCustomer) {
        payload.customerIds = [mailSingleCustomer.id];
        if (mailSingleCustomer.email) payload.emails = [mailSingleCustomer.email];
      } else if (mailTargetMode === "selected") {
        payload.customerIds = selectedCustomerIds;
      } else if (mailTargetMode === "list") {
        payload.listId = mailListId;
      } else {
        payload.sendToAllSubscribers = true;
      }

      const res = await fetch(`${API_BASE}/api/v1/admin/emails/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        await loadEmailStudio();
      } else {
        setNotice(json.message || "خطا در ارسال ایمیل.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور ایمیل.");
    } finally {
      setSendingMail(false);
    }
  };

  const handleSaveMailingList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) {
      setNotice("لطفا نام لیست مخاطبان را وارد کنید.");
      return;
    }
    setSavingList(true);
    try {
      const parsedEmails = newListEmailsText
        .split(/[\s,،;\n]+/)
        .map((s) => s.trim())
        .filter((s) => s.includes("@"));
      const res = await fetch(`${API_BASE}/api/v1/admin/emails/lists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newListId || undefined,
          name: newListName.trim(),
          description: newListDesc.trim(),
          customerIds: selectedCustomerIds,
          emails: parsedEmails,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setNewListId("");
        setNewListName("");
        setNewListDesc("");
        setNewListEmailsText("");
        await loadEmailStudio();
      } else {
        setNotice(json.message || "خطا در ذخیره لیست ایمیل.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    } finally {
      setSavingList(false);
    }
  };

  const handleDeleteMailingList = async (id: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/emails/lists/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        await loadEmailStudio();
      }
    } catch {
      setNotice("خطا در حذف لیست ایمیل.");
    }
  };

  const toggleSelectAllCustomers = () => {
    if (selectedCustomerIds.length === customers.length) {
      setSelectedCustomerIds([]);
    } else {
      setSelectedCustomerIds(customers.map((c) => c.id));
    }
  };

  const toggleSelectOneCustomer = (id: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="admin-stack">
      <Header
        title="مشتریان، سوابق خرید، بانک ایمیل و استودیو ارسال همگانی و پیشنهادات ویژه"
        description="مدیریت کامل اطلاعات ۴٬۰۲۵ مشتری، ۸۵۳ ایمیل منتقل‌شده از دیتابیس وردپرس/پارس‌کالا، ساخت لیست مخاطبان و ارسال ایمیل‌های تکی، پیشنهادی و ارسال همگانی."
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="admin-button"
              onClick={() => setShowAddModal(true)}
            >
              + ثبت مشتری جدید
            </button>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setEmailTab("bulk_email")}
            >
              ارسال ایمیل همگانی / پیشنهاد ویژه
            </button>
          </div>
        }
      />

      {summary ? (
        <section className="admin-kpis">
          <div className="admin-kpi">
            <div className="admin-kpi-top">کل کاربران ثبت‌نامی منتقل‌شده</div>
            <div className="admin-kpi-value">
              {toPersianDigits(summary.totalRegisteredUsers.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">
              {toPersianDigits(summary.customersWithOrders.toLocaleString("en-US"))} مشتری دارای خرید قطعی
            </div>
          </div>
          <div className="admin-kpi">
            <div className="admin-kpi-top">بانک ایمیل‌های منتقل‌شده مشتریان و خبرنامه</div>
            <div className="admin-kpi-value" style={{ color: "#1d4ed8" }}>
              {toPersianDigits(
                (summary.totalEmailSubscribers || subscribers.length || 853).toLocaleString(
                  "en-US",
                ),
              )}
            </div>
            <div className="admin-kpi-foot">
              متصل به {smtpInfo?.fromEmail || "info@shifteryadak.com"}
            </div>
          </div>
          <div className="admin-kpi">
            <div className="admin-kpi-top">کل سفارش‌های متصل به پروفایل‌ها</div>
            <div className="admin-kpi-value" style={{ color: "#059669" }}>
              {toPersianDigits(summary.totalOrdersHistory.toLocaleString("en-US"))}
            </div>
            <div className="admin-kpi-foot">سوابق کامل خرید قطعات</div>
          </div>
          <div className="admin-kpi">
            <div className="admin-kpi-top">لیست‌های مخاطبان و کمپین‌های ایمیل</div>
            <div className="admin-kpi-value">
              {toPersianDigits(mailingLists.length)} لیست ·{" "}
              {toPersianDigits(sentCampaigns.length)} ارسال
            </div>
            <div className="admin-kpi-foot">
              {toPersianDigits(emailTemplates.length)} قالب ایمیل وردپرس/پارس‌کالا فعال
            </div>
          </div>
        </section>
      ) : null}

      {notice ? (
        <div
          className="admin-demo-notice"
          style={{
            background: "#ecfdf5",
            borderColor: "#6ee7b7",
            color: "#065f46",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            className="admin-button secondary"
            onClick={() => setNotice(null)}
          >
            بستن
          </button>
        </div>
      ) : null}

      {/* Mode Switch Tabs */}
      <div className="admin-pill-tabs">
        <button
          type="button"
          className="admin-pill-tab"
          data-active={emailTab === "customers" ? "true" : "false"}
          onClick={() => setEmailTab("customers")}
        >
          مدیریت مشتریان و پرونده خرید ({toPersianDigits(totalFiltered.toLocaleString("en-US"))})
        </button>
        <button
          type="button"
          className="admin-pill-tab"
          data-active={emailTab === "bulk_email" ? "true" : "false"}
          onClick={() => setEmailTab("bulk_email")}
        >
          ارسال ایمیل پیشنهاد ویژه و ارسال همگانی (Bulk & Offer Mailer)
        </button>
        <button
          type="button"
          className="admin-pill-tab"
          data-active={emailTab === "lists" ? "true" : "false"}
          onClick={() => setEmailTab("lists")}
        >
          ساخت و مدیریت لیست‌های مخاطبان ({toPersianDigits(mailingLists.length)} لیست)
        </button>
        <button
          type="button"
          className="admin-pill-tab"
          data-active={emailTab === "subscribers" ? "true" : "false"}
          onClick={() => setEmailTab("subscribers")}
        >
          بانک کامل ایمیل‌های منتقل‌شده ({toPersianDigits(subscribers.length)} ایمیل)
        </button>
      </div>

      {/* TAB 2: BULK EMAIL & SPECIAL OFFER SENDER */}
      {emailTab === "bulk_email" ? (
        <section className="admin-card">
          <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "8px" }}>
            <div>
              <h2>
                استودیو ارسال ایمیل (تکی، لیست سفارشی، پیشنهاد ویژه تخفیف و ارسال همگانی)
              </h2>
              <p>
                فرستنده رسمی: {smtpInfo?.fromName || "فروشگاه شیفتر یدک"} &lt;
                {smtpInfo?.fromEmail || "info@shifteryadak.com"}&gt; | پشتیبانی از قالب‌های اصلی وردپرس و کد تخفیف خودکار
              </p>
            </div>
          </header>
          <div className="admin-card-body" style={{ display: "grid", gap: "16px" }}>
            {/* Quick Load Migrated WordPress/WooCommerce/ParSkala Templates */}
            <div>
              <strong style={{ fontSize: "11px", display: "block", marginBottom: "6px" }}>
                بارگذاری سریع قالب‌های ایمیل منتقل‌شده از دیتابیس وردپرس و پارس‌کالا:
              </strong>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {emailTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="admin-button secondary"
                    style={{ minHeight: "30px", padding: "4px 10px" }}
                    onClick={() => handleApplyTemplate(tpl)}
                  >
                    قالب: {tpl.title}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSendEmailCampaign}
              style={{
                padding: "14px",
                borderRadius: "12px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                display: "grid",
                gap: "12px",
              }}
            >
              <div className="admin-local-fields">
                <label className="admin-local-field">
                  <span className="admin-local-label">گیرندگان ایمیل</span>
                  <select
                    value={mailTargetMode}
                    onChange={(e) =>
                      setMailTargetMode(
                        e.target.value as "single" | "selected" | "list" | "all_subscribers",
                      )
                    }
                  >
                    <option value="all_subscribers">
                      ارسال همگانی به کل بانک ایمیل مشتریان و خبرنامه (
                      {toPersianDigits(subscribers.length)} ایمیل)
                    </option>
                    <option value="list">ارسال به یک لیست مخاطبان ذخیره‌شده</option>
                    <option value="selected">
                      ارسال به مشتریان تیک‌خورده در جدول (
                      {toPersianDigits(selectedCustomerIds.length)} مشتری)
                    </option>
                    {mailSingleCustomer ? (
                      <option value="single">
                        ارسال مستقیم به {mailSingleCustomer.fullName} (
                        {mailSingleCustomer.email || mailSingleCustomer.phone})
                      </option>
                    ) : null}
                  </select>
                </label>

                {mailTargetMode === "list" ? (
                  <label className="admin-local-field">
                    <span className="admin-local-label">انتخاب لیست مخاطبان</span>
                    <select
                      value={mailListId}
                      onChange={(e) => setMailListId(e.target.value)}
                    >
                      <option value="">-- یک لیست انتخاب کنید --</option>
                      {mailingLists.map((ml) => (
                        <option key={ml.id} value={ml.id}>
                          {ml.name} ({toPersianDigits(ml.emails.length)} ایمیل /{" "}
                          {toPersianDigits(ml.customerIds.length)} مشتری)
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="admin-local-field">
                    <span className="admin-local-label">نوع ایمیل ارسالی</span>
                    <select
                      value={mailCampaignType}
                      onChange={(e) =>
                        setMailCampaignType(
                          e.target.value as "offer" | "newsletter" | "direct",
                        )
                      }
                    >
                      <option value="offer">
                        ایمیل پیشنهاد ویژه به همراه کد تخفیف خودکار (Offer Mail)
                      </option>
                      <option value="newsletter">اطلاعیه و ارسال همگانی عمومی</option>
                      <option value="direct">پیام مستقیم به مشتری</option>
                    </select>
                  </label>
                )}

                {mailCampaignType === "offer" ? (
                  <>
                    <label className="admin-local-field">
                      <span className="admin-local-label">
                        کد تخفیف ضمیمه‌شده در ایمیل (ایجاد خودکار در سیستم تخفیف)
                      </span>
                      <input
                        style={{ direction: "ltr", textTransform: "uppercase" }}
                        placeholder="OFFER20"
                        value={mailOfferCode}
                        onChange={(e) => setMailOfferCode(e.target.value.toUpperCase())}
                      />
                    </label>
                    <label className="admin-local-field">
                      <span className="admin-local-label">
                        درصد تخفیف کد پیشنهادی (%)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={85}
                        style={{ direction: "ltr" }}
                        value={mailOfferPercent}
                        onChange={(e) => setMailOfferPercent(e.target.value)}
                      />
                    </label>
                  </>
                ) : null}
              </div>

              <label className="admin-local-field">
                <span className="admin-local-label">موضوع ایمیل (Subject)</span>
                <input
                  required
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                />
              </label>

              <label className="admin-local-field">
                <span className="admin-local-label">متن کامل ایمیل (پشتیبانی از HTML و متن فارسی)</span>
                <textarea
                  required
                  style={{ minHeight: "120px" }}
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                />
              </label>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="submit"
                  className="admin-button"
                  disabled={sendingMail}
                >
                  {sendingMail
                    ? "در حال ارسال ایمیل..."
                    : "ارسال فوری ایمیل و ثبت در تاریخچه"}
                </button>
              </div>
            </form>

            {/* Sent Email Campaigns Log */}
            <div>
              <strong style={{ fontSize: "11px", display: "block", marginBottom: "8px" }}>
                تاریخچه ایمیل‌ها و کمپین‌های ارسال‌شده ({toPersianDigits(sentCampaigns.length)}{" "}
                مورد)
              </strong>
              {sentCampaigns.length === 0 ? (
                <div style={{ fontSize: "10px", color: "#64748b" }}>
                  هنوز کمپین ایمیلی ثبت نشده است.
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>شناسه</th>
                        <th>موضوع ایمیل</th>
                        <th>نوع ارسال</th>
                        <th>کد تخفیف پیشنهادی</th>
                        <th>تعداد گیرنده</th>
                        <th>وضعیت</th>
                        <th>زمان ارسال</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sentCampaigns.map((camp) => (
                        <tr key={camp.id}>
                          <td className="admin-order-id">{camp.id}</td>
                          <td>
                            <strong>{camp.subject}</strong>
                          </td>
                          <td>
                            {camp.campaignType === "offer"
                              ? "پیشنهاد ویژه تخفیف"
                              : camp.campaignType === "direct"
                                ? "ایمیل مستقیم"
                                : "ارسال همگانی"}
                          </td>
                          <td>
                            {camp.offerCode ? (
                              <span className="admin-discount-badge">
                                {camp.offerCode} (٪
                                {toPersianDigits(camp.offerDiscountPercent || 0)})
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td>{toPersianDigits(camp.recipientCount)} ایمیل</td>
                          <td>
                            <span className="admin-status blue">{camp.status}</span>
                          </td>
                          <td style={{ direction: "ltr" }}>
                            {toPersianDigits(camp.sentAt.slice(0, 16).replace("T", " "))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 3: MAILING LIST BUILDER */}
      {emailTab === "lists" ? (
        <section className="admin-card">
          <header className="admin-card-head">
            <div>
              <h2>ساخت و مدیریت لیست‌های مخاطبان برای ارسال همگانی و پیشنهادات ویژه</h2>
              <p>
                مشتریان مورد نظر را از جدول مشتریان تیک بزنید یا آدرس‌های ایمیل را وارد کنید تا لیست ارسال اختصاصی ساخته شود
              </p>
            </div>
          </header>
          <div className="admin-card-body" style={{ display: "grid", gap: "16px" }}>
            <form
              onSubmit={handleSaveMailingList}
              style={{
                padding: "14px",
                borderRadius: "12px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                display: "grid",
                gap: "12px",
              }}
            >
              <div className="admin-local-fields">
                <label className="admin-local-field">
                  <span className="admin-local-label">نام لیست ارسال همگانی</span>
                  <input
                    required
                    placeholder="مثال: مشتریان وفادار هوندا کلیک یا لیست پیشنهاد ویژه زمستان"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">توضیح لیست</span>
                  <input
                    placeholder="توضیح کوتاه درباره مخاطبان این لیست"
                    value={newListDesc}
                    onChange={(e) => setNewListDesc(e.target.value)}
                  />
                </label>
              </div>

              <label className="admin-local-field">
                <span className="admin-local-label">
                  آدرس‌های ایمیل اضافه (جداشده با کاما یا خط جدید) | به علاوه{" "}
                  {toPersianDigits(selectedCustomerIds.length)} مشتری تیک‌خورده در جدول
                </span>
                <textarea
                  style={{ direction: "ltr" }}
                  placeholder="user1@gmail.com, user2@yahoo.com..."
                  value={newListEmailsText}
                  onChange={(e) => setNewListEmailsText(e.target.value)}
                />
              </label>

              <div>
                <button type="submit" className="admin-button" disabled={savingList}>
                  {savingList ? "در حال ذخیره لیست..." : "ذخیره لیست مخاطبان"}
                </button>
              </div>
            </form>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>نام لیست</th>
                    <th>توضیحات</th>
                    <th>تعداد مشتریان</th>
                    <th>تعداد ایمیل‌ها</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {mailingLists.map((ml) => (
                    <tr key={ml.id}>
                      <td>
                        <strong>{ml.name}</strong>
                      </td>
                      <td>{ml.description || "-"}</td>
                      <td>{toPersianDigits(ml.customerIds.length)} نفر</td>
                      <td>{toPersianDigits(ml.emails.length)} ایمیل</td>
                      <td>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="admin-button"
                            style={{ minHeight: "26px", padding: "3px 8px" }}
                            onClick={() => {
                              setMailTargetMode("list");
                              setMailListId(ml.id);
                              setEmailTab("bulk_email");
                            }}
                          >
                            ارسال ایمیل به این لیست
                          </button>
                          <button
                            type="button"
                            className="admin-mini-pic-btn danger"
                            onClick={() => void handleDeleteMailingList(ml.id)}
                          >
                            حذف لیست
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 4: MIGRATED SUBSCRIBERS & EMAIL DATABASE */}
      {emailTab === "subscribers" ? (
        <section className="admin-card">
          <header className="admin-card-head">
            <div>
              <h2>
                بانک ایمیل‌های منتقل‌شده مشتریان و اعضای خبرنامه (
                {toPersianDigits(subscribers.length)} ایمیل واقعی)
              </h2>
              <p>
                منتقل‌شده خط به خط از جداول wp_users و wp_usermeta و فرم خبرنامه فوتر پارس‌کالا
              </p>
            </div>
          </header>
          <div className="admin-card-body">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ردیف / شناسه</th>
                    <th>آدرس ایمیل</th>
                    <th>نام مشتری</th>
                    <th>موبایل</th>
                    <th>شهر</th>
                    <th>منبع ثبت</th>
                  </tr>
                </thead>
                <tbody>
                  {subscribers.slice(0, 120).map((sub, idx) => (
                    <tr key={`${sub.email}-${idx}`}>
                      <td>{toPersianDigits(sub.id || String(idx + 1))}</td>
                      <td style={{ direction: "ltr", textAlign: "right", fontWeight: 700 }}>
                        {sub.email}
                      </td>
                      <td>{sub.fullName || "-"}</td>
                      <td style={{ direction: "ltr", textAlign: "right" }}>
                        {toPersianDigits(sub.phone || "-")}
                      </td>
                      <td>{sub.city || "-"}</td>
                      <td>
                        <span className="admin-source-badge cookma">
                          {sub.source || "wp_users"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 1: CUSTOMERS TABLE & FULL PROFILE MANAGEMENT */}
      <section className="admin-card">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2>
              فهرست مشتریان واقعی، اطلاعات تماس، ایمیل و سوابق خرید (
              {toPersianDigits(totalFiltered.toLocaleString("en-US"))} کاربر)
            </h2>
            <p>
              ویرایش کامل مشخصات هر مشتری، ارسال ایمیل مستقیم یا پیشنهاد ویژه، و انتخاب گروهی مشتریان برای ساخت لیست ارسال همگانی
            </p>
          </div>
          {selectedCustomerIds.length > 0 ? (
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="admin-button"
                onClick={() => {
                  setMailTargetMode("selected");
                  setEmailTab("bulk_email");
                }}
              >
                ارسال ایمیل همگانی به {toPersianDigits(selectedCustomerIds.length)} مشتری انتخاب‌شده
              </button>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setEmailTab("lists")}
              >
                ذخیره در لیست مخاطبان جدید
              </button>
            </div>
          ) : null}
        </header>

        <div className="admin-card-body">
          <div className="admin-search-filter-grid">
            <input
              type="search"
              className="admin-settings-search"
              placeholder="جستجو با نام مشتری، شماره موبایل (09...)، ایمیل، شهر یا شناسه..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="admin-settings-search"
              value={filterMode}
              onChange={(e) => {
                setFilterMode(e.target.value);
                setPage(1);
              }}
            >
              <option value="with_orders">مشتریان دارای خرید ثبت‌شده</option>
              <option value="with_email">مشتریان دارای آدرس ایمیل ثبت‌شده</option>
              <option value="high_value">مشتریان ویژه (خرید بالای ۵ میلیون تومان)</option>
              <option value="all">همه ۴٬۰۲۵ کاربر ثبت‌نامی</option>
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: "32px" }}>
                    <input
                      type="checkbox"
                      checked={
                        customers.length > 0 &&
                        selectedCustomerIds.length === customers.length
                      }
                      onChange={toggleSelectAllCustomers}
                      aria-label="انتخاب همه مشتریان این صفحه"
                    />
                  </th>
                  <th>شناسه</th>
                  <th>نام و نام خانوادگی</th>
                  <th>موبایل و ایمیل</th>
                  <th>شهر</th>
                  <th>تعداد خرید</th>
                  <th>مجموع مبلغ خرید</th>
                  <th>امتیاز</th>
                  <th>عملیات مدیریت و ایمیل</th>
                </tr>
              </thead>
              <tbody>
                {loading && customers.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "24px" }}>
                      در حال بارگذاری مشتریان واقعی...
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedCustomerIds.includes(c.id)}
                          onChange={() => toggleSelectOneCustomer(c.id)}
                          aria-label={`انتخاب ${c.fullName}`}
                        />
                      </td>
                      <td className="admin-order-id">#{c.id}</td>
                      <td>
                        <strong>{c.fullName}</strong>
                      </td>
                      <td>
                        <div style={{ direction: "ltr", textAlign: "right", fontWeight: 700 }}>
                          {toPersianDigits(c.phone)}
                        </div>
                        {c.email ? (
                          <div
                            style={{
                              direction: "ltr",
                              textAlign: "right",
                              fontSize: "9px",
                              color: "#1d4ed8",
                            }}
                          >
                            {c.email}
                          </div>
                        ) : null}
                      </td>
                      <td>{c.city}</td>
                      <td>
                        <span className="admin-status blue">
                          {toPersianDigits(c.orderCount)} سفارش
                        </span>
                      </td>
                      <td>
                        <strong>{formatPriceToman(c.totalSpentToman)}</strong>
                      </td>
                      <td>{toPersianDigits(c.loyaltyPoints)} امتیاز</td>
                      <td>
                        <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="admin-button"
                            style={{ minHeight: "28px", padding: "4px 9px" }}
                            onClick={() => openCustomerModal(c)}
                          >
                            ویرایش اطلاعات و خریدها
                          </button>
                          <button
                            type="button"
                            className="admin-button secondary"
                            style={{ minHeight: "28px", padding: "4px 9px" }}
                            onClick={() => openDirectEmailForCustomer(c)}
                          >
                            ارسال ایمیل / پیشنهاد ویژه
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "14px",
              paddingTop: "12px",
              borderTop: "1px solid #edf0f5",
            }}
          >
            <button
              type="button"
              className="admin-button secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              صفحه قبلی
            </button>
            <span style={{ fontSize: "11px", color: "#475467" }}>
              صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)}
            </span>
            <button
              type="button"
              className="admin-button secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              صفحه بعدی
            </button>
          </div>
        </div>
      </section>

      {/* Customer Profile Editor, Purchase History & Addresses Modal */}
      {selectedCustomer ? (
        <div
          className="admin-studio-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`پرونده مشتری ${selectedCustomer.fullName}`}
        >
          <div className="admin-studio-modal">
            <header className="admin-card-head" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div>
                <h2>
                  مدیریت کامل اطلاعات و پرونده مشتری: {selectedCustomer.fullName} (#
                  {selectedCustomer.id})
                </h2>
                <p>
                  موبایل: {toPersianDigits(selectedCustomer.phone)} · ایمیل:{" "}
                  {selectedCustomer.email || "-"} · مجموع خرید:{" "}
                  {formatPriceToman(selectedCustomer.totalSpentToman)} از{" "}
                  {toPersianDigits(selectedCustomer.orderCount)} سفارش
                </p>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="admin-button secondary"
                  onClick={() => {
                    const c = selectedCustomer;
                    setSelectedCustomer(null);
                    openDirectEmailForCustomer(c);
                  }}
                >
                  ارسال ایمیل پیشنهاد ویژه به این مشتری
                </button>
                <button
                  type="button"
                  className="admin-button secondary"
                  onClick={() => setSelectedCustomer(null)}
                >
                  بستن ✕
                </button>
              </div>
            </header>

            <div className="admin-card-body" style={{ display: "grid", gap: "16px" }}>
              {/* Editable Customer Data Form */}
              <form
                onSubmit={handleSaveCustomerEdit}
                style={{
                  padding: "14px",
                  borderRadius: "12px",
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                }}
              >
                <strong style={{ fontSize: "12px", display: "block", marginBottom: "10px" }}>
                  ویرایش اطلاعات هویتی، تماس، ایمیل و نشانی مشتری
                </strong>
                <div className="admin-local-fields">
                  <label className="admin-local-field">
                    <span className="admin-local-label">نام و نام خانوادگی</span>
                    <input
                      required
                      value={editCustName}
                      onChange={(e) => setEditCustName(e.target.value)}
                    />
                  </label>
                  <label className="admin-local-field">
                    <span className="admin-local-label">شماره موبایل</span>
                    <input
                      required
                      style={{ direction: "ltr" }}
                      value={editCustPhone}
                      onChange={(e) => setEditCustPhone(e.target.value)}
                    />
                  </label>
                  <label className="admin-local-field">
                    <span className="admin-local-label">آدرس ایمیل مشتری</span>
                    <input
                      type="email"
                      style={{ direction: "ltr" }}
                      placeholder="customer@gmail.com"
                      value={editCustEmail}
                      onChange={(e) => setEditCustEmail(e.target.value)}
                    />
                  </label>
                  <label className="admin-local-field">
                    <span className="admin-local-label">شهر</span>
                    <input
                      value={editCustCity}
                      onChange={(e) => setEditCustCity(e.target.value)}
                    />
                  </label>
                  <label className="admin-local-field">
                    <span className="admin-local-label">کد پستی</span>
                    <input
                      style={{ direction: "ltr" }}
                      value={editCustPostalCode}
                      onChange={(e) => setEditCustPostalCode(e.target.value)}
                    />
                  </label>
                  <label className="admin-local-field">
                    <span className="admin-local-label">امتیاز باشگاه مشتریان</span>
                    <input
                      type="number"
                      style={{ direction: "ltr" }}
                      value={editCustPoints}
                      onChange={(e) => setEditCustPoints(e.target.value)}
                    />
                  </label>
                </div>

                <label className="admin-local-field" style={{ marginTop: "10px" }}>
                  <span className="admin-local-label">نشانی کامل پستی</span>
                  <textarea
                    value={editCustAddress}
                    onChange={(e) => setEditCustAddress(e.target.value)}
                  />
                </label>

                <label className="admin-local-field" style={{ marginTop: "10px" }}>
                  <span className="admin-local-label">یادداشت مدیریت درباره این مشتری</span>
                  <input
                    value={editCustNotes}
                    onChange={(e) => setEditCustNotes(e.target.value)}
                    placeholder="یادداشت داخلی برای پیگیری یا تخفیف اختصاصی..."
                  />
                </label>

                <div style={{ marginTop: "12px" }}>
                  <button
                    type="submit"
                    className="admin-button"
                    disabled={savingCustomer}
                  >
                    {savingCustomer
                      ? "در حال ذخیره تغییرات..."
                      : "ذخیره تغییرات اطلاعات مشتری"}
                  </button>
                </div>
              </form>

              <div>
                <strong style={{ fontSize: "11px", display: "block", marginBottom: "8px" }}>
                  سوابق سفارش‌ها و خریدهای این مشتری:
                </strong>
                {selectedCustomer.orders && selectedCustomer.orders.length > 0 ? (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>شماره سفارش</th>
                          <th>تاریخ</th>
                          <th>وضعیت</th>
                          <th>اقلام خریداری‌شده</th>
                          <th>مبلغ کل</th>
                          <th>فاکتور</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedCustomer.orders.map((o) => (
                          <tr key={o.id}>
                            <td className="admin-order-id">{formatPublicOrderNumber(o.orderNumber, o.id)}</td>
                            <td>{toPersianDigits(o.createdAt.slice(0, 10))}</td>
                            <td>
                              <span className="admin-status blue">{o.status}</span>
                            </td>
                            <td style={{ whiteSpace: "normal", maxWidth: "280px" }}>
                              {o.items && o.items.length > 0
                                ? o.items
                                    .map(
                                      (it) =>
                                        `${it.name} (${toPersianDigits(it.quantity || 1)} عدد)`,
                                    )
                                    .join(" ، ")
                                : "ثبت‌شده در سفارش"}
                            </td>
                            <td>
                              <strong>{formatPriceToman(o.totalToman)}</strong>
                            </td>
                            <td>
                              <Link
                                href={`/invoice/${encodeURIComponent(o.id)}`}
                                target="_blank"
                                className="admin-button secondary"
                                style={{ minHeight: "26px", padding: "3px 8px" }}
                              >
                                فاکتور ↗
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ fontSize: "11px", color: "#64748b" }}>
                    این کاربر هنوز سفارشی ثبت نکرده است.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Add Customer Modal */}
      {showAddModal ? (
        <div
          className="admin-studio-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="ثبت مشتری جدید"
        >
          <div className="admin-studio-modal" style={{ maxWidth: "580px" }}>
            <header className="admin-card-head">
              <div>
                <h2>ثبت یا بروزرسانی مشتری</h2>
                <p>اطلاعات مشتری در لیست مشتریان واقعی و بانک ایمیل ذخیره می‌شود</p>
              </div>
              <button
                type="button"
                className="admin-button secondary"
                onClick={() => setShowAddModal(false)}
              >
                بستن ✕
              </button>
            </header>
            <form className="admin-local-form-body" onSubmit={handleCreateCustomer}>
              <div className="admin-local-fields">
                <label className="admin-local-field">
                  <span className="admin-local-label">نام و نام خانوادگی</span>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">شماره موبایل</span>
                  <input
                    required
                    style={{ direction: "ltr" }}
                    placeholder="0912..."
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">آدرس ایمیل</span>
                  <input
                    type="email"
                    style={{ direction: "ltr" }}
                    placeholder="customer@gmail.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">شهر</span>
                  <input
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">کد پستی</span>
                  <input
                    style={{ direction: "ltr" }}
                    value={newPostalCode}
                    onChange={(e) => setNewPostalCode(e.target.value)}
                  />
                </label>
                <label className="admin-local-field">
                  <span className="admin-local-label">امتیاز باشگاه مشتریان</span>
                  <input
                    type="number"
                    style={{ direction: "ltr" }}
                    value={newPoints}
                    onChange={(e) => setNewPoints(e.target.value)}
                  />
                </label>
              </div>
              <label className="admin-local-field" style={{ marginTop: "12px" }}>
                <span className="admin-local-label">نشانی کامل پستی</span>
                <textarea
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                />
              </label>
              <div className="admin-local-form-footer">
                <button type="submit" className="admin-button">
                  ذخیره مشتری
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ============================================================================
// COUPON & SINGLE-USE PROMOTION STUDIO (/admin/promotions)
// ============================================================================

interface AdminCouponRecord {
  code: string;
  discountType: "percent" | "fixed_toman" | string;
  amount: number;
  maxDiscountToman: number | null;
  minOrderToman: number;
  singleUse: boolean;
  allowedPhone: string | null;
  expiresAt: string | null;
  active: boolean;
  usageCount: number;
  description: string;
  createdAt: string;
}

export function PromotionScreen() {
  const [coupons, setCoupons] = useState<AdminCouponRecord[]>([]);
  const [usedCoupons, setUsedCoupons] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"fixed_toman" | "percent">("fixed_toman");
  const [amount, setAmount] = useState("150000");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [minOrder, setMinOrder] = useState("500000");
  const [allowedPhone, setAllowedPhone] = useState("");
  const [description, setDescription] = useState("");
  const [singleUse, setSingleUse] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/coupons`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setCoupons(Array.isArray(json.items) ? json.items : []);
        setUsedCoupons(Array.isArray(json.usedCoupons) ? json.usedCoupons : []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/v1/admin/coupons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          amount: Number(amount) || 0,
          maxDiscountToman: maxDiscount.trim() ? Number(maxDiscount) : null,
          minOrderToman: Number(minOrder) || 0,
          singleUse,
          allowedPhone: allowedPhone.trim() || null,
          active: true,
          description:
            description.trim() || `کد تخفیف اختصاصی ${code.trim().toUpperCase()}`,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        setCode("");
        setDescription("");
        if (Array.isArray(json.items)) setCoupons(json.items);
      } else {
        setNotice(json.message || "خطا در ثبت کد تخفیف.");
      }
    } catch {
      setNotice("خطا در ارتباط با سرور.");
    }
  };

  const handleDeleteCoupon = async (couponCode: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/coupons/${encodeURIComponent(couponCode)}`,
        { method: "DELETE" },
      );
      const json = await res.json();
      if (json.ok) {
        setNotice(json.message);
        if (Array.isArray(json.items)) setCoupons(json.items);
      }
    } catch {
      setNotice("خطا در حذف کد تخفیف.");
    }
  };

  return (
    <div className="admin-stack">
      <Header
        title="تخفیف‌ها، تخفیف صوری (نمایشی)، لیست‌های تخفیف و کدهای تخفیف تک‌بارمصرف"
        description="اعمال تخفیف سراسری روی همه محصولات، تخفیف صوری/نمایشی، ساخت لیست محصولات برای تخفیف گروهی، و مدیریت کدهای تخفیف تک‌بارمصرف."
      />
      <Note>
        در این بخش می‌توانید هم روی کل محصولات یا لیست محصولات دلخواه تخفیف واقعی و صوری (نمایشی) اعمال کنید و هم کدهای تخفیف یک‌بارمصرف برای سبد خرید بسازید.
      </Note>

      <DiscountCampaignStudio
        onApplied={(msg) => setNotice(msg)}
      />

      {notice ? (
        <div
          className="admin-demo-notice"
          style={{
            background: "#ecfdf5",
            borderColor: "#6ee7b7",
            color: "#065f46",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{notice}</span>
          <button
            type="button"
            className="admin-button secondary"
            onClick={() => setNotice(null)}
          >
            بستن
          </button>
        </div>
      ) : null}

      {/* Create / Edit Coupon Card */}
      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>تعریف یا ویرایش کد تخفیف جدید</h2>
            <p>پشتیبانی از تخفیف مبلغ ثابت (تومان) یا تخفیف درصدی با سقف تخفیف</p>
          </div>
          <span className="admin-status blue">قانون تک‌بارمصرف فعال</span>
        </header>
        <form className="admin-local-form-body" onSubmit={handleSaveCoupon}>
          <div className="admin-local-fields">
            <label className="admin-local-field">
              <span className="admin-local-label">کد تخفیف (لاتین | مثلاً BAHAR200)</span>
              <input
                required
                style={{ direction: "ltr", textTransform: "uppercase" }}
                placeholder="SHIFTER200"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">نوع تخفیف</span>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "fixed_toman" | "percent")
                }
              >
                <option value="fixed_toman">مبلغ ثابت (تومان)</option>
                <option value="percent">درصدی (%)</option>
              </select>
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">
                {discountType === "percent"
                  ? "درصد تخفیف (۱ تا ۹۰ درصد)"
                  : "مبلغ تخفیف (تومان)"}
              </span>
              <input
                type="number"
                required
                min={1}
                style={{ direction: "ltr" }}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">حداقل مبلغ سبد خرید (تومان)</span>
              <input
                type="number"
                min={0}
                style={{ direction: "ltr" }}
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">
                سقف تخفیف برای کدهای درصدی (تومان | اختیاری)
              </span>
              <input
                type="number"
                min={0}
                style={{ direction: "ltr" }}
                placeholder="مثلاً 350000"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
              />
            </label>

            <label className="admin-local-field">
              <span className="admin-local-label">
                محدود به شماره موبایل خاص (اختیاری)
              </span>
              <input
                style={{ direction: "ltr" }}
                placeholder="همه شماره‌ها (یا 0912...)"
                value={allowedPhone}
                onChange={(e) => setAllowedPhone(e.target.value)}
              />
            </label>
          </div>

          <div className="admin-two-one-grid">
            <label className="admin-local-field">
              <span className="admin-local-label">عنوان و توضیح نمایشی کد تخفیف</span>
              <input
                placeholder="مثلاً کد تخفیف ویژه ۲۰۰ هزار تومانی"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "11px",
                fontWeight: 700,
                paddingBottom: "10px",
              }}
            >
              <input
                type="checkbox"
                checked={singleUse}
                onChange={(e) => setSingleUse(e.target.checked)}
              />
              فقط یک‌بار قابل استفاده (تک‌بارمصرف)
            </label>
          </div>

          <div className="admin-local-form-footer">
            <button type="submit" className="admin-button">
              ذخیره و فعال‌سازی کد تخفیف
            </button>
          </div>
        </form>
      </section>

      {/* Active Coupons Table */}
      <section className="admin-card">
        <header className="admin-card-head">
          <div>
            <h2>کدهای تخفیف ثبت‌شده در سیستم ({toPersianDigits(coupons.length)} کد)</h2>
            <p>وضعیت لحظه‌ای، تعداد دفعات استفاده و حذف یا ویرایش کدها</p>
          </div>
        </header>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>کد تخفیف</th>
                <th>عنوان / توضیح</th>
                <th>مقدار تخفیف</th>
                <th>حداقل سفارش</th>
                <th>محدودیت موبایل</th>
                <th>قانون مصرف</th>
                <th>وضعیت</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => {
                const isUsed =
                  usedCoupons.includes(c.code) || (c.singleUse && c.usageCount > 0);
                return (
                  <tr key={c.code}>
                    <td className="admin-order-id" style={{ direction: "ltr" }}>
                      {c.code}
                    </td>
                    <td style={{ whiteSpace: "normal" }}>{c.description}</td>
                    <td>
                      <strong>
                        {c.discountType === "percent"
                          ? `٪${toPersianDigits(c.amount)} تخفیف`
                          : formatPriceToman(c.amount)}
                      </strong>
                    </td>
                    <td>{formatPriceToman(c.minOrderToman)}</td>
                    <td style={{ direction: "ltr" }}>{c.allowedPhone || "عمومی"}</td>
                    <td>
                      {c.singleUse ? "تک‌بارمصرف (۱ بار)" : "چندبارمصرف"}
                    </td>
                    <td>
                      <span
                        className={
                          "admin-status " + (c.active && !isUsed ? "blue" : "amber")
                        }
                      >
                        {isUsed
                          ? "استفاده‌شده (مسدود)"
                          : c.active
                            ? "فعال و آماده مصرف"
                            : "غیرفعال"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-button secondary"
                        style={{
                          minHeight: "26px",
                          padding: "3px 8px",
                          color: "#b91c1c",
                          borderColor: "#fecaca",
                        }}
                        onClick={() => void handleDeleteCoupon(c.code)}
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

type ShippingRuleDraft = {
  id: string;
  methodKey: string;
  title: string;
  rateToman: number;
  description: string;
  region: "all" | "tehran";
  freeShippingEligible: boolean;
  enabled: boolean;
  shippingClass?: string;
};

const blankShippingRule = (): ShippingRuleDraft => ({
  id: "",
  methodKey: "",
  title: "",
  rateToman: 0,
  description: "",
  region: "all",
  freeShippingEligible: true,
  enabled: true,
});

function ShippingRulesManager() {
  const [rules, setRules] = useState<ShippingRuleDraft[]>([]);
  const [threshold, setThreshold] = useState("15000000");
  const [newRule, setNewRule] = useState<ShippingRuleDraft>(blankShippingRule);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/v1/admin/records/shipping`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.items)) throw new Error("shipping_admin_unavailable");
      const settings = data.items.find((item: Record<string, unknown>) => item.id === "_settings");
      if (settings && Number.isSafeInteger(Number(settings.freeShippingThresholdToman))) {
        setThreshold(String(Number(settings.freeShippingThresholdToman)));
      }
      setRules(data.items.filter((item: Record<string, unknown>) => item.id !== "_settings").map((item: Record<string, unknown>) => ({
        id: String(item.id ?? ""),
        methodKey: String(item.methodKey ?? item.id ?? ""),
        title: String(item.title ?? ""),
        rateToman: Number(item.rateToman ?? 0),
        description: String(item.description ?? ""),
        region: item.region === "tehran" ? "tehran" : "all",
        freeShippingEligible: item.freeShippingEligible !== false,
        enabled: item.enabled !== false,
        shippingClass: typeof item.shippingClass === "string" ? item.shippingClass : undefined,
      })));
    } catch {
      setNotice("دریافت تنظیمات ارسال از سرور انجام نشد");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const saveRule = async (rule: ShippingRuleDraft, isNew = false) => {
    const methodKey = rule.methodKey.trim().toLowerCase();
    const title = rule.title.trim();
    if (!/^[a-z0-9_-]{2,64}$/.test(methodKey) || !title || !Number.isSafeInteger(rule.rateToman) || rule.rateToman < 0 || rule.rateToman > 1_000_000_000) {
      setNotice("کد روش، عنوان و هزینه ارسال را بررسی کنید");
      return;
    }
    const id = rule.id || methodKey;
    if (isNew && rules.some((item) => item.methodKey === methodKey)) {
      setNotice("این کد روش ارسال قبلاً ثبت شده است");
      return;
    }
    setBusyId(id);
    try {
      const response = await fetch(`${API_BASE}/api/v1/admin/records/shipping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rule, id, methodKey, title, rateToman: Math.trunc(rule.rateToman) }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error("shipping_save_failed");
      setNotice("روش ارسال ذخیره شد و در محاسبه هزینه خرید استفاده می‌شود");
      if (isNew) { setNewRule(blankShippingRule()); setAdding(false); }
      await load();
    } catch {
      setNotice("ذخیره روش ارسال انجام نشد؛ اتصال پنل مدیریت را بررسی کنید");
    } finally {
      setBusyId("");
    }
  };

  const saveThreshold = async () => {
    const value = Number(threshold);
    if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000_000) {
      setNotice("حداقل مبلغ ارسال رایگان معتبر نیست");
      return;
    }
    setBusyId("_settings");
    try {
      const response = await fetch(`${API_BASE}/api/v1/admin/records/shipping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "_settings", freeShippingThresholdToman: Math.trunc(value) }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error("shipping_settings_save_failed");
      setNotice("حد ارسال رایگان ذخیره شد و از همین محاسبه سرور استفاده می‌کند");
      await load();
    } catch {
      setNotice("ذخیره حد ارسال رایگان انجام نشد");
    } finally {
      setBusyId("");
    }
  };

  const edit = (id: string, field: keyof ShippingRuleDraft, value: string | number | boolean) => {
    setRules((current) => current.map((rule) => rule.id === id ? { ...rule, [field]: value } : rule));
  };

  const ruleFields = (rule: ShippingRuleDraft, onChange: (field: keyof ShippingRuleDraft, value: string | number | boolean) => void) => (
    <div className="admin-local-fields">
      <label className="admin-local-field"><span className="admin-local-label">کد روش</span><input value={rule.methodKey} maxLength={64} onChange={(event) => onChange("methodKey", event.target.value)} /></label>
      <label className="admin-local-field"><span className="admin-local-label">عنوان در تسویه حساب</span><input value={rule.title} maxLength={120} onChange={(event) => onChange("title", event.target.value)} /></label>
      <label className="admin-local-field"><span className="admin-local-label">هزینه روی فاکتور به تومان</span><input type="number" min={0} max={1000000000} step={1000} value={rule.rateToman} onChange={(event) => onChange("rateToman", Number(event.target.value))} /></label>
      <label className="admin-local-field"><span className="admin-local-label">محدوده</span><select value={rule.region} onChange={(event) => onChange("region", event.target.value)}><option value="all">سراسر کشور</option><option value="tehran">فقط تهران</option></select></label>
      <label className="admin-local-field admin-local-field-wide"><span className="admin-local-label">توضیح برای مشتری</span><input value={rule.description} maxLength={240} onChange={(event) => onChange("description", event.target.value)} /></label>
      <label className="admin-local-field"><span className="admin-local-label"><input type="checkbox" checked={rule.enabled} onChange={(event) => onChange("enabled", event.target.checked)} /> روش فعال باشد</span></label>
      <label className="admin-local-field"><span className="admin-local-label"><input type="checkbox" checked={rule.freeShippingEligible} onChange={(event) => onChange("freeShippingEligible", event.target.checked)} /> مشمول ارسال رایگان</span></label>
    </div>
  );

  return (
    <div className="admin-stack">
      {notice ? <div className="admin-demo-notice" role="status">{notice}</div> : null}
      <section className="admin-card">
        <header className="admin-card-head"><div><h2>شرط ارسال رایگان</h2><p>این مقدار در قیمت نمایشی و ثبت نهایی سفارش از تنظیم سرور خوانده می‌شود</p></div></header>
        <div className="admin-local-form-body"><div className="admin-local-fields"><label className="admin-local-field"><span className="admin-local-label">حداقل مبلغ سبد به تومان</span><input type="number" min={0} step={100000} value={threshold} onChange={(event) => setThreshold(event.target.value)} /></label></div><div className="admin-local-form-footer"><button type="button" className="admin-button" disabled={busyId === "_settings"} onClick={() => void saveThreshold()}>{busyId === "_settings" ? "در حال ذخیره" : "ذخیره شرط"}</button></div></div>
      </section>
      <section className="admin-card">
        <header className="admin-card-head" style={{ flexWrap: "wrap", gap: 10 }}><div><h2>روش‌های ارسال فروشگاه</h2><p>تعرفه فعال این فهرست هم به پیش‌نمایش خرید و هم به مبلغ سفارش وصل است</p></div><button type="button" className="admin-button" onClick={() => setAdding((value) => !value)}>{adding ? "بستن فرم" : "+ افزودن روش"}</button></header>
        {loading ? <div className="admin-card-body">در حال بارگذاری تعرفه‌ها</div> : null}
        {!loading && rules.length === 0 ? <div className="admin-card-body">روش ارسالی در سرور ثبت نشده است. ابتدا روش مورد نیاز را اضافه کنید.</div> : null}
        <div className="admin-stack" style={{ padding: 16 }}>
          {rules.map((rule) => <article className="admin-card" key={rule.id} style={{ padding: 14 }}>
            {ruleFields(rule, (field, value) => edit(rule.id, field, value))}
            <div className="admin-local-form-footer"><button type="button" className="admin-button" disabled={busyId === rule.id} onClick={() => void saveRule(rule)}>{busyId === rule.id ? "در حال ذخیره" : "ذخیره و اعمال"}</button></div>
          </article>)}
          {adding ? <article className="admin-card" style={{ padding: 14 }}>
            {ruleFields(newRule, (field, value) => setNewRule((current) => ({ ...current, [field]: value })))}
            <div className="admin-local-form-footer"><button type="button" className="admin-button" disabled={busyId === "new"} onClick={() => void saveRule({ ...newRule, id: newRule.methodKey }, true)}>ثبت روش ارسال</button></div>
          </article> : null}
        </div>
      </section>
    </div>
  );
}

export function ShippingScreen() {
  return (
    <>
      <Header
        title="حمل و نقل و روش‌های ارسال"
        description="مدیریت نواحی ارسال، تعرفه پست و باربری، پیک تهران و شرط ارسال رایگان."
      />
      <Note>تعرفه‌های قابل ویرایش این صفحه از سرور خوانده می‌شوند و در محاسبه مبلغ سفارش هم دوباره بررسی خواهند شد.</Note>
      <ShippingRulesManager />
    </>
  );
}

export function AnalyticsScreen() {
  return (
    <div className="admin-stack">
      <Header
        title="گزارش‌ها، تحلیل تعاملی فروش، درصد سود و قیمت‌گذاری (ProfitPulse & Ahura)"
        description="نمودارهای تعاملی فروش و سود خالص بر اساس سفارش‌های واقعی، تفکیک شهرها و پرفروش‌ترین قطعات به‌همراه کنسول کامل درصد سود اهورا."
      />
      <InteractiveAnalyticsStudio initialRange="30d" />
      <AhuraWorkerLiveConsole />
    </div>
  );
}

export function SeoScreen() {
  const fields: LocalField[] = [
    {
      key: "title_draft",
      label: "الگوی عنوان صفحات (Yoast SEO)",
      suggested:
        "محصول: %%title%% %%page%% %%sep%% %%sitename%% | دسته: بایگانی‌های %%term_title%% %%page%% %%sep%% %%sitename%%",
      help: "الگوی پیش‌فرض تولید عنوان متا برای صفحات محصول و دسته‌بندی.",
    },
    {
      key: "canonical_draft",
      label: "قوانین Canonical و تغییرمسیرهای ۳۰۱",
      kind: "textarea",
      suggested:
        "۸۷ تغییرمسیر ۳۰۱ فعال (شامل ۴۰ مسیر کوتاه دسته‌بندی و ۴۷ تغییرمسیر سئو) + اعمال خودکار noindex, follow روی فیلترهای جستجو.",
      help: "می‌توانید از جدول زیر تغییرمسیر ۳۰۱ جدید هم اضافه کنید.",
    },
  ];
  return (
    <>
      <Header
        title="سئو، لینک‌های کوتاه و تغییرمسیرهای ۳۰۱"
        description="مدیریت الگوهای متا، آدرس‌های Canonical، نقشه سایت و تغییرمسیرهای ۳۰۱ بدون آسیب به پیوندهای قبلی."
      />
      <Note>
        تمام ۸۷ تغییرمسیر ۳۰۱، لینک‌های کوتاه `?p=` و قواعد مدیریت صفحات فیلترشده بدون زنجیره ریدایرکت فعال هستند.
      </Note>
      <WritableSectionRecordsStudio
        section="seo-redirects"
        title="فهرست تغییرمسیرهای ثبت‌شده"
        subtitle="ثبت تغییرمسیر ۳۰۱ جدید یا مدیریت مسیرهای انتقال‌یافته از سایت قدیم"
        columns={[
          { key: "from", label: "مسیر قدیم" },
          { key: "to", label: "مسیر جدید (۳۰۱)" },
          { key: "status", label: "کد وضعیت" },
        ]}
        newRecordTemplate={{
          from: "/old-path",
          to: "/product/",
          status: "301",
        }}
      />
      <div style={{ marginTop: 15 }}>
        <AdminLocalSettings storageKey="shiftery-seo-draft" fields={fields} />
      </div>
    </>
  );
}

export function SearchScreen() {
  return (
    <>
      <Header
        title="جستجوی هوشمند متنی و تصویری"
        description="تنظیمات موتور جستجوی قطعات، مترادف‌های فارسی/فینگلیش و نمایش کالاهای ناموجود."
      />
      <Note>
        در مرور عادی دسته‌ها، کالاهای ناموجود مخفی می‌مانند تا لیست محصولات خلوت و کاربردی باشد؛ اما اگر کاربر نام دقیق قطعه را جستجو کند، کالاهای ناموجود هم نمایش داده می‌شوند.
      </Note>
      <SearchSimulation />
      <AdminLocalSettings
        storageKey="shiftery-search-draft"
        fields={[
          {
            key: "boost_note",
            label: "تنظیمات وزن‌دهی و مترادف‌های جستجو",
            kind: "textarea",
            suggested:
              "وزن بالاتر برای تطابق نام قطعه و مدل موتورسیکلت | پشتیبانی از عبارات فینگلیش و غلط‌های املایی رایج.",
            help: "ذخیره در تنظیمات موتور جستجو.",
          },
        ]}
      />
    </>
  );
}

export function ImportScreen() {
  return (
    <>
      <Header
        title="درون‌ریزی اکسل (.xlsx / .csv)، لیست‌های اکسل با درصد سود اختصاصی و اسکرپرها"
        description="بارگذاری فایل‌های اکسل و CSV تامین‌کنندگان، تعیین درصد سود جداگانه برای هر نام فایل اکسل و همگام‌سازی زنده کاتالوگ."
      />
      <ImportPreview />
      <div style={{ marginTop: 15 }}>
        <AhuraWorkerLiveConsole />
      </div>
    </>
  );
}
