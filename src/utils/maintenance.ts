import { registerPlugin, Capacitor } from '@capacitor/core';

export interface MaintenanceStatus {
  enabled: boolean;
  title: string;
  message: string;
  returnAt: number | null;
}

interface MaintenanceNativePlugin {
  fetchMaintenanceStatus(options: { repo: string }): Promise<Partial<MaintenanceStatus>>;
}

const NativeAppUpdate = registerPlugin<MaintenanceNativePlugin>('AppUpdate');

const REPO = 'roopakgowravarapu/calci';
const RAW_MAINTENANCE_URL = `https://raw.githubusercontent.com/${REPO}/main/maintenance.json`;

const DEFAULT_STATUS: MaintenanceStatus = {
  enabled: false,
  title: 'Scheduled Maintenance',
  message: 'SumNote is currently undergoing maintenance. Please check back shortly.',
  returnAt: null,
};

function normalizeStatus(data: any): MaintenanceStatus {
  const returnAt =
    typeof data?.returnAt === 'number' && Number.isFinite(data.returnAt)
      ? data.returnAt
      : null;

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
}

export async function checkMaintenanceStatus(): Promise<MaintenanceStatus> {
  if (Capacitor.isNativePlatform()) {
    try {
      const data = await NativeAppUpdate.fetchMaintenanceStatus({ repo: REPO });
      return normalizeStatus(data);
    } catch {
      return DEFAULT_STATUS;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(`${RAW_MAINTENANCE_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return DEFAULT_STATUS;
    const data = await res.json();
    return normalizeStatus(data);
  } catch {
    return DEFAULT_STATUS;
  } finally {
    clearTimeout(timeout);
  }
}
