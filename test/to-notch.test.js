/* eslint-env mocha */
const expect = require('expect').default
const nbt = require('prismarine-nbt')
const ChatLoader = require('../')

describe('ChatMessage#toNotch and NBT conversion', function () {
  it('serializes JSON strings on pre-1.20.3 versions and round-trips via fromNotch', function () {
    const ChatMessage116 = ChatLoader('1.16')
    const original = new ChatMessage116({
      translate: 'chat.type.text',
      with: [
        { text: 'Steve', color: 'aqua', clickEvent: { action: 'suggest_command', value: '/msg Steve ' } },
        { text: 'hello world', bold: true }
      ]
    })

    const wire = original.toNotch()
    expect(typeof wire).toBe('string')
    const restored = ChatMessage116.fromNotch(wire)
    expect(restored.toString()).toBe('<Steve> hello world')
    expect(restored.toMotd()).toBe(original.toMotd())
  })

  it('serializes NBT compounds on 1.20.3+ and round-trips through binary prismarine-nbt and fromNotch', function () {
    const ChatMessage121 = ChatLoader('1.21')
    const original = new ChatMessage121({
      text: '',
      extra: [
        { text: '[Admin] ', color: '#ff5500', bold: true },
        { selector: '@p', color: 'aqua' },
        { text: ' score=', italic: false },
        { score: { name: 'Steve', objective: 'wins' } }
      ]
    })

    const tag = original.toNotch()
    expect(tag.type).toBe('compound')

    // Verify full binary NBT wire round-trip
    const encoded = nbt.writeUncompressed(tag)
    const decoded = nbt.parseUncompressed(encoded)
    const restored = ChatMessage121.fromNotch(decoded)

    expect(restored.toString()).toBe('[Admin] @p score=<score:Steve:wins>')
    expect(restored.toMotd()).toBe(original.toMotd())
    expect(restored.toHTML()).toBe(original.toHTML())
  })

  it('supports mixed primitive/component translation arguments, appended extras, and explicit asNbt override', function () {
    const ChatMessage116 = ChatLoader('1.16')
    const ChatMessage121 = ChatLoader('1.21')

    const msg = new ChatMessage116({
      translate: 'chat.type.text',
      with: ['Alex', { text: 'gg', color: 'green' }]
    })
    msg.append('!')

    const forcedNbt = msg.toNotch(true)
    expect(forcedNbt.type).toBe('compound')
    const buf = nbt.writeUncompressed(forcedNbt)
    const back = ChatMessage121.fromNotch(nbt.parseUncompressed(buf))
    expect(back.toString()).toBe('<Alex> gg!')

    const forcedJson = back.toNotch(false)
    expect(typeof forcedJson).toBe('string')
    expect(ChatMessage116.fromNotch(forcedJson).toString()).toBe('<Alex> gg!')
  })
})
