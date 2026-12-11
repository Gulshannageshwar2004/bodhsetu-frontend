const API_BASE = "https://bodhsetu-backend.onrender.com";
const PENDING_KEY = "bodhsetu_pending_action";
const MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes expiry

export interface PendingPdfAction {
    kind: "book" | "free_note" | "premium_note" | "checkout";
    action: "open" | "download" | "pay";
    id: number;
    title: string;
    amount?: number;
    checkoutType?: "premium" | "note" | "book";
    branch?: string;
    returnPath?: string;
    createdAt: number;
}

export function getStudentAuth() {
    if (typeof window === "undefined") return { token: "", email: "" };
    const token =
        localStorage.getItem("bodhsetu_auth_token") ||
        localStorage.getItem("auth_token") ||
        localStorage.getItem("token") ||
        "";
    const email =
        localStorage.getItem("bodhsetu_user_email") ||
        localStorage.getItem("user_email") ||
        "";
    return { token, email };
}

    export function isStudentLoggedIn(): boolean {
    const { token, email } = getStudentAuth();
    return Boolean(token || email);
}

    export function savePendingAction(item: Omit<PendingPdfAction, "createdAt">) {
    if (typeof window === "undefined") return;
    const payload: PendingPdfAction = { ...item, createdAt: Date.now() };
    localStorage.setItem(PENDING_KEY, JSON.stringify(payload));
}

export function popPendingAction(): PendingPdfAction | null {
    if (typeof window === "undefined") return null;
    try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_KEY);
    const parsed: PendingPdfAction = JSON.parse(raw);
    if (!parsed?.id || Date.now() - (parsed.createdAt || 0) > MAX_AGE_MS) {
        return null;
        }
        return parsed;
    } catch {
        localStorage.removeItem(PENDING_KEY);
        return null;
    }
}

export function buildPdfUrl(
    kind: PendingPdfAction["kind"],
    id: number,
    action: "open" | "download",
    token?: string
): string {
    const params = new URLSearchParams();
    if (action === "download") params.set("download", "1");
    if (kind === "premium_note" && token) params.set("token", token);
    const qs = params.toString() ? `?${params.toString()}` : "";

    if (kind === "book") return `${API_BASE}/api/books/file/${id}${qs}`;
    return `${API_BASE}/api/branch-notes/download/${id}${qs}`;
}

export function recordStudentDownload(title: string, type: string) {
    const { email, token } = getStudentAuth();
    if (!email) return;
    fetch(`${API_BASE}/api/record-download`, {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        keepalive: true,
        body: JSON.stringify({ email, title, type }),
    }).catch(() => {});
}

/**
 * Executes Open or Download.
 * Returns { blocked: true, url } if browser blocked auto-popup on Open.
 */
export function executePdfAction(
    item: Pick<PendingPdfAction, "kind" | "id" | "title" | "action">
    ): { blocked: boolean; url: string } {
    const { token } = getStudentAuth();
    if (item.kind === "checkout" || item.action === "pay") {
    return { blocked: false, url: "" };
}
const pdfAction: "open" | "download" =
    item.action === "download" ? "download" : "open";
const url = buildPdfUrl(item.kind, item.id, pdfAction, token);

    recordStudentDownload(
        item.title,
        item.kind === "book" ? "Book" : item.kind === "premium_note" ? "Premium Note" : "Free Note"
    );

    if (item.action === "download") {
        // Attachment header starts download without leaving page & bypasses popup blockers
        window.location.assign(url);
        return { blocked: false, url };
    }

    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
        return { blocked: true, url };
    }
    return { blocked: false, url };
}