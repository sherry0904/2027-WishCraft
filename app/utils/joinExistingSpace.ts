import type { SupabaseClient } from '@supabase/supabase-js'

export async function joinExistingSpace(client: SupabaseClient | null, userId: string | undefined, code: string): Promise<{ ok: boolean; error?: string; spaceId?: string; role?: 'owner' | 'member' }> {
  if (!client || !userId) return { ok: false, error: '請先登入帳號' }
  const normalizedCode = code.trim().toUpperCase()
  if (!normalizedCode) return { ok: false, error: '請先輸入旅伴的邀請碼' }

  const { data: membership, error: membershipError } = await client
    .from('space_members')
    .select('space_id, role')
    .eq('user_id', userId)
    .maybeSingle()
  if (membershipError) return { ok: false, error: '無法確認目前的旅途，請稍後再試。' }
  if (membership) {
    const { data: currentSpace, error: spaceError } = await client
      .from('spaces')
      .select('invite_code')
      .eq('id', membership.space_id)
      .maybeSingle()
    if (spaceError || !currentSpace) return { ok: false, error: '無法確認目前的旅途，請稍後再試。' }
    if (currentSpace.invite_code?.toUpperCase() !== normalizedCode) {
      return { ok: false, error: '你已有一趟旅程，目前無法加入其他旅程。' }
    }
    return { ok: true, spaceId: membership.space_id, role: membership.role }
  }

  const { data, error } = await client.rpc('join_space_by_code', { code: normalizedCode })
  if (error || !data) return { ok: false, error: '無法加入旅途，請確認邀請碼是否正確、旅途是否已滿，再試一次。' }
  return { ok: true, spaceId: data as string, role: 'member' }
}
