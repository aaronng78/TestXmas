import * as ecs from '@8thwall/ecs'
import { GIFT_OPENED_EVENT } from './gift-box'
import { OBJECT_PLACED_EVENT } from './tap-to-place'

ecs.registerComponent({
  name: 'merry-christmas-banner',
  stateMachine: ({ world, entity, defineState }) => {
    defineState('hidden')
      .initial()
      .onEvent(GIFT_OPENED_EVENT, 'visible', { target: world.events.globalId })
      .onEnter(() => entity.hide())

    defineState('visible')
      .onEvent(OBJECT_PLACED_EVENT, 'hidden', { target: world.events.globalId })
      .onEvent('gift-reset', 'hidden', { target: world.events.globalId })
      .onEnter(() => entity.show())
  },
})
