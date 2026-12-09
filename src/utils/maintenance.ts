export interface MaintenanceStatus {
  enabled: boolean;
  title: string;
  message: string;
}

const MAINTENANCE_URL =
  'https://raw.githubusercontent.com/roopakgowravarapu/calci/main/maintenance.json';

const DEFAULT_STATUS: MaintenanceStatus = {
  enabled: false,
  title: 'Scheduled Maintenance',
  message: 'SumNote is currently undergoing maintenance. Please check back shortly.',
};

export async function checkMaintenanceStatus(): Promise<MaintenanceStatus> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${MAINTENANCE_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!res.ok) {
      return DEFAULT_STATUS;
    }

    const data = await res.json();
    return {
      enabled: Boolean(data?.enabled),
      title:
        typeof data?.title === 'string' && data.title.trim()
          ? data.title.trim()
          : DEFAULT_STATUS.title,
      message:
        typeof data?.message === 'string' && data.message.trim()
          ? data.message.trim()
          : DEFAULT_STATUS.message,
    };
  } catch {
    // Offline or timeout: keep app usable offline
    return DEFAULT_STATUS;
  } finally {
    clearTimeout(timeout);
  }
}
