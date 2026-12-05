'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';

export interface AdminBreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface AdminBreadcrumbOverride {
  parentOnClick?: () => void;
  trail: AdminBreadcrumbItem[];
}

interface StoredBreadcrumbOverride {
  pathname: string;
  override: AdminBreadcrumbOverride;
}

type SetBreadcrumbOverride = (
  pathname: string,
  override: AdminBreadcrumbOverride | null,
) => void;

const AdminBreadcrumbStateContext = createContext<AdminBreadcrumbOverride | null>(null);
const AdminBreadcrumbSetterContext = createContext<SetBreadcrumbOverride | null>(null);

export function AdminBreadcrumbProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const [stored, setStored] = useState<StoredBreadcrumbOverride | null>(null);

  const setOverride = useCallback<SetBreadcrumbOverride>((targetPath, next) => {
    setStored((prev) => {
      if (!next || next.trail.length === 0) {
        return prev?.pathname === targetPath ? null : prev;
      }
      return { pathname: targetPath, override: next };
    });
  }, []);

  const activeOverride =
    stored && stored.pathname === pathname ? stored.override : null;

  return (
    <AdminBreadcrumbSetterContext.Provider value={setOverride}>
      <AdminBreadcrumbStateContext.Provider value={activeOverride}>
        {children}
      </AdminBreadcrumbStateContext.Provider>
    </AdminBreadcrumbSetterContext.Provider>
  );
}

export function useAdminBreadcrumbState(): AdminBreadcrumbOverride | null {
  return useContext(AdminBreadcrumbStateContext);
}

export function useAdminBreadcrumb(override: AdminBreadcrumbOverride | null) {
  const setOverride = useContext(AdminBreadcrumbSetterContext);
  const pathname = usePathname() ?? '';
  const latestRef = useRef<AdminBreadcrumbOverride | null>(override);

  useEffect(() => {
    latestRef.current = override;
  });

  const hasOverride = Boolean(override && override.trail.length > 0);
  const hasParentClick = Boolean(override?.parentOnClick);
  const trailSignature =
    override && override.trail.length > 0
      ? JSON.stringify(
          override.trail.map((item) => [
            item.label,
            item.href ?? null,
            Boolean(item.onClick),
          ]),
        )
      : '';

  useEffect(() => {
    if (!setOverride) return;

    if (!hasOverride) {
      setOverride(pathname, null);
      return;
    }

    const parsed = JSON.parse(trailSignature) as Array<
      [string, string | null, boolean]
    >;

    const stableTrail: AdminBreadcrumbItem[] = parsed.map(
      ([label, href, hasClick], index) => ({
        label,
        ...(href ? { href } : {}),
        ...(hasClick
          ? {
              onClick: () => {
                latestRef.current?.trail[index]?.onClick?.();
              },
            }
          : {}),
      }),
    );

    setOverride(pathname, {
      ...(hasParentClick
        ? {
            parentOnClick: () => {
              latestRef.current?.parentOnClick?.();
            },
          }
        : {}),
      trail: stableTrail,
    });

    return () => {
      setOverride(pathname, null);
    };
  }, [setOverride, pathname, hasOverride, hasParentClick, trailSignature]);
}
