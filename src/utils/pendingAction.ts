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

function sanitizeReturnPath(path?: string): string | undefined {
    if (!path || typeof path !== "string") return undefined;
    const trimmed = path.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
        return "/";
    }
    return trimmed;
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
    return { token: token.trim(), email: email.trim() };
}

export function isStudentLoggedIn(): boolean {
    const { token, email } = getStudentAuth();
    return Boolean(token || email);
    }

    export function savePendingAction(item: Omit<PendingPdfAction, "createdAt">) {
    if (typeof window === "undefined") return;
    const payload: PendingPdfAction = {
        ...item,
        returnPath: sanitizeReturnPath(item.returnPath),
        createdAt: Date.now(),
    };
    localStorage.setItem(PENDING_KEY, JSON.stringify(payload));
}

    export function clearPendingAction() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(PENDING_KEY);
    }

    export function popPendingAction(): PendingPdfAction | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem(PENDING_KEY);
        if (!raw) return null;
        localStorage.removeItem(PENDING_KEY);

        const parsed: PendingPdfAction = JSON.parse(raw);
        const isExpired = Date.now() - (parsed?.createdAt || 0) > MAX_AGE_MS;

        const isValidCheckout =
        parsed?.kind === "checkout" && Boolean(parsed?.title);
        const isValidContent =
        parsed?.kind !== "checkout" && Number(parsed?.id) > 0;

        if (isExpired || (!isValidCheckout && !isValidContent)) {
        return null;
        }

        return {
        ...parsed,
        returnPath: sanitizeReturnPath(parsed.returnPath),
        };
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

    export function recordStudentDownload(
    title: string,
    type: string,
    url?: string
    ) {
    const { email, token } = getStudentAuth();
    if (!email) return;

    const fileTitle = title.endsWith(".pdf") ? title : `${title}.pdf`;
    fetch(`${API_BASE}/api/user/record-download/`, {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        keepalive: true,
        body: JSON.stringify({
        email,
        title: fileTitle,
        size: type,
        type,
        url,
        }),
    }).catch(() => {});
    }

    export function logStudentActivity(
    action_type: "visit" | "read" | "download",
    item_kind: "book" | "note" | "pyq" | "page",
    item_id: number,
    title: string,
    url: string = ""
    ) {
    const { email } = getStudentAuth();
    if (!email) return;

    fetch(`${API_BASE}/api/profile/activity/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
        email,
        action_type,
        item_kind,
        item_id,
        title,
        url,
        }),
    }).catch(() => {});
    }

    export async function toggleSavedItem(payload: {
    list_type: "wishlist" | "saved";
    item_kind: "book" | "note" | "pyq";
    item_id: number;
    title: string;
    category?: string;
    thumbnail_url?: string;
    target_url?: string;
    }): Promise<{ saved: boolean } | null> {
    const { email } = getStudentAuth();
    if (!email) return null;

    try {
        const res = await fetch(`${API_BASE}/api/profile/saved/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...payload }),
        });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
    }

    export function executePdfAction(
    item: Pick<PendingPdfAction, "kind" | "id" | "title" | "action">,
    options?: { skipRecord?: boolean }
    ): { blocked: boolean; url: string } {
    if (item.kind === "checkout" || item.action === "pay") {
        return { blocked: false, url: "" };
    }

    const { token } = getStudentAuth();
    const pdfAction: "open" | "download" =
        item.action === "download" ? "download" : "open";

    const actionUrl = buildPdfUrl(item.kind, item.id, pdfAction, token);
    const safePermanentUrl = buildPdfUrl(item.kind, item.id, "open");
    const typeLabel =
        item.kind === "book"
        ? "Book PDF"
        : item.kind === "premium_note"
        ? "Premium Note"
        : "Free Note";

    if (!options?.skipRecord) {
        recordStudentDownload(item.title, typeLabel, safePermanentUrl);
    }

    logStudentActivity(
        pdfAction === "download" ? "download" : "read",
        item.kind === "book" ? "book" : "note",
        item.id,
        item.title,
        safePermanentUrl
    );

    if (pdfAction === "download") {
        window.location.assign(actionUrl);
        return { blocked: false, url: actionUrl };
    }

    const win = window.open(actionUrl, "_blank", "noopener,noreferrer");
    if (!win) {
        return { blocked: true, url: actionUrl };
    }
    return { blocked: false, url: actionUrl };
}