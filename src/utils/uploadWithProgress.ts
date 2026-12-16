export interface UploadProgressState {
  percent: number;
  loadedMB: string;
  totalMB: string;
  phase: "uploading" | "processing";
}

export interface UploadResponse<T = any> {
  ok: boolean;
  status: number;
  data: T;
}

export function uploadWithProgress<T = any>({
  url,
  method,
  token,
  formData,
  onProgress,
}: {
  url: string;
  method: "POST" | "PUT";
  token: string;
  formData: FormData;
  onProgress?: (state: UploadProgressState) => void;
}): Promise<UploadResponse<T>> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    let lastTotalMB = "0.00";

    onProgress?.({
      percent: 0,
      loadedMB: "0.00",
      totalMB: "0.00",
      phase: "uploading",
    });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.min(
          100,
          Math.max(0, Math.round((event.loaded / event.total) * 100))
        );
        const loadedMB = (event.loaded / (1024 * 1024)).toFixed(2);
        const totalMB = (event.total / (1024 * 1024)).toFixed(2);
        lastTotalMB = totalMB;

        onProgress?.({
          percent,
          loadedMB,
          totalMB,
          phase: percent >= 100 ? "processing" : "uploading",
        });
      }
    };

    xhr.upload.onload = () => {
      onProgress?.({
        percent: 100,
        loadedMB: lastTotalMB,
        totalMB: lastTotalMB,
        phase: "processing",
      });
    };

    xhr.onload = () => {
      let parsed: any = {};
      try {
        parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        parsed = { error: "Invalid server response" };
      }
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        data: parsed as T,
      });
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(formData);
  });
}
