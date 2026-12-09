export interface MaintenanceStatus {
  enabled: boolean;
  title: string;
  message: string;
  returnAt: number | null;
}

const MAINTENANCE_API_URL =
  'https://api.github.com/repos/roopakgowravarapu/calci/contents/maintenance.json';

const DEFAULT_STATUS: MaintenanceStatus = {
  enabled: false,
  title: 'Scheduled Maintenance',
  message: 'SumNote is currently undergoing maintenance. Please check back shortly.',
  returnAt: null,
};

export async function checkMaintenanceStatus(): Promise<MaintenanceStatus> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(MAINTENANCE_API_URL, {
      cache: 'no-cache',
      headers: {
        Accept: 'application/vnd.github.raw+json',
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      return DEFAULT_STATUS;
    }

    const data = await res.json();
    const returnAt =
      typeof data?.returnAt === 'number' && Number.isFinite(data.returnAt)
        ? data.returnAt
        : null;

    // If scheduled return time has passed, automatically end maintenance
    const isExpired = returnAt !== null && Date.now() >= returnAt;

    return {
      enabled: Boolean(data?.enabled) && !isExpired,
      title:
        typeof data?.title === 'string' && data.title.trim()
          ? data.title.trim()
          : DEFAULT_STATUS.title,
      message:
        typeof data?.message === 'string' && data.message.trim()
          ? data.message.trim()
          : DEFAULT_STATUS.message,
      returnAt,
    };
  } catch {
    // Offline or timeout: keep app usable offline
    return DEFAULT_STATUS;
  } finally {
    clearTimeout(timeout);
  }
}
