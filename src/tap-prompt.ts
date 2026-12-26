import * as ecs from '@8thwall/ecs'
import { GIFT_OPENED_EVENT } from './gift-box'
import { OBJECT_PLACED_EVENT } from './tap-to-place'

ecs.registerComponent({
  name: 'tap-prompt',
  stateMachine: ({ world, eid, entity, defineState }) => {
    const setText = (text: string) => {
      ecs.Ui.mutate(world, eid, (cursor) => {
        cursor.text = text
      })
    }

    defineState('placing')
      .initial()
      .onEnter(() => {
        entity.show()
        setText('Tap floor to place gift')
      })
      .onEvent(OBJECT_PLACED_EVENT, 'placed', { target: world.events.globalId })

    defineState('placed')
      .onEnter(() => {
        entity.show()
        setText('Tap the gift box to open!')
      })
      .onEvent(GIFT_OPENED_EVENT, 'opened', { target: world.events.globalId })
      .onEvent('gift-reset', 'placing', { target: world.events.globalId })

    defineState('opened')
      .onEnter(() => entity.hide())
      .onEvent('gift-reset', 'placing', { target: world.events.globalId })
  },
})
