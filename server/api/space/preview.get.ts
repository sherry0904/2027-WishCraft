import { createClient } from '@supabase/supabase-js'
import { normalizeSupabaseUrl } from '../../utils/supabaseAuth'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const query = getQuery(event)
  const rawCode = typeof query.code === 'string' ? query.code.trim().toUpperCase() : ''

  if (!rawCode || rawCode.length < 4 || rawCode.length > 12) {
    return { ok: false, reason: 'invalid_code' }
  }

  const supabaseUrl = config.public.supabaseUrl?.trim()
  const serviceKey = config.supabaseServiceKey?.trim()
  if (!supabaseUrl || !serviceKey) {
    return { ok: false, reason: 'supabase_not_configured' }
  }

  const supabase = createClient(normalizeSupabaseUrl(supabaseUrl), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  })

  // 只回傳該邀請碼對應的公開旅程摘要（名稱、區間、慶功心願、地圖主題、發起人暱稱、目前人數），不回傳任何私密紀錄或信箱
  let space: any = null
  const primaryRes = await supabase
    .from('spaces')
    .select('id, name, shared_wish, map_theme, season_number, season_start_date, season_end_date, created_by, status')
    .eq('invite_code', rawCode)
    .eq('status', 'active')
    .maybeSingle()

  if (primaryRes.error && primaryRes.error.message?.includes('map_theme')) {
    const fallbackRes = await supabase
      .from('spaces')
      .select('id, name, shared_wish, season_number, season_start_date, season_end_date, created_by, status')
      .eq('invite_code', rawCode)
      .eq('status', 'active')
      .maybeSingle()
    space = fallbackRes.data
  } else {
    space = primaryRes.data
  }

  if (!space) {
    return { ok: false, reason: 'not_found' }
  }

  const [{ data: creator }, { count: activeCount }] = await Promise.all([
    space.created_by
      ? supabase.from('profiles').select('display_name').eq('id', space.created_by).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('space_members')
      .select('user_id', { count: 'exact', head: true })
      .eq('space_id', space.id)
      .eq('status', 'active')
  ])

  return {
    ok: true,
    preview: {
      name: space.name || '雙人冒險',
      sharedWish: space.shared_wish || '',
      mapTheme: space.map_theme || 'fresh',
      seasonNumber: space.season_number || 1,
      seasonStartDate: space.season_start_date || '',
      seasonEndDate: space.season_end_date || '',
      creatorName: creator?.display_name || '你的旅伴',
      isFull: (activeCount || 0) >= 2
    }
  }
})
