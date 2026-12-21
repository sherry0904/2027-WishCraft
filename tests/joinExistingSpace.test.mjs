import { test } from 'node:test'
import assert from 'node:assert/strict'
import { joinExistingSpace } from '../app/utils/joinExistingSpace.ts'

function mockClient({ membership = null, membershipError = null, space = null, spaceError = null, rpcData = null, rpcError = null } = {}) {
  const calls = []
  return {
    calls,
    from(table) {
      calls.push(['from', table])
      return {
        select() { return this },
        eq() { return this },
        async maybeSingle() {
          return table === 'space_members'
            ? { data: membership, error: membershipError }
            : { data: space, error: spaceError }
        }
      }
    },
    async rpc(name, args) {
      calls.push(['rpc', name, args])
      return { data: rpcData, error: rpcError }
    }
  }
}

test('unauthenticated and empty invitations fail without database calls', async () => {
  const client = mockClient()
  assert.equal((await joinExistingSpace(client, undefined, 'ABC123')).ok, false)
  assert.equal((await joinExistingSpace(client, 'user', ' ')).ok, false)
  assert.deepEqual(client.calls, [])
})

test('a different journey is blocked and no join is attempted', async () => {
  const client = mockClient({ membership: { space_id: 'original', role: 'owner' }, space: { invite_code: 'OLD123' } })
  const result = await joinExistingSpace(client, 'user', 'NEW123')
  assert.equal(result.ok, false)
  assert.match(result.error, /已有一趟旅程/)
  assert.equal(client.calls.some(call => call[0] === 'rpc'), false)
})

test('the original journey can be retried without creating another membership', async () => {
  const client = mockClient({ membership: { space_id: 'original', role: 'owner' }, space: { invite_code: 'OLD123' } })
  assert.deepEqual(await joinExistingSpace(client, 'user', ' old123 '), { ok: true, spaceId: 'original', role: 'owner' })
  assert.equal(client.calls.some(call => call[0] === 'rpc'), false)
})

test('membership or journey lookup failure stops before joining', async () => {
  for (const options of [
    { membershipError: { message: 'failed' } },
    { membership: { space_id: 'original' }, spaceError: { message: 'failed' } },
    { membership: { space_id: 'original' }, space: null }
  ]) {
    const client = mockClient(options)
    assert.equal((await joinExistingSpace(client, 'user', 'ABC123')).ok, false)
    assert.equal(client.calls.some(call => call[0] === 'rpc'), false)
  }
})

test('a user without a journey can join using a normalized invitation', async () => {
  const client = mockClient({ rpcData: 'joined-space' })
  assert.deepEqual(await joinExistingSpace(client, 'user', ' abc123 '), { ok: true, spaceId: 'joined-space', role: 'member' })
  assert.deepEqual(client.calls.at(-1), ['rpc', 'join_space_by_code', { code: 'ABC123' }])
})

test('an invalid invitation or full journey reports failure', async () => {
  for (const options of [{ rpcError: { message: 'failed' } }, { rpcData: null }]) {
    const client = mockClient(options)
    const result = await joinExistingSpace(client, 'user', 'ABC123')
    assert.equal(result.ok, false)
    assert.match(result.error, /無法加入旅途/)
  }
})
