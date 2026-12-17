import { getRoleMeta } from "./nss-config";
import { getSupabaseAdmin } from "./supabase-admin";

export async function recordAuditLog(params: {
  actorUserId: number;
  actorUsername: string;
  actorRoleLevel: number;
  action: string;
  targetLabel?: string;
  metadata?: Record<string, unknown>;
  success?: boolean;
}) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;

  await supabase.from("audit_logs").insert({
    actor_user_id: params.actorUserId,
    actor_username: params.actorUsername,
    actor_role_level: params.actorRoleLevel,
    actor_role_name: getRoleMeta(params.actorRoleLevel).name,
    action: params.action,
    target_label: params.targetLabel || null,
    metadata: params.metadata || {},
    success: params.success ?? true,
  });
}
