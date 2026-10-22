import { describe, it, expect } from "vitest";
import {
  can,
  buildPermissionCatalog,
  ROLE_PERMISSIONS,
  SYSTEM_ROLES,
  CONTENT_ENTITIES,
  CRUD_ACTIONS,
  ADMIN_NAV,
} from "@/lib/permissions";

describe("permission catalog", () => {
  it("generates granular CRUD keys per content entity", () => {
    const catalog = buildPermissionCatalog();
    for (const entity of CONTENT_ENTITIES) {
      for (const action of CRUD_ACTIONS) {
        expect(catalog.some((p) => p.key === `${entity}.${action}`)).toBe(true);
      }
      expect(catalog.some((p) => p.key === `${entity}.manage`)).toBe(true);
    }
    expect(catalog.some((p) => p.key === "users.manage")).toBe(true);
    expect(catalog.some((p) => p.key === "audit.read")).toBe(true);
  });

  it("has unique permission keys", () => {
    const keys = buildPermissionCatalog().map((p) => p.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("can()", () => {
  it("super_admin is implicitly allowed everything", () => {
    expect(can([], ["super_admin"], "users.manage")).toBe(true);
    expect(can([], ["super_admin"], "pages.delete")).toBe(true);
  });

  it("grants explicit permission keys", () => {
    expect(can(["pages.update"], ["editor"], "pages.update")).toBe(true);
    expect(can(["pages.update"], ["editor"], "pages.delete")).toBe(false);
  });

  it("entity.manage implies all actions of that entity", () => {
    expect(can(["articles.manage"], ["admin"], "articles.publish")).toBe(true);
    expect(can(["articles.manage"], ["admin"], "pages.publish")).toBe(false);
  });

  it("denies unknown permissions", () => {
    expect(can([], ["reviewer"], "pages.read")).toBe(false);
  });
});

describe("role defaults", () => {
  it("every system role maps only to catalog keys", () => {
    const catalog = new Set(buildPermissionCatalog().map((p) => p.key));
    for (const role of SYSTEM_ROLES) {
      for (const key of ROLE_PERMISSIONS[role.key]) {
        expect(catalog.has(key), `${role.key} → ${key}`).toBe(true);
      }
    }
  });

  it("editor cannot manage users; admin cannot manage users/roles", () => {
    expect(ROLE_PERMISSIONS.editor).not.toContain("users.manage");
    expect(ROLE_PERMISSIONS.admin).not.toContain("users.manage");
    expect(ROLE_PERMISSIONS.admin).not.toContain("roles.manage");
  });

  it("reviewer is read-only over content", () => {
    expect(ROLE_PERMISSIONS.reviewer).not.toContain("pages.create");
    expect(ROLE_PERMISSIONS.reviewer).not.toContain("pages.delete");
    expect(ROLE_PERMISSIONS.reviewer).toContain("pages.read");
  });
});

describe("admin navigation", () => {
  it("every nav entry requires a catalog permission", () => {
    const catalog = new Set(buildPermissionCatalog().map((p) => p.key));
    for (const item of ADMIN_NAV) {
      expect(catalog.has(item.permission), item.href).toBe(true);
    }
  });

  it("includes the translations screen", () => {
    expect(ADMIN_NAV.some((i) => i.href === "/admin/translations")).toBe(true);
  });
});
